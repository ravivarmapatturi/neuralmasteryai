/**
 * The agent loop as one animated 3D scene, on the lesson's real trip-planning run (TURNS):
 * a state orb travels a ring through Decide (model) → Act (tool) → Observe (result) once per turn,
 * each station shows that turn's real content, the agent's working memory stacks up on the left,
 * and the running total fills a budget bar until the model decides it is done.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../mech';
import { Halo, PulseRing } from '../fx';
import { BUDGET, C, totals, TURNS } from './AgentLoopLlmScenes';

const PER = 3; // seconds per turn
export const LOOP_DURATION = TURNS.length * PER + 1.2;
const R = 1.75, CX = 0.9, CY = 0.05;
// angles measured from +x; decide at top (90°), act at bottom-right (−30°), observe at bottom-left (210°)
const ANG = { decide: Math.PI / 2, act: -Math.PI / 6, observe: (7 * Math.PI) / 6 };
const at = (a: number, r = R): Vec3 => [CX + Math.cos(a) * r, CY + Math.sin(a) * r, 0];

function ring() {
  const pts: Vec3[] = [];
  for (let i = 0; i <= 96; i++) pts.push(at((i / 96) * Math.PI * 2));
  return pts;
}

function Station({ a, color, title, sub, active }: { a: number; color: string; title: string; sub: string; active: number }) {
  const p = at(a);
  return (
    <group position={p}>
      <mesh><cylinderGeometry args={[0.42, 0.42, 0.16, 40]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.15 + active * 0.55} /></mesh>
      {active > 0.05 && <Halo position={[0, 0, -0.1]} size={1.6} color={color} strength={active} />}
      <Label position={[0, 0.02, 0.15]} size={0.15} color="#ffffff">{title}</Label>
      <Label position={[0, -0.62, 0.1]} size={0.12} color={C.soft}>{sub}</Label>
    </group>
  );
}

function Scene() {
  const t = useSceneTime();
  const turn = Math.min(TURNS.length - 1, Math.floor(t / PER));
  const local = t - turn * PER; // 0..PER within a turn
  const T = TURNS[turn];
  // orb travels clockwise: decide (90°) → act (−30°) → observe (−150°) → decide (−270°), one leg per second
  const LEGS = [Math.PI / 2, -Math.PI / 6, (-5 * Math.PI) / 6, (-3 * Math.PI) / 2];
  const leg = Math.min(2, Math.floor(local));
  const u = ease(Math.min(1, local - leg));
  const done = T.done && local > 0.6;
  const orbA = done ? ANG.decide : lerp(LEGS[leg], LEGS[leg + 1], u);
  const orb = at(orbA);
  const near = (a: number) => { const d = Math.abs(Math.atan2(Math.sin(orbA - a), Math.cos(orbA - a))); return Math.max(0, 1 - d / 0.6); };
  const total = totals[turn];
  const over = total > BUDGET;
  const memory = TURNS.slice(0, turn + (local > 2 ? 1 : 0));
  const pts = useMemo(ring, []);
  return (
    <group>
      {/* the loop */}
      <Line points={pts} color="#cbd5e1" lineWidth={2} />
      <Station a={ANG.decide} color={C.model} title="Decide" sub="model picks the next action" active={near(ANG.decide)} />
      <Station a={ANG.act} color={C.tool} title="Act" sub="harness runs the tool" active={near(ANG.act)} />
      <Station a={ANG.observe} color={C.harness} title="Observe" sub="result goes back to the model" active={near(ANG.observe)} />
      <group position={orb}>
        <mesh><sphereGeometry args={[0.16, 28, 28]} /><meshStandardMaterial color={done ? C.ok : '#111827'} emissive={done ? C.ok : '#4f46e5'} emissiveIntensity={0.5} /></mesh>
        <PulseRing position={[0, 0, 0]} color={done ? C.ok : '#6366f1'} radius={0.3} active />
      </group>
      <Label position={[CX, CY + 0.05, 0]} size={0.2} color={C.ink}>{done ? 'goal met → stop' : `turn ${T.call}`}</Label>

      {/* what is happening this turn */}
      <group position={[CX, CY + R + 0.95, 0]}>
        <RoundedBox args={[4.6, 0.62, 0.05]} radius={0.12}><meshStandardMaterial color="#eef2ff" /></RoundedBox>
        <Label position={[0, 0, 0.05]} size={0.15} color="#3730a3">{T.done ? 'model: "I have enough, here is the itinerary (no purchase)"' : `model decides: ${T.action}`}</Label>
      </group>
      {!T.done && local > 1 && (
        <group position={[CX + 2.15, CY - R - 0.55, 0]} scale={ease(seg(local, 1, 1.3))}>
          <RoundedBox args={[3.4, 0.56, 0.05]} radius={0.12}><meshStandardMaterial color="#fffbeb" /></RoundedBox>
          <Label position={[0, 0, 0.05]} size={0.14} color="#92400e">{`result: ${T.obs}`}</Label>
        </group>
      )}

      {/* working memory (the growing context) */}
      <group position={[-3.55, 1.75, 0]}>
        <Label position={[0, 0.45, 0]} size={0.15} color={C.ink}>working memory (context)</Label>
        <RoundedBox args={[2.7, 0.42, 0.04]} radius={0.08} position={[0, 0, 0]}><meshStandardMaterial color="#f1f5f9" /></RoundedBox>
        <Label position={[0, 0, 0.04]} size={0.11} color={C.soft}>goal: 3 nights under $900, don't buy</Label>
        {memory.filter((m) => !m.done).map((m, i) => (
          <group key={i} position={[0, -0.5 - i * 0.48, 0]} scale={i === memory.length - 1 ? ease(seg(local, 2, 2.35)) || 1 : 1}>
            <RoundedBox args={[2.7, 0.4, 0.04]} radius={0.08}><meshStandardMaterial color="#e0f2fe" /></RoundedBox>
            <Label position={[0, 0, 0.04]} size={0.105} color="#075985">{`${m.call}. ${m.obs}`}</Label>
          </group>
        ))}
      </group>

      {/* budget bar */}
      <group position={[-3.55, -2.25, 0]}>
        <Label position={[0, 0.42, 0]} size={0.14} color={C.ink}>{`plan total $${total} / budget $${BUDGET}`}</Label>
        <mesh position={[0, 0, 0]}><boxGeometry args={[2.7, 0.22, 0.05]} /><meshStandardMaterial color="#e5e7eb" /></mesh>
        <mesh position={[-1.35 + (Math.min(total, BUDGET * 1.2) / (BUDGET * 1.2)) * 1.35, 0, 0.03]}><boxGeometry args={[(Math.min(total, BUDGET * 1.2) / (BUDGET * 1.2)) * 2.7, 0.22, 0.05]} /><meshStandardMaterial color={over ? C.bad : C.ok} /></mesh>
        <mesh position={[-1.35 + (BUDGET / (BUDGET * 1.2)) * 2.7, 0, 0.06]}><boxGeometry args={[0.03, 0.4, 0.05]} /><meshStandardMaterial color={C.ink} /></mesh>
      </group>
    </group>
  );
}

export default function AgentLoop3D() {
  const caption = useMemo(() => (t: number) => {
    const turn = Math.min(TURNS.length - 1, Math.floor(t / PER));
    const T = TURNS[turn];
    if (T.done) return 'The model decides the goal is met and stops the loop';
    const local = t - turn * PER;
    return local < 1 ? `Turn ${T.call} · Decide: the model chooses ${T.action}` : local < 2 ? `Turn ${T.call} · Act: the harness runs the tool` : `Turn ${T.call} · Observe: the result is added to the context`;
  }, []);
  return (
    <Movie3D duration={LOOP_DURATION} camera={[0, 0.2, 10]} caption={caption} fit={5.3}>
      <Scene />
    </Movie3D>
  );
}
