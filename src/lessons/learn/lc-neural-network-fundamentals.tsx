import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DiagramMovie, HiddenMovie, NeuronMovie, TrainMovie } from '../three/learn/NnHouse3D';
import { BASELINE, FINAL, HIDDEN, NEURON, SNAPS } from '../three/learn/nnHouses';

const pct = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['One neuron', 'Where it fails', 'Add a hidden layer', 'Forward pass', 'Training', 'What it learned'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Neural network flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'What a neural network is: start with one neuron',
    body: (
      <>
        <p className="lsn-definition">A <b>neural network</b> is a function built from layers of simple units, <b>neurons</b>. Each neuron computes a weighted sum of its inputs plus a bias and passes it through a non-linear <b>activation function</b>; stacking layers lets the network represent complicated, non-linear relationships. Its weights are learned by gradient descent, with gradients computed by <b>backpropagation</b>.</p>
        <p><b>In plain words:</b> one neuron is exactly logistic regression, from the Machine Learning section: multiply each input by a weight, add them up, squash the result into 0–1.</p>
        <Tex block>{String.raw`p = \sigma(w_1 x_1 + w_2 x_2 + b)`}</Tex>
        <p>Our task, on the neighbourhood houses: is this house in the <b>new towers</b> area (green)? Inputs: size and price per m².</p>
      </>
    ),
    stage: at(0, <NeuronMovie />),
    takeaway: 'A neuron = weighted sum + bias + activation = logistic regression.',
  },
  {
    title: 'Where one neuron fails',
    body: (
      <>
        <p>{`A single neuron's boundary (where p = 0.5) is always one straight line. But the new towers sit in the middle, between old town and the suburbs: no single straight line can put them on one side and both other areas on the other.`}</p>
        <p>{`After training, the neuron reaches ${pct(NEURON.acc)} accuracy, hardly better than always answering "no" (${pct(BASELINE)}). The model is not badly trained; it is the wrong shape for the problem.`}</p>
      </>
    ),
    stage: at(1, <NeuronMovie />),
    takeaway: 'One neuron = one straight boundary; a middle group needs more.',
  },
  {
    title: 'Add a hidden layer',
    body: (
      <>
        <p>{`Put ${HIDDEN} neurons in between: a `}<b>hidden layer</b>{`. Each hidden neuron looks at size and price and outputs a number between −1 and 1 (here through the `}<b>tanh</b>{` activation). The output neuron then combines those ${HIDDEN} numbers, not the raw inputs.`}</p>
        <Tex block>{String.raw`h_j = \tanh(w_{j1} x_1 + w_{j2} x_2 + b_j), \qquad p = \sigma\Big(\sum_j v_j h_j + c\Big)`}</Tex>
        <p>The activation matters: without it, a stack of weighted sums is still just one weighted sum, and the network could still only draw one straight line. The non-linearity is what lets layers add new shapes.</p>
      </>
    ),
    stage: at(2, <DiagramMovie />),
    takeaway: 'Hidden layer + non-linear activation = new, bendable shapes.',
  },
  {
    title: 'The forward pass, with real numbers',
    body: (
      <>
        <p>Follow one new-towers house through the trained network on the stage: its (standardized) size and price go in on the left; each hidden neuron computes its value; the output neuron turns them into a probability. Thicker lines are larger weights.</p>
        <p>Computing the output from the inputs, layer by layer, is the <b>forward pass</b>. Every prediction a network makes, from this toy to a large language model, is a forward pass.</p>
      </>
    ),
    stage: at(3, <DiagramMovie />),
    takeaway: 'Forward pass: inputs → hidden values → output, layer by layer.',
  },
  {
    title: 'Training: backpropagation and gradient descent',
    body: (
      <>
        <p>Start with random weights; the green region is meaningless. Then repeat:</p>
        <ol className="lsn-steps">
          <li>Forward pass on all houses; measure the log loss.</li>
          <li><b>Backpropagation</b>: the chain rule (calculus chapter) sends the error backwards, giving every weight its slope.</li>
          <li>Gradient descent: nudge every weight against its slope.</li>
        </ol>
        <p>{`Step through the epochs on the stage: accuracy goes ${SNAPS.map((s) => pct(s.acc)).join(' → ')} and the loss falls from ${SNAPS[0].loss.toFixed(2)} to ${FINAL.loss.toFixed(3)}.`}</p>
      </>
    ),
    stage: at(4, <TrainMovie start={0} />),
    takeaway: 'Forward, measure loss, backprop slopes, step; repeat.',
  },
  {
    title: 'What the hidden neurons learned',
    body: (
      <>
        <p>{`Draw each hidden neuron's own line (where its weighted sum is 0). Each is a single straight cut across the plane. Two of them fence in the middle area from both sides, and the output neuron learned to say "yes" only between them. The third neuron's line lies outside all the houses: it outputs about −0.95 for every house, so it ended up acting as a constant. The network needed only two cuts and found that by itself. Final accuracy: ${pct(FINAL.acc)}.`}</p>
        <p>That is the core idea of deep learning: simple pieces, stacked, build complex boundaries. More neurons give finer shapes; more layers let later layers combine earlier ones. With enough of them a network can approximate almost any function, but it also needs more data and care to avoid overfitting.</p>
        <dl className="lsn-qa"><dt>Why do we need activation functions?</dt><dd>Without them, stacked linear layers collapse into one linear layer.</dd></dl>
        <dl className="lsn-qa"><dt>What does backpropagation compute?</dt><dd>The gradient of the loss with respect to every weight, via the chain rule from the output backwards.</dd></dl>
        <dl className="lsn-qa"><dt>One neuron vs a network?</dt><dd>One neuron is logistic regression with a linear boundary; a hidden layer allows non-linear boundaries.</dd></dl>
      </>
    ),
    stage: at(5, <HiddenMovie />),
    takeaway: 'Each hidden neuron is a cut; the output combines cuts into shapes.',
  },
];

export default function LcNeuralNetworkFundamentals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
