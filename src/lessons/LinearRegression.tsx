import LessonShell, { type LessonStep } from './LessonShell';
import { DescentMovie, FeatureVectorMovie, GradientMovie, LineMovie, LossMovie, OptimizerMovie, PredictMovie, ResidualMovie, WeightedSumMovie, B_STAR, W_STAR } from './three/LinearRegressionScenes';

const STEPS: LessonStep[] = [
  {
    title: 'One house becomes numbers',
    body: (
      <>
        <p>A model cannot read a house. It reads numbers. So we measure the house: its area is 1,500 sqft (we write <code>x₁ = 1.5</code>, in thousands) and it has 3 bedrooms (<code>x₂ = 3</code>). Stacked together these numbers form the feature vector <code>x</code>.</p>
        <p>For houses we have already sold we also know the answer: the price <code>y = 2.38</code> (in $100k). Training means learning from many (x, y) pairs so we can predict <code>y</code> for a house we have not sold yet.</p>
      </>
    ),
    stage: <FeatureVectorMovie />,
    takeaway: 'Every training example is a feature vector x plus the true answer y.',
  },
  {
    title: 'Multiply by weights, add a bias',
    body: (
      <>
        <p>Linear regression gives every feature a weight: how much the price moves when that feature grows by one. It multiplies, adds everything up and adds one more number, the bias <code>b</code>:</p>
        <p><code>ŷ = w₁·x₁ + w₂·x₂ + b</code></p>
        <p>Before training the weights are just a guess. With <code>w₁ = 0.4</code>, <code>w₂ = 0.1</code>, <code>b = 0.2</code> we get <code>ŷ = 0.6 + 0.3 + 0.2 = 1.10</code>. The true price is 2.38, so the guess is off by −1.28. Training exists to fix exactly this gap.</p>
      </>
    ),
    stage: <WeightedSumMovie />,
    takeaway: 'A prediction is a weighted sum of features plus a bias; random weights give wrong predictions.',
  },
  {
    title: 'With one feature the model is a line',
    body: (
      <>
        <p>Keep only area so we can draw it. Now the model is <code>ŷ = w·x + b</code>: a straight line on the area-price plane. <code>w</code> is the slope (go 1 step right, the line rises by <code>w</code>) and <code>b</code> is where it crosses the price axis.</p>
        <p>Drag the sliders. Every (w, b) is a different line, and a different set of predictions for our 7 houses. Learning means choosing the one line that sits closest to the dots.</p>
      </>
    ),
    stage: <LineMovie />,
    takeaway: 'Slope w tilts the line, bias b shifts it; training searches for the best pair.',
  },
  {
    title: 'Residuals: how wrong is each prediction',
    body: (
      <>
        <p>For each house draw a vertical stick from the true price up or down to the line. Its signed length <code>ŷ − y</code> is the residual. Red sticks: the line predicts too high. Blue: too low.</p>
        <p>Move the line and the sticks change. A good line keeps all of them short at once.</p>
      </>
    ),
    stage: <ResidualMovie />,
    takeaway: 'A residual is the vertical gap ŷ − y between prediction and truth.',
  },
  {
    title: 'The loss: one number for all mistakes',
    body: (
      <>
        <p>To compare lines we need a single score. Mean squared error squares each residual, which you can see as a literal square drawn on each stick, then averages: <code>L = (1/n) Σ (ŷᵢ − yᵢ)²</code>.</p>
        <p>Squaring keeps errors positive and punishes one big miss more than several small ones. Mean absolute error <code>(1/n) Σ |ŷ − y|</code> treats every unit equally and is less sensitive to outliers; switch between them to compare.</p>
      </>
    ),
    stage: <LossMovie />,
    takeaway: 'The loss turns all residuals into one number we want to minimise.',
  },
  {
    title: 'The loss bowl and its gradient',
    body: (
      <>
        <p>Compute the loss for every possible (w, b) and plot it as height. For linear regression with squared error you get a smooth bowl with a single bottom. Our wrong starting guess sits high on its wall (red ball); the best line is the bottom (green ball).</p>
        <p>Which way is down? The chain rule gives it. The loss depends on <code>ŷ</code>, and <code>ŷ</code> depends on <code>w</code> and <code>b</code>, so <code>∂L/∂w = (2/n) Σ (ŷ − y)·x</code> and <code>∂L/∂b = (2/n) Σ (ŷ − y)</code>. This backward pass from the loss to every parameter is backpropagation; in a deep network it is the same chain rule applied through many layers.</p>
      </>
    ),
    stage: <GradientMovie />,
    takeaway: 'The gradient points uphill on the loss surface; we step the opposite way.',
  },
  {
    title: 'Gradient descent: step downhill, repeat',
    body: (
      <>
        <p>Gradient descent repeats one update: <code>w ← w − η·∂L/∂w</code>, <code>b ← b − η·∂L/∂b</code>. The learning rate <code>η</code> sets the step size.</p>
        <p>Watch three things move together: the ball rolls down the bowl, the line on the right swings onto the houses, and the loss curve falls. Then try the other learning rates. Too small crawls; too big jumps across the valley each step and the loss blows up.</p>
      </>
    ),
    stage: <DescentMovie />,
    takeaway: 'Each step moves (w, b) against the gradient; the learning rate decides whether it converges.',
  },
  {
    title: 'Better optimizers: momentum and Adam',
    body: (
      <>
        <p>Seen from above, the bowl is a long narrow valley: the loss changes fast in one direction and slowly in another. Plain gradient descent bounces across the steep walls and creeps along the floor.</p>
        <p>Momentum keeps a running velocity so consistent directions build speed and zig-zags cancel. Adam also divides each direction by its recent gradient size, so steep and flat directions take similar-sized steps. All three use the same gradients; they only differ in how they turn gradients into steps.</p>
      </>
    ),
    stage: <OptimizerMovie />,
    takeaway: 'Optimizers reuse the same gradient but shape the step to reach the minimum faster.',
  },
  {
    title: 'Use the learned line',
    body: (
      <>
        <p>{`After training the line settles at ŷ = ${W_STAR.toFixed(2)}·x + ${B_STAR.toFixed(2)}. Each extra 1,000 sqft adds about $${Math.round(W_STAR * 100)}k.`}</p>
        <p>To price a new house, go up from its area to the line and read across. Slide the area to try others. Remember this is a pattern in these 7 houses: predictions far outside 0.8k to 3k sqft are guesses, and the slope shows correlation, not cause.</p>
      </>
    ),
    stage: <PredictMovie />,
    takeaway: 'Features × learned weights + bias = prediction; that is all linear regression does.',
  },
];

export default function LinearRegression({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
