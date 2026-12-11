/**
 * Agent memory animated on the lesson's conversation (TURNS): turns stream into a context window with a token
 * budget; old turns are pushed out (short-term memory forgets), while every turn is also written to a long-term
 * vector store. Then a later question needs an old fact: it is missing from the window, and vector recall pulls
 * the matching memory back into the context.
 */
import { RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../mech';
import { Halo, PulseRing } from '../fx';
import { BUDGET, PROBES, TURN_TOK, TURNS, vectorRecall } from './AgentMemoryScenes';
import { C } from './AgentLoopLlmScenes';

const STEP = 0.62; // seconds per arriving turn
const T_PROBE = TURNS.length * STEP + 0.6;
const DURATION = T_PROBE + 6;
const PROBE = PROBES[0]; // "Is peanut butter toast safe for me?" needs turn 1
const RECALL = vectorRecall(PROBE.q);
const WIN: Vec3 = [-2.4, 0.45, 0];
const STORE: Vec3 = [2.6, -0.6, 0];
const clip = (s: string, n = 40) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
/** turns that fit the token budget, newest first, after n turns have arrived */
const windowAfter = (n: number) => { const out: number[] = []; let used = 0; for (let i = n - 1; i >= 0; i--) { if (used + TURN_TOK[i] > BUDGET) break; used += TURN_TOK[i]; out.unshift(i); } return { ids: out, used }; };
const dotPos = (i: number): Vec3 => { const a = i * 2.39996, r = 0.35 + (i % 4) * 0.22; return [STORE[0] + Math.cos(a) * r, STORE[1] + 0.25 + Math.sin(a) * r * 0.55, Math.sin(a) * 0.3]; };

function Scene() {
  const t = useSceneTime();
  const n = Math.min(TURNS.length, Math.floor(t / STEP) + 1);
  const { ids, used } = windowAfter(n);
  const probeOn = t >= T_PROBE;
  const miss = seg(t, T_PROBE + 0.8, T_PROBE + 1.4);
  const recall = ease(seg(t, T_PROBE + 2.2, T_PROBE + 3.6));
  const recalled = RECALL.top[0];
  return (
    <group>
      {/* context window */}
      <group position={WIN}>
        <RoundedBox args={[3.9, 3.3, 0.08]} radius={0.12} position={[0, -0.95, -0.06]}><meshStandardMaterial color="#f8fafc" /></RoundedBox>
        <Label position={[0, 1.08, 0]} size={0.15} color={C.ink}>context window (short-term memory)</Label>
        <Label position={[0, 0.8, 0]} size={0.115} color={used > BUDGET * 0.85 ? C.bad : C.soft}>{`${used} / ${BUDGET} tokens`}</Label>
        {ids.map((id, k) => {
          const arrive = ease(seg(t, id * STEP, id * STEP + 0.35));
          return (
            <group key={id} position={[lerp(-2.4, 0, arrive), 0.25 - k * 0.42, 0]}>
              <RoundedBox args={[3.6, 0.34, 0.04]} radius={0.07}><meshStandardMaterial color={id === recalled && recall > 0 ? '#dcfce7' : '#ffffff'} /></RoundedBox>
              <Label position={[-1.72, 0, 0.04]} size={0.1} color={C.ink} anchorX="left">{`${id + 1}. ${clip(TURNS[id])}`}</Label>
            </group>
          );
        })}
        {probeOn && recall > 0 && (
          <group position={[lerp(4.6, 0, recall), 0.25 - ids.length * 0.42, 0.1]}>
            <RoundedBox args={[3.6, 0.34, 0.04]} radius={0.07}><meshStandardMaterial color="#dcfce7" /></RoundedBox>
            <Label position={[-1.72, 0, 0.05]} size={0.1} color="#166534" anchorX="left">{`recalled: ${clip(TURNS[recalled], 36)}`}</Label>
          </group>
        )}
      </group>
      {/* evicted turns fall away */}
      {Array.from({ length: n }, (_, i) => i).filter((i) => !ids.includes(i)).map((i) => {
        const outAt = (() => { for (let m = i + 1; m <= TURNS.length; m++) if (!windowAfter(m).ids.includes(i)) return (m - 1) * STEP; return 99; })();
        const f = seg(t, outAt, outAt + 0.8);
        if (f >= 1) return null;
        return (
          <group key={`gone${i}`} position={[WIN[0] - 2.3 - f * 0.6, WIN[1] + 0.25 - f * 1.6, 0]} scale={1 - f * 0.5}>
            <Label position={[0, 0, 0]} size={0.1} color={C.bad}>{`forgotten: turn ${i + 1}`}</Label>
          </group>
        );
      })}

      {/* long-term vector store */}
      <group position={STORE}>
        <mesh position={[0, 0.25, -0.4]}><cylinderGeometry args={[1.35, 1.35, 1.6, 48, 1, true]} /><meshStandardMaterial color="#e0e7ff" transparent opacity={0.35} side={2} /></mesh>
        <Label position={[0, 1.45, 0]} size={0.15} color={C.ink}>long-term memory (vector store)</Label>
        <Label position={[0, -0.9, 0]} size={0.11} color={C.soft}>every turn is embedded and saved</Label>
      </group>
      {Array.from({ length: n }, (_, i) => i).map((i) => {
        const land = ease(seg(t, i * STEP + 0.2, i * STEP + 0.6));
        const hit = probeOn && i === recalled ? seg(t, T_PROBE + 1.6, T_PROBE + 2.2) : 0;
        const p = dotPos(i);
        return (
          <group key={`d${i}`} position={[lerp(WIN[0] + 1.9, p[0], land), lerp(WIN[1], p[1], land), p[2]]}>
            <mesh><sphereGeometry args={[0.08 + hit * 0.06, 16, 16]} /><meshStandardMaterial color={hit > 0 ? C.ok : '#6366f1'} emissive={hit > 0 ? C.ok : '#6366f1'} emissiveIntensity={0.3 + hit} /></mesh>
            {hit > 0 && <Halo position={[0, 0, -0.05]} size={0.7} color={C.ok} strength={hit} />}
          </group>
        );
      })}

      {/* the later question */}
      {probeOn && (
        <group position={[2.5, 2.0, 0]} scale={ease(seg(t, T_PROBE, T_PROBE + 0.5))}>
          <RoundedBox args={[3.9, 0.48, 0.05]} radius={0.12}><meshStandardMaterial color="#fff7ed" /></RoundedBox>
          <Label position={[0, 0, 0.05]} size={0.13} color="#9a3412">{`later: "${PROBE.q}"`}</Label>
          {miss > 0 && recall <= 0 && <Label position={[0, -0.42, 0]} size={0.11} color={C.bad}>{`not in the window: turn ${PROBE.needs + 1} was forgotten`}</Label>}
          {recall > 0 && <Label position={[0, -0.42, 0]} size={0.11} color={C.ok}>{`vector search finds turn ${recalled + 1} → back into context`}</Label>}
        </group>
      )}
      {probeOn && miss > 0 && recall < 1 && <PulseRing position={dotPos(recalled)} color={C.ok} radius={0.3} active />}
    </group>
  );
}

export default function Memory3D() {
  const caption = useMemo(() => (t: number) => {
    if (t < T_PROBE) {
      const n = Math.min(TURNS.length, Math.floor(t / STEP) + 1);
      return windowAfter(n).ids[0] > 0 ? 'The window is full: the oldest turns fall out, but the store keeps everything' : 'Each turn enters the context window and is also saved to long-term memory';
    }
    if (t < T_PROBE + 2.2) return 'A later question needs an old fact that is no longer in the window';
    return 'Vector recall retrieves the matching memory and puts it back into the context';
  }, []);
  return (
    <Movie3D duration={DURATION} camera={[0, 0.2, 10]} caption={caption} fit={5.4}>
      <Scene />
    </Movie3D>
  );
}
