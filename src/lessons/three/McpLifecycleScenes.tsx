import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from './Movie3D';
import { Card, CheckMark3D, CrossMark3D, INK, Label, Lock3D, NodeBox, TravelPacket } from './partsMcp';

/* ---------- 1. Opening a connection ---------- */
function OpenConnectionScene() {
  const t = useSceneTime();
  const pipe = ease(seg(t, 0.4, 2.0));
  const wake = ease(seg(t, 1.4, 2.4));
  const eager = seg(t, 2.6, 5.2);
  const bounceX = eager < 0.48 ? lerp(-2.0, -0.45, ease(eager / 0.48)) : lerp(-0.45, -1.95, ease((eager - 0.48) / 0.52));
  const hint = ease(seg(t, 5.4, 6.8));

  return (
    <group>
      <NodeBox position={[-3.15, 0.1, 0]} w={1.85} h={1.65} color="#eff6ff" accent="#3b82f6" title="BookBarn" sub="MCP Client" textColor="#1e3a8a" ledColor="#22c55e" />
      <NodeBox
        position={[3.15, 0.1, 0]}
        w={1.85}
        h={1.65}
        color={wake > 0.5 ? '#ecfdf5' : '#f1f5f9'}
        accent={wake > 0.5 ? '#10b981' : '#94a3b8'}
        title="orders-server"
        sub={wake > 0.5 ? 'connected' : 'starting...'}
        textColor={wake > 0.5 ? '#065f46' : '#475569'}
        ledColor={wake > 0.5 ? '#f59e0b' : '#94a3b8'}
      />

      <Line points={[[-2.18, 0.1, 0], [lerp(-2.18, 2.18, pipe), 0.1, 0]]} color="#94a3b8" lineWidth={3.5} />

      {/* Uninitialized barrier gate */}
      {pipe > 0.7 && (
        <group position={[0, 0.1, 0.12]}>
          <RoundedBox args={[0.24, 2.15, 0.24]} radius={0.05}>
            <meshStandardMaterial color="#f59e0b" transparent opacity={0.85} />
          </RoundedBox>
          <Lock3D position={[0, 1.3, 0.12]} open={false} scale={0.78} color="#f59e0b" />
          <Label position={[0, -1.25, 0.1]} size={0.19} color="#b45309">
            not initialized yet
          </Label>
        </group>
      )}

      {/* Premature tools/call gets rejected */}
      {eager > 0.02 && eager < 0.98 && (
        <Card position={[bounceX, 0.22, 0.3]} w={1.65} h={0.56} color="#fee2e2" border="#ef4444" title="tools/call?" textColor="#991b1b" titleSize={0.2} />
      )}
      {eager > 0.45 && eager < 0.95 && <CrossMark3D position={[-0.3, 0.72, 0.45]} scale={0.7} />}

      {hint > 0.05 && (
        <Card
          position={[-1.4, -1.05, 0.2]}
          w={2.25}
          h={0.58}
          color="#dbeafe"
          border="#2563eb"
          title="1. send initialize first"
          textColor="#1e3a8a"
          titleSize={0.19}
          scale={hint}
        />
      )}

      <Label position={[0, -1.94, 0]} size={0.21} color="#334155">
        An open wire is not ready yet — handshake must finish before normal calls
      </Label>
    </group>
  );
}

/* ---------- 2. The client says hello: initialize ---------- */
const INIT_FIELDS = [
  { text: 'protocolVersion: 2025-06-18', color: '#dbeafe', border: '#3b82f6', ink: '#1e3a8a', y: 0.72 },
  { text: 'capabilities: roots, sampling', color: '#dcfce7', border: '#16a34a', ink: '#14532d', y: 0.1 },
  { text: 'clientInfo: BookBarn v1.2', color: '#fef3c7', border: '#f59e0b', ink: '#78350f', y: -0.52 },
];

