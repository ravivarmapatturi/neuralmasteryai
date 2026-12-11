import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { f3 } from '../three/learn/ml1Plot';
import { PATHS, SCALE, ScalingMovie, SgdPathMovie } from '../three/learn/SgdScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [FULL, CONST, DECAY] = PATHS;

const STEPS: LessonStep[] = [
  {
    title: 'One model, many losses',
    body: (
      <>
        <p className="lsn-definition"><b>SGD classifiers and regressors</b> train linear models with stochastic gradient descent, updating weights from one example or a small batch at a time, which scales to very large or streaming datasets; the loss chosen (hinge, log, squared) decides the model.</p>
        <p><code>SGDClassifier</code> and <code>SGDRegressor</code> are not new models. They train a linear model <Tex>{String.raw`f(\mathbf{x}) = \mathbf{w}^\top\mathbf{x} + b`}</Tex> on any convex loss plus a penalty, with one loop:</p>
        <Tex block>{String.raw`\min_{\mathbf{w}}\; \frac{1}{n}\sum_i L\big(y_i, f(\mathbf{x}_i)\big) + \lambda R(\mathbf{w})`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#ea580c')}><b>hinge</b>Linear SVM.</li>
          <li style={def('#2563eb')}><b>log_loss</b>Logistic regression.</li>
          <li style={def('#16a34a')}><b>squared_error</b>Linear regression; with <code>penalty="l2"</code> ridge, "l1" lasso, "elasticnet" elastic net.</li>
          <li style={def('#7c3aed')}><b>huber, epsilon_insensitive</b>Robust regression and linear SVR.</li>
        </ul>
      </>
    ),
    stage: <SgdPathMovie start="full" />,
    takeaway: 'SGD estimators = one linear model, swap the loss and penalty.',
  },
  {
    title: 'From the full gradient to one example',
    body: (
      <>
        <p>Full-batch gradient descent averages the gradient over all n examples every step. SGD picks one example at random and steps on its gradient alone:</p>
        <Tex block>{String.raw`\mathbf{w} \leftarrow \mathbf{w} - \eta_t\,\nabla_{\mathbf{w}} L\big(y_i, f(\mathbf{x}_i)\big)`}</Tex>
        <p>That gradient is an <b>unbiased</b> but noisy estimate of the full one: right on average, wrong in each step. A step costs O(d) instead of O(nd), so on big data SGD makes thousands of updates in the time GD makes one.</p>
        <p>{`On the stage, full-batch GD (${FULL.steps} steps, η = 0.5) glides to the optimum. SGD with a constant η = 0.1 makes ${CONST.steps} single-example updates and ends ${f3(CONST.dist)} from the optimum, still jittering.`}</p>
      </>
    ),
    stage: <SgdPathMovie start="const" />,
    takeaway: 'One random example per step: unbiased, noisy, n times cheaper.',
  },
  {
    title: 'The update rule for each loss',
    body: (
      <>
        <p>Each loss only changes the scalar multiplying the input. With score f = wᵀx:</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>squared</b><Tex>{String.raw`\mathbf{w} \mathrel{-}= \eta\,(f - y)\,\mathbf{x}`}</Tex></li>
          <li style={def('#2563eb')}><b>log-loss</b><Tex>{String.raw`\mathbf{w} \mathrel{-}= \eta\,(\sigma(f) - y)\,\mathbf{x}`}</Tex></li>
          <li style={def('#ea580c')}><b>hinge</b>If <Tex>{'y f < 1'}</Tex>: <Tex>{String.raw`\mathbf{w} \mathrel{+}= \eta\, y\,\mathbf{x}`}</Tex>; otherwise no data term.</li>
        </ul>
        <p>The penalty adds its own term: L2 multiplies w by (1 − ηλ) every step (weight decay); L1 is applied with a clipped, truncated-gradient step so weights can land exactly on zero.</p>
      </>
    ),
    stage: <SgdPathMovie start="const" />,
    takeaway: 'Update = η × (loss-specific scalar) × x, plus the penalty shrink.',
  },
  {
    title: 'The step size has to shrink',
    body: (
      <>
        <p>With a constant step, SGD never settles: near the optimum the per-example gradients still point in different directions, so it bounces around in a noise ball whose size scales with η. Convergence needs a schedule with</p>
        <Tex block>{String.raw`\sum_t \eta_t = \infty, \qquad \sum_t \eta_t^2 < \infty \qquad\text{e.g. } \eta_t = \frac{\eta_0}{1 + \gamma t}`}</Tex>
        <p>{`On the stage, η = 0.1/(1 + 0.05t) on the very same 300 examples ends ${f3(DECAY.dist)} from the optimum, against ${f3(CONST.dist)} with the constant step. sklearn's default "optimal" schedule is η = 1/(α(t + t₀)); averaging the iterates (average=True) also tames the noise.`}</p>
      </>
    ),
    stage: <SgdPathMovie start="decay" />,
    takeaway: 'Constant η → noise ball; decaying η (Σ = ∞, Σ² < ∞) converges.',
  },
  {
    title: 'Why feature scaling is not optional',
    body: (
      <>
        <p>The largest stable step is set by the steepest direction of the loss bowl (about 2/λmax of the Hessian). If one feature is 5× larger, the bowl is 25× steeper along it, the safe step shrinks, and progress along the other weight crawls.</p>
        <p>{`Same data, same start, GD with step 1/λmax: standardised features converge in ${SCALE[0].steps} steps (condition number ${SCALE[0].cond.toFixed(2)}); with feature b multiplied by 5 it takes ${SCALE[1].steps} steps (condition number ${SCALE[1].cond.toFixed(1)}).`}</p>
        <p>Put <code>StandardScaler</code> in the same pipeline, fitted on training data only.</p>
      </>
    ),
    stage: <ScalingMovie />,
    takeaway: 'Unscaled features → ill-conditioned bowl → tiny safe step → slow SGD.',
  },
  {
    title: 'Online and out-of-core learning',
    body: (
      <>
        <p>Because each update needs only one example (or a mini-batch), the model never needs the full dataset in memory. <code>partial_fit</code> trains on chunks streamed from disk, or on new data as it arrives:</p>
        <ol className="lsn-steps">
          <li>Fit the scaler on a first sample (or use a streaming scaler).</li>
          <li>For each chunk: transform, then <code>clf.partial_fit(X, y, classes=all_classes)</code>.</li>
          <li>Pair with <code>HashingVectorizer</code> for text so the feature space is fixed in advance.</li>
        </ol>
        <p>The cost: more hyperparameters (η schedule, epochs, α) and noisier results than a batch solver on data that fits in memory.</p>
      </>
    ),
    stage: <SgdPathMovie start="decay" />,
    takeaway: 'partial_fit streams chunks: linear models on data bigger than memory.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why is SGD's gradient useful if it is noisy?</dt><dd>It is unbiased, and it costs 1/n of a full gradient, so many cheap noisy steps beat few exact ones on large data.</dd></dl>
        <dl className="lsn-qa"><dt>What conditions on the learning rate guarantee convergence?</dt><dd>Σηₜ = ∞ and Σηₜ² &lt; ∞ (Robbins–Monro), e.g. ηₜ ∝ 1/t.</dd></dl>
        <dl className="lsn-qa"><dt>SGDClassifier(loss="hinge") is which model?</dt><dd>A linear SVM; with loss="log_loss" it is logistic regression.</dd></dl>
        <dl className="lsn-qa"><dt>Why scale features for SGD?</dt><dd>Different scales make the loss ill-conditioned; the step must suit the steepest direction, so flat directions converge very slowly.</dd></dl>
        <dl className="lsn-qa"><dt>When choose SGD over a batch solver?</dt><dd>Very large n, streaming data, or data that does not fit in memory.</dd></dl>
      </>
    ),
    stage: <ScalingMovie />,
    takeaway: 'Losses, single-example updates, schedules, scaling, partial_fit.',
  },
];

export default function LcSgdClassifierRegressor({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
