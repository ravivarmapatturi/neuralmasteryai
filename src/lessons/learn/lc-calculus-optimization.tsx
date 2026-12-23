import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  BumpyMovie, CheckMovie, ConvexMovie, CurvMovie, FieldMovie, GD1Movie, GD2Movie, HessMovie, LagMovie, OptMovie, SaddleMovie, SlicesMovie, TaylorMovie,
} from '../three/learn/CalcMovies';
import { ChainMovie, GoalMovie, GraphMovie, PowerMovie, ProductMovie, SecantMovie, SlopeCurveMovie, SumMovie } from '../three/learn/CalcStory';
import {
  BUMPY_MIN, BUMPY_RUNS, CHECK_BEST, CONS_SOL, EIG, GD1, GD2, GOOD, GRAPH, GRAPH_ALL, L_STAR, NEWTON2, OPTS, PER_EX, SUM_SLOPE, curvInfo, mse, reached, taylorTrust, gradWB, chordMinGap, BUMPY, squareGrow, prodGrow, SQ_DX, PR_K,
} from '../three/learn/calcStoryData';

const f2 = (v: number) => v.toFixed(2);
const FLOW = ['The goal', 'Secant to tangent', 'Slope curve', 'Power rule', 'Sum rule', 'Product rule', 'Chain rule', 'Backprop graph', 'Partials', 'Gradient', 'Descent: 1 weight', 'Descent: 2 weights', 'Bowl or bumpy', 'Local minima', 'Saddles', 'Curvature', 'Hessian', 'Taylor', 'Momentum, Adam', 'Constraints', 'Gradient check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Calculus flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const g1 = GD1, g2 = GD2;
const run = (o: 'gd' | 'momentum' | 'adam') => OPTS[o];
const [c3, c15, c40] = [3, 15, 40].map(curvInfo);
const [r0, r1, r2, r3] = BUMPY_RUNS;
const circ = CONS_SOL.circle, line = CONS_SOL.line;
const FPG = gradWB(0.5, 0.2);
const sqr = SQ_DX.map((d) => squareGrow(d).rate.toFixed(2)).join(', ');
const shares = PR_K.map((k) => { const r = prodGrow(k); return (100 * r.corner / r.total).toFixed(1); });
const tay = (a: number, o: 1 | 2) => taylorTrust(a, o);

const STEPS: LessonStep[] = [
  {
    title: 'What calculus is for in ML',
    body: (
      <>
        <p className="lsn-definition"><b>Calculus</b> is the mathematics of change: how much an output moves when you nudge an input. In machine learning it answers one question, <b>which way should each weight move to make the loss smaller?</b> <b>Optimization</b> then uses that answer, step after step, to train the model.</p>
        <p>One small model carries us through the whole lesson. A student studied 1, 2, 3 and 4 hours and scored 2.5, 3.0, 4.5 and 5.5. The model is a straight line, <b>ŷ = w·x + b</b>, and its loss is the average squared miss over the four points.</p>
        <p>For now we fix b = 1.25 and only turn one knob, the weight w. Every value of w is a different line on the data (left) and a different point on the loss curve (right). Watch the sweep: the loss falls, bottoms out at <b>w = 1.05</b> (loss {L_STAR.toFixed(3)}) and rises again. Training means finding that bottom.</p>
        <p>We can draw this curve because there is one weight. A real model has millions and no picture exists, so it must find "downhill" from the single point where it stands. The next steps build exactly that tool.</p>
      </>
    ),
    stage: at(0, <GoalMovie />),
    takeaway: 'Training = move the weights to where the loss curve is lowest.',
  },
  {
    title: 'Slope: how steep is the curve right here?',
    body: (
      <>
        <p>We stand at w = 0, where the loss is 8.31. How steep is the curve? Pick a second point a step <b>h</b> to the right and compute the slope of the straight line through both: rise ÷ run.</p>
        <p>With h = 2 that slope is −0.75, which is a poor description of the curve at w = 0. Now shrink h: 1, 0.5, 0.1, 0.01. The green line turns and settles onto the curve, and the slope settles on <b>−15.75</b>.</p>
        <p>That limit, the slope at a single point, is the <b>derivative</b>. Negative means the loss falls as w grows. The table on the left fills in as h shrinks, so you can see the numbers converge.</p>
      </>
    ),
    stage: at(1, <SecantMovie />),
    takeaway: 'Derivative = rise ÷ run with the run shrunk to almost zero.',
  },
  {
    title: 'The derivative is a curve of its own',
    body: (
      <>
        <p>Doing that shrinking at every w gives a second curve: the slope at each weight value. For our loss it is a straight line,</p>
        <Tex block>{String.raw`L'(w) = 15\,(w - 1.05)`}</Tex>
        <p>Slide along the stage. Left of 1.05 the slope is <b>negative</b>, so downhill is to the right. Right of it the slope is <b>positive</b>, so downhill is to the left. Exactly at the bottom it crosses <b>zero</b>: flat, nowhere lower to go.</p>
        <p>So the sign of the slope always tells you which way to walk, and its size tells you how far from the bottom you probably are. Finding where the derivative is zero is finding the minimum.</p>
      </>
    ),
    stage: at(2, <SlopeCurveMovie />),
    takeaway: 'Slope < 0: go right. Slope > 0: go left. Slope = 0: you are at a flat spot.',
  },
  {
    title: 'Rule 1, power: squaring makes a strip and a corner',
    body: (
      <>
        <p>Our loss squares an error, so we need the slope of e². Draw e² as a square of side e. Nudge the side by a little dx and the square grows by <b>two strips</b> (each e·dx) and one tiny <b>corner</b> (dx²).</p>
        <p>Try the three nudges. {`Divide the growth by dx: ${sqr} for dx = 0.8, 0.4, 0.1 (e = 2).`} The corner share shrinks as dx does, and the rate approaches <b>2·e = 4</b>. That is the power rule:</p>
        <Tex block>{String.raw`\frac{d}{de}\,e^{2} = 2e`}</Tex>
        <p>It is why a squared loss pushes hard when the error is big and gently when it is small.</p>
      </>
    ),
    stage: at(3, <PowerMovie />),
    takeaway: 'd(e²)/de = 2e: two strips, and the corner vanishes as the nudge shrinks.',
  },
  {
    title: 'Rule 2, sum: slopes of a sum add up',
    body: (
      <>
        <p>The loss is an average over four examples, each with its own little parabola (coloured). At w = 0 their slopes are {PER_EX.map((p) => f2(p.slope)).join(', ')}.</p>
        <p>Stack them: the slopes add to {f2(SUM_SLOPE)}, and the average divides by 4 to give {f2(SUM_SLOPE / 4)}. That is exactly the slope of the black curve, the one we measured by shrinking h.</p>
        <p><b>The slope of a sum is the sum of the slopes</b> (and a constant factor like 1/4 simply comes out). So we can differentiate one example at a time and add. Training on a mini-batch is this rule in action.</p>
      </>
    ),
    stage: at(4, <SumMovie />),
    takeaway: 'Slope of an average = average of the slopes, one example at a time.',
  },
  {
    title: 'Rule 3, product: two factors changing at once',
    body: (
      <>
        <p>Many models multiply two things that both depend on the weights: a gate times a signal, an attention weight times a value. Picture the product u·v as the area of a rectangle with sides u = 2 and v = 1.5.</p>
        <p>Nudge both sides. The area grows by a green strip (v·du), an amber strip (u·dv) and a small red corner (du·dv). {`Switch to the tiny nudge: the corner share falls from ${shares[0]}% to ${shares[2]}%, so`} the corner is dropped in the limit:</p>
        <Tex block>{String.raw`(u\,v)' = u'\,v + u\,v'`}</Tex>
        <p>Each factor moves while the other waits its turn.</p>
      </>
    ),
    stage: at(5, <ProductMovie />),
    takeaway: '(u·v)′ = u′·v + u·v′: let each factor change in turn.',
  },
  {
    title: 'Rule 4, chain: rates multiply along a pipeline',
    body: (
      <>
        <p>A model is a pipeline: the weight makes a prediction, the prediction makes an error, the error makes a loss. Take the fourth student (x = 4, target 5.5) at w = 0, b = 0.</p>
        <p>Nudge w by 0.1. The prediction ŷ = 4w moves 0.4 (rate ×4). The loss e² moves at rate 2e = −11 per unit of ŷ. Multiply the rates: −44, so the loss moves about −4.4. The real change is −4.24: a little off because the corner term sneaks in. With dw = 0.01 the two agree to three digits.</p>
        <Tex block>{String.raw`\frac{d\ell}{dw}=\frac{d\ell}{d\hat y}\cdot\frac{d\hat y}{dw}=(-11)(4)=-44`}</Tex>
        <p><b>The chain rule: multiply the local rates.</b> Backpropagation is this rule applied to a network, and the next step shows how.</p>
      </>
    ),
    stage: at(6, <ChainMovie />),
    takeaway: 'Stages in a row: multiply their rates to get the end-to-end slope.',
  },
  {
    title: 'Backpropagation: the chain rule on a graph',
    body: (
      <>
        <p>Draw the pipeline as a <b>computation graph</b>. The forward pass computes values left to right: p = w·x = {GRAPH.p}, ŷ = p + b = {GRAPH.yh}, e = ŷ − y = {f2(GRAPH.e)}, loss = e² = {f2(GRAPH.l)}.</p>
        <p>The backward pass starts at the loss with slope 1 and walks back. At each node the arriving slope is multiplied by that node's own local slope: ×2e = {f2(GRAPH.ge)} at the square, ×1 through the subtraction and the addition (which copies it to both b and p), and ×x = 4 at the multiplication. One backward sweep yields <b>every</b> weight's slope: ∂/∂w = {f2(GRAPH.gw)}, ∂/∂b = {f2(GRAPH.gb)} for this example.</p>
        <p>Average the four examples and you get the true gradient: ({f2(GRAPH_ALL.gw)}, {f2(GRAPH_ALL.gb)}). The cost of the backward pass is about the same as the forward pass, however many weights there are, which is why networks with billions of weights can be trained at all.</p>
      </>
    ),
    stage: at(7, <GraphMovie />),
    takeaway: 'Backprop = one forward pass, then multiply local slopes backwards: a slope for every weight.',
  },
  {
    title: 'Two weights: partial derivatives are slices',
    body: (
      <>
        <p>Now free both weights. The loss becomes a <b>surface</b> over the (w, b) plane: each pair is a point, its height is the loss. Our start, w = 0 and b = 0, sits high on the slope of a bowl.</p>
        <p>A <b>partial derivative</b> asks about one weight at a time: freeze the other, cut the surface with a plane, and take the ordinary slope of the cut. Freezing b = 0 gives ∂L/∂w = {f2(GOOD[0])}. Freezing w = 0 gives ∂L/∂b = {f2(GOOD[1])}. Pick the third slice, b = 1.25: its curve is exactly the one-weight loss from the first steps, with slope −15.75.</p>
        <p>Drag to turn the surface: the one-weight picture was simply one slice of it.</p>
      </>
    ),
    stage: at(8, <SlicesMovie />),
    takeaway: 'A partial derivative = the slope of a slice with the other weights frozen.',
  },
  {
    title: 'The gradient: steepest uphill',
    body: (
      <>
        <p>Collect the partial slopes into one arrow, the <b>gradient</b>: ∇L = (∂L/∂w, ∂L/∂b). On the contour map (each ring is an equal-loss line) the gradient at every point is an arrow that crosses the rings at right angles, pointing <b>steepest uphill</b>; long where the ground is steep, short near the bottom.</p>
        <p>{`At w = 0.5, b = 0.2 the two partial slopes are ${f2(FPG[0])} and ${f2(FPG[1])}: the violet part of the arrow is the w-slope, the amber part the b-slope, and the black arrow is their sum.`} Flip to <b>−gradient</b>: that is the direction a training step takes.</p>
        <Tex block>{String.raw`\nabla L=\Big(\tfrac{\partial L}{\partial w},\tfrac{\partial L}{\partial b}\Big),\qquad \text{step: } (w,b)\leftarrow (w,b)-\alpha\,\nabla L`}</Tex>
      </>
    ),
    stage: at(9, <FieldMovie />),
    takeaway: 'Gradient = the arrow of all partials: steepest uphill, across the contours.',
  },
  {
    title: 'Gradient descent: one weight, three learning rates',
    body: (
      <>
        <p>Repeat <b>w ← w − α · slope</b>. For our one-weight loss the slope is 15(w − 1.05), so each step shrinks the gap to the bottom by the factor (1 − 15α).</p>
        <ul>
          <li>{`α = 0.01: factor 0.85. After 12 steps w is only ${f2(g1[0.01][12].w)}: safe but slow.`}</li>
          <li>{`α = 0.06: factor 0.10. w goes 0 → ${f2(g1[0.06][1].w)} → ${f2(g1[0.06][2].w)} → ${f2(g1[0.06][3].w)}: at the bottom in four steps.`}</li>
          <li>{`α = 0.12: factor −0.80. Each step jumps over the bottom to the other side, shrinking slowly: ${f2(g1[0.12][1].w)}, ${f2(g1[0.12][2].w)}, ${f2(g1[0.12][3].w)}…`}</li>
          <li>{`α = 0.14: factor −1.10. Every jump lands further away than the last, so the loss grows: w = ${f2(g1[0.14][1].w)}, ${f2(g1[0.14][2].w)}, ${f2(g1[0.14][3].w)}. This is divergence.`}</li>
        </ul>
        <p>The safe limit here is α &lt; 2/15 = 0.133. Why 15? Curvature, two steps ahead.</p>
      </>
    ),
    stage: at(10, <GD1Movie />),
    takeaway: 'Learning rate: too small crawls, about right converges, too big overshoots and diverges.',
  },
  {
    title: 'Gradient descent: two weights, a long valley',
    body: (
      <>
        <p>With both weights free, the loss bowl is not round but a long, narrow valley. The gradient points across the valley more than along it, so the path zig-zags between the walls while creeping towards the bottom at (1.05, 1.25).</p>
        <p>{`With α = 0.02 it is calm but slow: loss ${f2(g2[0.02][60].l)} after 60 steps. With α = 0.06 the steep direction is cured in a single step and the path is smooth: ${f2(g2[0.06][60].l)}. With α = 0.1 (close to the largest safe value) it zig-zags across the valley and ends at ${f2(g2[0.1][60].l)}, the best being ${L_STAR.toFixed(3)}. With α = 0.13 each bounce is bigger than the last and the weights explode.`}</p>
        <p>The data panel shows what the weights mean: the red line tilts towards the points as the path advances.</p>
      </>
    ),
    stage: at(11, <GD2Movie />),
    takeaway: 'Narrow valleys make descent zig-zag; the steepest direction caps the learning rate.',
  },
  {
    title: 'Bowl or bumpy: what convex means',
    body: (
      <>
        <p>A loss is <b>convex</b> if the straight chord between any two of its points never dips below the curve. A bowl passes this test, and a convex loss has one bottom that descent finds from any start. Linear and logistic regression have convex losses.</p>
        <p>Slide the chord on the stage. On the bumpy loss it falls below the curve by {f2(-chordMinGap(BUMPY, -2.6, 2.4))} at its worst: the test fails. Neural-network losses are of this kind, with hills and many dips.</p>
      </>
    ),
    stage: at(12, <ConvexMovie />),
    takeaway: 'Convex = chords stay above the curve = a single bottom.',
  },
  {
    title: 'Local minima: the start decides',
    body: (
      <>
        <p>{`Run the same descent (α = 0.1) from four starts on the bumpy loss. From w = ${r0.w0} and w = ${r1.w0} it reaches the lowest dip (w ≈ ${f2(BUMPY_MIN.w)}, loss ${f2(BUMPY_MIN.v)}). From w = ${r2.w0}, only 0.2 away from the second start, it falls to the right and stops at loss ${f2(r2.loss)}. From w = ${r3.w0} it also stops there.`}</p>
        <p>A dip that is not the lowest is a <b>local minimum</b>: the slope is zero, yet a better place exists elsewhere. In practice this is why weights start from careful random values, why mini-batches add useful noise, and why momentum helps roll over small bumps. In very high dimensions, perhaps surprisingly, the real trouble is less often local minima than the next shape.</p>
      </>
    ),
    stage: at(13, <BumpyMovie />),
    takeaway: 'On a bumpy loss the starting point decides which dip you end in.',
  },
  {
    title: 'Saddle points: flat, but not a bottom',
    body: (
      <>
        <p>A <b>saddle</b> is a point where the slope is zero in every direction but the ground rises one way and falls the other, like a horse saddle or a mountain pass. Along x the surface is a minimum (green), along y a maximum (red).</p>
        <p>Start descent exactly on the ridge and the gradient has no y-part at all: the ball slides to the saddle and stops, its gradient size shrinking towards 0. Nudge the start by only 0.05 and the tiny y-slope is amplified by 1.1 each step, until the ball slides off. In networks with millions of weights most flat spots are saddles, and noise (mini-batches, momentum) is what lets training slip off them.</p>
      </>
    ),
    stage: at(14, <SaddleMovie />),
    takeaway: 'Zero gradient is not enough: a saddle is flat but not a minimum.',
  },
  {
    title: 'Second derivative: curvature sets the step',
    body: (
      <>
        <p>The slope of the slope is the <b>second derivative</b>, or <b>curvature</b>: how quickly the tangent turns as you move. Slide the violet tangent from w = 0 to w = 0.5 and watch the slope change by <b>L″ × distance</b>.</p>
        <ul>
          <li>{`Flat bowl, L″ = 3: slope goes ${f2(c3.sA)} → ${f2(c3.sB)}; the best step is 1/3 of the slope, and any α up to ${f2(c3.maxLr)} is safe.`}</li>
          <li>{`Our loss, L″ = 15: ${f2(c15.sA)} → ${f2(c15.sB)}; safe α only up to ${f2(c15.maxLr)}.`}</li>
          <li>{`Sharp bowl, L″ = 40: ${f2(c40.sA)} → ${f2(c40.sB)}; safe α only up to ${f2(c40.maxLr)}.`}</li>
        </ul>
        <p>That is where the 2/15 limit of the earlier step came from. On a parabola, stepping by slope ÷ curvature lands exactly on the bottom (the green arrow).</p>
      </>
    ),
    stage: at(15, <CurvMovie />),
    takeaway: 'Safe learning rate < 2 ÷ curvature; a step of slope ÷ curvature jumps to the bottom of a parabola.',
  },
  {
    title: 'The Hessian: curvature in every direction',
    body: (
      <>
        <p>With two weights the curvature is a small table, the <b>Hessian</b>: all second partial slopes. For our loss it is [[{f2(15)}, 5], [5, 2]]. Its two <b>eigen-directions</b> are the axes of the elliptical rings: curvature {f2(EIG.l1)} across the valley (red, steep) and just {f2(EIG.l2)} along it (green, flat). The ratio, {EIG.cond.toFixed(0)}, is the <b>condition number</b>.</p>
        <p>Plain descent must respect the steep direction (α &lt; 2/{f2(EIG.l1)} = {f2(EIG.maxLr)}), so along the flat direction it moves very slowly: that is the zig-zag. Flip to the Newton step: it divides the gradient by the Hessian, scaling each direction by its own curvature, and from (0, 0) jumps straight to ({f2(NEWTON2.landing[0])}, {f2(NEWTON2.landing[1])}), the bottom. A gradient step with α = 0.1 instead lands at loss {f2(mse(0.1 * 22, 0.1 * 7.75))}.</p>
        <p>The catch: with d weights the Hessian has d × d entries, impossible for large models, so deep learning uses cheap stand-ins (next steps).</p>
      </>
    ),
    stage: at(16, <HessMovie />),
    takeaway: 'Hessian = curvature in all directions; Newton divides by it, but it is too big for large models.',
  },
  {
    title: 'Taylor approximation: curves look like lines and parabolas',
    body: (
      <>
        <p>Zoom into any smooth curve and it looks like its tangent line; zoom out a little and it looks like a parabola. This is the <b>Taylor approximation</b>:</p>
        <Tex block>{String.raw`f(w)\approx f(a)+f'(a)(w-a)+\tfrac12 f''(a)(w-a)^2`}</Tex>
        <p>{`Gradient descent trusts only the first two terms (the line); Newton's method trusts all three. On the bumpy loss at a = 0.5 the line fits within 0.15 only for w from ${f2(tay(0.5, 1)[0])} to ${f2(tay(0.5, 1)[1])}, the parabola from ${f2(tay(0.5, 2)[0])} to ${f2(tay(0.5, 2)[1])}.`}</p>
        <p>The stage also shows a warning: at a = 0.5 the curvature is negative, so the parabola opens downward and "jump to the bottom of the parabola" lands on the top of a hill. Newton needs positive curvature; that is why trust regions and damping exist.</p>
      </>
    ),
    stage: at(17, <TaylorMovie />),
    takeaway: 'Near a point, a loss is a line plus a bend; the bend (curvature) is what Newton adds.',
  },
  {
    title: 'Momentum and Adam: cheap ways to use curvature',
    body: (
      <>
        <p>We cannot afford the Hessian, but we can cheat. <b>Momentum</b> keeps a running average of past slopes: the sideways bounces cancel while the steady downhill part adds up, so speed builds along the valley. <b>Adam</b> also keeps a running average of each weight's squared slope and divides by it, which gives every weight its own step size, roughly undoing the steep-versus-flat difference.</p>
        <p>{`Same loss, same start, steps to get within 0.01 of the best loss: plain descent ${reached('gd')}, momentum ${reached('momentum')}, Adam ${reached('adam')}. Plain descent after 80 steps sits at loss ${f2(run('gd')[80].l)}; Adam is at ${f2(run('adam')[80].l)}.`}</p>
        <p>Pick each optimizer on the stage: the bold path is its choice, the faint ones the others.</p>
      </>
    ),
    stage: at(18, <OptMovie />),
    takeaway: 'Momentum cancels zig-zags; Adam gives each weight its own step size.',
  },
  {
    title: 'Constrained optimisation: Lagrange multipliers',
    body: (
      <>
        <p>Sometimes the weights may not go anywhere: a budget on their size (this is what weight decay does), or two weights that must stay tied. Now we want the lowest loss <b>on a curve</b>.</p>
        <p>Imagine the violet contour shrinking from a high loss. The first moment it touches the black constraint is the answer: there the two curves are tangent, so the loss gradient and the constraint's normal point the same way, ∇L = λ ∇g. The number λ, the <b>Lagrange multiplier</b>, says how much the loss would improve if the budget were relaxed a little.</p>
        <p>{`For w² + b² = 1 the best point is (${f2(circ.w)}, ${f2(circ.b)}) with loss ${f2(circ.loss)}, λ = ${f2(circ.lambda)}. For w + b = 1 it is (${f2(line.w)}, ${f2(line.b)}) with loss ${f2(line.loss)}, λ = ${f2(line.lambda)}. The free optimum (1.05, 1.25) is out of reach, so the loss is higher than ${L_STAR.toFixed(3)}.`}</p>
      </>
    ),
    stage: at(19, <LagMovie />),
    takeaway: 'At a constrained optimum the loss contour is tangent to the constraint: ∇L = λ·∇g.',
  },
  {
    title: 'Checking the gradient numerically',
    body: (
      <>
        <p>How do you know a hand-written backward pass is right? Compare it with a nudge test: change one weight by h and see how the loss moves. The <b>forward difference</b> (L(w+h) − L(w))/h is the shrinking secant of the second step; the <b>central difference</b> (L(w+h) − L(w−h))/2h cancels the first error term.</p>
        <p>{`Both have a sweet spot for h. Too big and the line is not the tangent; too small and 32-bit rounding swallows the digits. On a small tanh neuron the best central error is ${CHECK_BEST.cen.errC.toExponential(1)} (h = ${CHECK_BEST.cen.h.toExponential(0)}), the best forward error ${CHECK_BEST.fwd.errF.toExponential(1)}. For our two-weight model backprop gives (−22, −7.75) and the nudge test −22.0000 and −7.7500.`}</p>
        <p>Agreement to about five digits means the backward pass is correct. This test is run once while writing new layers, never during training (it needs two forward passes per weight).</p>
        <dl className="lsn-qa"><dt>What does the gradient tell you?</dt><dd>For each weight, which way and how steeply the loss rises; descent steps the opposite way.</dd></dl>
        <dl className="lsn-qa"><dt>What happens if the learning rate is too large?</dt><dd>Steps overshoot the bottom, the loss grows, and training diverges. The safe limit is about 2 divided by the largest curvature.</dd></dl>
        <dl className="lsn-qa"><dt>How is backpropagation related to the chain rule?</dt><dd>It multiplies each node's local slope backwards from the loss, giving every weight's gradient in one sweep.</dd></dl>
        <dl className="lsn-qa"><dt>Why not just use Newton's method?</dt><dd>The Hessian has one entry per pair of weights, far too large for big models; Adam and momentum approximate its effect cheaply.</dd></dl>
        <dl className="lsn-qa"><dt>Local minimum, saddle: what is the difference?</dt><dd>Both have zero gradient. A local minimum curves up in every direction, a saddle curves up in some and down in others; saddles are far more common in big networks.</dd></dl>
      </>
    ),
    stage: at(20, <CheckMovie />),
    takeaway: 'Check backprop against a nudge test: central difference, h around 1e-3 to 1e-4.',
  },
];

export default function LcCalculusOptimization({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
