import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { miscAblation, miscClaim } from '../three/learn/MiscPaperMath';
import { MiscAblationMovie, MiscClaimMovie } from '../three/learn/MiscPaperScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const C = miscClaim(), A = miscAblation();
const f2 = (v: number) => v.toFixed(2);

const FLOW = ['Read with intent', 'Table first', 'Ablations', 'Limitations', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="how to read ai papers flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Read with intent, not front to back',
    body: (
      <>
        <p className="lsn-definition"><b>Reading a research paper</b> means extracting its <b>claim</b>, the <b>evidence</b> for it (the main results table) and the <b>ablations</b> that show which parts of the method cause the gain, then judging how far the result generalises.</p>
        <p><b>In plain words:</b> read a paper to answer one question: what is claimed, what number backs it, and which part of the method actually causes the gain.</p>
        <p>A paper is an argument backed by evidence. Each section has a job, and attention should follow the jobs:</p>
        <ol className="lsn-steps">
          <li><b>Abstract</b>, first and last: the claim, then a check of whether the body supports it.</li>
          <li><b>Problem</b> and <b>prior work</b>: the gap, and the baseline any gain is measured against.</li>
          <li><b>Method</b> and <b>architecture</b>: state the core idea in your own words, then trace data through the diagram.</li>
          <li><b>Dataset</b>, <b>experiments</b>, <b>ablations</b>, <b>limitations</b>: how far the claim generalises.</li>
          <li><b>Reproduce</b> and <b>extend</b>: could you rebuild it, and what is the next question?</li>
        </ol>
      </>
    ),
    stage: at(0, <MiscClaimMovie />),
    takeaway: 'Know what each section is for; spend attention there.',
  },
  {
    title: 'Read the table before the prose',
    body: (
      <>
        <p>{`In this toy experiment, the abstract-style headline compares the method's best of 5 seeds against one untuned baseline run: +${f2(C.headline)} points. Averaged over 5 seeds against a baseline given the same tuning budget, the gain is +${f2(C.method.mean - C.baseTuned.mean)}: real, but ${Math.round((1 - (C.method.mean - C.baseTuned.mean) / C.headline) * 100)}% smaller.`}</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Seeds</b>Is there a mean and spread, or one lucky run?</li>
          <li style={def('#16a34a')}><b>Baseline</b>Is it the strongest prior method, tuned as hard as the new one?</li>
          <li style={def('#a855f7')}><b>Benchmark</b>One narrow dataset is a weaker claim than several diverse ones.</li>
        </ul>
      </>
    ),
    stage: at(1, <MiscClaimMovie />),
    takeaway: 'Form your own read of the numbers before the authors frame them.',
  },
  {
    title: 'Ablations show what is load-bearing',
    body: (
      <>
        <p>{`The method has three parts. Removing the attention block drops accuracy from ${f2(A[0].mean)} to ${f2(A[1].mean)}, nearly back to the baseline ${f2(A[4].mean)}. Removing the warm-up costs ${f2(A[0].mean - A[3].mean)}, because in this toy it only helps together with the block. Removing the regulariser costs ${f2(A[0].mean - A[2].mean)}, inside the seed spread (± ${f2(A[2].sd)}): incidental.`}</p>
        <p>Skipping the ablation is how readers come away crediting the wrong component, and how reimplementations carry dead weight forward.</p>
      </>
    ),
    stage: at(2, <MiscAblationMovie />),
    takeaway: 'Credit only the components whose removal hurts beyond noise.',
  },
  {
    title: 'Limitations, reproduction, and what changed',
    body: (
      <>
        <p>The limitations section is where honest caveats live; read it fully. Then test reproducibility: can you rebuild the method from the paper alone, or does it depend on unpublished hyperparameters and preprocessing? A rerun that shares the same flaw is not independent confirmation.</p>
        <p>Finish with the most useful question: what did the field do differently after this paper? Adoption, not impressiveness, is what places a paper in the lineage.</p>
      </>
    ),
    stage: at(3, <MiscAblationMovie />),
    takeaway: 'Reproduce from the text; judge a paper by what it changed.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why read the abstract twice?</dt><dd>First for the claim, last to check whether the body actually supports it.</dd></dl>
        <dl className="lsn-qa"><dt>Three checks on a results table?</dt><dd>Baseline strength and tuning, number of seeds with variance, and breadth of benchmarks.</dd></dl>
        <dl className="lsn-qa"><dt>What does an ablation tell you?</dt><dd>Which components are load-bearing and which are incidental, by removing one at a time.</dd></dl>
        <dl className="lsn-qa"><dt>What makes a paper reproducible?</dt><dd>All hyperparameters, preprocessing, data versions and code needed to rebuild it from the text.</dd></dl>
      </>
    ),
    stage: at(4, <MiscClaimMovie />),
    takeaway: 'Structure, table first, ablations, reproduction.',
  },
];

export default function LcHowToReadAiPapers({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
