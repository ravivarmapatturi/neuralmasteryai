import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CdMovie, CompareMovie, CvMovie, DataMovie, GeoMovie, KnobMovie, LimitsMovie, PathMovie, PenaltyMovie } from '../three/learn/RegularizeStory';
import {
  BEST_LASSO, CD, CD_LAM, CORR_NOISE, CORR_PAIR, DROP_ORDER, EXIT, FEATS, LAM_MAX, LASSO_KNOB, M_LASSO, NLP, OLS_S, ONE_D, PAIR_BOOT, PAIR_MED,
  PAIR_OLS, S_LASSO, SE1_LASSO, TE, TR, VA,
} from '../three/learn/regularizeStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const sg = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`;
const FLOW = ['The data', 'The L1 penalty', 'Diamond geometry', 'Coordinate descent', 'The path', 'Feature selection', 'Choosing λ', 'Limits', 'Check and Q&A'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Lasso regression flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const list = (idx: number[]) => idx.map((j) => FEATS[j]).join(', ');
const kept = FEATS.map((_, j) => j).filter((j) => Math.abs(M_LASSO.w[j]) > 1e-9);
const gone = FEATS.map((_, j) => j).filter((j) => Math.abs(M_LASSO.w[j]) <= 1e-9);
const noiseRank = DROP_ORDER.indexOf(4) + 1;
const ord = (k: number) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][k - 1];
const s0 = CD.steps;
const zeroAt = (w: number[]) => w.findIndex((v) => Math.abs(v) < 1e-9);
const [kA, kB, kC, kD] = LASSO_KNOB;

