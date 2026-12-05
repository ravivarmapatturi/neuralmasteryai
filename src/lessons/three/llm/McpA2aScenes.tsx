/**
 * APIs vs MCP vs A2A, in one world: a trip-planner agent, tool servers (weather, calendar, flights)
 * and a partner hotel agent. Every count shown (integrations, messages, tokens, seconds) is computed here.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';

/* ---------- shared world ---------- */
export const C = {
  agent: '#6366f1', tool: '#0ea5e9', mcp: '#8b5cf6', api: '#f59e0b', a2a: '#10b981', bad: '#dc2626', ink: '#0f172a', soft: '#475569',
};
export const TOOL_NAMES = ['Weather', 'Calendar', 'Flights', 'Maps', 'Email', 'Payments'];
export const AGENT_NAMES = ['Trip planner', 'Support bot', 'Coding agent', 'Sales agent', 'Research agent'];

function Node({ pos, w = 1.6, h = 0.62, color, title, sub, dim = false, glow = false }: { pos: Vec3; w?: number; h?: number; color: string; title: string; sub?: string; dim?: boolean; glow?: boolean }) {
  return (
    <group position={pos}>
      <RoundedBox args={[w, h, 0.22]} radius={0.08}>
        <meshPhysicalMaterial color={dim ? '#e2e8f0' : '#ffffff'} clearcoat={0.6} />
      </RoundedBox>
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[w + 0.08, h + 0.08, 0.16]} />
        <meshStandardMaterial color={dim ? '#cbd5e1' : color} />
      </mesh>
      {glow && (
        <mesh position={[0, 0, -0.05]}>
          <boxGeometry args={[w + 0.22, h + 0.22, 0.1]} />
          <meshStandardMaterial color={color} transparent opacity={0.35} />
        </mesh>
      )}
      <Label position={[0, sub ? 0.11 : 0, 0.14]} size={0.15} color={dim ? '#94a3b8' : C.ink}>{title}</Label>
      {sub && <Label position={[0, -0.14, 0.14]} size={0.115} color={dim ? '#94a3b8' : C.soft}>{sub}</Label>}
    </group>
  );
}

/** a message tag travelling from a to b; p in 0..1 */
function Msg({ a, b, p, text, color }: { a: Vec3; b: Vec3; p: number; text: string; color: string }) {
  if (p <= 0 || p >= 1) return null;
  const e = ease(p);
  const pos: Vec3 = [lerp(a[0], b[0], e), lerp(a[1], b[1], e) + Math.sin(e * Math.PI) * 0.25, 0.35];
  return (
    <group position={pos}>
      <RoundedBox args={[Math.max(0.9, text.length * 0.085 + 0.3), 0.32, 0.12]} radius={0.06}>
        <meshStandardMaterial color={color} />
      </RoundedBox>
      <Label position={[0, 0, 0.09]} size={0.115} color="#ffffff">{text}</Label>
    </group>
  );
}

const Wire = ({ a, b, color, width = 2, dashed = false, opacity = 1 }: { a: Vec3; b: Vec3; color: string; width?: number; dashed?: boolean; opacity?: number }) => (
  <Line points={[a, b]} color={color} lineWidth={width} dashed={dashed} dashSize={0.12} gapSize={0.08} transparent opacity={opacity} />
);

/* ---------- 1 + 3. the N × M integration problem ---------- */
export const integrations = (n: number, m: number, mode: 'custom' | 'mcp') => (mode === 'custom' ? n * m : n + m);

