import { Line, RoundedBox, Text } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { FONT, ease, lerp, seg, useSceneTime } from './Movie3D';
import { Card, CheckMark3D, CrossMark3D, INK, Label, Lock3D, NodeBox, PlugPair, TCOL, TravelPacket, type Vec3 } from './partsMcp';

/* ---------- 1. Every app wires every tool by hand ---------- */
const APPS = ['Support Bot', 'Code Editor', 'Chat App'];
const TOOLS = ['Orders DB', 'Shipping', 'Billing', 'Help Docs'];
const APP_Y = [1.02, 0.0, -1.02];
const TOOL_Y = [1.2, 0.4, -0.4, -1.2];
const WIRE_COLORS = ['#ef4444', '#f97316', '#ec4899', '#8b5cf6'];

function MxNScene() {
  const t = useSceneTime();
  const breakPhase = ease(seg(t, 5.2, 6.4));
  const pulse = 0.5 + 0.5 * Math.sin(t * 7);

  let wireIndex = 0;
  const wires: { a: number; b: number; idx: number }[] = [];
  for (let a = 0; a < APPS.length; a++) {
    for (let b = 0; b < TOOLS.length; b++) {
      wires.push({ a, b, idx: wireIndex++ });
    }
  }

  return (
    <group>
      <Label position={[-3.05, 1.82, 0]} size={0.22} color="#1e3a8a">
        3 AI apps
      </Label>
      <Label position={[3.05, 1.82, 0]} size={0.22} color={breakPhase > 0.2 ? '#b91c1c' : '#14532d'}>
        {breakPhase > 0.2 ? 'Shipping API changed!' : '4 company tools'}
      </Label>

      {APPS.map((name, a) => (
        <Card
          key={name}
          position={[-3.05, APP_Y[a], 0]}
          w={1.85}
          h={0.68}
          color="#eff6ff"
          border={TCOL[a]}
          title={name}
          textColor="#1e3a8a"
          titleSize={0.21}
        />
      ))}

      {TOOLS.map((name, b) => {
        const broken = b === 1 && breakPhase > 0.2;
        return (
          <Card
            key={name}
            position={[3.05, TOOL_Y[b], 0]}
            w={1.85}
            h={0.58}
            color={broken ? '#fee2e2' : '#ecfdf5'}
            border={broken ? '#ef4444' : '#34d399'}
            title={name}
            textColor={broken ? '#991b1b' : '#14532d'}
            titleSize={0.2}
            glow={broken ? 0.25 * pulse : 0}
          />
        );
      })}

      {wires.map(({ a, b, idx }) => {
        const appear = ease(seg(t, 0.35 + idx * 0.34, 0.95 + idx * 0.34));
        if (appear <= 0.02) return null;
        const start: Vec3 = [-2.08, APP_Y[a], 0];
        const end: Vec3 = [2.08, TOOL_Y[b], 0];
        const curEnd: Vec3 = [lerp(start[0], end[0], appear), lerp(start[1], end[1], appear), 0];
        const isBroken = b === 1 && breakPhase > 0.2;
        return (
          <group key={`${a}-${b}`}>
            <Line
              points={[start, curEnd]}
              color={isBroken ? '#ef4444' : WIRE_COLORS[idx % WIRE_COLORS.length]}
              lineWidth={isBroken ? 3.2 : 2}
              transparent
              opacity={isBroken ? 0.65 + 0.35 * pulse : 0.72}
            />
            {isBroken && (
              <CrossMark3D position={[lerp(start[0], end[0], 0.56), lerp(start[1], end[1], 0.56), 0.2]} scale={0.55 * breakPhase} />
            )}
          </group>
        );
      })}

      <Label position={[0, -1.92, 0]} size={0.22} color={breakPhase > 0.4 ? '#b91c1c' : '#334155'}>
        {breakPhase > 0.4
          ? 'One tool change breaks 3 separate custom adapters'
          : `${Math.min(12, Math.floor(seg(t, 0.3, 4.9) * 12.99))} of 12 custom wires (3 x 4 = 12)`}
      </Label>
    </group>
  );
}

/* ---------- 2. MCP: one plug shape for everything (INTERACTIVE) ---------- */
function distributeY(count: number, span: number) {
  if (count === 1) return [0];
  return Array.from({ length: count }, (_, i) => lerp(span, -span, i / (count - 1)));
}

