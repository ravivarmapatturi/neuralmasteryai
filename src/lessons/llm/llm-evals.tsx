import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  agreement, AgreeMovie, C, CASES, CompareMovie, EXACT, FIXES, HUMAN, JUDGE, PASS_AT, passRate, REGRESSIONS, ScoreMovie, topicRate,
} from '../three/llm/EvalScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pc = (x: number) => `${Math.round(x * 100)}%`;
const kj = agreement('judge'), ke = agreement('exact');

const FLOW = ['Test set', 'Scoring', 'Judge trust', 'A vs B', 'Pitfalls', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="evals flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'A support bot and a test set',
    body: (
      <>
        <p className="lsn-definition"><b>LLM evaluation (evals)</b> is the systematic measurement of model or application quality on a fixed set of test cases, scored by exact checks, programmatic rules, human raters or an LLM judge, so changes can be compared objectively.</p>
        <p><b>In plain words:</b> we keep a fixed set of test questions and score every new version on them, so we know if a change made things better or worse.</p>
        <p>You changed the support bot's prompt. Is the new version better? Reading a few chats and deciding by feel is how teams ship regressions. An <b>eval</b> is a repeatable test: a fixed set of inputs, a way to score each output, and a number you can compare.</p>
        <ul className="lsn-defs">
          <li style={def(C.a)}><b>Test set</b>Here {CASES.length} real customer questions in four topics: refund, shipping, account, other.</li>
          <li style={def(C.pass)}><b>Verdict</b>For each answer: pass or fail. Humans reading every answer give the ground truth.</li>
          <li style={def(C.b)}><b>Versions</b>Prompt A (current) and prompt B (the change).</li>
        </ul>
        <p>Watch the scorecard fill. With human labels, A passes {pc(passRate(HUMAN.A))} and B passes {pc(passRate(HUMAN.B))}.</p>
      </>
    ),
    stage: at(0, <ScoreMovie />),
    takeaway: 'An eval = fixed test set + scoring method + a number you can compare across versions.',
  },
  {
    title: 'Three ways to score',
    body: (
      <>
        <p>Humans are accurate but slow and expensive, so we want an automatic scorer that agrees with them. Switch between the three:</p>
        <ul className="lsn-defs">
          <li style={def(C.pass)}><b>Human labels</b>A: {pc(passRate(HUMAN.A))}, B: {pc(passRate(HUMAN.B))}.</li>
          <li style={def(C.fail)}><b>Exact match</b>Pass only if the answer equals a reference answer word for word. A: {pc(passRate(EXACT.A))}, B: {pc(passRate(EXACT.B))}. Far too harsh for free text: a correct answer phrased differently fails.</li>
          <li style={def(C.b)}><b>LLM as judge</b>A strong model reads the question, the answer and a <b>rubric</b> (a written scoring guide: correct policy, all steps, polite tone) and gives 1 to 5; pass if ≥ {PASS_AT}. A: {pc(passRate(JUDGE.A))}, B: {pc(passRate(JUDGE.B))}.</li>
        </ul>
        <p>Exact match is still right for answers with one correct form: a category label, a number, a JSON field.</p>
      </>
    ),
    stage: at(1, <ScoreMovie />),
    takeaway: 'Exact match for single-form answers; a rubric judge for free text; humans for ground truth.',
  },
  {
    title: 'Can we trust the judge? Cohen\'s kappa',
    body: (
      <>
        <p>Before using a judge, measure how often it agrees with humans. Raw agreement flatters a metric, because two raters who both say "pass" most of the time agree a lot by luck. <b>Cohen's kappa</b> (κ) removes that luck:</p>
        <Tex block>{String.raw`\kappa = \frac{p_o - p_e}{1 - p_e}`}</Tex>
        <p>Here p<sub>o</sub> is observed agreement and p<sub>e</sub> is the agreement expected by chance from each rater's pass rate. κ = 1 is perfect, 0 is chance level.</p>
        <ol className="lsn-steps">
          <li>LLM judge on all 40 answers: p<sub>o</sub> = {kj.po.toFixed(2)}, p<sub>e</sub> = {kj.pe.toFixed(2)}, κ = {kj.k.toFixed(2)}. Almost perfect agreement (κ above 0.8); it disagreed on {kj.b + kj.c} answers.</li>
          <li>Exact match: p<sub>o</sub> = {ke.po.toFixed(2)}, p<sub>e</sub> = {ke.pe.toFixed(2)}, κ = {ke.k.toFixed(2)}. Only fair: it failed {ke.b} answers humans passed.</li>
        </ol>
        <p>Forty labels give a rough estimate only. Re-check agreement whenever you change the judge model or rubric.</p>
      </>
    ),
    stage: at(2, <AgreeMovie />),
    takeaway: 'Validate the judge against human labels with kappa before letting it decide.',
  },
  {
    title: 'A vs B: the average hides a regression',
    body: (
      <>
        <p>B wins overall, {pc(passRate(HUMAN.A))} to {pc(passRate(HUMAN.B))}. Ship it? Look per topic: account goes {pc(topicRate('A', 'account'))} → {pc(topicRate('B', 'account'))}, but refund drops {pc(topicRate('A', 'refund'))} → {pc(topicRate('B', 'refund'))}.</p>
        <p>Comparing case by case, B fixed {FIXES.length} cases ({FIXES.join(', ')}) and broke {REGRESSIONS.length} ({REGRESSIONS.join(', ')}). A <b>regression</b> is a case that used to pass and now fails. Refunds involve money, so two broken refund answers may matter more than three fixed shipping and account answers.</p>
        <p>Always report per-slice results and the list of regressions, not only the average. And with 20 cases, a 5-point difference is one case: real decisions need more data, as the evals-in-CI lesson shows with confidence intervals.</p>
      </>
    ),
    stage: at(3, <CompareMovie />),
    takeaway: 'Compare per case and per slice; a better average can hide a worse critical topic.',
  },
  {
    title: 'Judge pitfalls',
    body: (
      <>
        <p>LLM judges have known biases. Research on MT-Bench (Zheng et al., 2023) reported <b>position bias</b> (preferring the first of two answers), <b>verbosity bias</b> (preferring longer answers) and <b>self-preference</b> (liking outputs from the same model family).</p>
        <ol className="lsn-steps">
          <li>Use a rubric with concrete checks, not "rate the quality".</li>
          <li>In pairwise comparisons, run both orders and only count consistent wins.</li>
          <li>Keep a small human-labelled set and track kappa over time.</li>
          <li>Ask for the reasoning before the score so you can audit failures.</li>
        </ol>
      </>
    ),
    stage: at(4, <AgreeMovie />),
    takeaway: 'Judges are biased; rubrics, order swaps and human spot checks keep them honest.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>How would you evaluate a new prompt for a support bot?</dt>
        <dd>Build a labelled test set from real traffic, score both versions with a validated scorer (exact match where answers have one form, a rubric judge otherwise), and compare per case and per topic, listing regressions.</dd>
        <dt>Why use Cohen's kappa instead of percent agreement?</dt>
        <dd>It subtracts agreement expected by chance. Our judge had {kj.po.toFixed(2)} raw agreement but chance alone gave {kj.pe.toFixed(2)}; κ = {kj.k.toFixed(2)}.</dd>
        <dt>When is exact match a bad metric?</dt>
        <dd>For free-text answers with many correct phrasings. Here it scored A at {pc(passRate(EXACT.A))} when humans said {pc(passRate(HUMAN.A))}, κ only {ke.k.toFixed(2)}.</dd>
        <dt>What are LLM-judge biases?</dt>
        <dd>Position, verbosity and self-preference bias. Mitigate with rubrics, swapping order and human calibration sets.</dd>
        <dt>B has a higher average. Why might you not ship it?</dt>
        <dd>It can regress an important slice: here refunds fell from {pc(topicRate('A', 'refund'))} to {pc(topicRate('B', 'refund'))}. And small test sets have wide uncertainty.</dd>
      </dl>
    ),
    stage: at(5, <CompareMovie />),
    takeaway: 'Test set, validated scorer, per-slice comparison, regression list.',
  },
];

export default function Evals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
