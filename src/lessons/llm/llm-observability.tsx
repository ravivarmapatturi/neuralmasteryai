import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import {
  C, DashMovie, MEAN, N_TRACES, P50, P95, P99, PRICE, RETRY_N, ROOT, slowest, TRACE, TraceMovie,
} from '../three/llm/ObservabilityScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const sp = (id: string) => TRACE.find((s) => s.id === id)!;
const plan = sp('plan'), ans = sp('ans'), tool = sp('tool');
const s2 = (x: number) => x.toFixed(2);

const FLOW = ['Wrong answer', 'Trace tree', 'Failing span', 'Tools', 'Dashboards', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="observability flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'One run, one wrong answer',
    body: (
      <>
        <p className="lsn-definition"><b>LLM observability</b> is recording and analysing what an LLM application does in production: traces of every model call, tool call and retrieval, with inputs, outputs, tokens, latency, cost and quality signals, so failures can be found and debugged.</p>
        <p><b>In plain words:</b> we record every step an AI request takes, so when an answer is wrong we can see exactly which step went bad.</p>
        <p>A user asked the support agent "what is the refund window?" and got "14 days". The real policy is 30 days. The logs say <code>200 OK</code>. Where did it go wrong: the plan, the search, the answer?</p>
        <p>An agent run is many steps. To debug it you need a <b>trace</b>: a record of every step with its inputs, outputs, timing and cost, linked into one tree.</p>
        <ul className="lsn-defs">
          <li style={def(C.root)}><b>Trace</b>Everything that happened for one request, with one trace id.</li>
          <li style={def(C.llm)}><b>Span</b>One timed step inside it: an LLM call, a tool call, a retrieval. A span records start, end, attributes and its <b>parent</b> span.</li>
        </ul>
      </>
    ),
    stage: at(0, <TraceMovie />),
    takeaway: 'A trace is a tree of spans. Without it, an agent failure is a black box.',
  },
  {
    title: 'Reading the trace tree',
    body: (
      <>
        <p>Our run has {TRACE.length} spans. Parent spans are computed from their children: the tool span lasts {s2(tool.dur)} s because its two retrieval children end at {s2(tool.end!)} s, and the root's tokens are the sum of its LLM calls.</p>
        <ol className="lsn-steps">
          <li>Plan call: {s2(plan.dur)} s, {plan.inTok} input + {plan.outTok} output tokens.</li>
          <li>Tool <code>search_docs</code>: embed the query, then vector search.</li>
          <li>Answer call: {s2(ans.dur)} s, {ans.inTok} + {ans.outTok} tokens. The slowest leaf span is <b>{slowest().name}</b>.</li>
          <li>Whole run: {s2(ROOT.dur)} s, {ROOT.inTok! + ROOT.outTok!} tokens, ${ROOT.cost.toFixed(4)} (at an assumed ${PRICE.inPerM}/M input, ${PRICE.outPerM}/M output).</li>
        </ol>
        <p>The waterfall view shows at a glance what ran in sequence, what could run in parallel, and where the time and money went.</p>
      </>
    ),
    stage: at(1, <TraceMovie />),
    takeaway: 'Durations and tokens roll up the tree: you see where time and cost go per step.',
  },
  {
    title: 'Finding the failing span',
    body: (
      <>
        <p>Open each span's inputs and outputs. The answer call did exactly what it was told: it repeated the document it was given. The plan was right. The fault is in the <b>vector search</b> span: its top hit was the 2022 policy (14 days) instead of the 2024 one (30 days).</p>
        <p>Without a trace you would probably rewrite the prompt, which cannot help. With one, the fix is clear: remove or down-rank outdated documents in the index, and add a check that retrieved policies carry the latest date.</p>
        <p>This is the main reason to trace: the step that looks wrong (the answer) is often not the step that is wrong.</p>
      </>
    ),
    stage: at(2, <TraceMovie start />),
    takeaway: 'Inspect span inputs and outputs; the visible failure is often caused upstream.',
  },
  {
    title: 'Standards and tools',
    body: (
      <>
        <p><b>OpenTelemetry</b> (OTel) is the open standard for traces across all software. Its <b>GenAI semantic conventions</b> define shared attribute names for LLM spans, such as <code>gen_ai.request.model</code>, <code>gen_ai.usage.input_tokens</code> and <code>gen_ai.usage.output_tokens</code>, so any backend can read them. The conventions are still marked as in development and change between versions.</p>
        <p>LLM-focused platforms such as <b>Langfuse</b> (open source) and <b>LangSmith</b> add what generic tracing lacks: full prompt and completion text, prompt versions, user feedback scores, and attaching eval results to traces. Many accept OTel data directly.</p>
        <p>Log carefully: prompts contain user data, so redact PII before it is stored, and set retention limits.</p>
      </>
    ),
    stage: at(3, <TraceMovie start />),
    takeaway: 'Emit OTel GenAI spans; view them in Langfuse, LangSmith or any OTel backend; redact PII.',
  },
  {
    title: 'Dashboards: from one trace to many',
    body: (
      <>
        <p>One trace explains one failure. Monitoring needs all of them. Here are {N_TRACES} simulated runs (seeded, so the numbers are stable): most take about 4 to 5 seconds, but {RETRY_N} runs retried a tool and took 3 seconds longer.</p>
        <ul className="lsn-defs">
          <li style={def(C.guard)}><b>p50</b>Half of runs are faster than {s2(P50)} s.</li>
          <li style={def(C.ret)}><b>p95</b>95% are faster than {s2(P95)} s. One user in 20 waits longer.</li>
          <li style={def(C.bad)}><b>p99</b>{s2(P99)} s.</li>
        </ul>
        <p>The mean, {s2(MEAN)} s, looks fine and hides the tail. Real dashboards track p50/p95 latency, tokens and cost per run, error and retry rates, and quality scores (user feedback, online evals), sliced by model and prompt version, and alert when they move.</p>
      </>
    ),
    stage: at(4, <DashMovie />),
    takeaway: 'Track percentiles, cost, errors and quality over many traces; alert on change.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>What is a span and what goes in it for an LLM call?</dt>
        <dd>A timed step with a parent, start and end, plus attributes: model name, input and output tokens, cost, the prompt and completion (redacted), status and errors.</dd>
        <dt>An agent gave a wrong answer. How do you debug it?</dt>
        <dd>Open its trace, walk the spans and check each input and output. Here the answer span was faithful; the vector search span returned a stale document.</dd>
        <dt>Why report p95 instead of average latency?</dt>
        <dd>Averages hide the slow tail. In our {N_TRACES} runs the mean was {s2(MEAN)} s but p95 was {s2(P95)} s, driven by retries.</dd>
        <dt>What is OpenTelemetry GenAI?</dt>
        <dd>A set of semantic conventions so LLM spans share attribute names (gen_ai.request.model, gen_ai.usage.input_tokens, ...) and can be sent to any OTel-compatible backend.</dd>
        <dt>What would you put on an LLM app dashboard?</dt>
        <dd>Latency percentiles, tokens and cost per request, error and retry rates, tool-call failures, and quality signals such as feedback and online eval scores, by model and prompt version.</dd>
      </dl>
    ),
    stage: at(5, <DashMovie />),
    takeaway: 'Trace every step, find the failing span, watch percentiles across all runs.',
  },
];

export default function Observability({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
