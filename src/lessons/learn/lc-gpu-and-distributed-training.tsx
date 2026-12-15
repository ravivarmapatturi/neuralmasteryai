import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MemMovie, PipeMovie, RingMovie } from '../three/learn/OpsGpuScenes';
import { gpipe, memPerGpu, ringTraffic } from '../three/learn/OpsGpuSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const gb = (s: Parameters<typeof memPerGpu>[2]) => memPerGpu(7, 8, s).total.toFixed(1);
const bub = (m: number) => `${(gpipe(4, m).bubble * 100).toFixed(0)}%`;

const FLOW = ['GPU basics', 'Data parallel', 'ZeRO/FSDP', 'Pipe + tensor', 'Efficiency', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="gpu and distributed training flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'GPU fundamentals',
    body: (
      <>
        <p className="lsn-definition"><b>GPU training</b> exploits a GPU's thousands of parallel cores for the matrix multiplications in deep learning. <b>Distributed training</b> spreads training across many GPUs with data parallelism, sharding (FSDP/ZeRO) and model parallelism.</p>
        <p><b>In plain words:</b> when one graphics card is too slow or too small, we split the training work across many.</p>
        <p>A training job is slow for one of three reasons: compute, memory, or waiting. Know the parts:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>SMs, warps, kernels</b>A GPU is dozens of streaming multiprocessors; each runs threads in warps of 32 that execute the same instruction. Every PyTorch op is a kernel launch.</li>
          <li style={def('#d97706')}><b>VRAM & bandwidth</b>Holds weights, activations, gradients and optimizer state; out-of-memory is the most common failure.</li>
          <li style={def('#16a34a')}><b>Tensor cores</b>Dedicated matrix-multiply units, used through BF16/FP16 mixed precision.</li>
          <li style={def('#7c3aed')}><b>Utilization</b>Low utilization usually means the GPU waits on data loading or transfers; profile with Nsight Systems before buying more GPUs.</li>
        </ul>
      </>
    ),
    stage: at(0, <MemMovie />),
    takeaway: 'Compute, memory, or waiting: profile before scaling.',
  },
  {
    title: 'Data parallelism and the all-reduce',
    body: (
      <>
        <p>Data parallelism copies the whole model to every GPU, feeds each a different shard (a global batch of 256 on 8 GPUs is 32 per GPU), and averages gradients after every step. NCCL does that with a <b>ring all-reduce</b>.</p>
        <p>The stage runs it on 4 GPUs. Reduce-scatter: 3 steps where each GPU adds a neighbour’s chunk, ending with one complete sum per GPU. All-gather: 3 more steps copy those sums around. Every GPU ends with 1111, 2222, 3333, 4444.</p>
        <Tex block>{String.raw`\text{bytes sent per GPU} = \frac{2(N-1)}{N}\,|g|`}</Tex>
        <p>{`That is ${ringTraffic(4)}× the gradient size at N = 4 and ${ringTraffic(8)}× at N = 8: nearly constant as you add GPUs, which is why the ring scales.`}</p>
      </>
    ),
    stage: at(1, <RingMovie />),
    takeaway: 'Ring all-reduce sends ~2× the gradients per GPU regardless of GPU count.',
  },
  {
    title: 'When the model does not fit: ZeRO and FSDP',
    body: (
      <>
        <p>Mixed-precision Adam needs about 16 bytes per parameter: 2 for BF16 weights, 2 for gradients, 12 for the FP32 master copy and two moments. Plain data parallelism keeps all of it on every GPU.</p>
        <p>{`For 7 B parameters on 8 GPUs: DDP needs ${gb('DDP')} GB per GPU; ZeRO-1 (shard optimizer state) ${gb('ZeRO-1')} GB; ZeRO-2 (+ gradients) ${gb('ZeRO-2')} GB; ZeRO-3 / FSDP (+ parameters) ${gb('ZeRO-3 / FSDP')} GB. Activations come on top.`}</p>
        <p>The price is communication: ZeRO-3 gathers each layer’s parameters just before using it.</p>
      </>
    ),
    stage: at(2, <MemMovie />),
    takeaway: 'Shard optimizer state, then gradients, then parameters: 112 → 14 GB per GPU on 8 GPUs.',
  },
  {
    title: 'Pipeline and tensor parallelism',
    body: (
      <>
        <p>Pipeline parallelism puts groups of layers on different GPUs and streams micro-batches through. GPUs idle while the pipeline fills and drains:</p>
        <Tex block>{String.raw`\text{bubble} = \frac{p-1}{m+p-1}`}</Tex>
        <p>{`With 4 stages: 1 micro-batch leaves ${bub(1)} idle, 4 leave ${bub(4)}, 16 leave ${bub(16)}.`}</p>
        <p>Tensor parallelism splits individual matrices across GPUs; it talks every layer, so it stays inside a node on NVLink. 3D parallelism combines tensor (in node), pipeline (across nodes) and data parallelism (across replicas).</p>
      </>
    ),
    stage: at(3, <PipeMovie />),
    takeaway: 'More micro-batches shrink the bubble; tensor parallelism stays on the fast interconnect.',
  },
  {
    title: 'Efficiency and fault tolerance',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>Mixed precision</b> (BF16) for speed and half the activation memory.</li>
          <li><b>Gradient accumulation</b> to reach a large effective batch with small per-step memory.</li>
          <li><b>Activation checkpointing</b>: recompute activations in backward instead of storing them.</li>
          <li><b>Checkpoint full state</b> (weights, optimizer, data position); with thousands of GPUs, failures are certain.</li>
          <li><b>Elastic training</b> (torchrun) keeps going when workers join or leave.</li>
        </ol>
      </>
    ),
    stage: at(4, <PipeMovie />),
    takeaway: 'BF16, accumulation, recomputation and checkpoints are the default kit.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How much memory does full training of a 7 B model need?</dt><dd>About 16 bytes/param ≈ 112 GB plus activations; ZeRO-3/FSDP on 8 GPUs brings states to 14 GB each.</dd></dl>
        <dl className="lsn-qa"><dt>Explain ring all-reduce.</dt><dd>Reduce-scatter in N−1 steps so each GPU owns one summed chunk, then all-gather in N−1 steps; each GPU sends 2(N−1)/N of the gradient size.</dd></dl>
        <dl className="lsn-qa"><dt>ZeRO-1 vs 2 vs 3?</dt><dd>Shard optimizer state; plus gradients; plus parameters (gathered on demand).</dd></dl>
        <dl className="lsn-qa"><dt>How do you reduce the pipeline bubble?</dt><dd>Use many more micro-batches than stages (or interleaved 1F1B schedules).</dd></dl>
        <dl className="lsn-qa"><dt>GPU utilization is 30%. First move?</dt><dd>Profile: usually the data loader or host-device transfers; fix input pipeline, pin memory, overlap with streams.</dd></dl>
      </>
    ),
    stage: at(5, <RingMovie />),
    takeaway: '16 bytes/param, ring all-reduce, ZeRO stages, bubble formula, profile first.',
  },
];

export default function GpuDistributed({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