function ClientHelloScene() {
  const t = useSceneTime();
  const build = ease(seg(t, 0.3, 2.2));
  const pack = ease(seg(t, 2.3, 3.2));
  const fly = ease(seg(t, 3.2, 5.2));
  const unpack = ease(seg(t, 5.2, 6.8));

  const xPos = lerp(-1.15, 1.15, fly);
  const spread = 1 - pack * (1 - unpack);

  return (
    <group>
      <NodeBox position={[-3.3, 0.1, 0]} w={1.65} h={2.2} color="#eff6ff" accent="#3b82f6" title="BookBarn" sub="Client" textColor="#1e3a8a" ledColor="#22c55e" />
      <NodeBox
        position={[3.3, 0.1, 0]}
        w={1.65}
        h={2.2}
        color="#ecfdf5"
        accent="#10b981"
        title="orders"
        sub="Server"
        textColor="#065f46"
        glow={unpack * 0.4}
        ledColor={unpack > 0.5 ? '#22c55e' : '#f59e0b'}
      />

      <Line points={[[-2.45, 0.1, -0.15], [2.45, 0.1, -0.15]]} color="#cbd5e1" lineWidth={3} />

      {/* Envelope header when packed/flying */}
      {pack > 0.25 && (
        <Card
          position={[xPos, lerp(0.1, 1.32, spread), 0.1]}
          w={2.75}
          h={0.56}
          color="#3b82f6"
          title='initialize · id: 1'
          textColor="#ffffff"
          titleSize={0.21}
          opacity={pack}
        />
      )}

      {/* Three fields inside initialize */}
      {INIT_FIELDS.map((f, idx) => {
        const show = ease(seg(build, idx * 0.22, idx * 0.22 + 0.55));
        const y = lerp(0.1, f.y, spread);
        return (
          <Card
            key={f.text}
            position={[xPos, y, 0.18 + idx * 0.02]}
            w={2.75}
            h={0.5}
            color={f.color}
            border={f.border}
            title={f.text}
            textColor={f.ink}
            titleSize={0.18}
            opacity={Math.min(show, Math.max(0, (spread - 0.25) / 0.75))}
            scale={show}
          />
        );
      })}

      <Label position={[0, -1.94, 0]} size={0.21} color="#334155">
        {unpack > 0.6
          ? 'orders-server reads the Client version, capabilities, and name'
          : 'Client sends method: "initialize" with its version and supported features'}
      </Label>
    </group>
  );
}

/* ---------- 3. The server answers with its capabilities (INTERACTIVE) ---------- */
function CapabilitiesScene({
  hasTools,
  hasResources,
  hasPrompts,
  versionMatch,
}: {
  hasTools: boolean;
  hasResources: boolean;
  hasPrompts: boolean;
  versionMatch: boolean;
}) {
  const t = useSceneTime();
  const build = ease(seg(t, 0.4, 2.0));
  const fly = ease(seg(t, 2.1, 4.8));
  const settle = ease(seg(t, 4.8, 6.5));

  const caps = [
    { name: 'tools', on: hasTools, y: 0.72 },
    { name: 'resources', on: hasResources, y: 0.08 },
    { name: 'prompts', on: hasPrompts, y: -0.56 },
  ];

  const msgX = versionMatch ? lerp(1.55, -1.55, fly) : fly < 0.55 ? lerp(1.55, 0, ease(fly / 0.55)) : lerp(0, 1.55, ease((fly - 0.55) / 0.45));

  return (
    <group>
      <NodeBox
        position={[-3.2, 0.1, 0]}
        w={1.75}
        h={2.4}
        color={versionMatch ? '#eff6ff' : '#fef2f2'}
        accent={versionMatch ? '#3b82f6' : '#ef4444'}
        title="BookBarn"
        sub={versionMatch ? (settle > 0.6 ? 'contract set' : 'waiting id: 1') : 'closing link'}
        textColor={versionMatch ? '#1e3a8a' : '#991b1b'}
        ledColor={versionMatch ? (settle > 0.6 ? '#22c55e' : '#fbbf24') : '#ef4444'}
      />
      <NodeBox position={[3.2, 0.1, 0]} w={1.75} h={2.4} color="#ecfdf5" accent="#10b981" title="orders" sub="Server" textColor="#065f46" ledColor="#22c55e" />

      <Line points={[[-2.28, 0.1, -0.1], [2.28, 0.1, -0.1]]} color={versionMatch ? '#10b981' : '#ef4444'} lineWidth={3} />

      {/* Flying InitializeResult */}
      {build > 0.05 && (
        <Card
          position={[msgX, 1.38, 0.18]}
          w={2.6}
          h={0.56}
          color={versionMatch ? '#dcfce7' : '#fee2e2'}
          border={versionMatch ? '#16a34a' : '#ef4444'}
          title={versionMatch ? 'id: 1 · v2025-06-18' : 'id: 1 · v2099 (bad!)'}
          textColor={versionMatch ? '#14532d' : '#991b1b'}
          titleSize={0.19}
          scale={build}
        />
      )}

      {/* Capability pills shown side by side after arrival */}
      {caps.map((c) => {
        const active = versionMatch && c.on;
        return (
          <Card
            key={c.name}
            position={[lerp(1.4, 0, settle), c.y, 0.15]}
            w={2.25}
            h={0.5}
            color={active ? '#dcfce7' : '#f1f5f9'}
            border={active ? '#16a34a' : '#cbd5e1'}
            title={`${c.name}: ${active ? 'enabled' : 'off'}`}
            textColor={active ? '#14532d' : '#64748b'}
            titleSize={0.19}
            opacity={settle > 0.1 ? (active ? 1 : 0.55) : build * 0.6}
          />
        );
      })}

      {!versionMatch && fly > 0.48 && <CrossMark3D position={[0, 0.1, 0.45]} scale={0.9} />}
      {versionMatch && settle > 0.85 && <CheckMark3D position={[-2.0, 1.38, 0.35]} scale={0.75} />}

      <Label position={[0, -1.94, 0]} size={0.21} color={versionMatch ? '#15803d' : '#b91c1c'}>
        {versionMatch
          ? 'Both sides lock in one version and only the agreed capabilities'
          : 'Version mismatch! Client closes the connection cleanly'}
      </Label>
    </group>
  );
}