function OnePlugScene({ useMcp, appsCount, toolsCount }: { useMcp: boolean; appsCount: number; toolsCount: number }) {
  const t = useSceneTime();
  const appYs = distributeY(appsCount, 1.15);
  const toolYs = distributeY(toolsCount, 1.25);
  const morph = useMcp ? ease(seg(t, 1.4, 3.6)) : 0;
  const plugIn = useMcp ? ease(seg(t, 3.3, 5.1)) : 0;
  const flow = seg(t, 5.1, 7.5);
  const customAlpha = useMcp ? 1 - morph : 1;

  return (
    <group>
      <Label position={[-3.15, 1.82, 0]} size={0.21} color="#1e3a8a">
        {`${appsCount} AI apps`}
      </Label>
      <Label position={[3.15, 1.82, 0]} size={0.21} color="#14532d">
        {`${toolsCount} tools`}
      </Label>

      {appYs.map((y, a) => (
        <Card
          key={`app-${a}`}
          position={[-3.15, y, 0]}
          w={1.75}
          h={0.56}
          color="#eff6ff"
          border="#60a5fa"
          title={APPS[a] ?? `App ${a + 1}`}
          textColor="#1e3a8a"
          titleSize={0.19}
        />
      ))}

      {toolYs.map((y, b) => (
        <Card
          key={`tool-${b}`}
          position={[3.15, y, 0]}
          w={1.75}
          h={0.52}
          color="#ecfdf5"
          border="#34d399"
          title={TOOLS[b] ?? `Tool ${b + 1}`}
          textColor="#14532d"
          titleSize={0.19}
        />
      ))}

      {/* Custom M x N tangle */}
      {customAlpha > 0.02 &&
        appYs.map((ay, a) =>
          toolYs.map((ty, b) => (
            <Line
              key={`raw-${a}-${b}`}
              points={[[-2.22, ay, -0.05], [2.22, ty, -0.05]]}
              color={WIRE_COLORS[(a + b) % WIRE_COLORS.length]}
              lineWidth={2}
              transparent
              opacity={customAlpha * 0.72}
            />
          )),
        )}

      {/* Unified MCP central bus + standardized plugs */}
      {useMcp && morph > 0.02 && (
        <group scale={[1, morph, 1]}>
          <RoundedBox args={[0.72, 2.95, 0.46]} radius={0.1} position={[0, 0, 0]}>
            <meshStandardMaterial color="#3b82f6" emissive="#2563eb" emissiveIntensity={0.18 + flow * 0.15} roughness={0.35} />
          </RoundedBox>
          <Text font={FONT} position={[0, 0, 0.25]} fontSize={0.24} color="#ffffff" anchorX="center" anchorY="middle" rotation={[0, 0, Math.PI / 2]}>
            MCP Standard
          </Text>
        </group>
      )}

      {useMcp &&
        morph > 0.3 &&
        appYs.map((ay, a) => (
          <group key={`ap-${a}`}>
            <Line points={[[-2.22, ay, 0], [-0.45, ay, 0]]} color="#3b82f6" lineWidth={3} transparent opacity={morph} />
            <PlugPair position={[-0.95, ay, 0.12]} connect={plugIn} color="#60a5fa" scale={0.58 * morph} />
          </group>
        ))}

      {useMcp &&
        morph > 0.3 &&
        toolYs.map((ty, b) => (
          <group key={`tp-${b}`}>
            <Line points={[[0.45, ty, 0], [2.22, ty, 0]]} color="#10b981" lineWidth={3} transparent opacity={morph} />
            <PlugPair position={[0.95, ty, 0.12]} connect={plugIn} color="#34d399" scale={0.58 * morph} />
          </group>
        ))}

      {useMcp && flow > 0.02 && (
        <>
          <TravelPacket from={[-2.1, appYs[0], 0]} to={[-0.4, appYs[0] * 0.5, 0]} p={(flow * 2) % 1} label="MCP" color="#3b82f6" arc={0.14} w={0.85} h={0.36} />
          <TravelPacket from={[0.4, toolYs[0] * 0.5, 0]} to={[2.1, toolYs[0], 0]} p={((flow * 2) + 0.5) % 1} label="MCP" color="#10b981" arc={0.14} w={0.85} h={0.36} />
        </>
      )}

      <Label position={[0, -1.92, 0]} size={0.22} color={useMcp ? '#15803d' : '#b91c1c'}>
        {useMcp
          ? `With MCP: ${appsCount} + ${toolsCount} = ${appsCount + toolsCount} links (was ${appsCount * toolsCount})`
          : `Without MCP: ${appsCount} x ${toolsCount} = ${appsCount * toolsCount} custom adapters`}
      </Label>
    </group>
  );
}

