import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CurvesMovie, PlaneMovie } from '../three/learn/SgdHouse3D';
import { BEST_MSE, RUNS } from '../three/learn/sgdHouses';

const f2 = (v: number) => v.toFixed(2);
const FLOW = ['Batch GD', 'One house at a time', 'The noise', 'Decaying step', 'Classifier too'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="SGD flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const { batch, sgd, sgdBig, decay } = RUNS;

const STEPS: LessonStep[] = [
  {
    title: 'What SGD is: start from batch gradient descent',
    body: (
      <>
        <p className="lsn-definition"><b>Stochastic gradient descent (SGD)</b> trains a model by updating its weights after each single example (or small mini-batch) instead of after the whole dataset, using that example's gradient as a cheap, noisy estimate of the full one. scikit-learn's <code>SGDRegressor</code> and <code>SGDClassifier</code> fit linear models this way.</p>
        <p>Recall gradient descent from linear regression: compute the error on <b>all</b> training houses, average the gradient, take one step. That is <b>batch gradient descent</b>.</p>
        <p>{`Watch it on the plane of the two weights (w: price per standard deviation of size, b: base price). Starting at (0, 0), each pass over the 9 houses gives one smooth step towards the best point. After 12 passes, 12 updates, the training error is ${f2(batch.finalMse)} (the best possible is ${f2(BEST_MSE)}).`}</p>
        <p>With 9 houses that is cheap. With 100 million rows, every single step means reading all 100 million.</p>
      </>
    ),
    stage: at(0, <PlaneMovie start="batch" />),
    takeaway: 'Batch GD: one careful step per full pass over the data.',
  },
  {
    title: 'SGD: update after every single house',
    body: (
      <>
        <p>SGD takes one house at a time, in a shuffled order, and updates the weights right away using only that house's error:</p>
        <Tex block>{String.raw`w \leftarrow w - \alpha\cdot 2\,(\hat y_i - y_i)\,x_i,\qquad b \leftarrow b - \alpha\cdot 2\,(\hat y_i - y_i)`}</Tex>
        <p>{`One pass over the 9 houses is now 9 updates. With step size α = 0.05, after the first pass the error is already ${f2(sgd.afterOne)} where batch GD, with its single update, is still at ${f2(batch.afterOne)}.`}</p>
        <p>Each step is cheap and roughly right, so SGD makes progress long before it has seen all the data. It can even learn from a stream of data that never ends (<code>partial_fit</code>).</p>
      </>
    ),
    stage: at(1, <PlaneMovie start="sgd" />),
    takeaway: 'SGD: many cheap updates, one per example.',
  },
  {
    title: 'The price: noisy steps',
    body: (
      <>
        <p>One house is a noisy hint about the whole dataset, so SGD's path zigzags. Compare all four runs by the amount of data they have looked at:</p>
        <ul>
          <li>{`Batch GD: smooth, but one step per pass. Final error ${f2(batch.finalMse)}.`}</li>
          <li>{`SGD, α = 0.05: fast early progress, then hovers around the best (${f2(sgd.finalMse)}).`}</li>
          <li>{`SGD, α = 0.2: bigger steps, bigger bounces. Over the last passes the error keeps jumping (${sgdBig.lastEpochs.map(f2).join(', ')}): it never settles.`}</li>
        </ul>
        <p>In practice <b>mini-batches</b> (say 32 to 512 examples per step) sit in between: less noise than single examples, and they keep a GPU busy. That is how neural networks are trained.</p>
      </>
    ),
    stage: at(2, <CurvesMovie />),
    takeaway: 'SGD trades smoothness for speed; a big fixed step keeps bouncing.',
  },
  {
    title: 'Fix the bouncing: shrink the step over time',
    body: (
      <>
        <p>Big steps help early, small steps help at the end. So shrink the learning rate as training goes on, a <b>learning-rate schedule</b>. Here α starts at 0.2 and shrinks every pass: α = 0.2 / (1 + 0.5 × pass).</p>
        <p>{`The decaying run moves fast at first and then settles exactly at the best point: final error ${f2(decay.finalMse)}. scikit-learn's SGD models use a decaying schedule ("optimal" or "invscaling") by default; neural networks use warm-up then cosine or step decay.`}</p>
        <p>Two more practical rules: <b>shuffle</b> the data every pass, and <b>standardise</b> the features, or one feature's large scale makes every step zigzag.</p>
      </>
    ),
    stage: at(3, <PlaneMovie start="decay" />),
    takeaway: 'Decay the learning rate: fast start, calm finish.',
  },
  {
    title: 'The same engine for classification',
    body: (
      <>
        <p>SGD is an optimizer, not a model. Swap the loss and the same loop trains a classifier:</p>
        <ul>
          <li><code>SGDRegressor</code>: squared error, as on the houses. Add <code>penalty="l2"</code>, <code>"l1"</code> or <code>"elasticnet"</code> to get ridge, lasso or elastic net.</li>
          <li><code>SGDClassifier(loss="log_loss")</code>: logistic regression, for example "will this listing sell within 30 days?".</li>
          <li><code>SGDClassifier(loss="hinge")</code>: a linear support vector machine.</li>
        </ul>
        <dl className="lsn-qa"><dt>Batch GD, SGD or mini-batch?</dt><dd>Batch for small data; SGD for huge or streaming data; mini-batch (the default for neural networks) for the best of both.</dd></dl>
        <dl className="lsn-qa"><dt>Why does SGD need a decaying learning rate?</dt><dd>Each step uses a noisy gradient; with a fixed step the weights keep bouncing around the minimum instead of settling.</dd></dl>
        <dl className="lsn-qa"><dt>Why shuffle?</dt><dd>Ordered data (all cheap houses first) makes consecutive steps biased and the path swings.</dd></dl>
      </>
    ),
    stage: at(4, <CurvesMovie />),
    takeaway: 'SGD = the optimizer; the loss decides regressor vs classifier.',
  },
];

export default function LcSgdClassifierRegressor({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
