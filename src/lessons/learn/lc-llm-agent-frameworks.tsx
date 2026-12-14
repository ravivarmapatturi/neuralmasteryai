import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { miscConf, miscRoundTrips, miscRunGraph } from '../three/learn/MiscAgentFwMath';
import { MiscAgentGraphMovie, MiscTripsMovie } from '../three/learn/MiscAgentFwScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const R6 = miscRunGraph(0.6, true), R8 = miscRunGraph(0.8, true), R95 = miscRunGraph(0.95, true);

const FLOW = ['Need one?', 'Explicit graph', 'Cap the cycles', 'Five frameworks', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="llm agent frameworks flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Do you need a framework at all?',
    body: (
      <>
        <p className="lsn-definition"><b>LLM and agent frameworks</b> (LangChain, LangGraph, LlamaIndex, the OpenAI and Claude Agent SDKs and others) provide building blocks for model calls, tools, retrieval, memory and orchestration, so applications don't re-implement the agent loop from scratch.</p>
        <p><b>In plain words:</b> an agent framework mostly gives you a loop: call the model, run the tool it asks for, feed the result back; the good ones make that loop an explicit graph with a limit on how many times it may go round.</p>
        <p>An agent is an LLM engine, tools, an output parser, a system prompt, memory and error handling. If the flow is a short chain of prompts, plain code with the provider SDK gives full control and nothing to learn. Frameworks earn their place when retrieval, tools and multi-step control flow have to be coordinated.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>LangChain</b>Composable chains, retrievers over any vector store, agents.</li>
          <li style={def('#16a34a')}><b>LlamaIndex</b>Data connectors, chunking, indexes and query engines; FunctionAgent on top.</li>
          <li style={def('#a855f7')}><b>MCP SDKs</b>Expose your tools to any MCP client; the SDK handles the protocol.</li>
        </ul>
      </>
    ),
    stage: at(0, <MiscTripsMovie />),
    takeaway: 'Plain code first; adopt a framework when coordination is the hard part.',
  },
  {
    title: 'Control flow as an explicit graph',
    body: (
      <>
        <p>LangGraph models the agent as nodes and edges with shared state, so cycles and branches are visible and checkpointable. The stage executes one: Plan, then Act and Check in a cycle until confidence clears a threshold, then Human review only for risky actions.</p>
        <Tex block>{String.raw`c_k = 1 - 0.55 \cdot 0.72^{\,k-1}`}</Tex>
        <p>{`In this toy each Act pass closes 28% of the remaining gap. At threshold 0.6 the graph exits after ${R6.acts} passes (${R6.final.toFixed(3)}); at 0.8 after ${R8.acts} (${R8.final.toFixed(3)}).`}</p>
      </>
    ),
    stage: at(1, <MiscAgentGraphMovie />),
    takeaway: 'Nodes, edges, state; cycles and branches are first-class.',
  },
  {
    title: 'Every cycle needs a cap',
    body: (
      <>
        <p>{`Raise the threshold to 0.95. After 8 passes confidence is ${R95.final.toFixed(3)}, still short, and only the loop cap stops it (the 9th pass would reach ${miscConf(9).toFixed(3)}). Graph frameworks make you name this edge; a hand-rolled while loop lets you forget it.`}</p>
        <p>The conditional branch matters as much: a human-in-the-loop checkpoint only on risky actions keeps review cheap. CrewAI sits higher: role-based agents (researcher, writer) collaborating, faster to set up, less control over the graph.</p>
      </>
    ),
    stage: at(2, <MiscAgentGraphMovie />),
    takeaway: 'Thresholds can be unreachable; recursion limits are mandatory.',
  },
  {
    title: 'Five frameworks, five axes',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>smolagents</b>Actions are executable code, not JSON; the whole loop is about 1,000 lines; run in a sandbox.</li>
          <li style={def('#2563eb')}><b>Microsoft Agent Framework</b>Successor to AutoGen (now maintenance mode); graph orchestration patterns.</li>
          <li style={def('#ea580c')}><b>Google ADK</b>Code-first workflow primitives: routing, fan-out/fan-in, loops, retry.</li>
          <li style={def('#a855f7')}><b>DSPy</b>No hand-written prompts: typed Signatures compiled by an optimizer against labelled data.</li>
        </ul>
        <p>{`Code-as-action pays off when tools compose: a task needing 5 tool uses costs ${miscRoundTrips(5).json} model calls with JSON tool calls and ${miscRoundTrips(5).code} when one snippet calls them all (assuming the code runs first time).`}</p>
      </>
    ),
    stage: at(3, <MiscTripsMovie />),
    takeaway: 'Pick by axis: code actions, orchestration, workflow, or prompt compilation.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>When is no framework the right answer?</dt><dd>A single agent with a near-linear flow: a direct loop over the LLM API is simpler to debug.</dd></dl>
        <dl className="lsn-qa"><dt>What does LangGraph add over LangChain?</dt><dd>Explicit stateful graphs with cycles, conditional edges and human-in-the-loop checkpoints.</dd></dl>
        <dl className="lsn-qa"><dt>Why must tool arguments be validated?</dt><dd>Model output is untrusted; validate schemas and authorise actions before executing.</dd></dl>
        <dl className="lsn-qa"><dt>What problem does DSPy solve?</dt><dd>Hand-tuned prompt strings; it compiles declared signatures into optimized prompts against a metric.</dd></dl>
        <dl className="lsn-qa"><dt>Code-as-action trade-off?</dt><dd>Fewer round trips and natural composition, but it needs a sandbox for execution.</dd></dl>
      </>
    ),
    stage: at(4, <MiscAgentGraphMovie />),
    takeaway: 'Framework only when needed; graphs, caps, axes.',
  },
];

export default function LcLlmAgentFrameworks({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