function IntegrationScene({ n, m, mode }: { n: number; m: number; mode: 'custom' | 'mcp' }) {
  const t = useSceneTime();
  const grow = ease(seg(t, 0.3, 2.2));
  const spread = (i: number, count: number, top: number, span: number) => (count === 1 ? 0 : top - (i * span) / (count - 1));
  const agents = Array.from({ length: n }, (_, i): Vec3 => [-3.7, spread(i, n, 1.45, 3.1), 0]);
  const tools = Array.from({ length: m }, (_, j): Vec3 => [3.7, spread(j, m, 1.55, 3.3), 0]);
  const hub: Vec3 = [0, -0.05, 0];
  const total = integrations(n, m, mode);
  const shown = Math.round(total * grow);
  let k = 0;
  return (
    <group>
      {mode === 'custom'
        ? agents.flatMap((a, i) => tools.map((b, j) => {
            const idx = k++;
            const on = idx < shown;
            return on ? <Wire key={`${i}-${j}`} a={[a[0] + 0.85, a[1], 0]} b={[b[0] - 0.85, b[1], 0]} color={C.api} width={1.6} opacity={0.8} /> : null;
          }))
        : (
          <>
            {agents.map((a, i) => (i < shown ? <Wire key={'a' + i} a={[a[0] + 0.85, a[1], 0]} b={[hub[0] - 0.75, hub[1], 0]} color={C.mcp} width={2.4} /> : null))}
            {tools.map((b, j) => (n + j < shown ? <Wire key={'t' + j} a={[hub[0] + 0.75, hub[1], 0]} b={[b[0] - 0.85, b[1], 0]} color={C.mcp} width={2.4} /> : null))}
            <Node pos={hub} w={1.4} h={0.8} color={C.mcp} title="MCP" sub="one shared protocol" glow />
          </>
        )}
      {agents.map((a, i) => <Node key={'A' + i} pos={a} color={C.agent} title={AGENT_NAMES[i]} w={1.65} h={0.5} />)}
      {tools.map((b, j) => <Node key={'T' + j} pos={b} color={C.tool} title={TOOL_NAMES[j]} w={1.65} h={0.48} />)}
      <Label position={[-3.7, 2.15, 0]} size={0.15} color={C.agent}>{`AI apps / agents (N = ${n})`}</Label>
      <Label position={[3.7, 2.15, 0]} size={0.15} color={C.tool}>{`tools and data (M = ${m})`}</Label>
      <Label position={[0, -2.25, 0]} size={0.2} color={mode === 'custom' ? '#b45309' : '#6d28d9'}>
        {mode === 'custom' ? `custom integrations to write: N × M = ${n} × ${m} = ${total}` : `with one protocol: N + M = ${n} + ${m} = ${total} pieces`}
      </Label>
    </group>
  );
}
export function IntegrationMovie({ start = 'custom', allowToggle = false }: { start?: 'custom' | 'mcp'; allowToggle?: boolean }) {
  const [n, setN] = useState(3);
  const [m, setM] = useState(4);
  const [mode, setMode] = useState<'custom' | 'mcp'>(start);
  return (
    <Movie3D key={`${mode}-${n}-${m}`} duration={2.6} camera={[0, 0.1, 9.6]}
      caption={() => (mode === 'custom' ? 'Every app writes its own glue for every tool: the lines multiply' : 'Each app and each tool speaks MCP once: the lines only add up')}
      controls={
        <>
          <label className="m3d-range">Apps N <b>{n}</b><input type="range" min={1} max={5} value={n} onChange={(e) => setN(Number(e.target.value))} /></label>
          <label className="m3d-range">Tools M <b>{m}</b><input type="range" min={1} max={6} value={m} onChange={(e) => setM(Number(e.target.value))} /></label>
          {allowToggle && (
            <div className="lsn-pills" role="group" aria-label="Integration style">
              <button type="button" aria-pressed={mode === 'custom'} onClick={() => setMode('custom')}>Custom APIs</button>
              <button type="button" aria-pressed={mode === 'mcp'} onClick={() => setMode('mcp')}>MCP</button>
            </div>
          )}
        </>
      }>
      <IntegrationScene n={n} m={m} mode={mode} />
    </Movie3D>
  );
}

/* ---------- 2. a plain API call and the glue around it ---------- */
export const GLUE = [
  'read the API docs, pick the URL',
  'store and send the API key',
  'build the query: ?city=Paris&days=1',
  'parse its JSON shape',
  'retry on 429 / 5xx errors',
  'describe it to the model in a prompt',
  'turn the model\'s reply into this call',
];
function ApiScene() {
  const t = useSceneTime();
  const app: Vec3 = [-3.3, 1.1, 0], api: Vec3 = [3.3, 1.1, 0];
  const glueN = Math.min(GLUE.length, Math.floor(seg(t, 4.2, 9) * (GLUE.length + 1)));
  return (
    <group>
      <Node pos={app} color={C.agent} title="Trip planner app" sub="your code" w={2} h={0.75} />
      <Node pos={api} color={C.api} title="Weather API" sub="api.weather.example" w={2.1} h={0.75} />
      <Wire a={[app[0] + 1.05, app[1], 0]} b={[api[0] - 1.1, api[1], 0]} color="#cbd5e1" width={2} />
      <Msg a={[app[0] + 1, app[1], 0]} b={[api[0] - 1, api[1], 0]} p={seg(t, 0.6, 2.2)} text="GET /v1/forecast?city=Paris" color={C.api} />
      <Msg a={[api[0] - 1, api[1], 0]} b={[app[0] + 1, app[1], 0]} p={seg(t, 2.4, 4)} text='200 OK {"temp_c": 14, "rain": 0.2}' color="#0f766e" />
      {t > 4 && <Label position={[3.3, 0.35, 0]} size={0.13} color={C.soft}>{'it answers HTTP; it knows nothing about AI'}</Label>}
      <Label position={[-4.6, -0.05, 0]} size={0.16} color="#b45309" anchorX="left">{`glue code you write for THIS one API (${glueN}/${GLUE.length}):`}</Label>
      {GLUE.slice(0, glueN).map((g, i) => (
        <Label key={i} position={[-4.4, -0.42 - i * 0.29, 0]} size={0.14} color={C.ink} anchorX="left">{`${i + 1}. ${g}`}</Label>
      ))}
    </group>
  );
}
export const ApiMovie = () => (
  <Movie3D duration={9.5} camera={[0, 0.1, 9.6]} caption={(t) => (t < 2.3 ? 'An API is a fixed door: send an HTTP request in its exact format' : t < 4.1 ? 'It sends back data in its own JSON shape' : 'To let a model use it, you hand-write the glue: once per API')}>
    <ApiScene />
  </Movie3D>
);

