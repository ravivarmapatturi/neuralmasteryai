import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  BEST_EPOCH,
  BEST_SNAP,
  DataCleanMovie,
  EvalCheckpointMovie,
  ForwardMovie,
  INIT_PARAMS,
  InitVsTrainedMovie,
  LifecycleInterviewMovie,
  LifecycleRecapMovie,
  LossMovie,
  predict,
  RUN_CLEAN,
  RUN_DIRTY,
  ShipMovie,
  SplitMovie,
  TEST_SET,
  TICKETS,
  TRAIN_SET,
  TrainStepMovie,
  VAL_SET,
  evalSet,
  trainLifecycle,
} from '../three/llm/TrainingLifecycleScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f2 = (v: number) => v.toFixed(2);
const pct = (v: number) => `${Math.round(v * 100)}%`;

const initEval = evalSet(INIT_PARAMS, TRAIN_SET);
const bestTrain = evalSet(BEST_SNAP.p, TRAIN_SET);
const bestVal = evalSet(BEST_SNAP.p, VAL_SET);
const testGood = evalSet(BEST_SNAP.p, TEST_SET, 1, 1);
const testSkew = evalSet(BEST_SNAP.p, TEST_SET, 0.45, 0.45);
const sampleTk = TRAIN_SET[5];
const sampleZ = BEST_SNAP.p.w1 * sampleTk.x1 + BEST_SNAP.p.w2 * sampleTk.x2 + BEST_SNAP.p.b;
const sampleP = predict(BEST_SNAP.p, sampleTk.x1, sampleTk.x2);

