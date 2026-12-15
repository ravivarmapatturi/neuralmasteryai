import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { GateMovie, MatrixMovie, PctMovie } from '../three/learn/CsxBenchScenes';
import { decide, latencies, matrix, unequal } from '../three/learn/CsxBenchSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const u = unequal();
const m = matrix();
const ratios = m.flat().map((c) => c.ratio);
const keep = latencies(false), drop = latencies(true);
const d87 = decide(0.87), d89 = decide(0.89);
const ms = (v: number) => `${Math.round(v)} ms`;

const FLOW = ['Model card', 'Dimensions', 'Freeze workload', 'Percentiles', 'Gates + cost', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="model catalog and benchmarking flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Categories and the model-card checklist',
    body: (
      <>
        <p className="lsn-definition"><b>Benchmarking</b> compares models on fixed test sets and metrics. Doing it honestly means using held-out data, matching prompts and settings, reporting variance, and testing on your own task, because public benchmark scores can be contaminated or unrepresentative.</p>
        <p><b>In plain words:</b> to pick a model fairly, test every candidate on the same fixed work, look at the slow cases too, then compare price.</p>
        <p>Scores and names go stale in months; the questions do not. First pick the category: LLM, vision-language model, embedding model, reranker, speech, image, video or audio generation, reasoning model. Then read every candidate against the same model-card checklist.</p>
        <ul className="lsn-defs">
          <li style={def('#3b82f6')}><b>Architecture and parameters</b>For MoE models, active parameters set per-token compute, not the total.</li>
          <li style={def('#f59e0b')}><b>Context length</b>Bounds the KV cache you must provision.</li>
          <li style={def('#16a34a')}><b>Data, recency, license</b>Knowledge cutoff drives RAG vs fine-tuning; licence terms change between versions.</li>
          <li style={def('#a855f7')}><b>Support</b>Engines, LoRA tooling, ready-made GGUF/AWQ/GPTQ quantizations, stated out-of-scope uses.</li>
        </ul>
      </>
    ),
    stage: at(0, <MatrixMovie />),
    takeaway: 'A durable checklist beats a leaderboard that will be stale next quarter.',
  },
  {
    title: 'Benchmark dimensions by system type',
    body: (
      <>
        <p>A served model is measured on latency (TTFT, TPOT, end to end, at p50/p95/p99), throughput (tokens/s, requests/s), memory (weights plus KV cache) and cost per million tokens. Retrieval models are measured on recall@k, precision@k, MRR, NDCG, retrieval latency and cost per query. General quality comes from the evaluation methods: metrics, LLM-as-judge, human and adversarial review.</p>
        <Tex block>{String.raw`\text{e2e} = \text{TTFT} + N_{\text{out}} \times \text{TPOT}`}</Tex>
      </>
    ),
    stage: at(1, <MatrixMovie />),
    takeaway: 'Name the dimension and its unit before quoting any number.',
  },
  {
    title: 'Freeze the workload before comparing',
    body: (
      <>
        <p>{`Two records: small-int8 at ${u.a.perUserTokS.toFixed(0)} tok/s with 128-token prompts at concurrency 1, large-fp16 at ${u.b.perUserTokS.toFixed(0)} tok/s with 2,048-token prompts at concurrency 32. They exercise different prefill, decode and queueing regimes, so the gap says nothing about the models.`}</p>
        <p>{`Run both on one matrix: 2 input lengths × 2 output lengths × 3 concurrencies = 12 cells. In this toy serving model small-int8 wins every cell, but the margin moves from ${Math.max(...ratios).toFixed(2)}x to ${Math.min(...ratios).toFixed(2)}x depending on the cell. Fix model revision, precision, lengths, load, warm-up, repeats, percentiles, hardware and units in the plan.`}</p>
      </>
    ),
    stage: at(2, <MatrixMovie />),
    takeaway: 'Same lengths, same load, same hardware, or it is not a comparison.',
  },
  {
    title: 'Percentiles and warm-up',
    body: (
      <>
        <p>{`200 simulated requests at one cell: about 400 ms typical, a 3% slow tail, and a first 20 that pay compilation and cold caches. Keeping the warm-up gives mean ${ms(keep.mean)}, p50 ${ms(keep.p50)}, p95 ${ms(keep.p95)}, p99 ${ms(keep.p99)}. Discarding it gives mean ${ms(drop.mean)}, p95 ${ms(drop.p95)}, p99 ${ms(drop.p99)}.`}</p>
        <p>The mean hides the stalls users feel, and warm-up pollutes the tail more than the median. Record p50, p95 and p99, discard a declared warm-up, and run enough repeats per cell that the p99 rests on more than one request.</p>
      </>
    ),
    stage: at(3, <PctMovie />),
    takeaway: 'Report percentiles after a declared warm-up.',
  },
  {
    title: 'Gates first, then cost',
    body: (
      <>
        <p>{`The decision record sets limits (quality ≥ 0.88, p95 TTFT ≤ 800 ms, p95 TPOT ≤ 40 ms, cost ≤ $0.50 per request), keeps the candidates that pass all of them, and picks the cheapest. With small-int8 at quality 0.87 only ${d87.eligible.join(', ')} passes, so the decision is ${d87.decision}. Raise small-int8 to 0.89 and the decision flips to ${d89.decision}, because it is cheaper.`}</p>
        <p>The record also names what would overturn it, so the next benchmark run has a clear question to answer. These candidate numbers are illustrative; replace them with one controlled run.</p>
      </>
    ),
    stage: at(4, <GateMovie />),
    takeaway: 'Hard limits filter; cost ranks what survives.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>{`small-int8 ${u.a.perUserTokS.toFixed(0)} tok/s at conc 1, large-fp16 ${u.b.perUserTokS.toFixed(0)} at conc 32. Which is faster?`}</dt><dd>Unknown; the workloads differ. Rerun both on the same length and load matrix.</dd></dl>
        <dl className="lsn-qa"><dt>Why report p99 and not the mean?</dt><dd>{`The mean (${ms(drop.mean)}) sits near the median and hides the tail (${ms(drop.p99)}) that users actually notice.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why discard warm-up?</dt><dd>{`Compilation and cache fills inflate the tail: p95 ${ms(keep.p95)} with warm-up vs ${ms(drop.p95)} without.`}</dd></dl>
        <dl className="lsn-qa"><dt>MoE model with 47B total, 13B active parameters: what drives per-token compute?</dt><dd>The 13B active; memory still has to hold all 47B.</dd></dl>
        <dl className="lsn-qa"><dt>How do you pick between two passing models?</dt><dd>Cheapest that clears every hard gate, with the overturn conditions written down.</dd></dl>
      </>
    ),
    stage: at(5, <PctMovie />),
    takeaway: 'Checklist, frozen workload, percentiles, gates, cost.',
  },
];

export default function LcModelCatalogAndBenchmarking({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