/* ---------- 4. MCP roles: host, client, server, transport ---------- */
function RolesScene({ transport }: { transport: 'stdio' | 'http' }) {
  const t = useSceneTime();
  const host: Vec3 = [-2.6, 0, 0];
  const llm: Vec3 = [-3.6, 0.6, 0];
  const c1: Vec3 = [-1.55, 0.75, 0], c2: Vec3 = [-1.55, -0.75, 0];
  const far = transport === 'http';
  const s1: Vec3 = [far ? 3.4 : 1.6, 0.75, 0], s2: Vec3 = [far ? 3.4 : 1.6, -0.75, 0];
  const pulse = (o: number) => (((t + o) % 2) / 2);
  return (
    <group>
      <mesh position={[host[0], host[1], -0.3]}>
        <boxGeometry args={[3.4, 3.4, 0.1]} />
        <meshStandardMaterial color="#e0e7ff" transparent opacity={0.6} />
      </mesh>
      <Label position={[host[0], 1.95, 0]} size={0.16} color={C.agent}>HOST: the AI app (trip planner)</Label>
      <Node pos={llm} color={C.agent} title="LLM" w={1} h={0.55} />
      <Node pos={c1} color={C.mcp} title="client 1" w={1.15} h={0.5} />
      <Node pos={c2} color={C.mcp} title="client 2" w={1.15} h={0.5} />
      <Wire a={[llm[0] + 0.5, llm[1], 0]} b={[c1[0] - 0.58, c1[1], 0]} color="#94a3b8" />
      <Wire a={[llm[0] + 0.3, llm[1] - 0.3, 0]} b={[c2[0] - 0.58, c2[1], 0]} color="#94a3b8" />
      {far ? (
        <>
          <mesh position={[3.4, 0, -0.3]}><boxGeometry args={[2.6, 3.2, 0.1]} /><meshStandardMaterial color="#e0f2fe" transparent opacity={0.6} /></mesh>
          <Label position={[3.4, 1.9, 0]} size={0.15} color="#0369a1">remote servers (internet)</Label>
        </>
      ) : (
        <>
          <mesh position={[0, 0, -0.35]}><boxGeometry args={[7.8, 4.1, 0.05]} /><meshStandardMaterial color="#f1f5f9" transparent opacity={0.7} /></mesh>
          <Label position={[1.6, 1.9, 0]} size={0.15} color={C.soft}>same computer: server runs as a child process</Label>
        </>
      )}
      <Node pos={s1} color={C.tool} title="Weather server" sub="MCP server" w={1.75} h={0.62} />
      <Node pos={s2} color={C.tool} title="Calendar server" sub="MCP server" w={1.75} h={0.62} />
      {[[c1, s1], [c2, s2]].map(([a, b], i) => (
        <group key={i}>
          <Wire a={[a[0] + 0.58, a[1], 0]} b={[b[0] - 0.88, b[1], 0]} color={C.mcp} width={3} dashed={far} />
          <Msg a={[a[0] + 0.6, a[1], 0]} b={[b[0] - 0.9, b[1], 0]} p={pulse(i * 0.9)} text="JSON-RPC" color={C.mcp} />
        </group>
      ))}
      <Label position={[far ? 0.9 : 0.05, -1.65, 0]} size={0.15} color="#6d28d9">{far ? 'transport: Streamable HTTP (HTTPS POST + optional SSE stream)' : 'transport: stdio (messages over stdin / stdout)'}</Label>
      <Label position={[0, -2.2, 0]} size={0.14} color={C.soft}>one client per server · every message is JSON-RPC 2.0</Label>
    </group>
  );
}
export function RolesMovie() {
  const [tr, setTr] = useState<'stdio' | 'http'>('stdio');
  return (
    <Movie3D duration={8} loop camera={[0, 0.1, 9.6]} caption={() => (tr === 'stdio' ? 'Local server: the host starts it and talks over stdin/stdout' : 'Remote server: the client talks to a URL over HTTPS')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Transport">
          <button type="button" aria-pressed={tr === 'stdio'} onClick={() => setTr('stdio')}>Local (stdio)</button>
          <button type="button" aria-pressed={tr === 'http'} onClick={() => setTr('http')}>Remote (HTTP)</button>
        </div>
      }>
      <RolesScene transport={tr} />
    </Movie3D>
  );
}

