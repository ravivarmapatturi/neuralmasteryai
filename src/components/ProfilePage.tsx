/**
 * Profile, redesigned around what the site is now: Learn (written pages + 3D lessons) and Interview practice.
 * Hero (avatar, name, rank, streak) → two progress rings (Learn pages completed, interview questions practised)
 * with the next step for each → breakdown by area → activity calendar → badges.
 */
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import Navbar from './layout/Navbar';
import { ActivityCalendar, BadgeStrip } from './ProfileActivity';
import Pseudo3DAvatar from './Pseudo3DAvatar';
import { useAuth } from '../contexts/AuthContext';
import { useGamification } from '../contexts/GamificationContext';
import { useProgress } from '../contexts/ProgressContext';
import { useInterviewLearning } from '../contexts/InterviewLearningContext';
import { levelForPoints, hasAward } from '../lib/gamification';
import { rankForLevel } from '../lib/rankTiers';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { getFlatPages } from '../lib/contentTree';
import { useFocusTimer } from '../contexts/FocusTimerContext';
import { allTimeFocusSeconds, formatFocusTime, todayFocusSeconds, weekFocusSeconds } from '../lib/focusTimer';
import { SECTION_META } from '../data/sectionMeta';
import practice from '../data/interviewPractice.json';
import './profile.css';

type Topic = { id: string; title: string; group: string; questions: { id: string }[] };
const TOPICS = practice.topics as Topic[];
const GROUPS = (practice.groups as { id: string; title: string }[]);
const TOTAL_Q = TOPICS.reduce((n, t) => n + t.questions.length, 0);

