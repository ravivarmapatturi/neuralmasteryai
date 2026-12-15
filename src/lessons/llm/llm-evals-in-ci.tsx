import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { abInterval, AbMovie, B, C, gate, GateMovie, MAIN, mean, N, PR1, PR2, RATE_A, RATE_B, TOLERANCE } from '../three/llm/EvalsCiScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const g1 = gate(PR1), g2 = gate(PR2);
const pts = (x: number) => `${(x * 100).toFixed(0)}`;
const ab1 = abInterval(1000), ab10 = abInterval(10000), ab50 = abInterval(50000);
const p2 = (x: number) => (x * 100).toFixed(2);

const FLOW = ['Prompt change', 'Real or noise', 'Gate', 'Canary & A/B', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="evals in ci flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'A prompt change on its way to production',
    body: (
      <>
        <p className="lsn-definition"><b>Evals in CI</b> means running an LLM evaluation suite automatically on every change to prompts, models or code, and blocking the change if quality metrics regress past a threshold, the way unit tests gate ordinary code.</p>
        <p><b>In plain words:</b> every change runs through the test questions automatically, and it only ships if the score did not really drop.</p>
        <p>Prompts, models and retrieval settings change as often as code, and a one-line prompt edit can break answers nobody re-read. The fix is the same as for code: tests that run on every change.</p>
        <ul className="lsn-defs">
          <li style={def(C.a)}><b>Golden set</b>A fixed, versioned set of test cases with known-good answers or rubrics: here {N} support questions. Main currently passes {Math.round(mean(MAIN) * 100)}%.</li>
          <li style={def(C.b)}><b>CI</b>Continuous integration: the automated checks that run on every pull request (PR) before it can merge.</li>
          <li style={def(C.fail)}><b>Regression gate</b>A CI step that fails the PR if eval scores drop too much.</li>
        </ul>
        <p>Watch PR #41 run: each square is one case. Red ones passed on main and fail now.</p>
      </>
    ),
    stage: at(0, <GateMovie />),
    takeaway: 'Treat prompts like code: a golden set runs on every PR.',
  },
  {
    title: 'Is the drop real or noise?',
    body: (
      <>
        <p>PR #41 scores {pts(g1.diff)} points below main: it broke {g1.broke} cases and fixed {g1.fixed}. PR #42 scores {pts(g2.diff)} points: it broke {g2.broke} and fixed {g2.fixed}. With only {N} cases, small differences can be luck, and LLM outputs vary run to run. A fixed threshold like "fail if the score drops at all" would block harmless PRs constantly.</p>
        <p>The <b>bootstrap</b> estimates how much the difference could move by chance. Draw {N} case indices at random <i>with replacement</i>, compute PR minus main on that resample (paired: same cases for both), and repeat {B.toLocaleString()} times. The middle 95% of those differences is a <b>95% confidence interval</b>.</p>
        <Tex block>{String.raw`\Delta^{*}_b = \frac{1}{N}\sum_{i=1}^{N}\big(\text{PR}_{j_i} - \text{main}_{j_i}\big),\quad j_i \sim \text{Uniform}\{1..N\}`}</Tex>
      </>
    ),
    stage: at(1, <GateMovie />),
    takeaway: 'Bootstrap the paired score difference to see how much of it is noise.',
  },
  {
    title: 'The gate decision',
    body: (
      <>
        <p>Our rule: <b>block</b> if the whole interval is below 0 (we are confident the PR is worse); <b>warn</b> if the interval reaches below {pts(TOLERANCE)} points but also includes 0; otherwise <b>pass</b>.</p>
        <ol className="lsn-steps">
          <li>PR #41: Δ = {pts(g1.diff)} pts, 95% CI [{pts(g1.lo)}, {pts(g1.hi)}]. Entirely below 0: <b>{g1.verdict}</b>.</li>
          <li>PR #42: Δ = {pts(g2.diff)} pts, 95% CI [{pts(g2.lo)}, {pts(g2.hi)}]. Includes 0: <b>{g2.verdict}</b>, a human looks at the {g2.broke} broken cases.</li>
        </ol>
        <p>Note how wide the intervals are with {N} cases: ±8 points or more. A bigger golden set narrows them. Also list the broken cases in the PR comment, because an average can hide a critical failure.</p>
      </>
    ),
    stage: at(2, <GateMovie />),
    takeaway: 'Block when the interval is clearly below zero; flag when it is unclear; always show broken cases.',
  },
  {
    title: 'Offline vs online: canary and A/B test',
    body: (
      <>
        <p>A golden set is <b>offline</b>: fixed questions, run before release. Real users ask new things, so you also need <b>online</b> evaluation after release.</p>
        <ol className="lsn-steps">
          <li><b>Canary:</b> send a small share of traffic (say 5%) to the new version and watch error rate, latency and guardrail triggers. Roll back automatically if they spike.</li>
          <li><b>A/B test:</b> split users randomly between A and B and compare an outcome metric, here the thumbs-up rate: {(RATE_A * 100).toFixed(1)}% vs {(RATE_B * 100).toFixed(1)}%.</li>
        </ol>
        <Tex block>{String.raw`\text{CI} = (\hat p_B - \hat p_A) \pm 1.96\sqrt{\tfrac{\hat p_A(1-\hat p_A)}{n} + \tfrac{\hat p_B(1-\hat p_B)}{n}}`}</Tex>
        <p>With 1,000 users per arm the interval is [{p2(ab1.lo)}, {p2(ab1.hi)}] points: it includes 0, no conclusion. With 10,000 it is [{p2(ab10.lo)}, {p2(ab10.hi)}], just above 0. With 50,000: [{p2(ab50.lo)}, {p2(ab50.hi)}]. Small improvements need large samples.</p>
      </>
    ),
    stage: at(3, <AbMovie />),
    takeaway: 'Offline gates catch regressions; canaries catch breakage; A/B tests prove improvement.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>How do you stop prompt changes from causing regressions?</dt>
        <dd>A versioned golden set run in CI on every PR, a gate that compares to main with a confidence interval, and a list of newly failing cases in the PR.</dd>
        <dt>Why use a bootstrap instead of a fixed threshold?</dt>
        <dd>Small eval sets are noisy. The bootstrap shows the plausible range of the difference: PR #41's [{pts(g1.lo)}, {pts(g1.hi)}] is clearly negative, PR #42's [{pts(g2.lo)}, {pts(g2.hi)}] is not.</dd>
        <dt>Why paired?</dt>
        <dd>Both versions run on the same cases, so resampling cases together removes case-difficulty variation and gives a tighter interval.</dd>
        <dt>Offline vs online evals?</dt>
        <dd>Offline: fixed golden sets before release, cheap and repeatable. Online: real traffic after release, via canaries, user feedback, judge scores on sampled traffic and A/B tests.</dd>
        <dt>How many users do you need for an A/B test?</dt>
        <dd>Enough that the interval excludes 0 for the effect you care about. A 1.4-point lift needed about 10,000 per arm here; 1,000 gave [{p2(ab1.lo)}, {p2(ab1.hi)}].</dd>
      </dl>
    ),
    stage: at(4, <AbMovie />),
    takeaway: 'Golden set + bootstrap gate in CI, canary, then an A/B test with a confidence interval.',
  },
];

export default function EvalsInCi({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