export function OnePlugMovie() {
  const [useMcp, setUseMcp] = useState(true);
  const [apps, setApps] = useState(3);
  const [tools, setTools] = useState(4);

  return (
    <Movie3D
      duration={7.5}
      camera={[0, 0.7, 10.2]}
      caption={(t) =>
        !useMcp
          ? `Custom adapters grow fast: ${apps} x ${tools} = ${apps * tools} separate connections`
          : t < 1.8
            ? 'Custom cables tangle as apps and tools grow'
            : t < 4.8
              ? 'MCP gives every app and tool the exact same plug shape'
              : `Now ${apps} apps and ${tools} tools need only ${apps + tools} MCP links`
      }
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Integration mode">
            <button type="button" aria-pressed={!useMcp} onClick={() => setUseMcp(false)}>
              Custom (M x N)
            </button>
            <button type="button" aria-pressed={useMcp} onClick={() => setUseMcp(true)}>
              With MCP (M + N)
            </button>
          </div>
          <label className="m3d-range">
            Apps (M) <b>{apps}</b>
            <input type="range" min={2} max={4} step={1} value={apps} onChange={(e) => setApps(Number(e.target.value))} />
          </label>
          <label className="m3d-range">
            Tools (N) <b>{tools}</b>
            <input type="range" min={2} max={4} step={1} value={tools} onChange={(e) => setTools(Number(e.target.value))} />
          </label>
        </>
      }
    >
      <OnePlugScene useMcp={useMcp} appsCount={apps} toolsCount={tools} />
    </Movie3D>
  );
}

/* ---------- 3. Three roles: host, client, server ---------- */
function ThreeRolesScene() {
  const t = useSceneTime();
  const hostOn = ease(seg(t, 0.3, 1.8));
  const clientOn = ease(seg(t, 2.0, 3.8));
  const serverOn = ease(seg(t, 3.8, 5.5));
  const reqP = seg(t, 5.5, 6.9);
  const resP = seg(t, 6.9, 8.2);

  return (
    <group>
      {/* Host boundary box enclosing Chat UI, LLM, and MCP Client */}
      <group position={[-1.45, 0.05, -0.25]} scale={lerp(0.85, 1, hostOn)}>
        <RoundedBox args={[4.45, 2.9, 0.14]} radius={0.14}>
          <meshStandardMaterial color="#eff6ff" transparent opacity={0.92} roughness={0.6} />
        </RoundedBox>
        <RoundedBox args={[4.55, 3.0, 0.1]} radius={0.14} position={[0, 0, -0.04]}>
          <meshStandardMaterial color="#3b82f6" transparent opacity={0.45 + hostOn * 0.35} />
        </RoundedBox>
      </group>
      <Label position={[-1.45, 1.76, 0.1]} size={0.23} color="#1d4ed8">
        Host (HelpDesk AI app)
      </Label>

      {/* Inside Host: Chat UI + LLM */}
      <Card
        position={[-2.58, 0.65, 0.1]}
        w={1.75}
        h={0.85}
        color="#ffffff"
        border="#93c5fd"
        title="Chat UI"
        sub="user + approvals"
        textColor="#1e3a8a"
        titleSize={0.21}
        subSize={0.18}
        glow={hostOn > 0.4 && hostOn < 0.9 ? 0.2 : 0}
      />
      <NodeBox
        position={[-2.58, -0.58, 0.1]}
        w={1.75}
        h={0.98}
        color="#e0e7ff"
        accent="#6366f1"
        title="LLM"
        sub="picks actions"
        textColor="#312e81"
        titleSize={0.26}
        subSize={0.18}
        glow={hostOn * 0.4}
      />

      {/* Inside Host right side: MCP Client */}
      <NodeBox
        position={[-0.38, 0.05, 0.12]}
        w={1.7}
        h={1.55}
        color="#ecfdf5"
        accent="#10b981"
        title="MCP Client"
        sub="speaks wire JSON"
        textColor="#065f46"
        titleSize={0.22}
        subSize={0.18}
        glow={clientOn * 0.55}
        ledColor={clientOn > 0.5 ? '#22c55e' : '#94a3b8'}
      />

      {/* Pipe from Client to Server */}
      <Line points={[[0.52, 0.05, 0], [1.95, 0.05, 0]]} color="#10b981" lineWidth={3.5} transparent opacity={0.4 + serverOn * 0.6} />

      {/* Outside Host: MCP Server + Shipping API */}
      <Label position={[2.95, 1.76, 0.1]} size={0.23} color="#92400e">
        External Server
      </Label>
      <NodeBox
        position={[2.95, 0.35, 0.1]}
        w={2.0}
        h={1.35}
        color="#fffbeb"
        accent="#f59e0b"
        title="MCP Server"
        sub="Shipping wrapper"
        textColor="#78350f"
        titleSize={0.22}
        subSize={0.18}
        glow={serverOn * 0.5}
        ledColor={serverOn > 0.6 ? '#22c55e' : '#f59e0b'}
      />
      <Line points={[[2.95, -0.35, 0], [2.95, -0.78, 0]]} color="#94a3b8" lineWidth={2.5} />
      <Card
        position={[2.95, -1.12, 0]}
        w={1.9}
        h={0.62}
        color="#f1f5f9"
        border="#94a3b8"
        title="Carrier API"
        textColor="#334155"
        titleSize={0.2}
      />

      <TravelPacket from={[-0.38, 0.25, 0.15]} to={[2.95, 0.35, 0.15]} p={reqP} label="tools/call" color="#2563eb" w={1.3} />
      <TravelPacket from={[2.95, 0.35, 0.15]} to={[-0.38, 0.25, 0.15]} p={resP} label="result" color="#16a34a" w={1.15} />

      <Label position={[0, -1.94, 0]} size={0.21} color="#334155">
        Host owns UI + LLM · Client sits inside Host · Server wraps the external tool
      </Label>
    </group>
  );
}

