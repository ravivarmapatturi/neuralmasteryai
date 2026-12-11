import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CostMovie, RocMovie, ThresholdMovie } from '../three/learn/MetricsScenes';
import { AUC, confusion, COSTS } from '../three/learn/ml1Math';
import { f2, f3 } from '../three/learn/ml1Plot';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [T0, T1, T2] = [0, 1, 2].map(confusion);
const [EQ, FN10] = COSTS;

const STEPS: LessonStep[] = [
  {
    title: 'Why models fail: bias and variance',
    body: (
      <>
        <p className="lsn-definition"><b>Model evaluation metrics</b> quantify how well a model performs on held-out data: accuracy, precision, recall, F1 and ROC-AUC for classification; MAE, RMSE and R² for regression, chosen to match the cost of each kind of error.</p>
        <p>For squared error, the expected test error at a point splits into three parts:</p>
        <Tex block>{String.raw`\mathbb{E}\big[(y-\hat f(\mathbf{x}))^2\big] = \underbrace{\big(\mathbb{E}\hat f - f\big)^2}_{\text{bias}^2} + \underbrace{\operatorname{Var}(\hat f)}_{\text{variance}} + \underbrace{\sigma^2}_{\text{noise}}`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>High bias</b>Train and validation errors both high: underfitting. Add features or capacity.</li>
          <li style={def('#ea580c')}><b>High variance</b>Low train error, much higher validation error: overfitting. More data, regularisation, simpler model.</li>
        </ul>
        <p>Every metric below is computed on data the model did not train on: a held-out test set or cross-validation folds.</p>
      </>
    ),
    stage: <ThresholdMovie />,
    takeaway: 'Test error = bias² + variance + noise; diagnose with train vs validation error.',
  },
  {
    title: 'Regression metrics',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>MSE / RMSE</b><Tex>{String.raw`\tfrac1n\sum(y-\hat y)^2`}</Tex>; RMSE in the target's units; dominated by large errors.</li>
          <li style={def('#16a34a')}><b>MAE</b><Tex>{String.raw`\tfrac1n\sum|y-\hat y|`}</Tex>; robust to outliers; rewards predicting the median.</li>
          <li style={def('#7c3aed')}><b>R²</b><Tex>{String.raw`1 - \text{SS}_{\text{res}}/\text{SS}_{\text{tot}}`}</Tex>: share of variance explained; 0 = predicting the mean, can be negative.</li>
          <li style={def('#ea580c')}><b>MAPE</b>Percentage error; undefined at y = 0 and biased towards under-prediction.</li>
        </ul>
        <p>Pick the metric that matches the loss the business actually pays.</p>
      </>
    ),
    stage: <CostMovie />,
    takeaway: 'RMSE punishes big misses, MAE is robust, R² is relative to the mean.',
  },
  {
    title: 'Classification metrics from the confusion matrix',
    body: (
      <>
        <Tex block>{String.raw`\text{precision} = \frac{TP}{TP+FP}, \quad \text{recall} = \frac{TP}{TP+FN}, \quad F_1 = \frac{2PR}{P+R}`}</Tex>
        <p>{`The stage scores 250 cases, only 50 positive. At threshold 1: TP ${T1.tp}, FP ${T1.fp}, FN ${T1.fn}, TN ${T1.tn}, so precision ${f3(T1.prec)}, recall ${f3(T1.rec)}, F1 ${f3(T1.f1)}. Lowering it to 0 raises recall to ${f3(T0.rec)} but drops precision to ${f3(T0.prec)}; raising it to 2 gives precision ${f3(T2.prec)}, recall ${f3(T2.rec)}.`}</p>
        <p>{`Accuracy misleads under imbalance: threshold 2 reaches ${f3(T2.acc)} accuracy while missing ${T2.fn} of 50 positives, and predicting "negative" for everyone already scores 0.800.`}</p>
      </>
    ),
    stage: <ThresholdMovie start={1} />,
    takeaway: 'Precision vs recall trade via the threshold; accuracy lies under imbalance.',
  },
  {
    title: 'ROC, AUC and PR curves',
    body: (
      <>
        <p>The ROC curve plots true positive rate against false positive rate for every threshold at once. Its area, <b>AUC</b>, is the probability that a random positive scores higher than a random negative:</p>
        <p>{`AUC = ${f3(AUC)} on the toy (0.5 = random, 1 = perfect ranking), computed directly from all 50 × 200 positive-negative pairs.`}</p>
        <p>ROC AUC ignores class balance, so with rare positives it can look good while precision is poor. The <b>precision-recall curve</b> and its average precision are more informative when positives are rare.</p>
      </>
    ),
    stage: <RocMovie />,
    takeaway: 'AUC = P(score⁺ > score⁻), threshold-free; use PR curves for rare positives.',
  },
  {
    title: 'Judging probabilities, and choosing the threshold from costs',
    body: (
      <>
        <p><b>Log-loss</b> and the <b>Brier score</b> <Tex>{String.raw`\tfrac1n\sum(p_i - y_i)^2`}</Tex> are proper scoring rules: they are optimised only by honest probabilities. A <b>calibration curve</b> checks that cases predicted at 0.7 are positive about 70% of the time; fix miscalibration with Platt scaling or isotonic regression.</p>
        <p>With calibrated probabilities, predict positive when <Tex>{String.raw`p > \frac{C_{FP}}{C_{FP} + C_{FN}}`}</Tex>. On raw scores, sweep the threshold and take the cheapest:</p>
        <p>{`With equal costs the best threshold is ${f2(EQ.best.t)} (total cost ${EQ.best.cost}); when a missed positive costs 10× a false alarm it drops to ${f2(FN10.best.t)} (cost ${FN10.best.cost}).`}</p>
      </>
    ),
    stage: <CostMovie />,
    takeaway: 'Proper scores + calibration; threshold = C_FP/(C_FP + C_FN), not 0.5.',
  },
  {
    title: 'Is the difference real? Common traps',
    body: (
      <>
        <p>A 0.5% gain on one test split may be noise. Use repeated or nested cross-validation, report spread, and compare models on the same folds with a paired test (paired t-test over folds, McNemar's test on one test set, or a bootstrap confidence interval).</p>
        <ol className="lsn-steps">
          <li><b>Leakage</b>: preprocessing fitted on all data, or features from the future. Fit everything inside the CV pipeline.</li>
          <li><b>Wrong split</b>: time series need forward-chaining splits; grouped data (same patient) needs GroupKFold.</li>
          <li><b>Tuning on the test set</b>: keep a final untouched test set, or use nested CV.</li>
          <li><b>Imbalance</b>: stratify folds; report PR-AUC, recall at fixed precision, or cost.</li>
        </ol>
      </>
    ),
    stage: <RocMovie />,
    takeaway: 'Paired comparisons on the same folds; guard against leakage and bad splits.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Precision vs recall: which matters for cancer screening?</dt><dd>Recall: a missed case (FN) costs far more than a false alarm, so lower the threshold.</dd></dl>
        <dl className="lsn-qa"><dt>What does AUC measure?</dt><dd>The probability a random positive is scored above a random negative; ranking quality independent of threshold.</dd></dl>
        <dl className="lsn-qa"><dt>Why can accuracy mislead?</dt><dd>With 95% negatives, predicting all-negative gets 95% while catching no positives.</dd></dl>
        <dl className="lsn-qa"><dt>How do you pick a threshold?</dt><dd>From costs: p &gt; C_FP/(C_FP + C_FN) with calibrated probabilities, or by minimising expected cost on validation data.</dd></dl>
        <dl className="lsn-qa"><dt>Train error low, validation error high: what now?</dt><dd>High variance: more data, regularisation, a simpler model, or early stopping.</dd></dl>
      </>
    ),
    stage: <ThresholdMovie start={2} />,
    takeaway: 'Bias/variance, regression & classification metrics, AUC, calibration, cost thresholds.',
  },
];

export default function LcModelEvaluationMetrics({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
