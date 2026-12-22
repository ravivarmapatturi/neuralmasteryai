import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  SurvCindexMovie, SurvCoxMovie, SurvHazardMovie, SurvKmMovie, SurvLogrankMovie, SurvMlMovie, SurvNaMovie, SurvNaiveMovie, SurvPhMovie, SurvPredMovie, SurvStoryMovie,
} from '../three/learn/SurvStory';
import {
  C_FULL, C_PLAN, COX, COX_PLAN, LOGIN_SD, H_MEAN, KM_A, KM_B, LL_GAP_MEAN, LL_GAP_RANGE, LOGRANK, MED, N, N_CENS, N_CENS_END, N_EVENTS, NA12, NAIVE, PLAN, SCENARIOS, SCHOEN_TREND, STUDY_END, S12, USE, bandAt, survAt,
} from '../three/learn/survStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const FLOW = ['The data', 'Why naive fails', 'Survival & hazard', 'Kaplan-Meier', 'Band & median', 'Log-rank', 'Cumulative hazard', 'Cox model', 'Hazard ratio', 'Checking PH', 'Predict', 'C-index', 'Beyond Cox'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Survival analysis flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [nA, nB] = NAIVE;
const SETTLE = COX.steps.findIndex((q) => Math.abs(q.ll - COX.ll) < 1e-3);
const med = (v: number | null) => (v === null ? 'not reached' : `${f1(v)} months`);
const [scLow, scAvg, scHigh] = SCENARIOS;
const b6 = bandAt(KM_A, 6), b6B = bandAt(KM_B, 6);