/* ---------- 4. One client per server connection ---------- */
const CONN_ROWS = [
  { client: 'Client 1', server: 'Orders Server', y: 1.0, color: '#60a5fa', packet: 'orders' },
  { client: 'Client 2', server: 'Shipping Server', y: 0.0, color: '#34d399', packet: 'track' },
  { client: 'Client 3', server: 'Docs Server', y: -1.0, color: '#fbbf24', packet: 'search' },
];

function OneClientPerServerScene() {
  const t = useSceneTime();
  const pipeGrow = ease(seg(t, 0.4, 2.2));
  const traffic = seg(t, 2.0, 5.2);
  const blockWall = ease(seg(t, 4.2, 5.2));
  const attack = seg(t, 5.2, 7.6);
  const bounce = attack < 0.55 ? lerp(-1.0, -0.56, ease(attack / 0.55)) : lerp(-0.56, -0.92, ease((attack - 0.55) / 0.45));

  return (
    <group>
      {/* Host box enclosing the 3 isolated clients */}
      <group position={[-2.15, 0.0, -0.22]}>
        <RoundedBox args={[3.15, 3.15, 0.12]} radius={0.14}>
          <meshStandardMaterial color="#eff6ff" transparent opacity={0.9} />
        </RoundedBox>
        <RoundedBox args={[3.24, 3.24, 0.08]} radius={0.14} position={[0, 0, -0.04]}>
          <meshStandardMaterial color="#3b82f6" transparent opacity={0.65} />
        </RoundedBox>
      </group>
      <Label position={[-2.15, 1.84, 0]} size={0.22} color="#1d4ed8">
        HelpDesk Host (3 Clients)
      </Label>
      <Label position={[2.65, 1.84, 0]} size={0.22} color="#334155">
        3 isolated Servers
      </Label>

      {/* Host brain bar connecting the 3 clients inside the Host */}
      <Card position={[-3.05, 0.0, 0.1]} w={0.95} h={2.55} color="#e0e7ff" border="#6366f1" title="Host" textColor="#312e81" titleSize={0.21} />

      {CONN_ROWS.map((row, k) => {
        const p = (traffic * 1.4 + k * 0.25) % 1;
        return (
          <group key={row.client}>
            <Line points={[[-2.55, row.y, 0.05], [-2.12, row.y, 0.05]]} color="#6366f1" lineWidth={2.5} />
            <Card position={[-1.42, row.y, 0.1]} w={1.38} h={0.62} color="#ffffff" border={row.color} title={row.client} textColor={INK} titleSize={0.2} />
            <Line
              points={[[-0.7, row.y, 0], [lerp(-0.7, 1.62, pipeGrow), row.y, 0]]}
              color={row.color}
              lineWidth={3.5}
            />
            <Card position={[2.65, row.y, 0.1]} w={2.0} h={0.64} color="#ffffff" border={row.color} title={row.server} textColor={INK} titleSize={0.2} />
            {traffic > 0.02 && pipeGrow > 0.9 && (
              <TravelPacket from={[-0.65, row.y, 0.1]} to={[1.6, row.y, 0.1]} p={p} label={row.packet} color={row.color} textColor={INK} arc={0.14} w={1.0} h={0.38} />
            )}
          </group>
        );
      })}

      {/* Isolation walls between servers */}
      {blockWall > 0.02 && (
        <group>
          {[0.5, -0.5].map((wy) => (
            <RoundedBox key={wy} args={[2.35, 0.08, 0.35]} radius={0.03} position={[2.65, wy, 0.1]} scale={[blockWall, 1, 1]}>
              <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.25} />
            </RoundedBox>
          ))}
        </group>
      )}

      {/* Rogue cross-server probe blocked */}
      {attack > 0.02 && (
        <group>
          <Card position={[0.1, bounce - 0.45, 0.35]} w={1.5} h={0.38} color="#ef4444" title="peek Orders?" textColor="#ffffff" titleSize={0.18} />
          {attack > 0.45 && <CrossMark3D position={[3.65, -0.5, 0.4]} scale={0.7} />}
        </group>
      )}

      <Label position={[0, -1.94, 0]} size={0.21} color={attack > 0.4 ? '#b91c1c' : '#334155'}>
        {attack > 0.4
          ? 'Blocked! Docs Server cannot see or reach Orders Server'
          : '1 Client = 1 Server: every pipe is strictly isolated'}
      </Label>
    </group>
  );
}

