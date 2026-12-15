import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { IdeaMovie, loraParams, MergeMovie, RANK_ERR, RankMovie, SizeMovie } from '../three/llm/LoraScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const fmt = (n: number) => n.toLocaleString('en-US');

const FLOW = ['Problem', 'B and A', 'Rank', 'Savings', 'Merge', 'Recipe', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="lora flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The problem: full fine-tuning is too expensive',
    body: (
      <>
        <p className="lsn-definition"><b>LoRA (low-rank adaptation)</b> fine-tunes a model by freezing its original weights and training a small update for selected weight matrices, written as the product of two thin matrices B·A of rank r, so only a tiny fraction of parameters is trained and stored.</p>
        <p><b>In plain words:</b> instead of retraining the whole model, we keep it frozen and train a small add-on that nudges it toward the new task.</p>
        <p>Full fine-tuning a 7 B model needs about 112 GB of training state (16 bytes per parameter, from the SFT lesson) and produces a full 14 GB copy of the model for every task. Yet the <i>change</i> fine-tuning makes to each weight matrix turns out to be simple: it lives in a few directions, it is <b>low-rank</b>.</p>
        <p><b>LoRA</b> (Low-Rank Adaptation, Hu et al. 2021) exploits this. It freezes every original weight <Tex>{'W'}</Tex> and learns the update as a product of two thin matrices:</p>
        <Tex block>{String.raw`h = W x + \frac{\alpha}{r}\,B A\,x, \qquad B \in \mathbb{R}^{d \times r},\; A \in \mathbb{R}^{r \times k},\; r \ll d`}</Tex>
      </>
    ),
    stage: at(0, <IdeaMovie />),
    takeaway: 'Freeze W; learn ΔW = B·A with a small rank r.',
  },
  {
    title: 'Watching B and A learn',
    body: (
      <>
        <p>Here one 8×8 weight matrix needs an update ΔW that has two strong directions. LoRA learns B (8×r) and A (r×8) by gradient descent; the stage runs the real optimisation.</p>
        <ul className="lsn-defs">
          <li style={def('#64748b')}><b>W</b>Frozen: no gradients, no optimizer state.</li>
          <li style={def('#c2410c')}><b>B starts at zero</b>So B·A = 0 at step 0 and training starts exactly from the pretrained model. A starts random.</li>
          <li style={def('#2563eb')}><b>α / r</b>A scaling factor so the learning rate does not need retuning when you change r (commonly α = 2r or α = 16).</li>
        </ul>
        <p>Switch between rank 1, 2 and 4 and watch the error.</p>
      </>
    ),
    stage: at(1, <IdeaMovie />),
    takeaway: 'B = 0 at start, A random; only B and A receive gradients.',
  },
  {
    title: 'Choosing the rank',
    body: (
      <>
        <p>{`After 3,000 gradient steps the relative error is ${pct(RANK_ERR[0].err)} at rank 1, ${pct(RANK_ERR[1].err)} at rank 2 and ${pct(RANK_ERR[2].err)} at rank 4. Rank 1 cannot express two directions; once r matches the true rank, more rank buys almost nothing.`}</p>
        <p>Real fine-tunes behave similarly: r = 8 to 64 is typical. Bigger rank helps when the new task is far from pretraining (new language, heavy domain shift); for style and format changes, small ranks are enough.</p>
      </>
    ),
    stage: at(2, <RankMovie />),
    takeaway: 'Rank only needs to match how many directions the update really uses; 8–64 is typical.',
  },
  {
    title: 'What it saves on a real model',
    body: (
      <>
        <p>{`Llama-2-7B has 32 layers with 4096×4096 attention projections. LoRA with r = 16 on the query and value matrices trains ${fmt(loraParams(16, 2))} parameters, about 0.12% of the 6.74 B in the model.`}</p>
        <p>Only those parameters need gradients and Adam states, so training memory is dominated by the frozen weights (2 bytes/param in bf16 ≈ 13.5 GB) instead of 16 bytes/param. The trained adapter is a file of tens of MB instead of a 14 GB checkpoint.</p>
        <p>Where to put adapters: the original paper used W<sub>q</sub> and W<sub>v</sub>; today it is common to target all linear layers (q, k, v, o and the MLP), which usually gives better quality for slightly more parameters.</p>
      </>
    ),
    stage: at(3, <SizeMovie />),
    takeaway: 'r=16 on q,v of a 7B model ≈ 8.4 M trainable parameters (0.12%).',
  },
  {
    title: 'Merging and serving adapters',
    body: (
      <>
        <p>After training you can fold the adapter into the weights once:</p>
        <Tex block>{String.raw`W' = W + \frac{\alpha}{r} B A`}</Tex>
        <p>W′ is an ordinary matrix, so inference is exactly as fast as the base model: no extra latency. Alternatively keep adapters separate: one base model in GPU memory can serve hundreds of customer-specific adapters, swapped per request (vLLM and LoRAX do this).</p>
      </>
    ),
    stage: at(4, <MergeMovie />),
    takeaway: 'Merge for zero overhead, or keep adapters separate to serve many tasks from one base.',
  },
  {
    title: 'Recipe and pitfalls',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Load the base model, attach LoRA with PEFT: <code>LoraConfig(r=16, lora_alpha=32, target_modules=[...], lora_dropout=0.05)</code>.</li>
          <li>Use a higher learning rate than full fine-tuning (about 1e-4 to 2e-4), since only the small matrices move.</li>
          <li>Train 1–3 epochs with loss masking on responses (SFT lesson); evaluate on held-out tasks.</li>
          <li>Merge, or save the adapter alone.</li>
        </ol>
        <p>LoRA learns less and forgets less than full fine-tuning: excellent for behaviour and format, weaker for injecting lots of new knowledge. To fit bigger models on one GPU, combine it with a 4-bit base model: QLoRA, next lesson.</p>
      </>
    ),
    stage: at(5, <RankMovie />),
    takeaway: 'lr ≈ 1e-4–2e-4, r 8–64, target all linear layers; LoRA forgets less but learns less.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Explain LoRA in one sentence.</dt><dd>Freeze the pretrained weights and learn each weight update as a low-rank product B·A, training only B and A.</dd></dl>
        <dl className="lsn-qa"><dt>Why initialise B to zero?</dt><dd>So B·A = 0 at the start and the adapted model is exactly the base model; training then moves smoothly away from it.</dd></dl>
        <dl className="lsn-qa"><dt>Does LoRA add inference latency?</dt><dd>Not if you merge W′ = W + (α/r)BA; unmerged adapters add a small extra matmul but allow swapping adapters per request.</dd></dl>
        <dl className="lsn-qa"><dt>How many parameters does r=16 on q and v of Llama-2-7B train?</dt><dd>32 layers × 2 matrices × 2 × 4096 × 16 ≈ 8.4 M, about 0.12% of the model.</dd></dl>
        <dl className="lsn-qa"><dt>When is full fine-tuning better than LoRA?</dt><dd>When the task needs large changes (new language, large new knowledge) and you have the compute; LoRA is better for limited compute, many tasks, and avoiding forgetting.</dd></dl>
      </>
    ),
    stage: at(6, <SizeMovie />),
    takeaway: 'Frozen W, low-rank BA, B=0 init, α/r scaling, merge, param maths.',
  },
];

export default function Lora({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