const STEPS: LessonStep[] = [
  {
    title: 'What lasso is, and the houses we use',
    body: (
      <>
        <p className="lsn-definition"><b>Lasso regression</b> (least absolute shrinkage and selection operator) is linear regression with an <b>L1 penalty</b>: it minimises the squared error plus λ times the sum of the absolute values of the weights. Unlike ridge, the L1 penalty can set weights to <b>exactly zero</b>, so lasso fits the model and selects features in one step.</p>
        <p><b>In plain words:</b> every feature has to earn its place. A feature whose usefulness is smaller than the price λ gets weight 0 and disappears from the model.</p>
        <p>{`Same houses and features as the ridge lesson: ${TR.length} training, ${VA.length} validation and ${TE.length} test houses, with size, bedrooms, bathrooms, age, a street number (no real link to price) and a second listing of the size (correlation with size ${f3(CORR_PAIR)}). Features are standardised with training statistics, because the penalty compares weights directly.`}</p>
      </>
    ),
    stage: at(0, <DataMovie />),
    takeaway: 'Lasso = squared error + λ × Σ|w|: fits and selects features at the same time.',
  },
  {
    title: 'The penalty λ‖w‖₁ and why it can reach exactly 0',
    body: (
      <>
        <p>Lasso minimises, for standardised features,</p>
        <Tex block>{String.raw`\frac{1}{2n}\sum_{i=1}^{n}\big(y_i - \hat y_i\big)^2 \;+\; \lambda \sum_{j}\lvert w_j\rvert`}</Tex>
        <p>Dividing by 2n only changes the scale of λ (the ridge lesson used the plain sum; one scale converts to the other by a factor n).</p>
        <p>{`Take one weight, size on its own. The squared error is a bowl with its bottom at ${f2(ONE_D.w1)}. The penalty λ·|w| is a V with a sharp point at 0. The red sum of the two stays smooth everywhere except at 0, where the V's corner can trap the minimum. Press the pills: for small λ the minimum moves to ${f2(ONE_D.w1)} − λ; once λ reaches ${f2(ONE_D.w1)} the slope of the penalty is steeper than the pull of the data, and the minimum sits at exactly 0. A squared penalty, whose slope vanishes at 0, never does this.`}</p>
        <Tex block>{String.raw`w^{*} = \operatorname{sign}(\rho)\,\max\big(0,\;|\rho| - \lambda\big)`}</Tex>
        <p>This rule is called <b>soft-thresholding</b>: shrink the pull ρ towards 0 by λ, and clip at 0.</p>
      </>
    ),
    stage: at(1, <PenaltyMovie kind="l1" />),
    takeaway: 'An |w| penalty has a corner at 0, so the minimum can land exactly on 0 (soft-thresholding).',
  },
  {
    title: 'The geometry: a diamond with corners',
    body: (
      <>
        <p>As with ridge, there is an equivalent budget view: minimise the squared error subject to |w₁| + |w₂| + … ≤ t. In two dimensions that region is a <b>diamond</b>, with its corners exactly on the axes.</p>
        <p>{`We again draw the correlated pair only, size and its copy. The blue ovals have equal training error, centred on the least-squares point (${f1(PAIR_OLS[0])}, ${f1(PAIR_OLS[1])}). The orange diamond is the weights lasso allows; the red dot is where the growing diamond first touches an oval. An oval is far more likely to meet a diamond at a corner than along a flat side, and at a corner one weight is exactly 0.`}</p>
        <p>{`At the medium setting the touch point is (${f1(PAIR_MED.lasso[0])}, ${f1(PAIR_MED.lasso[1])}): ${zeroAt(PAIR_MED.lasso) >= 0 ? `the weight on ${zeroAt(PAIR_MED.lasso) === 0 ? 'size' : 'the size copy'} is exactly 0 and the other carries the whole effect` : 'both weights are still non-zero at this strength'}. In higher dimensions the diamond becomes a polyhedron with many corners and edges on the axes, which is why lasso zeroes out whole groups of features. Pick the weak penalty and the strong penalty to watch the corner appear and move.`}</p>
      </>
    ),
    stage: at(2, <GeoMovie kind="lasso" />),
    takeaway: 'Lasso = least squares inside a diamond; the solution usually sits at a corner, where a weight is 0.',
  },
  {
    title: 'Coordinate descent: one weight at a time',
    body: (
      <>
        <p>{`Lasso has no closed form, but it has a very simple algorithm. Keep every weight fixed except one; for that one, compute its pull ρ (how far the data would move it, given the other weights), and set it with the soft-thresholding rule. Then go to the next weight. One pass over all six weights is a sweep; repeat sweeps until nothing changes. Here λ = ${f2(CD_LAM)}, all weights start at 0.`}</p>
        <p>{`These are the real first steps. ${FEATS[s0[0].j]} is updated first: its pull is ${f2(s0[0].rho)}, above λ, so it jumps to ${f2(s0[0].after)}. Then ${FEATS[s0[1].j]}: pull ${f2(s0[1].rho)} → ${f2(s0[1].after)}. Then ${FEATS[s0[2].j]}: pull ${f2(s0[2].rho)}, which is inside the dead zone ±${f2(CD_LAM)}, so it stays exactly ${f2(s0[2].after)}. The purple curve on the right is the rule; the red band is the dead zone.`}</p>
        <p>{`After three sweeps the weights are still moving: size and its copy keep handing the credit to each other, because they carry nearly the same information. The solver needs ${CD.sweeps} sweeps to settle, and the final answer drops ${list(FEATS.map((_, j) => j).filter((j) => Math.abs(CD.final[j]) < 1e-9))} and keeps ${list(FEATS.map((_, j) => j).filter((j) => Math.abs(CD.final[j]) >= 1e-9))}. Libraries use this algorithm with tricks (warm starts, active sets) to be fast.`}</p>
      </>
    ),
    stage: at(3, <CdMovie />),
    takeaway: 'Coordinate descent: update one weight with soft-thresholding, cycle until nothing moves.',
  },
  {
    title: 'The lasso path: features leave one by one',
    body: (
      <>
        <p>{`Let λ grow from tiny to ${f1(LAM_MAX)} (the value at which every weight is 0). The stage draws all six weights; a dot marks the λ at which each one reaches 0 and stays there.`}</p>
        <p>{`The order in which features leave is a ranking of how much the model needs them. From the real path: ${DROP_ORDER.map((j) => `${FEATS[j]} (leaves at λ = ${f2(EXIT[j])})`).join(', ')}.`}</p>
        <p>{`Two lessons. The near-duplicate leaves ${ord(DROP_ORDER.indexOf(0) + 1)} and its twin, ${FEATS[5]}, leaves ${ord(DROP_ORDER.indexOf(5) + 1)}: lasso did not keep both, it kept one (here the copy, not the original). The noise column, street number, leaves ${ord(noiseRank)}, not first: with only ${TR.length} training houses a random column can look slightly related to price by luck (its correlation with price here is ${f2(CORR_NOISE)}), and lasso is only as good as the evidence it sees. Bigger data or a cross-validated λ is the defence.`}</p>
      </>
    ),
    stage: at(4, <PathMovie kind="lasso" />),
    takeaway: 'As λ grows, weights hit exactly 0 one by one; the order ranks the features.',
  },
  {
    title: 'Feature selection in action',
    body: (
      <>
        <p>Choose a λ and watch the model get sparser. Black ticks are the least-squares weights; errors are RMSE in ₹ lakh.</p>
        <ul>
          <li>{`λ = ${kA.lam}: ${kA.nz} features kept, validation ${f2(kA.val)} (least squares ${f2(OLS_S.val)}).`}</li>
          <li>{`λ = ${kB.lam}: ${kB.nz} kept, validation ${f2(kB.val)}.`}</li>
          <li>{`λ = ${f2(kC.lam)} (the value cross-validation picks next): ${kC.nz} kept, validation ${f2(kC.val)}.`}</li>
          <li>{`λ = ${kD.lam}: ${kD.nz} kept, validation ${f2(kD.val)}.`}</li>
        </ul>
        <p>{`A sparse model is easier to explain, cheaper to run and has fewer places to overfit. The price is that selection depends on λ: drop too much and real signal goes too.`}</p>
      </>
    ),
    stage: at(5, <KnobMovie kind="lasso" />),
    takeaway: 'Larger λ → fewer features; the sparsity is the point, but it must be tuned.',
  },
  {
    title: 'Choosing λ by cross-validation',
    body: (
      <>
        <p>As for ridge, split the training houses into 4 folds, train on 3, score on 1, rotate, average. Scan λ on a logarithmic grid from tiny to the all-zero value.</p>
        <p>{`The best is λ = ${f2(BEST_LASSO.lam)} with cross-validation error ${f2(BEST_LASSO.mean)} (± ${f2(BEST_LASSO.se)}). The one-standard-error rule would pick the larger λ = ${f2(SE1_LASSO.lam)}: a sparser model that is statistically as good. Refit on all training houses: ${S_LASSO.nz} weights are non-zero (${list(kept)}), ${list(gone)} ${gone.length === 1 ? 'is' : 'are'} exactly 0, validation error ${f2(S_LASSO.val)}, test error ${f2(S_LASSO.test)}; plain least squares gave ${f2(OLS_S.val)} and ${f2(OLS_S.test)}.`}</p>
        <p>In scikit-learn this is LassoCV. Standardise inside the same pipeline so each fold is scaled on its own training part.</p>
      </>
    ),
    stage: at(6, <CvMovie kind="lasso" />),
    takeaway: 'Cross-validate λ; the best value gives a sparse model with lower unseen-data error.',
  },
  {
    title: 'Limits of lasso: correlated features and too few houses',
    body: (
      <>
        <p>Lasso has two well-known weak spots; the stage shows both with real refits.</p>
        <ol className="lsn-steps">
          <li><b>It picks one of a correlated group, almost arbitrarily.</b> {`On size and its copy, with the same penalty on ${PAIR_BOOT.B} resamples of the training houses, lasso kept only size in ${PAIR_BOOT.cnt.lasso.size}, only the copy in ${PAIR_BOOT.cnt.lasso.copy}, and both in ${PAIR_BOOT.cnt.lasso.both}. Which one survives depends on tiny differences in the sample, so the chosen features are not a stable story about the world.`}</li>
          <li><b>With fewer houses than features it keeps at most as many features as houses.</b> {`Using only ${NLP.n} training houses for the six features, lasso keeps ${NLP.nz} non-zero weights (never more than ${NLP.n}), while elastic net keeps ${NLP.nzE}.`}</li>
        </ol>
        <p>Also, lasso shrinks the weights it keeps (they are biased towards 0); a common fix is to refit ordinary least squares on only the selected features. The remedy for the first two problems is the elastic net, next lesson.</p>
      </>
    ),
    stage: at(7, <LimitsMovie start="group" />),
    takeaway: 'Lasso picks arbitrarily among correlated features and keeps at most n features when n < p.',
  },
  {
    title: 'Check on unseen houses, and interview questions',
    body: (
      <>
        <p>{`Final lasso at λ = ${f2(BEST_LASSO.lam)}: ${FEATS.map((n, j) => `${n} ${Math.abs(M_LASSO.w[j]) < 1e-9 ? '0' : sg(M_LASSO.w[j])}`).join(', ')}. Validation ${f2(S_LASSO.val)}, test ${f2(S_LASSO.test)} (least squares: ${f2(OLS_S.val)} and ${f2(OLS_S.test)}), using ${S_LASSO.nz} of 6 features. The stage shows it next to ridge and elastic net.`}</p>
        <dl className="lsn-qa"><dt>Why does L1 give zeros and L2 not?</dt><dd>The L1 ball has corners on the axes, and the L1 penalty keeps a constant slope at 0, so the minimum can sit there. The L2 penalty's slope vanishes at 0.</dd></dl>
        <dl className="lsn-qa"><dt>When is lasso a bad choice?</dt><dd>With strongly correlated features (it picks one arbitrarily) and when n &lt; p (it keeps at most n features). Elastic net handles both.</dd></dl>
        <dl className="lsn-qa"><dt>Do I need to scale features?</dt><dd>Yes. The penalty compares weights directly, so features must share a scale.</dd></dl>
        <dl className="lsn-qa"><dt>What is the Bayesian view?</dt><dd>Lasso is the most probable weights under a Laplace (double-exponential) prior, which has a sharp peak at 0.</dd></dl>
        <dl className="lsn-qa"><dt>Is the solution unique?</dt><dd>The loss is convex, so there is always a best value, but with exactly duplicated features many weight pairs tie.</dd></dl>
      </>
    ),
    stage: at(8, <CompareMovie />),
    takeaway: 'Lasso: sparse, interpretable models; watch out for correlated groups and n < p.',
  },
];

export default function LcLassoRegression({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