/* ---------- 5. the handshake, as a sequence diagram ---------- */
export const HANDSHAKE: { dir: 1 | -1; text: string; note: string }[] = [
  { dir: 1, text: 'initialize {protocolVersion, capabilities, clientInfo}', note: 'client: "here is my version and what I support"' },
  { dir: -1, text: 'result {protocolVersion, capabilities: tools, resources, prompts}', note: 'server: "I speak this version and offer these"' },
  { dir: 1, text: 'notifications/initialized', note: 'client: "ready" (a notification gets no reply)' },
  { dir: 1, text: 'tools/list', note: 'client asks what tools exist' },
  { dir: -1, text: 'result {tools: [get_forecast, get_alerts]}', note: 'name + description + inputSchema for each' },
];
function HandshakeScene() {
  const t = useSceneTime();
  const xc = -3.2, xs = 3.2;
  const shown = HANDSHAKE.filter((_, i) => t > 0.6 + i * 1.6).length;
  return (
    <group>
      <Node pos={[xc, 2.0, 0]} color={C.mcp} title="MCP client" w={1.7} h={0.5} />
      <Node pos={[xs, 2.0, 0]} color={C.tool} title="Weather server" w={1.9} h={0.5} />
      <Wire a={[xc, 1.7, 0]} b={[xc, -2.35, 0]} color="#cbd5e1" width={2} dashed />
      <Wire a={[xs, 1.7, 0]} b={[xs, -2.35, 0]} color="#cbd5e1" width={2} dashed />
      {HANDSHAKE.map((m, i) => {
        const y = 1.3 - i * 0.78;
        const p = ease(seg(t, 0.6 + i * 1.6, 1.6 + i * 1.6));
        if (p <= 0) return null;
        const from = m.dir === 1 ? xc : xs, to = m.dir === 1 ? xs : xc;
        const x = lerp(from, to, p);
        const col = m.dir === 1 ? C.mcp : '#0f766e';
        return (
          <group key={i}>
            <Wire a={[from, y, 0]} b={[x, y, 0]} color={col} width={3} />
            <mesh position={[x, y, 0]} rotation={[0, 0, m.dir === 1 ? -Math.PI / 2 : Math.PI / 2]}><coneGeometry args={[0.08, 0.2, 14]} /><meshStandardMaterial color={col} /></mesh>
            <Label position={[0, y + 0.17, 0]} size={0.13} color={col}>{`${i + 1}. ${m.text}`}</Label>
            {p >= 1 && <Label position={[0, y - 0.17, 0]} size={0.115} color={C.soft}>{m.note}</Label>}
          </group>
        );
      })}
      <Label position={[0, -2.38, 0]} size={0.15} color={C.ink}>{`messages so far: ${shown}`}</Label>
    </group>
  );
}
export const HandshakeMovie = () => (
  <Movie3D duration={9} camera={[0, 0.1, 9.6]} caption={(t) => (t < 4 ? 'Before any tool runs, client and server agree on a version and capabilities' : 'Then the client discovers what the server offers')}>
    <HandshakeScene />
  </Movie3D>
);

