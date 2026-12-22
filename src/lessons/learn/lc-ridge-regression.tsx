import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BiasVarMovie, DataMovie, EigenMovie, GeoMovie, KnobMovie, OlsMovie, PathMovie, PenaltyMovie, ScaleMovie, CvMovie } from '../three/learn/RegularizeStory';
import {
  BASE_VAL, BEST_RIDGE, BV, COND, CORR_BEDS_BATHS, CORR_PAIR, CORR_SIZE_BEDS, EIG, FEATS, M_RIDGE, N, OLS, OLS_S, ONE_D, PAIR_MED, PAIR_OLS,
  R_KNOB, RIDGE_NZ_ALL, RIDGE_PATH, S_RIDGE, SCALE, SE1_RIDGE, TE, TR, VA,
} from '../three/learn/regularizeStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const sg = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`;
const FLOW = ['The data', 'Plain least squares', 'The penalty', 'Closed form', 'Geometry', 'Path', 'The λ knob', 'Choosing λ', 'Scaling', 'Bias and variance', 'Check and Q&A'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Ridge regression flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [k0, k1, k2, k3, k4] = R_KNOB;
const bvBest = BV.reduce((b, r) => (r.total < b.total ? r : b), BV[0]);
const bvLast = BV[BV.length - 1];
const pathAt = (lam: number) => RIDGE_PATH.reduce((b, r) => (Math.abs(Math.log(r.lam / lam)) < Math.abs(Math.log(b.lam / lam)) ? r : b));
const pEnd = RIDGE_PATH[RIDGE_PATH.length - 1];

const STEPS: LessonStep[] = [
  {
    title: 'What ridge regression is, and the houses we use',
    body: (
      <>
        <p className="lsn-definition"><b>Ridge regression</b> is linear regression with an <b>L2 penalty</b>: it chooses the weights that minimise the squared error plus λ times the sum of the squared weights. The penalty makes large weights expensive, so the weights shrink towards zero and stay stable when features are correlated or data is scarce.</p>
        <p><b>In plain words:</b> least squares only asks "fit the prices as closely as possible". Ridge also asks "and do it without leaning hard on any single feature".</p>
        <p>{`We continue the houses from the linear-regression lesson: ${TR.length} training, ${VA.length} validation and ${TE.length} test houses. Each house now has six features: size, bedrooms, bathrooms, age, a street number (which has no real link to price) and a second listing of the size (the same measurement again with rounding noise). Size and its copy have a correlation of ${f3(CORR_PAIR)}, size and bedrooms ${f2(CORR_SIZE_BEDS)}, bedrooms and bathrooms ${f2(CORR_BEDS_BATHS)}. All six are standardised with training-house statistics: subtract the mean, divide by the spread.`}</p>
      </>
    ),
    stage: at(0, <DataMovie />),
    takeaway: 'Ridge = squared error + λ × (sum of squared weights), on standardised features.',
  },
  {
    title: 'Why plain least squares goes wild',
    body: (
      <>
        <p>Fit ordinary least squares on the training houses and look at the weights. Each weight says how much the predicted price changes (in ₹ lakh) when that feature moves by one spread.</p>
        <p>{`Size gets ${sg(OLS.w[0])} and its near-copy gets ${sg(OLS.w[5])}. The two have opposite signs and are far larger than any real effect: together they come to ${sg(OLS.w[0] + OLS.w[5])}, which is the true combined effect of size. The model has split one signal into a huge positive piece and a huge negative piece that cancel on the training houses. It can do that because two nearly identical columns give it a free direction to move along without changing the training fit.`}</p>
        <p>{`The cost shows on houses it has not seen: training error ${f2(OLS_S.train)} lakh, validation error ${f2(OLS_S.val)} lakh. For reference, always guessing the training average price gives ${f2(BASE_VAL)} on the same validation houses. A small change in the input (a slightly different copy of the size) now swings the prediction a lot. This is <b>high variance</b>, and it is the problem ridge solves.`}</p>
      </>
    ),
    stage: at(1, <OlsMovie />),
    takeaway: 'Correlated features give least squares huge opposite weights that fit the training houses and fail on new ones.',
  },
  {
    title: 'The penalty λ‖w‖²',
    body: (
      <>
        <p>Ridge changes what training minimises. Keep the squared error, and add a charge for the size of the weights:</p>
        <Tex block>{String.raw`\text{loss}(\mathbf{w}) = \sum_{i=1}^{n}\big(y_i - \hat y_i\big)^2 \;+\; \lambda \sum_{j}w_j^{2}`}</Tex>
        <p>λ (lambda) is the price of a large weight. λ = 0 is plain least squares; a huge λ pushes every weight to 0. The intercept is not penalised, otherwise the model could not even match the average price.</p>
        <p>{`The stage shows the simplest case, one weight (size on its own). Blue is the squared error, a bowl whose bottom is the least-squares weight ${f2(ONE_D.w1)}. Orange is the penalty λ·w², a bowl around 0. Their sum (red) has its bottom in between, at n·w / (n + λ) = ${f2(ONE_D.w1)} × ${N} / (${N} + λ). Press the pills: a bigger λ drags the red minimum further towards 0, but on this penalty it never lands exactly on 0.`}</p>
      </>
    ),
    stage: at(2, <PenaltyMovie kind="l2" />),
    takeaway: 'Loss = squared error + λ × Σw²: the minimum moves towards 0 as λ grows.',
  },
  {
    title: 'The closed form, and why it always works',
    body: (
      <>
        <p>Because the penalty is a square, the loss is still a smooth bowl and we can solve for the minimum directly. Set the gradient to zero:</p>
        <Tex block>{String.raw`\mathbf{w}_{\text{ridge}} = \big(X^{\top}X + \lambda I\big)^{-1}X^{\top}\mathbf{y}`}</Tex>
        <p>This is the normal equation of linear regression with λ added along the diagonal. Here X holds the six standardised features of the training houses and y the prices with their mean removed.</p>
        <p>{`Why the extra λI matters: XᵀX has six eigenvalues, ${EIG.values.map((v) => f2(v)).join(', ')}. The smallest, ${f2(EIG.values[5])}, belongs to the direction "size minus its copy": the data barely distinguishes the two columns along it, so least squares has almost no information there (its uncertainty grows like 1/${f2(EIG.values[5])}). The condition number (largest over smallest) is ${Math.round(COND)}. With two perfectly identical columns the smallest eigenvalue would be exactly 0 and XᵀX could not be inverted at all.`}</p>
        <p>{`Adding λ to the diagonal adds λ to every eigenvalue. With λ = ${f2(BEST_RIDGE.lam)} (chosen later by cross-validation) the smallest becomes ${f2(EIG.values[5] + BEST_RIDGE.lam)}, and the uncertainty along that direction drops from ${f1(1 / EIG.values[5])} to ${f2(1 / (EIG.values[5] + BEST_RIDGE.lam))}. Since every eigenvalue is at least λ > 0, XᵀX + λI is <b>always invertible</b>, even with more features than houses. This is why ridge is also called Tikhonov regularisation and is the standard cure for ill-conditioned least squares.`}</p>
      </>
    ),
    stage: at(3, <EigenMovie />),
    takeaway: 'w = (XᵀX + λI)⁻¹Xᵀy; the λI term lifts every eigenvalue above 0, so the inverse always exists.',
  },
  {
    title: 'The geometry: loss ovals meet a circle',
    body: (
      <>
        <p>There is a second, equivalent way to see ridge: minimise the squared error <b>subject to a budget</b> on the weights, Σw² ≤ t. Each λ corresponds to one budget t.</p>
        <p>{`To draw it in two dimensions we keep only the correlated pair, size and its copy. The blue ovals are sets of weights with the same training error; their centre (black dot) is the least-squares answer (${f1(PAIR_OLS[0])}, ${f1(PAIR_OLS[1])}). The ovals are long and thin because the two features are almost the same: many weight pairs with the same sum fit equally well. The orange circle is the weights ridge allows. The answer is the point where the growing circle first touches an oval (red dot).`}</p>
        <p>{`Press play: as the circle grows, the touching point slides from (0, 0) towards least squares. At the medium setting it lands at about (${f1(PAIR_MED.ridge[0])}, ${f1(PAIR_MED.ridge[1])}): both weights are positive and similar, the circle pulled the huge opposite pair back to a shared one. A circle has no corners, so the touch point is a generic spot where neither weight is exactly 0.`}</p>
      </>
    ),
    stage: at(4, <GeoMovie kind="ridge" />),
    takeaway: 'Ridge = least squares inside a circle: the answer is where the circle touches the loss ovals.',
  },
  {
    title: 'The coefficient path: everything shrinks, nothing hits 0',
    body: (
      <>
        <p>Now go back to all six features and let λ grow from small to large. The stage draws each weight as λ increases (horizontal axis, logarithmic, stronger penalty to the right).</p>
        <p>{`At the left, λ = ${f2(RIDGE_PATH[0].lam)}, the weights are the wild least-squares ones (size ${sg(RIDGE_PATH[0].w[0])}, copy ${sg(RIDGE_PATH[0].w[5])}). By λ = 1 they have already pulled together: size ${sg(pathAt(1).w[0])}, copy ${sg(pathAt(1).w[5])}. At λ = ${f1(pEnd.lam)} every weight is tiny, the smallest still ${pEnd.w.reduce((m, v) => Math.min(m, Math.abs(v)), Infinity).toExponential(1)} and not 0 ${RIDGE_NZ_ALL ? '(no weight is exactly 0 anywhere on the path)' : ''}.`}</p>
        <p>That smooth shrinking, with all features kept, is ridge's signature. If you want a model that drops features outright, the next lesson (lasso) does that with a different penalty.</p>
      </>
    ),
    stage: at(5, <PathMovie kind="ridge" />),
    takeaway: 'As λ grows all weights shrink smoothly; none becomes exactly 0.',
  },
  {
    title: 'The λ knob: training error up, validation error down, then up',
    body: (
      <>
        <p>Pick a value of λ and see the weights, with the least-squares weights marked as black ticks. Errors are RMSE in ₹ lakh.</p>
        <ul>
          <li>{`λ = 0 (least squares): training ${f2(k0.train)}, validation ${f2(k0.val)}.`}</li>
          <li>{`λ = ${k1.lam}: training ${f2(k1.train)}, validation ${f2(k1.val)}. The pair stops fighting (size ${sg(k1.w[0])}, copy ${sg(k1.w[5])}).`}</li>
          <li>{`λ = ${k2.lam}: training ${f2(k2.train)}, validation ${f2(k2.val)}.`}</li>
          <li>{`λ = ${k3.lam}: training ${f2(k3.train)}, validation ${f2(k3.val)}.`}</li>
          <li>{`λ = ${k4.lam}: training ${f2(k4.train)}, validation ${f2(k4.val)}: so much penalty that the model is nearly flat.`}</li>
        </ul>
        <p>Training error only ever rises with λ, because the penalty keeps the model from fitting the training houses as tightly. Validation error is U-shaped: too little penalty is unstable, too much throws away real signal. We want the bottom of the U, and we should find it without peeking at the test houses.</p>
      </>
    ),
    stage: at(6, <KnobMovie kind="ridge" />),
    takeaway: 'Training error rises with λ; validation error falls, then rises: pick the bottom.',
  },
  {
    title: 'Choosing λ by k-fold cross-validation',
    body: (
      <>
        <p>{`With only ${VA.length} validation houses one score is noisy. Cross-validation uses the training houses more cleverly: split them into 4 folds of 4 houses, train on 3 folds, score on the fourth, rotate, and average the 4 scores. Do that for each λ on a grid.`}</p>
        <p>{`The curve on the stage has a clear minimum: λ = ${f2(BEST_RIDGE.lam)} with cross-validation error ${f2(BEST_RIDGE.mean)} (± ${f2(BEST_RIDGE.se)} across folds). The one-standard-error rule picks the largest λ whose error is within one standard error of that best, here λ = ${f1(SE1_RIDGE.lam)} (green): a slightly simpler model that is statistically as good.`}</p>
        <p>{`Refit on all ${N} training houses with λ = ${f2(BEST_RIDGE.lam)}: validation error ${f2(S_RIDGE.val)} and test error ${f2(S_RIDGE.test)}, against ${f2(OLS_S.val)} and ${f2(OLS_S.test)} for plain least squares. In scikit-learn this is RidgeCV, which also has a fast leave-one-out mode.`}</p>
      </>
    ),
    stage: at(7, <CvMovie kind="ridge" />),
    takeaway: 'Cross-validate λ on a log grid; refit on all training data with the best value.',
  },
  {
    title: 'Why you must scale the features first',
    body: (
      <>
        <p>The penalty adds up squared weights as if all weights were measured in the same unit. They are not: a weight on size is "per m²", a weight on bedrooms is "per bedroom". A feature measured in small units needs a large weight to have an effect, so the penalty punishes it harder for exactly the same usefulness.</p>
        <p>{`The stage runs ridge with λ = ${SCALE.lam} twice. Orange is on raw units: the size weight (spread ${f1(SCALE.sdFeat[0])}) is lightly punished and stays near ${sg(SCALE.raw[0])}, but bedrooms (spread ${f2(SCALE.sdFeat[1])}) is crushed from ${sg(SCALE.ols[1])} to ${sg(SCALE.raw[1])}, and the size copy keeps ${sg(SCALE.raw[5])}: the huge pair is hardly touched. Blue is on standardised features, where every weight is on the same footing and the pair is pulled together (${sg(SCALE.std[0])}, ${sg(SCALE.std[5])}). Test error: ${f2(SCALE.testStd)} standardised, ${f2(SCALE.testRaw)} raw.`}</p>
        <p>Rule: standardise with the training statistics (and apply the same numbers to validation and test), then fit ridge. In scikit-learn, put StandardScaler and Ridge in one Pipeline so the scaler is also fitted inside each cross-validation fold.</p>
      </>
    ),
    stage: at(8, <ScaleMovie />),
    takeaway: 'Standardise first, or the penalty depends on units instead of usefulness.',
  },
  {
    title: 'Bias and variance: what ridge trades',
    body: (
      <>
        <p>{`To see the trade, refit the model 60 times, each time on a different resample of the ${N} training houses, and compare predictions on the 8 validation and test houses. Two numbers: variance is how much the 60 predictions disagree with each other; bias² is how far their average is from the real price (it includes the noise nobody can predict).`}</p>
        <ul>
          <li>{`λ = 0: variance ${f1(BV[0].variance)}, bias² ${f1(BV[0].bias2)}. The refits disagree wildly.`}</li>
          <li>{`λ = ${bvBest.lam}: variance ${f1(bvBest.variance)}, bias² ${f1(bvBest.bias2)}. Total ${f1(bvBest.total)} against ${f1(BV[0].total)} with no penalty: the lowest of the grid.`}</li>
          <li>{`λ = ${bvLast.lam}: variance ${f1(bvLast.variance)}, bias² ${f1(bvLast.bias2)}. Almost no disagreement, but every refit is wrong in the same way.`}</li>
        </ul>
        <p>That is the whole idea of regularisation: accept a little systematic error (bias) to remove a lot of sensitivity to which houses happened to be in the training set (variance). The sum, not either part alone, decides the best λ.</p>
      </>
    ),
    stage: at(9, <BiasVarMovie />),
    takeaway: 'Bigger λ lowers variance and raises bias; the best λ minimises their sum.',
  },
  {
    title: 'Check on unseen houses, and interview questions',
    body: (
      <>
        <p>{`Final check with λ = ${f2(BEST_RIDGE.lam)}: the weights are ${FEATS.map((n, j) => `${n} ${sg(M_RIDGE.w[j])}`).join(', ')}. Size and its copy now share the credit (${sg(M_RIDGE.w[0])} and ${sg(M_RIDGE.w[5])}) instead of cancelling. Errors in ₹ lakh: validation ${f2(S_RIDGE.val)} (least squares ${f2(OLS_S.val)}), test ${f2(S_RIDGE.test)} (least squares ${f2(OLS_S.test)}). The weights are stable and the predictions better, on houses the model never saw.`}</p>
        <dl className="lsn-qa"><dt>Does ridge select features?</dt><dd>No. It shrinks all weights but keeps every feature; use lasso or elastic net if you need zeros.</dd></dl>
        <dl className="lsn-qa"><dt>Why is the intercept not penalised?</dt><dd>It only sets the average level of the prediction. Penalising it would make the model depend on the unit of the target.</dd></dl>
        <dl className="lsn-qa"><dt>What happens with more features than houses?</dt><dd>Least squares has no unique answer. Ridge always does, because XᵀX + λI is invertible.</dd></dl>
        <dl className="lsn-qa"><dt>Ridge vs. a Gaussian prior?</dt><dd>Ridge is the maximum a posteriori answer when each weight has a zero-centred normal prior; λ is the noise variance divided by the prior variance.</dd></dl>
        <dl className="lsn-qa"><dt>How do I choose λ?</dt><dd>Cross-validate on a log grid on the training data, and look at the test set once at the end.</dd></dl>
      </>
    ),
    stage: at(10, <KnobMovie kind="ridge" />),
    takeaway: 'Ridge: stable weights and better unseen-data error; standardise, cross-validate λ, keep all features.',
  },
];

export default function LcRidgeRegression({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
