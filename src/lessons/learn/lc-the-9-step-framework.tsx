import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AbMovie, LatencyMovie, MonitorMovie, SplitMovie } from '../three/learn/CsxNineStepScenes';
import { abTest, latency, monitor, splitEval } from '../three/learn/CsxNineStepSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const rs = splitEval('random split'), ts = splitEval('time split');
const g200 = latency('GBDT', 200), g1000 = latency('GBDT', 1000), tr200 = latency('small transformer', 200);
const ab5 = abTest(5000), ab20 = abTest(20000), ab100 = abTest(100000);
const never = monitor(false), every = monitor(true);
const f2 = (v: number) => v.toFixed(2);

const FLOW = ['Problem + metrics', 'Data + features', 'Serving budget', 'Online test', 'Monitoring', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="the 9 step framework flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Steps 1-2: formulate the problem, pick two kinds of metric',
    body: (
      <>
        <p className="lsn-definition">The <b>ML system design framework</b> is a structured way to design a machine-learning system: clarify the requirements, frame the ML task, plan the data, choose features and a model, define offline and online evaluation, then design serving and monitoring.</p>
        <p><b>In plain words:</b> a machine-learning interview answer is a checklist of nine steps, from what the problem is to how you keep the model healthy after launch.</p>
        <p>"Increase engagement" becomes "predict the probability a user clicks this post, then rank by it." That sentence fixes the label, the unit of prediction and how the output is used. This lesson carries one toy feed of 6 items through all nine steps.</p>
        <ul className="lsn-defs">
          <li style={def('#3b82f6')}><b>Offline metric</b>Measured during development: precision, RMSE, NDCG. Here: mean absolute error on predicted CTR.</li>
          <li style={def('#dc2626')}><b>Online metric</b>Measured live: click-through rate, retention, latency. Offline is only a proxy for it.</li>
        </ul>
        <p>The movie shows why the proxy can lie: the item CTRs drift over 40 days, and the model will be judged on days it has never seen.</p>
      </>
    ),
    stage: at(0, <SplitMovie />),
    takeaway: 'A precise ML problem plus an offline proxy and an online truth.',
  },
  {
    title: 'Steps 3-6: sketch, data, features, offline evaluation',
    body: (
      <>
        <p>Sketch the path end to end first: interaction logs feed features (user, item, context), a model scores candidates, the result reaches the user within a latency budget. Clicks are implicit labels, shaped by what was shown before.</p>
        <p>{`Start with a strong simple baseline: here, each item's mean CTR over its training days. Validate it the way it will be used. A random split mixes future days into training and reports error ${f2(rs.offline)}; in production on days 30-39 the same model gets ${f2(rs.online)}, ${(rs.online / rs.offline).toFixed(1)}x worse. A time split (train days 0-23, test 24-29) reports ${f2(ts.offline)}, much closer to its live ${f2(ts.online)}.`}</p>
      </>
    ),
    stage: at(1, <SplitMovie />),
    takeaway: 'If the model predicts the future, split by time.',
  },
  {
    title: 'Step 7: the prediction service and its budget',
    body: (
      <>
        <p>Batch serving precomputes predictions on a schedule; online serving computes them per request when freshness matters, which a feed ranking does. Online means a latency budget, about 100 ms for the whole request.</p>
        <p>{`Network, feature fetch, candidate retrieval and business rules take 50 ms whatever the model. A GBDT at 0.05 ms per candidate ranks 200 in ${g200.total} ms total and 1,000 in exactly ${g1000.total} ms. A small transformer at 0.4 ms per candidate needs ${tr200.total} ms for just 200: over budget before it adds any accuracy.`}</p>
        <Tex block>{String.raw`t = t_{\text{fixed}} + N_{\text{cand}} \cdot t_{\text{item}} \le 100\ \text{ms}`}</Tex>
      </>
    ),
    stage: at(2, <LatencyMovie />),
    takeaway: 'The latency budget picks the model size and candidate count.',
  },
  {
    title: 'Step 8: online testing and deployment',
    body: (
      <>
        <p>{`An A/B test routes part of traffic to the new model and compares online metrics. With control at 5.0% CTR and treatment at 5.3%, the true lift is real, yet with 5,000 users per arm z = ${f2(ab5.z)} and p = ${ab5.pValue.toFixed(2)}; at 20,000, p = ${ab20.pValue.toFixed(2)}. Only at 100,000 per arm does z = ${f2(ab100.z)} (p = ${ab100.pValue.toFixed(3)}) clear 1.96.`}</p>
        <Tex block>{String.raw`z = \frac{\hat p_B - \hat p_A}{\sqrt{\bar p (1-\bar p)\,(2/n)}}`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#64748b')}><b>Shadow</b>Run the new model on live traffic without acting on its output.</li>
          <li style={def('#f59e0b')}><b>Canary</b>Raise its traffic share stage by stage, watching for regressions.</li>
        </ul>
      </>
    ),
    stage: at(3, <AbMovie />),
    takeaway: 'Small lifts need large samples; size the test before running it.',
  },
  {
    title: 'Step 9: monitoring, retraining, rollback',
    body: (
      <>
        <p>{`A deployed model degrades as the world drifts. Never retraining, daily error climbs from ${f2(never.out[0].err)} to an average of ${f2(never.last5)} over the last five days. Retraining every 4 days on the trailing 8 days holds it at ${f2(every.last5)}.`}</p>
        <p>Monitoring is what tells you when to retrain; a rollback plan is what you use when a new version underperforms.</p>
      </>
    ),
    stage: at(4, <MonitorMovie />),
    takeaway: 'Launch is the start of the model\'s life, not the end.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Offline AUC went up, online CTR did not. Why?</dt><dd>{`The offline proxy can mislead: leakage from a random split (${f2(rs.offline)} offline vs ${f2(rs.online)} live here), a shifted distribution, or a metric that does not track the business goal.`}</dd></dl>
        <dl className="lsn-qa"><dt>Batch or online serving for a feed?</dt><dd>Online, because rankings should reflect what just happened; batch is fine when daily freshness is enough.</dd></dl>
        <dl className="lsn-qa"><dt>Why not a transformer ranker?</dt><dd>{`At 0.4 ms per item, 200 candidates already take ${tr200.total} ms against a 100 ms budget; use it in a later, smaller re-ranking stage.`}</dd></dl>
        <dl className="lsn-qa"><dt>A +0.3 pt lift, 5,000 users per arm: ship?</dt><dd>{`Not yet: p = ${ab5.pValue.toFixed(2)}. Plan the sample size from the minimum lift you care about.`}</dd></dl>
        <dl className="lsn-qa"><dt>What runs after launch?</dt><dd>Drift monitoring, a retraining cadence and a rollback plan.</dd></dl>
      </>
    ),
    stage: at(5, <LatencyMovie />),
    takeaway: 'Formulate, measure honestly, fit the budget, test with power, keep watching.',
  },
];

export default function LcThe9StepFramework({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
