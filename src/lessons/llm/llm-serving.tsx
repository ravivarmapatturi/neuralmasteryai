import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  BatchMovie, BLOCK, C, GB, kvBytesPerToken, MAX_LEN, MemoryMovie, MODEL, PagedMovie, prefixSavedGB, schedule, SHARED_PREFIX, sizing, SLOTS,
  USABLE, USERS, waste, weightBytes,
} from '../three/llm/ServingScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const kb = kvBytesPerToken() / 1024;
const s24 = sizing(24, 4096), s80 = sizing(80, 4096), s80s = sizing(80, 1024);
const st = schedule('static'), ct = schedule('continuous');
const wc = waste('contiguous'), wp = waste('paged');
const pc = (x: number) => `${Math.round(x * 100)}%`;

const FLOW = ['50 users', 'KV sizing', 'Batching', 'PagedAttention', 'Trade-off', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="serving flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Fifty users, one GPU',
    body: (
      <>
        <p className="lsn-definition"><b>LLM serving</b> is running models in production behind an API: an inference engine (such as vLLM or TensorRT-LLM) handles batching, KV-cache memory, scheduling and streaming to deliver tokens with low latency and high throughput.</p>
        <p><b>In plain words:</b> one graphics card answers many people at once by sharing its memory carefully and mixing everyone's requests into the same work.</p>
        <p>We want to serve {MODEL.name} to 50 people chatting at once. A <b>serving engine</b> (vLLM, SGLang, Hugging Face TGI) is the program that loads the model on the GPU, accepts requests, and decides which ones run on each step.</p>
        <p>Generation has two phases (see the prefill/decode lesson): <b>prefill</b> reads the whole prompt in one pass, then <b>decode</b> produces one token per step. To avoid recomputing the past at every step, the engine stores each earlier token's keys and values: the <b>KV cache</b>. That cache, not the model, is what runs out of memory first.</p>
        <ul className="lsn-defs">
          <li style={def(C.w)}><b>Weights</b>{MODEL.params / 1e9} billion numbers × {MODEL.bytes} bytes (fp16) = {GB(weightBytes())} GB, fixed.</li>
          <li style={def(C.kv)}><b>KV cache</b>Grows with every token of every active conversation.</li>
        </ul>
      </>
    ),
    stage: at(0, <MemoryMovie />),
    takeaway: 'Weights are fixed; the KV cache grows with users × tokens and is the real limit.',
  },
  {
    title: 'Sizing the KV cache',
    body: (
      <>
        <p>For each token, every layer stores one key and one value vector per head:</p>
        <Tex block>{String.raw`\text{bytes/token} = 2 \times L \times H_{kv} \times d_{head} \times \text{bytes} = 2 \times ${MODEL.layers} \times ${MODEL.kvHeads} \times ${MODEL.dHead} \times ${MODEL.bytes} = ${kvBytesPerToken().toLocaleString()}`}</Tex>
        <p>That is {kb} KB per token, so one 4,096-token conversation needs {s80.perSeqGB.toFixed(2)} GB. Engines typically use about {pc(USABLE)} of GPU memory (vLLM's default), so:</p>
        <ol className="lsn-steps">
          <li><b>24 GB GPU:</b> {GB(s24.kvFree)} GB left for cache = {s24.tokens.toLocaleString()} tokens = only {s24.fullSeqs} full 4k conversations.</li>
          <li><b>80 GB GPU:</b> {GB(s80.kvFree)} GB = {s80.tokens.toLocaleString()} tokens = {s80.fullSeqs} full 4k conversations, or {s80s.fullSeqs} at 1k tokens.</li>
        </ol>
        <p>So 50 users fit on one 80 GB card only if their conversations average under about {Math.floor(s80.tokens / 50).toLocaleString()} tokens. Newer models shrink this with <b>grouped-query attention</b> (fewer KV heads; Llama-3-8B uses 8 instead of 32, a 4× smaller cache) and with 8-bit KV caches.</p>
      </>
    ),
    stage: at(1, <MemoryMovie />),
    takeaway: '2 × layers × KV heads × head dim × bytes per token. For Llama-2-7B: 512 KB.',
  },
  {
    title: 'Continuous batching',
    body: (
      <>
        <p>A GPU is fastest when it processes many sequences together, a <b>batch</b>. Requests finish at different times, though: here {SLOTS} slots serve 12 requests with outputs of 6 to 40 tokens.</p>
        <ul className="lsn-defs">
          <li style={def(C.waste)}><b>Static batching</b>Start {SLOTS} requests, wait until all finish, then start the next {SLOTS}. Done after {st.steps} decode steps; slots busy {pc(st.util)} of the time.</li>
          <li style={def(C.kv)}><b>Continuous batching</b>Check every step; when a request finishes, a waiting one takes its slot immediately. Done after {ct.steps} steps; slots busy {pc(ct.util)}.</li>
        </ul>
        <p>Same work, {Math.round((1 - ct.steps / st.steps) * 100)}% fewer steps, and the average request finishes at step {ct.meanFinish.toFixed(1)} instead of {st.meanFinish}. This idea (from the Orca paper, 2022) is in every modern engine.</p>
      </>
    ),
    stage: at(2, <BatchMovie />),
    takeaway: 'Schedule per step, not per batch: refill slots the moment a request finishes.',
  },
  {
    title: 'PagedAttention: no reserved empty space',
    body: (
      <>
        <p>Before vLLM, engines reserved one contiguous chunk per request big enough for the maximum length ({MAX_LEN} tokens), because they did not know how long the answer would be. On our six requests that reserves {wc.reserved.toLocaleString()} token slots to hold {wc.used.toLocaleString()} tokens: {(wc.frac * 100).toFixed(1)}% wasted.</p>
        <p><b>PagedAttention</b> (Kwon et al., 2023, the core of vLLM) borrows the idea of virtual memory pages: the cache is split into small blocks of {BLOCK} tokens, handed out as each request grows, and a table maps each request to its blocks, which need not sit together. Waste drops to the unfilled tail of each last block: {wp.wasted} slots, {(wp.frac * 100).toFixed(1)}%.</p>
        <p>Blocks also allow <b>prefix sharing</b>: if all {USERS} users share the same {SHARED_PREFIX.toLocaleString()}-token system prompt, its blocks are stored once and referenced by all, saving {prefixSavedGB().toFixed(1)} GB. SGLang's RadixAttention goes further and keeps a tree of shared prefixes across requests.</p>
      </>
    ),
    stage: at(3, <PagedMovie />),
    takeaway: 'Paged blocks cut KV waste from most of memory to almost nothing, and let prefixes be shared.',
  },
  {
    title: 'Throughput vs latency',
    body: (
      <>
        <p>Two numbers describe a serving setup. <b>Throughput</b>: total tokens per second across all users. <b>Latency</b>: how long one user waits, both for the first token and between tokens.</p>
        <p>Bigger batches raise throughput, because each decode step reads the weights from memory once for all sequences. But each step also gets a bit slower, so every user sees slower tokens. Engine settings like <code>max_num_seqs</code> (how many sequences run together) and the cache size move you along that curve. You pick the point by your latency target, then add GPUs for more throughput.</p>
        <p>The cost and latency lesson works through these numbers for a real request mix.</p>
      </>
    ),
    stage: at(4, <BatchMovie start="continuous" />),
    takeaway: 'Batch size trades per-user speed for total throughput; set it by your latency target.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>Estimate the KV cache for Llama-2-7B at 4k context.</dt>
        <dd>2 × 32 layers × 32 heads × 128 × 2 bytes = {kb} KB per token; × 4,096 = {s80.perSeqGB.toFixed(2)} GB per sequence.</dd>
        <dt>How many concurrent users fit on one 80 GB GPU?</dt>
        <dd>About {GB(s80.kvFree)} GB remain after weights and headroom, so {s80.tokens.toLocaleString()} tokens of cache: {s80.fullSeqs} full 4k sequences, more if conversations are shorter.</dd>
        <dt>What is continuous batching?</dt>
        <dd>Scheduling at every decode step: finished sequences leave and waiting ones join, so slots never idle waiting for the longest request. In our toy, {st.steps} → {ct.steps} steps.</dd>
        <dt>What problem does PagedAttention solve?</dt>
        <dd>Memory waste from reserving max-length contiguous space per request ({(wc.frac * 100).toFixed(0)}% here). Fixed-size blocks allocated on demand cut it to {(wp.frac * 100).toFixed(1)}% and enable prefix sharing.</dd>
        <dt>How would you serve more users on the same GPU?</dt>
        <dd>Grouped-query-attention models, KV cache quantisation, prefix caching for shared prompts, shorter contexts, and weight quantisation to free memory for cache.</dd>
      </dl>
    ),
    stage: at(5, <PagedMovie start="paged" />),
    takeaway: 'Size the cache, batch continuously, page the memory, share prefixes.',
  },
];

export default function Serving({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
