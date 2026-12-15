import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { COSTS, CostMovie, GRAPH_WAVES, LoopMovie, SERIAL_WAVES, TRACE, WavesMovie } from '../three/learn/PlanExecuteScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const usd = (v: number) => `$${v.toFixed(4)}`;
const [c3, c5, c10] = COSTS;

const FLOW = ['Plan first', 'Run loop', 'Cost', 'Plan graph', 'Limits', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="plan and execute flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Plan the whole route, then drive',
    body: (
      <>
        <p className="lsn-definition"><b>Plan-and-execute</b> is an agent pattern in which a planner model first writes a step-by-step plan for the whole task, and an executor then carries out the steps one by one, re-planning only when a step fails or new information appears.</p>
        <p><b>In plain words:</b> the agent writes the whole to-do list first, then works through it step by step.</p>
        <p>ReAct decides the next move after every observation. <b>Plan-and-execute</b> maps the whole route first, then runs it. It has three real components:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Planner</b>One LLM call that reasons about the entire task and writes a full multi-step plan.</li>
          <li style={def('#16a34a')}><b>Executor</b>Runs each step with just the user's query and that step: a small prompt, cheap enough for a smaller model.</li>
          <li style={def('#f59e0b')}><b>Replanner</b>After execution, finishes or writes a follow-up plan based on what actually happened.</li>
        </ul>
      </>
    ),
    stage: at(0, <LoopMovie />),
    takeaway: 'Planner once, executor per step, replanner when reality disagrees.',
  },
  {
    title: 'The orchestration loop, run',
    body: (
      <>
        <p>The stage runs the page's loop exactly: execute steps in order; on failure ask the replanner for replacement steps and splice them in right after the failed one.</p>
        <p>{`Plan: ${TRACE.results.slice(0, 3).map((r) => r.step).join(', ')}. The third fetch fails with 404; the replanner splices in an archive fetch, which succeeds. ${TRACE.results.length} attempts, ${TRACE.replans} replanner call, task completed: ${TRACE.completed}.`}</p>
        <p>Note what is kept: the failed attempt stays in the trace. Deleting it would hide an unreliable path behind a successful retry.</p>
      </>
    ),
    stage: at(1, <LoopMovie />),
    takeaway: 'Splice replacements after the failure; never erase the failed attempt.',
  },
  {
    title: 'Why it is often cheaper than ReAct',
    body: (
      <>
        <p>ReAct calls the large model after every tool result, and each call re-reads a transcript that grew by one observation. With system prompt S and observations of size o, n steps cost</p>
        <Tex block>{String.raw`\text{ReAct tokens} = \sum_{k=0}^{n} (S + k\,o) \;\sim\; O(n^2)`}</Tex>
        <p>{`Plan-and-execute uses two big calls (plan, finish) and n small-model calls with short prompts. With S = 1,500, o = 800 and illustrative prices, 5 steps cost ${usd(c5.react.usd)} vs ${usd(c5.pe.usd)}; 10 steps ${usd(c10.react.usd)} vs ${usd(c10.pe.usd)}. Even at 3 steps it is ${usd(c3.react.usd)} vs ${usd(c3.pe.usd)}.`}</p>
        <p>LangChain names three wins: speed (no big call per tool), cost (small executors) and quality (one call reasons over the whole task).</p>
      </>
    ),
    stage: at(2, <CostMovie />),
    takeaway: 'ReAct tokens grow quadratically with steps; P&E keeps big-model calls at two.',
  },
  {
    title: 'Plans as graphs',
    body: (
      <>
        <p>The basic pattern is "still restricted by serial tool calling". If step 3 does not use anything step 2 produced, their order is an accident of writing the plan as a list. <b>LLMCompiler</b> (Kim et al., 2023) has the planner output a DAG; every step whose inputs are ready runs at once.</p>
        <p>{`On the stage, three independent searches, a compare and a report: ${SERIAL_WAVES.length} waves as a list, ${GRAPH_WAVES.length} as a DAG.`}</p>
      </>
    ),
    stage: at(3, <WavesMovie />),
    takeaway: `Same five steps: ${SERIAL_WAVES.length} sequential waves vs ${GRAPH_WAVES.length} as a DAG.`,
  },
  {
    title: 'Where it loses, and how agents plan today',
    body: (
      <>
        <p>A committed plan is the wrong structure when each step's <i>result</i> changes what the next step should be: debugging, exploration. Use ReAct there. Short 2–3 step tasks do not need a planning call at all.</p>
        <p>In 2026 separate planner models are less common: reasoning models plan internally, and coding agents keep a to-do list as a tool they write, tick off and revise. The explicit pattern still wins when executors should be cheaper models, when a person must approve the plan first, or when steps should run as a graph.</p>
        <p>Always bound it: a maximum number of retries and total steps.</p>
      </>
    ),
    stage: at(4, <CostMovie />),
    takeaway: 'Use it for predictable-shape tasks; ReAct for tasks whose next step depends on the last result.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Name the three components.</dt><dd>Planner (one call, full plan), executor (runs each step, often a smaller model), replanner (finish or revise based on results).</dd></dl>
        <dl className="lsn-qa"><dt>A step times out. What does a replanner do that a fixed plan cannot?</dt><dd>Looks at why it failed and writes replacement steps from the current state, keeping earlier results.</dd></dl>
        <dl className="lsn-qa"><dt>Why is ReAct more expensive on long tasks?</dt><dd>It calls the large model after every tool result over a growing transcript, so tokens grow roughly with n².</dd></dl>
        <dl className="lsn-qa"><dt>What does LLMCompiler add?</dt><dd>The plan is a DAG, so independent steps run in parallel instead of one at a time.</dd></dl>
        <dl className="lsn-qa"><dt>When would you not use it?</dt><dd>Exploratory tasks like debugging, very short tasks, or a reasoning model that plans internally with a to-do tool.</dd></dl>
      </>
    ),
    stage: at(5, <WavesMovie />),
    takeaway: 'Plan once, execute cheaply, replan on evidence, parallelise real DAGs.',
  },
];

export default function PlanAndExecute({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
