import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BoostCurveMovie, RoundMovie } from '../three/learn/BoostHouse3D';
import { BEST_ROUND, F0, FAST, SLOW } from '../three/learn/boostHouses';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const FLOW = ['Start simple', 'Fix the errors', 'Round after round', 'When to stop', 'The boosting family'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Boosting flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const s1 = SLOW.stumps[0];
const c = (m: number) => SLOW.curve[m];

const STEPS: LessonStep[] = [
  {
    title: 'What boosting is: start with a weak guess',
    body: (
      <>
        <p className="lsn-definition"><b>Boosting</b> is an ensemble method that builds a strong model from many weak ones trained <b>one after another</b>, each new model focusing on the mistakes of the ones before. <b>Gradient boosting</b> does this by fitting each new small tree to the current errors (the residuals, which are the negative gradient of the squared loss).</p>
        <p>Compare random forests: many deep trees built independently and averaged, to cut variance. Boosting builds shallow trees in sequence, to cut bias.</p>
        <p>{`On the houses, round 0 is the weakest possible model: predict the average price, ₹${f1(F0)} L, for every house. The red sticks are the errors: training error ₹${f2(c(0).train)} L.`}</p>
      </>
    ),
    stage: at(0, <RoundMovie start={0} />),
    takeaway: 'Boosting: weak models in sequence, each fixing what is left.',
  },
  {
    title: 'Round 1: a tiny tree fixes the biggest error',
    body: (
      <>
        <p>{`Fit a stump, a tree with a single question, to the errors. The best question is "size ≤ ${s1.th} m²?": small houses are on average ₹${f1(-s1.lm)} L below the guess, large ones ₹${f1(s1.rm)} L above.`}</p>
        <p>Add a fraction of that correction to the model, the <b>learning rate</b> (here 0.3):</p>
        <Tex block>{String.raw`F_1(x) = F_0(x) + 0.3 \cdot \text{tree}_1(x)`}</Tex>
        <p>{`The flat line becomes a step, and the errors shrink: training error ₹${f2(c(1).train)} L, validation ₹${f2(c(1).val)} L.`}</p>
      </>
    ),
    stage: at(1, <RoundMovie start={1} />),
    takeaway: 'Each round: fit a small tree to the errors, add a fraction of it.',
  },
  {
    title: 'Round after round',
    body: (
      <>
        <p>Repeat: compute the new errors, fit another stump to them, add 0.3 of it. Step through the rounds on the stage:</p>
        <ul>
          <li>{`After 2 rounds: training ₹${f2(c(2).train)} L, validation ₹${f2(c(2).val)} L.`}</li>
          <li>{`After 3 rounds: ₹${f2(c(3).train)} / ₹${f2(c(3).val)} L.`}</li>
          <li>{`After 10 rounds: ₹${f2(c(10).train)} / ₹${f2(c(10).val)} L. The staircase now follows the trend.`}</li>
          <li>{`After 100 rounds: training ₹${f2(c(100).train)} L, almost perfect, but validation ₹${f2(c(100).val)} L: it has started fitting noise.`}</li>
        </ul>
        <p>Many weak steps add up to a flexible, accurate model. That is the whole idea.</p>
      </>
    ),
    stage: at(2, <RoundMovie start={10} />),
    takeaway: 'Many small corrections add up; too many start fitting noise.',
  },
  {
    title: 'When to stop, and how big each step should be',
    body: (
      <>
        <p>{`Training error falls forever; validation error falls and then rises again. With learning rate 0.3 the best is round ${BEST_ROUND} (validation ₹${f2(c(BEST_ROUND).val)} L). Stopping there is `}<b>early stopping</b>.</p>
        <p>{`With learning rate 1 each tree is added in full: progress is fast, but the best validation error is only ₹${f2(Math.min(...FAST.curve.map((x) => x.val)))} L. A smaller learning rate needs more rounds but usually generalises better (often 0.01–0.1 with hundreds or thousands of trees).`}</p>
        <p>The other knobs: tree depth (stumps here; 3–8 is common), the number of rounds, and subsampling rows or columns per round.</p>
      </>
    ),
    stage: at(3, <BoostCurveMovie />),
    takeaway: 'Small learning rate + early stopping on validation.',
  },
  {
    title: 'The boosting family',
    body: (
      <>
        <ul>
          <li><b>AdaBoost</b>: the original; reweights the training examples so the next model focuses on the misclassified ones.</li>
          <li><b>Gradient boosting</b>: fits each tree to the gradient of any differentiable loss (squared error, log loss, …), as on the stage.</li>
          <li><b>XGBoost, LightGBM, CatBoost</b>: fast, regularised gradient boosting libraries; the default winners on tabular data (next chapter).</li>
        </ul>
        <dl className="lsn-qa"><dt>Boosting vs random forest?</dt><dd>Forest: independent deep trees, averaged, reduces variance. Boosting: sequential shallow trees, each fixing the last, reduces bias.</dd></dl>
        <dl className="lsn-qa"><dt>Why is the residual "the gradient"?</dt><dd>For squared error the negative gradient of the loss with respect to the prediction is exactly y − ŷ.</dd></dl>
        <dl className="lsn-qa"><dt>How do you stop boosting from overfitting?</dt><dd>Small learning rate, shallow trees, subsampling, and early stopping on a validation set.</dd></dl>
      </>
    ),
    stage: at(4, <BoostCurveMovie />),
    takeaway: 'AdaBoost → gradient boosting → XGBoost/LightGBM/CatBoost.',
  },
];

export default function LcBoosting({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
