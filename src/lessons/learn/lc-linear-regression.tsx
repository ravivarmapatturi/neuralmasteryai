import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AssumptionsMovie, LinRegStoryMovie, NormalEqMovie, PlaneMovie, TypesMovie } from '../three/learn/LinRegStory';
import { EPOCHS, LCHECK, LERR, LNORMAL, lpoly, LFINAL, LFIT, LFIT2, LGD, LR, LTEST, LTRAIN, LVAL, NEW_PRED, NEW_SIZE } from '../three/learn/linregData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const FLOW = ['The data', 'Split', 'Houses → points', 'Normal equation', 'Gradient descent', 'Error (MSE)', 'Predict & check', 'Types', 'More features', 'Assumptions'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Linear regression flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const trainRmse = Math.sqrt(LERR.trainMse);

const STEPS: LessonStep[] = [
  {
    title: 'What linear regression is',
    body: (
      <>
        <p className="lsn-definition"><b>Linear regression</b> predicts a number (the <b>target</b>, here a house price) as a weighted sum of input <b>features</b> plus a constant: ŷ = w·x + b. Training chooses the <b>weight</b> w and <b>bias</b> b that make the predictions as close as possible to the real prices, usually by minimising the <b>mean squared error</b>.</p>
        <p><b>In plain words:</b> draw the straight line that passes as close as possible to all the houses, then read prices for new houses off that line.</p>
        <p>{`Our data: 24 houses, each with a size (m²) and a sale price (₹ lakh). Real prices are not a perfect line of size: two houses of similar size can differ by ₹10 lakh or more because of location, age or condition. That scatter is why the model will make errors, and why we measure them.`}</p>
      </>
    ),
    stage: at(0, <LinRegStoryMovie phase={0} />),
    takeaway: 'Linear regression: ŷ = w·x + b, fitted to make predictions close to the real targets.',
  },
  {
    title: 'Split the houses before training',
    body: (
      <>
        <p>{`Before learning anything, the houses are split into three groups: ${LTRAIN.length} for training (the model learns from these), ${LVAL.length} for validation (to compare choices like extra features) and ${LTEST.length} for test (looked at once, at the very end).`}</p>
        <p>The reason: a model can fit the houses it has seen very well and still fail on new ones. The only honest measure of how it will do on new houses is to score it on houses it never trained on.</p>
      </>
    ),
    stage: at(1, <LinRegStoryMovie phase={1} />),
    takeaway: 'Train on one part, choose with validation, report on test.',
  },
  {
    title: 'Houses become points',
    body: (
      <>
        <p>To learn, the model needs numbers, not houses. Each training house becomes one point on a plot: its size along the horizontal axis (the <b>feature</b> x) and its price up the vertical axis (the <b>target</b> y). The validation and test houses wait on the side: the model must not see them.</p>
        <p>The cloud of points slopes upward, bigger houses cost more, but it is not a perfect line. The job of training is to find the one straight line that runs through the middle of this cloud.</p>
      </>
    ),
    stage: at(2, <LinRegStoryMovie phase={2} />),
    takeaway: 'Each example becomes a point (feature, target).',
  },
  {
    title: 'The normal equation: solve for the best line directly',
    body: (
      <>
        <p>Before learning step by step, notice that this problem has an exact answer. Stack the training houses into a matrix <b>X</b>, one row per house, with a column of 1s (for the bias) and a column of sizes, and the prices into a vector <b>y</b>. With θ = [b, w], all predictions at once are Xθ, and</p>
        <Tex block>{String.raw`	ext{MSE}(	heta) = 	frac{1}{n}\,\lVert y - X	heta Vert^2`}</Tex>
        <p>The MSE is a bowl, so its minimum is where the gradient is zero:</p>
        <Tex block>{String.raw`
abla_	heta 	ext{MSE} = -	frac{2}{n}\,X^	op (y - X	heta) = 0 \;\Rightarrow\; X^	op X\,	heta = X^	op y \;\Rightarrow\; 	heta = (X^	op X)^{-1} X^	op y`}</Tex>
        <p><b>When does the inverse exist?</b> XᵀX is invertible exactly when the columns of X are linearly independent: no feature is a constant or an exact combination of others (no perfect multicollinearity), and there are at least as many houses as weights. {`For our 16 houses, XᵀX = [[${LNORMAL.XtX[0][0]}, ${LNORMAL.XtX[0][1]}], [${LNORMAL.XtX[1][0]}, ${LNORMAL.XtX[1][1]}]] with determinant ${LNORMAL.det.toLocaleString('en-US')}, not 0, so it can be inverted. The result is b = ${f2(LNORMAL.theta[0])}, w = ${LNORMAL.theta[1].toFixed(4)}.`}</p>
        <p>Why not always use it? Inverting XᵀX costs about d³ operations for d features and needs all the data in memory; with many features, huge datasets or nearly collinear features (an almost-singular XᵀX) gradient descent is used instead. In practice libraries solve it with a stable decomposition (QR or SVD) rather than an explicit inverse.</p>
      </>
    ),
    stage: at(3, <NormalEqMovie />),
    takeaway: 'θ = (XᵀX)⁻¹Xᵀy, valid when X has independent columns.',
  },
  {
    title: 'Training: adjust w and b, epoch by epoch',
    body: (
      <>
        <p>{`Training starts from a useless line (w = 0, b = 0: every house predicted at ₹0) and improves it with gradient descent. In each epoch the model predicts all ${LTRAIN.length} training prices, computes how the mean squared error would change if w or b moved a little (the gradient), and moves both a small step (learning rate ${LR}) in the direction that lowers the error:`}</p>
        <Tex block>{String.raw`w \leftarrow w - \eta\,\frac{\partial\,\text{MSE}}{\partial w},\qquad b \leftarrow b - \eta\,\frac{\partial\,\text{MSE}}{\partial b}`}</Tex>
        <p>{`Watch the red line swing into place and the error fall: MSE ${f1(LGD[0].mse)} at epoch 0, ${f1(LGD[5].mse)} at epoch 5, ${f1(LGD[10].mse)} at epoch 10 and ${f1(LFINAL.mse)} after ${EPOCHS} epochs. The final line, price = ${f3(LFINAL.w)} × size + ${f2(LFINAL.b)}, matches the exact least-squares answer (${f3(LFIT.w)} × size + ${f2(LFIT.b)}).`}</p>
      </>
    ),
    stage: at(4, <LinRegStoryMovie phase={3} />),
    takeaway: 'Gradient descent: each epoch nudges w and b downhill on the MSE.',
  },
  {
    title: 'Measure the error: residuals and MSE',
    body: (
      <>
        <p>After training, the arrows show each house's <b>residual</b>: the vertical gap from the line (the prediction ŷ) to the real price y. Green arrows: the house sold for more than predicted; orange: for less.</p>
        <Tex block>{String.raw`\text{MSE} = \frac{1}{n}\sum_{i=1}^{n}\left(y_i - \hat y_i\right)^2`}</Tex>
        <p>{`Square each residual (so misses above and below don't cancel, and big misses count more), then average: MSE = ${f1(LERR.trainMse)}. Its square root, RMSE = ₹${f1(trainRmse)} lakh, is in the original unit: a typical training house is about ₹${f1(trainRmse)} lakh off the line. That error is not a bug: it is the part of price that size alone cannot explain.`}</p>
      </>
    ),
    stage: at(5, <LinRegStoryMovie phase={4} />),
    takeaway: 'Residual = y − ŷ; MSE averages the squared residuals; RMSE is in price units.',
  },
  {
    title: 'Predict a new house, then check unseen houses',
    body: (
      <>
        <p>{`To predict, go up from the new house's size to the line and across to the price axis: a ${NEW_SIZE} m² house → ₹${f1(NEW_PRED)} lakh.`}</p>
        <p>{`Then the held-out houses are finally used. On the ${LVAL.length} validation houses the RMSE is ₹${f1(LERR.valRmse)} lakh and on the ${LTEST.length} test houses ₹${f1(LERR.testRmse)} lakh, close to the training RMSE of ₹${f1(trainRmse)} lakh: the line generalises, it did not just memorise the training houses.`}</p>
      </>
    ),
    stage: at(6, <LinRegStoryMovie phase={5} />),
    takeaway: 'Predict by reading off the line; trust it only after checking unseen data.',
  },
  {
    title: 'Types of linear regression',
    body: (
      <>
        <p>All of these are "linear" because the prediction is a weighted sum of features: linear in the <b>weights</b>, even when the features are not.</p>
        <ul>
          <li><b>Simple linear regression</b>: one feature, a straight line (everything so far).</li>
          <li><b>Multiple linear regression</b>: several features, a plane or hyperplane (next step).</li>
          <li><b>Polynomial regression</b>: add size², size³, … as extra features to fit curves. {`On our houses: degree 1 has validation RMSE ${lpoly(1).valRmse.toFixed(2)}, degree 3 ${lpoly(3).valRmse.toFixed(2)}, and degree 8 fits the training houses much better (${lpoly(8).trainRmse.toFixed(2)}) but new houses much worse (${lpoly(8).valRmse.toFixed(2)}).`} Switch the pills to see the curves.</li>
          <li><b>Ridge, Lasso and Elastic Net</b>: linear regression plus a penalty on large weights, which keeps high-degree or collinear models from going wild (their own lessons follow).</li>
        </ul>
      </>
    ),
    stage: at(7, <TypesMovie />),
    takeaway: 'Simple, multiple, polynomial, and regularized (ridge/lasso/elastic net) — all linear in the weights.',
  },
  {
    title: 'More features: size and bedrooms',
    body: (
      <>
        <p>With two features each house is a point in 3D (size, bedrooms, price), and the model is a <b>plane</b> instead of a line: a weighted sum of both features. Watch the plane tilt from flat into its best position; the sticks are the residuals, now measured from the plane.</p>
        <Tex block>{String.raw`\widehat{\text{price}} = w_1\cdot\text{size} + w_2\cdot\text{bedrooms} + b = \mathbf{w}^\top\mathbf{x} + b`}</Tex>
        <p>{`Fitted on the same ${LTRAIN.length} training houses: price = ${f3(LFIT2.wSize)} × size + ${f2(LFIT2.wBeds)} × bedrooms + ${f2(LFIT2.b)}. Validation RMSE is ₹${f1(LFIT2.valRmse)} lakh versus ₹${f1(LERR.valRmse)} lakh with size alone, so on validation the extra feature does not help, and we would keep the simpler model. With only ${LVAL.length} validation houses one score is noisy, which is why real projects use more data or cross-validation.`}</p>
        <p>Each weight means "the change in price for one more unit of this feature, holding the others fixed". Size and bedrooms move together, which makes individual weights unstable: that is <b>multicollinearity</b>, and ridge regression (next lesson) addresses it.</p>
        <dl className="lsn-qa"><dt>Why square the errors?</dt><dd>Positive and negative misses don't cancel, big misses are punished more, and the loss is a smooth bowl with one minimum.</dd></dl>
        <dl className="lsn-qa"><dt>Gradient descent or normal equation?</dt><dd>Normal equation for few features (exact); gradient descent for many features or data that does not fit in memory.</dd></dl>
        <dl className="lsn-qa"><dt>Why scale features first?</dt><dd>Very different scales stretch the loss bowl into a narrow valley and gradient descent zigzags; here size is standardised before training.</dd></dl>
      </>
    ),
    stage: at(8, <PlaneMovie />),
    takeaway: 'More features = a weighted sum in more dimensions; keep them only if validation improves.',
  },
  {
    title: 'Assumptions of linear regression',
    body: (
      <>
        <p>Least squares always produces a line. Whether its predictions, error bars and weights can be trusted depends on five assumptions. Each one is checked on our own residuals (residual = real price − predicted price); pick one on the stage.</p>
        <ol className="lsn-steps">
          <li><b>Linearity</b>: the target really is a straight-line (weighted-sum) function of the features. Check: residuals against a feature show no curve. If they do, add a transformed feature (log, square) or use a non-linear model.</li>
          <li><b>Independence of errors</b>: one house's error says nothing about the next one's. Violated by time series or repeated measurements of the same thing. Check: residuals in recording order show no runs or waves (Durbin–Watson test).</li>
          <li><b>Homoscedasticity</b> (constant variance): the spread of the errors is the same for small and large predictions. The opposite, <b>heteroscedasticity</b>, is a funnel shape. {`Here the spread is ${LCHECK.sdSmall.toFixed(1)} lakh for the smaller houses and ${LCHECK.sdLarge.toFixed(1)} for the larger ones: a little wider, worth watching with more data.`} Fixes: log-transform the target, weighted least squares, robust standard errors.</li>
          <li><b>Normality of residuals</b>: errors are roughly bell-shaped around 0. Needed for confidence intervals and p-values, not for the fit itself. Check: histogram or Q–Q plot of residuals.</li>
          <li><b>No perfect multicollinearity</b>: no feature is an exact linear combination of others, otherwise XᵀX has no inverse and the weights are not unique. {`High (not perfect) collinearity still makes weights unstable: size and bedrooms correlate at ${LCHECK.corrSizeBeds.toFixed(2)} here.`} Check: correlation matrix or variance inflation factor (VIF &gt; 5–10 is a warning).</li>
        </ol>
        <dl className="lsn-qa"><dt>Which assumptions matter for prediction only?</dt><dd>Mostly linearity and independence; normality and constant variance matter for confidence intervals and hypothesis tests.</dd></dl>
        <dl className="lsn-qa"><dt>How do you detect heteroscedasticity?</dt><dd>Plot residuals against fitted values: a funnel means the variance changes; formally, the Breusch–Pagan test.</dd></dl>
      </>
    ),
    stage: at(9, <AssumptionsMovie />),
    takeaway: 'Linearity, independent errors, constant variance, normal residuals, no perfect multicollinearity.',
  },
];

export default function LcLinearRegression({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