export function CapabilitiesMovie() {
  const [tools, setTools] = useState(true);
  const [resources, setResources] = useState(true);
  const [prompts, setPrompts] = useState(false);
  const [versionMatch, setVersionMatch] = useState(true);

  return (
    <Movie3D
      duration={7.5}
      camera={[0, 0.7, 10.2]}
      caption={(t) =>
        !versionMatch
          ? 'If the server replies with an unsupported version, the client disconnects'
          : t < 2.2
            ? 'The server builds its id: 1 response listing supported capabilities'
            : t < 5.0
              ? 'The response travels back to BookBarn Client'
              : 'Only negotiated capabilities stay active for the rest of this session'
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Server capabilities">
            <button type="button" aria-pressed={tools} onClick={() => setTools((v) => !v)}>
              tools: {tools ? 'ON' : 'OFF'}
            </button>
            <button type="button" aria-pressed={resources} onClick={() => setResources((v) => !v)}>
              resources: {resources ? 'ON' : 'OFF'}
            </button>
            <button type="button" aria-pressed={prompts} onClick={() => setPrompts((v) => !v)}>
              prompts: {prompts ? 'ON' : 'OFF'}
            </button>
          </div>
          <div className="lsn-pills" role="group" aria-label="Protocol version check">
            <button type="button" aria-pressed={versionMatch} onClick={() => setVersionMatch(true)}>
              Version match
            </button>
            <button type="button" aria-pressed={!versionMatch} onClick={() => setVersionMatch(false)}>
              Mismatch
            </button>
          </div>
        </>
      }
    >
      <CapabilitiesScene hasTools={tools} hasResources={resources} hasPrompts={prompts} versionMatch={versionMatch} />
    </Movie3D>
  );
}

