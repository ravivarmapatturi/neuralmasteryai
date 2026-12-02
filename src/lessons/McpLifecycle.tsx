import { useState } from 'react';
import LessonShell, { type LessonStep } from './LessonShell';
import {
  CapabilitiesMovie,
  ClientHelloMovie,
  DiscoveryMovie,
  InitializedDoneMovie,
  OpenConnectionMovie,
  OperationCallMovie,
  ShutdownMovie,
  SyncNotificationsMovie,
} from './three/McpLifecycleScenes';

interface SessionEvent {
  title: string;
  direction: string;
  state: 'UNINITIALIZED' | 'NEGOTIATING' | 'ACTIVE' | 'CLOSED';
  note: string;
  payload: string;
}

const SESSION_LOG: SessionEvent[] = [
  {
    title: '1. Client sends initialize',
    direction: 'Client -> Server (id: 1)',
    state: 'NEGOTIATING',
    note: 'Client proposes protocolVersion "2025-06-18" and declares its client capabilities.',
    payload: `{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {
    "protocolVersion": "2025-06-18",
    "capabilities": { "roots": { "listChanged": true }, "sampling": {} },
    "clientInfo": { "name": "BookBarn", "version": "1.2.0" }
  }
}`,
  },
  {
    title: '2. Server answers InitializeResult',
    direction: 'Server -> Client (id: 1)',
    state: 'NEGOTIATING',
    note: 'Server locks in the matching version and announces tools + listChanged support.',
    payload: `{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "protocolVersion": "2025-06-18",
    "capabilities": { "tools": { "listChanged": true } },
    "serverInfo": { "name": "orders-server", "version": "2.1.0" }
  }
}`,
  },
  {
    title: '3. Client confirms with notifications/initialized',
    direction: 'Client -> Server (no id)',
    state: 'ACTIVE',
    note: 'One-way notification completes the handshake. Normal discovery and tool calls are now open.',
    payload: `{
  "jsonrpc": "2.0",
  "method": "notifications/initialized"
}`,
  },
  {
    title: '4. Client discovers tools/list',
    direction: 'Client -> Server (id: 2)',
    state: 'ACTIVE',
    note: 'Client fetches available tool names, descriptions, and JSON inputSchemas for the model.',
    payload: `{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/list"
}`,
  },
  {
    title: '5. Client invokes tools/call + receives progress',
    direction: 'Client <-> Server (id: 3 + notifications)',
    state: 'ACTIVE',
    note: 'Server streams notifications/progress while generating the PDF, then answers id: 3.',
    payload: `{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "export_invoice",
    "arguments": { "order_id": "4821" },
    "_meta": { "progressToken": "p-9" }
  }
}`,
  },
  {
    title: '6. Transport closes cleanly',
    direction: 'Transport close (no JSON-RPC goodbye)',
    state: 'CLOSED',
    note: 'Client closes stdin (stdio) or closes streams / DELETEs session (HTTP).',
    payload: `// stdio: close stdin -> wait -> SIGTERM if hung
// HTTP:  DELETE /mcp with Mcp-Session-Id header`,
  },
];

const STATE_STYLE: Record<SessionEvent['state'], { bg: string; fg: string }> = {
  UNINITIALIZED: { bg: '#f1f5f9', fg: '#475569' },
  NEGOTIATING: { bg: '#fef3c7', fg: '#92400e' },
  ACTIVE: { bg: '#dcfce7', fg: '#15803d' },
  CLOSED: { bg: '#fee2e2', fg: '#991b1b' },
};

