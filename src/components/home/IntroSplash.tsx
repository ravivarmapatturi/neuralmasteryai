/**
 * Short intro on the first home-page visit of a browser session: a dark screen, the logo's
 * learning curve draws itself, the name fades in, then the site appears. ~1.5 s; skipped for
 * reduced motion; click or any key skips it.
 */
import { useEffect, useState } from 'react';

const KEY = 'nm-intro-seen';

function shouldShow() {
  if (typeof window === 'undefined') return false;
  try {
    if (sessionStorage.getItem(KEY)) return false;
  } catch { /* storage blocked: still show once per load */ }
  return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export default function IntroSplash() {
  const [phase, setPhase] = useState<'on' | 'leaving' | 'off'>(() => (shouldShow() ? 'on' : 'off'));

  useEffect(() => {
    if (phase !== 'on') return undefined;
    try { sessionStorage.setItem(KEY, '1'); } catch { /* ignore */ }
    const leave = () => setPhase('leaving');
    const t1 = window.setTimeout(leave, 1300);
    window.addEventListener('keydown', leave, { once: true });
    return () => { window.clearTimeout(t1); window.removeEventListener('keydown', leave); };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'leaving') return undefined;
    const t = window.setTimeout(() => setPhase('off'), 450);
    return () => window.clearTimeout(t);
  }, [phase]);

  if (phase === 'off') return null;
  return (
    <div className={`nm-intro${phase === 'leaving' ? ' is-leaving' : ''}`} onClick={() => setPhase('leaving')} role="presentation">
      <div className="nm-intro-mark">
        <svg viewBox="0 0 64 64" width="96" height="96" fill="none" aria-hidden="true">
          <rect width="64" height="64" rx="15" fill="#06281b" />
          <path className="nm-intro-curve" d="M11 48C24 48 27 43 31 32S38 17 44 17" stroke="#4ade80" strokeWidth="6.5" strokeLinecap="round" pathLength={1} />
          <circle className="nm-intro-dot" cx="50.5" cy="17" r="6" fill="#ffd84d" />
        </svg>
        <span className="nm-intro-name">Neural Mastery</span>
      </div>
    </div>
  );
}
