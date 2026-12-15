import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import React3D from '../three/llm/React3D';
import {
  FIRST_ATTEMPT_ANSWER, PLAN, PatternsMovie, QUESTION, REACT, REACT_IN, REFLECT, RIGHT_DAYS, RIGHT_KM, RIGHT_WH, ReactTraceMovie, WORLD, WRONG_WH,
} from '../three/llm/ReactScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const order = WORLD.orders.A17;
const stock = WORLD.stock[order.item];

const FLOW = ['Three ways', 'ReAct', 'Plan first', 'Reflection', 'Choosing', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="react flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'One task, three ways to run it',
    body: (
      <>
        <p className="lsn-definition"><b>ReAct</b> (Reasoning + Acting) is an agent pattern in which the model alternates between a short reasoning step (a thought about what to do next), an action (a tool call), and an observation (the tool's result), repeating until it can give the final answer.</p>
        <p><b>In plain words:</b> an agent can think one step at a time, make a whole plan up front, or check its own work and try again.</p>
        <p>The previous lesson built the agent loop. This one asks: how should the model organise its steps? We use one small task throughout: "{QUESTION}"</p>
        <p>The tool world is a plain JavaScript object with three lookups. Order A17 is {order.qty} × {order.item} for {order.city}. Stock is Pune {stock.Pune}, Chennai {stock.Chennai}, Delhi {stock.Delhi}. Delivery takes 1 + ⌈km / 300⌉ days.</p>
        <ul className="lsn-defs">
          <li style={def('#6366f1')}><b>ReAct</b>Reason and act in turns: write a thought, call one tool, read the result, repeat.</li>
          <li style={def('#0ea5e9')}><b>Plan-and-Execute</b>Write the full plan once, then run each step with a small, cheap call.</li>
          <li style={def('#db2777')}><b>Reflection</b>Answer, ask a critic to check the answer against the evidence, then retry.</li>
        </ul>
      </>
    ),
    stage: at(0, <React3D />),
    extra: { label: 'Trace and tokens', node: <ReactTraceMovie start={1} /> },
    takeaway: 'Same tools, same task: the patterns differ in how the steps are organised.',
  },
  {
    title: 'ReAct: Thought, Action, Observation',
    body: (
      <>
        <p>ReAct (Yao et al., 2022) makes the model write its reasoning as text before each tool call. The harness runs the tool and appends the <b>Observation</b> to the trace. Drag the slider through the {REACT_IN.length} calls.</p>
        <ol className="lsn-steps">
          <li>Thought: need the order. Action: get_order("A17").</li>
          <li>Thought: need a warehouse with ≥ {order.qty} units. Action: get_stock.</li>
          <li>Thought: {RIGHT_WH} is the nearest with enough. Action: get_distance → {RIGHT_KM} km.</li>
          <li>Final: {RIGHT_WH}, {RIGHT_DAYS} days.</li>
        </ol>
        <p>The bars show input tokens per call: {REACT_IN.join(' → ')}. Each call re-reads the whole trace, so it grows every step.</p>
      </>
    ),
    stage: at(1, <ReactTraceMovie start={4} />),
    takeaway: 'ReAct adapts after every observation, but every step pays for the growing trace.',
  },
  {
    title: 'Plan-and-Execute: plan once, run cheaply',
    body: (
      <>
        <p>A <b>planner</b> call writes the numbered steps up front. A small <b>executor</b> call then runs each step, seeing only its step and the previous result, not the whole history. A last call writes the answer.</p>
        <p>Here that is {PLAN.llmCalls} LLM calls against ReAct's {REACT.llmCalls}, but only {PLAN.inTok} input tokens against {REACT.inTok}, because no call re-reads a long trace. The executor can also be a cheaper model.</p>
        <p>The weakness: the plan is fixed. If an observation surprises the plan (the warehouse is closed, the order does not exist), the agent needs a <b>replan</b> step, or it carries on with a plan that no longer fits.</p>
      </>
    ),
    stage: at(2, <PatternsMovie start={1} />),
    takeaway: 'Plan-and-Execute is cheaper on predictable tasks; it needs replanning when reality surprises it.',
  },
  {
    title: 'Reflection: catch your own mistake',
    body: (
      <>
        <p>Now a sloppier first attempt: it looks for "a warehouse that has the item" and picks {WRONG_WH}, answering "{FIRST_ATTEMPT_ANSWER}". But {WRONG_WH} holds {stock[WRONG_WH]} lamp and the order is for {order.qty}.</p>
        <p>A <b>critic</b> call reads the trace and checks the answer against the observations. It flags the stock mismatch. Attempt 2 keeps the old observations, fetches only the missing distance, and answers {RIGHT_WH}, {RIGHT_DAYS} days.</p>
        <p>Cost of being right: {REFLECT.llmCalls} LLM calls and {REFLECT.inTok} input tokens, about {(REFLECT.inTok / REACT.inTok).toFixed(1)}× a clean ReAct run. Reflection only helps when the critic can check something concrete; a critic with no evidence just agrees.</p>
      </>
    ),
    stage: at(3, <PatternsMovie start={2} />),
    takeaway: 'Reflection trades extra calls for a second look; it works when the check is grounded in evidence.',
  },
  {
    title: 'Choosing a pattern',
    body: (
      <>
        <p>Toggle the three runs and compare the counters. All three reach the right answer here, at very different costs.</p>
        <ul className="lsn-defs">
          <li style={def('#6366f1')}><b>ReAct</b>{REACT.llmCalls} calls, {REACT.inTok} input tokens. Best when each step depends on what the last one found.</li>
          <li style={def('#0ea5e9')}><b>Plan-and-Execute</b>{PLAN.llmCalls} calls, {PLAN.inTok} input tokens. Best for long tasks with a predictable shape.</li>
          <li style={def('#db2777')}><b>Reflection</b>{REFLECT.llmCalls} calls, {REFLECT.inTok} input tokens. Best when mistakes are costly and can be checked.</li>
        </ul>
        <p>In practice they mix: a planner whose steps are run by small ReAct loops, with a critic before any irreversible action. Token counts here use the ≈ 4 characters per token estimate.</p>
      </>
    ),
    stage: at(4, <PatternsMovie start={0} />),
    takeaway: 'Pick by task shape: adaptive (ReAct), predictable (plan), or high-stakes and checkable (reflect).',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>What is ReAct?</dt>
        <dd>A prompting pattern where the model alternates a written Thought, a tool Action and the returned Observation, so each decision uses the latest evidence. Cost grows because every call re-reads the trace ({REACT_IN.join(', ')} tokens here).</dd>
        <dt>When does Plan-and-Execute beat ReAct?</dt>
        <dd>When the task shape is known in advance: fewer tokens per call ({PLAN.inTok} vs {REACT.inTok} total here), cheaper executor models, and easier parallelism. It needs a replan step when an observation breaks the plan.</dd>
        <dt>Why can reflection fail?</dt>
        <dd>The critic is the same kind of model; without concrete evidence or a test to check against, it tends to approve wrong answers. It also multiplies cost ({REFLECT.llmCalls} calls vs {REACT.llmCalls}).</dd>
        <dt>Where does the "thought" text actually help?</dt>
        <dd>It makes the next action conditional on stated reasoning and gives you a readable trace for debugging and evaluation, as with the stock check that ruled out {WRONG_WH}.</dd>
      </dl>
    ),
    stage: at(5, <PatternsMovie start={2} />),
    takeaway: 'Know the trade: adaptivity vs token cost vs a grounded second check.',
  },
];

export default function ReactLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
