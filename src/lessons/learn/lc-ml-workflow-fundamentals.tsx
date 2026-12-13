import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { FitMovie, LeakMovie } from '../three/learn/WorkflowScenes';
import { BEST_DEG, CLEAN, CURVE, LEAK, mean } from '../three/learn/workflowMath';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f3 = (v: number) => v.toFixed(3);

const FLOW = ['Generalization', 'Types of learning', 'Splitting', 'Leakage', 'Messy data', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="ml workflow fundamentals flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The goal is generalization',
    body: (
      <>
        <p className="lsn-definition">The <b>ML workflow</b> is the sequence of steps to build a model: define the problem and metric, collect and clean data, split it into train, validation and test sets without leakage, engineer features, train and tune models, evaluate on the test set, then deploy and monitor.</p>
        <p><b>In plain words:</b> a model is only useful if it works on data it has never seen. The whole workflow (how you split, clean and check your data) exists to make sure the score you measure is honest.</p>
        <p>A model is judged on data it has never seen. Training error measures memory; the quantity we care about is the expected error on new data from the same distribution:</p>
        <Tex block>{String.raw`R(f) = \mathbb{E}_{(x,y)\sim P}\big[\ell(f(x), y)\big] \;\neq\; \tfrac{1}{n}\textstyle\sum_{i \in \text{train}} \ell(f(x_i), y_i)`}</Tex>
        <p>{`Fitting polynomials to 14 noisy points: training MSE falls from ${f3(CURVE[0].train)} at degree 0 to ${f3(CURVE[10].train)} at degree 10, but validation MSE is lowest at degree ${BEST_DEG} (${f3(CURVE[BEST_DEG].val)}) and explodes to ${f3(CURVE[10].val)} at degree 10.`}</p>
      </>
    ),
    stage: at(0, <FitMovie />),
    takeaway: 'Low training error is not the goal; low error on new data is.',
  },
  {
    title: 'Types of learning',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Supervised</b>Labelled pairs (x, y): regression and classification.</li>
          <li style={def('#9333ea')}><b>Unsupervised</b>Only x: clustering, dimensionality reduction, anomalies.</li>
          <li style={def('#16a34a')}><b>Self-supervised</b>Labels made from the data itself (next token, masked patch): how foundation models pretrain.</li>
          <li style={def('#ea580c')}><b>Reinforcement</b>Actions and rewards from an environment.</li>
        </ul>
      </>
    ),
    stage: at(1, <FitMovie />),
    takeaway: 'What supervision you have decides the family of methods.',
  },
  {
    title: 'Splitting the data',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>Train</b>: fit parameters.</li>
          <li><b>Validation</b>: choose models and hyperparameters (the degree, here).</li>
          <li><b>Test</b>: touched once, at the end, for the honest estimate.</li>
        </ol>
        <p>With little data, k-fold cross-validation rotates the validation role: k fits, each scored on the fold it did not see, averaged. Use stratified folds for imbalanced classes, group folds when samples share an entity (patient, user), and time-ordered splits for temporal data.</p>
      </>
    ),
    stage: at(2, <LeakMovie />),
    takeaway: 'Train fits, validation chooses, test reports; CV when data is scarce.',
  },
  {
    title: 'Keeping information where it belongs: leakage',
    body: (
      <>
        <p>{`Leakage is any route by which information about the held-out data reaches training. The stage runs a classic version: 1,000 features of pure noise, random labels. Choose the 10 features most correlated with the label using all the data, then cross-validate: accuracy ${mean(LEAK).toFixed(2)}, a fake signal. Do the selection inside each training fold and it falls to ${mean(CLEAN).toFixed(2)}, chance.`}</p>
        <p>Other common leaks: scaling or imputing with statistics from the full dataset, target encoding without folds, duplicates across splits, and features recorded after the outcome. Put every learned preprocessing step inside a Pipeline that is fitted per fold.</p>
      </>
    ),
    stage: at(3, <LeakMovie />),
    takeaway: 'Anything learned from data (scaler, selector, encoder) is fitted inside the fold.',
  },
  {
    title: 'Features, messy data and sampling',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Feature engineering</b>Domain transforms (ratios, logs, date parts, aggregates) often beat model changes on tabular data.</li>
          <li style={def('#9333ea')}><b>Selection</b>Filter (correlation, mutual information), wrapper (RFE) or embedded (L1, tree importance), always inside CV.</li>
          <li style={def('#dc2626')}><b>Missing values and outliers</b>Impute with train-fold statistics and add a missing-indicator; clip or use robust models.</li>
          <li style={def('#16a34a')}><b>Imbalance</b>Use stratified splits, class weights or resampling on the training fold only, and metrics like PR-AUC instead of accuracy.</li>
        </ul>
      </>
    ),
    stage: at(4, <FitMovie />),
    takeaway: 'Engineer features, impute and rebalance using training data only.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why separate validation and test sets?</dt><dd>Choosing models on a set biases its score upward; the test set stays unseen so its estimate is honest.</dd></dl>
        <dl className="lsn-qa"><dt>What does training vs validation error tell you?</dt><dd>Both high: underfitting. Training low, validation high: overfitting, as with the degree-10 polynomial.</dd></dl>
        <dl className="lsn-qa"><dt>Give an example of data leakage.</dt><dd>{`Selecting features or fitting a scaler on the full dataset before CV; on pure noise it produced ${mean(LEAK).toFixed(2)} accuracy instead of ${mean(CLEAN).toFixed(2)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do you split time series?</dt><dd>Train on the past and validate on the future (rolling or expanding windows), never shuffled.</dd></dl>
        <dl className="lsn-qa"><dt>How should you handle class imbalance in evaluation?</dt><dd>Stratify the splits, resample only training folds, and report precision/recall or PR-AUC rather than accuracy.</dd></dl>
      </>
    ),
    stage: at(5, <LeakMovie />),
    takeaway: 'Generalization, splits, CV, leakage, preprocessing hygiene.',
  },
];

export default function LcMlWorkflowFundamentals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