const STEPS: LessonStep[] = [
  {
    title: 'What survival analysis is',
    body: (
      <>
        <p className="lsn-definition"><b>Survival analysis</b> models the <b>time until an event</b> happens (a subscriber cancels, a machine breaks, a patient relapses) when some subjects have <b>not had the event yet</b> by the time we stop watching. Those subjects are <b>censored</b>: we know the event takes longer than what we saw, but not how much longer. Survival methods use that partial information instead of throwing it away.</p>
        <p><b>In plain words:</b> some people are still subscribed when the study ends. Their bar is not finished, and a method that forgets that gives wrong answers.</p>
        <p>{`Our data: ${N} subscribers, followed for at most ${STUDY_END} months, on plan A or plan B, with a count of weekly logins. ${N_EVENTS} cancelled (×). ${N_CENS} are censored (○): ${N_CENS_END} were still subscribed when the study ended at month ${STUDY_END}, and the other ${N_CENS - N_CENS_END} moved away or were lost from view earlier. Every number in this lesson is computed from these ${N} bars.`}</p>
      </>
    ),
    stage: at(0, <SurvStoryMovie />),
    takeaway: 'Survival data = a time per subject, plus a flag: did the event happen, or was the subject censored?',
  },
  {
    title: 'Why the obvious averages are wrong',
    body: (
      <>
        <p>The tempting shortcuts both fail. <b>Treat censored rows as if they cancelled</b> at their last-seen time: someone still happily subscribed at month 24 is recorded as leaving at month 24, and everyone who moved away looks like they quit. <b>Drop censored rows</b>: then only people who cancelled remain, and the long survivors, the ones most likely to be censored, vanish from the sample.</p>
        <p>{`Plan A, average months kept within ${STUDY_END}: the real value is ${f1(nA.truth)}. Counting censored rows as cancellations gives ${f1(nA.allAsEvents)}; dropping the ${nA.nDropped} censored subscribers gives ${f1(nA.dropCensored)}. Plan B: real ${f1(nB.truth)}, censored-as-events ${f1(nB.allAsEvents)}, dropped (${nB.nDropped} of ${nB.n} gone) ${f1(nB.dropCensored)}. Both shortcuts land too low, and the plan with more censoring is hurt more. The Kaplan-Meier area, using every row correctly, gives ${f1(nA.km)} and ${f1(nB.km)}.`}</p>
        <p>The truth is known here only because the data is simulated: we kept each subscriber's hidden full time to compare against.</p>
      </>
    ),
    stage: at(1, <SurvNaiveMovie />),
    takeaway: 'Dropping censored rows or calling them events biases times downward; censoring needs its own method.',
  },
  {
    title: 'Survival function and hazard',
    body: (
      <>
        <Tex block>{String.raw`S(t) = P(T > t), \qquad h(t) = \lim_{\Delta \to 0} \frac{P(t \le T < t+\Delta \mid T \ge t)}{\Delta}, \qquad S(t) = e^{-\int_0^t h(u)\,du}`}</Tex>
        <p>The <b>survival function</b> S(t) is the chance a subscriber is still subscribed after t months. It starts at 1 and only falls. The <b>hazard</b> h(t) is the churn rate at time t among those still subscribed: events per subscriber-month at risk. A high hazard makes S(t) fall steeply, and S(t) is the exponential of minus the accumulated hazard.</p>
        <p>{`Counted in 4-month blocks, plan A churns at about ${f3(H_MEAN.A)} per month over the whole study and plan B at ${f3(H_MEAN.B)}. A hazard is not a probability: it is a rate, so it can exceed 1 when the time unit is large.`}</p>
      </>
    ),
    stage: at(2, <SurvHazardMovie />),
    takeaway: 'S(t): share still surviving at t. h(t): event rate among those still at risk.',
  },
  {
    title: 'Kaplan-Meier, one churn at a time',
    body: (
      <>
        <p>Estimate S(t) without assuming any shape. Sort the cancellation times. At each one, count the subscribers still at risk (n, everyone not yet cancelled or censored) and the cancellations (d), then multiply the running survival by the fraction who got through:</p>
        <Tex block>{String.raw`\hat S(t) = \prod_{t_i \le t} \Big(1 - \frac{d_i}{n_i}\Big)`}</Tex>
        <p>{`Plan A starts with ${KM_A[0].n} at risk. Its first churn is at month ${f1(KM_A[0].t)}: S = 1 × (1 − ${KM_A[0].d}/${KM_A[0].n}) = ${f3(KM_A[0].S)}. Each later row shrinks n (cancellations and censored subscribers leave it), so one cancellation counts for more as the group thins. After ${KM_A.length} churn times plan A is at S = ${f3(KM_A[KM_A.length - 1].S)}; plan B (use the toggle) ends at ${f3(KM_B[KM_B.length - 1].S)} after only ${KM_B.length}. The curve is a staircase: flat between events, a step down at each one.`}</p>
      </>
    ),
    stage: at(3, <SurvKmMovie phase={0} />),
    takeaway: 'KM: S ← S × (1 − d/n) at every churn time, with n counting only those still at risk.',
  },
  {
    title: 'Censor marks, the median, and a confidence band',
    body: (
      <>
        <p>A censored subscriber causes no step. Their mark (+) sits on the curve at the time we lost sight of them, and from then on they are simply missing from n. The curve is still honest about them: they counted as survivors for as long as we watched.</p>
        <p>{`The median survival is where the curve first reaches 0.5: ${med(MED.A)} for plan A, ${med(MED.B)} for plan B. At month 12, plan A has S = ${f2(S12.A)} and plan B ${f2(S12.B)}.`}</p>
        <p>{`How sure are we? Greenwood's formula adds up d / (n (n − d)) over the churn times so far, takes the square root, and multiplies by S to get the standard error. At month 6, plan A is ${f2(survAt(KM_A, 6))} with a 95% range of ${f2(b6.lo)} to ${f2(b6.hi)}, and plan B ${f2(survAt(KM_B, 6))} with ${f2(b6B.lo)} to ${f2(b6B.hi)}. The band widens to the right because fewer subscribers remain at risk.`}</p>
      </>
    ),
    stage: at(4, <SurvKmMovie phase={2} />),
    takeaway: 'Read the median where S crosses 0.5; the Greenwood band widens as the risk set shrinks.',
  },
  {
    title: 'Comparing plans: the log-rank test',
    body: (
      <>
        <p>Do the two curves differ by more than luck? At every churn time, ask: if both plans churned at the same rate, how many of the d cancellations should have come from plan B? That expectation is d × (plan B at risk) / (everyone at risk). Add expected counts and observed counts over all times:</p>
        <Tex block>{String.raw`\chi^2 = \frac{(O_B - E_B)^2}{\operatorname{Var}(O_B)} \;\sim\; \chi^2_1`}</Tex>
        <p>{`Plan B had ${LOGRANK.O_B} cancellations where ${f2(LOGRANK.E_B)} were expected; plan A had ${LOGRANK.O_A} where ${f2(LOGRANK.E_A)} were expected. With variance ${f2(LOGRANK.V)}, χ² = ${f2(LOGRANK.chi2)} and p = ${f3(LOGRANK.p)}: a gap this large would show up by chance about ${Math.round(LOGRANK.p * 100)} times in 100 if the plans were identical. The test is strongest when one curve stays below the other; it is weak when curves cross.`}</p>
      </>
    ),
    stage: at(5, <SurvLogrankMovie />),
    takeaway: 'Log-rank: observed vs expected events per group, summed over time, compared with χ².',
  },
  {
    title: 'Nelson-Aalen: the cumulative hazard',
    body: (
      <>
        <Tex block>{String.raw`\hat H(t) = \sum_{t_i \le t} \frac{d_i}{n_i}, \qquad S(t) = e^{-H(t)}`}</Tex>
        <p>{`Instead of multiplying survival fractions, add up the churn fractions d/n. The result H(t) is the hazard accumulated so far. Its slope at any time is the hazard there: a steep line means fast churn. At month 12, plan A has H = ${f2(NA12.A)} and plan B ${f2(NA12.B)}; the survival route gives −ln S = ${f2(NA12.negLogA)} and ${f2(NA12.negLogB)}, close but not identical because the two estimators round differently. The Cox model below works with exactly this quantity.`}</p>
      </>
    ),
    stage: at(6, <SurvNaMovie />),
    takeaway: 'Nelson-Aalen adds d/n; its slope is the hazard, and S ≈ e^(−H).',
  },
  {
    title: 'The Cox model, fitted by Newton steps',
    body: (
      <>
        <p>Plans and logins both matter, and log-rank can only compare groups. The Cox proportional hazards model gives every subscriber their own hazard: a shared baseline curve scaled by their features.</p>
        <Tex block>{String.raw`h(t \mid \mathbf{x}) = h_0(t)\, e^{\boldsymbol{\beta}^\top \mathbf{x}}, \qquad \ell(\boldsymbol\beta) = \sum_{\text{churns } i} \Big[\boldsymbol\beta^\top\mathbf{x}_i - \log \!\!\sum_{j \text{ at risk}}\!\! e^{\boldsymbol\beta^\top\mathbf{x}_j}\Big]`}</Tex>
        <p>{`The partial likelihood asks, at each churn: among everyone still at risk, how likely was it to be this person? The baseline h₀(t) cancels, so β can be found without ever estimating it. No formula gives the best β, so Newton's method climbs: start at β = 0 (log-likelihood ${f2(COX.steps[0].ll)}), step by I⁻¹U (slope over curvature), repeat. It settles after ${SETTLE} steps at β(plan B) = ${f3(PLAN.beta)} and β(logins, per SD) = ${f3(USE.beta)}, log-likelihood ${f2(COX.ll)}.`}</p>
      </>
    ),
    stage: at(7, <SurvCoxMovie phase={0} />),
    takeaway: 'Cox: h = h₀(t)·e^(β·x); β found by climbing the partial likelihood, h₀ never needed.',
  },
  {
    title: 'Reading the hazard ratio',
    body: (
      <>
        <p>{`Each coefficient is a log hazard ratio, so e^β is the factor on the churn rate. Plan B: e^${f2(PLAN.beta)} = ${f2(PLAN.hr)}, with a 95% interval ${f2(PLAN.lo)} to ${f2(PLAN.hi)} (p = ${f3(PLAN.p)}). At any moment, with logins held fixed, a plan-B subscriber churns at about ${f2(PLAN.hr)} times the rate of a plan-A subscriber. Logins (per extra standard deviation, ${f1(LOGIN_SD)} logins a week): ${f2(USE.hr)}, interval ${f2(USE.lo)} to ${f2(USE.hi)}, p = ${f3(USE.p)}.`}</p>
        <p>{`The interval comes from the curvature: the standard error is the square root of the matching diagonal entry of I⁻¹ (${f3(PLAN.se)} for plan B), and the interval is e^(β ± 1.96 se). A hazard ratio is about rates, not months: ${f2(PLAN.hr)} does not mean "4.5 times longer". With only ${N_EVENTS} cancellations the intervals are wide. Fitting plan alone, without logins, gives ${f2(COX_PLAN.terms[0].hr)} instead of ${f2(PLAN.hr)}: the two features overlap a little, so each coefficient shifts when the other is added.`}</p>
      </>
    ),
    stage: at(8, <SurvCoxMovie phase={1} />),
    takeaway: 'e^β = factor on the event rate; read it as "at any moment", not "how much longer".',
  },
  {
    title: 'Does the hazard ratio really stay constant?',
    body: (
      <>
        <p>{`The model assumes the plan-B hazard is always the same fraction of plan A's. Two checks. First, plot log(−log S) against log time for each plan: if hazards are proportional the lines are parallel, since log H differs by a constant. Ours keep a gap between ${f2(LL_GAP_RANGE[0])} and ${f2(LL_GAP_RANGE[1])} (mean ${f2(LL_GAP_MEAN)}), no fan-out or crossing. Second, the Schoenfeld residuals: for each churn, plan B's value minus what the model expected. A trend with time means the effect changes. Ours has correlation ${f2(SCHOEN_TREND.r)} over ${SCHOEN_TREND.n} churns (p ≈ ${f2(SCHOEN_TREND.p)}): no evidence against the assumption.`}</p>
        <p>If it fails, stratify by the offending feature (separate baselines per group), add an interaction with time, or move to a model that does not need the assumption. With few events, these checks have little power, so treat a pass as "no sign of trouble", not proof.</p>
      </>
    ),
    stage: at(9, <SurvPhMovie />),
    takeaway: 'Parallel log-log curves and no residual trend are the proportional-hazards check.',
  },
  {
    title: 'Predicting a new subscriber',
    body: (
      <>
        <p>Cox gives a whole curve for anyone. Estimate the baseline cumulative hazard H₀(t) from the data (Breslow: at each churn, d divided by the sum of e^(β·x) over the risk set). A subscriber with features x then has</p>
        <Tex block>{String.raw`S(t \mid \mathbf{x}) = \exp\!\big(-H_0(t)\, e^{\boldsymbol\beta^\top \mathbf{x}}\big)`}</Tex>
        <p>{`Pick one of the pills. A plan-A subscriber with ${scLow.logins} logins a week has a score of ${f2(scLow.risk)} and S(12) = ${f2(scLow.s12)}, median ${med(scLow.median)}. A plan-B subscriber with the average ${scAvg.logins} logins has S(12) = ${f2(scAvg.s12)} and S(24) = ${f2(scAvg.s24)}; with ${scHigh.logins} logins, S(12) = ${f2(scHigh.s12)} and S(24) = ${f2(scHigh.s24)}. Their median is ${med(scAvg.median)} and ${med(scHigh.median)}: for these, at least half are still subscribed at month ${STUDY_END}, so the curve never crosses 0.5. Predictions beyond the follow-up window would be extrapolation.`}</p>
      </>
    ),
    stage: at(10, <SurvPredMovie />),
    takeaway: 'S(t | x) = exp(−H₀(t) · e^(β·x)): a full survival curve for each new subscriber.',
  },
  {
    title: 'How good is the ranking? The C-index',
    body: (
      <>
        <p>{`Accuracy does not apply: there is no single "right label" for a censored subscriber. The concordance index asks instead: take two subscribers where we know who churned first (the earlier one churned, the other was still around). Did the model give the earlier churner the higher risk score? Among ${C_FULL.total} such pairs, the model got ${C_FULL.conc} in the right order, ${C_FULL.disc} wrong and ${C_FULL.tied} tied.`}</p>
        <Tex block>{String.raw`C = \frac{\text{right order} + \tfrac12\,\text{ties}}{\text{comparable pairs}}`}</Tex>
        <p>{`That gives C = ${f3(C_FULL.c)} (0.5 is a coin flip, 1.0 a perfect ranking). Plan alone gives ${f3(C_PLAN.c)}, so adding logins helps. This is measured on the same ${N} subscribers the model was fitted on, so it is optimistic; a real project would score a held-out set. C-index only judges ranking; to judge whether predicted probabilities are calibrated at a given month, use a time-dependent Brier score.`}</p>
      </>
    ),
    stage: at(11, <SurvCindexMovie />),
    takeaway: 'C-index: the share of comparable pairs the model orders correctly; 0.5 is chance.',
  },
  {
    title: 'Beyond Cox, and interview questions',
    body: (
      <>
        <p>The Cox model assumes the log hazard is a straight line in the features and that the ratio stays constant. When that is too stiff, <b>random survival forests</b> grow trees whose leaves each hold a survival curve and average them, so curved effects and interactions come for free. <b>DeepSurv</b> keeps the partial-likelihood loss but replaces β·x with a neural network. Both are judged with the same C-index and Brier score, and both want far more events than our few. The simple models still earn their place: they are readable and they hold up on small data.</p>
        <dl className="lsn-qa"><dt>What is right-censoring?</dt><dd>The event had not happened when observation stopped, so we know only that the time is longer than what we saw.</dd></dl>
        <dl className="lsn-qa"><dt>How does Kaplan-Meier use censored subjects?</dt><dd>They stay in the at-risk count n until the moment they leave, and cause no step; so they help up to the time we lost them and are never counted as events.</dd></dl>
        <dl className="lsn-qa"><dt>Interpret a hazard ratio of 0.22.</dt><dd>At any moment the group churns at 0.22 times the rate of the reference group, other features fixed. It is a ratio of rates, not of times.</dd></dl>
        <dl className="lsn-qa"><dt>Why can Cox ignore the baseline hazard?</dt><dd>The partial likelihood compares each churner to everyone at risk at that same time, and the shared h₀(t) cancels in the ratio.</dd></dl>
        <dl className="lsn-qa"><dt>How do you check proportional hazards?</dt><dd>Parallel log(−log S) curves and Schoenfeld residuals with no trend over time; if they fail, stratify or add time interactions.</dd></dl>
        <dl className="lsn-qa"><dt>Why not just use logistic regression on "churned within 24 months"?</dt><dd>It throws away timing and has no good answer for censored people; survival methods use both.</dd></dl>
      </>
    ),
    stage: at(12, <SurvMlMovie />),
    takeaway: 'Forests and DeepSurv relax the straight-line, constant-ratio assumptions; same censoring logic, same C-index.',
  },
];

export default function LcSurvivalAnalysis({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
