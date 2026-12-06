import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import './siteTour.css';

const SEEN_KEY = 'nm-site-tour-seen';

const STEPS = [
  { title: 'Welcome to Neural Mastery', to: '/', body: 'Learn AI from first principles and stay ahead of the curve. This short tour shows the three things you will use most. Press Next, or skip it at any time.' },
  { title: 'Learn, step by step', to: '/learn', body: 'Every topic in one place, in reading order: from the maths, through transformers, to LLMs, RAG and agents.' },
  { title: 'A topic page', to: '/docs/deep-learning/attention-transformers', body: 'Each topic opens with a 3D lesson at the top: play it step by step and watch every number get computed. Scroll down for the full written notes, code you can run, and the trade-offs.' },
  { title: 'Interview practice', to: '/interview', body: 'Pick a topic card on the left, then press Start on the right. Answer out loud in a mock interview, or work through the questions and bookmark the ones to revisit.' },
  { title: 'Your progress', to: '/progress', body: 'Mark topics as understood and come back here to continue where you left off and see what is due for review.' },
];

function hasSeenTour() {
  try { return sessionStorage.getItem(SEEN_KEY) === '1'; } catch { return true; } // Storage blocked: don't show the tour on every visit.
}

function rememberTourSeen() {
  try { sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* Tour simply won't be remembered. */ }
}

/** Guide shown once per browser session (each new visit) to the site's main areas. Mounted once around the routes so it follows the visitor between pages, but it only starts on the home page, so a visitor landing on a lesson is never interrupted. */
export default function SiteTour() {
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const replay = params.get('tour') === '1';
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);

  // Decided in an effect, and skipped for automated browsers, so prerendered HTML and search snapshots never contain the tour.
  useEffect(() => {
    if (replay || (pathname === '/' && !navigator.webdriver && !hasSeenTour())) { rememberTourSeen(); setStep(0); setOpen(true); }
  }, [replay, pathname]);

  useEffect(() => { if (open) cardRef.current?.focus({ preventScroll: true }); }, [open]);

  // Navigating somewhere the tour did not send you counts as skipping it.
  useEffect(() => {
    if (open && pathname !== STEPS[step].to) { rememberTourSeen(); setOpen(false); }
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => {
    rememberTourSeen();
    setOpen(false);
    if (replay) setParams({}, { replace: true });
  };

  const goTo = (next: number) => {
    setStep(next);
    navigate(STEPS[next].to);
  };

  if (!open) return null;
  const current = STEPS[step];
  const last = step === STEPS.length - 1;
  return (
    <div ref={cardRef} className="nm-tour" role="dialog" aria-labelledby="nm-tour-title" tabIndex={-1} data-pagefind-ignore onKeyDown={(event) => { if (event.key === 'Escape') close(); }}>
      <div className="nm-tour__top">
        <span aria-live="polite">Site tour, {step + 1} of {STEPS.length}</span>
        <button type="button" className="nm-tour__skip" onClick={close}>Skip tour</button>
      </div>
      <h2 id="nm-tour-title">{current.title}</h2>
      <p>{current.body}</p>
      <div className="nm-tour__actions">
        <button type="button" disabled={step === 0} onClick={() => goTo(step - 1)}>Back</button>
        <button type="button" className="nm-tour__next" onClick={() => last ? close() : goTo(step + 1)}>{last ? 'Done' : 'Next'}</button>
      </div>
    </div>
  );
}
