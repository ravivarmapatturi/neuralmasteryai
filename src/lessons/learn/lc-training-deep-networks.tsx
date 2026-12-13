import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CurveMovie, GradMovie } from '../three/learn/DeepHouse3D';

const FLOW = ['Why depth is hard', 'Vanishing gradients', 'ReLU + good init', 'Exploding gradients', 'Normalization & tricks'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Training deep networks flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Why deep networks are hard to train',
    body: (
      <>
        <p className="lsn-definition"><b>Training deep networks</b> means getting gradient descent to work through many layers. The main obstacles are <b>vanishing</b> and <b>exploding gradients</b>; the standard fixes are suitable activations (ReLU), careful <b>initialisation</b>, <b>residual connections</b>, <b>normalisation layers</b> and <b>gradient clipping</b>.</p>
        <p><b>In plain words:</b> backpropagation multiplies one factor per layer on its way back to the first layer. Multiply many numbers below 1 and the learning signal fades to nothing; many above 1 and it blows up. Either way, the early layers cannot learn.</p>
        <p>We stay with the "new towers" task from the previous chapter and train networks of 2, 6 and 12 layers (4 neurons wide) for 400 epochs, changing only the activation and the connections.</p>
      </>
    ),
    stage: at(0, <CurveMovie depth={12} />),
    takeaway: 'Backprop multiplies per-layer factors: too small vanishes, too large explodes.',
  },
  {
    title: 'Vanishing gradients: sigmoid in a deep stack',
    body: (
      <>
        <p>The sigmoid's slope is at most 0.25. Every layer backpropagation passes through shrinks the gradient by roughly that much again.</p>
        <p>The stage shows the size of the gradient reaching each layer at the start of training. With sigmoid it falls from about 10⁻³ at the first layer of a 2-layer net to about 10⁻⁶ at 6 layers and 10⁻¹¹ at 12 layers. The first layers get essentially no signal.</p>
        <p>None of the sigmoid networks learn the task in 400 epochs: all stay at 67%, the "always no" baseline. Switch the layers on the stage and watch the left bars sink.</p>
      </>
    ),
    stage: at(1, <GradMovie kind="sigmoid" depth={12} />),
    takeaway: 'Sigmoid slopes ≤ 0.25 multiply away the gradient in deep stacks.',
  },
  {
    title: 'The fix: ReLU and He initialisation',
    body: (
      <>
        <p>ReLU, max(0, x), has slope exactly 1 for positive inputs, so it does not shrink the gradient on the way back. Pair it with <b>He initialisation</b>, random starting weights with variance 2 / (inputs per neuron), chosen so the signal keeps roughly the same size from layer to layer.</p>
        <Tex block>{String.raw`w \sim \mathcal{N}\!\left(0,\ \tfrac{2}{n_{\text{in}}}\right)`}</Tex>
        <p>With ReLU, the gradient reaching the first layer stays around 10⁻², at every depth, and all three depths reach 99% on the task.</p>
      </>
    ),
    stage: at(2, <GradMovie kind="relu" depth={12} />),
    takeaway: 'ReLU + He init keep the gradient a healthy size through the layers.',
  },
  {
    title: 'Exploding gradients: residual connections without normalisation',
    body: (
      <>
        <p>A <b>residual connection</b> adds a layer's input to its output, x + f(x), giving the gradient a direct path back. It is what lets ResNets and transformers reach hundreds of layers.</p>
        <p>But on its own it has a catch, and our run shows it. Each block adds to the signal, so with 12 plain residual blocks the activations and gradients grow layer after layer: the first-layer gradient is about 6, hundreds of times larger than with plain ReLU. Training becomes unstable and the 12-layer residual net ends at 65%, while at 2 and 6 layers it reaches 99%.</p>
        <p>Real residual networks always pair the skip connection with <b>normalisation</b> (next step) or scale the residual branch down at initialisation.</p>
      </>
    ),
    stage: at(3, <GradMovie kind="residual" depth={12} />),
    takeaway: 'Residuals help gradients flow, but need normalisation or scaling to stay stable.',
  },
  {
    title: 'Normalisation and other stabilisers',
    body: (
      <>
        <ul>
          <li><b>Batch normalisation</b>: rescale each feature to mean 0, variance 1 across the batch, then learn a scale and shift. Standard in CNNs.</li>
          <li><b>Layer normalisation</b>: the same across the features of one example; standard in transformers (with residuals: "pre-norm" blocks).</li>
          <li><b>Gradient clipping</b>: cap the gradient's size so one bad batch cannot blow up the weights.</li>
          <li><b>Learning-rate warm-up</b>: start with small steps while the statistics settle.</li>
        </ul>
        <p>Compare all three variants at each depth on the stage: sigmoid never leaves the baseline, ReLU learns everywhere, and plain residual is fine until it gets deep.</p>
        <dl className="lsn-qa"><dt>Why do gradients vanish?</dt><dd>Backprop multiplies one derivative per layer; sigmoid/tanh slopes below 1 shrink it exponentially with depth.</dd></dl>
        <dl className="lsn-qa"><dt>Why He initialisation for ReLU?</dt><dd>ReLU zeroes half its inputs; variance 2/n_in keeps activation and gradient sizes constant across layers.</dd></dl>
        <dl className="lsn-qa"><dt>Why do transformers use LayerNorm with residuals?</dt><dd>Residuals give gradients a direct path; normalisation keeps the growing sum stable.</dd></dl>
      </>
    ),
    stage: at(4, <CurveMovie depth={6} />),
    takeaway: 'Normalisation, clipping and warm-up keep deep training stable.',
  },
];

export default function LcTrainingDeepNetworks({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
