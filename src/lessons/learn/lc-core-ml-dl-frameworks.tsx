import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MISC_SWEEP, miscAutograd, miscTrain } from '../three/learn/MiscFwMath';
import { MiscAutogradMovie, MiscSweepMovie } from '../three/learn/MiscFwScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const G = miscAutograd();
const fin = MISC_SWEEP.map((lr) => ({ lr, L: miscTrain(lr)[25] }));
const e1 = (v: number) => v.toExponential(1);

const FLOW = ['Tensors & autograd', 'Backward', 'Training loop', 'Tracking', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="core ml dl frameworks flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'PyTorch: tensors, autograd, nn.Module',
    body: (
      <>
        <p className="lsn-definition"><b>ML/DL frameworks</b> are the libraries used to build and train models: <b>scikit-learn</b> for classical ML, <b>PyTorch</b> and <b>JAX</b> for deep learning with automatic differentiation and GPU acceleration, plus libraries such as Hugging Face Transformers on top.</p>
        <p><b>In plain words:</b> PyTorch records every operation you run, so it can walk back through them and compute each weight's gradient for you; the training loop just repeats forward, backward, step.</p>
        <p>Three ideas make PyTorch what it is:</p>
        <ul className="lsn-defs">
          <li style={def('#0f766e')}><b>Tensors</b>Multi-dimensional arrays on CPU or GPU with the same operations either way.</li>
          <li style={def('#2563eb')}><b>Autograd</b>The forward pass records a graph of operations; <code>.backward()</code> applies the chain rule through it.</li>
          <li style={def('#a855f7')}><b>nn.Module</b><code>__init__</code> declares parameters, <code>forward</code> says how data flows; PyTorch tracks, moves and saves them.</li>
        </ul>
        <p>{`The stage runs a real forward pass on loss = (w·x + b − t)² with w = 0.5, b = 0.1, x = 2, t = 3: every node stores its value and the loss is ${G.L.toFixed(2)}.`}</p>
      </>
    ),
    stage: at(0, <MiscAutogradMovie start="forward" />),
    takeaway: 'You write forward; autograd records the graph.',
  },
  {
    title: 'Backward: the chain rule in reverse',
    body: (
      <>
        <p>Reverse mode starts at ∂L/∂L = 1 and multiplies local derivatives back along every edge:</p>
        <Tex block>{String.raw`\frac{\partial L}{\partial w} = \underbrace{2(z - t)}_{\partial L/\partial z}\cdot \underbrace{x}_{\partial z/\partial w}`}</Tex>
        <p>{`Here 2 × (${(G.nodes[4].val - 3).toFixed(1)}) = ${G.db.toFixed(1)} reaches b directly, and ${G.db.toFixed(1)} × 2 = ${G.dw.toFixed(1)} reaches w. One backward pass gives every gradient at the cost of about one extra forward.`}</p>
      </>
    ),
    stage: at(1, <MiscAutogradMovie start="backward" />),
    takeaway: 'One reverse sweep yields all parameter gradients.',
  },
  {
    title: 'The training loop every library automates',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Forward pass, compute the loss.</li>
          <li><code>loss.backward()</code>.</li>
          <li><code>optimizer.step()</code>: w ← w − lr · ∂L/∂w.</li>
          <li><code>optimizer.zero_grad()</code>, because gradients accumulate.</li>
        </ol>
        <p>Hugging Face <code>Trainer</code> and PyTorch Lightning run exactly this loop with logging, mixed precision and checkpointing. <code>transformers</code> gives pretrained architectures through <code>from_pretrained</code>; <code>datasets</code> streams and maps data, often the real bottleneck.</p>
      </>
    ),
    stage: at(2, <MiscSweepMovie />),
    takeaway: 'forward, backward, step, zero_grad; frameworks add the plumbing.',
  },
  {
    title: 'Experiment tracking: rank, do not remember',
    body: (
      <>
        <p>{`Five runs of that loop differ only in learning rate. After 25 steps: lr 0.01 ends at ${e1(fin[0].L)}, 0.03 at ${e1(fin[1].L)}, 0.08 at ${e1(fin[2].L)}, 0.15 at ${e1(fin[3].L)}, and 0.21 diverges to ${e1(fin[4].L)}, worse than the starting ${G.L.toFixed(2)}.`}</p>
        <p>The update multiplies the error by 1 − 10·lr on this loss, so 0.08 shrinks it fastest and anything above 0.2 flips sign and grows. W&amp;B and MLflow log config and metrics per step so the table can be sorted; sweeps (grid, Bayesian, Optuna, Ray Tune) launch and rank runs automatically.</p>
      </>
    ),
    stage: at(3, <MiscSweepMovie />),
    takeaway: 'Log config with every metric; sort by the metric that matters.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does autograd record?</dt><dd>Each operation and its inputs during forward, so backward can apply local derivatives in reverse order.</dd></dl>
        <dl className="lsn-qa"><dt>Why call zero_grad?</dt><dd>PyTorch accumulates .grad across backward calls; without zeroing, steps use summed stale gradients.</dd></dl>
        <dl className="lsn-qa"><dt>Why can a large learning rate end worse than no training?</dt><dd>When the step overshoots past twice the optimum distance, the error grows each step and diverges.</dd></dl>
        <dl className="lsn-qa"><dt>What must a tracked run save to be reproducible?</dt><dd>Config, code and library versions, data version, seed, metrics and the checkpoint.</dd></dl>
      </>
    ),
    stage: at(4, <MiscAutogradMovie start="backward" />),
    takeaway: 'Graph, chain rule, loop, tracking.',
  },
];

export default function LcCoreMlDlFrameworks({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
