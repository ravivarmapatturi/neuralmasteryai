import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_NEWTON, MSR_OPTS } from '../three/learn/MsrCalcMath';
import { MsrBowlMovie, MsrNewtonMovie } from '../three/learn/MsrCalcScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const O = MSR_OPTS;
const e = (v: number) => v.toExponential(1);

const STEPS: LessonStep[] = [
  {
    title: 'Derivatives, gradients and the downhill direction',
    body: (
      <>
        <p className="lsn-definition"><b>Calculus for ML</b> is mainly derivatives: the <b>gradient</b> of the loss with respect to each parameter shows how to change it to reduce the loss, the <b>chain rule</b> computes it through layers (backpropagation), and <b>optimization</b> uses it to step toward a minimum.</p>
        <p>A derivative is a local slope; for a function of many inputs the gradient collects all the partial slopes into one vector that points uphill. On the bowl</p>
        <Tex block>{String.raw`f(x, y) = \tfrac12\,(x^2 + 10\,y^2), \qquad \nabla f = (x,\; 10y)`}</Tex>
        <p>the y-direction is ten times steeper. Gradient descent steps against the gradient, <Tex>{String.raw`\theta \leftarrow \theta - \eta\,\nabla f(\theta)`}</Tex>. {`With η = 0.05 it creeps along the flat x-direction and needs ${O.gdSmall.reached} steps to get f below 0.001.`}</p>
      </>
    ),
    stage: <MsrBowlMovie start="gdSmall" />,
    takeaway: 'The gradient points uphill; GD walks the other way with step η.',
  },
  {
    title: 'Jacobians, Hessians and conditioning',
    body: (
      <>
        <p>The Jacobian stacks the gradients of a vector-valued function; the Hessian is the matrix of second derivatives, the curvature. Here the Hessian is diag(1, 10), so the condition number κ = 10.</p>
        <p>GD is only stable if η &lt; 2 / (largest curvature) = 0.2. {`Pick η = 0.19: it zig-zags across the steep y-valley, yet reaches f < 0.001 in ${O.gdBig.reached} steps because the flat direction finally moves faster.`} The lesson: the step size is capped by the steepest direction and progress is limited by the flattest one. That ratio is κ.</p>
        <p>The chain rule composes these Jacobians, <Tex>{String.raw`\frac{\partial L}{\partial \mathbf{x}} = \frac{\partial L}{\partial \mathbf{y}}\frac{\partial \mathbf{y}}{\partial \mathbf{x}}`}</Tex>, and backpropagation is just that product evaluated from the loss backwards.</p>
      </>
    ),
    stage: <MsrBowlMovie start="gdBig" />,
    takeaway: 'Hessian = curvature; η < 2/λ_max; ill-conditioning (κ) slows GD.',
  },
  {
    title: 'Convexity',
    body: (
      <>
        <p>A function is convex if every chord lies above the graph, equivalently its Hessian is positive semi-definite everywhere. Then every local minimum is global and GD with a small enough step reaches it. The bowl is convex (Hessian eigenvalues 1 and 10).</p>
        <p>Linear and logistic regression losses are convex; neural network losses are not, which is why initialisation, momentum and schedules matter there.</p>
      </>
    ),
    stage: <MsrBowlMovie start="gdSmall" />,
    takeaway: 'Convex ⇒ any local minimum is global.',
  },
  {
    title: 'Momentum and adaptive optimisers',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Momentum</b>v ← βv + ∇f, θ ← θ − ηv. Oscillations across the valley cancel, motion along it accumulates. {`With β = 0.8, η = 0.04: f < 0.001 in ${O.momentum.reached} steps.`}</li>
          <li style={def('#ea580c')}><b>Adam</b>Momentum on the gradient plus a per-parameter scale 1/√(running mean of g²), with bias correction. Each coordinate moves at roughly η per step regardless of steepness. {`With η = 0.3: ${O.adam.reached} steps here.`}</li>
        </ul>
        <p>Honest note: on this tiny convex bowl, tuned momentum wins; Adam's per-coordinate rescaling shines when gradient scales differ wildly across millions of parameters and are noisy. Learning-rate warmup and cosine decay are schedules layered on top of any of these.</p>
      </>
    ),
    stage: <MsrBowlMovie start="momentum" />,
    takeaway: 'Momentum damps zig-zags; Adam rescales each coordinate.',
  },
  {
    title: "Newton's method",
    body: (
      <>
        <p>Newton divides the gradient by the curvature, using a local quadratic model:</p>
        <Tex block>{String.raw`x_{k+1} = x_k - \frac{f'(x_k)}{f''(x_k)}`}</Tex>
        <p>{`On f(x) = eˣ − 2x from x = 2, the error goes ${MSR_NEWTON.ntErr.slice(0, 6).map(e).join(', ')}: the number of correct digits doubles per step (quadratic convergence). Gradient descent with η = 0.25 only halves the error each step, ${e(MSR_NEWTON.gdErr[6])} after 6.`}</p>
        <p>In d dimensions Newton needs the d×d Hessian and a solve, O(d³). Hence quasi-Newton (L-BFGS) and diagonal approximations like Adam in deep learning. Constrained problems add Lagrange multipliers: at the optimum, ∇f is a combination of the constraint gradients (KKT).</p>
      </>
    ),
    stage: <MsrNewtonMovie />,
    takeaway: 'Newton: quadratic convergence, but O(d³) per step.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does an ill-conditioned loss slow gradient descent?</dt><dd>η must be below 2/λ_max for stability, so the flat directions (small λ) move only by ~ηλ_min per step; iterations scale with κ.</dd></dl>
        <dl className="lsn-qa"><dt>What does momentum fix?</dt><dd>Zig-zagging across steep directions; it averages gradients so oscillating components cancel and consistent ones accumulate.</dd></dl>
        <dl className="lsn-qa"><dt>Why not use Newton's method for neural nets?</dt><dd>The Hessian has d² entries and solving with it costs O(d³); it is also indefinite at saddles.</dd></dl>
        <dl className="lsn-qa"><dt>How does backprop relate to the chain rule?</dt><dd>It multiplies local Jacobians from the output backwards, reusing intermediate products (reverse-mode autodiff).</dd></dl>
        <dl className="lsn-qa"><dt>What does convexity buy you?</dt><dd>Every local minimum is global, so a converged GD run is optimal.</dd></dl>
      </>
    ),
    stage: <MsrBowlMovie start="adam" />,
    takeaway: 'Gradients, curvature, κ, momentum/Adam, Newton.',
  },
];

export default function LcCalculusOptimization({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
