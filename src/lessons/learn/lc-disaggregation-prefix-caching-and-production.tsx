import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { RADIX, RadixMovie, ServeMovie } from '../three/learn/OpsDisaggScenes';
import { serve, ttft } from '../three/learn/OpsDisaggSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const C = serve('colocated'), D = serve('disaggregated');
const r = (i: number) => RADIX[i];

const FLOW = ['Two regimes', 'Disaggregate', 'Radix cache', 'Cache hits', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="disaggregation prefix caching and production flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Two regimes on one GPU',
    body: (
      <>
        <p className="lsn-definition"><b>Prefill–decode disaggregation</b> runs the compute-heavy prompt-processing phase and the memory-bound token-generation phase on separate GPU pools so each can be scaled and tuned on its own. <b>Prefix caching</b> reuses the KV cache of shared prompt prefixes across requests.</p>
        <p><b>In plain words:</b> split the reading and writing halves of a model's work, and reuse work for repeated starts of prompts.</p>
        <p>Prefill is compute-bound (TFLOP/s): one big pass over the whole prompt. Decode is memory-bandwidth-bound (GB/s): one token per step for every streaming user. On a shared GPU a long prefill runs inside the same batch as everyone’s decode step.</p>
        <p>{`In the simulation, users decode at 20 ms per token and 8,000-token prompts arrive about once a second, each needing ${C.prefillMs.toFixed(0)} ms of prefill. Colocated, the median gap between tokens is ${C.p50.toFixed(0)} ms but p99 is ${C.p99.toFixed(0)} ms and the worst stall ${C.max.toFixed(0)} ms.`}</p>
      </>
    ),
    stage: at(0, <ServeMovie />),
    takeaway: 'Long prefills stall every streaming user sharing the GPU.',
  },
  {
    title: 'Prefill-decode disaggregation',
    body: (
      <>
        <ol className="lsn-steps">
          <li>A router sends the prompt to a prefill worker.</li>
          <li>The prefill worker computes the KV cache and the first token.</li>
          <li>The KV cache moves over InfiniBand/RoCE/NVLink into a decode worker’s memory.</li>
          <li>The decode worker streams the rest.</li>
        </ol>
        <p>{`Disaggregated, TPOT stays at ${D.p99.toFixed(0)} ms at p99. The cost: an 8K-token cache is 1 GiB (128 KiB per token), about ${D.transferMs.toFixed(0)} ms over a 400 Gb/s link, added to that request’s TTFT.`}</p>
        <Tex block>{String.raw`t_{\text{transfer}} = \frac{T \cdot 2 L h_{kv} d \cdot \text{bytes}}{\text{link bandwidth}}`}</Tex>
        <p>Conditional disaggregation keeps short prompts (a few hundred tokens) local, where prefill is cheaper than the transfer. Tune the prefill:decode GPU ratio to the traffic mix.</p>
      </>
    ),
    stage: at(1, <ServeMovie />),
    takeaway: 'Separate prefill and decode GPUs; pay a KV transfer on TTFT to protect TPOT.',
  },
  {
    title: 'Radix-tree prefix caching',
    body: (
      <>
        <p>Many prompts share prefixes: a system prompt, a document, earlier turns. SGLang’s RadixAttention stores cached KV in a radix tree whose edges are token runs. A request walks the longest matching path, reuses those KV blocks, and only prefills the rest; diverging requests split an edge.</p>
        <p>{`The stage runs a real radix tree. Turn 1 (3,003 tokens) matches nothing: TTFT ≈ ${ttft(3003).toFixed(0)} ms. Turn 2 matches ${r(1).matched.toLocaleString('en-US')} tokens and prefills ${r(1).total - r(1).matched}: ≈ ${ttft(r(1).total - r(1).matched).toFixed(1)} ms. A second user with another document shares only the ${r(2).matched.toLocaleString('en-US')}-token system prompt, splitting the first edge.`}</p>
      </>
    ),
    stage: at(2, <RadixMovie />),
    takeaway: 'Longest-prefix match on a radix tree turns repeated prefill into a lookup.',
  },
  {
    title: 'Making cache hits happen in production',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Stable prefixes</b>Put fixed content first (system prompt, tools, documents) and per-request content last; a timestamp at the top kills every hit.</li>
          <li style={def('#2563eb')}><b>Cache-aware routing</b>Send requests to the replica holding their prefix.</li>
          <li style={def('#d97706')}><b>Eviction</b>LRU on leaves; protect hot shared prefixes.</li>
          <li style={def('#7c3aed')}><b>MoE placement</b>Tensor parallelism inside a node, expert parallelism across GPUs for mixture-of-experts layers.</li>
        </ul>
        <p>Watch SLOs per phase: TTFT for prefill workers, TPOT for decode workers, and the KV transfer queue in between. Compress KV to FP8 before transfer when the fabric saturates.</p>
      </>
    ),
    stage: at(3, <RadixMovie />),
    takeaway: 'Order prompts for reuse, route by prefix, monitor each phase’s SLO.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why disaggregate prefill and decode?</dt><dd>They are bound by different resources; colocating lets long prefills stall decode, blowing up p99 TPOT.</dd></dl>
        <dl className="lsn-qa"><dt>What does disaggregation cost?</dt><dd>KV cache transfer time on TTFT and network capacity; short prompts are better kept local.</dd></dl>
        <dl className="lsn-qa"><dt>How does a radix prefix cache work?</dt><dd>Edges hold token runs; a new request follows the longest matching path, reuses its KV blocks, and splits an edge where it diverges.</dd></dl>
        <dl className="lsn-qa"><dt>When is prefix caching useless?</dt><dd>When prompts never repeat a prefix; traversal and memory are then pure overhead.</dd></dl>
        <dl className="lsn-qa"><dt>How big is the KV transfer for 8K tokens of an 8B GQA model?</dt><dd>8,000 × 128 KiB ≈ 1 GiB, about 21 ms at 400 Gb/s.</dd></dl>
      </>
    ),
    stage: at(4, <ServeMovie />),
    takeaway: 'Two regimes, KV transfer maths, radix reuse, prefix-friendly prompts.',
  },
];

export default function DisaggPrefix({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
