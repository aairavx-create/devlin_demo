/**
 * "Your visit" page: /visit/<token>, opened from the link in WhatsApp booking messages.
 * Shows the measuring visit and lets the customer reschedule or cancel it.
 * The token is signed by the backend (chatbot/visit.ts), so it only opens its own booking.
 * API: GET/POST {AGENT_URL}/api/widget/visit/<token> (public, no API key).
 * Styles: ./visit.css (vp- classes) on top of the website's hp- tokens and buttons.
 */
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AGENT_URL } from '../api';
import { BRAND } from '../home/content';
import '../home/home.css';
import './visit.css';

type VisitView = {
  ref: string;
  name: string;
  date: string;
  time: string;
  dateLabel: string;
  timeLabel: string;
  address: string;
  state: 'upcoming' | 'cancelled' | 'past';
  canChange: boolean;
  cutoffHours: number;
  days: { date: string; label: string; slots: { id: string; time: string; label: string }[] }[];
};

type Mode = 'view' | 'reschedule' | 'cancel';
type Done = { kind: 'moved' | 'cancelled'; text: string } | null;

const tel = (n: string) => `tel:${n.replace(/\s/g, '')}`;

async function call(token: string, body?: object): Promise<{ view?: VisitView; error?: string; status: number }> {
  const res = await fetch(`${AGENT_URL}/api/widget/visit/${encodeURIComponent(token)}`, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { ...json, status: res.status };
}

/** "Tue 22 Dec" → { day: "Tue", rest: "22 Dec" } for the two-line day buttons. */
const splitDay = (label: string) => {
  const [day, ...rest] = label.split(' ');
  return { day, rest: rest.join(' ') };
};

export default function VisitPage() {
  const { token = '' } = useParams();
  const [view, setView] = useState<VisitView | null>(null);
  const [loadError, setLoadError] = useState('');
  const [mode, setMode] = useState<Mode>('view');
  const [day, setDay] = useState('');
  const [slotId, setSlotId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<Done>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = `Your measuring visit | ${BRAND.fullName}`;
    call(token)
      .then((r) => (r.view ? setView(r.view) : setLoadError(r.error || 'We could not load your visit.')))
      .catch(() => setLoadError('We could not reach our booking system. Please check your connection and try again.'));
  }, [token]);

  // Move focus to the panel that just opened, for keyboard and screen reader users.
  useEffect(() => {
    if (mode !== 'view') panelRef.current?.focus();
  }, [mode]);

  const openMode = (m: Mode) => {
    setMode(m);
    setError('');
    setDone(null);
    setSlotId('');
    setDay(m === 'reschedule' ? (view?.days[0]?.date ?? '') : '');
  };

  async function submit(body: object, kind: 'moved' | 'cancelled') {
    setBusy(true);
    setError('');
    try {
      const r = await call(token, body);
      if (r.view) setView(r.view);
      if (r.status !== 200) {
        setError(r.error || 'Something went wrong. Please try again.');
        if (r.view && !r.view.canChange) setMode('view');
        setSlotId('');
        return;
      }
      const v = r.view!;
      setDone(
        kind === 'moved'
          ? { kind, text: `Your visit is now on ${v.dateLabel} at ${v.timeLabel}.` }
          : { kind, text: `Your visit on ${v.dateLabel} at ${v.timeLabel} has been cancelled.` }
      );
      setMode('view');
    } catch {
      setError('We could not reach our booking system. Please check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  const days = view?.days ?? [];
  const pickedDay = days.find((d) => d.date === day);
  const pickedSlot = pickedDay?.slots.find((s) => s.id === slotId);

  return (
    <div className="hp vp">
      <header className="vp-header">
        <div className="vp-wrap vp-header-inner">
          <Link to="/" className="hp-logo vp-logo" aria-label={`${BRAND.fullName} home`}>
            <span className="hp-wordmark">
              <strong>{BRAND.name}</strong>
              <small>{BRAND.tagline}</small>
            </span>
          </Link>
          <a className="vp-call" href={tel(BRAND.mainPhone)}>
            <span className="vp-call-label">Questions?</span> {BRAND.mainPhone}
          </a>
        </div>
      </header>

      <main className="vp-wrap vp-main" id="top">
        {!view && !loadError && (
          <p className="vp-loading" role="status">
            Loading your visit…
          </p>
        )}

        {loadError && (
          <section className="vp-card vp-card-plain" aria-labelledby="vp-err-title">
            <h1 id="vp-err-title" className="vp-title">
              We couldn&apos;t find that visit
            </h1>
            <p className="vp-muted">{loadError}</p>
            <p className="vp-muted">
              Call us on <a href={tel(BRAND.mainPhone)}>{BRAND.mainPhone}</a> and we&apos;ll sort it out.
            </p>
            <Link className="hp-btn hp-btn-outline vp-btn-block" to="/">
              Go to our website
            </Link>
          </section>
        )}

        {view && (
          <>
            <p className="vp-eyebrow">{view.name ? `Hi ${view.name}, here's your` : 'Your'} free measuring visit</p>

            {done && (
              <div className={`vp-banner ${done.kind === 'moved' ? 'vp-banner-ok' : 'vp-banner-cancel'}`} role="status">
                <strong>{done.kind === 'moved' ? 'Visit moved' : 'Visit cancelled'}</strong>
                <span>{done.text} You&apos;ll get the details on WhatsApp in a moment.</span>
              </div>
            )}

            <section className={`vp-card vp-ticket vp-${view.state}`} aria-labelledby="vp-when">
              <div className="vp-ticket-top">
                <span className={`vp-chip vp-chip-${view.state}`}>
                  {view.state === 'upcoming' ? 'Booked' : view.state === 'cancelled' ? 'Cancelled' : 'Visit done'}
                </span>
                <span className="vp-ref">Ref {view.ref}</span>
              </div>

              <h1 id="vp-when" className="vp-when">
                <span className="vp-when-day">{view.dateLabel}</span>
                <span className="vp-when-time">{view.timeLabel}</span>
              </h1>
              <div className="vp-tape" aria-hidden="true" />

              <dl className="vp-facts">
                <div>
                  <dt>Address</dt>
                  <dd>{view.address}</dd>
                </div>
                <div>
                  <dt>What happens</dt>
                  <dd>One of our team measures each room and tells you exactly what to order. Please make sure we can reach every room.</dd>
                </div>
              </dl>

              {view.state === 'upcoming' && view.canChange && mode === 'view' && (
                <div className="vp-actions">
                  <button type="button" className="hp-btn hp-btn-green" onClick={() => openMode('reschedule')} disabled={!days.length}>
                    Reschedule
                  </button>
                  <button type="button" className="hp-btn hp-btn-outline" onClick={() => openMode('cancel')}>
                    Cancel visit
                  </button>
                  {!days.length && <p className="vp-note">There are no other free times right now. Please call us to change your visit.</p>}
                </div>
              )}

              {view.state === 'upcoming' && !view.canChange && (
                <p className="vp-note">
                  Your visit is less than {view.cutoffHours} hours away, so it can&apos;t be changed online. To change it, call us on{' '}
                  <a href={tel(BRAND.mainPhone)}>{BRAND.mainPhone}</a>.
                </p>
              )}

              {view.state === 'cancelled' && (
                <div className="vp-actions">
                  <Link className="hp-btn hp-btn-tape" to="/?book=measure">
                    Book a new visit
                  </Link>
                </div>
              )}
            </section>

            {error && (
              <p className="vp-error" role="alert">
                {error}
              </p>
            )}

            {mode === 'reschedule' && (
              <section className="vp-card vp-panel" aria-labelledby="vp-re-title" ref={panelRef} tabIndex={-1}>
                <h2 id="vp-re-title" className="vp-panel-title">
                  Pick a new day
                </h2>
                <div className="vp-days" role="group" aria-label="Days with free times">
                  {days.map((d) => {
                    const { day: wd, rest } = splitDay(d.label);
                    return (
                      <button
                        key={d.date}
                        type="button"
                        className={`vp-day${d.date === day ? ' on' : ''}`}
                        aria-pressed={d.date === day}
                        onClick={() => {
                          setDay(d.date);
                          setSlotId('');
                        }}
                      >
                        <span className="vp-day-wd">{wd}</span>
                        <span className="vp-day-date">{rest}</span>
                        <span className="vp-day-n">
                          {d.slots.length} free
                        </span>
                      </button>
                    );
                  })}
                </div>

                {pickedDay && (
                  <>
                    <h3 className="vp-panel-sub">Free times on {pickedDay.label}</h3>
                    <div className="vp-times" role="group" aria-label={`Free times on ${pickedDay.label}`}>
                      {pickedDay.slots.map((s) => (
                        <button key={s.id} type="button" className={`vp-time${s.id === slotId ? ' on' : ''}`} aria-pressed={s.id === slotId} onClick={() => setSlotId(s.id)}>
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                <div className="vp-confirm">
                  <p className="vp-confirm-text" aria-live="polite">
                    {pickedSlot ? (
                      <>
                        Move to <strong>{pickedDay!.label} at {pickedSlot.label}</strong>?
                      </>
                    ) : (
                      'Choose a day and a time.'
                    )}
                  </p>
                  <div className="vp-actions">
                    <button
                      type="button"
                      className="hp-btn hp-btn-green"
                      disabled={!pickedSlot || busy}
                      onClick={() => submit({ action: 'reschedule', slotId }, 'moved')}
                    >
                      {busy ? 'Saving…' : 'Confirm new time'}
                    </button>
                    <button type="button" className="hp-btn hp-btn-outline" disabled={busy} onClick={() => openMode('view')}>
                      Keep current time
                    </button>
                  </div>
                </div>
              </section>
            )}

            {mode === 'cancel' && (
              <section className="vp-card vp-panel vp-panel-cancel" aria-labelledby="vp-cx-title" ref={panelRef} tabIndex={-1}>
                <h2 id="vp-cx-title" className="vp-panel-title">
                  Cancel your visit?
                </h2>
                <p className="vp-muted">
                  We won&apos;t come to measure on {view.dateLabel} at {view.timeLabel}. You can book a new visit at any time.
                </p>
                <div className="vp-actions">
                  <button type="button" className="hp-btn vp-btn-danger" disabled={busy} onClick={() => submit({ action: 'cancel' }, 'cancelled')}>
                    {busy ? 'Cancelling…' : 'Yes, cancel visit'}
                  </button>
                  <button type="button" className="hp-btn hp-btn-outline" disabled={busy} onClick={() => openMode('view')}>
                    Keep my visit
                  </button>
                </div>
              </section>
            )}

            <p className="vp-help">
              Need help? Call <a href={tel(BRAND.mainPhone)}>{BRAND.mainPhone}</a> or reply to our WhatsApp message.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
