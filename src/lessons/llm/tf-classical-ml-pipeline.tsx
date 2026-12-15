import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import ClassicalPipeline3D from '../three/learn/ClassicalPipeline3D';
import { BEST, LAMBDAS, ROWS, RUNS, SCALE, SPLIT, TEST_ACC } from '../three/learn/classicalPipeline';

const pct = (v: number) => `${Math.round(v * 100)}%`;
const churned = ROWS.filter((r) => r.churn).length;

const FLOW = ['The data', 'Split', 'Preprocess', 'Train', 'Validate', 'Tune', 'Test & save', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="classical ml pipeline flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Training a classical ML model: definition and the data',
    body: (
      <>
        <p className="lsn-definition"><b>Training a classical machine-learning model</b> means fitting a model, such as logistic regression, a decision tree or gradient-boosted trees, to labelled <b>structured (tabular) data</b>, so it learns a mapping from feature columns to a target column that generalizes to new rows.</p>
        <p><b>In plain words:</b> you have a table, and you want the computer to learn the pattern behind one column from the others, then check honestly that the pattern holds for rows it has never seen.</p>
        <p>{`Our table: ${ROWS.length} customers of a phone company. Two `}<b>features</b>{` (tenure in months, support calls last quarter) and one `}<b>label</b>{` (did they churn?). ${churned} churned and ${ROWS.length - churned} stayed. Every number in this lesson comes from this table.`}</p>
      </>
    ),
    stage: at(0, <ClassicalPipeline3D at={0} />),
    takeaway: 'Rows = examples, feature columns = inputs, label column = what the model must predict.',
  },
  {
    title: '1 · Split into train, validation and test',
    body: (
      <>
        <p>Before anything else, the rows are split once, at random, into three sets:</p>
        <ul>
          <li>{`Train: ${SPLIT.train.length} rows. The model learns from these.`}</li>
          <li>{`Validation: ${SPLIT.val.length} rows. These are used to compare settings.`}</li>
          <li>{`Test: ${SPLIT.test.length} rows. These stay locked until the final check.`}</li>
        </ul>
        <p>Splitting first is what makes the final score honest. If the model, or you, ever look at the test rows while making choices, the test score stops measuring how well the model works on new data. Real projects use about 70/15/15. With time-ordered data you split by date instead of at random, and with small data you use cross-validation.</p>
      </>
    ),
    stage: at(1, <ClassicalPipeline3D at={1} />),
    takeaway: 'Split once, first; the test set stays untouched until the very end.',
  },
  {
    title: '2 · Preprocess, using training statistics only',
    body: (
      <>
        <p>Features on different scales (tenure up to 60, calls up to 9) slow gradient descent and distort distance-based models, so we <b>standardize</b> each feature: subtract its mean and divide by its standard deviation.</p>
        <p>{`The mean and standard deviation come from the training rows only: tenure ${SCALE.tMean.toFixed(1)} ± ${SCALE.tStd.toFixed(1)} months, calls ${SCALE.cMean.toFixed(2)} ± ${SCALE.cStd.toFixed(2)}. Validation and test rows are transformed with those same numbers. Computing them on all rows would leak information about the test set into training, a mistake called `}<b>data leakage</b>.</p>
        <p>The same rule applies to every preprocessing step that learns something, such as encoding categories or filling missing values. In scikit-learn, a <code>Pipeline</code> enforces it.</p>
      </>
    ),
    stage: at(2, <ClassicalPipeline3D at={2} />),
    takeaway: 'Fit preprocessing on train only, then apply the same transformation to validation and test.',
  },
  {
    title: '3 · Train the model',
    body: (
      <>
        <p>We use <b>logistic regression</b>. It computes a weighted sum of the scaled features plus a bias and squashes it into a probability of churn with the sigmoid function. The purple line is where that probability is exactly 50%: the <b>decision boundary</b>.</p>
        <p>{`Training starts with all weights at zero and runs gradient descent. Each epoch nudges the weights to reduce the `}<b>log loss</b>{` on the ${SPLIT.train.length} training rows, and the boundary turns until it separates churned from stayed customers as well as a straight line can. After ${BEST.hist.length} epochs, training accuracy is ${pct(BEST.trainAcc)}.`}</p>
      </>
    ),
    stage: at(3, <ClassicalPipeline3D at={3} />),
    takeaway: 'Training = repeatedly adjusting weights to lower the loss on the training rows.',
  },
  {
    title: '4 · Validate on rows the model has not seen',
    body: (
      <>
        <p>{`Training accuracy is optimistic, because the model was fitted to those exact rows. The validation rows (diamonds) were never used for fitting, so their accuracy, ${pct(BEST.valAcc)}, estimates how the model does on new customers.`}</p>
        <p>A large gap, with high training accuracy and much lower validation accuracy, signals <b>overfitting</b>: the model memorized noise. Our model has only three numbers to learn, so it has little room to overfit.</p>
      </>
    ),
    stage: at(4, <ClassicalPipeline3D at={4} />),
    takeaway: 'Validation accuracy, not training accuracy, tells you how the model generalizes.',
  },
  {
    title: '5 · Tune hyperparameters with the validation set',
    body: (
      <>
        <p>Settings chosen before training are <b>hyperparameters</b>, such as the regularization strength λ, which penalizes large weights. We train one model per value and keep the value with the best validation accuracy:</p>
        <p>{RUNS.map((r) => `λ = ${r.lambda}: validation ${pct(r.valAcc)}`).join(' · ')}</p>
        <p>{`On a tie we keep the stronger regularization (simpler model), so λ = ${BEST.lambda} is chosen. Real searches cover many hyperparameters at once, with grid search, random search or Bayesian optimization, and the next lesson, Hyperparameter Optimization, goes deep on them.`}</p>
      </>
    ),
    stage: at(5, <ClassicalPipeline3D at={5} />),
    takeaway: `Pick hyperparameters by validation score; search methods scale this to many settings (tried: λ ∈ {${LAMBDAS.join(', ')}}).`,
  },
  {
    title: '6 · Test once, then save the model',
    body: (
      <>
        <p>{`With every choice made, we open the test rows exactly once. Test accuracy is ${pct(TEST_ACC)}. That is the number to report, because nothing was tuned on it.`}</p>
        <p>Then the chosen model is saved together with its preprocessing (the training mean and standard deviation) as one pipeline, so production inputs are transformed exactly as the training data was. Often the model is retrained on train + validation with the chosen settings before saving.</p>
        <p>With only 4 test rows, each row is worth 25 percentage points. Real test sets need hundreds of rows for the score to be stable.</p>
      </>
    ),
    stage: at(6, <ClassicalPipeline3D at={6} />),
    takeaway: 'Report the test score once; ship preprocessing and model together as one pipeline.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Walk through training a model on tabular data.</dt><dd>Define the target and metric, split into train/validation/test, fit preprocessing on train only, train the model, evaluate on validation, tune hyperparameters on validation, evaluate once on test, and save the preprocessing and model together.</dd></dl>
        <dl className="lsn-qa"><dt>Why three sets instead of two?</dt><dd>Validation is used to make choices, so it slowly stops being "unseen". A separate test set, untouched until the end, gives an unbiased final estimate.</dd></dl>
        <dl className="lsn-qa"><dt>What is data leakage? Give an example.</dt><dd>Information from outside the training data influencing the model, for example scaling with statistics computed on all rows, or a feature that is only known after the outcome.</dd></dl>
        <dl className="lsn-qa"><dt>Train accuracy 99%, validation 70%. What is happening?</dt><dd>Overfitting: add regularization, simplify the model, add data, or check for leakage between rows.</dd></dl>
      </>
    ),
    stage: at(7, <ClassicalPipeline3D at={6} />),
    takeaway: 'Split, preprocess on train, fit, validate, tune, test once, save the pipeline.',
  },
];

export default function ClassicalMlPipeline({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
