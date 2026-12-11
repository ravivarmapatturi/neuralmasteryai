/**
 * One tool call, animated end to end on the lesson's example (check_hotel):
 * user question → model emits a structured call (JSON) → harness validates it against the schema →
 * tool runs → result comes back → model writes the answer. Every card shows the real payload.
 */
import { RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../mech';
import { FlowArrow, Halo, PulseRing } from '../fx';
import { C } from './AgentLoopLlmScenes';

const P = { user: [-3.2, 1.6, 0] as Vec3, model: [-2.3, 0, 0] as Vec3, harness: [0.6, 0, 0] as Vec3, tool: [3.6, 0, 0] as Vec3 };
const T = { ask: [0, 1.4], call: [1.4, 3.6], check: [3.6, 5], run: [5, 6.6], back: [6.6, 8.6], answer: [8.6, 10.4] } as const;
const DURATION = 11;
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

function Node({ pos, color, title, sub, glow }: { pos: Vec3; color: string; title: string; sub: string; glow: number }) {
  return (
    <group position={pos}>
      <RoundedBox args={[1.7, 1.05, 0.34]} radius={0.16}><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.12 + glow * 0.5} /></RoundedBox>
      {glow > 0.05 && <Halo position={[0, 0, -0.25]} size={2.2} color={color} strength={glow} />}
      <Label position={[0, 0, 0.22]} size={0.18} color="#ffffff">{title}</Label>
      <Label position={[0, -0.78, 0]} size={0.12} color={C.soft}>{sub}</Label>
    </group>
  );
}

function Card({ pos, w, color, bg, text, scale = 1 }: { pos: Vec3; w: number; color: string; bg: string; text: string; scale?: number }) {
  if (scale <= 0.01) return null;
  return (
    <group position={pos} scale={scale}>
      <RoundedBox args={[w, 0.5, 0.05]} radius={0.1}><meshStandardMaterial color={bg} /></RoundedBox>
      <mesh position={[-w / 2 + 0.05, 0, 0.03]}><boxGeometry args={[0.06, 0.44, 0.02]} /><meshStandardMaterial color={color} /></mesh>
      <Label position={[0, 0, 0.05]} size={0.12} color={color}>{text}</Label>
    </group>
  );
}

function Scene() {
  const t = useSceneTime();
  const live = (a: readonly number[]) => (t >= a[0] && t < a[1] ? 1 : 0);
  const callU = ease(seg(t, T.call[0] + 0.6, T.call[1]));
  const runU = ease(seg(t, T.run[0], T.run[0] + 0.9));
  const backU = ease(seg(t, T.back[0], T.back[1] - 0.4));
  const valid = seg(t, T.check[0] + 0.5, T.check[0] + 0.9);
  return (
    <group>
      <Node pos={P.model} color={C.model} title="LLM" sub="decides & writes" glow={live(T.call) || live(T.answer) ? 1 : 0} />
      <Node pos={P.harness} color={C.harness} title="Harness" sub="validates & runs" glow={live(T.check) ? 1 : 0} />
      <Node pos={P.tool} color={C.tool} title="check_hotel" sub="hotel price API" glow={live(T.run) ? 1 : 0} />
      <FlowArrow start={[P.model[0] + 0.9, P.model[1] + 0.2, 0]} end={[P.harness[0] - 0.9, P.harness[1] + 0.2, 0]} color="#94a3b8" glow={C.model} progress={callU} active={live(T.call) === 1} />
      <FlowArrow start={[P.harness[0] + 0.9, P.harness[1] + 0.2, 0]} end={[P.tool[0] - 0.9, P.tool[1] + 0.2, 0]} color="#94a3b8" glow={C.harness} progress={runU} active={live(T.run) === 1} />
      <FlowArrow start={[P.tool[0] - 0.9, P.tool[1] - 0.25, 0]} end={[P.model[0] + 0.9, P.model[1] - 0.25, 0]} bend={-0.6} color="#94a3b8" glow={C.tool} progress={backU} active={live(T.back) === 1} />

      {/* the user's question */}
      <Card pos={P.user} w={3.6} color="#1d4ed8" bg="#eff6ff" text='user: "Price of Hotel B for 3 nights?"' scale={ease(seg(t, 0, 0.6))} />
      {/* the structured call, travelling model → harness → tool */}
      <Card pos={mix(mix([P.model[0], 1.15, 0.2], [P.harness[0], 1.15, 0.2], callU), [P.tool[0], 1.15, 0.2], runU)} w={4.3} color="#4338ca" bg="#eef2ff"
        text={'{"name":"check_hotel","arguments":{"hotel":"Hotel B","nights":3}}'} scale={ease(seg(t, T.call[0], T.call[0] + 0.5)) * (1 - seg(t, T.back[0], T.back[0] + 0.3))} />
      {/* schema check */}
      {t >= T.check[0] && t < T.back[0] && (
        <group position={[P.harness[0], -1.12, 0]}>
          <Label position={[0, 0, 0]} size={0.12} color={valid > 0.5 ? C.ok : C.soft}>{valid > 0.5 ? 'schema ✓ hotel: string · nights: integer 1–14' : 'checking against the schema…'}</Label>
        </group>
      )}
      {/* the result, travelling tool → model */}
      <Card pos={mix([P.tool[0], -1.3, 0.2], [P.model[0], -1.3, 0.2], backU)} w={3.2} color="#92400e" bg="#fffbeb" text='result: {"per_night":105,"total":315}' scale={ease(seg(t, T.back[0], T.back[0] + 0.4)) * (1 - seg(t, T.answer[0] + 0.6, T.answer[0] + 1))} />
      {t > T.run[0] + 0.4 && t < T.back[0] && <PulseRing position={P.tool} color={C.tool} radius={1.1} active />}
      {/* the final answer */}
      <Card pos={[-0.9, -2.35, 0]} w={4.4} color="#065f46" bg="#ecfdf5" text='"Hotel B is $105 a night, $315 for 3 nights."' scale={ease(seg(t, T.answer[0] + 0.6, T.answer[0] + 1.2))} />
    </group>
  );
}

const CAPTIONS: [number, string][] = [
  [T.ask[0], 'The user asks a question the model cannot answer from memory'],
  [T.call[0], 'The model replies with a structured tool call, not text'],
  [T.check[0], 'The harness validates the call against the tool schema'],
  [T.run[0], 'The harness runs the real function (the model never does)'],
  [T.back[0], 'The result goes back to the model as a tool message'],
  [T.answer[0], 'The model writes the final answer from the result'],
];

export default function ToolCall3D() {
  const caption = useMemo(() => (t: number) => [...CAPTIONS].reverse().find(([s]) => t >= s)?.[1] ?? '', []);
  return (
    <Movie3D duration={DURATION} camera={[0, 0.2, 9.8]} caption={caption} fit={5.4}>
      <Scene />
    </Movie3D>
  );
}
