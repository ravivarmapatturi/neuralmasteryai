import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { CanvasMovie, DROPPED, OutcomeMovie, OUTCOMES } from '../three/learn/NoCodeScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const orig = OUTCOMES.original;

const FLOW = ['Graph as data', 'Agent node', 'Silent drops', 'Trade-offs', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="no code automation flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'A visual workflow is a graph stored as data',
    body: (
      <>
        <p className="lsn-definition"><b>No-code and low-code agent builders</b> are platforms that let people assemble LLM workflows and agents visually, by connecting triggers, model steps, tools and integrations, instead of writing the orchestration code themselves.</p>
        <p><b>In plain words:</b> you build an automation by dragging boxes and arrows instead of writing code.</p>
        <p>n8n, Zapier, Make, Copilot Studio and AgentKit all store the same thing under the canvas: a <b>directed graph</b>. Each box is a node with a type (trigger, HTTP request, model call, branch) and settings; each arrow says where the output goes next.</p>
        <p>So a workflow is <i>data</i>, not code, and the engine is an interpreter for that data. The stage runs the page's support-email workflow through the page's twenty-line interpreter.</p>
        <p>The platform provides the rest: hundreds of integrations with managed credentials, triggers, retries, scheduling, run logs and hosting.</p>
      </>
    ),
    stage: at(0, <CanvasMovie />),
    takeaway: 'Workflow = nodes + connections as data; the engine walks it.',
  },
  {
    title: 'The agent node',
    body: (
      <>
        <p>Early builders ran fixed workflows with maybe one model call to classify. Now an <b>AI Agent</b> node runs the full tool-calling loop. In n8n it is a cluster node with sub-nodes:</p>
        <ul className="lsn-defs">
          <li style={def('#7c3aed')}><b>Chat model</b>Provider and model.</li>
          <li style={def('#2563eb')}><b>Tools</b>Other integration nodes, or tools from an MCP server, exposed as functions.</li>
          <li style={def('#16a34a')}><b>Memory</b>A buffer for tests, Postgres or Redis for anything persistent.</li>
          <li style={def('#f59e0b')}><b>Settings</b>System prompt, maximum iterations, return intermediate steps.</li>
        </ul>
        <p>Since n8n 1.82.0 every agent node is a single Tools Agent. The limitation: the node hides the loop, so custom checks between steps or automated tests are hard.</p>
      </>
    ),
    stage: at(1, <CanvasMovie />),
    takeaway: 'The agent node is a tool-calling loop you configure but cannot step through.',
  },
  {
    title: 'A workflow, interpreted: silent drops',
    body: (
      <>
        <p>{`The interpreter routes "${orig[0].email}" to ${orig[0].end} and "${orig[1].email}" to ${orig[1].end}. "${orig[2].email}" is labelled "${orig[2].label}", the switch has no branch for it, and the run simply ends: no error, nobody told.`}</p>
        <p>{`Now someone adds "refund" to the classifier prompt. The JSON diff is one clean line, but the switch has no refund branch either, so refund emails vanish too: ${DROPPED['refund label added']} of 4 test emails dropped. Adding a default branch to a human inbox brings it to ${DROPPED['with fallback branch']}.`}</p>
      </>
    ),
    stage: at(2, <OutcomeMovie />),
    takeaway: 'Every switch needs a default branch; diffs show text, not behaviour.',
  },
  {
    title: 'What it buys, what it costs',
    body: (
      <>
        <p><b>Buys</b>: integrations already built, the whole process as one readable picture, the platform runs it, iteration in seconds. Best when logic is simple and the value is connecting systems.</p>
        <p><b>Costs</b>: harder debugging of reasoning, second-class version control and review, mostly manual testing, awkward complex control flow (bounded loops, varied retries), vendor lock-in and per-run pricing, and credentials concentrated in one high-value target.</p>
        <p>Middle paths: code nodes for the one odd step; a visual canvas calling a coded, tested agent over HTTP or MCP; code-first graphs with visual inspection (LangGraph Studio); prototype visually, then graduate to code.</p>
      </>
    ),
    stage: at(3, <CanvasMovie />),
    takeaway: 'Visual for plumbing, code for reasoning that needs tests and review.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is a visual workflow under the hood?</dt><dd>A directed graph stored as data (n8n exports JSON), walked by an interpreter.</dd></dl>
        <dl className="lsn-qa"><dt>A new label is added to the prompt but not the switch. What happens?</dt><dd>Those items take the default branch if one exists; otherwise the run ends silently with nothing done.</dd></dl>
        <dl className="lsn-qa"><dt>Biggest limitation of an agent node?</dt><dd>It hides the loop: hard to add per-step checks or run automated tests.</dd></dl>
        <dl className="lsn-qa"><dt>When does a visual builder win?</dt><dd>Simple logic whose value is in connecting many systems, owned by people who know the process.</dd></dl>
        <dl className="lsn-qa"><dt>A hybrid you would recommend?</dt><dd>Keep triggers and integrations visual; call a coded, tested agent through an HTTP or MCP node.</dd></dl>
      </>
    ),
    stage: at(4, <OutcomeMovie />),
    takeaway: 'Graph as data; default branches; hybrid for anything needing tests.',
  },
];

export default function NoCodeAutomation({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
