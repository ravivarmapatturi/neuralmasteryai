import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ErrorMovie, EvalMovie, GuessMovie, HouseDataMovie, HouseGDMovie } from '../three/learn/HousePrice3D';
import { ERR, ERR2, FIT, FIT2, GD_RUNS, GUESSES, HOUSES, SIZE_SCALE, SPLIT } from '../three/learn/housePrices';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const FLOW = ['The data', 'Split', 'Draw a line', 'Measure the error', 'Learn the line', 'Check on new houses', 'More features'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Linear regression flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const run = (lr: number) => GD_RUNS.find((r) => r.lr === lr)!.hist;
const h = HOUSES[3];

const STEPS: LessonStep[] = [
  {
    title: 'What linear regression is',
    body: (
      <>
        <p className="lsn-definition"><b>Linear regression</b> is a supervised learning algorithm that learns the linear relationship between input features and a continuous output label, predicting the label as a weighted sum of the features plus an intercept: ŷ = w₁x₁ + … + w_dx_d + b.</p>
        <p><b>In plain words:</b> give it examples where you know the answer, and it finds the straight line (or flat plane) that best passes through them, so it can estimate the answer for a new example.</p>
        <p>{`Our running example: ${HOUSES.length} houses that have already sold. For each one we know its `}<b>features</b>{` (size in m², number of bedrooms) and its `}<b>label</b>{` (the price it sold for, in ₹ lakh). For example, house #${h.id} is ${h.size} m² with ${h.beds} bedrooms and sold for ₹${h.price} L. The goal: estimate the price of a house we have not seen.`}</p>
      </>
    ),
    stage: at(0, <HouseDataMovie />),
    takeaway: 'Features in, a number out: the model is a weighted sum of the features plus a bias.',
  },
  {
    title: 'Split the houses: train, validation, test',
    body: (
      <>
        <p>Before fitting anything, we split the houses once, at random:</p>
        <ul>
          <li>{`Training set (${SPLIT.train.length} houses): the model learns its line from these.`}</li>
          <li>{`Validation set (${SPLIT.val.length} houses): we use these to compare choices, such as which features to use.`}</li>
          <li>{`Test set (${SPLIT.test.length} houses): locked away until the very end, to get an honest score.`}</li>
        </ul>
        <p>Why? A model can memorize the houses it trained on. The only fair way to know how it does on new houses is to score it on houses it never saw. Real projects use roughly 70/15/15, or cross-validation when data is small.</p>
      </>
    ),
    stage: at(1, <HouseDataMovie split />),
    takeaway: 'Split first; the test set stays untouched until the final check.',
  },
  {
    title: 'Draw a line through the points',
    body: (
      <>
        <p>Start with one feature, size. Plot each training house: size across, price up. The points roughly follow a straight line, so we model price as:</p>
        <Tex block>{String.raw`\widehat{\text{price}} = w \cdot \text{size} + b`}</Tex>
        <ul>
          <li><b>w (weight, slope)</b>: how many lakh the price goes up for each extra m².</li>
          <li><b>b (bias, intercept)</b>: where the line crosses size = 0.</li>
        </ul>
        <p>Different values of w and b give different lines. The stage tries three. Which one is best? We need a number that says how wrong a line is.</p>
      </>
    ),
    stage: at(2, <GuessMovie />),
    takeaway: 'Every (w, b) is one candidate line; training means choosing the best one.',
  },
  {
    title: 'Measure how wrong a line is',
    body: (
      <>
        <p>For each training house, the <b>error</b> (residual) is the real price minus the predicted price: the red gaps. We square each error, so misses above and below both count and big misses count much more, then average them. That is the <b>mean squared error</b>, the model's <b>loss</b>:</p>
        <Tex block>{String.raw`\text{MSE}(w,b) = \frac{1}{m}\sum_{i=1}^{m}\big(w\,x^{(i)} + b - y^{(i)}\big)^2`}</Tex>
        <p>{`The flat guess scores ${f1(GUESSES[0].mse)}, the steep guess ${f1(GUESSES[1].mse)}, and the best line ${f2(GUESSES[2].mse)}. Its square root, the RMSE, is ₹${f2(ERR.train)} L: a typical miss per training house, in the label's own units.`}</p>
      </>
    ),
    stage: at(3, <ErrorMovie />),
    takeaway: 'Loss = average squared error; lower is a better line.',
  },
  {
    title: 'Learn the line: gradient descent',
    body: (
      <>
        <p>Training means finding the w and b with the lowest MSE. Gradient descent does it step by step: start with a flat line, compute which way the loss goes down (the gradient), and take a small step that way:</p>
        <Tex block>{String.raw`w \leftarrow w - \alpha\,\frac{\partial\,\text{MSE}}{\partial w},\qquad b \leftarrow b - \alpha\,\frac{\partial\,\text{MSE}}{\partial b}`}</Tex>
        <Tex block>{String.raw`\frac{\partial\,\text{MSE}}{\partial w} = \frac{2}{m}\sum_i (\hat y^{(i)} - y^{(i)})\,x^{(i)},\qquad \frac{\partial\,\text{MSE}}{\partial b} = \frac{2}{m}\sum_i (\hat y^{(i)} - y^{(i)})`}</Tex>
        <p>{`α is the `}<b>learning rate</b>{`. Size is first standardized with the training mean and spread (${f1(SIZE_SCALE.mean)} ± ${f1(SIZE_SCALE.std)} m²) so the steps behave. After 60 steps: α = 0.02 is still crawling (MSE ${f1(run(0.02)[60].mse)}), α = 0.2 has converged (MSE ${f2(run(0.2)[60].mse)}), and α = 1.05 overshoots further each step and diverges. Try them on the stage.`}</p>
        <p>{`For this small problem there is also an exact shortcut, the `}<b>normal equation</b>{` θ = (XᵀX)⁻¹Xᵀy. It gives the same line, price = ${f2(FIT.w)} × size + ${f1(FIT.b)}. Gradient descent is what scales to millions of rows and features.`}</p>
      </>
    ),
    stage: at(4, <HouseGDMovie />),
    takeaway: 'Step downhill on the loss; α too small crawls, too large diverges.',
  },
  {
    title: 'Check it on houses it never saw',
    body: (
      <>
        <p>{`The line was learned from the training houses only. Now we score it on the others. RMSE: training ₹${f2(ERR.train)} L, validation ₹${f2(ERR.val)} L, test ₹${f2(ERR.test)} L.`}</p>
        <p>The error on new houses is a bit higher than on training houses. That is normal: the line was tuned to the training points. A large gap would mean <b>overfitting</b>; a high error everywhere would mean <b>underfitting</b> (the model is too simple).</p>
        <p>Other metrics you will meet: <b>MAE</b> (average absolute error, less sensitive to outliers) and <b>R²</b> (share of the price variation the model explains).</p>
      </>
    ),
    stage: at(5, <EvalMovie />),
    takeaway: 'Judge the model on validation and test data, never on the data it trained on.',
  },
  {
    title: 'More features: size and bedrooms',
    body: (
      <>
        <p>With two features the line becomes a plane, and the model is a weighted sum:</p>
        <Tex block>{String.raw`\widehat{\text{price}} = w_1\cdot\text{size} + w_2\cdot\text{bedrooms} + b = \mathbf{w}^\top\mathbf{x} + b`}</Tex>
        <p>{`Fitted on the same training houses: price = ${f2(FIT2.wSize)} × size + ${f2(FIT2.wBeds)} × bedrooms + ${f1(FIT2.b)}. Validation RMSE drops from ₹${f2(ERR.val)} L to ₹${f2(ERR2.val)} L, so we would keep the extra feature. The test RMSE is ₹${f2(ERR2.test)} L: with only 3 test houses, one score is noisy, which is why real projects use more data or cross-validation.`}</p>
        <p>Each weight now means "the change in price for one more unit of this feature, holding the others fixed". Two features that move together (size and bedrooms do) make individual weights unstable: that is <b>multicollinearity</b>, and ridge regression (next lesson) fixes it.</p>
      </>
    ),
    stage: at(6, <EvalMovie />),
    takeaway: 'More features = a weighted sum in more dimensions; choose them with the validation set.',
  },
  {
    title: 'Assumptions and interview check',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>Linearity</b>: the label really is close to a weighted sum of the features.</li>
          <li><b>Independent errors with constant spread</b> (homoscedasticity).</li>
          <li><b>No perfect multicollinearity</b>: otherwise XᵀX cannot be inverted.</li>
          <li><b>Normal errors</b> matter only for confidence intervals, not for the fit.</li>
        </ol>
        <dl className="lsn-qa"><dt>Why square the errors?</dt><dd>Positive and negative misses don't cancel, big misses are punished more, and the loss is a smooth bowl with one minimum.</dd></dl>
        <dl className="lsn-qa"><dt>Gradient descent or normal equation?</dt><dd>Normal equation for few features (exact, O(d³)); gradient descent for many features or data that does not fit in memory.</dd></dl>
        <dl className="lsn-qa"><dt>Why scale features first?</dt><dd>Very different scales stretch the loss bowl into a narrow valley and gradient descent zigzags.</dd></dl>
      </>
    ),
    stage: at(6, <ErrorMovie />),
    takeaway: 'Data → split → line → loss → gradient descent → evaluate → more features.',
  },
];

export default function LcLinearRegression({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