/* ---------- 4. Handshake done: notifications/initialized ---------- */
function InitializedDoneScene() {
  const t = useSceneTime();
  const dart = ease(seg(t, 0.5, 3.4));
  const open = ease(seg(t, 2.2, 3.8));
  const ready = ease(seg(t, 4.0, 6.2));
  const x = lerp(-1.85, 1.85, dart);

  return (
    <group>
      <NodeBox position={[-3.15, 0.05, 0]} w={1.85} h={1.85} color="#eff6ff" accent="#3b82f6" title="BookBarn" sub="Client" textColor="#1e3a8a" ledColor="#22c55e" />
      <NodeBox
        position={[3.15, 0.05, 0]}
        w={1.85}
        h={1.85}
        color="#ecfdf5"
        accent="#10b981"
        title="orders"
        sub={open > 0.7 ? 'session active!' : 'awaiting ack'}
        textColor="#065f46"
        glow={open * 0.4}
        ledColor={open > 0.7 ? '#22c55e' : '#f59e0b'}
      />

      <Line points={[[-2.18, 0.05, -0.05], [2.18, 0.05, -0.05]]} color={open > 0.7 ? '#22c55e' : '#a78bfa'} lineWidth={3.5} />

      {/* Gate bar opens upward */}
      <group position={[0, lerp(0.05, 1.25, open), 0.1]}>
        <RoundedBox args={[0.24, 1.5, 0.24]} radius={0.05}>
          <meshStandardMaterial color={open > 0.7 ? '#22c55e' : '#f59e0b'} />
        </RoundedBox>
        <Lock3D position={[0, 0.95, 0.1]} open={open > 0.65} scale={0.78} />
      </group>

      {/* One-way notification dart */}
      {dart > 0.02 && dart < 0.98 && (
        <Card
          position={[x, 0.1, 0.35]}
          w={2.75}
          h={0.62}
          color="#f3e8ff"
          border="#7c3aed"
          title="notifications/initialized"
          sub="NO id · one-way"
          textColor="#5b21b6"
          titleSize={0.18}
          subSize={0.18}
        />
      )}

      {ready > 0.1 && (
        <group>
          <CheckMark3D position={[0, 0.08, 0.35]} scale={1.1 * ready} />
          <Label position={[0, -0.88, 0.1]} size={0.21} color="#15803d">
            SESSION ACTIVE (no reply sent)
          </Label>
        </group>
      )}

      <Label position={[0, -1.94, 0]} size={0.21} color="#334155">
        Client sends notifications/initialized with no id — normal calls can now run
      </Label>
    </group>
  );
}

/* ---------- 5. Discovery: what can this server do? ---------- */
const DISCOVERED_TOOLS = [
  { name: 'check_stock', schema: 'sku: string', y: 0.85, color: '#dbeafe', border: '#3b82f6' },
  { name: 'track_parcel', schema: 'order_id: string', y: 0.0, color: '#dcfce7', border: '#16a34a' },
  { name: 'export_invoice', schema: 'order_id, format', y: -0.85, color: '#fef3c7', border: '#f59e0b' },
];

function DiscoveryScene() {
  const t = useSceneTime();
  const ask = seg(t, 0.3, 2.2);
  const arrive = ease(seg(t, 2.3, 3.0));

  return (
    <group>
      <NodeBox position={[-3.25, 0.05, 0]} w={1.75} h={2.55} color="#eff6ff" accent="#3b82f6" title="BookBarn" sub="Host + LLM" textColor="#1e3a8a" ledColor="#22c55e" />
      <NodeBox
        position={[3.25, 0.05, 0]}
        w={1.75}
        h={2.55}
        color="#ecfdf5"
        accent="#10b981"
        title="orders"
        sub="Server"
        textColor="#065f46"
        glow={arrive * 0.35}
        ledColor="#22c55e"
      />

      <Line points={[[-2.32, 0.05, -0.15], [2.32, 0.05, -0.15]]} color="#cbd5e1" lineWidth={2.5} />

      <TravelPacket from={[-2.2, 0.9, 0.2]} to={[2.2, 0.9, 0.2]} p={ask} label="tools/list (id: 2)" color="#2563eb" w={1.9} />

      {DISCOVERED_TOOLS.map((tool, k) => {
        const slide = ease(seg(t, 2.8 + k * 0.75, 4.9 + k * 0.75));
        if (slide <= 0.02) return null;
        const x = lerp(2.15, -0.15, slide);
        return (
          <Card
            key={tool.name}
            position={[x, tool.y, 0.18]}
            w={2.55}
            h={0.68}
            color={tool.color}
            border={tool.border}
            title={tool.name}
            sub={tool.schema}
            textColor={INK}
            titleSize={0.21}
            subSize={0.18}
            scale={slide}
          />
        );
      })}

      <Label position={[0, -1.94, 0]} size={0.21} color="#334155">
        {t < 2.6
          ? 'Client calls tools/list to discover exact tool names and JSON schemas'
          : 'Tools slide into Host context (long lists paginate via nextCursor)'}
      </Label>
    </group>
  );
}

