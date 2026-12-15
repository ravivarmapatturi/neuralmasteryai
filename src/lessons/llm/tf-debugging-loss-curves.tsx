import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  DebuggingInterviewMovie,
  DebuggingRecapMovie,
  HealthyRunMovie,
  OVERFIT_MIN_VAL,
  OverfitMovie,
  RUN_CLIP_ONLY,
  RUN_COSINE,
  RUN_GOOD,
  RUN_HIGH_DIV,
  RUN_HIGH_OSC,
  RUN_LOW,
  RUN_NO_ZERO,
  RUN_OVERFIT,
  RUN_REG,
  RUN_SHUFFLED,
  RUN_UNDERFIT,
  RUN_WARM_CLIP,
  RegularizeMovie,
  ScheduleMovie,
  TooHighLrMovie,
  TooLowLrMovie,
  TRAIN_PTS,
  UnderfitBugMovie,
  VAL_PTS,
  WarmupClipMovie,
} from '../three/llm/DebuggingLossCurvesScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f3 = (v: number) => (v > 9.9 ? '>9.9' : v.toFixed(3));

const FLOW = ['Healthy', 'LR too high', 'LR too low', 'Overfitting', 'Bugs', 'Warmup & clip', 'Schedule', 'Regularize', 'Check', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="debugging loss curves flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'What a healthy training curve looks like',
    body: (
      <>
        <p className="lsn-definition">A <b>loss curve</b> plots training and validation loss against training steps; reading its shape diagnoses a run: divergence (learning rate too high), slow progress (too low), a plateau (underfitting) or a widening train–validation gap (overfitting).</p>
        <p><b>In plain words:</b> the shape of the loss line over time tells you what is wrong with a training run, the way a fever chart tells a doctor what to look for.</p>
        <p>When a training job runs for hours or days, loss curves are your dashboard. Before spotting broken runs, you need to know what healthy looks like.</p>
        <p>Keep one concrete run on screen: an 8-basis model fitting <b>{TRAIN_PTS.length} noisy training points</b> (blue) and tested on <b>{VAL_PTS.length} validation points</b> (amber). At learning rate <code>lr = 0.08</code> with light weight decay, training loss falls smoothly from <b>{f3(RUN_GOOD[0].tl)}</b> to <b>{f3(RUN_GOOD[120].tl)}</b> while validation drops from <b>{f3(RUN_GOOD[0].vl)}</b> to <b>{f3(RUN_GOOD[120].vl)}</b>.</p>
      </>
    ),
    stage: at(0, <HealthyRunMovie />),
    takeaway: 'Healthy curve = fast initial drop, smooth flattening, and validation closely following training.',
  },
  {
    title: 'Learning rate too high: spikes and divergence',
    body: (
      <>
        <p>Gradient descent steps against the slope by <code>lr × grad</code>. Near a bowl bottom with curvature <code>λ_max</code>, any step larger than <code>2 / λ_max</code> jumps straight past the bottom and higher up the opposite wall.</p>
        <p>Switch between the three learning rates on the exact same run: at <code>0.96</code> training loss first dips to {f3(RUN_HIGH_OSC[10].tl)} by step 10, then bounces back up and is already {f3(RUN_HIGH_OSC[60].tl)} by step 60; at <code>1.06</code> it grows from the very first steps ({f3(RUN_HIGH_DIV[10].tl)} at step 10), each overshoot multiplying the error until loss runs off the chart (and eventually hits <code>NaN</code> in fp16/fp32).</p>
      </>
    ),
    stage: at(1, <TooHighLrMovie />),
    takeaway: 'Loss spiking or hitting NaN within early steps almost always means LR is too high or gradients are unclipped.',
  },
  {
    title: 'Learning rate too low: the slow crawl',
    body: (
      <>
        <p>Turning the learning rate way down avoids explosions, at a steep price. Toggle between <code>lr = 0.004</code> and <code>0.08</code> over the same 120 compute steps.</p>
        <p>At <code>0.004</code>, training loss crawls down to only <b>{f3(RUN_LOW[120].tl)}</b> — more than 3× worse than the healthy run's <b>{f3(RUN_GOOD[120].tl)}</b>. Notice the gradient norm stays healthy: the signal exists, the optimizer is just taking tiny steps.</p>
      </>
    ),
    stage: at(2, <TooLowLrMovie />),
    takeaway: 'A steady, nearly flat downward slope with healthy gradient norms means LR is too low.',
  },
  {
    title: 'Overfitting: the widening train / validation gap',
    body: (
      <>
        <p>With weight decay removed (<code>λ = 0</code>), watch what happens over 200 steps. During the first ~10 steps, the model learns the shared <code>sin(1.7x)</code> signal and validation drops to <b>{f3(OVERFIT_MIN_VAL.vl)}</b>.</p>
        <p>After step {OVERFIT_MIN_VAL.step}, the extra basis bumps begin chasing noise on the 8 training dots. Training loss keeps falling to <b>{f3(RUN_OVERFIT[200].tl)}</b>, while validation climbs back up to <b>{f3(RUN_OVERFIT[200].vl)}</b> — a generalization gap of <b>+{f3(RUN_OVERFIT[200].vl - RUN_OVERFIT[200].tl)}</b>.</p>
      </>
    ),
    stage: at(3, <OverfitMovie />),
    takeaway: 'Train falling while validation rises is classic overfitting: the model is memorizing training noise.',
  },
  {
    title: 'Underfitting and silent code bugs',
    body: (
      <>
        <p>Not every flat or broken curve is a learning-rate problem. Switch through three distinct failure shapes on the same dataset:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Underfitting (linear only)</b>Both train ({f3(RUN_UNDERFIT[120].tl)}) and val ({f3(RUN_UNDERFIT[120].vl)}) plateau high together — the model lacks capacity.</li>
          <li style={def('#d97706')}><b>Broken labels / inputs</b>Loss sits flat near {f3(RUN_SHUFFLED[120].tl)} (like cross-entropy stuck at ln(C)) — inspect one decoded batch.</li>
          <li style={def('#dc2626')}><b>Forgot zero_grad()</b>Old gradients keep adding up step after step ({f3(RUN_NO_ZERO[RUN_NO_ZERO.length - 1].tl)}), turning small updates into wild oscillations.</li>
        </ul>
      </>
    ),
    stage: at(4, <UnderfitBugMovie />),
    takeaway: 'High train + high val = underfitting; flat at random floor = data/grad bug; steady runaway = missing zero_grad().',
  },
  {
    title: 'Fix 1: LR warmup and gradient clipping',
    body: (
      <>
        <p>Large models often hit steep gradient spikes right at initialization when weights and Adam second-moment estimates are uncalibrated. Two standard guards tame the exploding <code>lr = 1.06</code> run:</p>
        <Tex block>{String.raw`\text{if } \|g\|_2 > c: \quad g \leftarrow g \cdot \frac{c}{\|g\|_2}, \qquad \eta_t = \eta_{\max}\cdot \min\!\left(1, \frac{t}{T_{\text{warm}}}\right)`}</Tex>
        <p>Toggle through <b>No fixes</b>, <b>+ Grad clip (0.75)</b>, and <b>+ Warmup + Clip</b>: clipping caps outlier gradient norms while warmup eases LR up over 24 steps, bringing final train loss safely to <b>{f3(RUN_WARM_CLIP[120].tl)}</b>, against {f3(RUN_HIGH_DIV[120].tl)} with no fixes and {f3(RUN_CLIP_ONLY[120].tl)} with clipping alone. (The warmup run also decays the rate along a cosine after warmup, the schedule of the next step.)</p>
      </>
    ),
    stage: at(5, <WarmupClipMovie />),
    takeaway: 'Linear warmup protects early steps; gradient norm clipping stops sudden batch spikes from wrecking weights.',
  },
  {
    title: 'Fix 2: Learning-rate schedules (cosine decay)',
    body: (
      <>
        <p>A single constant learning rate forces a compromise: fast enough to cross flat regions early, yet small enough not to bounce around the narrow minimum later.</p>
        <p><b>Warmup + cosine decay</b> solves both. Start at <code>lr = 0.25</code> to cover ground fast, then smoothly decay toward <code>0.01</code> along a half-cosine curve. Validation loss settles cleanly at <b>{f3(RUN_COSINE[120].vl)}</b>, beating both constant low LR (<b>{f3(RUN_LOW[120].vl)}</b>) and constant moderate LR.</p>
      </>
    ),
    stage: at(6, <ScheduleMovie />),
    takeaway: 'Use a schedule: high LR early to escape high loss, small LR late to settle inside the minimum.',
  },
  {
    title: 'Fix 3: Fixing overfitting (weight decay & early stopping)',
    body: (
      <>
        <p>When train loss drops far below validation loss, the model needs inductive pressure against memorizing noise. Toggle the three options on our 200-step overfitting run:</p>
        <ol className="lsn-steps">
          <li><b>Weight decay (AdamW / L2, λ = 0.35):</b> shrinks sharp high-frequency weights every step, cutting val loss over 4× from <b>{f3(RUN_OVERFIT[200].vl)}</b> down to <b>{f3(RUN_REG[200].vl)}</b>.</li>
          <li><b>Early stopping:</b> stops or restores the checkpoint at step {OVERFIT_MIN_VAL.step} (val <b>{f3(OVERFIT_MIN_VAL.vl)}</b>) before memorization begins.</li>
          <li><b>Data & dropout:</b> adding more real examples or randomly dropping activations prevents any single path from memorizing outliers.</li>
        </ol>
      </>
    ),
    stage: at(7, <RegularizeMovie />),
    takeaway: 'Fix overfitting by cutting noise memorization: more data, weight decay, dropout and early stopping.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa">
          <dt>Training loss spikes to NaN on step 15. What do you check first?</dt>
          <dd>Check learning rate (lower 3-10x or add linear warmup), add gradient clipping (max_norm=1.0), verify no NaN/Inf in the batch inputs or labels, and check mixed-precision scaling (switch fp16 to bf16 if available).</dd>
          <dt>Training loss stays completely flat near ln(V). What are the top suspects?</dt>
          <dd>LR orders of magnitude too small, broken gradient flow (detached tensors, frozen params, or forgot optimizer.step()), or corrupted data/shuffled labels where input carries no signal.</dd>
          <dt>Validation loss is lower than training loss. Is that a bug?</dt>
          <dd>Often no: dropout and heavy augmentation stay active during training (raising train loss) and turn off during eval(), and train loss is averaged over earlier worse steps in the epoch while val runs at the end. Still rule out data leakage.</dd>
          <dt>Train loss keeps falling toward zero while val loss climbs. What is happening and how do you fix it?</dt>
          <dd>Overfitting to training noise (like step {OVERFIT_MIN_VAL.step} → 200 here, where val climbed from {f3(OVERFIT_MIN_VAL.vl)} to {f3(RUN_OVERFIT[200].vl)}). Add more/better data, increase weight decay or dropout, or restore the earlier best checkpoint.</dd>
          <dt>How do you tell LR too low from underfitting?</dt>
          <dd>Check if train loss is still steadily sloping down (just slowly) with healthy gradient norms, and try a 3-10x higher LR or an LR range test. If a higher LR also plateaus at high train+val loss, increase model capacity.</dd>
        </dl>
      </>
    ),
    stage: at(8, <DebuggingInterviewMovie />),
    takeaway: 'Every curve shape points to a small list of root causes: curvature, gradient scale, capacity or noise.',
  },
  {
    title: 'Recap: diagnose before you tune',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>Loss spikes / NaN:</b> lower LR, add warmup, clip gradient norms.</li>
          <li><b>Crawling slope:</b> raise LR or check schedule; flat at random floor means inspect batch & grads.</li>
          <li><b>Both high & flat:</b> underfitting — increase model capacity or remove excess regularization.</li>
          <li><b>Train drops, Val climbs:</b> overfitting — add data, weight decay, dropout, or early stopping.</li>
        </ol>
        <p>Next: once your single-GPU run is healthy, how do we scale training across dozens or thousands of GPUs?</p>
      </>
    ),
    stage: at(9, <DebuggingRecapMovie />),
    takeaway: 'Read both curves together: diagnose optimization vs capacity vs generalization before changing knobs.',
  },
];

export default function DebuggingLossCurves({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