/* ---------- 6. discovery costs context ---------- */
export const SCHEMA = JSON.stringify({ name: 'get_forecast', description: 'Get the weather forecast for a city for the next N days.', inputSchema: { type: 'object', properties: { city: { type: 'string', description: 'City name, e.g. Paris' }, days: { type: 'integer', minimum: 1, maximum: 7 } }, required: ['city'] } });
/** rough rule of thumb used throughout the site: 1 token ≈ 4 characters of English/JSON */
export const tokensOf = (s: string) => Math.round(s.length / 4);
export const TOKENS_PER_TOOL = tokensOf(SCHEMA);
function DiscoveryScene({ tools, windowK }: { tools: number; windowK: number }) {
  const used = tools * TOKENS_PER_TOOL;
  const cap = windowK * 1000;
  const frac = Math.min(1, used / cap);
  const cols = 10;
  return (
    <group>
      <Label position={[0, 2.15, 0]} size={0.15} color={C.ink}>{`each tool description ≈ ${TOKENS_PER_TOOL} tokens, sent to the model on every request`}</Label>
      {Array.from({ length: tools }, (_, i) => (
        <group key={i} position={[-4.1 + (i % cols) * 0.9, 1.55 - Math.floor(i / cols) * 0.42, 0]}>
          <RoundedBox args={[0.8, 0.32, 0.1]} radius={0.05}><meshStandardMaterial color={i < 2 ? C.tool : '#7dd3fc'} /></RoundedBox>
          <Label position={[0, 0, 0.07]} size={0.1} color={C.ink}>{i < 2 ? ['get_forecast', 'get_alerts'][i] : `tool_${i + 1}`}</Label>
        </group>
      ))}
      <Label position={[-4.6, -1.15, 0]} size={0.15} color={C.ink} anchorX="left">{`context window: ${windowK}k tokens`}</Label>
      <mesh position={[0, -1.6, 0]}><boxGeometry args={[9, 0.42, 0.12]} /><meshStandardMaterial color="#f1f5f9" /></mesh>
      <mesh position={[-4.5 + (9 * frac) / 2, -1.6, 0.05]}><boxGeometry args={[Math.max(0.02, 9 * frac), 0.42, 0.12]} /><meshStandardMaterial color={frac > 0.25 ? C.bad : C.mcp} /></mesh>
      <Label position={[0, -2.15, 0]} size={0.17} color={frac > 0.25 ? '#b91c1c' : '#6d28d9'}>
        {`${tools} tools × ${TOKENS_PER_TOOL} = ${used.toLocaleString()} tokens = ${(frac * 100).toFixed(1)}% of the window, before the user says a word`}
      </Label>
    </group>
  );
}
export function DiscoveryMovie() {
  const [tools, setTools] = useState(8);
  const [w, setW] = useState(32);
  return (
    <Movie3D duration={1} camera={[0, 0.1, 9.6]} caption={() => 'Connected tools are listed in the prompt; more tools = more tokens and harder choices'}
      controls={
        <>
          <label className="m3d-range">Tools connected <b>{tools}</b><input type="range" min={1} max={60} value={tools} onChange={(e) => setTools(Number(e.target.value))} /></label>
          <div className="lsn-pills" role="group" aria-label="Context window">
            {[8, 32, 128].map((k) => <button key={k} type="button" aria-pressed={w === k} onClick={() => setW(k)}>{k}k window</button>)}
          </div>
        </>
      }>
      <DiscoveryScene tools={tools} windowK={w} />
    </Movie3D>
  );
}

/* ---------- 7. one tool call, hop by hop ---------- */
export const HOPS: { from: number; to: number; text: string }[] = [
  { from: 0, to: 1, text: '"Will it rain in Paris tomorrow?"' },
  { from: 1, to: 2, text: 'tool call: get_forecast {city: "Paris", days: 1}' },
  { from: 2, to: 3, text: 'tools/call (JSON-RPC, id 7)' },
  { from: 3, to: 4, text: 'GET /v1/forecast?city=Paris' },
  { from: 4, to: 3, text: '{"rain": 0.2}' },
  { from: 3, to: 2, text: 'result id 7: "20% chance of rain"' },
  { from: 2, to: 1, text: 'tool result added to the context' },
  { from: 1, to: 0, text: '"Low chance, about 20%."' },
];
const CHAIN = [
  { x: -4.1, title: 'User', color: '#64748b' },
  { x: -2.05, title: 'LLM', color: C.agent },
  { x: 0, title: 'MCP client', color: C.mcp },
  { x: 2.05, title: 'MCP server', color: C.tool },
  { x: 4.1, title: 'Weather API', color: C.api },
];
function CallScene() {
  const t = useSceneTime();
  const hop = Math.min(HOPS.length - 1, Math.floor(seg(t, 0.4, 0.4 + HOPS.length * 1.3) * HOPS.length));
  const p = (((t - 0.4) / 1.3) % 1 + 1) % 1;
  const finished = t >= 0.4 + HOPS.length * 1.3;
  const h = HOPS[hop];
  return (
    <group>
      {CHAIN.map((c, i) => <Node key={i} pos={[c.x, 0.9, 0]} color={c.color} title={c.title} w={1.65} h={0.6} glow={!finished && (i === h.from || i === h.to)} />)}
      {CHAIN.slice(1).map((c, i) => <Wire key={i} a={[CHAIN[i].x + 0.83, 0.9, 0]} b={[c.x - 0.83, 0.9, 0]} color="#cbd5e1" />)}
      {!finished && <Msg a={[CHAIN[h.from].x, 1.5, 0]} b={[CHAIN[h.to].x, 1.5, 0]} p={p} text={h.from < h.to ? '→' : '←'} color={h.from < h.to ? C.mcp : '#0f766e'} />}
      {HOPS.slice(0, finished ? HOPS.length : hop + 1).map((m, i) => (
        <Label key={i} position={[-4.7, -0.05 - i * 0.29, 0]} size={0.135} color={i === hop && !finished ? C.ink : C.soft} anchorX="left">{`${i + 1}. ${CHAIN[m.from].title} → ${CHAIN[m.to].title}: ${m.text}`}</Label>
      ))}
      <Label position={[0, 2.2, 0]} size={0.15} color="#b45309">the model never touches the network: it only writes the call</Label>
    </group>
  );
}
export const CallMovie = () => (
  <Movie3D duration={11.2} camera={[0, 0.1, 9.6]} caption={(t) => (t < 3 ? 'The LLM decides a tool is needed and writes the call' : t < 7.5 ? 'Client and server carry it; the server calls the real API' : 'The result comes back into the context and the LLM answers')}>
    <CallScene />
  </Movie3D>
);