/* ---------- 5. Two transports: stdio and Streamable HTTP (INTERACTIVE) ---------- */
type TransportView = 'both' | 'stdio' | 'http';

function TransportsScene({ view }: { view: TransportView }) {
  const t = useSceneTime();
  const p = (t * 0.35) % 1;
  const sseChunk = Math.floor(seg(t, 1.5, 7.2) * 3.99);
  const showStdio = view === 'both' || view === 'stdio';
  const showHttp = view === 'both' || view === 'http';
  const stdioY = view === 'stdio' ? 0.15 : 0.96;
  const httpY = view === 'http' ? 0.15 : -0.96;
  const sc = view === 'both' ? 1 : 1.06;

  return (
    <group>
      {view === 'both' && (
        <Line points={[[-4.2, 0.0, 0], [4.2, 0.0, 0]]} color="#cbd5e1" lineWidth={1.5} dashed dashScale={6} />
      )}

      {/* stdio lane */}
      {showStdio && (
        <group position={[0, stdioY, 0]} scale={sc}>
          <RoundedBox args={[8.5, 1.48, 0.08]} radius={0.12} position={[0, 0, -0.25]}>
            <meshStandardMaterial color="#f0fdf4" transparent opacity={0.9} />
          </RoundedBox>
          <Label position={[-3.35, 0.62, 0.1]} size={0.19} anchorX="left" color="#15803d">
            stdio (same laptop, child process)
          </Label>
          <Card position={[-2.75, -0.06, 0.08]} w={1.65} h={0.72} color="#ffffff" border="#3b82f6" title="Host App" textColor="#1e3a8a" titleSize={0.21} />
          <Card position={[1.4, -0.06, 0.08]} w={1.85} h={0.72} color="#ffffff" border="#16a34a" title="Local Server" textColor="#14532d" titleSize={0.2} />
          <Line points={[[-1.88, 0.1, 0], [0.42, 0.1, 0]]} color="#16a34a" lineWidth={3} />
          <Line points={[[0.42, -0.22, 0], [-1.88, -0.22, 0]]} color="#2563eb" lineWidth={3} />
          <TravelPacket from={[-1.85, 0.1, 0.1]} to={[0.4, 0.1, 0.1]} p={p} label="stdin" color="#16a34a" arc={0.12} w={0.95} h={0.34} />
          <TravelPacket from={[0.4, -0.22, 0.1]} to={[-1.85, -0.22, 0.1]} p={(p + 0.5) % 1} label="stdout" color="#2563eb" arc={-0.12} w={1.0} h={0.34} />
          <Line points={[[2.36, -0.06, 0], [2.88, -0.06, 0]]} color="#94a3b8" lineWidth={2.5} dashed dashScale={8} />
          <Card position={[3.52, -0.06, 0.08]} w={1.25} h={0.62} color="#f1f5f9" border="#94a3b8" title="stderr" sub="logs" textColor="#475569" titleSize={0.19} subSize={0.18} />
        </group>
      )}

      {/* Streamable HTTP lane */}
      {showHttp && (
        <group position={[0, httpY, 0]} scale={sc}>
          <RoundedBox args={[8.5, 1.48, 0.08]} radius={0.12} position={[0, 0, -0.25]}>
            <meshStandardMaterial color="#eff6ff" transparent opacity={0.9} />
          </RoundedBox>
          <Label position={[-3.35, 0.62, 0.1]} size={0.19} anchorX="left" color="#1d4ed8">
            Streamable HTTP (remote /mcp URL)
          </Label>
          <Card position={[-2.9, -0.06, 0.08]} w={1.65} h={0.72} color="#ffffff" border="#3b82f6" title="Host App" textColor="#1e3a8a" titleSize={0.21} />
          <Card position={[-0.15, -0.06, 0.08]} w={1.55} h={0.64} color="#dbeafe" border="#60a5fa" title="HTTPS" sub="POST /mcp" textColor="#1e3a8a" titleSize={0.19} subSize={0.18} />
          <Card position={[2.8, -0.06, 0.08]} w={1.95} h={0.72} color="#ffffff" border="#8b5cf6" title="Cloud Server" textColor="#5b21b6" titleSize={0.2} />
          <Line points={[[-2.02, 0.06, 0], [1.78, 0.06, 0]]} color="#3b82f6" lineWidth={3} />
          <Line points={[[1.78, -0.2, 0], [-2.02, -0.2, 0]]} color="#8b5cf6" lineWidth={3} />
          <TravelPacket from={[-2.0, 0.08, 0.12]} to={[1.75, 0.08, 0.12]} p={p} label="POST" color="#2563eb" arc={0.28} w={0.95} h={0.34} />
          <TravelPacket
            from={[1.75, -0.2, 0.12]}
            to={[-2.0, -0.2, 0.12]}
            p={(p + 0.45) % 1}
            label={sseChunk % 2 === 0 ? 'JSON' : 'SSE stream'}
            color="#7c3aed"
            arc={-0.28}
            w={1.25}
            h={0.34}
          />
        </group>
      )}

      <Label position={[0, -1.94, 0]} size={0.21} color="#334155">
        {view === 'stdio'
          ? '1 JSON per line on stdin/stdout; keep debug logs on stderr!'
          : view === 'http'
            ? 'Every call POSTs to /mcp; server answers with JSON or an SSE stream'
            : 'Same JSON-RPC messages over both transports'}
      </Label>
    </group>
  );
}

