import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import {
  WfCvMovie, WfEdaMovie, WfErrMovie, WfFrameMovie, WfLeakMovie, WfLoopMovie, WfModelsMovie, WfMonitorMovie, WfPathMovie, WfPrepMovie, WfSplitMovie, WfTableMovie, WfThrMovie,
} from '../three/learn/WorkflowStory';
import {
  CHOSEN, COST_FN, COST_FP, CV, EDA, ERR, FRAME, LEAK, MODEL_NAME, MODELS, MONITOR, N, PREP, PSI_ALERT, SPLIT, TEST, THR, TRAIN, VAL, f2, pct,
} from '../three/learn/workflowStoryData';

const FLOW = ['The path', 'The data', 'Frame it', 'Leakage trap', 'First look', 'Split', 'Preprocess', 'Models', 'Cross-validate', 'Error analysis', 'Threshold + test', 'Deploy + monitor', 'The loop'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="ML workflow flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const winner = MODELS[CHOSEN], other = MODELS[CHOSEN === 'boosted' ? 'logistic' : 'boosted'], otherName = MODEL_NAME[CHOSEN === 'boosted' ? 'logistic' : 'boosted'];
const m12 = MONITOR.months[0], last = MONITOR.months[MONITOR.months.length - 1], trig = MONITOR.trigger;
const rt = MONITOR.retrained;

const STEPS: LessonStep[] = [
  {
    title: 'What the ML workflow is',
    body: (
      <>
        <p className="lsn-definition">The <b>ML workflow</b> is the whole path from a question to a model that is in use: frame the problem, collect and inspect data, split it, prepare it, train and compare models, evaluate honestly, deploy, then watch the model and go around again when the world changes.</p>
        <p><b>In plain words:</b> a model is never "done". Training is a small part of the work. Most real failures come from the steps around it: a wrong question, a leaked column, a flattering split, a world that moved after launch.</p>
        <p>{`To see every step in one place we follow a single project from start to finish: a flat-listing site wants to predict whether a flat will sell within 30 days of being listed. We have ${N} listings over 12 months. Every number in this lesson is computed on that one dataset, so each step picks up exactly where the last one stopped.`}</p>
      </>
    ),
    stage: at(0, <WfPathMovie />),
    takeaway: 'Eight stages, one loop: question, data, split, prepare, model, evaluate, deploy, monitor.',
  },
  {
    title: 'The running project: one table of flats',
    body: (
      <>
        <p>{`Each row is one listing: the month it went up, size, age, distance to the metro, the asking price relative to a fair price (the asking ratio), the number of photos, and what happened: sold within 30 days or not. ${N - EDA.twins} are distinct flats and ${EDA.twins} appear twice because two agents listed the same flat. ${pct(FRAME.rate)} of listings sold within 30 days.`}</p>
        <p>{`The table is messy in the way real tables are. Metro distance is missing in ${EDA.missing.metro} listings. Photo counts have a long tail. And one column, the closing discount, looks like a helpful feature but deserves a hard look before we trust it. We will meet it again in a few steps.`}</p>
      </>
    ),
    stage: at(1, <WfTableMovie />),
    takeaway: 'Start by reading the rows: what each column is, what is missing, what could be suspicious.',
  },
  {
    title: 'Frame the problem: target, cost of mistakes, baseline',
    body: (
      <>
        <p>{`Framing comes before any code. The target is "sold within 30 days" (yes or no). The metric must reflect what a mistake costs. If we tell a seller a flat will sell and it does not, the seller wastes a month and we lose trust: say ₹${COST_FP}k. If we say it will not sell and it would have, we push an unnecessary discount: say ₹${COST_FN}k. Right answers cost nothing. So we judge models by the average cost per flat, and use AUC (how well the model ranks fast sellers above slow ones) as a second view.`}</p>
        <p>{`Then a baseline, the number to beat. On the ${VAL.length} validation flats, always saying "will not sell" costs ₹${f2(FRAME.neverCost)}k per flat and always saying "will sell" costs ₹${f2(FRAME.alwaysCost)}k. A model is only useful if it beats the cheaper of these. Accuracy alone would mislead: always answering "yes" is already right ${pct(FRAME.valRate)} of the time here.`}</p>
      </>
    ),
    stage: at(2, <WfFrameMovie />),
    takeaway: 'Pick the target, tie the metric to the cost of each kind of mistake, and set a dumb baseline first.',
  },
  {
    title: 'Collect the data, and catch the leak',
    body: (
      <>
        <p>{`Leakage means the model sees information that will not exist at prediction time. The closing discount is only recorded when a flat sells: ${LEAK.soldWithDiscount} sold listings have a value and ${LEAK.unsoldWithDiscount} unsold ones do. Put it in as a feature and the model simply learns "has a discount, so sold".`}</p>
        <p>{`The validation score proves the point. With the column: AUC ${f2(LEAK.withAuc)} and ${pct(LEAK.withAcc)} accuracy, perfect. Without it: AUC ${f2(LEAK.withoutAuc)} and ${pct(LEAK.withoutAcc)} accuracy. The honest number is the lower one. A good test for any column is to ask "at the moment I make the prediction, would I already know this?" If not, remove it.`}</p>
        <p>A score that looks too good to be true is a reason to investigate, not to celebrate.</p>
      </>
    ),
    stage: at(3, <WfLeakMovie />),
    takeaway: 'If a feature is only known after the outcome, it is not a feature. Perfect scores are a warning.',
  },
  {
    title: 'A first look: distributions and gaps',
    body: (
      <>
        <p>{`Before modelling we look at each column. The asking ratio is roughly bell-shaped around 1. Photos are not: the median listing has ${EDA.photoMedian} photos but one has ${EDA.photoMax}, so a log transform will stop the extreme listing from dominating. Metro distance is missing in ${EDA.missing.metro} of ${N} listings (${pct(EDA.missing.metro / N)}).`}</p>
        <p>{`Sold rates by locality tier differ: ${EDA.tierRate.map((v, i) => `tier ${i + 1} ${pct(v)}`).join(', ')}. That is a hint that the model may behave differently by tier, which we check again in error analysis. None of this needs a fancy tool: a few histograms and counts tell you what the preprocessing step has to handle.`}</p>
      </>
    ),
    stage: at(4, <WfEdaMovie />),
    takeaway: 'Plot distributions and count missing values: they decide what preprocessing you need.',
  },
  {
    title: 'Split the data the way the model will be used',
    body: (
      <>
        <p>{`A split must copy how the model meets data in real life. We compare three ways, each giving the same model about ${TRAIN.length} flats to learn from and ${VAL.length} to be scored on. The "next month" bar is what the model really scored on month 12, which none of the splits saw.`}</p>
        <ul>
          <li><b>Random split.</b> {`Estimate ${f2(SPLIT.random.val)}, next month ${f2(SPLIT.random.future)}. It is optimistic: ${SPLIT.random.twinsAcross} validation flats have their twin listing in the training set, so the model partly remembers the answer.`}</li>
          <li><b>Grouped split</b> (a flat and its twin always stay together). {`Estimate ${f2(SPLIT.grouped.val)}, next month ${f2(SPLIT.grouped.future)}, with ${SPLIT.grouped.twinsAcross} shared flats. The twin leakage is gone.`}</li>
          <li><b>Time-based split</b> (train on earlier months, validate on later ones). {`Estimate ${f2(SPLIT.time.val)}, next month ${f2(SPLIT.time.future)}. It matches the real situation, since the model will predict the future from the past.`}</li>
        </ul>
        <p>{`We use the time-based split: months 0-6 train (${TRAIN.length} flats), 7-9 validation (${VAL.length}), 10-11 test (${TEST.length}). With a small dataset these estimates are noisy, so the gaps are a direction, not an exact size.`}</p>
      </>
    ),
    stage: at(5, <WfSplitMovie />),
    takeaway: 'Random can be optimistic, grouped removes repeated entities, time-based copies deployment.',
  },
  {
    title: 'A preprocessing pipeline, fitted on train only',
    body: (
      <>
        <p>{`The pipeline fills missing metro distance, adds a "was missing" flag, takes the log of photos and scales every column. Each step learns numbers from data (a median, a mean, a spread). Those numbers must come from the training flats only and be reused unchanged on validation, test and live data. For instance the training median metro distance is ${PREP.medianTrain} km; using all months would give ${PREP.medianAll} km.`}</p>
        <p>{`What goes wrong when you break the rule? Scaling on all data changed validation AUC from ${f2(PREP.right)} to ${f2(PREP.wrong)}: almost nothing here, because mean and spread are gentle summaries. The habit still matters, since it is free to do right. The damage is bigger when a step uses the labels. Encoding each seller by the share of their flats that sold, computed on all rows, raised validation AUC from ${f2(PREP.encRight)} to ${f2(PREP.encWrong)}: the validation answers had leaked into the feature. Wrap the steps and the model in one pipeline object so this cannot happen by accident.`}</p>
      </>
    ),
    stage: at(6, <WfPrepMovie />),
    takeaway: 'Anything that learns from data, especially from labels, is fitted on the training rows only.',
  },
  {
    title: 'Baseline model, then a stronger one',
    body: (
      <>
        <p>{`Start simple. The majority rule has AUC 0.50 by definition. Logistic regression, a weighted sum of the features squeezed into a probability, scores ${f2(MODELS.logistic.val)} on validation. Boosted trees, a much more flexible model, score ${f2(MODELS.boosted.val)} on validation but ${f2(MODELS.boosted.train)} on the training months: it has memorised them.`}</p>
        <p>{`The rule is simple: choose on validation, never on training. Here ${MODEL_NAME[CHOSEN]} wins (${f2(winner.val)} against ${f2(other.val)} for ${otherName}). A more powerful model is not automatically a better one, especially with ${TRAIN.length} training flats. The simple model also gives us a baseline to explain and to compare against later.`}</p>
      </>
    ),
    stage: at(7, <WfModelsMovie />),
    takeaway: 'Compare against a simple baseline; pick by validation score, not training score.',
  },
  {
    title: 'Cross-validation: how much to trust a score',
    body: (
      <>
        <p>{`One validation score is one draw. Cross-validation repeats the experiment: split the training flats into ${CV.k} groups (keeping a flat and its twin together), train on four, score on the fifth, and rotate. The preprocessing is refitted inside every fold.`}</p>
        <p>{`The result is a spread. Logistic regression: ${f2(CV.lgMean)} ± ${f2(CV.lgSd)}. Boosted trees: ${f2(CV.boMean)} ± ${f2(CV.boSd)}. For ${MODEL_NAME[CHOSEN]} the folds range from ${f2(Math.min(...CV.chosen))} to ${f2(Math.max(...CV.chosen))}. When the gap between two models is smaller than that spread, the data cannot tell them apart, and the simpler, cheaper, easier-to-explain one should win.`}</p>
      </>
    ),
    stage: at(8, <WfCvMovie />),
    takeaway: 'Report a mean and a spread; differences inside the spread are noise.',
  },
  {
    title: 'Error analysis: where does it fail?',
    body: (
      <>
        <p>{`An average hides the places a model is weak. We split the validation predictions into segments and print the confusion counts for each (using a plain 0.5 cut-off for now). Overall the cost is ₹${f2(ERR.all.cost)}k per flat. By tier: ${ERR.tiers.map((s) => `${s.name} ₹${f2(s.cost)}k (n = ${s.n})`).join(', ')}.`}</p>
        <p>{`The weakest tier is ${ERR.worst.name}. Listings with no metro distance are worse still: ₹${f2(ERR.slices[4].cost)}k per flat and only ${pct(ERR.slices[4].acc)} accuracy over ${ERR.slices[4].n} flats, which makes sense since for them the model is working from a filled-in guess. Each segment has few flats, so treat this as a list of leads to follow, such as collecting the missing distance, not as a verdict. The fix may be data, a feature, or simply a warning in the product.`}</p>
      </>
    ),
    stage: at(9, <WfErrMovie />),
    takeaway: 'Slice the errors by segment; the weak segments tell you what to fix next.',
  },
  {
    title: 'Choose the threshold from costs, then open the test set once',
    body: (
      <>
        <p>{`The model outputs a probability; the product needs a yes or no, so we need a threshold. Where to cut comes from the costs. Saying "will sell" when wrong costs ₹${COST_FP}k and saying "will not" when wrong costs ₹${COST_FN}k, so a well-calibrated model should say "will sell" only above ${COST_FP} / (${COST_FP} + ${COST_FN}) = ${f2(THR.theory)}. We check it on honest probabilities: every one of the ${THR.nDev} development flats is scored by a model that never saw it. The cheapest threshold is ${f2(THR.best.t)}, at ₹${f2(THR.best.cost)}k per flat, against ₹${f2(THR.atHalf.cost)}k at the default 0.5.`}</p>
        <p>{`Only now, with the model, the features and the threshold all fixed, do we score the ${THR.test.n} test flats, once. Test AUC ${f2(THR.test.auc)}. Cost per flat ₹${f2(THR.test.cost)}k at threshold ${f2(THR.best.t)} (never-say-yes ₹${f2(THR.testNever.cost)}k, always-say-yes ₹${f2(THR.testAlways.cost)}k, default 0.5 ₹${f2(THR.testHalf.cost)}k). With only ${THR.test.n} flats, a few flats change that last comparison, which is exactly why this is the number we report as it is and do not tune again. If we adjusted anything after looking, the test set would stop being a test.`}</p>
      </>
    ),
    stage: at(10, <WfThrMovie />),
    takeaway: 'Set the threshold from the cost of each mistake; look at the test set once and report what it says.',
  },
  {
    title: 'Deploy, then watch for drift',
    body: (
      <>
        <p>{`The model goes live. Over the next four months we log the same features, and as soon as flats are 30 days old, their outcomes. Two things are tracked. First, input drift: how far this month's asking ratios sit from the training ones, measured by the <b>Population Stability Index</b> (PSI): compare the share of flats in each of 5 training-based bins, and sum (new share − old share) × ln(new share / old share). Rule of thumb: under 0.10 calm, 0.10-0.25 watch, above 0.25 act. Validation against training gives a calm ${f2(MONITOR.quiet)}. Month ${m12.month} gives ${f2(m12.psiAsk)}; month ${last.month}, ${f2(last.psiAsk)}. By month ${last.month} the mean asking ratio is ${f2(last.askMean)}, so sellers are asking more than a fair price.`}</p>
        <p>{`Second, performance. AUC on test was ${f2(MONITOR.testAuc)}; after launch it reads ${MONITOR.months.map((m) => `${f2(m.auc)} (month ${m.month})`).join(', ')}. The share of flats that sold fell from ${pct(FRAME.rate)} to ${pct(last.soldRate)}, so the model's "will sell" calls were right only ${pct(last.prec)} of the time in month ${last.month}, against ${pct(MONITOR.testPrec)} on test.`}</p>
        {trig && (
          <p>{`Retraining trigger: PSI above ${PSI_ALERT} on a key feature. It fires in month ${trig.month} (PSI ${f2(trig.psiAsk)}). We refit the whole pipeline on all ${MONITOR.trainedOn} labelled flats up to then. Month ${rt[0]?.month}: AUC ${f2(rt[0]?.oldAuc ?? 0)} → ${f2(rt[0]?.auc ?? 0)}, correct "will sell" calls ${pct(rt[0]?.oldPrec ?? 0)} → ${pct(rt[0]?.prec ?? 0)}. Month ${rt[1]?.month}: ${f2(rt[1]?.oldAuc ?? 0)} → ${f2(rt[1]?.auc ?? 0)}.`}</p>
        )}
      </>
    ),
    stage: at(11, <WfMonitorMovie />),
    takeaway: 'Track input drift (PSI) and live performance; retrain when a rule you set in advance fires.',
  },
  {
    title: 'The workflow is a loop',
    body: (
      <>
        <p>{`Put the stages back together and the picture is a loop, with the numbers from our project inside each box: a question about 30-day sales, ${N} listings, a time-based split, a pipeline fitted on training months, ${MODEL_NAME[CHOSEN]} at ${f2(winner.val)} validation AUC, a test AUC of ${f2(THR.test.auc)}, a threshold of ${f2(THR.best.t)} and a drift alarm that sends us back to the start. The red arrow is the one beginners forget.`}</p>
        <dl className="lsn-qa"><dt>Why separate validation and test sets?</dt><dd>{`Choosing among models, features and thresholds on a set biases its score upward. The test set is touched once, after all choices are made, so its number is honest. Here validation AUC was ${f2(winner.val)} and test AUC ${f2(THR.test.auc)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do you spot data leakage?</dt><dd>{`Ask whether each feature exists at prediction time, and treat a suspiciously perfect score as an alarm. The closing discount gave AUC ${f2(LEAK.withAuc)}; without it the honest score was ${f2(LEAK.withoutAuc)}. Also fit every learned step inside the training fold.`}</dd></dl>
        <dl className="lsn-qa"><dt>When is a random split wrong?</dt><dd>{`When rows are not independent (the same flat listed twice) or when the model predicts the future. Random gave ${f2(SPLIT.random.val)} while the real next month scored ${f2(SPLIT.random.future)}; the time-based split promised ${f2(SPLIT.time.val)} and delivered ${f2(SPLIT.time.future)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do you choose the decision threshold?</dt><dd>{`From the cost of each mistake, checked on honest out-of-fold probabilities, not from the habit of 0.5. Here ${f2(THR.theory)} from the costs and ${f2(THR.best.t)} from the data.`}</dd></dl>
        <dl className="lsn-qa"><dt>What do you monitor after deployment, and when do you retrain?</dt><dd>{`Input drift (PSI per feature), prediction distribution and, once labels arrive, the real metric. Decide the retraining rule before launch, for example PSI above ${PSI_ALERT}. Ours fired in month ${trig?.month}.`}</dd></dl>
      </>
    ),
    stage: at(12, <WfLoopMovie />),
    takeaway: 'Question, data, split, prepare, model, evaluate, deploy, monitor, and around again.',
  },
];

export default function LcMlWorkflowFundamentals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