/* ---------- 8. the three server primitives ---------- */
export const PRIMS = {
  tools: { who: 'the MODEL decides', ex: 'get_forecast(city)', method: 'tools/list · tools/call', color: '#0ea5e9', whoX: -2.6 },
  resources: { who: 'the APP decides what to attach', ex: 'file://itinerary.pdf', method: 'resources/list · resources/read', color: '#10b981', whoX: 0 },
  prompts: { who: 'the USER picks it (e.g. a slash command)', ex: '/plan-weekend {city}', method: 'prompts/list · prompts/get', color: '#f59e0b', whoX: 2.6 },
} as const;
export type Prim = keyof typeof PRIMS;
function PrimScene({ kind }: { kind: Prim }) {
  const sel = PRIMS[kind];
  const ctl: { k: Prim; title: string; x: number }[] = [
    { k: 'tools', title: 'LLM', x: -2.6 }, { k: 'resources', title: 'Host app', x: 0 }, { k: 'prompts', title: 'User', x: 2.6 },
  ];
  return (
    <group>
      {ctl.map((c) => <Node key={c.k} pos={[c.x, 1.65, 0]} color={c.k === kind ? PRIMS[c.k].color : '#cbd5e1'} title={c.title} w={1.5} h={0.5} dim={c.k !== kind} />)}
      <mesh position={[0, -0.75, -0.2]}><boxGeometry args={[8.6, 2.0, 0.1]} /><meshStandardMaterial color="#f8fafc" /></mesh>
      <Label position={[0, 0.08, 0]} size={0.15} color={C.soft}>one MCP server can expose all three</Label>
      {(Object.keys(PRIMS) as Prim[]).map((k, i) => (
        <Node key={k} pos={[-2.6 + i * 2.6, -0.75, 0]} color={PRIMS[k].color} title={k} sub={PRIMS[k].ex} w={2.3} h={0.85} dim={k !== kind} glow={k === kind} />
      ))}
      <Wire a={[sel.whoX, 1.38, 0]} b={[sel.whoX, -0.3, 0]} color={sel.color} width={4} />
      <Label position={[0, -2.05, 0]} size={0.17} color={C.ink}>{`${kind}: ${sel.who} · methods: ${sel.method}`}</Label>
    </group>
  );
}
export function PrimMovie() {
  const [k, setK] = useState<Prim>('tools');
  return (
    <Movie3D duration={1} camera={[0, 0.1, 9.6]} caption={() => 'Three things a server offers, and who is in control of each'}
      controls={
        <div className="lsn-pills" role="group" aria-label="Primitive">
          {(Object.keys(PRIMS) as Prim[]).map((p) => <button key={p} type="button" aria-pressed={k === p} onClick={() => setK(p)}>{p}</button>)}
        </div>
      }>
      <PrimScene kind={k} />
    </Movie3D>
  );
}