export function TransportsMovie() {
  const [view, setView] = useState<TransportView>('both');
  return (
    <Movie3D
      duration={8}
      camera={[0, 0.7, 10.2]}
      caption={(t) =>
        view === 'stdio'
          ? 'stdio runs a local child process: stdin in, stdout out, debug logs to stderr'
          : view === 'http'
            ? 'Streamable HTTP sends POST /mcp over the network and gets JSON or SSE back'
            : t < 4
              ? 'Top: stdio connects a local child process on the same machine'
              : 'Bottom: Streamable HTTP connects to remote servers over HTTPS'
      }
      controls={
        <div className="lsn-pills" role="group" aria-label="Transport view">
          <button type="button" aria-pressed={view === 'both'} onClick={() => setView('both')}>
            Compare both
          </button>
          <button type="button" aria-pressed={view === 'stdio'} onClick={() => setView('stdio')}>
            stdio (local)
          </button>
          <button type="button" aria-pressed={view === 'http'} onClick={() => setView('http')}>
            Streamable HTTP (remote)
          </button>
        </div>
      }
    >
      <TransportsScene view={view} />
    </Movie3D>
  );
}

/* ---------- 6. Every message is JSON-RPC 2.0 ---------- */
function JsonRpcScene() {
  const t = useSceneTime();
  const reqP = ease(seg(t, 0.4, 2.6));
  const resP = ease(seg(t, 2.8, 5.1));
  const notP = ease(seg(t, 5.4, 7.6));

  const reqX = lerp(-1.55, 1.55, reqP);
  const resX = lerp(1.55, -1.55, resP);
  const notX = lerp(1.55, -1.55, notP);

  return (
    <group>
      <NodeBox position={[-3.05, 0.0, 0]} w={1.9} h={2.75} color="#eff6ff" accent="#3b82f6" title="MCP Client" sub="HelpDesk" textColor="#1e3a8a" />
      <NodeBox position={[3.05, 0.0, 0]} w={1.9} h={2.75} color="#ecfdf5" accent="#10b981" title="MCP Server" sub="Shipping" textColor="#065f46" />

      {/* 3 parallel lanes */}
      <Line points={[[-2.0, 0.95, -0.05], [2.0, 0.95, -0.05]]} color="#93c5fd" lineWidth={2} />
      <Line points={[[-2.0, 0.0, -0.05], [2.0, 0.0, -0.05]]} color="#86efac" lineWidth={2} />
      <Line points={[[-2.0, -0.95, -0.05], [2.0, -0.95, -0.05]]} color="#ddd6fe" lineWidth={2} dashed dashScale={6} />

      {/* Request */}
      {reqP > 0.02 && (
        <Card
          position={[reqX, 0.95, 0.2]}
          w={2.2}
          h={0.72}
          color="#dbeafe"
          border="#2563eb"
          title='Request · id: 4'
          sub='method: "tools/call"'
          textColor="#1e3a8a"
          titleSize={0.19}
          subSize={0.18}
        />
      )}

      {/* Response */}
      {resP > 0.02 && (
        <group>
          <Card
            position={[resX, 0.0, 0.2]}
            w={2.2}
            h={0.72}
            color="#dcfce7"
            border="#16a34a"
            title='Response · id: 4'
            sub='result: "Arrives Thu"'
            textColor="#14532d"
            titleSize={0.19}
            subSize={0.18}
          />
          {resP > 0.85 && <CheckMark3D position={[-1.78, 0.45, 0.35]} scale={0.7} />}
        </group>
      )}

      {/* Notification */}
      {notP > 0.02 && (
        <group>
          <Card
            position={[notX, -0.95, 0.2]}
            w={2.35}
            h={0.72}
            color="#f3e8ff"
            border="#7c3aed"
            title="Notification · NO id"
            sub="one-way · no reply"
            textColor="#5b21b6"
            titleSize={0.19}
            subSize={0.18}
          />
        </group>
      )}

      <Label position={[0, -1.92, 0]} size={0.21} color="#334155">
        jsonrpc: "2.0" · Requests & Responses match by id · Notifications omit id
      </Label>
    </group>
  );
}

