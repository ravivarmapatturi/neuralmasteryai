import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import DeepTraining3D from '../three/learn/DeepTraining3D';
import { BATCH, EPOCHS, POINTS, RUN, SIZES, STEPS_PER_EPOCH, TRAIN, VAL } from '../three/learn/deepTraining';

const pct = (v: number) => `${Math.round(v * 100)}%`;
const last = RUN.hist[RUN.hist.length - 1];
const params = SIZES.slice(1).reduce((n, s, i) => n + s * SIZES[i] + s, 0);

const FLOW = ['The data', 'Mini-batch', 'Forward', 'Loss', 'Backward', 'Step', 'Epochs', 'Validate', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="deep network pipeline flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Training a neural network: definition and the data',
    body: (
      <>
        <p className="lsn-definition"><b>Training a deep neural network</b> means adjusting the weights of a stack of layers so its outputs match the targets. You repeatedly run a <b>forward pass</b> on a mini-batch of examples, measure the error with a <b>loss function</b>, compute every weight's gradient with <b>backpropagation</b>, and update the weights with an <b>optimizer</b>, epoch after epoch, while a validation set checks generalization.</p>
        <p><b>In plain words:</b> the network guesses, sees how wrong it was, works out which weights caused the error, nudges them a little, and repeats thousands of times.</p>
        <p>{`Our data: ${POINTS.length} points in two interleaved "moons", ${TRAIN.length} for training and ${VAL.length} for validation. A straight line cannot separate them, which is exactly why we need a network with hidden layers. Our network has ${SIZES.join(' → ')} neurons and ${params} weights.`}</p>
      </>
    ),
    stage: at(0, <DeepTraining3D at={0} />),
    takeaway: 'Forward → loss → backward → update, repeated over mini-batches and epochs, checked on validation.',
  },
  {
    title: '1 · Mini-batches',
    body: (
      <>
        <p>{`Training does not read all ${TRAIN.length} points before each update. It shuffles them and takes `}<b>{`mini-batches of ${BATCH}`}</b>{`: compute the loss on 16 points, update the weights, take the next 16. One pass over every batch (${STEPS_PER_EPOCH} updates here) is one `}<b>epoch</b>.</p>
        <p>Mini-batches are the practical middle ground. A whole-dataset step is accurate but slow and memory-hungry; a single-example step is fast but noisy. Batches of 16 to 4,096 also keep a GPU busy.</p>
      </>
    ),
    stage: at(1, <DeepTraining3D at={1} />),
    takeaway: 'One update per mini-batch; one epoch = every training example seen once.',
  },
  {
    title: '2 · Forward pass',
    body: (
      <>
        <p>One example enters the input layer as its two coordinates. Each hidden neuron computes a weighted sum of the previous layer plus a bias, then applies an activation function (here <b>tanh</b>, which bends the space so curves become possible). The single output neuron applies a <b>sigmoid</b> to give a probability of "blue".</p>
        <p>At the start the weights are random, so the probability is close to a coin flip. Line thickness shows weight size, blue for positive and red for negative, and lit neurons are strongly active.</p>
      </>
    ),
    stage: at(2, <DeepTraining3D at={2} />),
    takeaway: 'Forward pass = layer after layer of weighted sums and activations, ending in a prediction.',
  },
  {
    title: '3 · Loss',
    body: (
      <>
        <p>The <b>loss</b> turns "how wrong" into one number. For two classes we use <b>binary cross-entropy</b>: −log of the probability the network gave to the correct class. A confident correct answer costs almost nothing; a confident wrong answer costs a lot.</p>
        <p>The training loss we minimize is the average over the batch. Its value for our example appears next to the network.</p>
      </>
    ),
    stage: at(3, <DeepTraining3D at={3} />),
    takeaway: 'Cross-entropy punishes confident mistakes; training minimizes its average over the batch.',
  },
  {
    title: '4 · Backward pass (backpropagation)',
    body: (
      <>
        <p><b>Backpropagation</b> applies the chain rule from the output back to the input. It computes, for every weight, how much the loss would change if that weight moved slightly: the <b>gradient</b> ∂L/∂W.</p>
        <p>The orange bars show the real gradient size of each layer for the first batch, computed right to left. In very deep networks these gradients can shrink or explode as they pass back through many layers, which is the problem the next lesson (normalization, residual connections) solves.</p>
      </>
    ),
    stage: at(4, <DeepTraining3D at={4} />),
    takeaway: 'Backprop = the chain rule, run backwards, giving every weight its gradient.',
  },
  {
    title: '5 · Optimizer step',
    body: (
      <>
        <p>The optimizer moves every weight a small step against its gradient: <b>w ← w − learning rate × gradient</b>. We use SGD with momentum, which keeps a running velocity so the updates do not zigzag. Adam and AdamW, the usual defaults for transformers, also adapt the step size for each weight.</p>
        <p>The background shading is the network's prediction everywhere on the plane, red to blue. After a few epochs of these small steps the decision boundary has already started to bend.</p>
      </>
    ),
    stage: at(5, <DeepTraining3D at={5} />),
    takeaway: 'Each step moves the weights downhill on the loss; the learning rate sets the step size.',
  },
  {
    title: '6 · Epochs and loss curves',
    body: (
      <>
        <p>{`Repeating the loop for ${EPOCHS} epochs, the boundary curves around both moons. The two loss curves are the main health check of any training run. Training loss should fall. Validation loss should fall too, and if it starts rising while training loss keeps falling, the network is overfitting.`}</p>
        <p>The Debugging Training Runs lesson reads these curves in detail: a learning rate that is too high, too low, or a run that is overfitting.</p>
      </>
    ),
    stage: at(6, <DeepTraining3D at={6} />),
    takeaway: 'Watch train and validation loss together; their gap tells you about overfitting.',
  },
  {
    title: '7 · Evaluate on validation',
    body: (
      <>
        <p>{`After training, validation accuracy is ${pct(last.valAcc)} (train ${pct(last.trainAcc)}), measured on points the network never trained on. The network learned a curved boundary that no straight line, and no logistic regression on these two raw features, could draw.`}</p>
        <p>In a real project, you would now tune the hyperparameters (layer sizes, learning rate, batch size, regularization) on validation, test once on a held-out test set, and save the weights.</p>
      </>
    ),
    stage: at(7, <DeepTraining3D at={7} />),
    takeaway: 'Judge the network on unseen data; then tune, test once and save.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Describe one training step of a neural network.</dt><dd>Take a mini-batch, run the forward pass to get predictions, compute the loss, run backpropagation to get gradients for every weight, and let the optimizer update the weights.</dd></dl>
        <dl className="lsn-qa"><dt>Why mini-batches?</dt><dd>They balance gradient accuracy and speed, fit in memory, use the GPU efficiently, and their noise can help escape poor minima.</dd></dl>
        <dl className="lsn-qa"><dt>Why non-linear activations?</dt><dd>Without them, stacked layers collapse into one linear map and cannot learn curved boundaries like the two moons.</dd></dl>
        <dl className="lsn-qa"><dt>Validation loss rises while training loss falls. What do you do?</dt><dd>That is overfitting: stop early at the best validation epoch, add regularization (weight decay, dropout), add data or augmentation, or shrink the model.</dd></dl>
      </>
    ),
    stage: at(8, <DeepTraining3D at={7} />),
    takeaway: 'Forward, loss, backprop, optimizer step; watch the curves; judge on validation.',
  },
];

export default function DeepNetworkPipeline({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
