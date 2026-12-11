/**
 * Single agent vs orchestrator + workers, raced side by side on the lesson's model (single(4) vs multi(4)):
 * the single agent's context grows step by step on the left; on the right the orchestrator fans four
 * sub-questions out to workers that run in parallel with short contexts, then merges their reports.
 * Clocks and context sizes are the lesson's computed numbers.
 */
import { RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../mech';
import { Halo } from '../fx';
import { A, M4, N0, S4 } from './MultiAgentScenes';
import { C } from './AgentLoopLlmScenes';

const DURATION = 12;
const PLAY = 9.5; // seconds of scene time mapped to the slower run
const scale = PLAY / Math.max(S4.seconds, M4.seconds);
const singleEnd = S4.seconds * scale, multiEnd = M4.seconds * scale;
const STEPS = N0 * A.steps;
const CTX_MAX = S4.maxCtx;
const bar = (ctx: number) => (ctx / CTX_MAX) * 2.6;

function Clock({ pos, sec, done, color }: { pos: Vec3; sec: number; done: boolean; color: string }) {
  return <Label position={pos} size={0.16} color={done ? color : C.ink}>{`${sec.toFixed(0)} s${done ? '  ✓ done' : ''}`}</Label>;
}

function Scene() {
  const t = useSceneTime();
  // single agent: step k happens at evenly spaced times until singleEnd
  const sP = Math.min(1, t / singleEnd);
  const sStep = Math.floor(sP * STEPS);
  const sCtx = A.prompt + sStep * A.perStep;
  // multi: plan (first 8%), workers in parallel, merge (last 10%)
  const mP = Math.min(1, t / multiEnd);
  const fan = ease(seg(mP, 0.02, 0.12));
  const wP = seg(mP, 0.12, 0.88);
  const wStep = Math.floor(wP * A.steps);
  const merge = ease(seg(mP, 0.88, 1));
  const workers = Array.from({ length: N0 }, (_, i) => i);
  const ORCH: Vec3 = [2.6, 1.9, 0];
  const wPos = (i: number): Vec3 => [0.9 + i * 1.15, -0.2, 0];
  return (
    <group>
      {/* single agent */}
      <group position={[-3.4, 0, 0]}>
        <Label position={[0, 2.55, 0]} size={0.16} color={C.ink}>one agent does everything</Label>
        <RoundedBox args={[1.3, 0.75, 0.3]} radius={0.14} position={[0, 1.75, 0]}><meshStandardMaterial color={C.model} emissive={C.model} emissiveIntensity={sP < 1 ? 0.45 : 0.1} /></RoundedBox>
        <Label position={[0, 1.75, 0.2]} size={0.15} color="#ffffff">agent</Label>
        <mesh position={[0, -2 + bar(sCtx) / 2, 0]}><boxGeometry args={[0.7, bar(sCtx), 0.3]} /><meshStandardMaterial color={sCtx > CTX_MAX * 0.7 ? '#f97316' : '#a5b4fc'} /></mesh>
        <Label position={[0, -2 + bar(sCtx) + 0.2, 0]} size={0.12} color={C.ink}>{`${(sCtx / 1000).toFixed(1)}k tokens`}</Label>
        <Label position={[0, -2.25, 0]} size={0.11} color={C.soft}>{`context · step ${sStep} / ${STEPS}`}</Label>
        <Clock pos={[0, 1.15, 0]} sec={Math.min(t, singleEnd) / scale} done={t >= singleEnd} color={C.ok} />
      </group>
      <mesh position={[-1.6, 0.1, 0]}><boxGeometry args={[0.02, 5, 0.02]} /><meshStandardMaterial color="#e2e8f0" /></mesh>

      {/* orchestrator + workers */}
      <Label position={[2.6, 2.6, 0]} size={0.16} color={C.ink}>{`orchestrator + ${N0} workers`}</Label>
      <group position={ORCH}>
        <RoundedBox args={[1.7, 0.6, 0.3]} radius={0.14}><meshStandardMaterial color="#0f766e" emissive="#0f766e" emissiveIntensity={fan < 1 || merge > 0 ? 0.5 : 0.1} /></RoundedBox>
        {(fan < 1 || (merge > 0 && merge < 1)) && <Halo position={[0, 0, -0.2]} size={1.8} color="#14b8a6" strength={1} />}
        <Label position={[0, 0, 0.2]} size={0.14} color="#ffffff">orchestrator</Label>
      </group>
      <Clock pos={[ORCH[0], ORCH[1] - 0.58, 0]} sec={Math.min(t, multiEnd) / scale} done={t >= multiEnd} color={C.ok} />
      {workers.map((i) => {
        const p = wPos(i);
        const ctx = A.prompt + wStep * A.perStep;
        const task: Vec3 = [lerp(ORCH[0], p[0], fan), lerp(ORCH[1], p[1] + 0.6, fan), 0.1];
        const rep: Vec3 = [lerp(p[0], ORCH[0], merge), lerp(p[1] + 0.6, ORCH[1], merge), 0.1];
        return (
          <group key={i}>
            {fan > 0 && fan < 1 && <group position={task}><mesh><boxGeometry args={[0.34, 0.22, 0.04]} /><meshStandardMaterial color="#fef3c7" /></mesh></group>}
            {merge > 0 && merge < 1 && <group position={rep}><mesh><boxGeometry args={[0.34, 0.22, 0.04]} /><meshStandardMaterial color="#dcfce7" /></mesh></group>}
            <group position={p}>
              <RoundedBox args={[0.95, 0.5, 0.26]} radius={0.12}><meshStandardMaterial color={C.model} emissive={C.model} emissiveIntensity={wP > 0 && wP < 1 ? 0.45 : 0.08} /></RoundedBox>
              <Label position={[0, 0, 0.18]} size={0.11} color="#ffffff">{`worker ${i + 1}`}</Label>
              <Label position={[0, 0.42, 0]} size={0.09} color={C.soft}>{`sub-question ${i + 1}`}</Label>
            </group>
            {fan >= 1 && <mesh position={[p[0], -2 + bar(ctx) / 2, 0]}><boxGeometry args={[0.5, bar(ctx), 0.24]} /><meshStandardMaterial color="#a5b4fc" /></mesh>}
            {fan >= 1 && <Label position={[p[0], -2 + bar(ctx) + 0.18, 0]} size={0.1} color={C.ink}>{`${(ctx / 1000).toFixed(1)}k`}</Label>}
          </group>
        );
      })}
      <Label position={[2.6, -2.25, 0]} size={0.11} color={C.soft}>{`each worker: short context, ${A.steps} steps, sends a ${A.report}-token report`}</Label>

      {/* verdict */}
      {t >= Math.max(singleEnd, multiEnd) && (
        <group position={[0, -2.75, 0]} scale={ease(seg(t, Math.max(singleEnd, multiEnd), Math.max(singleEnd, multiEnd) + 0.5))}>
          <RoundedBox args={[8.6, 0.5, 0.05]} radius={0.12}><meshStandardMaterial color="#f8fafc" /></RoundedBox>
          <Label position={[0, 0, 0.05]} size={0.12} color={C.ink}>{`single: ${S4.seconds.toFixed(0)} s, ${(S4.tokens / 1000).toFixed(0)}k tokens · multi: ${M4.seconds.toFixed(0)} s, ${(M4.tokens / 1000).toFixed(0)}k tokens: faster and less context per agent, more calls (${M4.calls} vs ${S4.calls})`}</Label>
        </group>
      )}
    </group>
  );
}

export default function MultiAgent3D() {
  const caption = useMemo(() => (t: number) => (t < multiEnd * 0.12 ? 'The orchestrator splits the task into 4 sub-questions' : t < multiEnd ? 'Workers research in parallel while the single agent\'s context keeps growing' : t < singleEnd ? 'The orchestrator merges the reports; the single agent is still working' : 'Both finish: compare time, tokens and calls'), []);
  return (
    <Movie3D duration={DURATION} camera={[0, 0, 10.2]} caption={caption} fit={5.4}>
      <Scene />
    </Movie3D>
  );
}