/* ---------- 7. One question, traced end to end ---------- */
function TraceEndToEndScene() {
  const t = useSceneTime();
  const s1 = seg(t, 0.2, 1.6);
  const s2 = seg(t, 1.7, 3.1);
  const s3 = seg(t, 3.2, 4.6);
  const s4 = seg(t, 4.7, 6.1);
  const s5 = seg(t, 6.2, 7.6);
  const s6 = seg(t, 7.7, 9.2);

  const userPos: Vec3 = [-3.35, -0.78, 0];
  const hostPos: Vec3 = [-0.75, -0.78, 0];
  const llmPos: Vec3 = [-0.75, 1.18, 0];
  const srvPos: Vec3 = [2.95, -0.78, 0];

  return (
    <group>
      {/* Static path wires */}
      <Line points={[userPos, hostPos]} color="#94a3b8" lineWidth={2.5} />
      <Line points={[hostPos, llmPos]} color="#818cf8" lineWidth={2.5} />
      <Line points={[hostPos, srvPos]} color="#10b981" lineWidth={3} />

      <Card position={userPos} w={1.55} h={0.95} color="#eff6ff" border="#60a5fa" title="Customer" sub="asks ticket" textColor="#1e3a8a" />
      <NodeBox
        position={hostPos}
        w={2.2}
        h={1.2}
        color="#ffffff"
        accent="#3b82f6"
        title="Host + Client"
        sub="translates MCP"
        textColor="#1e3a8a"
        glow={s2 > 0.1 || s4 > 0.1 ? 0.3 : 0}
      />
      <NodeBox
        position={llmPos}
        w={2.15}
        h={1.08}
        color="#e0e7ff"
        accent="#6366f1"
        title="LLM"
        sub="no MCP inside"
        textColor="#312e81"
        glow={s2 > 0.7 || s3 < 0.3 ? 0.4 : 0}
      />
      <NodeBox
        position={srvPos}
        w={2.2}
        h={1.2}
        color="#ecfdf5"
        accent="#10b981"
        title="Shipping Server"
        sub="MCP Server"
        textColor="#065f46"
        glow={s4 > 0.7 && s5 < 0.5 ? 0.55 : 0}
        ledColor={s4 > 0.6 ? '#22c55e' : '#94a3b8'}
      />

      <TravelPacket from={userPos} to={hostPos} p={s1} label="#4821?" color="#3b82f6" arc={0.35} w={1.25} />
      <TravelPacket from={hostPos} to={llmPos} p={s2} label="prompt + tools" color="#6366f1" arc={0} w={1.55} />
      <TravelPacket from={llmPos} to={hostPos} p={s3} label="call track()" color="#f59e0b" textColor={INK} arc={0} w={1.5} />
      <TravelPacket from={hostPos} to={srvPos} p={s4} label="tools/call" color="#10b981" arc={0.35} w={1.45} />
      <TravelPacket from={srvPos} to={llmPos} p={s5} label="Arrives Thu" color="#059669" arc={0.35} w={1.45} />
      <TravelPacket from={llmPos} to={userPos} p={s6} label="Arrives Thu!" color="#16a34a" arc={0.35} w={1.45} />

      {s6 > 0.85 && <CheckMark3D position={[-3.35, 0.08, 0.3]} scale={0.75} />}

      <Label position={[0, -1.94, 0]} size={0.21} color="#334155">
        {s3 > 0 && s3 < 1
          ? 'Step 3: LLM emits a plain tool call — Host turns it into MCP'
          : s6 > 0.7
            ? 'Live shipping data flows back to ground the final reply'
            : 'End-to-end flow: User -> Host -> LLM -> Host/Client -> Server -> back'}
      </Label>
    </group>
  );
}

