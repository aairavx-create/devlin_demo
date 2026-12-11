/**
 * Public legal pages: /privacy (privacy + cookies) and /data-deletion (how to have your data deleted).
 * Linked from the website footer and given to Meta as the app's Privacy Policy and User data deletion URLs.
 * Keep these true to what the system really does (backend: devlin_demo_backend). Edit LEGAL below for
 * contact details and the "last updated" date.
 */
import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BRAND, STORES } from '../home/content';
import '../home/home.css';
import '../visit/visit.css';
import './legal.css';

export const LEGAL = {
  updated: '9 December 2026',
  /** Optional privacy contact email; leave empty to show phone and post only. */
  email: '',
  postal: STORES[0] ? `${BRAND.fullName}, ${STORES[0].address}` : BRAND.fullName,
};

const tel = (n: string) => `tel:${n.replace(/\s/g, '')}`;

function LegalLayout({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} | ${BRAND.fullName}`;
    // Links such as /privacy#cookies: jump to the section once it has rendered.
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [title]);
  return (
    <div className="hp vp lg">
      <header className="vp-header">
        <div className="vp-wrap lg-wrap vp-header-inner">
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
      <main className="vp-wrap lg-wrap vp-main" id="top">
        <h1 className="vp-title">{title}</h1>
        <p className="vp-muted">Last updated {LEGAL.updated}</p>
        {children}
        <nav className="lg-foot" aria-label="Legal">
          <Link to="/privacy">Privacy policy</Link>
          <Link to="/data-deletion">Data deletion</Link>
          <Link to="/">Back to the website</Link>
        </nav>
      </main>
    </div>
  );
}

function Contact() {
  return (
    <ul>
      {STORES.map((s) => (
        <li key={s.name}>
          {s.name} store: <a href={tel(s.phone)}>{s.phone}</a>
        </li>
      ))}
      {LEGAL.email && (
        <li>
          Email: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
        </li>
      )}
      <li>Post: {LEGAL.postal}</li>
      <li>
        A message to our Facebook Page:{' '}
        <a href={BRAND.social.facebook} target="_blank" rel="noreferrer">
          {BRAND.social.facebook.replace(/^https:\/\/(www\.)?/, '')}
        </a>
      </li>
    </ul>
  );
}

export function PrivacyPage() {
  return (
    <LegalLayout title="Privacy policy">
      <p>
        This policy explains what personal information {BRAND.fullName} (“we”, “us”) collects through this website, our chat assistant, WhatsApp and our Facebook and Instagram pages,
        why we use it and the choices you have. We are the controller of this information under UK data protection law (UK GDPR and the Data Protection Act 2018).
      </p>

      <h2>What we collect</h2>
      <h3>Website chat and bookings</h3>
      <p>
        When you use the chat assistant on this website, we keep the messages you send and the details you give us, such as your name, phone number, address, the service you
        are interested in, and the date and time of any measuring visit or call back you book.
      </p>
      <h3>WhatsApp</h3>
      <p>
        If you give us your number for a booking, we may send booking confirmations, changes and reminders by WhatsApp. If you message our WhatsApp number, we keep your number
        and messages so we can answer you and manage your booking.
      </p>
      <h3>Comments on our Facebook Page</h3>
      <p>
        When you comment on a post on our Facebook Page, we receive the comment from Facebook: the text, the time, the post it belongs to and, where Facebook provides them, your
        name and Facebook ID. An automated assistant reads each comment so that we can thank you or answer common questions (for example about carpet types, care or our
        measuring service) with replies our team has approved. Comments that need a person, such as complaints or questions it cannot answer, are passed to our staff. We keep
        a record of the comment, how it was handled and our reply.
      </p>
      <h3>Facebook and Instagram lead forms</h3>
      <p>
        If you fill in one of our lead forms on Facebook or Instagram, we receive the details you enter (for example your name, phone number, email and what you are interested
        in) so that we can contact you.
      </p>
      <h3>Staff accounts</h3>
      <p>Our staff sign in to our dashboard with Facebook to manage our business Pages. We store the access needed to do this, encrypted.</p>

      <h2>Why we use it</h2>
      <ul>
        <li>To answer your questions and comments, and to call you back when you ask us to.</li>
        <li>To book, change and remind you about measuring visits (steps you ask us to take before a purchase).</li>
        <li>To follow up enquiries from our lead forms.</li>
        <li>To run and improve our customer service, and to keep our systems secure (our legitimate interests).</li>
        <li>To meet our legal and accounting obligations.</li>
      </ul>
      <p>We do not sell your information, and we do not use it for automated decisions that have legal or similarly significant effects on you.</p>

      <h2>Who we share it with</h2>
      <ul>
        <li>Meta Platforms (Facebook, Instagram and WhatsApp), which delivers comments, lead forms and messages between you and us.</li>
        <li>Fly.io, which hosts our website and systems, and Supabase, which hosts our database.</li>
        <li>An independent fitter, only if you ask us for a fitter referral.</li>
        <li>Authorities, if the law requires it.</li>
      </ul>
      <p>
        Our hosting and database servers are in Singapore, so your information is transferred outside the UK. Our providers protect it with the safeguards required by UK law,
        such as standard contractual clauses.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep your information only for as long as we need it to deal with your enquiry, booking or comment, and to meet our legal and accounting obligations. After that it
        is deleted. You can ask us to delete it sooner (see below).
      </p>

      <h2 id="cookies">Cookies and browser storage</h2>
      <p>
        This website does not use advertising or analytics cookies. The chat assistant stores a chat ID in your browser’s local storage so your conversation continues if you
        reload the page. You can remove it at any time by clearing your browser’s site data.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask us for a copy of your information, ask us to correct or delete it, object to or restrict how we use it, and ask to receive it in a portable format. To
        delete your information, follow the steps on our <Link to="/data-deletion">data deletion page</Link>. You can also delete or hide your own comments on Facebook at any
        time.
      </p>
      <p>
        If you are unhappy with how we have handled your information, please tell us first. You also have the right to complain to the Information Commissioner’s Office
        (ICO): <a href="https://ico.org.uk/make-a-complaint/">ico.org.uk/make-a-complaint</a>.
      </p>

      <h2>Contact us</h2>
      <Contact />
    </LegalLayout>
  );
}

export function DataDeletionPage() {
  return (
    <LegalLayout title="Delete your data">
      <p>
        You can ask {BRAND.fullName} to delete the personal information we hold about you, including your chat messages and bookings, WhatsApp messages, comments we received
        from our Facebook Page and lead form details.
      </p>

      <h2>How to ask</h2>
      <ol>
        <li>
          Contact us using any of the options below and say <strong>“Please delete my data”</strong>.
        </li>
        <li>
          Tell us how to find your information: the phone number you used, your booking reference, or your name as it appears on Facebook (and which post you commented on, if
          it is about a comment).
        </li>
        <li>We may ask a question to check the request comes from you.</li>
      </ol>
      <Contact />

      <h2>What happens next</h2>
      <ul>
        <li>We confirm we have received your request and delete your information within 30 days.</li>
        <li>We tell you when it is done.</li>
        <li>
          If we must keep something by law (for example records of a completed sale for accounting), we keep only that, for no longer than required, and tell you what we kept.
        </li>
      </ul>

      <h2>Your comments on Facebook</h2>
      <p>
        Comments you post on our Facebook Page are yours: you can edit or delete them on Facebook at any time. When a comment is deleted, we stop using it, and we delete our copy
        when you ask us to. Any reply we posted can be removed too; just ask.
      </p>

      <h2>If you signed in with Facebook</h2>
      <p>
        Only our staff sign in to our systems with Facebook. To remove our access to your Facebook account, open Facebook, go to <strong>Settings &amp; privacy</strong> &gt;{' '}
        <strong>Settings</strong> &gt; <strong>Apps and websites</strong>, choose our app and select <strong>Remove</strong>. Then contact us as above if you would also like the
        information we stored deleted.
      </p>

      <p>
        See our <Link to="/privacy">privacy policy</Link> for more about how we use your information.
      </p>
    </LegalLayout>
  );
}
