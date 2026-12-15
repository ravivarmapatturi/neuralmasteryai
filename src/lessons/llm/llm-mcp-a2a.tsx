import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Mcp3D from '../three/llm/Mcp3D';
import {
  A2aMovie, AgentAsToolMovie, ApiMovie, CallMovie, CompareMovie, DiscoveryMovie, GLUE, HANDSHAKE, HandshakeMovie, HOPS, HOTEL_JOB_S,
  IntegrationMovie, integrations, PrimMovie, RolesMovie, TOKENS_PER_TOOL, TOOL_TIMEOUT_S,
} from '../three/llm/McpA2aScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;

const FLOW = ['Every × every', 'Plain API', 'N + M', 'Roles', 'Handshake', 'Discovery', 'One call', 'Primitives', 'Agent as tool', 'A2A', 'Which one', 'Check', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="mcp a2a flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The problem: every app × every tool',
    body: (
      <>
        <p className="lsn-definition">The <b>Model Context Protocol (MCP)</b> is an open standard for connecting AI applications to tools and data: a server exposes tools, resources and prompts in one format any MCP client can use. <b>Agent-to-Agent (A2A)</b> is a protocol for agents to discover each other and delegate tasks between them.</p>
        <p><b>In plain words:</b> MCP is one shared plug so any AI app can use any tool, and A2A is a shared way for whole agents to hand work to each other.</p>
        <p>An AI app is only useful if it can reach the outside world: the weather, your calendar, flights, email. Each of those is a separate service with its own way of being called.</p>
        <p>If every AI app writes its own connection to every service, the work multiplies. With 3 apps and 4 tools that is {integrations(3, 4, 'custom')} separate pieces of glue code, each one written, tested and kept up to date when the service changes.</p>
        <p>Move the sliders and watch the lines. Five apps and six tools already means {integrations(5, 6, 'custom')} integrations. This is called the <b>N × M problem</b>, and it is the reason MCP exists.</p>
      </>
    ),
    stage: at(0, <Mcp3D />),
    extra: { label: 'Integrations', node: <IntegrationMovie start="custom" /> },
    takeaway: 'Custom integrations grow as N × M: every new app or tool multiplies the work.',
  },
  {
    title: 'What a plain API is',
    body: (
      <>
        <p>Most services already have an <b>API</b> (application programming interface): a documented door your program can knock on. A web API usually means: send an HTTP request to a URL in an exact format, get back data, usually JSON.</p>
        <ul className="lsn-defs">
          <li style={def('#f59e0b')}><b>Request</b>A method and URL, like <code>GET /v1/forecast?city=Paris</code>, plus headers such as your API key.</li>
          <li style={def('#0f766e')}><b>Response</b>A status code (200 means OK) and a body in the API's own shape, like <code>{'{"temp_c": 14, "rain": 0.2}'}</code>.</li>
        </ul>
        <p>An API was built for programmers, not models. It does not describe itself to an AI, and every API has a different URL scheme, auth method and JSON shape. To let a model use it, you hand-write {GLUE.length} kinds of glue, shown on the right, for each API.</p>
      </>
    ),
    stage: at(1, <ApiMovie />),
    takeaway: 'An API is a fixed door for programs. Using it from an LLM needs custom glue, once per API.',
  },
  {
    title: 'MCP turns N × M into N + M',
    body: (
      <>
        <p>The <b>Model Context Protocol</b> (MCP), released by Anthropic in late 2024 and now widely adopted, is one shared language between AI apps and tools. A tool is wrapped <i>once</i> as an MCP server. An app learns MCP <i>once</i>. After that, any app can use any server.</p>
        <p>Switch between <b>Custom APIs</b> and <b>MCP</b>. With 3 apps and 4 tools the work drops from {integrations(3, 4, 'custom')} to {integrations(3, 4, 'mcp')}; with 5 and 6 it drops from {integrations(5, 6, 'custom')} to {integrations(5, 6, 'mcp')}.</p>
        <p>The same idea made USB useful: one plug shape, so a new device works with every computer. MCP does not replace APIs. An MCP server usually calls a plain API inside; MCP standardises the side that faces the model.</p>
      </>
    ),
    stage: at(2, <IntegrationMovie start="mcp" allowToggle />),
    takeaway: 'MCP standardises the model-facing side, so integrations add up (N + M) instead of multiplying.',
  },
  {
    title: 'The three roles: host, client, server',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#6366f1')}><b>Host</b>The AI app the user talks to (a chat app, an IDE, our trip planner). It owns the LLM and decides what reaches it.</li>
          <li style={def('#8b5cf6')}><b>Client</b>A connector inside the host. The host creates <i>one client per server</i>, and each keeps its own connection.</li>
          <li style={def('#0ea5e9')}><b>Server</b>A small program that wraps a tool or data source (weather, calendar) and speaks MCP.</li>
        </ul>
        <p>Every message is <b>JSON-RPC 2.0</b>: a small JSON object with a method name, parameters and an id that pairs each reply with its request.</p>
        <p>Switch the transport. A <b>local</b> server runs as a child process and talks over stdin/stdout (stdio). A <b>remote</b> server lives at a URL and talks over <b>Streamable HTTP</b>: HTTPS POST requests, with an optional server-sent-events stream for messages the server pushes back.</p>
      </>
    ),
    stage: at(3, <RolesMovie />),
    takeaway: 'Host owns the model; one client per server; servers wrap tools. Messages are JSON-RPC over stdio or HTTP.',
  },
  {
    title: 'The handshake',
    body: (
      <>
        <p>Before any tool runs, the client and server agree on how they will talk. Watch the {HANDSHAKE.length} messages:</p>
        <ol className="lsn-steps">
          <li><b>initialize</b>: the client sends the protocol version it speaks and its capabilities.</li>
          <li>The server replies with the version it agrees to and what it offers: tools, resources, prompts.</li>
          <li><b>notifications/initialized</b>: the client says it is ready. A notification has no id, so nothing replies.</li>
          <li><b>tools/list</b>: the client asks which tools exist.</li>
          <li>The server returns each tool's <b>name</b>, <b>description</b> and <b>inputSchema</b> (a JSON Schema for its arguments).</li>
        </ol>
        <p>This is the big difference from a plain API: the tool <b>describes itself at runtime</b>. Nobody has to read docs and write a prompt by hand.</p>
      </>
    ),
    stage: at(4, <HandshakeMovie />),
    takeaway: 'initialize → result → initialized, then tools/list: the server tells the client what it can do.',
  },
  {
    title: 'Discovery has a cost: tokens',
    body: (
      <>
        <p>Those tool descriptions do not sit quietly in the client. To let the model choose a tool, the host puts every connected tool's name, description and schema into the prompt, on <i>every</i> request.</p>
        <p>Our <code>get_forecast</code> schema is about {TOKENS_PER_TOOL} tokens (counted at about 4 characters per token). Drag the slider: 60 tools cost {(60 * TOKENS_PER_TOOL).toLocaleString()} tokens before the user types anything. With a small window that is a big share, and with many similar tools the model also picks the wrong one more often.</p>
        <p>That is why real systems connect only the servers a task needs, keep descriptions short, and sometimes search for tools first and load only the matches.</p>
      </>
    ),
    stage: at(5, <DiscoveryMovie />),
    takeaway: 'Every connected tool costs prompt tokens on every turn. Connect less, describe tightly.',
  },
  {
    title: 'One tool call, hop by hop',
    body: (
      <>
        <p>Follow one question through all {HOPS.length} hops. The key fact: <b>the LLM never touches the network</b>. It only writes text that says which tool to call with which arguments.</p>
        <ol className="lsn-steps">
          <li>The model reads the tool list and emits a structured call: <code>get_forecast {'{city: "Paris", days: 1}'}</code>.</li>
          <li>The host passes it to the right client, which sends a JSON-RPC <code>tools/call</code> with an id.</li>
          <li>The server checks the arguments against the schema and calls the real weather API.</li>
          <li>The answer returns with the same id, is added to the conversation as a tool result, and the model writes its reply.</li>
        </ol>
        <p>Because the host sits in the middle, it can ask the user to approve a call, log it, or block it. That is where safety rules live.</p>
      </>
    ),
    stage: at(6, <CallMovie />),
    takeaway: 'Model writes the call → client → server → real API → result back into the context.',
  },
  {
    title: 'Tools, resources and prompts',
    body: (
      <>
        <p>An MCP server can offer three kinds of thing. The difference is <b>who decides</b> when each is used. Click each one.</p>
        <ul className="lsn-defs">
          <li style={def('#0ea5e9')}><b>Tools</b>Actions with side effects or fresh data. The <i>model</i> chooses to call them. Example: <code>get_forecast</code>.</li>
          <li style={def('#10b981')}><b>Resources</b>Read-only data identified by a URI, like a file or a database row. The <i>app</i> decides what to attach to the context.</li>
          <li style={def('#f59e0b')}><b>Prompts</b>Reusable templates the <i>user</i> picks, often shown as slash commands.</li>
        </ul>
        <p>Clients can offer features back to servers too, for example <b>sampling</b> (the server asks the host's model to write something) and <b>elicitation</b> (the server asks the user a question through the host).</p>
      </>
    ),
    stage: at(7, <PrimMovie />),
    takeaway: 'Tools = model-controlled, resources = app-controlled, prompts = user-controlled.',
  },
  {
    title: 'Where MCP stops: the other side is an agent',
    body: (
      <>
        <p>Now the trip planner needs a hotel booked by a partner company's <b>agent</b>. That agent searches, compares and holds a room: about {HOTEL_JOB_S} seconds of work, and it may need to ask a question in the middle.</p>
        <p>If we squeeze it into an MCP tool call, four things break (watch them turn red):</p>
        <ol className="lsn-steps">
          <li>A tool call is one request and one answer. The hotel agent cannot ask "max price?" back.</li>
          <li>There is no standard way to report "still searching, 3 options found".</li>
          <li>The call waits past a typical {TOOL_TIMEOUT_S}-second timeout and the work is lost.</li>
          <li>The partner must flatten its agent into rigid functions and expose its internals.</li>
        </ol>
        <p>Tools are functions. Agents are <b>peers</b>: they reason, take time and talk back. That needs a different protocol.</p>
      </>
    ),
    stage: at(8, <AgentAsToolMovie />),
    takeaway: 'MCP connects a model to tools. Agent-to-agent work needs long tasks, questions back and progress.',
  },
  {
    title: 'A2A: agents talking to agents',
    body: (
      <>
        <p><b>Agent2Agent</b> (A2A), launched by Google in 2025 and now run under the Linux Foundation, is an open protocol for one agent to hand work to another, even across companies. It also uses JSON-RPC over HTTPS.</p>
        <ul className="lsn-defs">
          <li style={def('#10b981')}><b>Agent card</b>A public JSON file at <code>/.well-known/agent-card.json</code>: the agent's name, its skills, its URL and how to authenticate. This is discovery.</li>
          <li style={def('#6366f1')}><b>Task</b>A unit of work with an id and a <b>state</b>: submitted, working, input-required, completed (or failed / canceled).</li>
          <li style={def('#f59e0b')}><b>Messages and artifacts</b>The agents exchange messages while the task runs; the final output is an artifact, here the booking.</li>
        </ul>
        <p>Watch the task pause in <b>input-required</b> to ask for a price limit, then continue. Updates can stream back, and the remote agent never has to reveal how it works inside: it stays <b>opaque</b>.</p>
      </>
    ),
    stage: at(9, <A2aMovie />),
    takeaway: 'A2A = agent card for discovery + tasks with states, messages and artifacts for long, two-way work.',
  },
  {
    title: 'API, MCP or A2A?',
    body: (
      <>
        <p>They are not rivals. They answer different questions, and real systems stack them. Pick a situation on the right.</p>
        <ul className="lsn-defs">
          <li style={def('#f59e0b')}><b>Plain API</b>Your own code makes a known, fixed call. Fastest and simplest; no model involved in choosing it.</li>
          <li style={def('#8b5cf6')}><b>MCP</b>You want any AI app to discover and use a tool or data source. Wrap it once as a server.</li>
          <li style={def('#10b981')}><b>A2A</b>The other side is an independent agent with its own reasoning, long-running tasks and questions.</li>
        </ul>
        <p>One trip can use all three: the planner talks A2A to the hotel agent, uses MCP servers for weather and calendar, and each MCP server calls a plain HTTP API inside.</p>
      </>
    ),
    stage: at(10, <CompareMovie />),
    takeaway: 'API = call an endpoint. MCP = model ↔ tools. A2A = agent ↔ agent. They stack.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>Why use MCP instead of calling APIs directly?</dt>
        <dd>It turns N × M custom integrations into N + M: a tool is wrapped once and any MCP host can discover it at runtime through tools/list, with a schema the model can read. You still call APIs; MCP standardises the model-facing side.</dd>
        <dt>Name the MCP roles and transports.</dt>
        <dd>Host (the AI app, owns the model), client (one per server, inside the host), server (wraps a tool or data). Messages are JSON-RPC 2.0 over stdio for local servers or Streamable HTTP for remote ones.</dd>
        <dt>Tools vs resources vs prompts?</dt>
        <dd>Tools are model-controlled actions, resources are app-controlled read-only data addressed by URI, prompts are user-chosen templates.</dd>
        <dt>What are the costs and risks of connecting many MCP servers?</dt>
        <dd>Every tool schema is sent in the prompt each turn (about {TOKENS_PER_TOOL} tokens for a small one), so context fills up and tool selection gets worse. Each server is also code you are trusting: tool descriptions can carry prompt injection, so hosts ask for approval, scope permissions and log calls.</dd>
        <dt>When would you use A2A rather than MCP?</dt>
        <dd>When the other side is an autonomous agent: work takes minutes, it needs to ask questions back (input-required), report progress and return artifacts, and it should stay opaque. Discovery is through its agent card.</dd>
      </dl>
    ),
    stage: at(11, <CompareMovie withCases={false} />),
    takeaway: 'If you can explain N × M vs N + M, the MCP roles, and when an agent is not a tool, you are ready.',
  },
  {
    title: 'Recap',
    body: (
      <ol className="lsn-steps">
        <li>Custom glue between every app and every tool multiplies: N × M.</li>
        <li>An API is a fixed door for programs; models need glue to use it.</li>
        <li>MCP: one protocol, N + M. Host, one client per server, servers wrap tools.</li>
        <li>Handshake, then tools/list: tools describe themselves, at a token cost.</li>
        <li>A call goes model → client → server → API → back into the context.</li>
        <li>Agents are not tools: A2A adds agent cards, long tasks with states, questions back and artifacts.</li>
      </ol>
    ),
    stage: at(12, <IntegrationMovie start="mcp" allowToggle />),
    takeaway: 'APIs do the work, MCP plugs tools into models, A2A lets agents work together.',
  },
];

export default function McpA2a({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
