import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ClosedFormMovie, GDMovie, J_MIN, LR_RUNS } from '../three/learn/LinearRegressionLcScenes';
import { LR_CLOSED } from '../three/learn/ml1Math';
import { f3 } from '../three/learn/ml1Plot';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const run = (lr: number) => LR_RUNS.find((r) => r.lr === lr)!.hist;

const STEPS: LessonStep[] = [
  {
    title: 'The hypothesis: a weighted sum',
    body: (
      <>
        <p className="lsn-definition"><b>Linear regression</b> models a numeric target as a weighted sum of input features plus an intercept, ŷ = w·x + b, with weights chosen to minimize the mean squared error between predictions and true values.</p>
        <p>Linear regression predicts a number as a bias plus a weighted sum of the features:</p>
        <Tex block>{String.raw`\hat y = h_\theta(\mathbf{x}) = \theta_0 + \theta_1 x_1 + \dots + \theta_d x_d = \boldsymbol\theta^\top \mathbf{x}`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#ea580c')}><b>θ₀ (bias, b)</b>The prediction when every feature is 0.</li>
          <li style={def('#2563eb')}><b>θⱼ (weight, w)</b>How much ŷ changes when feature j rises by one unit, others fixed.</li>
        </ul>
        <p>The toy on the stage has 20 points generated from y = 1 + 0.8x + noise, so the true line is known and we can watch the fit approach it.</p>
      </>
    ),
    stage: <ClosedFormMovie />,
    takeaway: 'ŷ = θᵀx: one weight per feature plus a bias.',
  },
  {
    title: 'The cost: mean squared error',
    body: (
      <>
        <p>Each residual is the vertical gap between a point and the line. The cost squares them and averages (the ½ makes the derivative tidy):</p>
        <Tex block>{String.raw`J(\boldsymbol\theta) = \frac{1}{2m}\sum_{i=1}^{m}\big(h_\theta(\mathbf{x}^{(i)}) - y^{(i)}\big)^2`}</Tex>
        <p>Squaring punishes big misses much more than small ones and makes J a smooth bowl in θ: one minimum, no local traps. As a function of (b, w), J is the coloured surface in the next step.</p>
        <p>{`At the best line this toy's cost is J = ${f3(J_MIN)}; the noise in the labels means it can never reach 0.`}</p>
      </>
    ),
    stage: <ClosedFormMovie />,
    takeaway: 'MSE is a convex bowl over θ; its minimum is the least-squares line.',
  },
  {
    title: 'Deriving the gradient',
    body: (
      <>
        <p>Differentiate J with the chain rule. For one weight:</p>
        <Tex block>{String.raw`\frac{\partial J}{\partial \theta_j} = \frac{1}{m}\sum_{i=1}^m \big(h_\theta(\mathbf{x}^{(i)}) - y^{(i)}\big)\,x_j^{(i)}`}</Tex>
        <p>Read it as: error times input, averaged. In vector form for all weights at once:</p>
        <Tex block>{String.raw`\nabla_\theta J = \frac{1}{m} X^\top (X\boldsymbol\theta - \mathbf{y})`}</Tex>
        <p>X is the m×(d+1) design matrix with a leading column of ones for the bias.</p>
      </>
    ),
    stage: <GDMovie />,
    takeaway: '∇J = (1/m)·Xᵀ(Xθ − y): error times input, averaged.',
  },
  {
    title: 'Gradient descent',
    body: (
      <>
        <p>Repeat a step downhill until the cost stops falling:</p>
        <Tex block>{String.raw`\boldsymbol\theta \leftarrow \boldsymbol\theta - \alpha\, \nabla_\theta J`}</Tex>
        <p>{`The stage runs it for real from (0, 0). After 20 steps the cost is ${f3(run(0.02)[20].J)} with α = 0.02, ${f3(run(0.1)[20].J)} with α = 0.1 and ${f3(run(0.25)[20].J)} with α = 0.25. A small learning rate crawls; too large a rate overshoots and, past about 2 / (largest curvature), diverges.`}</p>
        <p>Scale features first: on very different scales the bowl becomes a long narrow valley and gradient descent zigzags.</p>
      </>
    ),
    stage: <GDMovie />,
    takeaway: 'θ ← θ − α∇J; α too small crawls, too large diverges; scale features.',
  },
  {
    title: 'The closed form: the normal equation',
    body: (
      <>
        <p>Set the gradient to zero and solve directly:</p>
        <Tex block>{String.raw`X^\top X\,\boldsymbol\theta = X^\top \mathbf{y} \;\Rightarrow\; \boldsymbol\theta = (X^\top X)^{-1} X^\top \mathbf{y}`}</Tex>
        <p>{`On the toy it gives b = ${f3(LR_CLOSED[0])}, w = ${f3(LR_CLOSED[1])} (truth: 1 and 0.8). Gradient descent with α = 0.1 reaches b = ${f3(run(0.1).at(-1)!.b)}, w = ${f3(run(0.1).at(-1)!.w)}: the same answer.`}</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Closed form</b>Exact, no α, but costs O(d³) and fails if XᵀX is singular (duplicate features).</li>
          <li style={def('#7c3aed')}><b>Gradient descent</b>O(md) per step, scales to millions of features and streams; needs α and scaling.</li>
        </ul>
        <p>Libraries use a QR or SVD solve rather than forming the inverse, for numerical stability.</p>
      </>
    ),
    stage: <ClosedFormMovie />,
    takeaway: 'θ = (XᵀX)⁻¹Xᵀy for small d; gradient descent when d or m is huge.',
  },
  {
    title: 'Assumptions behind it',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>Linearity</b>: y really is (close to) a linear function of the features you gave it.</li>
          <li><b>Independent errors</b>, with <b>constant variance</b> (homoscedasticity).</li>
          <li><b>No perfect multicollinearity</b>: otherwise XᵀX cannot be inverted; near-collinearity makes weights unstable (fixed by ridge, next lesson).</li>
          <li><b>Normal errors</b> only matter for confidence intervals and p-values, not for the fit.</li>
        </ol>
        <p>Check them with a residual plot: residuals against predictions should look like structureless noise.</p>
      </>
    ),
    stage: <ClosedFormMovie />,
    takeaway: 'Linear, independent, constant-variance errors; check residuals.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Write the gradient of MSE for linear regression.</dt><dd>(1/m)·Xᵀ(Xθ − y).</dd></dl>
        <dl className="lsn-qa"><dt>When prefer gradient descent over the normal equation?</dt><dd>Many features (O(d³) inverse is too slow), data that does not fit in memory, or online updates.</dd></dl>
        <dl className="lsn-qa"><dt>Why is MSE convex here?</dt><dd>It is a quadratic in θ with Hessian XᵀX/m, which is positive semi-definite.</dd></dl>
        <dl className="lsn-qa"><dt>What breaks with two identical features?</dt><dd>XᵀX is singular; infinitely many θ fit equally well. Drop one or add a ridge penalty.</dd></dl>
        <dl className="lsn-qa"><dt>Why scale features before gradient descent?</dt><dd>Different scales stretch the cost bowl; the largest curvature caps the step size, so progress along flat directions is slow.</dd></dl>
      </>
    ),
    stage: <GDMovie />,
    takeaway: 'Hypothesis, MSE, gradient, GD vs normal equation, assumptions.',
  },
];

export default function LcLinearRegression({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