/* ---------- 9. wrapping an agent as a tool breaks ---------- */
export const TOOL_TIMEOUT_S = 30;
export const HOTEL_JOB_S = 95;
function AgentAsToolScene() {
  const t = useSceneTime();
  const sim = Math.min(HOTEL_JOB_S, seg(t, 0.8, 7.5) * HOTEL_JOB_S);
  const timedOut = sim > TOOL_TIMEOUT_S;
  const ask = sim > 18;
  return (
    <group>
      <Node pos={[-3.3, 1.3, 0]} color={C.agent} title="Trip planner agent" w={2.2} h={0.6} />
      <Node pos={[3.3, 1.3, 0]} color={C.a2a} title="Partner hotel agent" sub="another company's agent" w={2.4} h={0.7} />
      <Wire a={[-2.2, 1.3, 0]} b={[2.1, 1.3, 0]} color={timedOut ? C.bad : C.mcp} width={3} dashed={timedOut} />
      <Label position={[0, 1.55, 0]} size={0.14} color={C.mcp}>called as a tool: book_hotel(city, dates)</Label>
      <Label position={[-4.6, 0.35, 0]} size={0.15} color={C.ink} anchorX="left">{`hotel agent working: ${sim.toFixed(0)} s of ~${HOTEL_JOB_S} s (search, compare, hold a room)`}</Label>
      <mesh position={[0, -0.15, 0]}><boxGeometry args={[9, 0.26, 0.1]} /><meshStandardMaterial color="#f1f5f9" /></mesh>
      <mesh position={[-4.5 + (9 * sim) / HOTEL_JOB_S / 2, -0.15, 0.04]}><boxGeometry args={[Math.max(0.02, (9 * sim) / HOTEL_JOB_S), 0.26, 0.1]} /><meshStandardMaterial color={timedOut ? C.bad : C.a2a} /></mesh>
      <mesh position={[-4.5 + (9 * TOOL_TIMEOUT_S) / HOTEL_JOB_S, -0.15, 0.1]}><boxGeometry args={[0.04, 0.6, 0.05]} /><meshStandardMaterial color={C.bad} /></mesh>
      <Label position={[-4.5 + (9 * TOOL_TIMEOUT_S) / HOTEL_JOB_S, -0.6, 0]} size={0.13} color={C.bad}>{`typical tool timeout ${TOOL_TIMEOUT_S} s`}</Label>
      {ask && <Label position={[3.3, 0.55, 0]} size={0.14} color="#b45309">{'hotel agent needs to ask: "max price per night?"'}</Label>}
      <Label position={[-4.6, -1.15, 0]} size={0.14} color={ask ? '#b91c1c' : C.soft} anchorX="left">✕ a tool call cannot ask a question back mid-way</Label>
      <Label position={[-4.6, -1.5, 0]} size={0.14} color={sim > 10 ? '#b91c1c' : C.soft} anchorX="left">✕ no progress updates while it works</Label>
      <Label position={[-4.6, -1.85, 0]} size={0.14} color={timedOut ? '#b91c1c' : C.soft} anchorX="left">✕ long jobs time out; the work is lost</Label>
      <Label position={[-4.6, -2.2, 0]} size={0.14} color={t > 6 ? '#b91c1c' : C.soft} anchorX="left">✕ the other company must expose its internals as rigid functions</Label>
    </group>
  );
}
export const AgentAsToolMovie = () => (
  <Movie3D duration={8} camera={[0, 0.1, 9.6]} caption={(t) => (t < 3 ? 'Now the other side is not a function: it is an agent that thinks for a while' : 'Squeezing an agent into a tool call breaks in four ways')}>
    <AgentAsToolScene />
  </Movie3D>
);

/* ---------- 10. A2A: agent card + task lifecycle ---------- */
export const TASK_STATES = ['submitted', 'working', 'input-required', 'working', 'completed'] as const;
export const A2A_MSGS = [
  { t: 0.6, dir: 1, text: 'GET /.well-known/agent-card.json' },
  { t: 1.7, dir: -1, text: 'agent card: name, skills [search_hotels, book_hotel], url, auth' },
  { t: 3.1, dir: 1, text: 'message/send: "Book 2 nights in Paris, 12-14 June"' },
  { t: 4.3, dir: -1, text: 'task 42: working …' },
  { t: 5.5, dir: -1, text: 'task 42: input-required "max price per night?"' },
  { t: 6.9, dir: 1, text: 'message/send (task 42): "under €180"' },
  { t: 8.2, dir: -1, text: 'task 42: completed + artifact: booking HX-2291' },
];
function A2aScene() {
  const t = useSceneTime();
  const xa = -3.4, xb = 3.4;
  const stateIdx = t < 3.1 ? -1 : t < 4.3 ? 0 : t < 5.5 ? 1 : t < 6.9 ? 2 : t < 8.2 ? 3 : 4;
  return (
    <group>
      <Node pos={[xa, 2.0, 0]} color={C.agent} title="Trip planner (client agent)" w={2.6} h={0.5} />
      <Node pos={[xb, 2.0, 0]} color={C.a2a} title="Hotel agent (remote agent)" w={2.6} h={0.5} />
      <Wire a={[xa, 1.7, 0]} b={[xa, -1.5, 0]} color="#cbd5e1" dashed />
      <Wire a={[xb, 1.7, 0]} b={[xb, -1.5, 0]} color="#cbd5e1" dashed />
      {A2A_MSGS.map((m, i) => {
        const p = ease(seg(t, m.t, m.t + 0.9));
        if (p <= 0) return null;
        const y = 1.35 - i * 0.42;
        const from = m.dir === 1 ? xa : xb, to = m.dir === 1 ? xb : xa;
        const col = m.dir === 1 ? C.agent : C.a2a;
        return (
          <group key={i}>
            <Wire a={[from, y, 0]} b={[lerp(from, to, p), y, 0]} color={col} width={2.5} />
            <Label position={[0, y + 0.13, 0]} size={0.12} color={col}>{m.text}</Label>
          </group>
        );
      })}
      {TASK_STATES.map((s, i) => {
        const on = i === stateIdx, past = i < stateIdx;
        const col = s === 'input-required' ? '#f59e0b' : s === 'completed' ? '#16a34a' : C.a2a;
        return (
          <group key={i} position={[-3.6 + i * 1.8, -2.05, 0]}>
            <RoundedBox args={[1.6, 0.42, 0.12]} radius={0.08}><meshStandardMaterial color={on ? col : past ? '#d1fae5' : '#f1f5f9'} /></RoundedBox>
            <Label position={[0, 0, 0.08]} size={0.12} color={on ? '#ffffff' : C.ink}>{s}</Label>
          </group>
        );
      })}
      <Label position={[0, -1.65, 0]} size={0.13} color={C.soft}>task state</Label>
    </group>
  );
}
export const A2aMovie = () => (
  <Movie3D duration={9.6} camera={[0, 0.1, 9.6]} caption={(t) => (t < 3 ? 'Discovery: read the remote agent\'s public card' : t < 6.8 ? 'Send a task; the remote agent can pause and ask for input' : 'It finishes and returns an artifact: the booking')}>
    <A2aScene />
  </Movie3D>
);

