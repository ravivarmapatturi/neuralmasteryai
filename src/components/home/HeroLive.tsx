/**
 * Makes the two hero promises visible instead of static text:
 * "Learn AI from first principles" -> a topic that changes every few seconds;
 * "Stay ahead of the curve" -> the latest real additions with their dates.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HERO_TOPICS, WHATS_NEW } from '../../data/whatsNew';

const fmt = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
function daysAgo(d: string) {
  const n = Math.round((Date.now() - new Date(`${d}T00:00:00`).getTime()) / 86400000);
  return n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`;
}

function useCycle(n: number, ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = window.setInterval(() => setI((x) => (x + 1) % n), ms);
    return () => window.clearInterval(t);
  }, [n, ms]);
  return i;
}

export function HeroTopic() {
  const i = useCycle(HERO_TOPICS.length, 2200);
  const t = HERO_TOPICS[i];
  return (
    <p className="nm-hero2-live">
      <span className="nm-hero2-live-k">Learn</span>
      <Link key={t.title} to={t.href} className="nm-hero2-rot">{t.title}</Link>
      <span className="nm-hero2-live-rest">step by step, with every number computed in front of you</span>
    </p>
  );
}

export function HeroLatest() {
  const i = useCycle(WHATS_NEW.length, 3200);
  const n = WHATS_NEW[i];
  return (
    <p className="nm-hero2-live nm-hero2-live--new">
      <span className="nm-hero2-pulse" aria-hidden="true" />
      <span className="nm-hero2-live-k">Updated {daysAgo(WHATS_NEW[0].date)}</span>
      <Link key={n.title} to={n.href} className="nm-hero2-rot nm-hero2-rot--new">
        <span className="nm-hero2-date">{fmt(n.date)}</span>{n.title}
      </Link>
    </p>
  );
}
