import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BIAS, BiasMovie, DecayMovie, PULL, RACE, RaceMovie } from '../three/learn/OptimizerScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const r = (k: number, n: string) => RACE.find((x) => x.k === k)!.r.find((o) => o.n === n)!;
const f4 = (v: number) => v.toFixed(4);

const FLOW = ['Batch sizes', 'The ravine', 'Momentum', 'Per-parameter steps', 'Adam', 'AdamW', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="optimizers flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'One update rule, three batch sizes',
    body: (
      <>
        <p className="lsn-definition">An <b>optimizer</b> is the algorithm that updates a model's parameters from their gradients to reduce the loss: <b>SGD</b> steps against the gradient, <b>momentum</b> adds a running velocity, and <b>Adam/AdamW</b> adapt the step size per parameter using running averages of gradients and squared gradients.</p>
        <p><b>In plain words:</b> the optimiser decides how to step downhill once backprop has given every weight its slope: how big a step, in which direction, and how much to remember from earlier steps.</p>
        <p>Every optimizer starts from the same step against the gradient, with learning rate α:</p>
        <Tex block>{String.raw`\theta \leftarrow \theta - \alpha\,\nabla_\theta L(\theta)`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#64748b')}><b>Batch GD</b>Whole dataset per step: exact direction, far too slow.</li>
          <li style={def('#2563eb')}><b>SGD</b>One example per step: cheap, very noisy.</li>
          <li style={def('#16a34a')}><b>Mini-batch</b>32 to a few thousand examples: what everyone uses. Its noise even helps escape saddle points and sharp minima.</li>
        </ul>
      </>
    ),
    stage: at(0, <RaceMovie />),
    takeaway: 'Mini-batch gradient descent is the base every optimizer modifies.',
  },
  {
    title: 'The ravine trap',
    body: (
      <>
        <p>Near a minimum the loss looks like a bowl. The simplest bowl with two curvatures is</p>
        <Tex block>{String.raw`f(x,y) = \tfrac12\,(x^2 + k\,y^2)`}</Tex>
        <p>A step multiplies x by (1 − α) and y by (1 − αk). To avoid diverging along y you need α &lt; 2/k, and then x crawls. With k = 100 and α = 1.9/k, x shrinks by only 1.9% per step.</p>
        <p>{`On the stage, plain SGD needs ${r(100, 'sgd').steps} steps at k = 100. At k = 10,000 it is still ${r(10000, 'sgd').norm.toFixed(2)} from the minimum after 2,000 steps. Real networks have curvatures spanning many orders of magnitude.`}</p>
      </>
    ),
    stage: at(1, <RaceMovie />),
    takeaway: 'One learning rate is capped by the steepest direction and crawls along the flattest.',
  },
  {
    title: 'Momentum',
    body: (
      <>
        <p>Momentum keeps a velocity, a running sum of past gradients:</p>
        <Tex block>{String.raw`v \leftarrow \beta v + \nabla L(\theta), \qquad \theta \leftarrow \theta - \alpha v, \qquad \beta = 0.9`}</Tex>
        <p>{`Across the valley the gradient flips sign and cancels in v; along it, it accumulates. At k = 100 momentum converges in ${r(100, 'momentum').steps} steps, the fastest of the three. At k = 10,000 it helps (|p| = ${r(10000, 'momentum').norm.toFixed(2)} after 2,000 steps) but it still shares one learning rate capped by the steep direction.`}</p>
        <p><b>Nesterov</b> momentum evaluates the gradient where the velocity is about to carry you, and is slightly better at no cost.</p>
      </>
    ),
    stage: at(2, <RaceMovie />),
    takeaway: 'Momentum accelerates the flat direction but does not remove the cap.',
  },
  {
    title: 'Per-parameter step sizes',
    body: (
      <>
        <p>The other way out: give each parameter its own learning rate, divided by its typical gradient size. <b>AdaGrad</b> divides by the root of all past squared gradients (and its rate only shrinks). <b>RMSProp</b> uses a moving average instead:</p>
        <Tex block>{String.raw`v_i \leftarrow \gamma v_i + (1-\gamma) g_i^2, \qquad \theta_i \leftarrow \theta_i - \frac{\alpha}{\sqrt{v_i}+\epsilon}\, g_i`}</Tex>
        <p>Dividing by the typical gradient size makes every parameter's step roughly α times the sign of its gradient, whatever its scale. That is what lets a single α work on both the flat and the steep direction.</p>
      </>
    ),
    stage: at(3, <RaceMovie />),
    takeaway: 'Adaptive methods normalise each parameter by its recent gradient size.',
  },
  {
    title: 'Adam and its bias correction',
    body: (
      <>
        <p>Adam combines momentum (first moment m) and RMSProp (second moment v):</p>
        <Tex block>{String.raw`m \leftarrow \beta_1 m + (1-\beta_1) g,\quad v \leftarrow \beta_2 v + (1-\beta_2) g^2,\quad \theta \leftarrow \theta - \alpha\,\frac{\hat m}{\sqrt{\hat v}+\epsilon}`}</Tex>
        <p>{`Both start at zero, so early on they underestimate. With a constant gradient of 2, raw m/√v at step 1 is ${BIAS[0].raw.toFixed(2)}, ${BIAS[9].raw.toFixed(2)} by step 10: far too big. Dividing by 1 − β^t gives exactly 1.00 from step 1.`}</p>
        <p>{`On the ravine Adam needs ${r(100, 'adam').steps} steps at k = 100 (slower than momentum) and still ${r(10000, 'adam').steps} at k = 10,000, where it is the only one to converge. The page's NumPy Adam matches PyTorch to six decimals.`}</p>
      </>
    ),
    stage: at(4, <BiasMovie />),
    takeaway: 'Adam = momentum + RMSProp + bias correction; its step is about α per parameter.',
  },
  {
    title: 'AdamW: fixing weight decay',
    body: (
      <>
        <p>L2 regularisation adds λθ to the gradient. In SGD that equals shrinking weights by (1 − αλ). Inside Adam, λθ gets divided by √v̂, so weights with large gradients barely decay. AdamW decouples it:</p>
        <Tex block>{String.raw`\theta \leftarrow \theta - \alpha\left(\frac{\hat m}{\sqrt{\hat v}+\epsilon} + \lambda\theta\right)`}</Tex>
        <p>{`The stage runs three weights with gradient noise of scale 0.01, 1 and 100. Adam + L2 pulls them towards zero by ${f4(PULL.l2[0])}, ${f4(PULL.l2[1])} and ${f4(PULL.l2[2])}: a 1,000-fold spread. AdamW pulls ${f4(PULL.adamw[0])}, ${f4(PULL.adamw[1])} and ${f4(PULL.adamw[2])}: nearly uniform.`}</p>
        <p>AdamW is the default for transformers. Newer options: Lion (sign of momentum, half the memory), 8-bit Adam, LAMB, Shampoo/SOAP, Muon.</p>
      </>
    ),
    stage: at(5, <DecayMovie />),
    takeaway: 'torch Adam(weight_decay) is L2; AdamW applies decay outside the adaptive scaling.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does plain gradient descent struggle in a ravine?</dt><dd>Its single learning rate must stay below 2/k for the steep direction, so the flat direction barely moves.</dd></dl>
        <dl className="lsn-qa"><dt>How does momentum help?</dt><dd>Oscillating components cancel in the velocity while consistent ones accumulate, accelerating along the valley.</dd></dl>
        <dl className="lsn-qa"><dt>Why does Adam need bias correction?</dt><dd>m and v start at zero, so early averages are too small; dividing by 1 − β^t rescales them to unbiased estimates.</dd></dl>
        <dl className="lsn-qa"><dt>Adam with weight_decay vs AdamW?</dt><dd>Adam adds λθ to the gradient where √v̂ rescales it unevenly; AdamW shrinks weights directly, so every weight decays at the same rate.</dd></dl>
        <dl className="lsn-qa"><dt>Is Adam always faster than momentum?</dt><dd>No: on a clean mildly-elongated bowl (k = 100) momentum won, 134 vs 310 steps. Adam wins when scales differ by orders of magnitude.</dd></dl>
      </>
    ),
    stage: at(6, <RaceMovie />),
    takeaway: 'Default: AdamW with warmup and a decaying learning rate.',
  },
];

export default function OptimizersLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
