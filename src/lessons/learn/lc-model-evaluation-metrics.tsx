import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  MetricsCalibMovie, MetricsCostMovie, MetricsCvMovie, MetricsMultiMovie, MetricsPrMovie, MetricsRegMovie, MetricsRocMovie, MetricsStoryMovie, MetricsThresholdMovie,
} from '../three/learn/MetricsStory';
import {
  AP, AP_SCALED, ALWAYS_NEG, AT_R, AUC, BEST_F1, BINS, BRIER, BRIER_BASE, C0, CONFS, CV_F1, CV_HOUSE, CV_HOUSE_4, ECE, HELD, LOGLOSS, LOGLOSS_BASE, M3, MISS_COSTS, N, NEG_SCALE,
  N_NEG, N_POS, OUTLIER_SHIFT, PAIRS, PREV, PREV_SCALED, REG_CLEAN, REG_OUT, REG_RATIO, WORST_LL,
} from '../three/learn/metricsStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3), pc = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['Definition', 'Score strip', 'Confusion matrix', 'Accuracy', 'Precision, recall, F1', 'Threshold', 'ROC & AUC', 'Precision–recall', 'Calibration', 'Many classes', 'Regression', 'Cross-validation', 'Choosing'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Evaluation metrics flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [c20, c35, c50, c70] = CONFS;
const cheap = MISS_COSTS.cheapMiss, dear = MISS_COSTS.dearMiss;
const bin2 = BINS[2];

