import { useCallback, useEffect, useState } from 'react';
import { api, type BotSettings, type CommentFaq, type FbComment } from '../api';
import { useApp } from '../AppContext';
import { Alert, Empty, PageSelect, RequireAccount, Spinner, fmtDate } from '../components/ui';

type View = 'needs_reply' | 'bot' | 'all' | 'faqs' | 'settings';
type ListResp = { comments: FbComment[]; last7Days: { needsReply: number; replied: number; total: number } };
type Notify = (kind: 'success' | 'error', m: string) => void;

const VIEWS: { id: View; label: string }[] = [
  { id: 'needs_reply', label: 'Needs a reply' },
  { id: 'bot', label: 'Bot activity' },
  { id: 'all', label: 'All' },
  { id: 'faqs', label: 'FAQ answers' },
  { id: 'settings', label: 'Bot settings' },
];

const STATUS: Record<string, { label: string; cls: string }> = {
  replied: { label: 'Replied', cls: 'pill-good' },
  shadow: { label: 'Shadow (not posted)', cls: '' },
  suggested: { label: 'Suggested', cls: 'pill-warn' },
  escalated: { label: 'Needs staff', cls: 'pill-bad' },
  failed: { label: 'Reply failed', cls: 'pill-bad' },
  skipped: { label: 'Skipped', cls: '' },
  done: { label: 'Done', cls: 'pill-good' },
  received: { label: 'Processing', cls: '' },
  deleted: { label: 'Deleted by writer', cls: '' },
  reply_deleted: { label: 'Reply removed', cls: '' },
};

const MODES: { id: BotSettings['mode']; label: string; hint: string }[] = [
  { id: 'off', label: 'Off', hint: 'Ignore comments' },
  { id: 'shadow', label: 'Shadow', hint: 'Decide and log, post nothing' },
  { id: 'suggest', label: 'Suggest', hint: 'Staff send each reply' },
  { id: 'auto', label: 'Auto', hint: 'Thank-yous and FAQ answers post on their own' },
];

/** Link to the comment on Facebook. post_id is "<page>_<post>", comment_id is "<post>_<comment>". */
const fbLink = (c: FbComment) => `https://www.facebook.com/${c.postId}?comment_id=${c.commentId.split('_').pop()}`;

// ---------------- Comments list ----------------