/* ---------- 8. Who controls what ---------- */
function ControlBoundaryScene() {
  const t = useSceneTime();
  const propose = seg(t, 0.4, 2.1);
  const approve = ease(seg(t, 2.5, 4.3));
  const run = seg(t, 4.6, 6.8);

  return (
    <group>
      <NodeBox position={[0, 1.25, 0]} w={2.5} h={0.92} color="#e0e7ff" accent="#6366f1" title="LLM" sub="proposes next tool" textColor="#312e81" glow={propose > 0 && propose < 1 ? 0.5 : 0.1} />

      <NodeBox
        position={[-2.9, -0.68, 0]}
        w={2.25}
        h={1.55}
        color="#fffbeb"
        accent="#f59e0b"
        title="User"
        sub="consent & veto"
        textColor="#78350f"
        glow={approve > 0.2 && approve < 0.9 ? 0.45 : 0}
      />
      <Lock3D position={[-2.9, 0.4, 0.25]} open={approve > 0.65} scale={0.9} />

      <NodeBox
        position={[0, -0.68, 0]}
        w={2.25}
        h={1.55}
        color="#eff6ff"
        accent="#3b82f6"
        title="Host"
        sub="connections & gating"
        textColor="#1e3a8a"
        glow={propose > 0.6 ? 0.35 : 0}
      />

      <NodeBox
        position={[2.9, -0.68, 0]}
        w={2.25}
        h={1.55}
        color="#ecfdf5"
        accent="#10b981"
        title="Server"
        sub="runs in sandbox"
        textColor="#065f46"
        glow={run > 0.65 ? 0.5 : 0}
        ledColor={run > 0.7 ? '#22c55e' : '#94a3b8'}
      />

      <Line points={[[0, 0.78, 0], [0, 0.12, 0]]} color="#6366f1" lineWidth={2.5} dashed dashScale={6} />
      <Line points={[[-1.75, -0.68, 0], [-1.15, -0.68, 0]]} color="#f59e0b" lineWidth={2.5} />
      <Line points={[[1.15, -0.68, 0], [1.75, -0.68, 0]]} color="#10b981" lineWidth={2.5} />

      <TravelPacket from={[0, 1.15, 0.2]} to={[0, -0.55, 0.2]} p={propose} label="refund?" color="#6366f1" arc={0} w={1.15} />
      <TravelPacket from={[0, -0.55, 0.2]} to={[2.9, -0.55, 0.2]} p={run} label="approved" color="#16a34a" arc={0.35} w={1.3} />

      {run > 0.85 && <CheckMark3D position={[2.9, 0.35, 0.3]} scale={0.8} />}

      <Label position={[0, -1.94, 0]} size={0.21} color="#334155">
        LLM proposes · Host enforces · User approves · Server executes
      </Label>
    </group>
  );
}

/* ---------- exported movies ---------- */
export const MxNMovie = () => (
  <Movie3D
    duration={8.5}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.2
        ? 'Three AI apps each want data from four company tools'
        : t < 5.2
          ? 'With no shared protocol, every pair needs custom adapter code (3 x 4 = 12)'
          : 'Change one tool API and three separate integrations break'
    }
  >
    <MxNScene />
  </Movie3D>
);

export const ThreeRolesMovie = () => (
  <Movie3D
    duration={8.5}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.2
        ? 'The Host is the AI app: it holds the UI, the LLM, and user approvals'
        : t < 4.5
          ? 'The MCP Client sits inside the Host and handles wire messages'
          : 'The MCP Server runs outside and wraps one external system'
    }
  >
    <ThreeRolesScene />
  </Movie3D>
);

export const OneClientPerServerMovie = () => (
  <Movie3D
    duration={8}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 4.2
        ? 'The Host opens one dedicated MCP Client for each Server it connects to'
        : 'Each server lives behind an isolation wall and cannot see the others'
    }
  >
    <OneClientPerServerScene />
  </Movie3D>
);

export const JsonRpcMovie = () => (
  <Movie3D
    duration={8}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.8
        ? 'A Request carries a unique id and asks the other side to do something'
        : t < 5.4
          ? 'A Response sends back that exact id with a result or error'
          : 'A Notification omits id completely and never expects a reply'
    }
  >
    <JsonRpcScene />
  </Movie3D>
);

export const TraceEndToEndMovie = () => (
  <Movie3D
    duration={9.5}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 1.7
        ? '1. User asks HelpDesk AI: Where is order #4821?'
        : t < 3.2
          ? '2. Host passes the question and tool list to the LLM'
          : t < 4.7
            ? '3. LLM proposes calling track_shipment (still plain model syntax)'
            : t < 6.2
              ? '4. Host translates to JSON-RPC tools/call via the MCP Client'
              : t < 7.7
                ? '5. Shipping Server returns live carrier data to the Host and LLM'
                : '6. LLM turns that live result into a grounded answer'
    }
  >
    <TraceEndToEndScene />
  </Movie3D>
);

export const ControlBoundaryMovie = () => (
  <Movie3D
    duration={7.5}
    camera={[0, 0.7, 10.2]}
    caption={(t) =>
      t < 2.4
        ? 'The LLM proposes a tool call, but cannot run anything directly'
        : t < 4.5
          ? 'The Host checks policy and pauses for User consent on risky steps'
          : 'Once approved, the Server runs inside its own narrow sandbox'
    }
  >
    <ControlBoundaryScene />
  </Movie3D>
);
