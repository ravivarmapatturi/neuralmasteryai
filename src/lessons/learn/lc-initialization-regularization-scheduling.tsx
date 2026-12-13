import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DROP, DropMovie, LR_TABLE, NOISY, SchedMovie, SpreadMovie, spread } from '../three/learn/InitScheduleScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const e2 = (v: number) => v.toExponential(2);
const fin = (k: string) => NOISY.find((n) => n.k === k)!.loss.at(-1)!.toFixed(3);
const lr = (s: number) => LR_TABLE.find((x) => x.s === s)!.lr.toExponential(1);

const FLOW = ['Starting point', 'Xavier & He', 'Regularisation', 'Soft targets & stops', 'LR over time', 'Schedules', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="initialization regularization scheduling flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Why the starting point matters',
    body: (
      <>
        <p className="lsn-definition"><b>Weight initialization</b> sets starting parameter values so signals neither vanish nor explode (Xavier, He). <b>Regularization</b> (weight decay, dropout) discourages overfitting. A <b>learning-rate schedule</b> (warmup, cosine decay) changes the step size during training.</p>
        <p><b>In plain words:</b> three practical controls decide whether training works at all: where the weights start, what stops the model from memorising, and how the step size changes as training goes on.</p>
        <p>Two things go wrong with a bad start. <b>Symmetry</b>: if every weight in a layer is equal, every neuron computes the same thing and gets the same gradient forever. <b>Scale</b>: a pre-activation is a sum over n inputs, so variances add:</p>
        <Tex block>{String.raw`\operatorname{Var}(z) = n\,\operatorname{Var}(w)\,\operatorname{Var}(x)`}</Tex>
        <p>Each layer multiplies the signal's variance by n·Var(w). Over L layers that factor is raised to the L-th power: slightly below 1 and the signal vanishes, slightly above and it explodes.</p>
      </>
    ),
    stage: at(0, <SpreadMovie />),
    takeaway: 'Random (not equal) weights, with variance chosen so n·Var(w) keeps the signal steady.',
  },
  {
    title: 'Xavier and He, measured through 50 layers',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Xavier / Glorot</b><Tex>{'\\operatorname{Var}(w) = 2/(n_\\text{in}+n_\\text{out})'}</Tex>, or 1/n (LeCun): for tanh-like activations.</li>
          <li style={def('#dc2626')}><b>He / Kaiming</b><Tex>{'\\operatorname{Var}(w) = 2/n_\\text{in}'}</Tex>: ReLU zeroes half its inputs and halves the second moment, so double the variance.</li>
        </ul>
        <p>{`The stage pushes a random batch through 50 untrained 64-wide layers. With ReLU: N(0, 0.01²) leaves a spread of ${e2(spread('relu', 'small')[49])}, Xavier ${e2(spread('relu', 'xavier')[49])}, He ${e2(spread('relu', 'he')[49])}. With tanh, Xavier keeps ${e2(spread('tanh', 'xavier')[49])}: a slow decline, as tanh squashes large values.`}</p>
        <p>Residual networks add a twist: scale down the last layer of each residual branch so the sum does not grow with depth.</p>
      </>
    ),
    stage: at(1, <SpreadMovie />),
    takeaway: 'Xavier for tanh, He for ReLU; biases start at zero.',
  },
  {
    title: 'Regularization: penalties and noise',
    body: (
      <>
        <p>A network with millions of parameters can memorise its training set. Regularization pushes it towards solutions that generalise.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>L2 / weight decay</b>Prefers small weights (use AdamW's decoupled form with Adam).</li>
          <li style={def('#f59e0b')}><b>Dropout</b>Zero each activation with probability p in training and scale survivors by 1/(1−p), so expected values are unchanged and inference needs no fix.</li>
          <li style={def('#16a34a')}><b>Augmentation</b>Crops, flips, mixup: transformations that should not change the label.</li>
        </ul>
        <p>{`On the stage, p = 0.5 zeroes half of 20 activations and doubles the rest. Over 10,000 random masks the average sum is ${DROP.mean.toFixed(2)} against ${DROP.exact.toFixed(2)} with no dropout.`}</p>
      </>
    ),
    stage: at(2, <DropMovie />),
    takeaway: 'Dropout scales survivors by 1/(1−p): same expectation, nothing to change at inference.',
  },
  {
    title: 'Softer targets, earlier stops, more data',
    body: (
      <>
        <p><b>Label smoothing</b> trains towards 0.9 instead of 1, so logits are not driven to infinity. <b>Early stopping</b> keeps the checkpoint with the lowest validation loss; limiting steps limits how far weights can travel, so it regularises for free.</p>
        <p>The strongest regulariser is more data. Large language models see each token about once and are often pretrained with little or no dropout: there is nothing to memorise.</p>
      </>
    ),
    stage: at(3, <DropMovie />),
    takeaway: 'Regularize in proportion to how much the model can memorise.',
  },
  {
    title: 'What the learning rate should do over time',
    body: (
      <>
        <p>With noisy mini-batch gradients, SGD does not settle at the bottom; it bounces with a size proportional to the learning rate. Large early steps explore; small late steps settle. Standard phases: warmup, bulk at peak, decay.</p>
        <Tex block>{String.raw`\alpha_t = \alpha_\text{min} + \tfrac12(\alpha_\text{max}-\alpha_\text{min})\left(1+\cos\tfrac{\pi t}{T}\right)`}</Tex>
        <p>{`The stage runs noisy SGD on ½θ² with identical noise under three schedules. Constant rate ends at loss ${fin('constant')}; cosine ${fin('cosine')}; warmup-stable-decay sits at the constant curve until step 1,600 and then falls to ${fin('wsd')} once the rate is cut.`}</p>
      </>
    ),
    stage: at(4, <SchedMovie />),
    takeaway: 'High rate explores, the decay phase settles: the loss drops when the rate drops.',
  },
  {
    title: 'Common schedules',
    body: (
      <>
        <p>{`Warmup + cosine for a 10,000-step run (peak 3e-4, 500 warmup steps, floor 3e-5): step 0 → ${lr(0)}, 250 → ${lr(250)}, 500 → ${lr(500)}, 5,000 → ${lr(5000)}, 9,999 → ${lr(9999)}.`}</p>
        <ol className="lsn-steps">
          <li><b>Step decay</b>: ×0.1 at fixed epochs (classic ResNet).</li>
          <li><b>Cosine</b> with warmup: the transformer standard.</li>
          <li><b>Warmup-stable-decay</b>: hold the peak, decay fast at the end; you can branch off checkpoints and decay any of them.</li>
          <li><b>One-cycle</b>, <b>reduce-on-plateau</b>, <b>linear decay</b> (BERT fine-tuning).</li>
        </ol>
        <p>Warmup matters for Adam: its early second-moment estimates are noisy, and big early steps can wreck a freshly initialised network.</p>
      </>
    ),
    stage: at(5, <SchedMovie />),
    takeaway: 'Warmup then cosine (or WSD) to ~10% of the peak.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why not initialise all weights to zero?</dt><dd>Every neuron in a layer would compute the same output and receive the same gradient, so they never become different.</dd></dl>
        <dl className="lsn-qa"><dt>Why does He init use 2/n?</dt><dd>ReLU zeroes half its inputs, halving the second moment each layer; doubling Var(w) keeps n·Var(w)·½ = 1.</dd></dl>
        <dl className="lsn-qa"><dt>How does dropout behave at inference?</dt><dd>It is switched off; inverted dropout already scaled survivors by 1/(1−p) in training, so no rescaling is needed.</dd></dl>
        <dl className="lsn-qa"><dt>Why decay the learning rate?</dt><dd>Gradient noise makes SGD bounce with amplitude proportional to the rate; lowering it lets the optimizer settle into the region it found.</dd></dl>
        <dl className="lsn-qa"><dt>Why warmup?</dt><dd>Early on, Adam's moment estimates and the freshly initialised network are unstable; ramping the rate up avoids huge destructive first steps.</dd></dl>
      </>
    ),
    stage: at(6, <SpreadMovie />),
    takeaway: 'He/Xavier init, regularize to taste, warmup then decay.',
  },
];

export default function InitRegSchedLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
