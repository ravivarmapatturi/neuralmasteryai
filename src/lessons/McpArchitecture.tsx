import { useState } from 'react';
import LessonShell, { type LessonStep } from './LessonShell';
import {
  ControlBoundaryMovie,
  JsonRpcMovie,
  MxNMovie,
  OneClientPerServerMovie,
  OnePlugMovie,
  ThreeRolesMovie,
  TraceEndToEndMovie,
  TransportsMovie,
} from './three/McpArchitectureScenes';

type RpcKind = 'request' | 'result' | 'error' | 'notification';

const RPC_SAMPLES: Record<RpcKind, { label: string; note: string; json: string }> = {
  request: {
    label: 'Request',
    note: 'Has an id ("4") and a method. The sender waits for a Response with id: 4.',
    json: `{
  "jsonrpc": "2.0",
  "id": 4,
  "method": "tools/call",
  "params": {
    "name": "track_shipment",
    "arguments": { "order_id": "4821" }
  }
}`,
  },
  result: {
    label: 'Response (result)',
    note: 'Echoes the exact id (4) and replaces method with result.',
    json: `{
  "jsonrpc": "2.0",
  "id": 4,
  "result": {
    "content": [
      { "type": "text", "text": "In transit · arrives Thu" }
    ]
  }
}`,
  },
  error: {
    label: 'Response (error)',
    note: 'Still carries id: 4 so the caller knows which request failed at the protocol layer.',
    json: `{
  "jsonrpc": "2.0",
  "id": 4,
  "error": {
    "code": -32602,
    "message": "Unknown tool: track_shipmnt"
  }
}`,
  },
  notification: {
    label: 'Notification',
    note: 'No id field at all. One-way signal; the receiver must never send a reply.',
    json: `{
  "jsonrpc": "2.0",
  "method": "notifications/progress",
  "params": {
    "progressToken": "req-4",
    "progress": 50,
    "total": 100
  }
}`,
  },
};

function JsonRpcInspector() {
  const [kind, setKind] = useState<RpcKind>('request');
  const sample = RPC_SAMPLES[kind];

  return (
    <div className="lsn-calc">
      <div className="lsn-pills" role="group" aria-label="JSON-RPC message type">
        {(Object.keys(RPC_SAMPLES) as RpcKind[]).map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
            {RPC_SAMPLES[k].label}
          </button>
        ))}
      </div>
      <pre
        style={{
          margin: 0,
          padding: '0.85rem 1rem',
          borderRadius: 10,
          border: '1.5px solid var(--nm-border)',
          background: 'var(--nm-bg)',
          color: 'var(--nm-text-primary)',
          fontFamily: 'var(--font-mono, monospace)',
          fontSize: '0.9rem',
          lineHeight: 1.45,
          overflowX: 'auto',
        }}
      >
        {sample.json}
      </pre>
      <p className="lsn-stats" style={{ margin: 0 }}>
        {sample.note}
      </p>
      <p className="lsn-note">
        Notice that both local stdio and remote Streamable HTTP carry this exact same JSON-RPC 2.0 object.
      </p>
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'Every app wires every tool by hand',
    body: (
      <p>
        Imagine HelpDesk AI, a Code Editor, and a Chat App all need data from Orders, Shipping, Billing, and Help Docs.
        Without a shared protocol, engineers write a separate adapter for each pair. With 3 apps and 4 tools, that makes
        12 fragile integrations, and changing one tool API breaks three places at once.
      </p>
    ),
    stage: <MxNMovie />,
    takeaway: 'Custom glue code turns M apps and N tools into M x N separate adapters to maintain.',
  },
  {
    title: 'MCP: one plug shape for everything',
    body: (
      <p>
        Think of USB-C for AI software: one agreed plug shape lets any charger fit any laptop. MCP puts that same
        shared contract between AI apps and external tools. Each app implements MCP once, and each tool wraps itself in
        one MCP server. Change the sliders below to watch M x N collapse into M + N.
      </p>
    ),
    stage: <OnePlugMovie />,
    takeaway: 'One shared protocol reduces M x N custom adapters down to M + N reusable parts.',
  },
  {
    title: 'Three roles: host, client, server',
    body: (
      <p>
        MCP separates an integration into three clear roles. The <b>Host</b> is the AI application the user works in,
        such as HelpDesk AI; it runs the model and manages user consent. Inside the Host lives an <b>MCP Client</b>,
        which translates calls onto the wire, while an external <b>MCP Server</b> wraps one system like Shipping.
      </p>
    ),
    stage: <ThreeRolesMovie />,
    takeaway: 'The Host runs the app and model, the Client handles the wire, and the Server wraps the tool.',
  },
  {
    title: 'One client per server connection',
    body: (
      <p>
        When HelpDesk AI connects to Orders, Shipping, and Docs at the same time, it does not share one client across
        all three. The Host spawns one dedicated MCP Client per Server so every link stays 1-to-1. That isolation keeps
        servers blind to each other while letting the Host coordinate everything safely.
      </p>
    ),
    stage: <OneClientPerServerMovie />,
    takeaway: 'One Host opens one dedicated Client per Server, keeping each connection isolated.',
  },
  {
    title: 'Two transports: stdio and Streamable HTTP',
    body: (
      <p>
        Messages stay identical across transports. Locally, <b>stdio</b> runs the server as a child process: one JSON
        line per message on stdin/stdout, logs on stderr. Remotely, <b>Streamable HTTP</b> POSTs to a single{' '}
        <code>/mcp</code> URL and returns JSON or Server-Sent Events.
      </p>
    ),
    stage: <TransportsMovie />,
    takeaway: 'Use stdio for local child processes and Streamable HTTP for remote networked servers.',
  },
  {
    title: 'Every message is JSON-RPC 2.0',
    body: (
      <p>
        Every packet crossing the wire is a JSON-RPC 2.0 object in one of three shapes. A <b>request</b> includes a
        unique <code>id</code> so replies match up even when calls overlap. A <b>response</b> returns that same{' '}
        <code>id</code> with a result or error, while a one-way <b>notification</b> omits <code>id</code> and gets no
        reply. Open the inspector tab to read real payloads.
      </p>
    ),
    stage: <JsonRpcMovie />,
    extra: { label: 'Inspect messages', node: <JsonRpcInspector /> },
    takeaway: 'Requests and responses pair up by id; notifications omit id and never get a reply.',
  },
  {
    title: 'One question, traced end to end',
    body: (
      <p>
        Follow a real ticket: a customer asks, "Where is order #4821?" HelpDesk Host sends the question and available
        tool descriptions to the LLM, which outputs a request to call <code>track_shipment</code>. Note that the model
        never speaks MCP itself; the Host translates that call via the MCP Client to the Shipping Server and hands the
        live status back to the model.
      </p>
    ),
    stage: <TraceEndToEndMovie />,
    takeaway: 'The model selects a tool in its own syntax; the Host and Client run it over MCP.',
  },
  {
    title: 'Who controls what',
    body: (
      <p>
        Clear boundaries keep tool-using apps safe and predictable. The LLM only proposes which action to try next and
        holds no direct database keys. The Host controls which servers connect, what enters the prompt, and pauses at
        the user approval gate before risky operations reach the Server.
      </p>
    ),
    stage: <ControlBoundaryMovie />,
    takeaway: 'The model proposes, the Host routes and gates, the User approves, and the Server executes.',
  },
];

export default function McpArchitecture({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