function CommentRow({ c, pageName, onChanged, notify }: { c: FbComment; pageName?: string; onChanged: () => void; notify: Notify }) {
  const [text, setText] = useState(c.replyText ?? '');
  const [busy, setBusy] = useState<string | null>(null);
  const open = ['suggested', 'escalated', 'failed', 'shadow'].includes(c.status) && !c.replyId;
  const st = STATUS[c.status] ?? { label: c.status, cls: '' };

  async function run(label: string, fn: () => Promise<unknown>, ok: string) {
    setBusy(label);
    try {
      await fn();
      notify('success', ok);
      onChanged();
    } catch (e: any) {
      notify('error', e.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <tr>
      <td className="small">
        <div>{fmtDate(c.createdTime ?? c.receivedAt)}</div>
        <div className="muted">{pageName ?? c.pageId}</div>
      </td>
      <td className="cm-text">
        <strong>{c.fromName ?? 'Someone'}</strong>
        <div>{c.message || <span className="muted">(photo or sticker)</span>}</div>
        {c.parentId && c.parentId !== c.postId && <div className="muted small">Reply inside a thread</div>}
      </td>
      <td className="small">
        <span className={`pill ${st.cls}`}>{st.label}</span>
        {c.intent && (
          <div className="muted cm-intent">
            {c.intent}
            {c.confidence != null && ` · ${Math.round(c.confidence * 100)}%`}
          </div>
        )}
        {c.error && c.status !== 'skipped' && <div className="text-bad">{c.error}</div>}
      </td>
      <td className="cm-reply">
        {open ? (
          <>
            <textarea rows={2} value={text} placeholder="Write a reply as the Page…" onChange={(e) => setText(e.target.value)} />
            <div className="btn-row">
              <button
                className="btn btn-sm btn-primary"
                disabled={!text.trim() || busy !== null}
                onClick={() =>
                  run('send', () => api(`/api/comments/${encodeURIComponent(c.commentId)}/reply`, { method: 'POST', body: JSON.stringify({ text }) }), 'Reply posted on Facebook.')
                }
              >
                {busy === 'send' ? 'Sending…' : 'Send reply'}
              </button>
              <button
                className="btn btn-sm"
                disabled={busy !== null}
                onClick={() =>
                  run('done', () => api(`/api/comments/${encodeURIComponent(c.commentId)}`, { method: 'PATCH', body: JSON.stringify({ status: 'done' }) }), 'Marked as done.')
                }
              >
                Mark done
              </button>
              <a className="btn btn-sm" href={fbLink(c)} target="_blank" rel="noreferrer">
                Open on Facebook
              </a>
            </div>
          </>
        ) : (
          <>
            {c.replyText && <div className="cm-sent">{c.replyText}</div>}
            <div className="btn-row">
              {c.replyId && (
                <button
                  className="btn btn-sm btn-danger"
                  disabled={busy !== null}
                  onClick={() => {
                    if (!confirm('Delete this reply from Facebook?')) return;
                    void run('delete', () => api(`/api/comments/${encodeURIComponent(c.commentId)}/reply`, { method: 'DELETE' }), 'Reply deleted from Facebook.');
                  }}
                >
                  {busy === 'delete' ? 'Deleting…' : 'Delete reply'}
                </button>
              )}
              <a className="btn btn-sm" href={fbLink(c)} target="_blank" rel="noreferrer">
                Open on Facebook
              </a>
            </div>
          </>
        )}
      </td>
    </tr>
  );
}

function CommentsList({ view, pageId, notify, onCounts }: { view: View; pageId: string; notify: Notify; onCounts: (c: ListResp['last7Days']) => void }) {
  const { pages } = useApp();
  const [data, setData] = useState<FbComment[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await api<ListResp>('/api/comments', { query: { view, pageId } });
      setData(r.comments);
      onCounts(r.last7Days);
      setError(null);
    } catch (e: any) {
      setError(e.message);
    }
  }, [view, pageId, onCounts]);

  useEffect(() => {
    setData(null);
    void load();
    const t = setInterval(() => void load(), 30_000); // new comments arrive by webhook
    return () => clearInterval(t);
  }, [load]);

  if (error) return <Alert>{error}</Alert>;
  if (!data) return <Spinner />;
  if (!data.length)
    return (
      <Empty title={view === 'needs_reply' ? 'Nothing needs a reply' : 'No comments yet'}>
        {view === 'needs_reply' ? 'Comments the bot leaves for staff show up here.' : 'Comments on your Page posts show up here within seconds.'}
      </Empty>
    );

  const nameOf = (id: string) => pages.find((p) => p.pageId === id)?.name;
  return (
    <div className="table-wrap">
      <table className="table cm-table">
        <thead>
          <tr>
            <th>When</th>
            <th>Comment</th>
            <th>Bot decision</th>
            <th>Reply</th>
          </tr>
        </thead>
        <tbody>
          {data.map((c) => (
            <CommentRow key={`${c.commentId}:${c.status}`} c={c} pageName={nameOf(c.pageId)} onChanged={load} notify={notify} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------------- FAQ editor ----------------

function FaqRow({ faq, onSaved, notify }: { faq?: CommentFaq; onSaved: () => void; notify: Notify }) {
  const [form, setForm] = useState({
    question: faq?.question ?? '',
    keywords: faq?.keywords.join(', ') ?? '',
    answer: faq?.answer ?? '',
    autoReply: faq?.autoReply ?? true,
    active: faq?.active ?? true,
  });
  const [busy, setBusy] = useState(false);
  const dirty =
    !faq ||
    form.question !== faq.question ||
    form.keywords !== faq.keywords.join(', ') ||
    form.answer !== faq.answer ||
    form.autoReply !== faq.autoReply ||
    form.active !== faq.active;

  async function save() {
    setBusy(true);
    try {
      if (faq) await api(`/api/comments/faqs/${faq.id}`, { method: 'PATCH', body: JSON.stringify(form) });
      else await api('/api/comments/faqs', { method: 'POST', body: JSON.stringify(form) });
      notify('success', faq ? 'FAQ saved.' : 'FAQ added.');
      if (!faq) setForm({ question: '', keywords: '', answer: '', autoReply: true, active: true });
      onSaved();
    } catch (e: any) {
      notify('error', e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!faq || !confirm(`Delete the FAQ "${faq.question}"?`)) return;
    setBusy(true);
    try {
      await api(`/api/comments/faqs/${faq.id}`, { method: 'DELETE' });
      notify('success', 'FAQ deleted.');
      onSaved();
    } catch (e: any) {
      notify('error', e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`card cm-faq ${faq && !form.active ? 'cm-off' : ''}`}>
      <div className="cm-faq-grid">
        <label className="field">
          <span>Question</span>
          <input value={form.question} placeholder="e.g. Do you fit stair runners?" onChange={(e) => setForm({ ...form, question: e.target.value })} />
        </label>
        <label className="field">
          <span>Keywords (comma separated; use + for words that must all appear)</span>
          <input value={form.keywords} placeholder="stair runner, fit + stairs" onChange={(e) => setForm({ ...form, keywords: e.target.value })} />
        </label>
        <label className="field cm-wide">
          <span>Approved answer (posted publicly as the Page)</span>
          <textarea rows={2} value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} />
        </label>
      </div>
      <div className="cm-faq-foot">
        <label className="check">
          <input type="checkbox" checked={form.autoReply} onChange={(e) => setForm({ ...form, autoReply: e.target.checked })} /> Bot may post this on its own
        </label>
        {faq && (
          <label className="check">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> In use
          </label>
        )}
        <div className="btn-row">
          {faq && (
            <button className="btn btn-sm btn-danger" disabled={busy} onClick={() => void remove()}>
              Delete
            </button>
          )}
          <button className="btn btn-sm btn-primary" disabled={busy || !dirty || !form.question.trim() || !form.answer.trim()} onClick={() => void save()}>
            {busy ? 'Saving…' : faq ? 'Save' : 'Add FAQ'}
          </button>
        </div>
      </div>
    </div>
  );
}

function FaqEditor({ notify }: { notify: Notify }) {
  const [faqs, setFaqs] = useState<CommentFaq[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      setFaqs((await api<{ faqs: CommentFaq[] }>('/api/comments/faqs')).faqs);
    } catch (e: any) {
      setError(e.message);
    }
  }, []);
  useEffect(() => void load(), [load]);

  if (error) return <Alert>{error}</Alert>;
  if (!faqs) return <Spinner />;
  return (
    <div className="cm-faqs">
      <p className="muted">
        The bot answers a question only when it matches one of these. A keyword is a phrase (<code>twist carpet</code>) or words that must all appear, joined by +
        (<code>how long + visit</code>). A comment matching a phrase, a + keyword or two keywords gets the answer automatically in Auto mode; a single-word match is left as a
        suggestion for staff.
      </p>
      {faqs.map((f) => (
        <FaqRow key={`${f.id}:${f.updatedAt}`} faq={f} onSaved={load} notify={notify} />
      ))}
      <h3>Add an FAQ</h3>
      <FaqRow onSaved={load} notify={notify} />
    </div>
  );
}

// ---------------- Settings ----------------

function SettingsRow({ s, notify }: { s: BotSettings; notify: Notify }) {
  const [cur, setCur] = useState(s);
  const [busy, setBusy] = useState(false);

  async function save(patch: Partial<BotSettings>) {
    if (patch.mode === 'auto' && !confirm(`Switch "${s.name ?? s.pageId}" to Auto? The bot will post thank-yous and FAQ answers on Facebook by itself.`)) return;
    setBusy(true);
    try {
      const next = await api<BotSettings>(`/api/comments/settings/${s.pageId}`, { method: 'PATCH', body: JSON.stringify(patch) });
      setCur({ ...cur, ...next });
      notify('success', `Saved settings for ${s.name ?? s.pageId}.`);
    } catch (e: any) {
      notify('error', e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <tr>
      <td>
        <strong>{s.name ?? s.pageId}</strong>
      </td>
      <td>
        <div className="segmented" role="group" aria-label={`Bot mode for ${s.name ?? s.pageId}`}>
          {MODES.map((m) => (
            <button key={m.id} className={cur.mode === m.id ? 'on' : ''} title={m.hint} disabled={busy} onClick={() => cur.mode !== m.id && void save({ mode: m.id })}>
              {m.label}
            </button>
          ))}
        </div>
        <div className="muted small cm-mode-hint">{MODES.find((m) => m.id === cur.mode)?.hint}</div>
      </td>
      <td>
        <input
          className="cm-num"
          type="number"
          min={0}
          max={1000}
          defaultValue={cur.maxPerHour}
          disabled={busy}
          aria-label="Auto replies per hour"
          onBlur={(e) => Number(e.target.value) !== cur.maxPerHour && void save({ maxPerHour: Number(e.target.value) })}
        />
      </td>
      <td>
        <label className="check">
          <input type="checkbox" checked={cur.hideSpam} disabled={busy} onChange={(e) => void save({ hideSpam: e.target.checked })} /> Hide spam
        </label>
        <label className="check">
          <input type="checkbox" checked={cur.holdingReply} disabled={busy} onChange={(e) => void save({ holdingReply: e.target.checked })} /> Holding reply: “We'll message you” on unanswered questions (Auto only)
        </label>
      </td>
    </tr>
  );
}

function SettingsTable({ notify }: { notify: Notify }) {
  const [rows, setRows] = useState<BotSettings[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api<{ pages: BotSettings[] }>('/api/comments/settings')
      .then((r) => setRows(r.pages))
      .catch((e) => setError(e.message));
  }, []);
  if (error) return <Alert>{error}</Alert>;
  if (!rows) return <Spinner />;
  if (!rows.length) return <Empty title="No connected pages">Connect a Page under Linked pages first.</Empty>;
  return (
    <>
      <p className="muted">
        Start each Page in <strong>Shadow</strong> and check the decisions under Bot activity, then move to <strong>Suggest</strong>, then <strong>Auto</strong>. Complaints and unknown questions always go to
        staff.
      </p>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Page</th>
              <th>Mode</th>
              <th>Auto replies / hour</th>
              <th>Extras</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <SettingsRow key={s.pageId} s={s} notify={notify} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ---------------- Page ----------------

export default function CommentsPage() {
  const [view, setView] = useState<View>('needs_reply');
  const [pageId, setPageId] = useState('all');
  const [msg, setMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [counts, setCounts] = useState<ListResp['last7Days'] | null>(null);
  const notify = useCallback<Notify>((kind, text) => setMsg({ kind, text }), []);
  const isList = view === 'needs_reply' || view === 'bot' || view === 'all';

  return (
    <section>
      <header className="page-head">
        <h1>Facebook comments</h1>
        <p className="muted">The bot thanks people for kind comments and answers known questions. Anything else lands here for staff to answer.</p>
      </header>
      <RequireAccount>
        {counts && (
          <div className="kpis">
            <div className="kpi">
              <strong>{counts.needsReply}</strong>
              <span>Need a reply (7 days)</span>
            </div>
            <div className="kpi">
              <strong>{counts.replied}</strong>
              <span>Replied (7 days)</span>
            </div>
            <div className="kpi">
              <strong>{counts.total}</strong>
              <span>Comments (7 days)</span>
            </div>
          </div>
        )}
        <div className="toolbar">
          <div className="segmented" role="tablist" aria-label="Comments view">
            {VIEWS.map((v) => (
              <button key={v.id} role="tab" aria-selected={view === v.id} className={view === v.id ? 'on' : ''} onClick={() => setView(v.id)}>
                {v.label}
              </button>
            ))}
          </div>
          {isList && <PageSelect value={pageId} onChange={setPageId} />}
        </div>
        {msg && (
          <Alert kind={msg.kind} onClose={() => setMsg(null)}>
            {msg.text}
          </Alert>
        )}
        {isList && <CommentsList view={view} pageId={pageId} notify={notify} onCounts={setCounts} />}
        {view === 'faqs' && <FaqEditor notify={notify} />}
        {view === 'settings' && <SettingsTable notify={notify} />}
      </RequireAccount>
    </section>
  );
}
