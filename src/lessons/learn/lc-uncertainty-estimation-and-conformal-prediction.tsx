import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BandMovie, QuantileMovie } from '../three/learn/ConformalScenes';
import { EVAL, Q_ABS, Q_CQR } from '../three/learn/conformalMath';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f3 = (v: number) => v.toFixed(3);
const sc = EVAL['split conformal'], qr = EVAL['raw quantile regression'], cqr = EVAL.CQR;

const FLOW = ['Two uncertainties', 'Quantiles & ensembles', 'Split conformal', 'Adaptive intervals', 'Variants', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="uncertainty estimation and conformal prediction flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Two kinds of uncertainty',
    body: (
      <>
        <p className="lsn-definition"><b>Uncertainty estimation</b> quantifies how confident a model is in each prediction. <b>Conformal prediction</b> turns any model's scores into prediction sets or intervals that contain the true answer with a guaranteed probability (such as 90%), using a held-out calibration set.</p>
        <p><b>In plain words:</b> instead of a single guess, give a range that contains the true answer, say, 90% of the time. Conformal prediction builds such ranges around any model, using a held-out set to measure how wrong the model usually is.</p>
        <ul className="lsn-defs">
          <li style={def('#ea580c')}><b>Aleatoric</b>Noise in the data itself. More data does not remove it. Here the noise grows with x.</li>
          <li style={def('#2563eb')}><b>Epistemic</b>The model's ignorance: large far from the training data, shrinks with more data. Ensembles and Bayesian methods estimate it.</li>
        </ul>
        <p>A point prediction hides both. We want an interval that contains the truth with a stated probability, and stays honest even if the model is wrong.</p>
      </>
    ),
    stage: at(0, <BandMovie />),
    takeaway: 'Aleatoric = data noise; epistemic = model ignorance.',
  },
  {
    title: 'Quantile regression and ensembles',
    body: (
      <>
        <p>Quantile regression trains a model for a chosen quantile τ with the pinball loss, so the 5% and 95% models bracket a 90% interval whose width adapts to x:</p>
        <Tex block>{String.raw`\rho_\tau(y - \hat y) = \max\big(\tau (y - \hat y),\; (\tau - 1)(y - \hat y)\big)`}</Tex>
        <p>{`Here it reaches ${f3(qr.all)} coverage, with ${f3(qr.low)} for x < 1. Its coverage is only as good as the fit; nothing guarantees it. Deep ensembles (several networks from different seeds) estimate epistemic spread, but their raw intervals are usually miscalibrated too.`}</p>
      </>
    ),
    stage: at(1, <BandMovie />),
    takeaway: 'Pinball loss gives adaptive intervals, but no coverage guarantee.',
  },
  {
    title: 'Split conformal prediction',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Train any model on the training set.</li>
          <li>On a separate calibration set, compute scores s<sub>i</sub> = |y<sub>i</sub> − ŷ(x<sub>i</sub>)|.</li>
          <li>Take q̂ = the ⌈(n+1)(1−α)⌉-th smallest score; predict ŷ(x) ± q̂.</li>
        </ol>
        <Tex block>{String.raw`P\big(Y_{n+1} \in \hat C(X_{n+1})\big) \ge 1 - \alpha`}</Tex>
        <p>{`The guarantee needs only exchangeability (calibration and test points are like a random shuffle of each other), not a correct model. With 300 calibration points, q̂ = ${f3(Q_ABS)} and test coverage is ${f3(sc.all)}.`}</p>
      </>
    ),
    stage: at(2, <QuantileMovie />),
    takeaway: 'Calibration-residual quantile → finite-sample 1 − α coverage, any model.',
  },
  {
    title: 'Adaptive intervals: conformalized quantile regression',
    body: (
      <>
        <p>{`The guarantee is marginal, on average over x. Split conformal uses one width everywhere: it covers ${f3(sc.low)} where noise is small and only ${f3(sc.high)} where it is large.`}</p>
        <p>CQR combines the two ideas: start from the quantile-regression band [q̂<sub>lo</sub>(x), q̂<sub>hi</sub>(x)], score calibration points by how far outside it they fall, and widen by that quantile:</p>
        <Tex block>{String.raw`s_i = \max\big(\hat q_{lo}(x_i) - y_i,\; y_i - \hat q_{hi}(x_i)\big), \qquad \hat C(x) = [\hat q_{lo}(x) - \hat q,\; \hat q_{hi}(x) + \hat q]`}</Tex>
        <p>{`Here q̂ = ${f3(Q_CQR)}, a tiny correction, because the quantile models were already good; the point is that the guarantee now holds regardless. Coverage ${f3(cqr.all)}, ${f3(cqr.low)} on the quiet side and ${f3(cqr.high)} on the noisy side, mean width ${cqr.width.toFixed(2)} vs ${sc.width.toFixed(2)}.`}</p>
      </>
    ),
    stage: at(3, <BandMovie />),
    takeaway: 'CQR = adaptive width from quantile regression + conformal guarantee.',
  },
  {
    title: 'Classification, shift, and other variants',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Classification</b>Score = 1 − p̂(true class); the prediction set is every class whose score is under q̂. Uncertain inputs get larger sets (APS/RAPS refine this).</li>
          <li style={def('#dc2626')}><b>Distribution shift</b>Exchangeability breaks: reweight calibration points (weighted conformal) or update online (adaptive conformal inference) for time series.</li>
          <li style={def('#16a34a')}><b>Choosing</b>Need a guarantee with any model: split conformal or CQR. Need epistemic uncertainty for exploration or OOD detection: ensembles or Bayesian methods.</li>
        </ul>
      </>
    ),
    stage: at(4, <QuantileMovie />),
    takeaway: 'Prediction sets for classification; reweight or adapt under shift.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does split conformal guarantee?</dt><dd>Marginal coverage of at least 1 − α on exchangeable data, in finite samples, for any underlying model.</dd></dl>
        <dl className="lsn-qa"><dt>Why the ⌈(n+1)(1−α)⌉ quantile?</dt><dd>The test score is one of n + 1 exchangeable scores, so its rank is uniform; this index makes the coverage bound exact.</dd></dl>
        <dl className="lsn-qa"><dt>What does conformal not guarantee?</dt><dd>{`Conditional coverage for every x: here split conformal covered ${f3(sc.high)} in the noisy region.`}</dd></dl>
        <dl className="lsn-qa"><dt>What is CQR?</dt><dd>Conformalized quantile regression: calibrate quantile-regression bands with a conformal correction, giving adaptive width plus the guarantee.</dd></dl>
        <dl className="lsn-qa"><dt>Aleatoric vs epistemic?</dt><dd>Aleatoric is irreducible data noise; epistemic is model uncertainty from limited data, reduced by more data.</dd></dl>
      </>
    ),
    stage: at(5, <BandMovie />),
    takeaway: 'Uncertainty types, pinball, split conformal, CQR, shift.',
  },
];

export default function LcUncertaintyConformal({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
