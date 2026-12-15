import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { REVIEW_INTERVALS_DAYS } from '../../contexts/ProgressContext';
import { miscHours, miscRetention, miscReviewDays } from '../three/learn/MiscStartMath';
import { MiscRetentionMovie, MiscStairMovie } from '../three/learn/MiscStartScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const DAYS = miscReviewDays(REVIEW_INTERVALS_DAYS);
const ON = miscRetention(DAYS), OFF = miscRetention([]);
const ALL = miscHours([]);

const FLOW = ['Page shape', 'Where to start', 'Spaced review', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="intro flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'How a page is built',
    body: (
      <>
        <p className="lsn-definition"><b>Neural Mastery</b> teaches AI as a <b>staircase</b> of sections, each building on the last; every topic page pairs a written explanation with a <b>3D lesson</b>, runnable code and <b>spaced review</b> so you keep what you learn.</p>
        <p><b>In plain words:</b> start at the step that matches what you already know, follow the pages in order, and come back to each topic a few days later so it sticks.</p>
        <p>Almost every page follows the same shape: <b>intuition</b>, then a live <b>visualization</b> you can manipulate, then the <b>math</b> once you have a mental picture, then <b>code</b> you can run in the browser. Skim the first two to decide whether you need the rest.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Sidebar</b>Every section in roughly the order people learn it; collapse it for a wider column.</li>
          <li style={def('#a855f7')}><b>Table of contents</b>Every heading on the current page.</li>
          <li style={def('#16a34a')}><b>Search</b>Cmd+K or Ctrl+K when you know what you want.</li>
        </ul>
      </>
    ),
    stage: at(0, <MiscStairMovie start={0} />),
    takeaway: 'Intuition → visualization → math → code, on every page.',
  },
  {
    title: 'Where to start',
    body: (
      <>
        <p>{`The whole curriculum is ${ALL.pages} pages in seven sections, about ${Math.round(ALL.lo)} to ${Math.round(ALL.hi)} hours at 15 to 25 minutes a page. There is no mandated order:`}</p>
        <ul className="lsn-defs">
          <li style={def('#3DDC97')}><b>New to ML</b>Mathematics for AI or Machine Learning, backfilling math as needed.</li>
          <li style={def('#F4B942')}><b>Here for LLMs and agents</b>Go straight to LLMs &amp; GenAI or Agents.</li>
          <li style={def('#31C4D9')}><b>Learn by doing</b>Visual Lab for live visualizations, Practice for in-browser coding problems.</li>
          <li style={def('#FF7A45')}><b>Interviews</b>Interview Prep and the Q&amp;A quick reference.</li>
        </ul>
      </>
    ),
    stage: at(1, <MiscStairMovie start={2} />),
    takeaway: 'Pick the entry that matches what you already know.',
  },
  {
    title: 'Progress and spaced review',
    body: (
      <>
        <p>{`"Mark as understood" at the bottom of a page records it on Progress, in your browser, with no account. It also starts a review ladder: reminders after ${REVIEW_INTERVALS_DAYS.join(', ')} days, each counted from the previous review, so reviews land on days ${DAYS.join(', ')}.`}</p>
        <p>{`In a simple forgetting-curve model where each review makes memory 2.5× more durable, never reviewing leaves essentially nothing by day 60 (average recall ${(OFF.avg * 100).toFixed(1)}% over the period). Following the ladder keeps day-60 recall at ${(ON.end * 100).toFixed(1)}% and the average at ${(ON.avg * 100).toFixed(1)}%. The model is a toy; the shape is the point.`}</p>
      </>
    ),
    stage: at(2, <MiscRetentionMovie />),
    takeaway: 'Mark pages understood, then answer the Due for review nudges.',
  },
  {
    title: 'Check yourself',
    body: (
      <>
        <dl className="lsn-qa"><dt>What order does a page follow?</dt><dd>Intuition, interactive visualization, math, then runnable code.</dd></dl>
        <dl className="lsn-qa"><dt>Where is progress stored?</dt><dd>In your browser; no account needed.</dd></dl>
        <dl className="lsn-qa"><dt>When are reviews due?</dt><dd>1, 3, 7, 14 and 30 days after the previous mark or review.</dd></dl>
        <dl className="lsn-qa"><dt>Comfortable with fundamentals and want agents?</dt><dd>Start in LLMs &amp; GenAI or Agents directly.</dd></dl>
      </>
    ),
    stage: at(3, <MiscRetentionMovie />),
    takeaway: 'Know the page shape, pick a start, review on schedule.',
  },
];

export default function LcIntro({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