/* ---------- 11 + recap. which one do I use? ---------- */
export const CASES = [
  { q: 'My own code needs today\'s weather', pick: 0, why: 'Fixed, known call from your own program: just call the API.' },
  { q: 'Let any AI assistant use our weather data', pick: 1, why: 'Wrap the API once as an MCP server; every MCP host can use it.' },
  { q: 'Book a hotel through a partner\'s agent', pick: 2, why: 'The other side is an agent with its own reasoning and long tasks: A2A.' },
];
const LANES = [
  { name: 'API', other: 'an endpoint', discover: 'read the docs', state: 'one request, one response', color: C.api },
  { name: 'MCP', other: 'a tool / data source', discover: 'tools/list at runtime', state: 'a session per server', color: C.mcp },
  { name: 'A2A', other: 'another agent', discover: 'its agent card', state: 'long-running tasks with states', color: C.a2a },
];
function CompareScene({ pick }: { pick: number }) {
  return (
    <group>
      {['', 'what is on the other side', 'how you find out what it can do', 'what a conversation looks like'].map((h, i) => (
        i > 0 ? <Label key={i} position={[-2.1 + (i - 1) * 2.75, 2.0, 0]} size={0.13} color={C.soft}>{h}</Label> : null
      ))}
      {LANES.map((l, i) => {
        const on = pick < 0 || i === pick;
        const y = 1.25 - i * 1.15;
        return (
          <group key={i}>
            <Node pos={[-4.0, y, 0]} color={l.color} title={l.name} w={1.1} h={0.75} dim={!on} glow={pick === i} />
            {[l.other, l.discover, l.state].map((v, j) => (
              <group key={j} position={[-2.1 + j * 2.75, y, 0]}>
                <RoundedBox args={[2.55, 0.75, 0.12]} radius={0.08}><meshStandardMaterial color={on ? '#ffffff' : '#f1f5f9'} /></RoundedBox>
                <Label position={[0, 0, 0.08]} size={0.14} color={on ? C.ink : '#94a3b8'} maxWidth={2.3}>{v}</Label>
              </group>
            ))}
          </group>
        );
      })}
      {pick >= 0 && <Label position={[0, -2.15, 0]} size={0.16} color={LANES[pick].color}>{CASES[pick].why}</Label>}
      {pick < 0 && <Label position={[0, -2.15, 0]} size={0.16} color={C.ink}>They stack: an A2A agent can use MCP tools, and an MCP server often calls a plain API inside</Label>}
    </group>
  );
}
export function CompareMovie({ withCases = true }: { withCases?: boolean }) {
  const [c, setC] = useState(withCases ? 0 : -1);
  return (
    <Movie3D duration={1} camera={[0, 0.1, 9.6]} caption={() => (c >= 0 ? `"${CASES[c].q}" → ${LANES[CASES[c].pick].name}` : 'API, MCP and A2A answer different questions')}
      controls={withCases ? (
        <div className="lsn-pills" role="group" aria-label="Situation">
          {CASES.map((k, i) => <button key={i} type="button" aria-pressed={c === i} onClick={() => setC(i)}>{k.q}</button>)}
          <button type="button" aria-pressed={c === -1} onClick={() => setC(-1)}>All three</button>
        </div>
      ) : undefined}>
      <CompareScene pick={c} />
    </Movie3D>
  );
}