/* ---------- 6. Operation: calling a tool (INTERACTIVE) ---------- */
type CallOutcome = 'success' | 'tool_error' | 'protocol_error';

function OperationCallScene({ outcome }: { outcome: CallOutcome }) {
  const t = useSceneTime();
  const reqP = seg(t, 0.3, 2.0);
  const p1 = seg(t, 2.2, 3.4);
  const p2 = seg(t, 3.4, 4.6);
  const p3 = seg(t, 4.6, 5.8);
  const resP = seg(t, 5.8, 7.8);
  const progFrac = outcome === 'success' ? Math.min(1, seg(t, 2.4, 5.8)) : 0;

  return (
    <group>
      <NodeBox position={[-3.15, 0.05, 0]} w={1.85} h={2.2} color="#eff6ff" accent="#3b82f6" title="BookBarn" sub="Client" textColor="#1e3a8a" ledColor="#22c55e" />
      <NodeBox
        position={[3.15, 0.05, 0]}
        w={1.85}
        h={2.2}
        color="#ecfdf5"
        accent="#10b981"
        title="orders"
        sub="Server"
        textColor="#065f46"
        glow={t > 2.0 && t < 5.8 ? 0.4 : 0}
        ledColor="#22c55e"
      />

      <Line points={[[-2.18, 0.55, -0.1], [2.18, 0.55, -0.1]]} color="#93c5fd" lineWidth={2.5} />
      <Line points={[[2.18, -0.35, -0.1], [-2.18, -0.35, -0.1]]} color="#86efac" lineWidth={2.5} />

      <TravelPacket
        from={[-1.9, 0.55, 0.2]}
        to={[1.9, 0.55, 0.2]}
        p={reqP}
        label={outcome === 'protocol_error' ? 'bad_tool (id: 3)' : 'tools/call (id: 3)'}
        color="#2563eb"
        w={1.85}
      />

      {outcome === 'success' && (
        <>
          <TravelPacket from={[1.9, 0.05, 0.2]} to={[-1.45, 0.05, 0.2]} p={p1} label="progress 25%" color="#7c3aed" arc={0.14} w={1.45} />
          <TravelPacket from={[1.9, 0.05, 0.2]} to={[-1.45, 0.05, 0.2]} p={p2} label="progress 65%" color="#7c3aed" arc={0.14} w={1.45} />
          <TravelPacket from={[1.9, 0.05, 0.2]} to={[-1.45, 0.05, 0.2]} p={p3} label="progress 100%" color="#7c3aed" arc={0.14} w={1.55} />

          {/* Progress bar */}
          <group position={[0, 1.38, 0]}>
            <RoundedBox args={[3.4, 0.28, 0.14]} radius={0.05}>
              <meshStandardMaterial color="#e2e8f0" />
            </RoundedBox>
            {progFrac > 0.02 && (
              <RoundedBox args={[3.4 * progFrac, 0.3, 0.18]} radius={0.05} position={[-1.7 + (3.4 * progFrac) / 2, 0, 0.02]}>
                <meshStandardMaterial color="#7c3aed" emissive="#7c3aed" emissiveIntensity={0.25} />
              </RoundedBox>
            )}
            <Label position={[0, 0.36, 0]} size={0.19} color="#5b21b6">
              {`export_invoice progress: ${Math.round(progFrac * 100)}%`}
            </Label>
          </group>

          <TravelPacket from={[2.0, -0.35, 0.2]} to={[-2.0, -0.35, 0.2]} p={resP} label="id: 3 · invoice.pdf" color="#16a34a" w={1.95} />
          {resP > 0.85 && <CheckMark3D position={[-1.9, -0.95, 0.35]} scale={0.75} />}
        </>
      )}

      {outcome === 'tool_error' && (
        <>
          <TravelPacket
            from={[2.0, -0.35, 0.2]}
            to={[-2.0, -0.35, 0.2]}
            p={ease(seg(t, 2.4, 6.2))}
            label="id: 3 · isError: true"
            color="#f59e0b"
            textColor={INK}
            w={2.1}
          />
          {t > 4.5 && (
            <Card
              position={[0, 1.28, 0.1]}
              w={3.5}
              h={0.72}
              color="#fef3c7"
              border="#f59e0b"
              title='Result: "SKU MISSING not found"'
              sub="Model reads this and can retry!"
              textColor="#78350f"
              titleSize={0.19}
              subSize={0.18}
            />
          )}
        </>
      )}

      {outcome === 'protocol_error' && (
        <>
          <TravelPacket
            from={[2.0, -0.35, 0.2]}
            to={[-2.0, -0.35, 0.2]}
            p={ease(seg(t, 2.4, 5.8))}
            label="id: 3 · error -32602"
            color="#ef4444"
            w={2.1}
          />
          {t > 4.2 && (
            <group>
              <CrossMark3D position={[0, 1.35, 0.25]} scale={0.85} />
              <Label position={[0, 0.85, 0.1]} size={0.2} color="#b91c1c">
                JSON-RPC protocol error: bad request shape
              </Label>
            </group>
          )}
        </>
      )}

      <Label position={[0, -1.94, 0]} size={0.21} color="#334155">
        {outcome === 'success'
          ? 'progress notifications update live; response id: 3 closes the call'
          : outcome === 'tool_error'
            ? 'Tool execution errors return isError: true inside a normal result'
            : 'Protocol errors use JSON-RPC error codes (-32602) for invalid requests'}
      </Label>
    </group>
  );
}

