import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BatchMovie, CacheMovie, KV_PER_TOKEN, KvMemMovie, passTime, PhasesMovie, RooflineMovie, schedule, specSpeedup, SpecMovie, WEIGHT_BYTES } from '../three/llm/InferenceScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const step = passTime(1) * 1000;
const stat = schedule(false).end, cont = schedule(true).end;

const FLOW = ['Two phases', 'KV cache', 'Memory-bound', 'Cache memory', 'Batching', 'Speculative', 'Interview', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="inference prefill decode flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Two phases: prefill, then decode',
    body: (
      <>
        <p className="lsn-definition">LLM inference has two phases: <b>prefill</b>, which processes the whole prompt in one parallel pass and fills the <b>KV cache</b>, and <b>decode</b>, which generates tokens one at a time, each step reading the cached keys and values; prefill is compute-bound, decode is memory-bandwidth-bound.</p>
        <p><b>In plain words:</b> a model first reads your whole prompt in one go, then writes its answer one word at a time while remembering what it read.</p>
        <p>When you send a prompt to an LLM, the server does two different kinds of work:</p>
        <ul className="lsn-defs">
          <li style={def('#c2410c')}><b>Prefill</b>The whole prompt is processed in one forward pass. All prompt tokens go through the network in parallel, and the first output token comes out at the end. This sets the <b>time to first token (TTFT)</b>.</li>
          <li style={def('#0369a1')}><b>Decode</b>Every further token needs its own forward pass, because it depends on the token just produced. This sets the <b>time per output token</b>, or tokens per second.</li>
        </ul>
        <p>{`For a 7-billion-parameter model on one A100 GPU, one decode step takes about ${step.toFixed(1)} ms, roughly ${Math.round(1000 / step)} tokens per second for a single user. The rest of this lesson explains where that number comes from and how servers beat it.`}</p>
      </>
    ),
    stage: at(0, <PhasesMovie />),
    takeaway: 'Prefill processes the prompt in parallel (TTFT); decode produces tokens one at a time (tokens/s).',
  },
  {
    title: 'The KV cache',
    body: (
      <>
        <p>Attention needs the keys and values of <i>every</i> earlier token. A naive loop would recompute them for the whole history at each step: 1 + 2 + … + n, which grows like <Tex>{'n^2/2'}</Tex>.</p>
        <p>But the keys and values of past tokens never change (the causal mask means later tokens cannot affect them). So the server computes them once and keeps them in GPU memory: the <b>KV cache</b>. Each decode step then:</p>
        <ol className="lsn-steps">
          <li>Computes q, k, v for the <b>one</b> new token.</li>
          <li>Appends its k and v as a new row of the cache.</li>
          <li>Attends with the new query over the whole cache.</li>
        </ol>
        <p>Switch between the two modes: n(n+1)/2 computations become n. Prefill is exactly the step that fills the cache for the prompt.</p>
      </>
    ),
    stage: at(1, <CacheMovie />),
    takeaway: 'Cache past keys and values; each step computes only the new token’s row.',
  },
  {
    title: 'Why decoding is memory-bound',
    body: (
      <>
        <p>Every decode step must read <b>all</b> the model's weights from GPU memory, but does very little maths with them for a single token:</p>
        <Tex block>{String.raw`t_{\text{step}} \approx \max\!\left(\frac{\text{weight bytes}}{\text{memory bandwidth}},\ \frac{2 \cdot \text{params} \cdot \text{batch}}{\text{FLOP/s}}\right)`}</Tex>
        <p>{`Reading ${(WEIGHT_BYTES / 1e9).toFixed(0)} GB at 2 TB/s takes about 7 ms, while the maths for one token takes 0.04 ms. The GPU spends most of its time waiting for memory. That is why single-user speed ≈ bandwidth ÷ model size, and why quantising weights (fewer bytes) speeds up decoding.`}</p>
        <p>Drag the batch size. Serving several users at once shares the same weight read, so total throughput rises almost linearly until the maths becomes the limit (around 150 sequences here). Prefill of a long prompt is already compute-bound for the same reason.</p>
      </>
    ),
    stage: at(2, <RooflineMovie />),
    takeaway: 'Decode time is set by reading the weights; batching shares that cost across users.',
  },
  {
    title: 'The KV cache eats memory',
    body: (
      <>
        <p>The cache is not free. Each token stores a key and a value vector for every layer and every KV head:</p>
        <Tex block>{String.raw`\text{KV bytes per token} = 2 \times L \times H_{kv} \times d_{\text{head}} \times \text{bytes} = 2 \cdot 32 \cdot 32 \cdot 128 \cdot 2 \approx 0.5\ \text{MB}`}</Tex>
        <p>{`A single 4,096-token conversation needs ${((KV_PER_TOKEN * 4096) / 1e9).toFixed(1)} GB. Move the sliders: with long contexts and many users the cache grows bigger than the 14 GB of weights and limits how many users one GPU can serve.`}</p>
        <p>Fixes you will meet: grouped-query attention (fewer KV heads, from the multi-head lesson), storing the cache in 8 or 4 bits, sliding-window attention, and <b>PagedAttention</b> (vLLM), which stores the cache in fixed-size blocks like virtual memory so no space is wasted.</p>
      </>
    ),
    stage: at(3, <KvMemMovie />),
    takeaway: 'KV memory = 2·layers·KV heads·head dim·bytes per token, times tokens and users.',
  },
  {
    title: 'Continuous batching',
    body: (
      <>
        <p>Requests have very different output lengths. With <b>static batching</b> a batch of 3 runs until its longest request finishes, so slots sit idle after the short ones end.</p>
        <p>{`With continuous (in-flight) batching, the scheduler works at the level of single decode steps: as soon as a request finishes, a waiting request takes its slot. Here the same 7 requests finish after ${cont} steps instead of ${stat}.`}</p>
        <p>This, together with PagedAttention, is the core of modern serving engines such as vLLM, TGI and TensorRT-LLM.</p>
      </>
    ),
    stage: at(4, <BatchMovie />),
    takeaway: 'Continuous batching refills a slot the moment a request finishes.',
  },
  {
    title: 'Speculative decoding',
    body: (
      <>
        <p>Because a decode step is memory-bound, checking several tokens in one pass costs about the same as generating one. Speculative decoding uses this:</p>
        <ol className="lsn-steps">
          <li>A small, fast <b>draft model</b> guesses the next k tokens.</li>
          <li>The big model scores all k positions in <b>one</b> forward pass.</li>
          <li>Keep the longest prefix of guesses the big model agrees with, plus one token from the big model at the first disagreement.</li>
        </ol>
        <Tex block>{String.raw`\text{expected tokens per big-model pass} = \frac{1 - \alpha^{k+1}}{1 - \alpha}`}</Tex>
        <p>{`With acceptance rate α = 0.75 and k = 4, that is about ${specSpeedup(0.75, 4).toFixed(1)}× faster once the draft model's own cost is included. A rejection-sampling rule makes the output distribution exactly the big model's: quality is unchanged.`}</p>
      </>
    ),
    stage: at(5, <SpecMovie />),
    takeaway: 'Draft cheaply, verify k tokens in one pass, keep the agreed prefix.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is the difference between prefill and decode?</dt><dd>Prefill runs the whole prompt through the model in one parallel pass and builds the KV cache (compute-bound for long prompts; sets TTFT). Decode generates one token per pass reusing the cache (memory-bandwidth-bound; sets tokens/s).</dd></dl>
        <dl className="lsn-qa"><dt>Why does the KV cache work?</dt><dd>With causal attention, keys and values of past positions never change, so they can be computed once and reused. It turns per-step recomputation of the whole history into one new row per step.</dd></dl>
        <dl className="lsn-qa"><dt>Estimate KV-cache size for a model.</dt><dd>2 × layers × KV heads × head dim × bytes per value × tokens × batch. For a Llama-2-7B-class model in fp16: about 0.5 MB per token, 2 GB per 4K-token sequence.</dd></dl>
        <dl className="lsn-qa"><dt>Why is decoding memory-bound, and what helps?</dt><dd>Each step streams all weights for a few FLOPs per byte. Batching (share the read), quantisation (fewer bytes), and speculative decoding (more tokens per read) help.</dd></dl>
        <dl className="lsn-qa"><dt>What are continuous batching and PagedAttention?</dt><dd>Continuous batching schedules at the decode-step level so finished sequences are replaced immediately. PagedAttention stores the KV cache in fixed-size blocks with a block table, avoiding fragmentation and allowing sharing between sequences.</dd></dl>
        <dl className="lsn-qa"><dt>Does speculative decoding change the output?</dt><dd>No. With the standard acceptance rule the samples follow the large model's distribution exactly; only speed depends on how often the draft is right.</dd></dl>
      </>
    ),
    stage: at(6, <RooflineMovie />),
    takeaway: 'Prefill fills the cache; decode reads weights per token; serving tricks share or skip those reads.',
  },
  {
    title: 'Recap',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Prefill: whole prompt in one pass; decode: one token per pass.</li>
          <li>The KV cache stores past keys and values, so each step adds one row.</li>
          <li>Decode is memory-bound: tokens/s ≈ bandwidth ÷ weight bytes; batching shares the cost.</li>
          <li>The cache costs 2·L·H<sub>kv</sub>·d<sub>head</sub>·bytes per token and limits concurrency.</li>
          <li>Continuous batching and speculative decoding raise throughput and speed.</li>
        </ol>
      </>
    ),
    stage: at(7, <PhasesMovie />),
    takeaway: 'Inference speed is mostly about memory: weights, cache and how you share them.',
  },
];

export default function InferencePrefillDecode({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
