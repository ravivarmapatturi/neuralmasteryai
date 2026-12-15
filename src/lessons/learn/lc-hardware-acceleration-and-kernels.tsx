import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { LaunchMovie, SoftmaxMovie, TrafficMovie } from '../three/learn/OpsKernelScenes';
import { flashBytes, hbmUs, launchSim, onlineSoftmax, stdBytes, X } from '../three/learn/OpsKernelSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const O = onlineSoftmax(X, 3);
const E = launchSim('eager'), F = launchSim('fused'), G = launchSim('CUDA graph');

const FLOW = ['Memory hierarchy', 'Online softmax', 'FlashAttention', 'Triton', 'Launch overhead', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="hardware acceleration and kernels flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The memory hierarchy decides speed',
    body: (
      <>
        <p className="lsn-definition"><b>Hardware acceleration</b> runs ML on specialized processors (GPUs, TPUs, NPUs). A <b>kernel</b> is a function that runs on the accelerator; optimized kernels (fused operations, FlashAttention, Triton or CUDA code) minimize slow memory traffic to make models run faster.</p>
        <p><b>In plain words:</b> speed mostly comes from moving less data between slow and fast memory on the chip.</p>
        <p>An H100 does 989 TFLOP/s of BF16 math but reads HBM at only 3.35 TB/s, so a kernel must do about 300 operations per byte loaded to keep the tensor cores busy. Most deep-learning ops do far fewer.</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Registers</b>~256 KB per SM, ~1 cycle.</li>
          <li style={def('#2563eb')}><b>Shared memory (SRAM)</b>~228 KB per SM, ~33 TB/s aggregate, ~20 cycles.</li>
          <li style={def('#d97706')}><b>L2</b>50 MB, ~12 TB/s.</li>
          <li style={def('#dc2626')}><b>HBM3</b>80 GB, 3.35 TB/s, 400–600 cycles.</li>
        </ul>
        <p>Fast kernels keep intermediates on chip and touch HBM once.</p>
      </>
    ),
    stage: at(0, <TrafficMovie />),
    takeaway: 'SRAM is ~10× faster than HBM; good kernels avoid round trips.',
  },
  {
    title: 'Online softmax: the trick behind FlashAttention',
    body: (
      <>
        <p>Softmax needs the row maximum and sum, which seems to require the whole row. Online softmax keeps a running max m and sum d and rescales the old sum when the max grows:</p>
        <Tex block>{String.raw`m' = \max(m, m_{\text{tile}}), \qquad d' = d\,e^{m-m'} + \sum_{j\in\text{tile}} e^{x_j - m'}`}</Tex>
        <p>{`With x = [${X.join(', ')}] and a 3-element SRAM: tile 1 gives m = 3.4, d = ${O.steps[0].d.toFixed(4)}; tile 2 raises m to 4.5, rescales by ${O.steps[1].rescale.toFixed(4)} and gives d = ${O.steps[1].d.toFixed(4)}. The result matches full softmax to ${O.maxErr.toExponential(0)}.`}</p>
      </>
    ),
    stage: at(1, <SoftmaxMovie />),
    takeaway: 'Running max + rescaled running sum = exact softmax in tiles.',
  },
  {
    title: 'FlashAttention: never write N×N to HBM',
    body: (
      <>
        <p>Standard attention writes the N×N score matrix to HBM, reads it back for softmax, writes the probabilities, reads them again. FlashAttention loads Q, K, V tiles into SRAM, computes scores, online softmax and the output for that tile, and writes only O. It does slightly <i>more</i> math (rescaling) and is much faster.</p>
        <p>{`In the traffic model (head dim 128, BF16): at N = 4K the standard path moves bytes for ${hbmUs(stdBytes(4096)).toFixed(0)} µs per head vs ${hbmUs(flashBytes(4096)).toFixed(1)} µs; at 16K, ${hbmUs(stdBytes(16384)).toFixed(0)} vs ${hbmUs(flashBytes(16384)).toFixed(1)} µs, ${(stdBytes(16384) / flashBytes(16384)).toFixed(0)}× less. Memory also drops from O(N²) to O(N).`}</p>
      </>
    ),
    stage: at(2, <TrafficMovie />),
    takeaway: 'Fewer HBM bytes beat fewer FLOPs.',
  },
  {
    title: 'Custom kernels with Triton',
    body: (
      <>
        <p>OpenAI Triton lets you write a fused kernel in Python: each program instance handles a block, <code>tl.load</code> brings it from HBM, the math runs on chip, <code>tl.store</code> writes once. Fusing add + GeLU removes one full write and read of the intermediate tensor.</p>
        <ol className="lsn-steps">
          <li>Pick a block size that fits SRAM and keeps enough warps resident (occupancy).</li>
          <li>Mask the tail block; verify against PyTorch with <code>torch.allclose</code>.</li>
          <li>Autotune block sizes per GPU; watch register spilling.</li>
        </ol>
      </>
    ),
    stage: at(3, <SoftmaxMovie />),
    takeaway: 'Fuse elementwise chains; one load, one store.',
  },
  {
    title: 'Launch overhead, CUDA graphs, TensorRT-LLM',
    body: (
      <>
        <p>{`At batch 1, decode kernels are tiny (1–3 µs) while each launch costs ~3 µs of CPU, so the GPU waits on Python. The stage simulates a step of 80 kernels: eager takes ${E.total.toFixed(0)} µs with the GPU busy ${(E.util * 100).toFixed(0)}% of the time; fusing to 40 kernels takes ${F.total.toFixed(0)} µs; capturing a CUDA graph and replaying it in one call takes ${G.total.toFixed(0)} µs at ${(G.util * 100).toFixed(0)}% busy.`}</p>
        <p>CUDA graphs need static shapes and addresses, so engines capture one graph per batch size. TensorRT-LLM goes further: it compiles the model into an engine with fused kernels, chosen precisions and in-flight batching for a specific GPU.</p>
      </>
    ),
    stage: at(4, <LaunchMovie />),
    takeaway: 'Small kernels are launch-bound: fuse them, then capture a graph.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why is FlashAttention faster despite more FLOPs?</dt><dd>It never materialises the N×N matrix in HBM; memory traffic, not math, was the bottleneck.</dd></dl>
        <dl className="lsn-qa"><dt>How does online softmax work?</dt><dd>Keep a running max and sum; when a tile raises the max, multiply the old sum by e^(m_old − m_new).</dd></dl>
        <dl className="lsn-qa"><dt>What does a CUDA graph remove?</dt><dd>Per-kernel CPU launch overhead, by replaying a captured sequence in one call; it requires static shapes.</dd></dl>
        <dl className="lsn-qa"><dt>When is a custom Triton kernel worth it?</dt><dd>When a profiler shows a memory-bound chain of small ops or a pattern libraries do not fuse.</dd></dl>
        <dl className="lsn-qa"><dt>What is occupancy?</dt><dd>Active warps per SM over the maximum; too many registers or too much shared memory per block lowers it.</dd></dl>
      </>
    ),
    stage: at(5, <LaunchMovie />),
    takeaway: 'Hierarchy, online softmax, tiling, fusion, graphs.',
  },
];

export default function HardwareKernels({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
