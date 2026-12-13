import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_OPTS } from '../three/learn/MsrCalcMath';
import { MsrBowlMovie } from '../three/learn/MsrCalcScenes';
import { BUMPY_RUNS, ChainMovie, ConvexMovie, GD1Movie, GoalMovie, gdPath, GD_X, NEWTON_X, NewtonMovie, SecantMovie, TangentMovie } from '../three/learn/CalcBasics3D';

const O = MSR_OPTS;
const FLOW = ['The goal', 'Slope', 'Derivative', 'Gradient descent', 'Chain rule', 'Bumpy losses', 'Many weights', 'Newton'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Calculus flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const g4 = gdPath(0.4), g1 = gdPath(0.1);

const STEPS: LessonStep[] = [
  {
    title: 'What calculus is for in ML',
    body: (
      <>
        <p className="lsn-definition"><b>Calculus</b> is the mathematics of change: how much an output moves when you nudge an input. In machine learning it answers one question, <b>which way should each weight move to make the loss smaller?</b>, and <b>optimization</b> uses that answer to train the model.</p>
        <p>Recall the loss from linear regression: one number that says how wrong the model is. It depends on the model's weights. To keep the picture simple, take a model with one weight w and the loss</p>
        <Tex block>{String.raw`L(w) = (w - 3)^2 + 1`}</Tex>
        <p>Each point on the blue curve is one choice of w and its loss. The model starts at w = 0, where the loss is 10. Training means moving w until the loss is as small as possible; here, the bottom at w = 3 with loss 1.</p>
        <p>Here we can see the whole curve. A real model has millions of weights and we cannot draw the curve, so it needs a way to find "downhill" using only the point where it stands. That is what the next steps build.</p>
      </>
    ),
    stage: at(0, <GoalMovie />),
    takeaway: 'Training = find the weights where the loss is lowest.',
  },
  {
    title: 'Slope: how steep is the curve here?',
    body: (
      <>
        <p>Standing at w = 0, how steep is the curve? Pick a second point a little to the right, a step of size h. The <b>slope</b> between the two points is rise ÷ run: how much the loss changes, divided by how far w moved.</p>
        <p>With h = 2.5 the slope is −3.5. Now bring the second point closer: h = 1, 0.5, 0.1, 0.01… The green line turns until it just touches the curve at w = 0, and the slope settles on <b>−6</b>.</p>
        <p>That limit, the slope at a single point, is the <b>derivative</b>. Negative means the curve goes down to the right.</p>
      </>
    ),
    stage: at(1, <SecantMovie />),
    takeaway: 'Derivative = rise ÷ run with the run shrunk to almost zero.',
  },
  {
    title: 'The derivative gives the slope everywhere',
    body: (
      <>
        <p>For our curve there is a formula for the slope at any w (the derivative, written L′):</p>
        <Tex block>{String.raw`L'(w) = 2\,(w - 3)`}</Tex>
        <p>At w = 0 it gives −6, the number we found by shrinking. The stage draws the slope at five places:</p>
        <ul>
          <li>Left of the bottom the slope is <b>negative</b>: downhill is to the right.</li>
          <li>At the bottom (w = 3) it is <b>0</b>: flat, nowhere lower to go.</li>
          <li>Right of the bottom it is <b>positive</b>: downhill is to the left.</li>
        </ul>
        <p>So the slope always tells you which way is downhill: go the opposite way to its sign. The steeper it is, the further you are from the bottom.</p>
      </>
    ),
    stage: at(2, <TangentMovie />),
    takeaway: 'Sign of the slope = which way is uphill; go the other way.',
  },
  {
    title: 'Gradient descent: walk downhill step by step',
    body: (
      <>
        <p>Now the training loop. Start at w = 0 and repeat:</p>
        <Tex block>{String.raw`w \leftarrow w - \alpha \cdot L'(w)`}</Tex>
        <p>Look at the slope, take a step the other way, and repeat. α (alpha), the <b>learning rate</b>, sets the step size. Try the buttons:</p>
        <ul>
          <li>{`α = 0.1: small steps. After 12 steps w = ${g1[12].toFixed(2)}, still short of 3.`}</li>
          <li>{`α = 0.4: w = 0 → ${g4[1].toFixed(1)} → ${g4[2].toFixed(2)} → ${g4[3].toFixed(2)}: at the bottom in about 4 steps.`}</li>
          <li>α = 1.05: each step jumps over the bottom and lands higher on the other side, so the ball flies off. Too large a learning rate <b>diverges</b>.</li>
        </ul>
        <p>With many weights, the slopes of all of them together form the <b>gradient</b>, hence the name gradient descent. Every neural network is trained with this loop.</p>
      </>
    ),
    stage: at(3, <GD1Movie />),
    takeaway: 'w ← w − α·slope; α too small crawls, too large flies off.',
  },
  {
    title: 'The chain rule: slopes through a pipeline',
    body: (
      <>
        <p>A neural network is not one formula but many simple steps in a row. To train it we need the slope of the final output with respect to the first input. The <b>chain rule</b> says: <b>multiply the slopes of each step</b>.</p>
        <p>On the stage x = 1 goes through two machines: machine 1 computes u = 2x + 1 = 3, machine 2 computes y = u² = 9.</p>
        <ul>
          <li>Machine 1's slope: u grows 2 for each 1 of x.</li>
          <li>Machine 2's slope at u = 3: 2u = 6.</li>
          <li>So y grows 2 × 6 = <b>12</b> for each 1 of x. Check: nudging x to 1.01 makes y = 9.1204, up 0.12 for 0.01: 12 per unit.</li>
        </ul>
        <Tex block>{String.raw`\frac{dy}{dx} = \frac{dy}{du}\cdot\frac{du}{dx}`}</Tex>
        <p><b>Backpropagation</b> is exactly this: start at the loss, walk back through the layers, and multiply each layer's slope, so every weight learns which way to move.</p>
      </>
    ),
    stage: at(4, <ChainMovie />),
    takeaway: 'Steps in a row → multiply their slopes; backprop does this from the loss backwards.',
  },
  {
    title: 'Bowls and bumpy losses',
    body: (
      <>
        <p>Our curve was a simple <b>bowl</b>, called <b>convex</b>: it has one bottom, and gradient descent finds it from any start. The losses of linear and logistic regression are like that.</p>
        <p>{`Neural-network losses are bumpy, with many dips. On the stage, three balls roll downhill from different starts: from w = ${BUMPY_RUNS[0].w0} it stops in a dip with loss ${BUMPY_RUNS[0].v.toFixed(2)}, from w = ${BUMPY_RUNS[1].w0} it finds the lowest point (loss ${BUMPY_RUNS[1].v.toFixed(2)}), from w = ${BUMPY_RUNS[2].w0} it gets stuck at ${BUMPY_RUNS[2].v.toFixed(2)}.`}</p>
        <p>A dip that is not the lowest is a <b>local minimum</b>. This is why the starting weights (initialisation), random mini-batches and momentum matter so much in deep learning.</p>
      </>
    ),
    stage: at(5, <ConvexMovie />),
    takeaway: 'Convex: one bottom, any start works. Bumpy: the start decides where you land.',
  },
  {
    title: 'Many weights: zig-zags, momentum and Adam',
    body: (
      <>
        <p>Now two weights, x and y. The loss is a bowl seen from above, f(x, y) = ½(x² + 10y²): ten times steeper in y than in x. The gradient is the pair of slopes, (x, 10y), and gradient descent steps against it.</p>
        <p>{`The problem: the steep direction caps the learning rate (too big and it bounces off the steep walls), and then the flat direction crawls. Plain gradient descent with η = 0.05 needs ${O.gdSmall.reached} steps; with η = 0.19 it zig-zags across the valley and needs ${O.gdBig.reached}.`}</p>
        <ul>
          <li>{`Momentum keeps a running average of past steps, so the back-and-forth cancels and the steady direction builds speed: ${O.momentum.reached} steps.`}</li>
          <li>{`Adam also gives each weight its own step size, based on how big its slopes have been: ${O.adam.reached} steps here. It is the default optimizer for training neural networks.`}</li>
        </ul>
        <p>Pick each optimizer on the stage and watch its path.</p>
      </>
    ),
    stage: at(6, <MsrBowlMovie start="momentum" />),
    takeaway: 'Momentum damps zig-zags; Adam gives every weight its own step size.',
  },
  {
    title: "Newton's method: use the curvature too",
    body: (
      <>
        <p>Gradient descent only uses the slope. Newton's method also uses how fast the slope changes, the <b>curvature</b> (the second derivative), and jumps to where a parabola fitted at the current point has its bottom:</p>
        <Tex block>{String.raw`x_{k+1} = x_k - \frac{f'(x_k)}{f''(x_k)}`}</Tex>
        <p>{`On f(x) = eˣ − 2x, whose lowest point is x = ln 2 ≈ 0.6931, both start at x = 2. Newton goes ${NEWTON_X.slice(1, 6).map((x) => x.toFixed(4)).join(' → ')}: the number of correct digits roughly doubles every step. Gradient descent (α = 0.25) after 5 steps is at ${GD_X[5].toFixed(4)}.`}</p>
        <p>Why don't neural networks use it? With d weights the curvature is a d × d table (the Hessian). For a billion weights that is far too big, so deep learning sticks to gradient descent and cheap approximations like Adam.</p>
        <dl className="lsn-qa"><dt>What does the gradient tell you?</dt><dd>For each weight, which way and how strongly the loss goes up; gradient descent steps the opposite way.</dd></dl>
        <dl className="lsn-qa"><dt>What happens if the learning rate is too large?</dt><dd>Each step overshoots the bottom; the loss grows and training diverges.</dd></dl>
        <dl className="lsn-qa"><dt>How does backpropagation relate to the chain rule?</dt><dd>It multiplies each layer's local slope from the loss backwards to get every weight's gradient.</dd></dl>
      </>
    ),
    stage: at(7, <NewtonMovie />),
    takeaway: 'Newton uses curvature: very fast, but too expensive for big models.',
  },
];

export default function LcCalculusOptimization({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