const FLOW = ['Big picture', 'Clean', 'Split', 'Forward', 'Loss', 'Backward', 'Checkpoint', 'Ship', 'Check', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="training lifecycle flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'From raw records to a learned model',
    body: (
      <>
        <p className="lsn-definition"><b>Model training</b> is the process of fitting a model's parameters to data by repeatedly computing predictions, measuring the error with a loss function, and updating the parameters with an optimizer, while a held-out validation set checks that the model generalizes.</p>
        <p><b>In plain words:</b> training means showing the model examples, measuring how wrong it is, nudging its numbers to be less wrong, and checking it on examples it has never seen.</p>
        <p>Every training run, whether a tiny classifier or a 70B language model, runs the same core loop: turn examples into numbers, compute a mistake score, nudge weights to shrink it, and verify on unseen data.</p>
        <p>Keep one concrete world on screen across this lesson: <b>{TICKETS.length} support tickets</b> scored by urgency cues (<code>x1</code>) and wait time (<code>x2</code>), labeled urgent (red, 1) or normal (blue, 0). Toggle between <b>Untrained</b> and <b>Trained</b>: random weights get only {pct(initEval.acc)} right (loss {f2(initEval.loss)}), while learned weights at epoch {BEST_EPOCH} reach {pct(bestTrain.acc)} (loss {f2(bestTrain.loss)}).</p>
      </>
    ),
    stage: at(0, <InitVsTrainedMovie />),
    takeaway: 'Models start with wrong random numbers; training iteratively turns data into weights that lower mistakes.',
  },
  {
    title: 'Data collection and cleaning come first',
    body: (
      <>
        <p>Models copy the flaws in their inputs. Before splitting or training, the ingestion pipeline strips duplicates (which bias loss and inflate metrics), missing labels, and corrupt sensor or parser values.</p>
        <p>Toggle between the <b>Raw log</b> and <b>Cleaned</b> dataset. Adding just one corrupt normal ticket with an extreme cue score drags the fitted boundary away from real urgent tickets, raising training loss at epoch 35 from {f2(RUN_CLEAN[35].trainLoss)} to {f2(RUN_DIRTY[35].trainLoss)}.</p>
      </>
    ),
    stage: at(1, <DataCleanMovie />),
    takeaway: 'Clean duplicates, nulls and corrupt outliers before touching model hyperparameters.',
  },
  {
    title: 'Split first: train, validation and test',
    body: (
      <>
        <p>Never judge a model on the examples it memorized. We split the {TICKETS.length} clean tickets into three strict roles before computing any statistics:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Train ({TRAIN_SET.length} tickets)</b>Computes gradients and updates the weights.</li>
          <li style={def('#d97706')}><b>Validation ({VAL_SET.length} tickets)</b>Measures generalization every epoch to pick learning rates and the best checkpoint.</li>
          <li style={def('#7c3aed')}><b>Test ({TEST_SET.length} tickets)</b>Locked away until the end for one honest release score.</li>
        </ul>
        <p>Toggle <b>Scale before split</b>: computing feature means across all {TICKETS.length} tickets before splitting leaks held-out statistics into training.</p>
      </>
    ),
    stage: at(2, <SplitMovie />),
    takeaway: 'Split first, then fit scalers or tokenizers on Train only; touch Test once before shipping.',
  },
  {
    title: 'The model: forward pass from features to probability',
    body: (
      <>
        <p>A model is a parameterized function mapping inputs to a prediction. Our tiny classifier has three learned numbers (<code>w1</code>, <code>w2</code>, <code>b</code>) that combine a ticket's features into a raw score (<b>logit</b>) <code>z</code> and squash it through <b>sigmoid</b> into a probability in <code>[0, 1]</code>:</p>
        <Tex block>{String.raw`z = w_1 x_1 + w_2 x_2 + b, \qquad p = \sigma(z) = \frac{1}{1 + e^{-z}}`}</Tex>
        <p>{`For "${sampleTk.text}" (x1=${sampleTk.x1}, x2=${sampleTk.x2}), trained weights give z = ${f2(sampleZ)} and P(urgent) = ${f2(sampleP)}. Pick other tickets below to watch each forward pass.`}</p>
      </>
    ),
    stage: at(3, <ForwardMovie />),
    takeaway: 'The forward pass computes a weighted sum (or transformer stack) and turns logits into probabilities.',
  },
  {
    title: 'The loss function: one number for all mistakes',
    body: (
      <>
        <p>Classification accuracy jumps in flat steps, so gradients are zero almost everywhere. Instead, training minimizes smooth <b>binary cross-entropy loss</b>:</p>
        <Tex block>{String.raw`\mathcal{L} = -\frac{1}{N}\sum_{i=1}^{N}\Big[y_i \ln p_i + (1 - y_i)\ln(1 - p_i)\Big]`}</Tex>
        <p>Toggle <b>Untrained</b> vs <b>Trained</b>. Confident wrong predictions suffer steep <code>-ln(p)</code> spikes, driving initial mean loss to {f2(initEval.loss)}. Once learned weights push probabilities toward the true labels, mean loss drops to {f2(bestTrain.loss)}.</p>
      </>
    ),
    stage: at(4, <LossMovie />),
    takeaway: 'Cross-entropy turns every ticket error into a smooth, differentiable penalty for confident misses.',
  },
  {
    title: 'Backward pass and optimizer step',
    body: (
      <>
        <p>How do we know which way to nudge <code>w1</code>, <code>w2</code>, and <code>b</code>? Backpropagation applies the chain rule from the loss backward, yielding gradients <code>∂L/∂w1</code>, <code>∂L/∂w2</code>, and <code>∂L/∂b</code>. The optimizer then steps opposite the gradient:</p>
        <span className="lsn-formula">{`w <- w - lr * grad`}</span>
        <p>Watch the green decision boundary swing into place across 50 live steps as loss drops. Try switching learning rates: after 50 steps, tiny steps (<code>0.08</code>) have only reached loss {f2(trainLifecycle(50, 0.08)[50].trainLoss)}, <code>0.55</code> reaches {f2(trainLifecycle(50, 0.55)[50].trainLoss)} and <code>1.4</code> reaches {f2(trainLifecycle(50, 1.4)[50].trainLoss)}. On this easy problem bigger is faster; push the rate much higher and steps start to overshoot.</p>
      </>
    ),
    stage: at(5, <TrainStepMovie />),
    takeaway: 'Forward computes predictions; backward gets gradients; the optimizer steps weights downhill.',
  },
  {
    title: 'Validation loop and checkpoint selection',
    body: (
      <>
        <p>Training loss alone does not tell you whether the model generalizes, so after every epoch we also score the {VAL_SET.length} validation tickets and save a <b>checkpoint</b> (weights + optimizer + step state).</p>
        <p>Drag the epoch slider. On this small, clean dataset validation loss is still falling at the end: from <b>{f2(RUN_CLEAN[0].valLoss)}</b> at epoch 0 to <b>{f2(bestVal.loss)}</b> at epoch {BEST_EPOCH}, so here the best checkpoint is also the last one. On real data the validation curve usually bottoms out and turns upward while training loss keeps falling, because the model starts memorizing training noise. That is why trainers ship the checkpoint with the lowest validation loss, not automatically the last.</p>
      </>
    ),
    stage: at(6, <EvalCheckpointMovie />),
    takeaway: 'Never blindly ship the last epoch; checkpoint periodically and pick the lowest validation score.',
  },
  {
    title: 'Final test evaluation and shipping the bundle',
    body: (
      <>
        <p>Only after freezing the best checkpoint (epoch {BEST_EPOCH}) do we score the held-out <b>Test set</b> ({TEST_SET.length} tickets): {testGood.right}/{testGood.total} right ({pct(testGood.acc)}), loss {f2(testGood.loss)}.</p>
        <p>Shipping weights alone is a classic production bug. A model expects inputs prepared with the exact scaler or tokenizer used during training. Toggle <b>Forgot scaler</b> to see how training-serving skew shifts incoming features and drops test accuracy from {testGood.right}/{testGood.total} down to {testSkew.right}/{testSkew.total}.</p>
      </>
    ),
    stage: at(7, <ShipMovie />),
    takeaway: 'Package weights, exact preprocessing config and evaluation cards together to prevent training-serving skew.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa">
          <dt>Why split before normalization, oversampling or feature selection?</dt>
          <dd>Computing means, variances or synthetic neighbors on the combined dataset leaks held-out information into training, making validation and test scores look falsely optimistic.</dd>
          <dt>Why minimize cross-entropy instead of directly optimizing accuracy?</dt>
          <dd>Accuracy is a flat step function whose derivative is zero almost everywhere. Cross-entropy is smooth and penalizes confident wrong predictions heavily, providing clear gradients at every step.</dd>
          <dt>Why keep both a validation set and a separate test set?</dt>
          <dd>Every time you pick a learning rate, architecture or stop epoch using the validation set, you leak information into those choices. A touched-once test set gives an unbiased estimate of real-world performance.</dd>
          <dt>Why not always deploy the final epoch checkpoint?</dt>
          <dd>Weights can keep sharpening on training noise after generalization peaks, so validation loss climbs while training loss still falls. Early stopping selects the checkpoint with minimum validation loss, which may or may not be the last one.</dd>
          <dt>What is training-serving skew?</dt>
          <dd>Any mismatch between how inputs are transformed at training time vs inference time (different scalers, tokenizers or chat templates), which silently degrades production accuracy even when offline evals passed.</dd>
        </dl>
      </>
    ),
    stage: at(8, <LifecycleInterviewMovie />),
    takeaway: 'Every lifecycle bug maps to data leakage, bad objectives, missing checkpoints or serving skew.',
  },
  {
    title: 'Recap: one continuous loop',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>Data & Clean:</b> remove duplicates, missing labels and corrupt outliers.</li>
          <li><b>Split:</b> isolate Train, Validation and Test before computing any feature stats.</li>
          <li><b>Forward & Loss:</b> map features to logits and probabilities, score mistakes with cross-entropy.</li>
          <li><b>Backward & Step:</b> compute gradients and update weights with an optimizer.</li>
          <li><b>Eval, Checkpoint & Ship:</b> pick the lowest-validation checkpoint, verify once on Test, and deploy weights with matching preprocessing.</li>
        </ol>
        <p>Next: how to diagnose a training run in flight by reading its training and validation loss curves.</p>
      </>
    ),
    stage: at(9, <LifecycleRecapMovie />),
    takeaway: 'Training is a disciplined pipeline: clean data -> leak-free split -> train step -> checkpoint -> verified ship.',
  },
];

export default function TrainingLifecycle({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
