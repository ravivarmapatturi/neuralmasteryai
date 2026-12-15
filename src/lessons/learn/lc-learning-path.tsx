import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { MISC_SECTIONS, miscHours } from '../three/learn/MiscStartMath';
import { MiscRetentionMovie, MiscStairMovie } from '../three/learn/MiscStartScenes';

const ALL = miscHours([]), NO_MATH = miscHours([0]), LLM = miscHours([0, 1]);
const h = (x: { lo: number; hi: number }) => `${Math.round(x.lo)} to ${Math.round(x.hi)} hours`;

const FLOW = ['Seven sections', 'Skip ahead', 'Your marks', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="learning path flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Seven sections, each leaning on the last',
    body: (
      <>
        <p className="lsn-definition">The <b>learning path</b> is the order of the site's seven <b>sections</b>, arranged so each relies only on the ones before it; your progress and review schedule follow the pages you mark as understood.</p>
        <p><b>In plain words:</b> go through the sections in order, skip the ones you already know, and let your own 'understood' marks drive what to review next.</p>
        <p>{`The curriculum reads top to bottom: ${MISC_SECTIONS.map((s, i) => `${i + 1}. ${s.label} (${s.pages} pages)`).join(', ')}.`}</p>
        <p>Each section uses ideas from the ones before it: models need the math, agents need models, systems need something to serve, and safety and evaluation need all of it. The stage draws the real page counts from the site's section metadata.</p>
      </>
    ),
    stage: at(0, <MiscStairMovie start={0} />),
    takeaway: 'Top to bottom is the default order.',
  },
  {
    title: 'Skip what you already know',
    body: (
      <>
        <p>{`The order is a suggestion, not a gate. All ${ALL.pages} pages take about ${h(ALL)} at 15 to 25 minutes a page. Skipping Foundations because you know the math leaves ${NO_MATH.pages} pages, ${h(NO_MATH)}. Starting at Agents & Applications for LLM work leaves ${LLM.pages} pages, ${h(LLM)}: Models is the largest section by far.`}</p>
        <p>If you would rather work backwards from a job, Suggested Paths orders topics by how often they appear in ML and AI job postings.</p>
      </>
    ),
    stage: at(1, <MiscStairMovie start={2} />),
    takeaway: 'Skip known sections; Models is where most of the reading is.',
  },
  {
    title: 'Counts come from your own marks',
    body: (
      <>
        <p>The numbers under each section on the Learning Path come from the "Mark as understood" button at the bottom of every page. They are stored in your browser only, and the full checklist lives on Progress.</p>
        <p>Marking also schedules reviews, so the path doubles as a memory plan: a page marked understood comes back for review just as it would start to fade.</p>
      </>
    ),
    stage: at(2, <MiscRetentionMovie />),
    takeaway: 'Mark pages to track sections and schedule reviews.',
  },
  {
    title: 'Check yourself',
    body: (
      <>
        <dl className="lsn-qa"><dt>Which section is largest?</dt><dd>{`Models, with ${MISC_SECTIONS[1].pages} pages.`}</dd></dl>
        <dl className="lsn-qa"><dt>Must you read in order?</dt><dd>No; skip sections you already know. The order only reflects dependencies.</dd></dl>
        <dl className="lsn-qa"><dt>Where do the per-section counts come from?</dt><dd>Your "Mark as understood" clicks, stored locally in your browser.</dd></dl>
      </>
    ),
    stage: at(3, <MiscStairMovie start={1} />),
    takeaway: 'Order by dependency, skip freely, track by marking.',
  },
];

export default function LcLearningPath({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
