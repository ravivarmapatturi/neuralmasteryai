import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CoxMovie, KmMovie, TimelineMovie } from '../three/learn/SurvivalScenes';
import { CENSORED, COX, DATA, KM, LR, median, NAIVE, S12, TRUE_HR } from '../three/learn/survivalMath';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f2 = (v: number) => v.toFixed(2);

const FLOW = ['Censoring', 'Survival & hazard', 'Kaplan-Meier', 'Log-rank', 'Cox model', 'Checking', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="survival analysis flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Censoring, and why naive methods fail',
    body: (
      <>
        <p className="lsn-definition"><b>Survival analysis</b> models the time until an event (churn, failure, death) when some subjects have not yet had the event (<b>censoring</b>). The <b>Kaplan–Meier</b> estimator gives the survival curve; the <b>Cox proportional hazards</b> model relates features to the event rate.</p>
        <p><b>In plain words:</b> we often want to know how long until something happens: a customer leaves, a machine fails, a patient relapses. Some people have not had the event yet when the study ends; survival analysis uses their partial information instead of throwing it away.</p>
        <p>{`Survival analysis models time until an event (death, churn, machine failure). Its defining problem is censoring: ${CENSORED} of our ${DATA.length} subjects left the study event-free, so we only know their event time is later than what we saw.`}</p>
        <p>{`Treating censored times as event times shortens everything: group A's naive mean is ${NAIVE[0].meanAll.toFixed(1)} months, while its true mean is 10. Dropping censored subjects also biases toward short times, because long survivors are exactly the ones most likely to be censored.`}</p>
      </>
    ),
    stage: at(0, <TimelineMovie />),
    takeaway: 'Censored = event not yet seen; ignoring or dropping it biases times down.',
  },
  {
    title: 'Survival and hazard',
    body: (
      <>
        <Tex block>{String.raw`S(t) = P(T > t), \qquad h(t) = \lim_{\Delta \to 0} \frac{P(t \le T < t+\Delta \mid T \ge t)}{\Delta}, \qquad S(t) = e^{-\int_0^t h(u)\,du}`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Survival S(t)</b>Probability of still being event-free at time t.</li>
          <li style={def('#ea580c')}><b>Hazard h(t)</b>Instantaneous event rate among those still at risk. Constant hazard = exponential times; ours are 0.10 and 0.20 per month.</li>
        </ul>
      </>
    ),
    stage: at(1, <TimelineMovie />),
    takeaway: 'S(t) = chance to survive past t; h(t) = event rate among those at risk.',
  },
  {
    title: 'Kaplan-Meier',
    body: (
      <>
        <p>At each event time multiply by the fraction of the at-risk set that survives it. Censored subjects count in the risk set until they leave, then simply drop out:</p>
        <Tex block>{String.raw`\hat S(t) = \prod_{t_i \le t} \Big(1 - \frac{d_i}{n_i}\Big)`}</Tex>
        <p>{`Group A: median survival ${median(KM[0]).toFixed(1)} months, S(12) = ${f2(S12[0])}. Group B: median ${median(KM[1]).toFixed(1)}, S(12) = ${f2(S12[1])}. Toggle to the naive curve to see how dropping censored subjects pulls both down.`}</p>
      </>
    ),
    stage: at(2, <KmMovie />),
    takeaway: 'KM: product of (1 − deaths/at-risk) over event times.',
  },
  {
    title: 'Comparing groups: the log-rank test',
    body: (
      <>
        <p>At each event time, compare the observed events in group B with the number expected if both groups shared one hazard (d · n<sub>B</sub>/n), then sum:</p>
        <Tex block>{String.raw`\chi^2 = \frac{(O_B - E_B)^2}{\operatorname{Var}(O_B)} \sim \chi^2_1`}</Tex>
        <p>{`Group B had ${LR.O} events against ${LR.E.toFixed(1)} expected: χ² = ${LR.chi2.toFixed(2)}, p = ${LR.p.toFixed(3)}. It is most powerful when hazards are proportional, and weak when curves cross.`}</p>
      </>
    ),
    stage: at(3, <KmMovie />),
    takeaway: 'Log-rank: observed vs expected events, summed over time.',
  },
  {
    title: 'The Cox proportional hazards model',
    body: (
      <>
        <p>Cox models how covariates scale an unspecified baseline hazard:</p>
        <Tex block>{String.raw`h(t \mid \mathbf{x}) = h_0(t)\, e^{\boldsymbol{\beta}^\top \mathbf{x}}, \qquad \ell(\boldsymbol\beta) = \sum_{\text{events } i} \Big[\boldsymbol\beta^\top\mathbf{x}_i - \log \!\!\sum_{j: t_j \ge t_i}\!\! e^{\boldsymbol\beta^\top\mathbf{x}_j}\Big]`}</Tex>
        <p>{`The partial likelihood only asks "of those at risk, why this one?", so h₀ cancels. Newton's method converges in two steps: β = ${COX.beta.toFixed(3)}, hazard ratio ${f2(COX.hr)} (95% CI ${f2(COX.lo)}–${f2(COX.hi)}), against the true ${TRUE_HR.toFixed(1)}.`}</p>
      </>
    ),
    stage: at(4, <CoxMovie />),
    takeaway: 'Cox: h = h₀(t)·exp(βx); e^β is the hazard ratio; h₀ never estimated for β.',
  },
  {
    title: 'Checking assumptions and evaluating predictions',
    body: (
      <>
        <p>Proportional hazards means the hazard ratio is constant over time: check with Schoenfeld residuals (no trend) or log(−log S) curves (parallel). If violated, stratify, add time interactions, or use flexible models (random survival forests, DeepSurv, gradient-boosted Cox).</p>
        <p>Evaluate with the concordance index (C-index: share of comparable pairs ordered correctly, 0.5 random) and time-dependent Brier scores, both of which handle censoring.</p>
      </>
    ),
    stage: at(5, <CoxMovie />),
    takeaway: 'Check PH with Schoenfeld residuals; evaluate with C-index and Brier.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is right-censoring?</dt><dd>The event had not happened when observation stopped, so we know only that the time exceeds the last observed time.</dd></dl>
        <dl className="lsn-qa"><dt>How does Kaplan-Meier handle censoring?</dt><dd>Censored subjects stay in the at-risk denominator until they leave; the curve steps down only at event times.</dd></dl>
        <dl className="lsn-qa"><dt>Interpret a Cox hazard ratio of 2.2.</dt><dd>At any moment, the group has 2.2 times the event rate of the reference group, other covariates fixed.</dd></dl>
        <dl className="lsn-qa"><dt>Why can Cox ignore the baseline hazard?</dt><dd>The partial likelihood conditions on an event occurring at each time, and h₀(t) cancels in the ratio.</dd></dl>
        <dl className="lsn-qa"><dt>How do you evaluate a survival model?</dt><dd>Concordance index for ranking, integrated Brier score for calibration, both censoring-aware.</dd></dl>
      </>
    ),
    stage: at(6, <KmMovie />),
    takeaway: 'Censoring, KM, log-rank, Cox, PH checks, C-index.',
  },
];

export default function LcSurvivalAnalysis({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
