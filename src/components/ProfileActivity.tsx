/** Profile bottom: a full-width 26-week activity calendar with a summary, and a compact earned-badges strip. */
import { useMemo, useState } from 'react';
import BadgeShowcase from './layout/BadgeShowcase';
import type { AwardEvent } from '../lib/gamification';
import { BADGES, computeBadgeStats } from '../lib/badges';
import { getAllPracticeProblems } from '../lib/contentTree';

const WEEKS = 26;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function ActivityCalendar({ events }: { events: AwardEvent[] }) {
  const { cells, months, active, current, best } = useMemo(() => {
    const perDay = new Map<string, number>();
    events.forEach((e) => perDay.set(e.date, (perDay.get(e.date) ?? 0) + 1));
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const start = new Date(today); start.setDate(start.getDate() - (WEEKS * 7 - 1) - start.getDay() + 0);
    const out: { date: string; n: number; future: boolean }[] = [];
    const ms: { col: number; label: string }[] = [];
    for (let i = 0; i < WEEKS * 7 + today.getDay() + 1 && out.length < (WEEKS + 1) * 7; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const key = iso(d);
      if (d.getDate() <= 7 && d.getDay() === 0) ms.push({ col: Math.floor(i / 7), label: d.toLocaleString('en', { month: 'short' }) });
      out.push({ date: key, n: perDay.get(key) ?? 0, future: d > today });
    }
    // streaks over the whole history
    const days = [...perDay.keys()].sort();
    let bestRun = 0, run = 0, prev: Date | null = null;
    for (const k of days) { const d = new Date(`${k}T00:00:00`); run = prev && (d.getTime() - prev.getTime()) / 864e5 === 1 ? run + 1 : 1; bestRun = Math.max(bestRun, run); prev = d; }
    let cur = 0; const c = new Date(today);
    if (!perDay.has(iso(c))) c.setDate(c.getDate() - 1);
    while (perDay.has(iso(c))) { cur++; c.setDate(c.getDate() - 1); }
    return { cells: out, months: ms, active: out.filter((x) => x.n > 0).length, current: cur, best: bestRun };
  }, [events]);
  const level = (n: number) => (n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 7 ? 3 : 4);
  return (
    <div className="pf-cal-wrap">
      <ul className="pf-cal-stats">
        <li><b>{active}</b><span>active days (26 weeks)</span></li>
        <li><b>{current}</b><span>current streak</span></li>
        <li><b>{best}</b><span>best streak</span></li>
      </ul>
      <div className="pf-cal-scroll">
        <div className="pf-cal-months" style={{ gridTemplateColumns: `repeat(${Math.ceil(cells.length / 7)}, minmax(10px, 18px))` }}>
          {months.map((m) => <span key={`${m.col}-${m.label}`} style={{ gridColumn: m.col + 1 }}>{m.label}</span>)}
        </div>
        <div className="pf-cal" style={{ gridTemplateColumns: `repeat(${Math.ceil(cells.length / 7)}, minmax(10px, 18px))` }} role="img" aria-label={`${active} active days in the last 26 weeks`}>
          {cells.map((c) => <i key={c.date} data-l={c.future ? 'f' : level(c.n)} title={`${c.date}: ${c.n} activit${c.n === 1 ? 'y' : 'ies'}`} />)}
        </div>
        <div className="pf-cal-legend"><span>Less</span>{[0, 1, 2, 3, 4].map((l) => <i key={l} data-l={l} />)}<span>More</span></div>
      </div>
    </div>
  );
}

export function BadgeStrip({ events, points, streak, signedIn }: { events: AwardEvent[]; points: number; streak: number; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const stats = computeBadgeStats(events, points, streak, signedIn, getAllPracticeProblems());
  const earned = BADGES.filter((b) => b.checkUnlocked(stats));
  return (
    <div>
      <div className="pf-badge-head">
        <p><b>{earned.length}</b> of {BADGES.length} earned</p>
        <button type="button" className="pf-link-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? 'Hide all badges' : 'See all badges'}</button>
      </div>
      {earned.length > 0 ? (
        <ul className="pf-badges">{earned.map((b) => <li key={b.id} data-r={b.rarity} title={b.description}><b>{b.title}</b><span>{b.rarity}</span></li>)}</ul>
      ) : <p className="pf-hint">Badges appear here as you learn and practise.</p>}
      {open && <div className="pf-badge-all"><BadgeShowcase /></div>}
    </div>
  );
}
