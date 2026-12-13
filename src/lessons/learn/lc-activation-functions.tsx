import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CurveMovie, DEAD, DEPTH, DeadMovie, DepthMovie, MINS, SoftmaxMovie, STABLE, TABLE } from '../three/learn/ActivationScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const row = (k: string) => TABLE.find((r) => r.k === k)!;
const d3 = (v: number) => v.toFixed(3);
const dep = (k: string) => DEPTH.find((d) => d.k === k)!.n;
const dead = (s: number) => `${(DEAD.find((d) => d.s === s)!.frac * 100).toFixed(1)}%`;

const FLOW = ['Two jobs', 'Saturation', 'Slopes multiply', 'ReLU', 'Smooth gates', 'Softmax', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="activation functions flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Two jobs pulling against each other',
    body: (
      <>
        <p className="lsn-definition">An <b>activation function</b> is the non-linear function applied to each neuron's weighted input, such as ReLU, GELU, sigmoid or tanh. Without it, a stack of layers collapses to a single linear transformation and cannot learn non-linear patterns.</p>
        <p><b>In plain words:</b> the activation is the small bend each neuron applies after its weighted sum. Without it, a deep network collapses into one straight line; with the wrong one, the learning signal fades as it travels back through the layers.</p>
        <p>A neuron computes <Tex>{'z = \\mathbf{w}^\\top\\mathbf{x} + b'}</Tex> and outputs <Tex>{'\\phi(z)'}</Tex>. Without a nonlinear <Tex>{'\\phi'}</Tex>, any stack of linear layers collapses into one linear layer and depth buys nothing.</p>
        <p>The activation has a second job on the backward pass. Its slope multiplies every gradient that flows through it:</p>
        <Tex block>{String.raw`\delta = (W^\top \delta_\text{above}) \odot \phi'(z)`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#7c3aed')}><b>Saturation</b>Does the slope fall towards zero for large |z|?</li>
          <li style={def('#2563eb')}><b>Zero-centred</b>Are outputs centred on 0, or always positive?</li>
          <li style={def('#dc2626')}><b>Dead regions</b>Is the slope exactly zero somewhere?</li>
          <li style={def('#059669')}><b>Cost and smoothness</b>A comparison is cheaper than an exponential; smooth curves train slightly better at scale.</li>
        </ul>
      </>
    ),
    stage: at(0, <CurveMovie initial="relu" />),
    takeaway: 'Forward: bend the signal. Backward: the slope scales every gradient.',
  },
  {
    title: 'Sigmoid and tanh saturate',
    body: (
      <>
        <p>Sigmoid squashes into (0, 1) with slope <Tex>{'\\sigma(z)(1-\\sigma(z))'}</Tex>. Tanh is a rescaled sigmoid, <Tex>{'2\\sigma(2z)-1'}</Tex>, with range (−1, 1).</p>
        <p>{`The stage computes both at z = −3, −1, 0, 1, 3. Sigmoid's slope peaks at ${d3(row('sigmoid').d[2])} and is only ${d3(row('sigmoid').d[4])} at z = 3. Tanh peaks at ${d3(row('tanh').d[2])}, four times higher, and is zero-centred, but its slope at z = 3 is just ${d3(row('tanh').d[4])}.`}</p>
        <p>Both saturate at both ends. Sigmoid is still the right output for a binary classifier and for gates inside LSTMs; tanh survives in RNN hidden states.</p>
      </>
    ),
    stage: at(1, <CurveMovie initial="sigmoid" />),
    takeaway: 'Peak slopes: sigmoid 0.25, tanh 1. Both fade to almost zero by |z| = 3.',
  },
  {
    title: 'Slopes multiply through depth',
    body: (
      <>
        <p>One layer's small slope is harmless. Twelve layers of them are not. The stage backpropagates the same unit gradient through a seeded 12-layer, width-32 network and measures its size at every layer.</p>
        <p>{`With sigmoid the gradient reaching layer 1 is ${dep('sigmoid')[0].toExponential(1)}: it has vanished. Tanh keeps ${dep('tanh')[0].toFixed(2)} and ReLU (with He initialisation) ${dep('relu')[0].toFixed(2)}.`}</p>
        <p>This is why deep networks were once thought untrainable, and why ReLU changed things around 2010 to 2012: its slope is exactly 1 on every active unit, so nothing shrinks.</p>
      </>
    ),
    stage: at(2, <DepthMovie />),
    takeaway: 'Sigmoid in 12 hidden layers leaves ~1e-8 of the gradient for layer 1.',
  },
  {
    title: 'ReLU, and how its units die',
    body: (
      <>
        <p><Tex>{'\\text{ReLU}(z) = \\max(0, z)'}</Tex> costs one comparison, passes gradients unchanged when active and gives sparse outputs. The price: for <Tex>{'z < 0'}</Tex> its slope is exactly 0.</p>
        <p>{`A unit whose input is negative on every example gets zero gradient forever. The stage takes a seeded Linear(100, 200) layer, pushes every bias down as one bad, oversized update would, and checks 2,000 inputs. A shift of −1.5 kills ${dead(-1.5)}; −2 kills ${dead(-2)}; −5 kills ${dead(-5)}. It is a cliff, not a slope.`}</p>
        <p>The fixes change only the negative side: <b>leaky ReLU</b> keeps slope 0.01, <b>PReLU</b> learns it, <b>ELU</b> bends smoothly to −α. The first fix to try is a lower learning rate.</p>
      </>
    ),
    stage: at(3, <DeadMovie />),
    takeaway: 'Dead ReLU = input negative on every example = zero gradient forever.',
  },
  {
    title: 'Smooth gates: GELU, SiLU and SwiGLU',
    body: (
      <>
        <p>Modern transformers multiply the input by a smooth gate between 0 and 1:</p>
        <Tex block>{String.raw`\text{GELU}(z) = z\,\Phi(z), \qquad \text{SiLU}(z) = z\,\sigma(z)`}</Tex>
        <p>{`Both dip slightly below zero: GELU's minimum is ${d3(MINS[0].m)} near z = ${MINS[0].at.toFixed(2)}, SiLU's ${d3(MINS[1].m)} near z = ${MINS[1].at.toFixed(2)}. GELU's slope at z = −1 is ${d3(row('gelu').d[1])}: negative, but not zero, so the unit still learns.`}</p>
        <p><b>SwiGLU</b> gates one projection with another, <Tex>{'W_2(\\text{SiLU}(W_1x)\\odot W_3x)'}</Tex>, with hidden width cut from 4d to about 8d/3 to keep parameters equal. It is the feed-forward block of most current LLMs.</p>
      </>
    ),
    stage: at(4, <CurveMovie initial="gelu" />),
    takeaway: 'GELU and SiLU: smooth, no dead zone, slightly negative dip.',
  },
  {
    title: 'Softmax, and why you subtract the max',
    body: (
      <>
        <p>Softmax turns a vector of scores into probabilities:</p>
        <Tex block>{String.raw`\text{softmax}(\mathbf{z})_i = \frac{e^{z_i}}{\sum_j e^{z_j}} = \frac{e^{z_i - m}}{\sum_j e^{z_j - m}}`}</Tex>
        <p>{`Adding a constant to every score changes nothing, so subtracting the maximum m is free. It is also essential: for scores 1000, 1001, 1002 the naive version computes e^1000 = Infinity and returns NaN everywhere. The stable version returns ${STABLE.map((v) => v.toFixed(4)).join(', ')}.`}</p>
        <p>In practice, never apply softmax and then log separately; use a fused cross-entropy on the logits.</p>
      </>
    ),
    stage: at(5, <SoftmaxMovie />),
    takeaway: 'Subtract the max score before exponentiating; fuse with cross-entropy.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does a network need a nonlinear activation?</dt><dd>Without it any stack of linear layers equals one linear layer, so depth adds no expressive power.</dd></dl>
        <dl className="lsn-qa"><dt>Why did sigmoid hidden layers make deep nets hard to train?</dt><dd>Its slope is at most 0.25 and near zero when saturated; slopes multiply through layers, so gradients vanish.</dd></dl>
        <dl className="lsn-qa"><dt>What is dying ReLU and how do you fix it?</dt><dd>A unit whose input is negative on all data gets zero gradient forever. Lower the learning rate, use good init, or use leaky ReLU / GELU.</dd></dl>
        <dl className="lsn-qa"><dt>What activation do current LLMs use?</dt><dd>SwiGLU in the feed-forward block: SiLU of one projection gating another; GELU in BERT and GPT-2/3.</dd></dl>
        <dl className="lsn-qa"><dt>Softmax for multi-label outputs?</dt><dd>No: softmax forces one distribution summing to 1. Use an independent sigmoid per label.</dd></dl>
      </>
    ),
    stage: at(6, <CurveMovie initial="silu" />),
    takeaway: 'ReLU for CNNs, SwiGLU/GELU for transformers, sigmoid and softmax for outputs.',
  },
];

export default function ActivationFunctionsLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
