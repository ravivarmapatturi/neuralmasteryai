import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { FAMILY } from '../three/learn/ml1Math';
import { f3 } from '../three/learn/ml1Plot';
import { ABS, AVG, FamilyMovie, LossTargetMovie, SQ } from '../three/learn/SupervisedScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [LIN, KNN, TREE] = FAMILY;

const STEPS: LessonStep[] = [
  {
    title: 'The setup: pairs in, a function out',
    body: (
      <>
        <p className="lsn-definition"><b>Supervised learning</b> trains a model on labelled examples, inputs paired with correct outputs, so it learns a mapping it can apply to new inputs: <b>classification</b> when the output is a category, <b>regression</b> when it is a number.</p>
        <p>Supervised learning starts from pairs <Tex>{String.raw`(\mathbf{x}_i, y_i)`}</Tex>: an input made of <b>features</b> and its <b>label</b>. We want a function <Tex>{'f'}</Tex> that predicts <Tex>{'y'}</Tex> well on <i>new</i> pairs from the same source.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Regression</b>y is a number: a price, a temperature, a delivery time.</li>
          <li style={def('#ea580c')}><b>Classification</b>y is one of K classes; most classifiers output a probability per class.</li>
        </ul>
        <p>Training means minimising an average loss over the training pairs, usually plus a penalty on complexity:</p>
        <Tex block>{String.raw`\hat f = \arg\min_f \frac{1}{n}\sum_{i=1}^n L\big(y_i, f(\mathbf{x}_i)\big) + \text{penalty}(f)`}</Tex>
      </>
    ),
    stage: <FamilyMovie />,
    takeaway: 'Learn f from labelled pairs so it predicts well on new pairs.',
  },
  {
    title: 'The loss decides the target',
    body: (
      <>
        <p>Give a model total freedom and ask what single number <Tex>{'c'}</Tex> it should predict for an input whose label is uncertain. The answer depends on the loss, not the model:</p>
        <Tex block>{String.raw`\arg\min_c \mathbb{E}[(y-c)^2] = \mathbb{E}[y], \qquad \arg\min_c \mathbb{E}|y-c| = \operatorname{median}(y)`}</Tex>
        <p>{`The stage slides c across nine labels with one outlier at 12 and measures the loss for real. Squared error bottoms out at c = ${SQ.c.toFixed(2)}, the mean; absolute error at c = ${ABS.c.toFixed(2)}, the median. One outlier moved the squared-error answer a whole unit.`}</p>
        <p>For classification, zero-one loss is minimised by the most probable class: the Bayes classifier.</p>
      </>
    ),
    stage: <LossTargetMovie />,
    takeaway: 'Squared loss → conditional mean; absolute loss → median; 0-1 loss → most probable class.',
  },
  {
    title: 'Model families and their bets',
    body: (
      <>
        <p>The loss fixes what we estimate; the model decides how. Each family makes a bet about the shape of the answer, its <b>inductive bias</b>:</p>
        <ul className="lsn-defs">
          <li style={def('#64748b')}><b>Linear</b>Effects add up with fixed weights.</li>
          <li style={def('#16a34a')}><b>Trees</b>The answer is constant inside axis-aligned boxes.</li>
          <li style={def('#7c3aed')}><b>Nearest neighbours</b>Similar inputs have similar outputs.</li>
        </ul>
        <p>{`On the 24 training points of a wiggly curve, test MSE inside the data range is ${f3(LIN.test)} for the straight line, ${f3(KNN.test)} for 4-NN and ${f3(TREE.test)} for a depth-3 tree. The line cannot bend; the flexible models can.`}</p>
        <p>Linear models are <b>parametric</b> (fixed size); k-NN and trees are <b>non-parametric</b> and grow with the data.</p>
      </>
    ),
    stage: <FamilyMovie start="knn" />,
    takeaway: 'Every model is a bet about the shape of f; flexible bets win when the data is curved.',
  },
  {
    title: 'What happens away from the data',
    body: (
      <>
        <p>Inside the training range, flexible models follow the pattern. Beyond it, each model does what its bias dictates: the line keeps going, while trees and k-NN go flat at the value of the edge.</p>
        <p>{`On x from 3 to 4.5, where there is no training data, the MSE is ${f3(LIN.far)} for the line, ${f3(KNN.far)} for k-NN and ${f3(TREE.far)} for the tree. Here the line happens to win, because the true curve keeps rising, but none of them is reliable: the data says nothing about that region.`}</p>
        <p>Production will ask about next year's prices or a sensor beyond its usual range. Know what your model does there.</p>
      </>
    ),
    stage: <FamilyMovie start="tree" />,
    takeaway: 'Lines extrapolate linearly, trees and k-NN go flat; neither is trustworthy off the data.',
  },
  {
    title: 'Combining models',
    body: (
      <>
        <p>Different models make different mistakes, so combining them can cancel some out.</p>
        <ol className="lsn-steps">
          <li><b>Averaging</b> (voting): helps most when the models' errors are weakly correlated. Random forests are built on this.</li>
          <li><b>Boosting</b>: fit models in sequence, each on the errors of the previous ones; reduces bias.</li>
          <li><b>Stacking</b>: train a meta-model on out-of-fold predictions of the base models.</li>
        </ol>
        <p>{`Averaging the k-NN and tree predictions gives inside-range MSE ${f3(AVG.test)}, against ${f3(KNN.test)} and ${f3(TREE.test)} alone: on this toy the average sits between the two, not below both. Averaging pays off when the errors are less correlated than these two.`}</p>
        <p>Some problems need their own loss and evaluation: time series (no random splits), survival analysis (censoring), ranking (NDCG).</p>
      </>
    ),
    stage: <FamilyMovie start="avg" />,
    takeaway: 'Average to cut variance, boost to cut bias, stack to learn the combination.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does a model trained with squared error estimate?</dt><dd>The conditional mean E[y | x]; absolute error gives the conditional median, quantile loss a quantile.</dd></dl>
        <dl className="lsn-qa"><dt>Regression vs classification?</dt><dd>Regression predicts a number; classification predicts one of K classes, usually via class probabilities and a threshold.</dd></dl>
        <dl className="lsn-qa"><dt>What is inductive bias?</dt><dd>The assumption a model makes about the form of f (additive, piecewise constant, locally smooth). It decides what the model can learn from finite data.</dd></dl>
        <dl className="lsn-qa"><dt>How does a random forest extrapolate?</dt><dd>It doesn't: beyond the training range it predicts the constant of the edge leaves, a flat line.</dd></dl>
        <dl className="lsn-qa"><dt>Why must stacking use out-of-fold predictions?</dt><dd>In-sample predictions are overfit and look better than they are, so the meta-model would learn to trust the wrong base model.</dd></dl>
      </>
    ),
    stage: <LossTargetMovie />,
    takeaway: 'Loss → target, model → bias, combine to cancel errors, check behaviour off the data.',
  },
];

export default function LcSupervisedLearning({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
