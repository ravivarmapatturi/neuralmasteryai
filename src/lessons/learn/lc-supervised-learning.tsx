import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ErrorMovie, EvalMovie, HouseDataMovie } from '../three/learn/HousePrice3D';
import { PolyMovie, TwoTasksMovie } from '../three/learn/SupervisedHouse3D';
import { ERR, HOUSES, POLY, SPLIT } from '../three/learn/housePrices';

const f2 = (v: number) => v.toFixed(2);
const FLOW = ['Labelled examples', 'Two kinds of question', 'Split', 'Learn = lower the loss', 'Under / overfitting', 'Test once'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Supervised learning flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [p0, p1, p3, p8] = POLY;

const STEPS: LessonStep[] = [
  {
    title: 'What supervised learning is',
    body: (
      <>
        <p className="lsn-definition"><b>Supervised learning</b> trains a model on labelled examples, inputs paired with their correct outputs, so it learns a mapping it can apply to new inputs: <b>regression</b> when the output is a number, <b>classification</b> when it is a category.</p>
        <p><b>In plain words:</b> show the computer many solved examples, and it works out the rule, so it can answer new ones.</p>
        <p>{`Our running example for the whole Machine Learning section: ${HOUSES.length} houses that have already sold. For each we know the `}<b>features</b>{` (size, bedrooms) and the `}<b>label</b>{` (the price it sold for). The model's job: estimate the price of a house it has never seen.`}</p>
        <p>"Supervised" because the labels act like a teacher: during training the model's guess is always compared with the right answer.</p>
      </>
    ),
    stage: at(0, <HouseDataMovie />),
    takeaway: 'Supervised = learn from examples whose answers are known.',
  },
  {
    title: 'Two kinds of question: regression and classification',
    body: (
      <>
        <p>The same houses can answer two different questions:</p>
        <ul>
          <li><b>Regression</b>: "how much will it sell for?" The answer is a number (₹63 L). Left plot: a line through price vs size.</li>
          <li><b>Classification</b>: "will it sell within 30 days?" The answer is a category, yes or no. Right plot: each listing is a dot at 1 (sold fast) or 0 (slow), and the curve gives the probability of "yes".</li>
        </ul>
        <p>The type of label decides the type of problem, the loss and the metrics. Linear regression (next chapters) answers the first; logistic regression, trees and many others answer the second.</p>
      </>
    ),
    stage: at(1, <TwoTasksMovie />),
    takeaway: 'Number out → regression; category out → classification.',
  },
  {
    title: 'Split before anything else',
    body: (
      <>
        <p>Before training, set some houses aside. A model can simply memorise the houses it learned from, so the only honest test is on houses it never saw.</p>
        <ul>
          <li>{`Training set (${SPLIT.train.length} houses): the model learns from these.`}</li>
          <li>{`Validation set (${SPLIT.val.length}): used to compare choices, like how flexible the model should be.`}</li>
          <li>{`Test set (${SPLIT.test.length}): locked away and used once, at the very end.`}</li>
        </ul>
        <p>Typical splits are about 70 / 15 / 15, or k-fold cross-validation when data is scarce. Data that comes in time order is split by date, never at random.</p>
      </>
    ),
    stage: at(2, <HouseDataMovie split />),
    takeaway: 'Train to learn, validation to choose, test once to report.',
  },
  {
    title: 'Learning means making the loss small',
    body: (
      <>
        <p>The model starts with a guess, for example a straight line. For each training house, the error is the real price minus the predicted price (the red gaps). The <b>loss</b> turns all those errors into one number; for prices, the usual loss is the mean squared error:</p>
        <Tex block>{String.raw`\text{MSE} = \frac{1}{n}\sum_{i=1}^{n}\big(y_i - \hat y_i\big)^2`}</Tex>
        <p>{`Training = adjusting the model until this number is as small as possible. For the best straight line the typical miss (√MSE) is ₹${f2(ERR.train)} L per training house. The linear-regression chapter shows exactly how the line is found.`}</p>
      </>
    ),
    stage: at(3, <ErrorMovie />),
    takeaway: 'Loss = one number for how wrong the model is; training lowers it.',
  },
  {
    title: 'Too simple, just right, too flexible',
    body: (
      <>
        <p>How flexible should the model be? Try curves of different <b>degree</b> on the stage (degree 0 is a flat line, 1 a straight line, 8 a very wiggly curve):</p>
        <ul>
          <li>{`Degree 0: training error ₹${f2(p0.train)} L, validation ₹${f2(p0.val)} L. Too simple: it misses the pattern even on the training houses. That is `}<b>underfitting</b>{` (high bias).`}</li>
          <li>{`Degree 1: ₹${f2(p1.train)} L and ₹${f2(p1.val)} L. Small errors everywhere: the best of the four on new houses.`}</li>
          <li>{`Degree 3: training ₹${f2(p3.train)} L, but validation ₹${f2(p3.val)} L: already slightly worse on new houses.`}</li>
          <li>{`Degree 8: training ₹${f2(p8.train)} L (it passes through every training house) but validation ₹${f2(p8.val)} L. It memorised the noise. That is `}<b>overfitting</b>{` (high variance).`}</li>
        </ul>
        <p>Training error alone always prefers the most flexible model. That is why we choose on the validation set.</p>
      </>
    ),
    stage: at(4, <PolyMovie />),
    takeaway: 'Underfit: bad everywhere. Overfit: perfect on training, bad on new data. Choose on validation.',
  },
  {
    title: 'Test once, then ship',
    body: (
      <>
        <p>{`With the choices made on validation (a straight line), score the model once on the locked test houses: RMSE ₹${f2(ERR.test)} L. That is the number you report, because it is the only one the model and you never looked at while deciding.`}</p>
        <p>The whole recipe, used for every model in this section: <b>labelled data → split → pick a model and a loss → train on the training set → compare choices on validation → report once on test</b>.</p>
        <dl className="lsn-qa"><dt>Regression or classification?</dt><dd>Decided by the label: a number is regression, a category is classification.</dd></dl>
        <dl className="lsn-qa"><dt>Why not tune on the test set?</dt><dd>Every decision made by looking at it leaks information, so the test score stops measuring performance on truly new data.</dd></dl>
        <dl className="lsn-qa"><dt>How do you spot overfitting?</dt><dd>Training error keeps falling while validation error rises.</dd></dl>
      </>
    ),
    stage: at(5, <EvalMovie />),
    takeaway: 'Labelled data → split → train → choose on validation → test once.',
  },
];

export default function LcSupervisedLearning({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
