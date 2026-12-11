/**
 * Durable execution animated on the lesson's refund workflow (DurableScenes.simulate):
 * two lanes run the same 6 steps; the worker crashes right after the refund call. The plain agent restarts from
 * step 1 (asks the human again, refunds twice). The durable workflow replays steps 1–3 from its event log,
 * retries step 4 with an idempotency key (duplicate ignored) and finishes. Counters come from simulate().
 */
import { RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label } from '../mech';
import { Halo, PulseRing } from '../fx';
import { AMOUNT, CRASH_STEP, OUT, STEPS } from './DurableScenes';

const KIND_COL = { read: '#64748b', llm: '#6366f1', human: '#db2777', effect: '#f59e0b' } as const;
const LANES = [{ key: 'restart' as const, title: 'plain agent: restart from scratch', y: 1.05 }, { key: 'key' as const, title: 'durable workflow: replay the log + idempotency key', y: -1.35 }];
const SLOT = 0.62; // seconds per trace event
const blockX = (i: number) => -3.6 + i * 1.45;
const DURATION = Math.max(...LANES.map((l) => OUT[l.key].trace.length)) * SLOT + 2.4;

function Lane({ k, y, title }: { k: 'restart' | 'key'; y: number; title: string }) {
  const t = useSceneTime();
  const o = OUT[k];
  const now = Math.floor(t / SLOT);
  const crashAt = o.trace.findIndex((e) => e.how === 'crashed');
  // state of each step block at time t
  const state = STEPS.map((_, i) => {
    let s: 'idle' | 'executed' | 'replayed' | 'crashed' = 'idle';
    let run = 0;
    o.trace.forEach((e, n) => { if (n <= now && e.step === i) { s = e.how; run = e.run; } });
    return { s, run };
  });
  const cur = o.trace[Math.min(now, o.trace.length - 1)];
  const doneAll = now >= o.trace.length;
  // counters revealed progressively
  const seen = o.trace.slice(0, Math.min(now + 1, o.trace.length));
  const humanAsks = seen.filter((e) => e.how !== 'replayed' && STEPS[e.step].kind === 'human').length;
  const refunds = k === 'restart' ? seen.filter((e) => e.step === 3 && e.how !== 'replayed').length : Math.min(1, seen.filter((e) => e.step === 3).length);
  const crashing = now >= crashAt && now < crashAt + 2;
  return (
    <group position={[0, y, 0]}>
      <Label position={[-4.35, 0.78, 0]} size={0.14} color="#0f172a" anchorX="left">{title}</Label>
      {STEPS.map((st, i) => {
        const { s, run } = state[i];
        const active = cur && cur.step === i && !doneAll;
        const col = s === 'idle' ? '#e2e8f0' : s === 'replayed' ? '#cbd5e1' : s === 'crashed' ? '#ef4444' : KIND_COL[st.kind];
        return (
          <group key={i} position={[blockX(i), 0, 0]}>
            <RoundedBox args={[1.3, 0.62, 0.24]} radius={0.1}><meshStandardMaterial color={col} emissive={col} emissiveIntensity={active ? 0.5 : 0.08} /></RoundedBox>
            {active && <Halo position={[0, 0, -0.2]} size={1.3} color={col} strength={1} />}
            <Label position={[0, 0.08, 0.16]} size={0.11} color={s === 'idle' || s === 'replayed' ? '#334155' : '#ffffff'}>{st.name}</Label>
            <Label position={[0, -0.17, 0.16]} size={0.095} color={s === 'idle' || s === 'replayed' ? '#475569' : '#f8fafc'}>{s === 'idle' ? '' : s === 'replayed' ? 'from log' : s === 'crashed' ? 'crash!' : `run ${run}`}</Label>
          </group>
        );
      })}
      {crashing && <PulseRing position={[blockX(CRASH_STEP), 0, 0.2]} color="#ef4444" radius={0.8} active />}
      <group position={[3.9, -0.62, 0]}>
        <Label position={[0, 0, 0]} size={0.13} color={refunds > 1 ? '#b91c1c' : '#0f172a'} anchorX="right">{`refunds: ${refunds} ($${refunds * AMOUNT})`}</Label>
        <Label position={[-2.3, 0, 0]} size={0.13} color={humanAsks > 1 ? '#b91c1c' : '#0f172a'} anchorX="right">{`human asked: ${humanAsks}×`}</Label>
      </group>
      {doneAll && (
        <group position={[0, -0.62, 0]} scale={ease(seg(t, o.trace.length * SLOT, o.trace.length * SLOT + 0.4))}>
          <Label position={[-1.6, 0, 0]} size={0.12} color={k === 'restart' ? '#b91c1c' : '#15803d'}>{k === 'restart' ? `✗ refunded twice ($${OUT.restart.refunded}), approval asked again` : `✓ refunded once ($${OUT.key.refunded}), finished`}</Label>
        </group>
      )}
    </group>
  );
}

export default function Durable3D() {
  const caption = useMemo(() => (t: number) => {
    const n = Math.floor(t / SLOT);
    const crashAt = OUT.key.trace.findIndex((e) => e.how === 'crashed');
    return n < crashAt ? 'Run 1: both workers execute the steps in order' : n < crashAt + 1.5 ? 'The worker crashes right after sending the refund, before recording it' : 'Run 2: restart repeats everything; the durable workflow replays its log and resumes';
  }, []);
  return (
    <Movie3D duration={DURATION} camera={[0, 0, 10]} caption={caption} fit={5.4}>
      {LANES.map((l) => <Lane key={l.key} k={l.key} y={l.y} title={l.title} />)}
      <group position={[-4.35, -2.75, 0]}>
        {(['read', 'llm', 'human', 'effect'] as const).map((k, i) => (
          <group key={k} position={[i * 1.6, 0, 0]}>
            <mesh position={[0.1, 0, 0]}><boxGeometry args={[0.2, 0.2, 0.05]} /><meshStandardMaterial color={KIND_COL[k]} /></mesh>
            <Label position={[0.35, 0, 0]} size={0.1} color="#475569" anchorX="left">{k === 'effect' ? 'side effect' : k === 'llm' ? 'LLM call' : k}</Label>
          </group>
        ))}
      </group>
    </Movie3D>
  );
}