function SessionStepper() {
  const [idx, setIdx] = useState(0);
  const ev = SESSION_LOG[idx];
  const st = STATE_STYLE[ev.state];

  return (
    <div className="lsn-calc">
      <div className="lsn-row" style={{ justifyContent: 'space-between', marginTop: 0 }}>
        <span
          style={{
            padding: '0.2rem 0.65rem',
            borderRadius: 999,
            background: st.bg,
            color: st.fg,
            fontWeight: 700,
            fontSize: '0.9rem',
          }}
        >
          State: {ev.state}
        </span>
        <span className="lsn-stats" style={{ margin: 0 }}>
          {ev.direction}
        </span>
      </div>
      <p style={{ margin: 0, fontWeight: 700, fontSize: '1.08rem' }}>{ev.title}</p>
      <pre
        style={{
          margin: 0,
          padding: '0.75rem 0.9rem',
          borderRadius: 10,
          border: '1.5px solid var(--nm-border)',
          background: 'var(--nm-bg)',
          color: 'var(--nm-text-primary)',
          fontFamily: 'var(--font-mono, monospace)',
          fontSize: '0.86rem',
          lineHeight: 1.42,
          overflowX: 'auto',
        }}
      >
        {ev.payload}
      </pre>
      <p className="lsn-stats" style={{ margin: 0 }}>
        {ev.note}
      </p>
      <div className="lsn-row">
        <button type="button" className="lsn-btn lsn-btn--ghost" disabled={idx === 0} onClick={() => setIdx((k) => Math.max(0, k - 1))}>
          Previous
        </button>
        <button type="button" className="lsn-btn" disabled={idx === SESSION_LOG.length - 1} onClick={() => setIdx((k) => Math.min(SESSION_LOG.length - 1, k + 1))}>
          Send next message
        </button>
        <button type="button" className="lsn-btn lsn-btn--ghost" onClick={() => setIdx(0)}>
          Reset
        </button>
      </div>
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'Opening a connection',
    body: (
      <p>
        BookBarn Desk opens a channel to its Orders Server by launching a local process or reaching an HTTP endpoint.
        Even though bytes can now cross the wire, normal requests like <code>tools/call</code> are not allowed yet.
        Classic MCP sessions begin in an uninitialized state until both sides complete a quick handshake.
      </p>
    ),
    stage: <OpenConnectionMovie />,
    takeaway: 'An open transport is not a ready session; the handshake must finish first.',
  },
  {
    title: 'The client says hello: initialize',
    body: (
      <p>
        The Client kicks off the handshake with an <code>initialize</code> request carrying <code>id: 1</code>. Inside{' '}
        <code>params</code>, it sends three essentials: the latest <code>protocolVersion</code> it speaks, its own
        client <code>capabilities</code> such as <code>roots</code> or <code>sampling</code>, and its app name and
        version in <code>clientInfo</code>.
      </p>
    ),
    stage: <ClientHelloMovie />,
    takeaway: 'The initialize request tells the server what version and client features this app speaks.',
  },
  {
    title: 'The server answers with its capabilities',
    body: (
      <p>
        The Orders Server replies to <code>id: 1</code> with the protocol version it supports and a{' '}
        <code>capabilities</code> object listing its active features. Only features agreed in that handshake—like{' '}
        <code>tools</code> or <code>resources</code>—can be used later. If no version matches, the Client closes the
        connection cleanly. Toggle capabilities and version match below.
      </p>
    ),
    stage: <CapabilitiesMovie />,
    takeaway: 'Capability negotiation establishes a shared feature contract for the session.',
  },
  {
    title: 'Handshake done: notifications/initialized',
    body: (
      <p>
        Once both sides accept the contract, the Client sends one short message: <code>notifications/initialized</code>.
        Because it is a JSON-RPC notification, it has no <code>id</code> and the Server sends no reply back. Think of it
        as flipping the session latch to green so real work can begin.
      </p>
    ),
    stage: <InitializedDoneMovie />,
    takeaway: 'notifications/initialized has no id and moves the session into active operation.',
  },
  {
    title: 'Discovery: what can this server do?',
    body: (
      <p>
        With the session active, BookBarn Client discovers concrete offerings by calling <code>tools/list</code> (and{' '}
        <code>resources/list</code> or <code>prompts/list</code> when negotiated). The Server returns each tool's name,
        description, and JSON input schema, paginating large lists with <code>nextCursor</code>. The Host loads those
        cards into the model's context.
      </p>
    ),
    stage: <DiscoveryMovie />,
    takeaway: 'Discovery turns negotiated capabilities into exact tool names and JSON schemas.',
  },
  {
    title: 'Operation: calling a tool',
    body: (
      <p>
        The Client calls <code>tools/call</code> with a <code>progressToken</code> so the Server can stream{' '}
        <code>notifications/progress</code> ticks before returning the matching <code>id</code> response. Switch
        outcomes below or step through the full log in the second tab.
      </p>
    ),
    stage: <OperationCallMovie />,
    extra: { label: 'Walk the session', node: <SessionStepper /> },
    takeaway: 'Progress notifications keep long calls responsive; tool errors return isError so the model can recover.',
  },
  {
    title: 'Staying in sync: notifications',
    body: (
      <p>
        Suppose BookBarn deploys a new <code>refund_order</code> tool mid-session. If the Server negotiated{' '}
        <code>listChanged</code>, it pushes a one-way <code>notifications/tools/list_changed</code> alert to the
        Client. That lightweight notification contains no full list—it simply prompts the Client to re-fetch{' '}
        <code>tools/list</code> and stay up to date without polling.
      </p>
    ),
    stage: <SyncNotificationsMovie />,
    takeaway: 'List-changed notifications tell the Client when to re-fetch instead of polling blindly.',
  },
  {
    title: 'Shutdown',
    body: (
      <p>
        MCP has no special JSON-RPC goodbye request; closing the transport closes the session. Over stdio, the Client
        closes standard input so the child server can exit cleanly, escalating to <code>SIGTERM</code> only if stuck.
        Over Streamable HTTP, the Client closes open streams and may send HTTP <code>DELETE</code> to end the session.
      </p>
    ),
    stage: <ShutdownMovie />,
    takeaway: 'Sessions end at the transport layer: close stdin on stdio, or close streams and session handles on HTTP.',
  },
];

export default function McpLifecycle({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
