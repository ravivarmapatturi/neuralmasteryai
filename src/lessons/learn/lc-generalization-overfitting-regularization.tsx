import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BiasVarianceMovie, FitMovie, KFoldMovie, RidgeMovie } from '../three/learn/GeneralizationScenes';
import { DEG_CURVE, KFOLD, RIDGE8 } from '../three/learn/linregData';

const f2 = (v: number) => v.toFixed(2);
const FLOW = ['Under vs overfit', 'Bias–variance', 'Regularization', 'Cross-validation'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Generalization flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const d = (k: number) => DEG_CURVE[k];

const STEPS: LessonStep[] = [
  {
    title: 'Underfitting and overfitting',
    body: (
      <>
        <p className="lsn-definition"><b>Generalization</b> is how well a model does on data it has never seen. A model <b>underfits</b> when it is too simple to capture the pattern (high error on training and new data) and <b>overfits</b> when it fits the training data's noise (low training error, high error on new data).</p>
        <p><b>In plain words:</b> a good model learns the trend, not the accidents of the examples it happened to see.</p>
        <p>{`Same 24 houses as linear regression. Degree 0 (a flat line) underfits: training RMSE ${f2(d(0).train)}, validation ${f2(d(0).val)}. Degree 1 fits well: ${f2(d(1).train)} / ${f2(d(1).val)}. Degree 8 bends through the training houses (${f2(d(8).train)}) but misses new ones (${f2(d(8).val)}).`}</p>
      </>
    ),
    stage: at(0, <FitMovie />),
    takeaway: 'Underfit: bad everywhere. Overfit: great on training, bad on new data.',
  },
  {
    title: 'The bias–variance trade-off',
    body: (
      <>
        <p>As complexity grows, training error keeps falling, but validation error falls and then rises again. <b>Bias</b> is error from wrong simplifying assumptions (a line for a curve); <b>variance</b> is error from being too sensitive to the particular training sample. The expected error on new data splits into</p>
        <Tex block>{String.raw`\mathbb{E}[(y-\hat f(x))^2] = \text{Bias}^2 + \text{Variance} + \sigma^2_{\text{noise}}`}</Tex>
        <p>How to tell which problem you have: high training error and similar validation error means underfitting (add features or complexity); low training error and much higher validation error means overfitting (more data, simpler model, regularization). With only 4 validation houses the curve is noisy, which is the next problem cross-validation solves.</p>
      </>
    ),
    stage: at(1, <BiasVarianceMovie />),
    takeaway: 'Compare training and validation error to diagnose bias vs variance.',
  },
  {
    title: 'Regularization: penalize large weights',
    body: (
      <>
        <p><b>Regularization</b> adds a penalty on the size of the weights to the loss, so the model prefers simpler, smoother functions:</p>
        <Tex block>{String.raw`\text{Ridge (L2)}:\ \text{MSE} + \lambda\sum_j w_j^2 \qquad \text{Lasso (L1)}:\ \text{MSE} + \lambda\sum_j |w_j|`}</Tex>
        <p>{`λ controls the strength. On the degree-8 model: λ = 0 gives validation RMSE ${f2(RIDGE8[0].val)}; λ = 1 smooths the curve, training RMSE rises to ${f2(RIDGE8[3].train)} but validation improves to ${f2(RIDGE8[3].val)}. Lasso can set weights exactly to 0 (feature selection); Elastic Net mixes both. Early stopping and dropout regularize neural networks.`}</p>
      </>
    ),
    stage: at(2, <RidgeMovie />),
    takeaway: 'Regularization trades a little training fit for better generalization.',
  },
  {
    title: 'Cross-validation and k-fold',
    body: (
      <>
        <p>One small validation set gives a noisy score. <b>k-fold cross-validation</b> splits the training data into k folds, trains k times, each time holding out a different fold, and averages the k scores. Every example is used for validation exactly once.</p>
        <p>{`With 4 folds of 4 houses, the straight line scores ${KFOLD.scores.map((s) => s.toFixed(1)).join(', ')}: a single split could have told you anything from ${Math.min(...KFOLD.scores).toFixed(1)} to ${Math.max(...KFOLD.scores).toFixed(1)}. The mean, ${KFOLD.mean.toFixed(1)}, is far more reliable. Use k = 5 or 10 in practice, stratified folds for classification, time-ordered splits for time series, and keep the test set untouched until the very end.`}</p>
        <dl className="lsn-qa"><dt>How do you detect overfitting?</dt><dd>Training error much lower than validation (or cross-validation) error.</dd></dl>
        <dl className="lsn-qa"><dt>Why not tune on the test set?</dt><dd>Then the test score is no longer an unbiased estimate of performance on new data.</dd></dl>
      </>
    ),
    stage: at(3, <KFoldMovie />),
    takeaway: 'k-fold CV averages k validation scores for a reliable estimate.',
  },
];

export default function LcGeneralizationOverfittingRegularization({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