export function OperationCallMovie() {
  const [outcome, setOutcome] = useState<CallOutcome>('success');
  return (
    <Movie3D
      duration={8.5}
      camera={[0, 0.7, 10.2]}
      caption={(t) =>
        outcome === 'tool_error'
          ? 'Tool ran and failed: Server sends isError: true so the model can adjust and retry'
          : outcome === 'protocol_error'
            ? 'Invalid tool or malformed params: Server replies with a JSON-RPC error code'
            : t < 2.2
              ? 'Client sends tools/call (id: 3) with a progressToken'
              : t < 5.8
                ? 'Server streams notifications/progress ticks while generating the PDF'
                : 'Response id: 3 delivers the finished invoice link'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Tool call outcome">
          <button type="button" aria-pressed={outcome === 'success'} onClick={() => setOutcome('success')}>
            Success + progress
          </button>
          <button type="button" aria-pressed={outcome === 'tool_error'} onClick={() => setOutcome('tool_error')}>
            Tool error (isError)
          </button>
          <button type="button" aria-pressed={outcome === 'protocol_error'} onClick={() => setOutcome('protocol_error')}>
            Protocol error (-32602)
          </button>
        </div>
      }
    >
      <OperationCallScene outcome={outcome} />
    </Movie3D>
  );
}

