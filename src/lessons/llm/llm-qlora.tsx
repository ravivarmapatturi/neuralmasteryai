import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { FlowMovie, GridMovie, INT4, memGB, MemMovie, NF4, rmse } from '../three/llm/QloraScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const e3 = (v: number) => (v * 1000).toFixed(3);

const FLOW = ['Memory wall', '4-bit', 'NF4', 'Three tricks', 'Memory bill', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="qlora flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'LoRA still needs the whole base model in memory',
    body: (
      <>
        <p className="lsn-definition"><b>QLoRA</b> fine-tunes a model by loading its frozen base weights in 4-bit (NF4) quantized form and training LoRA adapters in higher precision on top, cutting memory enough to fine-tune large models on a single GPU with little quality loss.</p>
        <p><b>In plain words:</b> we squeeze the frozen model into a quarter of the space so it fits on one graphics card, then train a small add-on on top as before.</p>
        <p>LoRA trains only small adapters, but the frozen base weights still sit on the GPU in bf16: 2 bytes per parameter. A 65 B model needs 130 GB just to be loaded, before any training.</p>
        <p><b>QLoRA</b> (Dettmers et al. 2023) stores the frozen base in <b>4 bits</b> per weight instead of 16, and trains LoRA adapters on top in bf16. Quality matched 16-bit fine-tuning in the paper's experiments, and a 65 B model fit on a single 48 GB GPU.</p>
      </>
    ),
    stage: at(0, <MemMovie />),
    takeaway: 'QLoRA = 4-bit frozen base + bf16 LoRA adapters.',
  },
  {
    title: 'How 4-bit quantization works',
    body: (
      <>
        <p>Weights are split into blocks of 64. Each block is divided by its largest absolute value (absmax) so it lies in [−1, 1]; each weight is then replaced by the index (0–15) of the nearest of 16 fixed levels. Storing an index takes 4 bits; the block keeps one scale:</p>
        <Tex block>{String.raw`\hat w = c \cdot q_{\,\operatorname{argmin}_j |w/c - q_j|}, \qquad c = \max_{i \in \text{block}} |w_i|`}</Tex>
        <p>Per-block scales keep one outlier weight from wrecking the precision of the whole matrix.</p>
      </>
    ),
    stage: at(1, <GridMovie />),
    takeaway: 'Blocks of 64, divide by absmax, store a 4-bit index into a 16-level table.',
  },
  {
    title: 'NF4: levels where the weights are',
    body: (
      <>
        <p>Trained weights are roughly normally distributed: most are near zero, few are large. Evenly spaced int4 levels waste many of the 16 slots on the sparse tails. <b>NormalFloat4 (NF4)</b> places the levels at quantiles of a normal distribution so each level is used about equally often.</p>
        <p>{`On the same 64 weights, RMS quantization error is ${e3(rmse(INT4))} × 10⁻³ with int4 and ${e3(rmse(NF4))} × 10⁻³ with NF4. On one small block the gain is modest; averaged over billions of weights it adds up, and NF4 is information-theoretically optimal for normal data. Toggle and watch how evenly the levels fill.`}</p>
      </>
    ),
    stage: at(2, <GridMovie />),
    takeaway: 'NF4 spends its 16 levels where the weights are dense, lowering error vs uniform int4.',
  },
  {
    title: 'The three tricks of QLoRA',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#7c3aed')}><b>NF4</b>4-bit storage tuned for normally distributed weights.</li>
          <li style={def('#2563eb')}><b>Double quantization</b>The per-block scales are themselves quantized to 8 bits, cutting their overhead from 0.5 to about 0.127 bits per parameter.</li>
          <li style={def('#c2410c')}><b>Paged optimizers</b>Adam states can spill to CPU memory during spikes (long sequences) instead of crashing with out-of-memory.</li>
        </ul>
        <p>During the forward and backward pass each 4-bit block is dequantized to bf16 just in time; the maths runs in bf16, the storage stays 4-bit. Gradients reach B and A; the base never changes.</p>
      </>
    ),
    stage: at(3, <FlowMovie />),
    takeaway: 'NF4 + double quantization + paged optimizers; compute in bf16, store in 4 bits.',
  },
  {
    title: 'The memory bill',
    body: (
      <>
        <p>{`For a 65 B model: full fine-tuning ≈ ${memGB(65, 0).toFixed(0)} GB, LoRA on a bf16 base ≈ ${memGB(65, 1).toFixed(0)} GB, QLoRA ≈ ${memGB(65, 2).toFixed(0)} GB. For 7 B, QLoRA needs about ${memGB(7, 2).toFixed(1)} GB plus activations, which fits a consumer 24 GB GPU or a free Colab T4 with short sequences.`}</p>
        <p>The cost: dequantizing every step makes QLoRA training around 30% slower than LoRA, and some precision is lost. Common practice is to merge the adapter into a bf16 copy of the base for serving.</p>
      </>
    ),
    stage: at(4, <MemMovie />),
    takeaway: 'QLoRA ≈ 0.5 bytes/param for the base: 65 B on one 48 GB GPU, 7 B on a consumer GPU.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is QLoRA?</dt><dd>LoRA fine-tuning on top of a frozen base model quantized to 4-bit NF4, with double quantization and paged optimizers; adapters and compute stay in bf16.</dd></dl>
        <dl className="lsn-qa"><dt>Why NF4 instead of int4?</dt><dd>Weights are near-normal; NF4 levels are normal quantiles, so each level is used equally and the quantization error is lower than evenly spaced levels.</dd></dl>
        <dl className="lsn-qa"><dt>What is double quantization?</dt><dd>Quantizing the per-block absmax scales themselves (to 8 bits) to cut their memory overhead from ~0.5 to ~0.127 bits per parameter.</dd></dl>
        <dl className="lsn-qa"><dt>Are gradients computed in 4 bits?</dt><dd>No. Blocks are dequantized to bf16 for each matmul; only storage is 4-bit, and only the LoRA weights get updated.</dd></dl>
        <dl className="lsn-qa"><dt>What does QLoRA cost compared with LoRA?</dt><dd>Slower training (dequantization overhead) and a small accuracy risk; the gain is ~4× less memory for the base model.</dd></dl>
      </>
    ),
    stage: at(5, <GridMovie />),
    takeaway: 'NF4, absmax blocks, double quant, paged optimizers, bf16 compute.',
  },
];

export default function Qlora({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
