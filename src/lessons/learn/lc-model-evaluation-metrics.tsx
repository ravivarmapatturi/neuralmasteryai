import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ConfMovie, RocMovie, ScoreMovie } from '../three/learn/MetricsHouse3D';
import { ALWAYS_SLOW_ACC, AUC, confusion, HELD, N_NEG, N_POS } from '../three/learn/metricsHouses';
import { ERR } from '../three/learn/housePrices';

const pct = (v: number) => `${Math.round(v * 100)}%`, f2 = (v: number) => v.toFixed(2);
const FLOW = ['Four outcomes', 'Precision & recall', 'The threshold', 'ROC & AUC', 'Regression metrics'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Metrics flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const m3 = confusion(0.3), m5 = confusion(0.5), m7 = confusion(0.7);

const STEPS: LessonStep[] = [
  {
    title: 'What we measure: four kinds of outcome',
    body: (
      <>
        <p className="lsn-definition"><b>Model evaluation metrics</b> are numbers that summarise how well a model's predictions match the truth on data it did not train on. For classification they are built from the <b>confusion matrix</b>; for regression from the prediction errors.</p>
        <p>{`Our model: the 25-tree random forest from earlier, predicting whether each of ${HELD.length} held-out listings sold within 30 days (${N_POS} did, ${N_NEG} did not). Every prediction lands in one of four boxes:`}</p>
        <ul>
          <li><b>True positive (TP)</b>: sold fast, and we said fast.</li>
          <li><b>False positive (FP)</b>: we said fast, but it was slow: a false alarm.</li>
          <li><b>False negative (FN)</b>: it sold fast, but we said slow: a miss.</li>
          <li><b>True negative (TN)</b>: slow, and we said slow.</li>
        </ul>
        <p>{`At threshold 0.5: ${m5.tp} TP, ${m5.fp} FP, ${m5.fn} FN, ${m5.tn} TN. Accuracy, (TP + TN) ÷ all, is ${pct(m5.acc)}. But a lazy model that always says "slow" already gets ${pct(ALWAYS_SLOW_ACC)}, and with rarer positives (fraud, disease) it would look even better while being useless.`}</p>
      </>
    ),
    stage: at(0, <ConfMovie start={0.5} />),
    takeaway: 'TP, FP, FN, TN; accuracy alone hides which mistakes you make.',
  },
  {
    title: 'Precision and recall',
    body: (
      <>
        <p>Two questions that accuracy mixes together:</p>
        <Tex block>{String.raw`\text{precision} = \frac{TP}{TP + FP}\qquad \text{recall} = \frac{TP}{TP + FN}`}</Tex>
        <ul>
          <li>{`Precision: of the listings we called "fast", how many really were? ${pct(m5.precision)}.`}</li>
          <li>{`Recall: of the listings that really sold fast, how many did we catch? ${pct(m5.recall)}.`}</li>
        </ul>
        <p>{`F1 is their harmonic mean, one number that is only high when both are: ${f2(m5.f1)}. Which matters more depends on the cost of each mistake: a spam filter needs high precision (do not hide real mail), a cancer screen needs high recall (do not miss a case).`}</p>
      </>
    ),
    stage: at(1, <ConfMovie start={0.5} />),
    takeaway: 'Precision: trust in a "yes". Recall: share of real yeses caught.',
  },
  {
    title: 'The threshold trades one for the other',
    body: (
      <>
        <p>The forest does not output yes/no; it outputs a score (the share of trees voting "fast"). We choose the cut-off:</p>
        <ul>
          <li>{`Threshold 0.3: recall ${pct(m3.recall)}, precision ${pct(m3.precision)}: we catch more, with more false alarms.`}</li>
          <li>{`Threshold 0.5: recall ${pct(m5.recall)}, precision ${pct(m5.precision)}.`}</li>
          <li>{`Threshold 0.7: recall ${pct(m7.recall)}, precision ${pct(m7.precision)}: fewer alarms, more misses.`}</li>
        </ul>
        <p>Choose the threshold on validation data, from the real costs of a false alarm and a miss, not by default at 0.5.</p>
      </>
    ),
    stage: at(2, <ScoreMovie start={0.5} />),
    takeaway: 'Lower threshold: more recall, less precision; tune it to the costs.',
  },
  {
    title: 'ROC curve and AUC: all thresholds at once',
    body: (
      <>
        <p>Slide the threshold from 1 down to 0 and plot, at every step, recall against the false alarm rate (FP ÷ all slow listings). That is the <b>ROC curve</b>. Each threshold on the stage is one point on it.</p>
        <p>{`The `}<b>area under the curve (AUC)</b>{` summarises the whole curve in one number: here ${AUC.toFixed(3)}. It is the chance that a randomly chosen fast listing gets a higher score than a randomly chosen slow one. 1.0 is a perfect ranking; 0.5 is a coin flip (the dashed diagonal).`}</p>
        <p>With very rare positives, the precision–recall curve (and its average precision) is more informative than ROC, because the huge number of easy negatives makes the false alarm rate look small.</p>
      </>
    ),
    stage: at(3, <RocMovie start={0.5} />),
    takeaway: 'AUC = how well the scores rank positives above negatives.',
  },
  {
    title: 'Regression metrics',
    body: (
      <>
        <p>For numbers instead of classes, metrics summarise the errors (real − predicted). On the house prices from linear regression:</p>
        <ul>
          <li>{`RMSE (root mean squared error): ₹${f2(ERR.test)} L on the test houses. Same units as the price; big misses count extra.`}</li>
          <li><b>MAE</b> (mean absolute error): the average size of a miss; less sensitive to a few large errors.</li>
          <li><b>R²</b>: the share of the price variation the model explains; 1 is perfect, 0 is no better than predicting the average.</li>
          <li><b>MAPE</b>: average error as a percentage; easy to explain, but breaks when true values are near zero.</li>
        </ul>
        <dl className="lsn-qa"><dt>Why not just accuracy?</dt><dd>It hides which mistakes are made and is misleading when one class is rare.</dd></dl>
        <dl className="lsn-qa"><dt>Precision or recall?</dt><dd>Precision when false alarms are costly, recall when misses are costly; F1 when both matter.</dd></dl>
        <dl className="lsn-qa"><dt>What does AUC 0.9 mean?</dt><dd>A random positive outscores a random negative 90% of the time.</dd></dl>
      </>
    ),
    stage: at(4, <RocMovie start={0.3} />),
    takeaway: 'RMSE/MAE in the label\'s units, R² as explained share.',
  },
];

export default function LcModelEvaluationMetrics({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