/* ---------- 7. Staying in sync: notifications ---------- */
function SyncNotificationsScene() {
  const t = useSceneTime();
  const deploy = ease(seg(t, 0.4, 2.2));
  const notify = seg(t, 2.4, 4.6);
  const reask = seg(t, 4.7, 6.2);
  const synced = ease(seg(t, 6.2, 7.6));

  return (
    <group>
      <NodeBox
        position={[-3.15, 0.05, 0]}
        w={1.85}
        h={2.3}
        color="#eff6ff"
        accent="#3b82f6"
        title="BookBarn"
        sub={synced > 0.7 ? '4 tools cached' : '3 tools cached'}
        textColor="#1e3a8a"
        ledColor="#22c55e"
      />
      <NodeBox position={[3.15, 0.05, 0]} w={1.85} h={2.3} color="#ecfdf5" accent="#10b981" title="orders" sub="Server" textColor="#065f46" ledColor="#22c55e" />

      {/* New tool arriving on Server */}
      {deploy > 0.02 && (
        <Card
          position={[3.15, lerp(2.05, 1.48, deploy), 0.25]}
          w={1.85}
          h={0.55}
          color="#dcfce7"
          border="#16a34a"
          title="+ refund_order"
          textColor="#14532d"
          titleSize={0.19}
          scale={deploy}
        />
      )}

      <Line points={[[-2.18, 0.5, -0.1], [2.18, 0.5, -0.1]]} color="#a78bfa" lineWidth={2.5} dashed dashScale={6} />
      <Line points={[[-2.18, -0.35, -0.1], [2.18, -0.35, -0.1]]} color="#3b82f6" lineWidth={2.5} />

      <TravelPacket
        from={[2.0, 0.5, 0.2]}
        to={[-2.0, 0.5, 0.2]}
        p={notify}
        label="tools/list_changed"
        color="#7c3aed"
        w={2.2}
      />
      <TravelPacket from={[-2.0, -0.35, 0.2]} to={[2.0, -0.35, 0.2]} p={reask} label="tools/list (id: 4)" color="#2563eb" w={1.95} />

      {synced > 0.05 && (
        <Card
          position={[lerp(1.9, -1.4, synced), -0.98, 0.25]}
          w={2.35}
          h={0.56}
          color="#dcfce7"
          border="#16a34a"
          title="4 tools synced!"
          textColor="#14532d"
          titleSize={0.2}
          scale={synced}
        />
      )}

      <Label position={[0, -1.94, 0]} size={0.21} color="#334155">
        Server alerts Client via notifications/tools/list_changed · Client refreshes tools/list
      </Label>
    </group>
  );
}

/* ---------- 8. Shutdown ---------- */
function ShutdownScene() {
  const t = useSceneTime();
  const closePipe = ease(seg(t, 0.8, 3.0));
  const httpDelete = seg(t, 1.5, 4.0);
  const late = seg(t, 4.8, 7.0);
  const lateX = late < 0.5 ? lerp(-1.45, -0.35, ease(late / 0.5)) : lerp(-0.35, -1.4, ease((late - 0.5) / 0.5));

  return (
    <group>
      {/* Top: stdio */}
      <group position={[0, 0.9, 0]}>
        <RoundedBox args={[8.5, 1.4, 0.08]} radius={0.12} position={[0, 0, -0.25]}>
          <meshStandardMaterial color="#f8fafc" />
        </RoundedBox>
        <Label position={[-3.4, 0.55, 0.1]} size={0.19} anchorX="left" color="#334155">
          stdio: close stdin, wait for exit
        </Label>
        <Card position={[-2.85, -0.08, 0.08]} w={1.65} h={0.68} color="#eff6ff" border="#3b82f6" title="Client" textColor="#1e3a8a" titleSize={0.21} />
        <Card
          position={[2.65, -0.08, 0.08]}
          w={1.95}
          h={0.68}
          color={closePipe > 0.7 ? '#f1f5f9' : '#ecfdf5'}
          border={closePipe > 0.7 ? '#94a3b8' : '#10b981'}
          title={closePipe > 0.7 ? 'Exited (0)' : 'Local Server'}
          textColor={closePipe > 0.7 ? '#64748b' : '#065f46'}
          titleSize={0.2}
        />
        <Line points={[[-1.95, -0.08, 0], [lerp(1.6, -1.2, closePipe), -0.08, 0]]} color={closePipe > 0.6 ? '#94a3b8' : '#16a34a'} lineWidth={3} />
        {closePipe > 0.5 && <Label position={[0.1, 0.16, 0.15]} size={0.19} color="#64748b">stdin EOF -&gt; SIGTERM if stuck</Label>}
      </group>

      {/* Bottom: Streamable HTTP */}
      <group position={[0, -0.92, 0]}>
        <RoundedBox args={[8.5, 1.4, 0.08]} radius={0.12} position={[0, 0, -0.25]}>
          <meshStandardMaterial color="#eff6ff" transparent opacity={0.85} />
        </RoundedBox>
        <Label position={[-3.4, 0.55, 0.1]} size={0.19} anchorX="left" color="#1d4ed8">
          Streamable HTTP: close stream / DELETE session
        </Label>
        <Card position={[-2.85, -0.08, 0.08]} w={1.65} h={0.68} color="#ffffff" border="#3b82f6" title="Client" textColor="#1e3a8a" titleSize={0.21} />
        <Card
          position={[2.65, -0.08, 0.08]}
          w={1.95}
          h={0.68}
          color={httpDelete > 0.75 ? '#fee2e2' : '#ffffff'}
          border={httpDelete > 0.75 ? '#ef4444' : '#8b5cf6'}
          title={httpDelete > 0.75 ? 'Session closed' : 'HTTP /mcp'}
          textColor={httpDelete > 0.75 ? '#991b1b' : '#5b21b6'}
          titleSize={0.2}
        />
        <Line points={[[-1.95, -0.08, 0], [1.6, -0.08, 0]]} color={httpDelete > 0.75 ? '#cbd5e1' : '#8b5cf6'} lineWidth={2.5} dashed={httpDelete > 0.75} dashScale={8} />
        <TravelPacket from={[-1.9, -0.08, 0.2]} to={[1.6, -0.08, 0.2]} p={httpDelete} label="DELETE /mcp" color="#ef4444" arc={0.14} w={1.55} h={0.38} />
        {httpDelete > 0.75 && <Lock3D position={[0, -0.08, 0.2]} open={false} scale={0.7} color="#ef4444" />}
        {late > 0.02 && late < 0.98 && (
          <Card position={[lateX, 0.18, 0.35]} w={1.4} h={0.42} color="#fee2e2" border="#ef4444" title="late call?" textColor="#991b1b" titleSize={0.18} />
        )}
        {late > 0.45 && late < 0.92 && <CrossMark3D position={[-0.25, 0.42, 0.4]} scale={0.6} />}
      </group>

      <Label position={[0, -1.94, 0]} size={0.21} color="#334155">
        No JSON-RPC shutdown message — closing the transport ends the session
      </Label>
    </group>
  );
}

