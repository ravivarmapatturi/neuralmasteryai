import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { A, ArchMovie, BASE, C, capacity, CapMovie, indexSize, MODEL_OPTS, TradeMovie, VARIANTS } from '../three/llm/SysDesignScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const c = capacity(BASE);
const ix = indexSize();
const v = VARIANTS.map((x) => capacity(x.o));
const m8 = MODEL_OPTS['8B'];

const FLOW = ['The brief', 'Architecture', 'Capacity', 'Trade-offs', 'Failures', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="system design flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The brief: a knowledge assistant for 50,000 people',
    body: (
      <>
        <p className="lsn-definition"><b>LLM system design</b> is designing a production application around language models end to end: requirements, model choice, retrieval and data, prompting, tools, evaluation, safety, serving, cost and monitoring.</p>
        <p><b>In plain words:</b> we plan a full AI assistant for a big company step by step: what parts it needs, how much it must handle, and what can go wrong.</p>
        <p>"Design an assistant that answers employees' questions from internal documents." In an interview, do not start drawing. Start by pinning down requirements, because every later number depends on them.</p>
        <ol className="lsn-steps">
          <li><b>Users and load:</b> {A.employees.toLocaleString()} employees; assume {A.dailyActive * 100}% use it daily, {BASE.queriesPerUser} questions each, mostly during {A.workHours} working hours.</li>
          <li><b>Quality:</b> answers must cite their sources and say "I don't know" rather than guess.</li>
          <li><b>Security:</b> a user may only see answers drawn from documents they are allowed to open.</li>
          <li><b>Latency:</b> first words within about a second, streamed.</li>
          <li><b>Data:</b> about {(A.docs / 1e6).toFixed(0)} million documents in wikis, drives and tickets, changing daily.</li>
        </ol>
      </>
    ),
    stage: at(0, <ArchMovie />),
    takeaway: 'Requirements first: load, quality, permissions, latency, data size.',
  },
  {
    title: 'The architecture',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def(C.ing)}><b>Ingest</b>Connectors pull documents and, crucially, their access lists (ACLs). Documents are cleaned and chunked.</li>
          <li style={def(C.idx)}><b>Index</b>Each chunk gets an embedding and a keyword (BM25) entry, tagged with its ACL. {ix.chunks.toLocaleString()} chunks × {A.dims} dims × 4 bytes = {ix.fp32GB.toFixed(0)} GB of vectors ({ix.int8GB.toFixed(0)} GB at int8).</li>
          <li style={def(C.ret)}><b>Retrieve</b>Hybrid search filtered by the user's permissions, then a reranker picks the best {BASE.topK} chunks.</li>
          <li style={def(C.gen)}><b>Generate</b>The LLM answers from those chunks only, with citations.</li>
          <li style={def(C.grd)}><b>Guard</b>Output checks for PII and policy, plus refusal when evidence is missing.</li>
          <li style={def(C.obs)}><b>Observe</b>Traces, cost, feedback and online evals for every request.</li>
        </ul>
        <p>Permission filtering must happen <i>at retrieval</i>, before the model sees text. Filtering after generation is too late: the model may already have summarised a document the user cannot open.</p>
      </>
    ),
    stage: at(1, <ArchMovie />),
    takeaway: 'Ingest → index → retrieve (with ACL filter) → generate → guard, with observability around all of it.',
  },
  {
    title: 'Capacity, worked through',
    body: (
      <>
        <p>Turn users into GPUs, one line at a time. Peak load is {c.peakQps.toFixed(1)} questions per second. Each sends {c.inTok.toLocaleString()} prompt tokens and gets {A.outTok} back.</p>
        <Tex block>{String.raw`\text{GPUs} = \Big(\frac{\text{prompt tok/s}}{\text{prefill rate}} + \frac{\text{output tok/s}}{\text{decode rate}}\Big) \times \text{headroom}`}</Tex>
        <p>With assumed per-GPU rates for an 8B model ({m8.prefill.toLocaleString()} prompt and {m8.decode.toLocaleString()} generated tokens per second), that is {c.gpuBusy.toFixed(2)} GPUs busy, × {A.headroom} headroom = <b>{c.gpus} GPUs</b>. <b>Little's law</b> (requests in flight = arrival rate × time each takes) gives {c.peakQps.toFixed(1)} × {c.latS.toFixed(1)} s ≈ {Math.round(c.concurrent)} answers streaming at once, which sets how much KV cache you need.</p>
        <p>Switch the questions per user: the GPU count scales linearly. The rates are assumptions; in a real design you would benchmark your model on your hardware and replace them.</p>
      </>
    ),
    stage: at(2, <CapMovie />),
    takeaway: 'Users → QPS → tokens/s → GPU-seconds → GPUs, plus headroom. State every assumption.',
  },
  {
    title: 'Trade-offs: latency, quality, cost',
    body: (
      <>
        <p>Interviewers want to hear what each knob costs. Our model computes cost and latency; quality must be measured with evals.</p>
        <ol className="lsn-steps">
          <li><b>Drop the reranker:</b> saves {(v[0].latS - v[1].latS).toFixed(2)} s, but the top chunks get less precise.</li>
          <li><b>Top-k 3 instead of 6:</b> prompts shrink to {v[2].inTok.toLocaleString()} tokens and GPUs drop to {v[2].gpus}, but the answer chunk is missed more often.</li>
          <li><b>70B model:</b> {v[3].gpus} GPUs instead of {v[0].gpus} and {v[3].latS.toFixed(1)} s per answer, for usually better reasoning.</li>
        </ol>
        <p>A common answer: use the small model by default, route hard questions to the large one, keep the reranker (cheap for its gain), and let the eval set decide top-k.</p>
      </>
    ),
    stage: at(3, <TradeMovie />),
    takeaway: 'Every knob moves cost, latency and quality together; decide with evals and numbers.',
  },
  {
    title: 'Failure modes to design for',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>Permission leaks:</b> stale ACLs in the index. Re-sync permissions often and filter at query time.</li>
          <li><b>Stale content:</b> an old policy outranks the new one. Track document dates and versions; prefer the latest.</li>
          <li><b>No good evidence:</b> the model guesses. Require citations and refuse when retrieval scores are low.</li>
          <li><b>Prompt injection</b> inside documents. Treat retrieved text as data; the assistant has no write tools.</li>
          <li><b>Load spikes:</b> queue with timeouts, fall back to the small model, cache frequent answers.</li>
          <li><b>Silent quality drift:</b> online evals and feedback dashboards with alerts.</li>
        </ol>
      </>
    ),
    stage: at(4, <ArchMovie />),
    takeaway: 'Name the failures: permissions, staleness, no evidence, injection, load, drift.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>How do you estimate GPUs for this system?</dt>
        <dd>{A.employees.toLocaleString()} × {A.dailyActive} × {BASE.queriesPerUser} = {c.perDay.toLocaleString()} questions/day → {c.peakQps.toFixed(1)} peak QPS → {Math.round(c.prefillTokS).toLocaleString()} prompt and {Math.round(c.decodeTokS).toLocaleString()} output tokens/s → divide by benchmarked per-GPU rates, add headroom: {c.gpus} GPUs under our assumptions.</dd>
        <dt>Where do you enforce document permissions?</dt>
        <dd>At retrieval, as a filter on chunks tagged with ACLs synced from the source systems, so the model never sees forbidden text.</dd>
        <dt>How big is the vector index?</dt>
        <dd>{ix.chunks.toLocaleString()} chunks × {A.dims} floats × 4 bytes ≈ {ix.fp32GB.toFixed(0)} GB, about {ix.int8GB.toFixed(0)} GB with int8 quantisation, before index overhead.</dd>
        <dt>How do you keep latency low?</dt>
        <dd>Stream tokens, keep retrieval under ~200 ms, use a small model by default with routing, prompt-cache the system prompt, cache frequent answers. Here first token ≈ {c.ttftS.toFixed(2)} s.</dd>
        <dt>What would you monitor after launch?</dt>
        <dd>p50/p95 latency, cost per question, retrieval hit rate, citation coverage, refusal rate, user feedback and online eval scores, by model and prompt version.</dd>
      </dl>
    ),
    stage: at(5, <CapMovie />),
    takeaway: 'Requirements, architecture, numbers, trade-offs, failure modes: in that order.',
  },
];

export default function SystemDesign({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
