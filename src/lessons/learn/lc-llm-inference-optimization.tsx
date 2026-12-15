import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { KvMovie, RooflineMovie, SpecMovie } from '../three/learn/OpsInferOptScenes';
import { RIDGE, VARIANTS, crossoverBatch, decodeStep, expectedTokens, kvBytesPerToken, kvGiB, simulateSpec, speedup } from '../three/learn/OpsInferOptSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const d1 = decodeStep(1), d256 = decodeStep(256), d512 = decodeStep(512), q1 = decodeStep(1, 1);
const kib = (i: number) => kvBytesPerToken(VARIANTS[i].kv, VARIANTS[i].bytes) / 1024;
const gib = (i: number) => kvGiB(VARIANTS[i].kv, VARIANTS[i].bytes, 32 * 8192).toFixed(0);

const FLOW = ['Prefill/decode', 'Roofline', 'KV cache', 'Scheduling', 'Speculative', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="llm inference optimization flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Prefill and decode',
    body: (
      <>
        <p className="lsn-definition"><b>LLM inference optimization</b> makes generation faster and cheaper: KV caching, continuous batching, quantization, FlashAttention, speculative decoding and paged attention reduce latency and raise throughput per GPU.</p>
        <p><b>In plain words:</b> making a language model answer faster and cheaper without changing what it says.</p>
        <p>Serving an LLM has two phases. <b>Prefill</b> processes the whole prompt at once as big matrix multiplies: compute-heavy, and it sets the <b>time to first token</b> (TTFT). <b>Decode</b> produces one token per step, each step reading all the weights and the growing KV cache: it sets the <b>time per output token</b> (TPOT).</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>TTFT</b>Queueing + prefill: how long until the answer starts.</li>
          <li style={def('#16a34a')}><b>TPOT</b>Decode speed: how fast it streams.</li>
        </ul>
      </>
    ),
    stage: at(0, <RooflineMovie />),
    takeaway: 'Prefill sets TTFT, decode sets TPOT; they have different bottlenecks.',
  },
  {
    title: 'The roofline: decode is memory-bound',
    body: (
      <>
        <p>A step costs whichever is slower: reading the weights, or doing the arithmetic.</p>
        <Tex block>{String.raw`t_{\text{step}} = \max\!\left(\frac{2\,P\cdot B}{\text{peak FLOP/s}},\; \frac{\text{weight bytes}}{\text{bandwidth}}\right)`}</Tex>
        <p>{`For 8 B BF16 parameters on an H100 the ridge point is ${RIDGE.toFixed(0)} FLOPs per byte. A step takes ${d1.ms.toFixed(2)} ms at batch 1 (${Math.round(d1.tokPerS)} tok/s) and still ${d256.ms.toFixed(2)} ms at batch 256 (${Math.round(d256.tokPerS).toLocaleString('en-US')} tok/s). Only past batch ≈ ${Math.round(crossoverBatch())} does compute take over: batch 512 takes ${d512.ms.toFixed(2)} ms.`}</p>
        <p>{`Two levers follow. Batching is almost free throughput. Fewer bytes per weight speed up every step: 8-bit weights cut batch-1 decode to ${q1.ms.toFixed(2)} ms.`}</p>
      </>
    ),
    stage: at(1, <RooflineMovie />),
    takeaway: 'Below the ridge, extra sequences are free and fewer weight bytes are pure speed.',
  },
  {
    title: 'The KV cache and how to shrink it',
    body: (
      <>
        <p>Each token stores a key and a value per layer and KV head, so the cache grows with context × batch:</p>
        <Tex block>{String.raw`\text{bytes/token} = 2 \cdot L \cdot h_{kv} \cdot d_{head} \cdot \text{bytes}`}</Tex>
        <p>{`For 32 layers and head dim 128: MHA ${kib(0)} KiB per token, GQA with 8 KV heads ${kib(1)} KiB, an FP8 cache ${kib(2)} KiB, MQA ${kib(3)} KiB. At 32 sequences × 8K tokens that is ${gib(0)}, ${gib(1)}, ${gib(2)} and ${gib(3)} GiB: MHA alone would not fit next to the weights on an 80 GB GPU.`}</p>
        <p>Paging (PagedAttention) allocates the cache in blocks so almost nothing is wasted; prefix caching reuses the cache of shared prompt prefixes; offloading parks idle conversations in CPU memory.</p>
      </>
    ),
    stage: at(2, <KvMovie />),
    takeaway: 'GQA, FP8 KV and paging decide how many sequences fit, hence throughput.',
  },
  {
    title: 'Scheduling and quantization',
    body: (
      <>
        <p><b>Continuous batching</b> adds and removes sequences every step. <b>Chunked prefill</b> splits a long prompt into pieces mixed into decode steps, so one 16K-token prompt does not freeze 32 streaming users. <b>Disaggregation</b> runs prefill and decode on different GPUs entirely.</p>
        <p>Quantization: 8-bit weights are nearly free in quality; at 4 bits the scale granularity matters (per-group scales, GPTQ, AWQ). W8A8 / FP8 also speeds prefill. GGUF levels (Q8_0, Q4_K_M) serve CPUs and consumer GPUs.</p>
      </>
    ),
    stage: at(3, <RooflineMovie />),
    takeaway: 'Keep the batch full without stalling decode; quantize weights first, then activations and KV.',
  },
  {
    title: 'Speculative decoding',
    body: (
      <>
        <p>Because a target pass costs the same for one token or several, let a cheap draft propose γ tokens and verify them in one pass. With acceptance probability α:</p>
        <Tex block>{String.raw`E[\text{tokens/pass}] = \frac{1-\alpha^{\gamma+1}}{1-\alpha}, \qquad \text{speedup} = \frac{1-\alpha^{\gamma+1}}{(1-\alpha)(\gamma c+1)}`}</Tex>
        <p>{`With γ = 4: α = 0.8 gives ${expectedTokens(0.8, 4).toFixed(2)} tokens per pass (400 simulated passes: ${simulateSpec(0.8, 4).mean.toFixed(2)}) and a ${speedup(0.8, 4, 0.05).toFixed(2)}× speedup with a draft costing 5% of the target; α = 0.6 gives ${expectedTokens(0.6, 4).toFixed(2)} and ${speedup(0.6, 4, 0.05).toFixed(2)}×. The output distribution is unchanged: rejected tokens are resampled from the target.`}</p>
      </>
    ),
    stage: at(4, <SpecMovie />),
    takeaway: 'Speculation trades spare compute for fewer memory-bound passes; acceptance rate is everything.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why is decode memory-bound?</dt><dd>Each step reads all weights to produce one token per sequence; arithmetic intensity at small batch is far below the ridge point (~295 FLOPs/byte on H100).</dd></dl>
        <dl className="lsn-qa"><dt>How big is the KV cache?</dt><dd>2 × layers × KV heads × head dim × bytes per token; 128 KiB/token for an 8B GQA model in BF16.</dd></dl>
        <dl className="lsn-qa"><dt>What does GQA buy?</dt><dd>Query heads share KV heads, cutting the cache 4× (32 → 8 KV heads) with little quality loss.</dd></dl>
        <dl className="lsn-qa"><dt>When does speculative decoding help?</dt><dd>When decode is memory-bound and the draft agrees often (high α); at large batch there is less spare compute.</dd></dl>
        <dl className="lsn-qa"><dt>Which metrics do you report?</dt><dd>TTFT and TPOT percentiles, throughput, and goodput (requests meeting both SLOs).</dd></dl>
      </>
    ),
    stage: at(5, <KvMovie />),
    takeaway: 'Roofline, KV maths, GQA, speculation, TTFT/TPOT.',
  },
];

export default function LlmInferenceOptimization({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