/* ---------- exported movies ---------- */
export const OpenConnectionMovie = () => (
  <Movie3D
    duration={7.5}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.4
        ? 'Transport opens between BookBarn Client and orders-server'
        : t < 5.3
          ? 'Before initialization finishes, normal tool calls are blocked at the gate'
          : 'The Client must start the initialize handshake first'
    }
  >
    <OpenConnectionScene />
  </Movie3D>
);

export const ClientHelloMovie = () => (
  <Movie3D
    duration={7.5}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.5
        ? 'Client packs protocolVersion, capabilities, and clientInfo'
        : t < 5.2
          ? 'The initialize request (id: 1) travels across to orders-server'
          : 'Server reads the Client capabilities before replying'
    }
  >
    <ClientHelloScene />
  </Movie3D>
);

export const InitializedDoneMovie = () => (
  <Movie3D
    duration={7}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.8
        ? 'Client sends notifications/initialized with no id'
        : t < 4.5
          ? 'The session gate snaps open and turns green'
          : 'Both sides enter active operation — no reply needed'
    }
  >
    <InitializedDoneScene />
  </Movie3D>
);

export const DiscoveryMovie = () => (
  <Movie3D
    duration={8}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.4
        ? 'Session active! Client asks tools/list (id: 2)'
        : 'Server sends back check_stock, track_parcel, and export_invoice schemas'
    }
  >
    <DiscoveryScene />
  </Movie3D>
);

export const SyncNotificationsMovie = () => (
  <Movie3D
    duration={8}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.4
        ? 'A new refund_order tool goes live on orders-server'
        : t < 4.7
          ? 'Server pushes a one-way notifications/tools/list_changed alert'
          : 'Client re-fetches tools/list so BookBarn Host stays in sync'
    }
  >
    <SyncNotificationsScene />
  </Movie3D>
);

export const ShutdownMovie = () => (
  <Movie3D
    duration={7.5}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.8
        ? 'stdio ends when the Client closes stdin and lets the server exit'
        : t < 5.0
          ? 'Streamable HTTP closes streams or sends DELETE to end the session'
          : 'Once closed, late tool calls cannot run'
    }
  >
    <ShutdownScene />
  </Movie3D>
);
