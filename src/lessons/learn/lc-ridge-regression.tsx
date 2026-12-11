import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { RIDGE_BEST } from '../three/learn/ml1Math';
import { f3 } from '../three/learn/ml1Plot';
import { RIDGE_FITS, RidgeFitMovie, RidgeSweepMovie } from '../three/learn/RidgeScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [F0, F1, F2, F3] = RIDGE_FITS;

const STEPS: LessonStep[] = [
  {
    title: 'Why least squares becomes unstable',
    body: (
      <>
        <p className="lsn-definition"><b>Ridge regression</b> is linear regression with an L2 penalty: it minimizes squared error plus λ times the sum of squared weights, shrinking weights toward zero to reduce variance and handle correlated features.</p>
        <p>Least squares solves <Tex>{String.raw`X^\top X\,\mathbf{w} = X^\top\mathbf{y}`}</Tex>. When features are many or nearly collinear, XᵀX has tiny eigenvalues; inverting it multiplies noise along those directions by huge factors.</p>
        <p>{`The stage fits a degree-9 polynomial (10 weights) to just 12 noisy points. With no penalty it passes almost through every point (train RMSE ${f3(F0.train)}) but swings wildly between them: test RMSE ${f3(F0.test)} and weight norm ‖w‖ ≈ ${F0.norm.toFixed(0)}.`}</p>
        <p>Huge, alternating-sign weights are the signature: positive and negative terms cancel on the training points and explode elsewhere.</p>
      </>
    ),
    stage: <RidgeFitMovie start={0} />,
    takeaway: 'Near-singular XᵀX → huge, cancelling weights → wild predictions.',
  },
  {
    title: 'Penalising large weights',
    body: (
      <>
        <p>Ridge adds the squared size of the weights to the cost:</p>
        <Tex block>{String.raw`J(\mathbf{w}) = \lVert \mathbf{y} - X\mathbf{w}\rVert^2 + \lambda\lVert\mathbf{w}\rVert_2^2`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#ea580c')}><b>λ = 0</b>Plain least squares.</li>
          <li style={def('#2563eb')}><b>λ → ∞</b>All weights pushed to 0; the model predicts the mean.</li>
          <li style={def('#64748b')}><b>Bias is not penalised</b>Shrinking the intercept would just shift every prediction.</li>
        </ul>
        <p>{`Switch λ on the stage: ‖w‖ falls from ${F0.norm.toFixed(0)} to ${F1.norm.toFixed(1)} at λ = 1e-4, ${F2.norm.toFixed(2)} at 1e-2 and ${F3.norm.toFixed(2)} at λ = 1.`}</p>
        <p>Standardise features first: the penalty treats all weights alike, so their scales must be comparable.</p>
      </>
    ),
    stage: <RidgeFitMovie start={1} />,
    takeaway: 'Ridge = least squares + λ‖w‖²; standardise first; leave the bias out.',
  },
  {
    title: 'The gradient and the closed form',
    body: (
      <>
        <p>The gradient gains one term, which pulls every weight towards zero in proportion to its size (weight decay):</p>
        <Tex block>{String.raw`\nabla J = -2X^\top(\mathbf{y} - X\mathbf{w}) + 2\lambda\mathbf{w}`}</Tex>
        <p>Setting it to zero still has a closed form, and it always exists for λ &gt; 0:</p>
        <Tex block>{String.raw`\mathbf{w}_{\text{ridge}} = (X^\top X + \lambda I)^{-1}X^\top\mathbf{y}`}</Tex>
        <p>Adding λ to the diagonal lifts every eigenvalue by λ, so the matrix is invertible even with collinear or more features than samples.</p>
      </>
    ),
    stage: <RidgeFitMovie start={2} />,
    takeaway: 'w = (XᵀX + λI)⁻¹Xᵀy: always invertible for λ > 0.',
  },
  {
    title: 'What ridge does to each direction',
    body: (
      <>
        <p>Write X with its SVD, <Tex>{String.raw`X = U D V^\top`}</Tex>. Ridge's fitted values become:</p>
        <Tex block>{String.raw`\hat{\mathbf{y}} = \sum_j \mathbf{u}_j \,\frac{d_j^2}{d_j^2 + \lambda}\,\mathbf{u}_j^\top \mathbf{y}`}</Tex>
        <p>Directions with large singular value d (well supported by the data) keep almost all of their fit; directions with small d (where the data barely varies, mostly noise) are shrunk hard. Ridge shrinks smoothly and never sets a weight exactly to zero; that is lasso's job.</p>
      </>
    ),
    stage: <RidgeFitMovie start={2} />,
    takeaway: 'Shrink factor d²/(d²+λ): weak directions shrink most, nothing hits zero.',
  },
  {
    title: 'Trading bias for variance, and choosing λ',
    body: (
      <>
        <p>A larger λ adds bias (the fit can no longer follow the data exactly) and removes variance (it no longer chases the noise). Test error is the sum, so it dips in the middle.</p>
        <p>{`The stage re-solves ridge for 41 values of λ. Train RMSE only rises; test RMSE bottoms at ${f3(RIDGE_BEST.test)} near λ = 1e${RIDGE_BEST.l10}, against ${f3(F0.test)} with no penalty and ${f3(F3.test)} at λ = 1 (underfit: train ${f3(F3.train)}).`}</p>
        <p>In practice choose λ by cross-validation on a log grid (<code>RidgeCV(alphas=np.logspace(-6, 3, 50))</code>), never by looking at test error.</p>
      </>
    ),
    stage: <RidgeSweepMovie />,
    takeaway: 'Test error is U-shaped in λ; pick λ by cross-validation on a log grid.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Write the ridge solution.</dt><dd>w = (XᵀX + λI)⁻¹Xᵀy.</dd></dl>
        <dl className="lsn-qa"><dt>Why does ridge help with multicollinearity?</dt><dd>It adds λ to every eigenvalue of XᵀX, so the inverse no longer amplifies noise along near-zero directions.</dd></dl>
        <dl className="lsn-qa"><dt>Does ridge do feature selection?</dt><dd>No. Weights shrink towards zero but never reach it; lasso's L1 penalty gives exact zeros.</dd></dl>
        <dl className="lsn-qa"><dt>Why standardise before ridge?</dt><dd>The penalty is scale-dependent: a feature in millimetres needs a bigger weight than in metres and would be punished more.</dd></dl>
        <dl className="lsn-qa"><dt>Ridge as a Bayesian model?</dt><dd>It is the MAP estimate with a Gaussian prior on the weights; λ = noise variance / prior variance.</dd></dl>
      </>
    ),
    stage: <RidgeSweepMovie />,
    takeaway: 'L2 penalty, closed form, per-direction shrink, U-shaped test error, CV for λ.',
  },
];

export default function LcRidgeRegression({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
