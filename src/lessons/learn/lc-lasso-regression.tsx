import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ENTER, LassoPathMovie, ThresholdMovie } from '../three/learn/LassoScenes';
import { LASSO_LMAX, LASSO_PATH } from '../three/learn/ml1Math';
import { f2 } from '../three/learn/ml1Plot';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const MID = LASSO_PATH[30], END = LASSO_PATH.at(-1)!;
const ws = (w: number[]) => w.map(f2).join(', ');

const STEPS: LessonStep[] = [
  {
    title: 'What lasso is',
    body: (
      <>
        <p className="lsn-definition"><b>Lasso regression</b> is linear regression with an L1 penalty: it minimizes squared error plus λ times the sum of absolute weights, which drives some weights exactly to zero and so performs feature selection.</p>
        <p>Lasso (Tibshirani, 1996) is least squares with an L1 penalty, the sum of absolute weights:</p>
        <Tex block>{String.raw`\min_{\mathbf{w}}\; \frac{1}{2n}\lVert\mathbf{y} - X\mathbf{w}\rVert^2 + \lambda\lVert\mathbf{w}\rVert_1, \qquad \lVert\mathbf{w}\rVert_1 = \sum_j |w_j|`}</Tex>
        <p>The change from ridge looks tiny, |w| instead of w², but the result is different in kind: lasso sets many weights <b>exactly to zero</b>, so it fits and selects features in one step.</p>
        <p>The toy on the stage: 60 samples, 6 standardised features, true weights 3, −2, 1.5 and three zeros.</p>
      </>
    ),
    stage: <LassoPathMovie />,
    takeaway: 'Lasso = least squares + λ·Σ|w|; it gives sparse weights.',
  },
  {
    title: 'One feature: lasso, ridge and best subset',
    body: (
      <>
        <p>With one standardised feature, each method maps the least-squares coefficient z to a new weight in closed form:</p>
        <ul className="lsn-defs">
          <li style={def('#ea580c')}><b>Lasso</b>Soft thresholding: <Tex>{String.raw`S(z,\lambda) = \operatorname{sign}(z)\max(|z|-\lambda, 0)`}</Tex>.</li>
          <li style={def('#2563eb')}><b>Ridge</b>Proportional shrink <Tex>{String.raw`z/(1+\lambda)`}</Tex>: never zero.</li>
          <li style={def('#7c3aed')}><b>Best subset</b>Hard thresholding: keep z untouched or drop it.</li>
        </ul>
        <p>{`At λ = 1, a coefficient of 0.6 becomes ${f2(0)} under lasso, ${f2(0.6 / 2)} under ridge, and 0 under best subset (√2 ≈ 1.41 > 0.6). Switch the pills and watch the flat zero band grow.`}</p>
      </>
    ),
    stage: <ThresholdMovie />,
    takeaway: 'Lasso = soft threshold (shift then clip), ridge = scale, best subset = keep or kill.',
  },
  {
    title: 'Why exact zeros',
    body: (
      <>
        <p>Two views of the same fact:</p>
        <ol className="lsn-steps">
          <li><b>Geometry</b>: the L1 ball is a diamond with corners on the axes. The elliptical least-squares contours usually touch it first at a corner, where some weights are 0. The L2 ball is round and has no corners.</li>
          <li><b>Calculus</b>: near zero the L1 penalty has slope ±λ no matter how small w is, so a weight whose data-gradient is weaker than λ is pinned at 0. The L2 penalty's slope 2λw vanishes at 0 and never pins anything.</li>
        </ol>
      </>
    ),
    stage: <ThresholdMovie />,
    takeaway: 'Corners of the L1 diamond, constant slope λ at zero: both give exact zeros.',
  },
  {
    title: 'The optimality condition and the solver',
    body: (
      <>
        <p>|w| has no derivative at 0, so the condition uses the subgradient: for every feature j,</p>
        <Tex block>{String.raw`\tfrac{1}{n}\,\mathbf{x}_j^\top(\mathbf{y}-X\mathbf{w}) = \lambda\operatorname{sign}(w_j)\ \text{ if } w_j \neq 0, \qquad \big|\tfrac{1}{n}\mathbf{x}_j^\top(\mathbf{y}-X\mathbf{w})\big| \le \lambda\ \text{ if } w_j = 0`}</Tex>
        <p><b>Coordinate descent</b> solves it: cycle through the features, and set each weight to the one-feature soft-threshold solution on its partial residual, keeping the others fixed. The stage runs exactly this for 61 values of λ, each warm-started from the previous answer.</p>
        <p>{`For λ ≥ λmax = max |xⱼᵀy|/n = ${f2(LASSO_LMAX)}, every weight is zero.`}</p>
      </>
    ),
    stage: <LassoPathMovie />,
    takeaway: 'Coordinate descent: soft-threshold one weight at a time; all zero above λmax.',
  },
  {
    title: 'Watching features enter, and the shrinkage bias',
    body: (
      <>
        <p>{`As λ falls, features enter one at a time: x1 at λ ≈ ${f2(ENTER[0])}, x2 at ${f2(ENTER[1])}, x3 at ${f2(ENTER[2])}. The noise feature x4 sneaks in at ${f2(ENTER[3])} and x5 at ${f2(ENTER[4])}; x6 stays at zero across the whole path.`}</p>
        <p>{`At λ = ${f2(MID.lam)} the weights are ${ws(MID.w)}: the three real features found, the true ones shrunk slightly towards zero. At the smallest λ they are ${ws(END.w)}, close to least squares, and two small noise weights have appeared.`}</p>
        <p>That shrinkage of the kept weights is lasso's bias. A common fix is the <b>relaxed lasso</b>: use lasso to pick features, then refit plain least squares on those. Choose λ by cross-validation (<code>LassoCV</code>); the "1-SE rule" picks the sparsest model within one standard error of the best.</p>
      </>
    ),
    stage: <LassoPathMovie />,
    takeaway: 'Strong features enter first; kept weights are biased towards 0; pick λ by CV.',
  },
  {
    title: 'Lasso or ridge?',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#ea580c')}><b>Lasso</b>When you believe only a few features matter and want a readable, sparse model.</li>
          <li style={def('#2563eb')}><b>Ridge</b>When many features each contribute a little; usually better prediction then.</li>
          <li style={def('#16a34a')}><b>Correlated groups</b>Lasso picks one of a group somewhat arbitrarily and can flip between runs; elastic net (next lesson) fixes this.</li>
        </ul>
        <p>Lasso also selects at most n features when there are more features than samples.</p>
      </>
    ),
    stage: <ThresholdMovie />,
    takeaway: 'Few real features → lasso; many small effects → ridge; correlated groups → elastic net.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does L1 give sparse solutions and L2 does not?</dt><dd>L1's slope at zero stays λ, so weak weights are pinned at 0 (diamond corners); L2's slope 2λw vanishes at 0.</dd></dl>
        <dl className="lsn-qa"><dt>Write the soft-threshold operator.</dt><dd>S(z, λ) = sign(z)·max(|z| − λ, 0).</dd></dl>
        <dl className="lsn-qa"><dt>How is lasso solved without a gradient at 0?</dt><dd>Coordinate descent with soft thresholding (or proximal gradient / LARS), using the subgradient optimality condition.</dd></dl>
        <dl className="lsn-qa"><dt>What happens with two highly correlated features?</dt><dd>Lasso tends to keep one and drop the other, arbitrarily; elastic net shares the weight.</dd></dl>
        <dl className="lsn-qa"><dt>Above what λ is every weight zero?</dt><dd>λmax = maxⱼ |xⱼᵀy| / n (with the 1/2n loss scaling).</dd></dl>
      </>
    ),
    stage: <LassoPathMovie />,
    takeaway: 'L1, soft threshold, coordinate descent, path, λmax, bias, vs ridge.',
  },
];

export default function LcLassoRegression({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
