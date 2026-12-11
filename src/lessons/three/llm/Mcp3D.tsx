/**
 * Why MCP exists, animated: 5 agent apps and 6 tools wired with custom glue (every app × every tool = 30
 * integrations, a tangle of lines), then the tangle collapses into a standard: each app speaks MCP once as a
 * client, each tool is wrapped once as an MCP server (5 + 6 = 11). Then one client discovers a server's tools
 * (tools/list) and calls one (tools/call).
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../mech';
import { Halo } from '../fx';
import { AGENT_NAMES, integrations, TOOL_NAMES } from './McpA2aScenes';

const N = AGENT_NAMES.length, M = TOOL_NAMES.length;
const DURATION = 13;
const agentPos = (i: number): Vec3 => [-4.1, 1.95 - i * 0.92, 0];
const toolPos = (j: number): Vec3 => [4.1, 2.1 - j * 0.85, 0];
const HUB: Vec3 = [0, -0.05, 0];
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

function Chip({ pos, text, color, glow = 0, tag }: { pos: Vec3; text: string; color: string; glow?: number; tag?: string }) {
  return (
    <group position={pos}>
      <RoundedBox args={[1.6, 0.5, 0.2]} radius={0.12}><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.1 + glow * 0.5} /></RoundedBox>
      {glow > 0.05 && <Halo position={[0, 0, -0.15]} size={1.4} color={color} strength={glow} />}
      <Label position={[0, 0, 0.14]} size={0.12} color="#ffffff">{text}</Label>
      {tag && <Label position={[0, -0.4, 0]} size={0.1} color="#475569">{tag}</Label>}
    </group>
  );
}

function Scene() {
  const t = useSceneTime();
  const tangle = ease(seg(t, 0.3, 2.6));
  const collapse = ease(seg(t, 4.2, 6.2));
  const discover = seg(t, 7.2, 9.6);
  const call = seg(t, 9.8, 12.2);
  const custom = Math.round(integrations(N, M, 'custom') * tangle);
  return (
    <group>
      {AGENT_NAMES.map((a, i) => <Chip key={a} pos={agentPos(i)} text={a} color="#6366f1" glow={i === 0 && (discover > 0 || call > 0) ? 1 : 0} tag={collapse > 0.5 ? 'MCP client' : undefined} />)}
      {TOOL_NAMES.map((n, j) => <Chip key={n} pos={toolPos(j)} text={n} color="#f59e0b" glow={j === 0 && call > 0.3 && call < 0.8 ? 1 : 0} tag={collapse > 0.5 ? 'MCP server' : undefined} />)}

      {/* custom glue: every app to every tool, fading as the standard arrives */}
      {tangle > 0 && collapse < 1 && AGENT_NAMES.map((_, i) => TOOL_NAMES.map((__, j) => {
        const k = i * M + j;
        if (k >= custom) return null;
        return <Line key={`${i}-${j}`} points={[[agentPos(i)[0] + 0.8, agentPos(i)[1], 0], [toolPos(j)[0] - 0.8, toolPos(j)[1], 0]]} color="#ef4444" lineWidth={1.2} transparent opacity={0.55 * (1 - collapse)} />;
      }))}
      {/* the standard: each side connects once to the protocol */}
      {collapse > 0 && (
        <group>
          <group position={HUB} scale={collapse}>
            <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.75, 0.75, 0.25, 48]} /><meshStandardMaterial color="#0f172a" emissive="#22c55e" emissiveIntensity={0.25} /></mesh>
            <Label position={[0, 0.08, 0.2]} size={0.2} color="#ffffff">MCP</Label>
            <Label position={[0, -0.24, 0.2]} size={0.11} color="#dcfce7">one shared protocol</Label>
          </group>
          {AGENT_NAMES.map((_, i) => <Line key={`a${i}`} points={[[agentPos(i)[0] + 0.8, agentPos(i)[1], 0], mix([agentPos(i)[0] + 0.8, agentPos(i)[1], 0], [HUB[0] - 0.7, HUB[1], 0], collapse)]} color="#22c55e" lineWidth={2} />)}
          {TOOL_NAMES.map((_, j) => <Line key={`t${j}`} points={[[toolPos(j)[0] - 0.8, toolPos(j)[1], 0], mix([toolPos(j)[0] - 0.8, toolPos(j)[1], 0], [HUB[0] + 0.7, HUB[1], 0], collapse)]} color="#22c55e" lineWidth={2} />)}
        </group>
      )}

      {/* counter */}
      <group position={[0, 2.55, 0]}>
        <Label position={[0, 0, 0]} size={0.17} color={collapse > 0.5 ? '#15803d' : '#b91c1c'}>{collapse > 0.5 ? `${N} + ${M} = ${integrations(N, M, 'mcp')} integrations with MCP` : `${N} apps × ${M} tools = ${custom} custom integrations`}</Label>
      </group>

      {/* discovery and call messages between the first app and the first tool */}
      {discover > 0 && call <= 0 && (
        <group position={[0, -2.85, 0]} scale={ease(seg(t, 7.2, 7.6))}>
          <RoundedBox args={[7.6, 0.5, 0.05]} radius={0.12}><meshStandardMaterial color="#eef2ff" /></RoundedBox>
          <Label position={[0, 0, 0.05]} size={0.115} color="#3730a3">{discover < 0.5 ? 'Trip planner → tools/list → Weather server' : 'Weather server → [{ name: "get_forecast", inputSchema: { city, days } }]'}</Label>
        </group>
      )}
      {call > 0 && (
        <group position={[0, -2.85, 0]} scale={ease(seg(t, 9.8, 10.2))}>
          <RoundedBox args={[7.6, 0.5, 0.05]} radius={0.12}><meshStandardMaterial color={call < 0.55 ? '#fffbeb' : '#ecfdf5'} /></RoundedBox>
          <Label position={[0, 0, 0.05]} size={0.115} color={call < 0.55 ? '#92400e' : '#065f46'}>{call < 0.55 ? 'tools/call get_forecast { city: "Paris", days: 3 }' : 'result → { "forecast": ["sun", "rain", "sun"] } → back to the model'}</Label>
        </group>
      )}
    </group>
  );
}

export default function Mcp3D() {
  const caption = useMemo(() => (t: number) => (t < 4.2 ? 'Without a standard, every app needs custom glue for every tool' : t < 7.2 ? 'MCP: each app becomes a client once, each tool a server once' : t < 9.8 ? 'Discovery: the client asks the server which tools it offers' : 'Call: the client invokes a tool with JSON arguments and gets the result'), []);
  return (
    <Movie3D duration={DURATION} camera={[0, 0.1, 10]} caption={caption} fit={5.5}>
      <Scene />
    </Movie3D>
  );
}
