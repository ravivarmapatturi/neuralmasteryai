/**
 * ReAct animated on the lesson's real run (REACT): each turn the model writes a Thought and an Action,
 * the action flies to the matching tool, the tool lights up, and the Observation flies back into the
 * growing trace. A bar per model call shows the input growing, because every call re-reads the whole trace.
 */
import { RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../mech';
import { FlowArrow, Halo } from '../fx';
import { QUESTION, REACT } from './ReactScenes';
import { C } from './AgentLoopLlmScenes';

/* turns: [{ thought, action?, obs? }] from the run's steps */
const TURNS = (() => {
  const out: { thought: string; action: string | null; tool: string | null; obs: string | null; inTok: number }[] = [];
  REACT.steps.forEach((s) => {
    if (s.kind === 'llm') {
      const th = /Thought: ([^\n]*)/.exec(s.text)?.[1] ?? s.text;
      const ac = /Action: ([^\n]*)/.exec(s.text)?.[1] ?? null;
      out.push({ thought: th, action: ac, tool: ac ? ac.split('(')[0] : null, obs: null, inTok: s.inTok });
    } else if (out.length) out[out.length - 1].obs = s.text.replace(/^Observation: /, '');
  });
  return out;
})();
const TOOLS = ['get_order', 'get_stock', 'get_distance'];
const PER = 3.2;
const DURATION = TURNS.length * PER + 1;
const LLM: Vec3 = [0.2, 0.9, 0];
const toolPos = (i: number): Vec3 => [3.7, 1.4 - i * 1.15, 0];
const maxTok = Math.max(...TURNS.map((t) => t.inTok));
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const clip = (s: string, n = 46) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function Row({ y, color, tag, text, show }: { y: number; color: string; tag: string; text: string; show: number }) {
  if (show <= 0) return null;
  return (
    <group position={[-3.15, y, 0]} scale={[1, show, 1]}>
      <RoundedBox args={[3.6, 0.34, 0.04]} radius={0.06}><meshStandardMaterial color="#ffffff" /></RoundedBox>
      <mesh position={[-1.77, 0, 0.03]}><boxGeometry args={[0.06, 0.3, 0.02]} /><meshStandardMaterial color={color} /></mesh>
      <Label position={[-1.66, 0, 0.05]} size={0.105} color={color} anchorX="left">{`${tag} ${clip(text)}`}</Label>
    </group>
  );
}

function Scene() {
  const t = useSceneTime();
  const turn = Math.min(TURNS.length - 1, Math.floor(t / PER));
  const local = t - turn * PER;
  const cur = TURNS[turn];
  const ti = cur.tool ? TOOLS.indexOf(cur.tool) : -1;
  const fly = ease(seg(local, 0.9, 1.6));
  const back = ease(seg(local, 1.9, 2.7));
  // trace rows: each turn adds Thought, Action, Observation
  const rows: { color: string; tag: string; text: string; at: number }[] = [];
  TURNS.forEach((tt, k) => {
    rows.push({ color: '#4338ca', tag: 'Thought:', text: tt.thought, at: k * PER + 0.3 });
    if (tt.action) rows.push({ color: '#b45309', tag: 'Action:', text: tt.action, at: k * PER + 0.8 });
    if (tt.obs) rows.push({ color: '#0f766e', tag: 'Observation:', text: tt.obs, at: k * PER + 2.7 });
  });
  const visible = rows.filter((r) => t >= r.at);
  const first = Math.max(0, visible.length - 9); // keep the latest 9 rows on screen
  return (
    <group>
      {/* trace */}
      <Label position={[-3.15, 2.45, 0]} size={0.14} color={C.ink}>{`Q: ${QUESTION}`}</Label>
      {visible.slice(first).map((r, i) => <Row key={`${first + i}`} y={2.0 - i * 0.42} color={r.color} tag={r.tag} text={r.text} show={ease(seg(t, r.at, r.at + 0.3))} />)}
      <Label position={[-3.15, -2.0, 0]} size={0.11} color={C.soft}>the trace: every new call re-reads all of it</Label>

      {/* model */}
      <group position={LLM}>
        <RoundedBox args={[1.5, 0.95, 0.32]} radius={0.16}><meshStandardMaterial color={C.model} emissive={C.model} emissiveIntensity={local < 0.9 ? 0.6 : 0.15} /></RoundedBox>
        {local < 0.9 && <Halo position={[0, 0, -0.2]} size={2} color={C.model} strength={1} />}
        <Label position={[0, 0, 0.2]} size={0.18} color="#ffffff">LLM</Label>
        <Label position={[0, -0.72, 0]} size={0.11} color={C.soft}>{`call ${turn + 1}: thinks, then picks an action`}</Label>
      </group>

      {/* tools */}
      {TOOLS.map((name, i) => {
        const on = i === ti && local > 1.5 && local < 2.3;
        return (
          <group key={name} position={toolPos(i)}>
            <RoundedBox args={[1.7, 0.7, 0.3]} radius={0.14}><meshStandardMaterial color={C.tool} emissive={C.tool} emissiveIntensity={on ? 0.7 : 0.08} transparent opacity={on || ti < 0 ? 1 : 0.75} /></RoundedBox>
            {on && <Halo position={[0, 0, -0.2]} size={1.6} color={C.tool} strength={1} />}
            <Label position={[0, 0, 0.18]} size={0.14} color="#ffffff">{name}</Label>
          </group>
        );
      })}

      {/* action card out, observation card back */}
      {cur.action && fly > 0 && back < 1 && (
        <group position={mix([LLM[0] + 0.4, LLM[1] - 0.95, 0.2], [toolPos(ti)[0] - 0.4, toolPos(ti)[1] - 0.6, 0.2], fly)} scale={1 - back}>
          <RoundedBox args={[2.5, 0.36, 0.04]} radius={0.08}><meshStandardMaterial color="#fffbeb" /></RoundedBox>
          <Label position={[0, 0, 0.04]} size={0.1} color="#92400e">{clip(cur.action, 34)}</Label>
        </group>
      )}
      {cur.obs && back > 0 && (
        <group position={mix([toolPos(ti)[0] - 0.4, toolPos(ti)[1] - 0.6, 0.2], [-1.3, -1.45, 0.2], back)} scale={1 - seg(local, 2.7, 2.9)}>
          <RoundedBox args={[2.7, 0.36, 0.04]} radius={0.08}><meshStandardMaterial color="#f0fdfa" /></RoundedBox>
          <Label position={[0, 0, 0.04]} size={0.1} color="#0f766e">{clip(cur.obs, 38)}</Label>
        </group>
      )}
      {cur.action && <FlowArrow start={[LLM[0] + 0.8, LLM[1], 0]} end={[toolPos(ti)[0] - 0.9, toolPos(ti)[1], 0]} color="#cbd5e1" glow={C.tool} progress={fly} active={local > 0.9 && local < 1.6} />}

      {/* input tokens per call */}
      <group position={[-0.3, -2.25, 0]}>
        <Label position={[0.9, 0.95, 0]} size={0.12} color={C.ink}>input tokens per LLM call</Label>
        {TURNS.map((tt, k) => {
          const h = (tt.inTok / maxTok) * 0.8 * (t >= k * PER ? 1 : 0);
          return (
            <group key={k} position={[k * 0.62, 0, 0]}>
              {h > 0 && <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.38, h, 0.2]} /><meshStandardMaterial color={k === turn ? C.model : '#c7d2fe'} /></mesh>}
              {h > 0 && <Label position={[0, h + 0.14, 0]} size={0.09} color={C.ink}>{`${tt.inTok}`}</Label>}
              <Label position={[0, -0.16, 0]} size={0.09} color={C.soft}>{`call ${k + 1}`}</Label>
            </group>
          );
        })}
      </group>
    </group>
  );
}

export default function React3D() {
  const caption = useMemo(() => (t: number) => {
    const turn = Math.min(TURNS.length - 1, Math.floor(t / PER));
    const local = t - turn * PER;
    const cur = TURNS[turn];
    if (!cur.action) return 'Final: the model has enough evidence and answers';
    return local < 0.9 ? `Thought ${turn + 1}: the model reasons about what it needs next` : local < 1.9 ? `Action ${turn + 1}: it calls ${cur.tool}` : `Observation ${turn + 1}: the tool's result is appended to the trace`;
  }, []);
  return (
    <Movie3D duration={DURATION} camera={[0, 0.2, 9.8]} caption={caption} fit={5.4}>
      <Scene />
    </Movie3D>
  );
}
