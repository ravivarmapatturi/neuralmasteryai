import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { UncAlphaMovie, UncClassMovie, UncConformalMovie, UncCqrMovie, UncEnsembleMovie, UncSetsMovie, UncShiftMovie, UncStoryMovie } from '../three/learn/UncStory';
import {
  CLS, CONF, CONF_W, CONST_COV, CONST_HALF, CQR_COV, CQR_Q, CQR_RAW_COV, CQR_RAW_WIDTH, CQR_WIDTH, ECE, ENS_AT, ENS_DATA_AVG, ENS_GAP, ENS_WORST, EX, GAP, MAX_ENT, N_CAL, N_ENS, N_TEST,
  N_TRAIN, SET_EASY_FRAC, NEAR_NEW, NEW_PRED, NEW_SIZE, PIN, QHAT, QR_COV, QR_WIDTH, REG_NAMES, REG_SD, SHIFT, SHIFTS, TEST_ACC, TOP1_COV, TRAIN_RMSE,
} from '../three/learn/uncStoryData';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), pc = (v: number) => `${Math.round(v * 100)}%`, pc1 = (v: number) => `${(v * 100).toFixed(1)}%`;

const FLOW = ['Definition', 'One number', 'Constant band', 'Quantile lines', 'Bootstrap', 'Ensembles', 'Classifiers', 'Split conformal', 'Miss rate α', 'CQR', 'Prediction sets', 'Guarantee & shift', 'Interview'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Uncertainty estimation and conformal prediction flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [c20, c10, c05] = CONF;
const lac = CLS[0], aps = CLS[1];
const shiftAt = (d: number) => SHIFT[SHIFTS.indexOf(d as 0)];
const s10 = shiftAt(10), s20 = shiftAt(20);
const ex80 = EX[1], ex35 = EX[0];

const STEPS: LessonStep[] = [
  {
    title: 'What uncertainty is',
    body: (
      <>
        <p className="lsn-definition"><b>Uncertainty estimation</b> means a model says how sure it is, not only what it predicts. <b>Conformal prediction</b> is a recipe that wraps any model and turns its mistakes on a held-out set into a range (or a set of labels) that contains the truth with a promised probability, such as 90%.</p>
        <p><b>In plain words:</b> a good forecast is "between ₹130 and ₹160 lakh, and I would bet 9 times in 10", not just "₹145 lakh".</p>
        <ul className="lsn-defs">
          <li style={def('#ea580c')}><b>Aleatoric</b>Noise in the world itself. Two houses of the same size sell for different prices. More data does not remove it.</li>
          <li style={def('#2563eb')}><b>Epistemic</b>What the model has not learned. It is large where the model saw no examples, and it shrinks as data arrives.</li>
        </ul>
        <p>{`Our running example: ${N_TRAIN} houses with a size and a price. Look closely and two things are built in. The price scatter grows with size (noise level about ₹${f1(REG_SD[0])}L for small houses, ₹${f1(REG_SD[2])}L for large ones), and no house has a size between ${GAP[0]} and ${GAP[1]} m². Every number below is computed from this data.`}</p>
      </>
    ),
    stage: at(0, <UncStoryMovie phase={0} />),
    takeaway: 'Aleatoric = noise in the data; epistemic = the model has not seen this.',
  },
  {
    title: 'A point prediction hides everything',
    body: (
      <>
        <p>{`Each house becomes a point (size across, price up) and we fit a cubic curve to them. For a new ${NEW_SIZE} m² house the curve answers ₹${f1(NEW_PRED)} lakh. One number.`}</p>
        <p>{`But look at what actually happens near that size. Among ${NEAR_NEW.n} real houses between 194 and 206 m², prices ran from ₹${f1(NEAR_NEW.lo)}L to ₹${f1(NEAR_NEW.hi)}L, a spread of roughly ₹${f1(NEAR_NEW.sd)}L (standard deviation). A buyer who sees only "₹${f1(NEW_PRED)}L" cannot tell whether that is a safe estimate or a wild guess.`}</p>
        <p>The rest of the lesson is a ladder of ways to attach a range to that number, each fixing a flaw in the one before.</p>
      </>
    ),
    stage: at(1, <UncStoryMovie phase={1} />),
    takeaway: 'A single number cannot say how sure the model is.',
  },
  {
    title: 'First attempt: one band from the residual spread',
    body: (
      <>
        <p>{`The simplest idea: measure how far the training houses sit from the curve (the residuals; their typical size is ₹${f1(TRAIN_RMSE)}L), and draw a band of plus or minus 1.645 of that spread. For a bell-shaped error, 1.645 standard deviations each side holds 90%. Here that is ± ₹${f1(CONST_HALF)}L at every size.`}</p>
        <p>{`Now test it on ${N_TEST} fresh houses it has never seen. It was meant to cover 90%:`}</p>
        <ul>
          {[0, 1, 2].map((k) => <li key={k}>{`${REG_NAMES[k]}: ${pc1(CONST_COV.reg[k])}`}</li>)}
        </ul>
        <p>{`Overall ${pc1(CONST_COV.all)} looks acceptable, but the average hides the problem. The band is far too wide for small houses and far too narrow for large ones, because the noise grows with size (heteroscedastic noise) while the band does not. An interval that is right on average and wrong where the stakes are highest is not much use.`}</p>
      </>
    ),
    stage: at(2, <UncStoryMovie phase={2} />),
    takeaway: 'A constant-width band is right on average and wrong region by region.',
  },
  {
    title: 'Quantile regression and the pinball loss',
    body: (
      <>
        <p>{`Let the band follow the noise. Instead of predicting the middle, fit one line for the 10th percentile and one for the 90th. Ordinary squared error would give the average; the quantile version uses the `}<b>pinball loss</b>{`, which punishes the two kinds of miss differently:`}</p>
        <Tex block>{String.raw`\rho_\tau(u) = \max\big(\tau\,u,\; (\tau-1)\,u\big), \qquad u = y - \hat y`}</Tex>
        <p>{`For the 90% line (τ = 0.9), a prediction 10 too low costs ${PIN.under} and one 10 too high costs only ${PIN.over}, so the line is pushed up until about 90% of houses lie below it. The 10% line does the reverse.`}</p>
        <p>{`The two fitted lines fan out with size, and the band between them is narrow for small houses (average width ₹${f1(QR_WIDTH.reg[0])}L) and wide for large ones (₹${f1(QR_WIDTH.reg[2])}L). On fresh houses it covers ${pc1(QR_COV.all)}, against a target of 80% for a 10-to-90 band, with ${pc(QR_COV.reg[0])}, ${pc(QR_COV.reg[1])} and ${pc(QR_COV.reg[2])} in the three regions: adaptive and close, but nothing promises it. The fit used only ${N_TRAIN} houses.`}</p>
      </>
    ),
    stage: at(3, <UncStoryMovie phase={3} />),
    takeaway: 'Pinball loss gives a band whose width follows the noise, with no guarantee.',
  },
  {
    title: 'Epistemic uncertainty: a bootstrap ensemble',
    body: (
      <>
        <p>{`Quantile lines capture noise. They say nothing about places the model has never been. To see that, train many models and watch where they disagree. The bootstrap does it cheaply: resample the ${N_TRAIN} houses with replacement, refit, and repeat ${N_ENS} times.`}</p>
        <p>{`Where houses are dense, every refit sees nearly the same evidence and the curves lie on top of each other: spread ₹${f1(ENS_AT[0].sd)}L at 70 m². Across the gap the curves have nothing to hold them, so they swing apart: ₹${f1(ENS_GAP.sd)}L at 140 m², against an average of ₹${f1(ENS_DATA_AVG)}L over the training houses. The largest spread inside the span of the data is at ${ENS_WORST.s} m², squarely in the gap (every curve also fans out past the very last houses, where it has to extrapolate).`}</p>
        <p>This spread is epistemic: more houses in the gap would shrink it. The noise you see between dots at one size would not shrink at all.</p>
      </>
    ),
    stage: at(4, <UncStoryMovie phase={4} />),
    takeaway: 'Ensemble disagreement marks where the model has no evidence.',
  },
  {
    title: 'Deep ensembles and MC dropout',
    body: (
      <>
        <p>{`The same idea scales to neural networks. A `}<b>deep ensemble</b>{` trains several networks from different random starting points and reads the spread of their answers. `}<b>MC dropout</b>{` keeps dropout switched on at prediction time, so one network behaves like many slightly different ones, and the spread of repeated predictions plays the role of the ensemble.`}</p>
        <p>{`The picture shows our ${N_ENS} models answering the same question at three sizes. At 70 m² they agree to within about ₹${f1(ENS_AT[0].sd)}L; in the gap they disagree by ₹${f1(ENS_GAP.sd)}L.`}</p>
        <p>These methods are good at flagging inputs unlike the training data. Their raw intervals are still not guaranteed to contain the truth 90% of the time, and that is the gap conformal prediction fills.</p>
      </>
    ),
    stage: at(5, <UncEnsembleMovie />),
    takeaway: 'Deep ensembles and MC dropout read epistemic spread from disagreement.',
  },
  {
    title: 'Classifiers: probability, entropy, calibration',
    body: (
      <>
        <p>{`For a classifier the uncertainty is already in the output. Here the model sorts houses into price bands (budget, mid-range, premium). The softmax turns raw scores into probabilities that add to 1. A 35 m² house is ${pc(ex35.p[0])} budget; a ${ex80.s} m² house is ${pc(ex80.p[0])} budget and ${pc(ex80.p[1])} mid-range, a near coin flip.`}</p>
        <p>{`Entropy squeezes the whole distribution into one number: H = −Σ p log₂ p, which is 0 for a sure answer and ${f2(MAX_ENT)} for three equal options. The first house scores ${f2(ex35.ent)}, the ${ex80.s} m² house ${f2(ex80.ent)}.`}</p>
        <p>{`A probability is only useful if it is honest. Group fresh houses by the confidence the model stated and compare with how often it was right: the dots sit close to the diagonal, with an expected calibration error of ${f2(ECE)}. Overall the model is right ${pc1(TEST_ACC)} of the time. Calibration says "70% means 70%"; it still does not hand you a set of labels with a promised miss rate.`}</p>
      </>
    ),
    stage: at(6, <UncClassMovie />),
    takeaway: 'Softmax gives probabilities, entropy summarises doubt, calibration checks honesty.',
  },
  {
    title: 'Split conformal prediction, step by step',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Train the model on the training houses (done: the cubic curve).</li>
          <li>{`Keep ${N_CAL} further houses it has never seen: the calibration set.`}</li>
          <li>For each, the nonconformity score is how wrong the model was: s = |price − prediction|.</li>
          <li>{`Sort the ${N_CAL} scores. For a 90% promise take the k-th smallest, k = ⌈(n+1)(1−α)⌉ = ⌈${N_CAL + 1} × 0.9⌉ = ${c10.k}. Call it q̂.`}</li>
          <li>For any new house, the interval is prediction ± q̂.</li>
        </ol>
        <Tex block>{String.raw`\hat q = s_{(k)},\quad k=\lceil (n+1)(1-\alpha)\rceil,\qquad \hat C(x) = [\hat y(x)-\hat q,\ \hat y(x)+\hat q]`}</Tex>
        <p>{`Here q̂ = ₹${f1(QHAT)}L, so the interval is the curve ± ₹${f1(QHAT)}L, width ${f1(c10.width)}. The +1 in n+1 counts the new house itself, which is why the rank is slightly above 90% of n.`}</p>
        <p>{`On ${N_TEST} fresh houses this one interval covers ${pc1(c10.cov.all)}. Close to 90%, but not exactly: that is one calibration set of ${N_CAL}, and the next step shows how much that can wobble.`}</p>
      </>
    ),
    stage: at(7, <UncConformalMovie />),
    takeaway: 'Sort the calibration misses; the ⌈(n+1)(1−α)⌉-th one is the half-width.',
  },
  {
    title: 'The miss-rate knob α',
    body: (
      <>
        <p>{`α is the miss rate you accept. Smaller α means a safer promise and a wider interval. Same model, same ${N_CAL} calibration houses, three settings:`}</p>
        <ul>
          {[c20, c10, c05].map((c) => <li key={c.alpha}>{`α = ${c.alpha}: take the ${c.k}th score, q̂ = ₹${f1(c.q)}L, width ${f1(c.width)}, covers ${pc1(c.cov.all)} on fresh houses (target ${pc(1 - c.alpha)}).`}</li>)}
        </ul>
        <p>{`Why is a single result not exactly on target? The promise is about the average over all possible calibration sets. We drew 500 fresh sets of ${N_CAL} houses at α = 0.1: the coverage averaged ${pc1(c10.redraw.mean)}, with individual sets anywhere from ${pc(c10.redraw.min)} to ${pc(c10.redraw.max)}. A bigger calibration set tightens that range.`}</p>
        <p>{`And the coverage by region is the same warning as before: the constant width gives ${pc1(c10.cov.reg[0])} for small houses and ${pc1(c10.cov.reg[2])} for large ones.`}</p>
      </>
    ),
    stage: at(8, <UncAlphaMovie />),
    takeaway: 'Smaller α, wider interval; coverage averages to the target over calibration draws.',
  },
  {
    title: 'Adaptive width: conformalised quantile regression',
    body: (
      <>
        <p>{`Plain conformal inherits the flaw of the constant band: width ${f1(CONF_W.all)} everywhere. Conformalised quantile regression (CQR) starts from quantile lines instead, here the 5% and 95% ones, and uses calibration only to correct them.`}</p>
        <Tex block>{String.raw`s_i = \max\big(\hat q_{lo}(x_i) - y_i,\ y_i - \hat q_{hi}(x_i)\big),\qquad \hat C(x) = [\hat q_{lo}(x) - \hat q,\ \hat q_{hi}(x) + \hat q]`}</Tex>
        <p>{`The score is how far a calibration house falls outside its own band (negative if inside). The raw lines alone covered ${pc1(CQR_RAW_COV.all)}; after the correction q̂ = ${f2(CQR_Q.q)} the band covers ${pc1(CQR_COV.all)} and carries the guarantee.`}</p>
        <ul>
          <li>{`Plain conformal, per region (small, middle, large): coverage ${pc(c10.cov.reg[0])}, ${pc(c10.cov.reg[1])}, ${pc(c10.cov.reg[2])}; width ${f1(CONF_W.reg[0])} in all three.`}</li>
          <li>{`CQR: coverage ${pc(CQR_COV.reg[0])}, ${pc(CQR_COV.reg[1])}, ${pc(CQR_COV.reg[2])}; width ${f1(CQR_WIDTH.reg[0])}, ${f1(CQR_WIDTH.reg[1])}, ${f1(CQR_WIDTH.reg[2])}. Average width ${f1(CQR_WIDTH.all)} against ${f1(CONF_W.all)}, and the large houses are no longer short-changed.`}</li>
        </ul>
        <p>{`(The raw 5-to-95 lines averaged width ${f1(CQR_RAW_WIDTH.all)}; CQR adds almost nothing here because the lines were already close.) The guarantee is still about coverage averaged over all houses; CQR makes it much more even across regions, but still does not prove it for every size.`}</p>
      </>
    ),
    stage: at(9, <UncCqrMovie />),
    takeaway: 'CQR: the width of quantile lines plus a conformal correction.',
  },
  {
    title: 'Conformal prediction for classification',
    body: (
      <>
        <p>{`For classes the output is a set of labels instead of an interval. Calibrate the same way, with a score per calibration house, and keep every class that is not too unlikely. Two common scores at α = 0.1:`}</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>LAC</b>{`Score = 1 − p(true class). Keep every class with probability at least ${f2(1 - lac.q)}. Covers ${pc1(lac.cov)}, mean set size ${f2(lac.size)}.`}</li>
          <li style={def('#ea580c')}><b>APS</b>{`Score = probability mass from the most likely class down to the true one. Add classes from most to least likely until the mass reaches q̂ = ${f2(aps.q)}. Covers ${pc1(aps.cov)}, mean set size ${f2(aps.size)}.`}</li>
        </ul>
        <p>{`Set size reflects doubt. For easy houses (top probability 0.9 or more, ${pc(SET_EASY_FRAC)} of all) LAC returns one label ${f2(lac.easy.size)} on average. For the hard ones (top probability under 0.6) it returns ${f2(lac.hard.size)} labels, such as "budget or mid-range" for the ${ex80.s} m² house. Giving only the top class would be right ${pc1(TOP1_COV)} of the time and would never admit doubt.`}</p>
        <p>APS here returns slightly larger sets and covers more than needed: with only a handful of classes and no random tie-breaking, it errs on the safe side. The guarantee is "at least 90%", so over-covering is allowed, only costly.</p>
      </>
    ),
    stage: at(10, <UncSetsMovie />),
    takeaway: 'Prediction sets grow with doubt and keep the promised coverage.',
  },
  {
    title: 'The guarantee, and what breaks it',
    body: (
      <>
        <Tex block>{String.raw`P\big(Y_{\text{new}} \in \hat C(X_{\text{new}})\big) \;\ge\; 1-\alpha`}</Tex>
        <p>What it needs: the calibration houses and the new house must be <b>exchangeable</b>, meaning they come from the same process and their order carries no information (a random shuffle of the same pool). It needs nothing else: no bell curve, and no correct model. A poor model only makes the intervals wide.</p>
        <p>What it does not give: coverage for every house size separately (see the large-house numbers), or any promise once the process changes.</p>
        <p>{`Try the drift. The model and q̂ are fixed after calibration, then house prices rise (a market move, a new city, a different season). Covering ${pc1(shiftAt(0).cov.all)} with no drift, the same band covers ${pc1(s10.cov.all)} after a rise of ₹10L and only ${pc1(s20.cov.all)} after ₹20L. The CQR band is no safer: ${pc1(s10.covCqr.all)} and ${pc1(s20.covCqr.all)}.`}</p>
        <p>{`The cure is to calibrate on data that looks like the present. Recomputing q̂ from calibration houses with the new prices gives ₹${f1(s20.newQ)}L and restores ${pc1(s20.recal.all)} coverage. With a continuing drift you re-calibrate online or weight calibration points by how similar they are to today's data.`}</p>
      </>
    ),
    stage: at(11, <UncShiftMovie />),
    takeaway: 'Exchangeable data gives the promise; drift breaks it until you recalibrate.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Aleatoric versus epistemic uncertainty?</dt><dd>{`Aleatoric is noise in the data that more data cannot remove (price scatter at one size). Epistemic is the model's ignorance, large where it saw no data (here ensemble spread ₹${f1(ENS_GAP.sd)}L in the gap) and reduced by more data.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why does a constant-width interval fail?</dt><dd>{`With heteroscedastic noise one width is too wide for quiet inputs and too narrow for noisy ones: ${pc1(CONST_COV.reg[0])} versus ${pc1(CONST_COV.reg[2])} coverage in our small and large houses even though the overall figure looks fine.`}</dd></dl>
        <dl className="lsn-qa"><dt>How does the pinball loss give a quantile?</dt><dd>{`It penalises under-prediction by τ and over-prediction by 1 − τ, so the minimiser leaves a fraction τ of the data below it. At τ = 0.9 a miss of 10 too low costs ${PIN.under}, too high ${PIN.over}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Walk me through split conformal.</dt><dd>{`Train, hold out a calibration set, compute scores |y − ŷ|, take the ⌈(n+1)(1−α)⌉-th smallest (${c10.k}th of ${N_CAL} for α = 0.1), and predict ŷ ± q̂.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why n + 1 and not n?</dt><dd>The new point's own score is one more exchangeable score. Its rank among all n + 1 is uniform, and that index makes the 1 − α bound exact.</dd></dl>
        <dl className="lsn-qa"><dt>What does it guarantee, and what not?</dt><dd>{`Marginal coverage of at least 1 − α on average over calibration draws, for any model, if the data is exchangeable. Not coverage per region, and not under drift (${pc1(s20.cov.all)} at a ₹20L price rise).`}</dd></dl>
        <dl className="lsn-qa"><dt>Plain conformal or CQR?</dt><dd>{`CQR when the noise changes with the input, because the width adapts (${f1(CQR_WIDTH.reg[0])} to ${f1(CQR_WIDTH.reg[2])} here against a constant ${f1(CONF_W.all)}). Plain conformal when you want the simplest wrapper around any model.`}</dd></dl>
      </>
    ),
    stage: at(12, <UncCqrMovie />),
    takeaway: 'Two uncertainties, pinball, ensembles, split conformal, CQR, sets, drift.',
  },
];

export default function LcUncertaintyConformal({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