function Ring({ pct, color, size = 148 }: { pct: number; color: string; size?: number }) {
  const r = (size - 16) / 2, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="pf-ring" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--pf-track)" strokeWidth={12} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={12} strokeLinecap="round"
        strokeDasharray={`${Math.max(0.0001, pct) * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="48%" textAnchor="middle" dominantBaseline="middle" className="pf-ring-pct">{`${Math.round(pct * 100)}%`}</text>
    </svg>
  );
}

function Bars({ rows, color }: { rows: { label: string; done: number; total: number; href?: string }[]; color: string }) {
  return (
    <ul className="pf-bars">
      {rows.map((r) => {
        const pct = r.total ? r.done / r.total : 0;
        const label = r.href ? <Link to={r.href}>{r.label}</Link> : r.label;
        return (
          <li key={r.label}>
            <div className="pf-bar-head"><span>{label}</span><b>{r.done} / {r.total}</b></div>
            <div className="pf-bar"><i style={{ width: `${Math.max(pct > 0 ? 2 : 0, pct * 100)}%`, background: color }} /></div>
          </li>
        );
      })}
    </ul>
  );
}

export default function ProfilePage() {
  useDocumentTitle('Your Profile');
  useDocumentMeta('Your Profile', 'Your Neural Mastery progress: Learn pages completed and interview questions practised.');
  const { user } = useAuth();
  const { points, streak, events, displayName } = useGamification();
  const { countWithin } = useProgress();
  const { records } = useInterviewLearning();
  const { sessions } = useFocusTimer();
  const focusAll = allTimeFocusSeconds(sessions);
  const { level } = levelForPoints(points);
  const rank = rankForLevel(level);

  const pages = getFlatPages();
  const learnDone = countWithin(pages.map((p) => p.route));
  const learnPct = pages.length ? learnDone / pages.length : 0;

  const doneIds = useMemo(() => {
    const s = new Set(records.filter((r) => r.completion).map((r) => r.questionId));
    TOPICS.forEach((t) => t.questions.forEach((q) => { if (hasAward(events, `/interview#${q.id}`, 'interview')) s.add(q.id); }));
    return s;
  }, [records, events]);
  const qDone = doneIds.size;
  const qPct = TOTAL_Q ? qDone / TOTAL_Q : 0;

  const learnRows = Object.values(SECTION_META).map((g) => {
    const dirs = g.subsections.map((s) => s.dir);
    const routes = pages.filter((p) => dirs.includes(p.route.split('/')[2])).map((p) => p.route);
    return { label: g.label, done: countWithin(routes), total: routes.length };
  }).filter((r) => r.total > 0);
  const interviewRows = GROUPS.map((g) => {
    const qs = TOPICS.filter((t) => t.group === g.id).flatMap((t) => t.questions);
    return { label: g.title, done: qs.filter((q) => doneIds.has(q.id)).length, total: qs.length };
  }).filter((r) => r.total > 0);

  const nextPage = pages.find((p) => countWithin([p.route]) === 0);
  const name = displayName || user?.displayName || 'Learner';

  return (
    <div className="pf-page">
      <Navbar />
      <main className="pf-main">
        <section className="pf-hero" aria-label="Your profile">
          <Pseudo3DAvatar tier={rank} size={132} />
          <div className="pf-who">
            <h1>{name}</h1>
            <p className="pf-rank">{rank.label} · level {level}</p>
            <ul className="pf-chips">
              <li><b>{streak}</b> day streak</li>
              <li><b>{learnDone}</b> pages learned</li>
              <li><b>{qDone}</b> questions practised</li>
              <li><b>{(focusAll / 3600).toFixed(1)}</b> focus hours</li>
            </ul>
          </div>
        </section>

        <section className="pf-progress" aria-label="Your progress">
          <article className="pf-card pf-learn">
            <Ring pct={learnPct} color="var(--pf-learn)" />
            <div className="pf-card-body">
              <h2>Learn</h2>
              <p className="pf-count"><b>{learnDone}</b> of {pages.length} pages completed</p>
              <p className="pf-hint">Each page is a 3D lesson plus written notes. Mark a page understood to count it.</p>
              <Link className="pf-cta" to={nextPage?.route ?? '/learn'}>{learnDone ? 'Continue learning' : 'Start learning'} →</Link>
            </div>
          </article>
          <article className="pf-card pf-interview">
            <Ring pct={qPct} color="var(--pf-interview)" />
            <div className="pf-card-body">
              <h2>Interview</h2>
              <p className="pf-count"><b>{qDone}</b> of {TOTAL_Q.toLocaleString()} questions practised</p>
              <p className="pf-hint">Questions you answered out loud or marked done in interview practice.</p>
              <Link className="pf-cta" to="/interview">{qDone ? 'Practise the next question' : 'Start practising'} →</Link>
            </div>
          </article>
        </section>

        <section className="pf-card pf-focus" aria-label="Focus time">
          <div className="pf-focus-main">
            <h2>Focus</h2>
            <p className="pf-count"><b>{(focusAll / 3600).toFixed(1)}</b> hours focused in total</p>
          </div>
          <ul className="pf-focus-stats">
            <li><b>{formatFocusTime(todayFocusSeconds(sessions))}</b><span>today</span></li>
            <li><b>{formatFocusTime(weekFocusSeconds(sessions))}</b><span>this week</span></li>
          </ul>
          <Link className="pf-cta pf-cta-focus" to="/focus">Focus details →</Link>
        </section>

        <section className="pf-breakdown" aria-label="Progress by area">
          <div className="pf-card">
            <h3>Learn by area</h3>
            <Bars rows={learnRows} color="var(--pf-learn)" />
          </div>
          <div className="pf-card">
            <h3>Interview by area</h3>
            <Bars rows={interviewRows} color="var(--pf-interview)" />
          </div>
        </section>

        <div className="pf-bottom">
        <section className="pf-card pf-activity" aria-label="Activity">
            <h3>Activity</h3>
          <ActivityCalendar events={events} />
        </section>

          <section className="pf-card" aria-label="Badges">
            <h3>Badges</h3>
          <BadgeStrip events={events} points={points} streak={streak} signedIn={Boolean(user)} />
        </section>
        </div>
      </main>
    </div>
  );
}
