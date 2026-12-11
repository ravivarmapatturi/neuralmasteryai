import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BoundaryMovie, SigmoidMovie } from '../three/learn/LogisticScenes';
import { LOG_ACC, LOG_HIST, LOG_W } from '../three/learn/ml1Math';
import { f2, f3, pc } from '../three/learn/ml1Plot';

const def = (color: string) => ({ '--def': color }) as CSSProperties;

const STEPS: LessonStep[] = [
  {
    title: 'From a score to a probability',
    body: (
      <>
        <p className="lsn-definition"><b>Logistic regression</b> is a classification model that computes a weighted sum of the features and passes it through the sigmoid function to output a probability between 0 and 1, trained by minimizing log loss (cross-entropy).</p>
        <p>Logistic regression is a classifier. It computes the same linear score as linear regression and squashes it into a probability with the sigmoid:</p>
        <Tex block>{String.raw`z = \mathbf{w}^\top\mathbf{x} + b, \qquad P(y=1\mid\mathbf{x}) = \sigma(z) = \frac{1}{1+e^{-z}}`}</Tex>
        <p>Predicting 1 when the probability is at least 0.5 is the same as predicting 1 when z ≥ 0, so the decision boundary <Tex>{String.raw`\mathbf{w}^\top\mathbf{x} + b = 0`}</Tex> is a straight line (a hyperplane in more dimensions).</p>
      </>
    ),
    stage: <SigmoidMovie />,
    takeaway: 'p = σ(wᵀx + b); boundary where wᵀx + b = 0.',
  },
  {
    title: 'The sigmoid and the log-odds',
    body: (
      <>
        <p>Invert the sigmoid and the score turns out to be the <b>log-odds</b>:</p>
        <Tex block>{String.raw`z = \log\frac{p}{1-p}`}</Tex>
        <p>So each weight has a clean meaning: increasing feature j by one unit adds w_j to the log-odds, i.e. multiplies the odds by <Tex>{String.raw`e^{w_j}`}</Tex>.</p>
        <p>{`In the trained toy model, w₁ = ${f2(LOG_W[1])}: one unit more of x₁ multiplies the odds of class 1 by ${f2(Math.exp(LOG_W[1]))}.`}</p>
        <p>Useful facts: σ(0) = 0.5, σ(−z) = 1 − σ(z), and σ′(z) = σ(z)(1 − σ(z)).</p>
      </>
    ),
    stage: <SigmoidMovie />,
    takeaway: 'z is the log-odds; e^w is the odds ratio per unit of a feature.',
  },
  {
    title: 'The loss comes from the probability model',
    body: (
      <>
        <p>Each label is a coin flip with probability p. Maximising the likelihood of the labels is the same as minimising the <b>log-loss</b> (binary cross-entropy):</p>
        <Tex block>{String.raw`L(\mathbf{w}) = -\frac{1}{n}\sum_{i}\Big[y_i\log p_i + (1-y_i)\log(1-p_i)\Big]`}</Tex>
        <p>A confident wrong answer is punished without limit: for a true positive predicted at p = 0.01 the log-loss is 4.61, while squared error would give only 0.98. Squared error with a sigmoid is also non-convex in w; log-loss is convex, with one global minimum.</p>
      </>
    ),
    stage: <SigmoidMovie />,
    takeaway: 'Log-loss = negative log-likelihood; convex, punishes confident mistakes hard.',
  },
  {
    title: 'The gradient, and solving it',
    body: (
      <>
        <p>Because σ′ = σ(1 − σ) cancels neatly, the gradient has exactly the same shape as linear regression's:</p>
        <Tex block>{String.raw`\nabla_{\mathbf{w}} L = \frac{1}{n}X^\top(\mathbf{p} - \mathbf{y})`}</Tex>
        <p>There is no closed form (p depends non-linearly on w), so we iterate. The stage runs batch gradient descent, learning rate 0.5:</p>
        <p>{`The loss falls from ${f3(LOG_HIST[0].L)} (= log 2, every p = 0.5) to ${f3(LOG_HIST.at(-1)!.L)} after 300 steps; training accuracy ${pc(LOG_ACC)}. The classes overlap, so no line gets them all.`}</p>
        <p>Libraries use second-order solvers (L-BFGS, Newton with Hessian <Tex>{String.raw`X^\top S X`}</Tex>, S = diag(p(1−p))) and add L2 regularisation by default (<code>C = 1/λ</code> in sklearn).</p>
      </>
    ),
    stage: <BoundaryMovie />,
    takeaway: '∇L = Xᵀ(p − y)/n; iterate (L-BFGS/Newton); regularise by default.',
  },
  {
    title: 'What it can separate, and more classes',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#ea580c')}><b>Linear boundary</b>Curved boundaries need engineered features (x², x₁x₂) or a different model.</li>
          <li style={def('#dc2626')}><b>Perfect separation</b>If a line separates the classes exactly, the weights grow without bound; regularisation keeps them finite.</li>
          <li style={def('#2563eb')}><b>Softmax</b>For K classes: <Tex>{String.raw`P(y=k\mid\mathbf{x}) = e^{z_k}/\sum_j e^{z_j}`}</Tex>, trained with cross-entropy.</li>
        </ul>
        <p>Its probabilities are usually well calibrated when the model is right, which is why it is the default baseline for any classification task.</p>
      </>
    ),
    stage: <BoundaryMovie />,
    takeaway: 'Linear boundary; separation needs regularisation; softmax for K classes.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why not use MSE for logistic regression?</dt><dd>With a sigmoid output MSE is non-convex and gives weak gradients for confident mistakes; log-loss is convex and comes from maximum likelihood.</dd></dl>
        <dl className="lsn-qa"><dt>Interpret a weight of 0.7.</dt><dd>One unit more of that feature multiplies the odds of class 1 by e^0.7 ≈ 2.01, others fixed.</dd></dl>
        <dl className="lsn-qa"><dt>Write the gradient.</dt><dd>Xᵀ(p − y)/n, the same shape as linear regression's.</dd></dl>
        <dl className="lsn-qa"><dt>What happens on perfectly separable data?</dt><dd>The likelihood keeps improving as ‖w‖ → ∞; without regularisation the weights diverge.</dd></dl>
        <dl className="lsn-qa"><dt>Is logistic regression a linear model?</dt><dd>Yes: its decision boundary and log-odds are linear in the features, though the probability is not.</dd></dl>
      </>
    ),
    stage: <BoundaryMovie />,
    takeaway: 'Sigmoid, log-odds, log-loss, gradient, separation, softmax.',
  },
];

export default function LcLogisticRegression({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
