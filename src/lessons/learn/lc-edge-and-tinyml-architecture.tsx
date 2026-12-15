import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ArenaMovie, MacMovie, QuantMovie } from '../three/learn/OpsTinyScenes';
import { convMacs, flashKB, naiveKB, planArena, quantize } from '../three/learn/OpsTinySim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const P = planArena(), Q = quantize();

const FLOW = ['MCU envelope', 'Tensor arena', 'INT8', 'Co-design', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="edge and tinyml architecture flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The microcontroller envelope',
    body: (
      <>
        <p className="lsn-definition"><b>Edge AI</b> runs models on devices near the data, such as phones and cameras, instead of in the cloud. <b>TinyML</b> targets microcontrollers with kilobytes of memory, using quantized, pruned models to meet tight power, memory and latency limits.</p>
        <p><b>In plain words:</b> squeezing a model small enough to run on a tiny, cheap chip with almost no memory.</p>
        <p>TinyML runs neural networks on chips with 64–256 KB of SRAM and 0.5–2 MB of Flash, no operating system, no virtual memory and milliwatt power budgets.</p>
        <ul className="lsn-defs">
          <li style={def('#7c3aed')}><b>Flash</b>Read-only, large-ish: weights and code live here and are read in place (execute-in-place).</li>
          <li style={def('#2563eb')}><b>SRAM</b>Tiny and power-hungry: only activations (the tensor arena), stack and buffers.</li>
          <li style={def('#dc2626')}><b>No malloc</b>Without an MMU, repeated allocate/free of different sizes fragments the heap until a later allocation fails hours into a run.</li>
        </ul>
      </>
    ),
    stage: at(0, <ArenaMovie />),
    takeaway: 'Weights in Flash, activations in a fixed SRAM arena, no dynamic allocation.',
  },
  {
    title: 'The static tensor arena',
    body: (
      <>
        <p>TensorFlow Lite Micro takes one statically declared byte array (<code>alignas(16) uint8_t tensor_arena[N]</code>) and plans every activation into it before inference starts. A tensor only needs memory while it is alive, from the layer that writes it to the last layer that reads it.</p>
        <p>{`The page’s 5-layer classifier: weights total ${flashKB()} KB in Flash. Giving each activation its own space needs ${naiveKB()} KB of SRAM. Placing tensors greedily by size at the lowest offset free during their lifetime needs ${P.peak} KB, the classic ping-pong of two 24 KB buffers, a ${(((naiveKB() - P.peak) / naiveKB()) * 100).toFixed(1)}% saving that leaves ${128 - P.peak} KB of a 128 KB MCU for the RTOS and networking.`}</p>
      </>
    ),
    stage: at(1, <ArenaMovie />),
    takeaway: 'Peak arena = maximum over time of live tensors, packed by lifetime.',
  },
  {
    title: 'INT8 quantization',
    body: (
      <>
        <p>Microcontrollers have no fast floating point, and Flash is tight, so weights and activations are stored as 8-bit integers with a scale:</p>
        <Tex block>{String.raw`q = \mathrm{round}(w / s), \quad s = \frac{\max|w|}{127}, \quad \hat w = s\,q`}</Tex>
        <p>{`For 1,000 Gaussian weights the scale is ${Q.scale.toExponential(2)}, the worst error ${Q.maxErr.toExponential(2)} (half a step), and the RMS error ${((Q.rmsErr / Q.rms) * 100).toFixed(2)}% of the weights’ RMS, while storage drops 4× from float32. Per-channel scales and quantization-aware training recover what per-tensor scaling loses on outlier-heavy layers.`}</p>
      </>
    ),
    stage: at(2, <QuantMovie />),
    takeaway: 'INT8 is 4× smaller and runs on integer SIMD; error is bounded by half a step.',
  },
  {
    title: 'Co-design: depthwise separable convolutions and MCUNet',
    body: (
      <>
        <p>A standard K×K convolution mixes space and channels at once; a depthwise separable one filters each channel spatially, then mixes channels with a 1×1 convolution:</p>
        <Tex block>{String.raw`\frac{\text{separable}}{\text{standard}} = \frac{1}{C_{out}} + \frac{1}{K^2}`}</Tex>
        <p>{`On a 32×32 map with 3×3 kernels that is ${convMacs(32, 32, 8, 8).ratio.toFixed(1)}× fewer MACs at 8 channels, ${convMacs(32, 32, 32, 32).ratio.toFixed(1)}× at 32 and ${convMacs(32, 32, 512, 512).ratio.toFixed(1)}× at 512: close to 9×, never more.`}</p>
        <p>MCUNet searches the architecture and the inference schedule together so the peak arena fits the chip; CMSIS-NN kernels run 2 INT8 MACs per cycle on Cortex-M SIMD.</p>
      </>
    ),
    stage: at(3, <MacMovie />),
    takeaway: 'Design the network for the memory planner and integer kernels, not the other way round.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why no malloc on an MCU?</dt><dd>No MMU to defragment; varying allocations fragment the heap until a later one fails. Use a static arena planned ahead.</dd></dl>
        <dl className="lsn-qa"><dt>How is the arena size decided?</dt><dd>By tensor lifetimes: pack tensors that are never alive together into the same offsets; the peak of live bytes is the arena.</dd></dl>
        <dl className="lsn-qa"><dt>Where do weights live?</dt><dd>In Flash, read in place; SRAM holds only activations and scratch.</dd></dl>
        <dl className="lsn-qa"><dt>How much do depthwise separable convolutions save?</dt><dd>A factor of 1/(1/C_out + 1/K²), about 7× at 32 channels and approaching 9× for 3×3 kernels.</dd></dl>
        <dl className="lsn-qa"><dt>What does INT8 cost in accuracy?</dt><dd>Usually little; error per weight is at most half the scale step; use per-channel scales or QAT if a layer suffers.</dd></dl>
      </>
    ),
    stage: at(4, <QuantMovie />),
    takeaway: 'Flash vs SRAM, static arena, lifetime packing, INT8, separable convs.',
  },
];

export default function EdgeTinyml({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
