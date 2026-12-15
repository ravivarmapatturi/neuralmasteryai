import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  ActivationTrickMovie,
  BASE_MODEL_B,
  DataParallelMovie,
  DistributedInterviewMovie,
  DistributedRecapMovie,
  FsdpZeroMovie,
  MixedPrecisionMovie,
  PipelineParallelMovie,
  SingleGpuOomMovie,
  TensorParallelMovie,
  ThreeDParallelMovie,
  activationGB,
  pipelineStats,
  staticMemoryGB,
  zeroPerGpu,
} from '../three/llm/DistributedTrainingScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f1 = (v: number) => v.toFixed(1);
const f2 = (v: number) => v.toFixed(2);

const m7 = staticMemoryGB(BASE_MODEL_B);
const z1 = zeroPerGpu(7, 8, 'zero1');
const z2 = zeroPerGpu(7, 8, 'zero2');
const z3 = zeroPerGpu(7, 8, 'zero3');
const p4m4 = pipelineStats(4, 4);
const p4m16 = pipelineStats(4, 16);

const FLOW = ['Memory wall', 'Precision', 'Checkpointing', 'DDP', 'FSDP/ZeRO', 'Tensor', 'Pipeline', '3D', 'Check', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="distributed training flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Why one 80 GB GPU hits a wall',
    body: (
      <>
        <p className="lsn-definition"><b>Distributed training</b> spreads model training across many GPUs: <b>data parallelism</b> splits the batch, <b>FSDP/ZeRO</b> shards parameters, gradients and optimizer states, and <b>tensor and pipeline parallelism</b> split the model itself across devices.</p>
        <p><b>In plain words:</b> when a model is too big or too slow for one graphics card, we split the work, the data, or the model itself across many cards that talk to each other.</p>
        <p>Keep our running example on screen: training a <b>7B Transformer</b> (32 layers, <code>d = 4096</code>) with mixed-precision Adam. Even before counting batch activations, each parameter needs <b>16 bytes</b> of static training state:</p>
        <Tex block>{String.raw`\underbrace{2}_{\text{bf16 weights}} + \underbrace{2}_{\text{bf16 grads}} + \underbrace{4}_{\text{fp32 master}} + \underbrace{8}_{\text{Adam } m, v} = 16\text{ bytes/param} \implies 7\text{B} \times 16 = ${f1(m7.total)}\text{ GB}`}</Tex>
        <p>Add ~{f1(activationGB(4, false, true))} GB of activations for batch size 4 and total memory hits <b>{f1(m7.total + activationGB(4, false, true))} GB</b> — crashing immediately with <code>CUDA out of memory</code> on an 80 GB card. Toggle model sizes below to see where single-GPU training breaks.</p>
      </>
    ),
    stage: at(0, <SingleGpuOomMovie />),
    takeaway: 'Full Adam training uses ~16 bytes/param before activations: 7B needs 112 GB, overflowing one 80 GB GPU.',
  },
  {
    title: 'Mixed precision: BF16 vs FP16 vs FP32',
    body: (
      <>
        <p>Before adding GPUs, shrink compute time and activation memory on every GPU using <b>mixed precision</b>: run matrix multiplies in 16-bit on Tensor Cores (2–4× faster, half the activation bytes) while keeping FP32 master weights for the optimizer update.</p>
        <p>Toggle between the three formats. <b>FP16</b> shrinks the exponent to 5 bits, so values below its smallest number (about <code>6×10⁻⁸</code>) underflow to zero: a gradient like <code>1×10⁻⁸</code> is lost without a dynamic loss scaler, and anything under <code>6×10⁻⁵</code> already loses precision. <b>BF16</b> keeps all 8 FP32 exponent bits (up to <code>10³⁸</code>), giving 16-bit speed with zero loss scaling.</p>
      </>
    ),
    stage: at(1, <MixedPrecisionMovie />),
    takeaway: 'Use BF16 for forward/backward compute and FP32 master weights for optimizer steps.',
  },
  {
    title: 'Activation checkpointing and gradient accumulation',
    body: (
      <>
        <p>Long contexts and large batches blow up activation VRAM (all intermediate tensors saved for backpropagation). Two single-GPU techniques trade a little time for huge memory savings:</p>
        <ul className="lsn-defs">
          <li style={def('#0d9488')}><b>Activation checkpointing</b>Discard intermediate layer activations during forward and recompute each block during backward: ~33% extra compute, cuts activation memory ~6× ({f1(activationGB(8, false))} GB → {f1(activationGB(8, true))} GB at batch 8).</li>
          <li style={def('#2563eb')}><b>Gradient accumulation</b>Run micro-batch 2 four times, summing gradients before stepping: identical math to batch 8 with 4× smaller peak activations.</li>
        </ul>
      </>
    ),
    stage: at(2, <ActivationTrickMovie />),
    takeaway: 'Micro-batching + gradient accumulation + activation checkpointing control activation VRAM on any GPU count.',
  },
  {
    title: 'Data Parallelism (DDP) and Ring All-Reduce',
    body: (
      <>
        <p>When a model fits in VRAM (say 1B–3B, or after sharding) and you want faster throughput over huge corpora, use <b>Distributed Data Parallelism (DDP)</b>: copy the model onto <code>K</code> GPUs, feed each GPU a different data shard, and average gradients every step via <b>Ring All-Reduce</b>.</p>
        <p>Watch the 4 GPUs compute distinct local gradients (<code>0.80, -0.20, 0.40, 0.60</code>) and synchronize to the exact average <code>0.40</code>. Toggle <b>No sync</b> to see replicas diverge. DDP overlaps backward buckets with All-Reduce, but every GPU still stores the full 112 GB state for 7B.</p>
      </>
    ),
    stage: at(3, <DataParallelMovie />),
    takeaway: 'DDP splits data across GPUs and averages gradients with All-Reduce, but replicates full model memory.',
  },
  {
    title: 'FSDP and ZeRO sharding: splitting the 112 GB state',
    body: (
      <>
        <p><b>PyTorch FSDP</b> and <b>DeepSpeed ZeRO</b> remove DDP's redundancy by sharding model state across <code>K</code> GPUs instead of replicating it. Pick a stage on our 7B model across 8 GPUs:</p>
        <ol className="lsn-steps">
          <li><b>ZeRO-1 (shard optimizer):</b> cuts 112.0 GB down to <b>{f1(z1.total)} GB/GPU</b> — already fits on 80 GB!</li>
          <li><b>ZeRO-2 (+ shard gradients):</b> drops further to <b>{f2(z2.total)} GB/GPU</b> with no extra communication vs DDP.</li>
          <li><b>ZeRO-3 / FSDP (+ shard parameters):</b> drops all the way to <b>{f1(z3.total)} GB/GPU</b> (<code>112 / 8</code>), gathering each layer's weights on the fly right before compute (~1.5× communication volume).</li>
        </ol>
      </>
    ),
    stage: at(4, <FsdpZeroMovie />),
    takeaway: 'FSDP/ZeRO shards optimizer, gradients and weights across GPUs: 112 GB -> 14 GB/GPU across 8 GPUs.',
  },
  {
    title: 'Tensor Parallelism: splitting one layer inside a node',
    body: (
      <>
        <p>For 70B+ models or massive batches, even one layer's matrix multiplies are too wide or slow for a single GPU. <b>Tensor Parallelism (TP)</b> slices individual weight matrices across <code>T</code> GPUs (Megatron-LM style: column-parallel first linear, row-parallel second linear).</p>
        <p>Every Transformer layer needs <b>2 All-Reduces on activations</b> inside the critical path. Toggle <b>NVLink (900 GB/s)</b> vs <b>Ethernet (50 GB/s)</b>: TP flies inside an 8-GPU NVLink server, but stalls across slower network cables between nodes.</p>
      </>
    ),
    stage: at(5, <TensorParallelMovie />),
    takeaway: 'TP splits layer matrices for per-GPU memory & speed, but requires fast intra-node NVLink.',
  },
  {
    title: 'Pipeline Parallelism and the idle bubble',
    body: (
      <>
        <p><b>Pipeline Parallelism (PP)</b> assigns consecutive layer groups to different GPUs across slower inter-node links, passing only small activation tensors at stage boundaries.</p>
        <p>The catch is the <b>pipeline bubble</b>: stages sit idle waiting for the first micro-batch to arrive and the last to drain. With <code>P</code> stages and <code>M</code> micro-batches, the wasted idle fraction is:</p>
        <Tex block>{String.raw`\text{bubble fraction} = \frac{P - 1}{P - 1 + M}`}</Tex>
        <p>With <code>P = 4, M = 4</code>, <b>{(p4m4.bubbleFrac * 100).toFixed(1)}%</b> of GPU time sits idle. Raise micro-batches to <code>M = 16</code> and the bubble shrinks to <b>{(p4m16.bubbleFrac * 100).toFixed(1)}%</b>.</p>
      </>
    ),
    stage: at(6, <PipelineParallelMovie />),
    takeaway: 'PP sends tiny tensors across nodes; feed many micro-batches (M >> P) to shrink the idle bubble.',
  },
  {
    title: 'Putting it together: 3D Parallelism on 64 GPUs',
    body: (
      <>
        <p>Frontier runs combine all three dimensions (<b>3D parallelism</b>) so each lives where its network link fits best. Consider a <b>70B model</b> (1,120 GB static state) across <b>64 GPUs</b> (8 nodes × 8 GPUs):</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>TP = 8 (within each node)</b>Uses fast NVLink to split every layer 8 ways.</li>
          <li style={def('#7c3aed')}><b>PP = 2 (across node pairs)</b>Splits 80 layers across 2 pipeline stages with low boundary traffic.</li>
          <li style={def('#16a34a')}><b>DP / FSDP = 4 (across cluster)</b>Replicates/shards across 4 pipeline groups (`8 × 2 × 4 = 64`), bringing state to 17.5 GB/GPU.</li>
        </ul>
      </>
    ),
    stage: at(7, <ThreeDParallelMovie />),
    takeaway: '3D parallelism places TP on NVLink, PP across nodes, and DP/FSDP across replicas.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa">
          <dt>How much memory does full Adam training of a 7B model need?</dt>
          <dd>16 bytes/param in mixed precision (2 bf16 weights + 2 bf16 grads + 4 fp32 master + 8 Adam m,v) = 112 GB, plus activations — so it cannot fit on one 80 GB GPU without sharding or PEFT.</dd>
          <dt>Compare ZeRO-1, ZeRO-2 and ZeRO-3 / FSDP on 8 GPUs for 7B.</dt>
          <dd>DDP holds 112 GB/GPU. ZeRO-1 shards optimizer state (38.5 GB/GPU). ZeRO-2 also shards gradients (26.25 GB/GPU). ZeRO-3/FSDP shards weights too (14.0 GB/GPU), trading 1.5x communication volume for 8x memory reduction.</dd>
          <dt>Why keep Tensor Parallelism inside one node while Pipeline Parallelism crosses nodes?</dt>
          <dd>TP executes two blocking All-Reduces on activations every Transformer layer, demanding NVLink bandwidth (~900 GB/s). PP sends only boundary activations once per micro-batch between stages, tolerating slower inter-node networking.</dd>
          <dt>How do you calculate and reduce the pipeline bubble?</dt>
          <dd>Bubble fraction = (P - 1) / (P - 1 + M) for P stages and M micro-batches. Increase M (gradient accumulation over micro-batches) and use 1F1B or interleaved schedules so useful work amortizes fill/drain idle time.</dd>
          <dt>Why do LLM runs prefer BF16 over FP16?</dt>
          <dd>BF16 keeps all 8 exponent bits of FP32, matching its dynamic range (~1e38) so small gradients do not underflow to zero and no GradScaler is required, while still cutting activation memory in half and using Tensor Cores.</dd>
        </dl>
      </>
    ),
    stage: at(8, <DistributedInterviewMovie />),
    takeaway: 'Every distributed architecture decision follows bytes/GPU, interconnect bandwidth, and bubble ratio.',
  },
  {
    title: 'Recap: match the strategy to the bottleneck',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>1 GPU first:</b> use BF16 mixed precision, activation checkpointing, and gradient accumulation.</li>
          <li><b>Need speed (fits VRAM):</b> add DDP with Ring All-Reduce overlapped with backward pass.</li>
          <li><b>Out of VRAM for weights/Adam:</b> shard state across GPUs with FSDP / ZeRO-1, 2, or 3.</li>
          <li><b>Huge layers or multi-node cluster:</b> combine TP (intra-node NVLink) + PP (inter-node, M &gt;&gt; P) + DP/FSDP.</li>
        </ol>
        <p>Next: before touching GPUs or training pipelines at all, how do you decide between Prompting, RAG, and Fine-tuning?</p>
      </>
    ),
    stage: at(9, <DistributedRecapMovie />),
    takeaway: 'Start simple (BF16 + checkpointing -> DDP -> FSDP -> 3D parallelism) only as scale demands.',
  },
];

export default function DistributedTraining({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
