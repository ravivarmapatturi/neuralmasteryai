import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import MultiAgent3D from '../three/llm/MultiAgent3D';
import { A, D4, FanoutMovie, M4, N0, S4, TradeoffMovie, multi, single } from '../three/llm/MultiAgentScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pct = (v: number) => `${(v * 100).toFixed(0)}%`;
const k = (v: number) => `${(v / 1000).toFixed(0)}k`;
const s1 = single(1), m1 = multi(1);

const FLOW = ['Split or not', 'Single agent', 'Fan out', 'Dependent', 'Trade-off', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="multi agent flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'One research task, split or not',
    body: (
      <>
        <p className="lsn-definition">A <b>multi-agent system</b> splits a task across several language-model agents with separate roles, prompts or tools, such as a planner, workers and a reviewer, that communicate through messages or a shared state, usually under an orchestrator.</p>
        <p><b>In plain words:</b> one boss hands parts of a big job to several helpers who work at the same time, which helps only when the parts don't depend on each other.</p>
        <p>The task: "Compare {N0} vector databases on price, speed and licence." Each database is a <b>sub-question</b> that needs about {A.steps} tool steps: search, read two pages, write a note. Each tool result adds about {A.perStep.toLocaleString()} tokens to the context.</p>
        <ul className="lsn-defs">
          <li style={def('#f59e0b')}><b>Single agent</b>One loop does all {N0 * A.steps} steps in one context that keeps growing.</li>
          <li style={def('#6366f1')}><b>Orchestrator</b>An agent that splits the task, hands out pieces and merges the results.</li>
          <li style={def('#0ea5e9')}><b>Worker</b>A separate agent with its own fresh context, given one sub-question and asked for a short report ({A.report} tokens).</li>
        </ul>
        <p>All numbers in this lesson come from a small simulation with stated assumptions, not from a real model. The point is the shape of the trade-off.</p>
      </>
    ),
    stage: at(0, <MultiAgent3D />),
    extra: { label: 'Fan-out modes', node: <FanoutMovie start="single" /> },
    takeaway: 'Multi-agent = several LLM loops with separate contexts, coordinated by one of them.',
  },
  {
    title: 'The single agent drowns in its own context',
    body: (
      <>
        <p>The single agent's context reaches {k(S4.maxCtx)} tokens by the last step, and every call re-reads everything before it: {k(S4.tokens)} input tokens and {S4.seconds.toFixed(0)} seconds in total.</p>
        <p>We also assume each step is slightly more error-prone as the context gets longer and more cluttered ({pct(A.pStep0)} right in an empty context, {pct(A.pDrop)} worse per 10k tokens). Over {N0 * A.steps} steps that compounds to {pct(S4.success)} success.</p>
      </>
    ),
    stage: at(1, <FanoutMovie start="single" />),
    takeaway: 'One long context means quadratic re-reading and more chances to lose the thread.',
  },
  {
    title: 'Fan out: orchestrator and parallel workers',
    body: (
      <>
        <p>The orchestrator writes {N0} sub-tasks. {N0} workers run <b>at the same time</b>, each starting from a clean {k(A.prompt)} prompt, so none goes past {k(M4.maxCtx)} tokens. The merge call reads only their reports.</p>
        <span className="lsn-formula">{`latency = plan + max(workers) + merge = ${M4.seconds.toFixed(0)} s   (single: ${S4.seconds.toFixed(0)} s)\ntokens  = ${k(M4.tokens)}   (single: ${k(S4.tokens)})\nsuccess = ${pct(M4.success)}   (single: ${pct(S4.success)})`}</span>
        <p>It costs more LLM calls ({M4.calls} vs {S4.calls}): every worker re-reads the base prompt, plus a plan and a merge. At N = 1 that overhead makes it strictly worse: {k(m1.tokens)} tokens vs {k(s1.tokens)}.</p>
      </>
    ),
    stage: at(2, <FanoutMovie start="parallel" />),
    takeaway: 'Parallel workers win on latency and keep each context small, at the price of coordination calls.',
  },
  {
    title: 'When splitting hurts: dependent steps',
    body: (
      <>
        <p>Now suppose each sub-question depends on the last ("pick the cheapest, then benchmark it, then check its licence"). Workers must run one after another, and each gets only a {A.report}-token <b>hand-off</b> from the previous one.</p>
        <p>We assume a hand-off keeps the needed detail {pct(A.handoff)} of the time. Latency rises to {D4.seconds.toFixed(0)} s, and success falls to {pct(D4.success)}, below the single agent's {pct(S4.success)}.</p>
        <p>Rule of thumb: split work that is <b>broad and independent</b> (research, search over many sources); keep <b>deep, tightly coupled</b> work (most coding edits) in one agent.</p>
      </>
    ),
    stage: at(3, <FanoutMovie start="dependent" />),
    takeaway: 'Multi-agent helps on parallel, separable work; hand-offs on coupled work lose information.',
  },
  {
    title: 'The trade-off across N',
    body: (
      <>
        <p>Switch between latency, tokens and success for 1 to 6 sub-questions. Parallel latency stays flat while the single agent's grows; single-agent success falls fastest.</p>
        <p>Be careful with the tokens chart: in this toy the single agent pays most because of quadratic re-reading. Real multi-agent systems often spend <i>more</i> tokens than one agent, because each worker explores more widely; Anthropic has reported its multi-agent research system using many times the tokens of a chat. Spend them only when the task is valuable enough.</p>
      </>
    ),
    stage: at(4, <TradeoffMovie />),
    takeaway: 'Measure latency, tokens and success together; multi-agent rarely wins all three.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>When would you use orchestrator-worker?</dt>
        <dd>For broad tasks that split into independent parts (research across many sources): workers run in parallel with small, focused contexts. Here {M4.seconds.toFixed(0)} s vs {S4.seconds.toFixed(0)} s for {N0} sub-questions.</dd>
        <dt>When is a single agent better?</dt>
        <dd>When steps depend on each other, when N is small (at N = 1 the coordination overhead only adds cost), or when hand-offs would drop context, as in the dependent case ({pct(D4.success)} vs {pct(S4.success)}).</dd>
        <dt>What is a hand-off?</dt>
        <dd>Passing control and a summary from one agent to another. The summary is lossy, so define what it must contain (a schema), and log it for debugging.</dd>
        <dt>What new failure modes appear?</dt>
        <dd>Duplicate work, contradictory worker results, the orchestrator mis-splitting the task, cost blow-ups from many parallel calls, and harder tracing. Cap workers and budget per worker.</dd>
      </dl>
    ),
    stage: at(5, <FanoutMovie start="parallel" />),
    takeaway: 'Split independent breadth; keep coupled depth together; always budget and trace.',
  },
];

export default function MultiAgent({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