const STEPS: LessonStep[] = [
  {
    title: 'What a metric is',
    body: (
      <>
        <p className="lsn-definition"><b>An evaluation metric</b> turns a model's predictions and the true answers into one number you can compare. There is no single best metric: the right one depends on what each kind of mistake costs.</p>
        <p><b>In plain words:</b> a score is only useful if it measures the thing you actually care about. A smoke alarm that never rings is "right" almost all day, and still useless.</p>
        <p>{`Our running example: a model that gives each flat a chance of selling within 30 days. We test it on ${N} listings it never trained on. Only ${N_POS} of them sold fast (${pc(PREV)}), the other ${N_NEG} did not. Each card shows the model's score; the edge colour shows what really happened. Every number in this lesson is computed from these ${N} cards.`}</p>
      </>
    ),
    stage: at(0, <MetricsStoryMovie phase={0} />),
    takeaway: 'A metric compares predictions with truth; pick it by the cost of each mistake.',
  },
  {
    title: 'Sorting the scores',
    body: (
      <>
        <p>Drop every card onto one strip, placed by its score. A good model puts the orange (sold) dots on the right and the blue (not sold) dots on the left.</p>
        <p>{`Here it mostly does, but the two groups overlap in the middle: some sold flats got low scores and a few unsold ones got high scores. Any rule of the form "say yes when the score is at least t" cuts this strip in two. Every metric in the next steps is a way of judging where that cut falls and how well the strip is ordered.`}</p>
      </>
    ),
    stage: at(1, <MetricsStoryMovie phase={1} />),
    takeaway: 'A classifier outputs a score; a threshold turns it into yes or no.',
  },
  {
    title: 'The confusion matrix',
    body: (
      <>
        <p>{`Cut the strip at 0.5. Each listing now has a prediction and a truth, so it falls into one of four cells:`}</p>
        <ul>
          <li><b>True positive (TP)</b>: we said "will sell", and it did.</li>
          <li><b>False positive (FP)</b>: we said "will sell", and it did not. A false alarm.</li>
          <li><b>False negative (FN)</b>: we said "will not", and it sold. A miss.</li>
          <li><b>True negative (TN)</b>: we said "will not", and it did not.</li>
        </ul>
        <p>{`Counts: ${C0.tp} TP, ${C0.fp} FP, ${C0.fn} FN, ${C0.tn} TN, which add up to ${N}. Almost every metric for a yes/no model is built from these four numbers.`}</p>
      </>
    ),
    stage: at(2, <MetricsStoryMovie phase={2} />),
    takeaway: 'TP, FP, FN, TN: four counts that every other metric reuses.',
  },
  {
    title: 'Accuracy and why it misleads',
    body: (
      <>
        <Tex block>{String.raw`\text{accuracy} = \frac{TP + TN}{TP + TN + FP + FN}`}</Tex>
        <p>{`Our model: (${C0.tp} + ${C0.tn}) / ${N} = ${pc(C0.acc)}. That sounds good, until you test a model that never thinks at all and always answers "will not sell": it gets all ${ALWAYS_NEG.tn} unsold flats right and misses all ${ALWAYS_NEG.fn} sold ones, so ${ALWAYS_NEG.tn} / ${N} = ${pc(ALWAYS_NEG.acc)}.`}</p>
        <p>{`Our real model beats that baseline by only ${Math.round((C0.acc - ALWAYS_NEG.acc) * 100)} points, and it finds just ${C0.tp} of the ${N_POS} sales. With rarer positives (fraud, disease) the lazy baseline reaches 99% and accuracy tells you nothing. Always compare against the "always predict the majority" baseline.`}</p>
      </>
    ),
    stage: at(3, <MetricsStoryMovie phase={3} />),
    takeaway: 'Under imbalance, accuracy rewards ignoring the rare class.',
  },
  {
    title: 'Precision, recall and F1',
    body: (
      <>
        <Tex block>{String.raw`\text{precision} = \frac{TP}{TP + FP}\qquad \text{recall} = \frac{TP}{TP + FN}\qquad F_1 = \frac{2PR}{P + R}`}</Tex>
        <ul>
          <li>{`Precision: when we say "will sell", how often are we right? ${C0.tp} / ${C0.tp + C0.fp} = ${pc(C0.precision)}.`}</li>
          <li>{`Recall (also called sensitivity or true positive rate): of the flats that really sold, how many did we find? ${C0.tp} / ${C0.tp + C0.fn} = ${pc(C0.recall)}.`}</li>
          <li>{`F1 is the harmonic mean of the two, ${f2(C0.f1)}. It is only high when both are high; the harmonic mean punishes a big gap far more than an ordinary average would (${pc((C0.precision + C0.recall) / 2)}).`}</li>
        </ul>
        <p>Precision looks down the "says yes" column; recall looks along the "really yes" row. Neither uses the true negatives, which is exactly why they ignore the easy, plentiful class.</p>
      </>
    ),
    stage: at(4, <MetricsStoryMovie phase={4} />),
    takeaway: 'Precision: trust in a yes. Recall: share of real yeses found. F1 balances them.',
  },
  {
    title: 'The threshold knob',
    body: (
      <>
        <p>The model outputs a score, and we chose 0.5 only by habit. Moving the cut redraws the whole matrix:</p>
        <ul>
          <li>{`Cut 0.2: ${c20.tp} TP, ${c20.fp} FP. Recall ${pc(c20.recall)}, precision ${pc(c20.precision)}. Catch nearly everything, with many false alarms.`}</li>
          <li>{`Cut 0.35: recall ${pc(c35.recall)}, precision ${pc(c35.precision)}, F1 ${f2(c35.f1)}.`}</li>
          <li>{`Cut 0.5: recall ${pc(c50.recall)}, precision ${pc(c50.precision)}, F1 ${f2(c50.f1)}.`}</li>
          <li>{`Cut 0.7: recall ${pc(c70.recall)}, precision ${pc(c70.precision)}. Few alarms, but ${c70.fn} sales missed.`}</li>
        </ul>
        <p>{`Scanning every possible cut, the best F1 is ${f2(BEST_F1.f1)} at a cut near ${f2(BEST_F1.t)}, not 0.5. Choose the threshold on validation data, never on the test set you report.`}</p>
      </>
    ),
    stage: at(5, <MetricsThresholdMovie />),
    takeaway: 'Lower cut: more recall, less precision. Tune it; do not default to 0.5.',
  },
  {
    title: 'ROC curve and AUC',
    body: (
      <>
        <p>{`To judge the ranking itself, independent of any one cut, sweep the threshold from above the top score down to below the lowest. At every step record the recall and the false alarm rate (FPR = FP / (FP + TN)) and plot the pair. That is the `}<b>ROC curve</b>{`.`}</p>
        <p>{`The area under it is the `}<b>AUC</b>{`: ${f3(AUC)} here. 1.0 is a perfect ranking and 0.5 (the dashed diagonal) is a coin flip.`}</p>
        <p>{`The meaning, which you can verify by counting: pick one positive and one negative at random; AUC is the chance the positive gets the higher score. We have ${N_POS} × ${N_NEG} = ${PAIRS.total} such pairs. The positive wins ${PAIRS.wins}, loses ${PAIRS.losses}: ${PAIRS.wins} / ${PAIRS.total} = ${f3(PAIRS.frac)}, exactly the area. Switch the view to see the pairs counted.`}</p>
      </>
    ),
    stage: at(6, <MetricsRocMovie />),
    takeaway: 'AUC = the chance a random positive outranks a random negative.',
  },
  {
    title: 'Precision–recall and average precision',
    body: (
      <>
        <p>{`The precision–recall (PR) curve uses the same sweep but plots precision against recall. Its summary is the `}<b>average precision (AP)</b>{`, the precision at each newly found positive, averaged: ${f3(AP)}. A model with no skill scores the base rate, ${f2(PREV)}, not 0.5.`}</p>
        <p>{`Why PR beats ROC when positives are rare: keep the same scores but make the negatives ${NEG_SCALE} times more plentiful (the positive rate falls to ${pc(PREV_SCALED)}). The ROC curve and AUC (${f3(AUC)}) do not change at all, because the false alarm rate is a share of the negatives. But at ${pc(AT_R.recall)} recall, precision drops from ${pc(AT_R.prec)} to ${pc(AT_R.precScaled)}, and AP from ${f3(AP)} to ${f3(AP_SCALED)}. Precision pays directly for every extra false alarm; ROC hides it.`}</p>
      </>
    ),
    stage: at(7, <MetricsPrMovie />),
    takeaway: 'With rare positives, watch precision–recall: ROC hides the flood of false alarms.',
  },
  {
    title: 'Calibration, Brier score and log loss',
    body: (
      <>
        <p>{`A good ranking is not enough if you act on the probability itself ("70% chance, so quote this price"). A model is `}<b>calibrated</b>{` when the flats it calls "70%" really sell about 70% of the time. A reliability diagram groups the predictions into bins and plots the average prediction against the observed share.`}</p>
        <ul>
          <li>{`Bin 0.4 to 0.6: ${bin2.n} flats, average prediction ${pc(bin2.meanP)}, but ${bin2.pos} of ${bin2.n} (${pc(bin2.frac)}) sold. The model under-states the middle.`}</li>
          <li>{`Expected calibration error (bin gaps weighted by bin size): ${f3(ECE)}.`}</li>
          <li><b>Brier score</b>{` = mean of (p − y)²: ${f3(BRIER)}. Always answering ${pc(PREV)} would give ${f3(BRIER_BASE)}, so lower is better.`}</li>
          <li><b>Log loss</b>{` = mean of −log(probability given to the truth): ${f3(LOGLOSS)} (the ${pc(PREV)} guess gives ${f3(LOGLOSS_BASE)}). It punishes confident mistakes hard: the worst call here said ${f2(WORST_LL.p)} for a flat that sold and cost ${f2(WORST_LL.ll)} alone.`}</li>
        </ul>
      </>
    ),
    stage: at(8, <MetricsCalibMovie />),
    takeaway: 'Calibration asks whether "70%" means 70%; Brier and log loss score the probabilities.',
  },
  {
    title: 'More than two classes',
    body: (
      <>
        <p>{`Now classify ${M3.n} support tickets as billing, bug or feature request. The confusion matrix becomes 3 × 3: the diagonal is correct, everything else is a specific confusion. Precision and recall are computed per class (that class against the rest), then averaged. The way you average matters:`}</p>
        <ul>
          <li><b>Macro</b>{`: the plain mean of the per-class scores, so each class counts equally. F1 = ${f3(M3.macro.f1)}. The small "feature" class (F1 ${f2(M3.per[2].f1)}) pulls it down.`}</li>
          <li><b>Micro</b>{`: pool all TP, FP, FN first, then compute once. For single-label problems this equals accuracy, ${f3(M3.micro.f1)}. Big classes dominate.`}</li>
          <li><b>Weighted</b>{`: per-class scores weighted by class size. F1 = ${f3(M3.weighted.f1)}, close to micro.`}</li>
        </ul>
        <p>{`Same model, three honest numbers (${f2(M3.macro.f1)}, ${f2(M3.micro.f1)}, ${f2(M3.weighted.f1)}). Use macro when rare classes matter as much as common ones; always report the per-class table too.`}</p>
      </>
    ),
    stage: at(9, <MetricsMultiMovie />),
    takeaway: 'Macro treats classes equally; micro and weighted follow class size.',
  },
  {
    title: 'Regression metrics',
    body: (
      <>
        <p>{`For numbers, metrics summarise the errors (true − predicted). On the house prices, using the fitted line from linear regression on ${HELD.length} held-out houses:`}</p>
        <Tex block>{String.raw`\text{MAE}=\tfrac1n\sum|e_i|,\quad \text{MSE}=\tfrac1n\sum e_i^2,\quad \text{RMSE}=\sqrt{\text{MSE}},\quad R^2=1-\tfrac{\sum e_i^2}{\sum (y_i-\bar y)^2},\quad \text{MAPE}=\tfrac1n\sum\left|\tfrac{e_i}{y_i}\right|`}</Tex>
        <p>{`Clean data: MAE ${f2(REG_CLEAN.mae)} lakh, RMSE ${f2(REG_CLEAN.rmse)} lakh, R² ${f3(REG_CLEAN.r2)}, MAPE ${pc(REG_CLEAN.mape)}. Now one price is mistyped ${OUTLIER_SHIFT} lakh too high:`}</p>
        <ul>
          <li>{`MAE rises ×${f1(REG_RATIO.mae)} to ${f2(REG_OUT.mae)}. Each miss counts in proportion to its size.`}</li>
          <li>{`MSE rises ×${f1(REG_RATIO.mse)}, RMSE ×${f1(REG_RATIO.rmse)} to ${f2(REG_OUT.rmse)}. Squaring lets one big error dominate.`}</li>
          <li>{`R² collapses from ${f3(REG_CLEAN.r2)} to ${f3(REG_OUT.r2)}, MAPE goes from ${pc(REG_CLEAN.mape)} to ${pc(REG_OUT.mape)}.`}</li>
        </ul>
        <p>Use RMSE when big misses are disproportionately bad, MAE when a robust "typical miss" is better, MAPE only when the true values are never near zero.</p>
      </>
    ),
    stage: at(10, <MetricsRegMovie />),
    takeaway: 'Squared metrics (MSE, RMSE) react most to one outlier; MAE is steadier.',
  },
  {
    title: 'Cross-validation: a score and its spread',
    body: (
      <>
        <p>{`One train/test split gives one number, and it depends on which rows landed where. In k-fold cross-validation every row is held out exactly once: split into k folds, train on k − 1, score the held-out one, repeat, and report the mean and the spread.`}</p>
        <ul>
          <li>{`Houses, 6 folds: the held-out RMSE ranges from ${f2(CV_HOUSE.min)} to ${f2(CV_HOUSE.max)} lakh. Mean ${f2(CV_HOUSE.mean)} ± ${f2(CV_HOUSE.sd)}. With 4 folds the mean is ${f2(CV_HOUSE_4.mean)} ± ${f2(CV_HOUSE_4.sd)}: similar average, same large spread.`}</li>
          <li>{`Classifier F1 over 5 stratified folds (each has 2 to 3 positives): ${CV_F1.scores.map(f2).join(', ')}. Mean ${f2(CV_F1.mean)} ± ${f2(CV_F1.sd)}, from ${f2(CV_F1.min)} to ${f2(CV_F1.max)}.`}</li>
        </ul>
        <p>The honest statement is "about this, give or take that". If two models differ by less than the spread, you cannot call one better. Stratify folds for imbalanced classes so every fold has some positives, and keep any preprocessing inside the training part of each fold.</p>
      </>
    ),
    stage: at(11, <MetricsCvMovie />),
    takeaway: 'Report mean ± spread across folds; a single split hides the noise.',
  },
  {
    title: 'Choosing the metric',
    body: (
      <>
        <p>{`Start from the cost of each mistake. If a miss costs the same as a false alarm, the best cut here lands at ${f2(cheap.t)} (${cheap.fp} false alarms, ${cheap.fn} misses). If a miss costs 10 times a false alarm, the best cut falls to ${f2(dear.t)}: ${dear.fp} false alarms, ${dear.fn} misses. Same model, different decision.`}</p>
        <table>
          <thead><tr><th>Situation</th><th>Lean on</th><th>Why</th></tr></thead>
          <tbody>
            <tr><td>Balanced classes, equal costs</td><td>accuracy, F1</td><td>Nothing is hidden</td></tr>
            <tr><td>Rare positives, a miss is costly (screening)</td><td>recall, PR curve</td><td>Find the few cases that matter</td></tr>
            <tr><td>False alarms are costly (spam folder, fraud blocks)</td><td>precision</td><td>Do not punish good users</td></tr>
            <tr><td>Ranking or prioritising a queue</td><td>AUC, average precision</td><td>Only the order matters</td></tr>
            <tr><td>You act on the probability (pricing, risk)</td><td>log loss, Brier, calibration</td><td>The number itself must be right</td></tr>
            <tr><td>Many classes, rare ones matter</td><td>macro F1 plus per-class table</td><td>Every class counts equally</td></tr>
            <tr><td>Prices, demand, durations</td><td>RMSE or MAE (MAPE if scale-free)</td><td>Units people understand</td></tr>
          </tbody>
        </table>
        <dl className="lsn-qa"><dt>Why is accuracy a poor metric on imbalanced data?</dt><dd>{`A model that always predicts the majority class scores ${pc(ALWAYS_NEG.acc)} here with zero recall; accuracy hides which mistakes are made.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does an AUC of {f2(AUC)} mean?</dt><dd>A randomly chosen positive gets a higher score than a randomly chosen negative {pc(AUC)} of the time; it is independent of any threshold.</dd></dl>
        <dl className="lsn-qa"><dt>When prefer PR over ROC?</dt><dd>When positives are rare: ROC divides false alarms by the huge negative count and looks good, while precision shows the real cost.</dd></dl>
        <dl className="lsn-qa"><dt>Precision or recall?</dt><dd>Precision when false alarms are expensive, recall when misses are, F1 or a cost-based threshold when both matter.</dd></dl>
        <dl className="lsn-qa"><dt>Macro vs micro averaging?</dt><dd>Macro averages per-class scores equally and exposes weak rare classes; micro pools counts, equals accuracy for single-label tasks and follows the big classes.</dd></dl>
        <dl className="lsn-qa"><dt>RMSE vs MAE?</dt><dd>RMSE squares errors so large misses dominate; MAE is more robust to outliers. Pick by how costly big misses are.</dd></dl>
        <dl className="lsn-qa"><dt>How reliable is one test score?</dt><dd>Not very: cross-validation shows the spread across splits; report mean ± sd and do not read differences smaller than that.</dd></dl>
      </>
    ),
    stage: at(12, <MetricsCostMovie />),
    takeaway: 'Decide the cost of each mistake first; the metric and the threshold follow.',
  },
];

export default function LcModelEvaluationMetrics({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
