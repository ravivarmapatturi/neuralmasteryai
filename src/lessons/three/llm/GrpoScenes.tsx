/**
 * GRPO on a maths prompt with a verifiable reward (answer checked = 1, else 0).
 * The policy is a softmax over 4 answering strategies, each with a fixed chance of being correct and a length.
 * Real seeded simulation: groups of 8 samples, group-normalised advantages, policy-gradient updates.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

export const STRATS = [
  { n: 'answer immediately', acc: 0.25, len: 8, c: '#94a3b8' },
  { n: 'short working', acc: 0.55, len: 60, c: '#60a5fa' },
  { n: 'step by step + check', acc: 0.9, len: 180, c: '#16a34a' },
  { n: 'rambles, no answer', acc: 0.05, len: 400, c: '#f87171' },
];
export const G = 8;
const sm = (z: number[]) => { const m = Math.max(...z); const e = z.map((x) => Math.exp(x - m)); const s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); };
export type Step = { p: number[]; samples: number[]; R: number[]; A: number[]; mean: number; sd: number; acc: number; len: number };
export function runGrpo(steps = 60, lr = 0.3): Step[] {
  let seed = 3;
  const u = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let z = [1.5, 0.5, -0.5, 0];
  const out: Step[] = [];
  for (let t = 0; t <= steps; t++) {
    const p = sm(z);
    const samples = Array.from({ length: G }, () => { let r = u(), i = 0; while (r > p[i] && i < 3) { r -= p[i]; i++; } return i; });
    const R = samples.map((i) => (u() < STRATS[i].acc ? 1 : 0));
    const mean = R.reduce((a, b) => a + b, 0) / G;
    const sd = Math.sqrt(R.reduce((a, b) => a + (b - mean) ** 2, 0) / G) || 1;
    const A = R.map((r) => (r - mean) / sd);
    out.push({ p, samples, R, A, mean, sd, acc: p.reduce((s, q, i) => s + q * STRATS[i].acc, 0), len: p.reduce((s, q, i) => s + q * STRATS[i].len, 0) });
    const g = [0, 0, 0, 0];
    samples.forEach((i, k) => { for (let j = 0; j < 4; j++) g[j] += (A[k] * ((j === i ? 1 : 0) - p[j])) / G; });
    z = z.map((v, j) => v + lr * g[j]);
  }
  return out;
}
export const RUN = runGrpo();
const f2 = (v: number) => v.toFixed(2);

/* ---------- 1. one group ---------- */
function GroupScene({ step }: { step: number }) {
  const t = useSceneTime();
  const s = RUN[step];
  const a = seg(t, 0.3, 1.6), b = seg(t, 1.6, 2.9), c = seg(t, 2.9, 4.2);
  return (
    <group>
      <group position={[0, 2.05, 0]}>
        <RoundedBox args={[5.4, 0.42, 0.1]} radius={0.06}><meshStandardMaterial color="#dbeafe" /></RoundedBox>
        <Label position={[0, 0, 0.08]} size={0.14} color="#0f172a">prompt: "What is 17 × 24?"  (checker knows: 408)</Label>
      </group>
      {s.samples.map((i, k) => {
        const x = -3.85 + k * 1.1;
        return (
          <group key={k} position={[x, 0, 0]}>
            {a > (k + 1) / G - 0.12 && <>
              <RoundedBox position={[0, 1.15, 0]} args={[1.0, 0.75, 0.1]} radius={0.06}><meshStandardMaterial color="#f8fafc" /></RoundedBox>
              <mesh position={[0, 1.42, 0.07]}><boxGeometry args={[0.85, 0.06, 0.02]} /><meshStandardMaterial color={STRATS[i].c} /></mesh>
              <Label position={[0, 1.07, 0.08]} size={0.11} color="#334155" maxWidth={0.95}>{STRATS[i].n}</Label>
            </>}
            {b > 0 && <Label position={[0, 0.45, 0]} size={0.16} color={s.R[k] ? '#15803d' : '#b91c1c'}>{s.R[k] ? '✓ 1' : '✗ 0'}</Label>}
            {c > 0 && <>
              <mesh position={[0, -0.9 + (s.A[k] * 0.45 * c) / 2, 0]}><boxGeometry args={[0.5, Math.max(0.01, Math.abs(s.A[k] * 0.45 * c)), 0.15]} /><meshStandardMaterial color={s.A[k] >= 0 ? '#16a34a' : '#dc2626'} /></mesh>
              <Label position={[0, s.A[k] >= 0 ? -0.9 + s.A[k] * 0.45 + 0.18 : -0.9 + s.A[k] * 0.45 - 0.18, 0]} size={0.11} color="#0f172a">{f2(s.A[k])}</Label>
            </>}
          </group>
        );
      })}
      {b > 0.5 && <Label position={[0, 0.05, 0]} size={0.13} color="#475569">{`group mean reward ${f2(s.mean)}, std ${f2(s.sd)}`}</Label>}
      {c > 0 && <Line points={[[-4.4, -0.9, 0], [4.4, -0.9, 0]]} color="#94a3b8" lineWidth={1} />}
      {c > 0.9 && <Label position={[0, -2.2, 0]} size={0.13} color="#334155">advantage = (reward − group mean) / group std: correct answers are pushed up, wrong ones down — no value model needed</Label>}
    </group>
  );
}
export function GroupMovie() {
  const [st, setSt] = useState(0);
  return (
    <Movie3D key={st} duration={4.8} camera={[0, 0.2, 9.6]} caption={() => 'One GRPO step: sample a group of 8 answers, check them, score each relative to the group'}
      controls={<div className="lsn-pills" role="group" aria-label="Training step">{[0, 30, 60].map((v) => <button key={v} type="button" aria-pressed={st === v} onClick={() => setSt(v)}>{`step ${v}`}</button>)}</div>}>
      <GroupScene step={st} />
    </Movie3D>
  );
}

/* ---------- 2. training ---------- */
function TrainScene() {
  const t = useSceneTime();
  const k = Math.min(RUN.length - 1, Math.floor(seg(t, 0.3, 6.0) * RUN.length));
  const s = RUN[k];
  const X = (i: number) => 0.9 + (i / (RUN.length - 1)) * 3.4;
  const curve = (f: (x: Step) => number) => RUN.slice(0, k + 1).map((x, i) => [X(i), f(x), 0] as [number, number, number]);
  return (
    <group>
      {STRATS.map((st, i) => {
        const w = Math.max(0.02, s.p[i] * 3.6);
        return (
          <group key={st.n} position={[-2.6, 1.3 - i * 0.75, 0]}>
            <mesh position={[w / 2, 0, 0]}><boxGeometry args={[w, 0.42, 0.15]} /><meshStandardMaterial color={st.c} /></mesh>
            <Label position={[-0.12, 0, 0]} size={0.12} color="#334155" anchorX="right">{st.n}</Label>
            <Label position={[w + 0.1, 0, 0]} size={0.12} color="#0f172a" anchorX="left">{f2(s.p[i])}</Label>
          </group>
        );
      })}
      <Line points={[[0.9, -1.6, 0], [4.3, -1.6, 0]]} color="#94a3b8" lineWidth={1} />
      {k > 0 && <Line points={curve((x) => -1.6 + x.acc * 3)} color="#16a34a" lineWidth={2.5} />}
      {k > 0 && <Line points={curve((x) => -1.6 + (x.len / 400) * 3)} color="#7c3aed" lineWidth={2.5} />}
      <Label position={[2.6, 1.95, 0]} size={0.14} color="#15803d">{`accuracy ${f2(s.acc)}`}</Label>
      <Label position={[2.6, 1.6, 0]} size={0.14} color="#7c3aed">{`mean answer length ${Math.round(s.len)} tokens`}</Label>
      <Label position={[0, -2.1, 0]} size={0.13} color="#334155">{`training step ${k} of ${RUN.length - 1} · the policy learns to reason longer because careful answers get rewarded`}</Label>
    </group>
  );
}
export function TrainMovie() {
  return (
    <Movie3D duration={6.5} camera={[0, 0.2, 9.6]} caption={() => 'Only "is the final answer right?" is rewarded, yet longer, checked reasoning emerges'}>
      <TrainScene />
    </Movie3D>
  );
}

/* ---------- 3. PPO vs GRPO ---------- */
const MODELS = [
  { n: 'policy (trained)', ppo: true, grpo: true },
  { n: 'reference (frozen, for KL)', ppo: true, grpo: true },
  { n: 'reward model', ppo: true, grpo: false },
  { n: 'value model (critic)', ppo: true, grpo: false },
];
function CmpScene({ grpo }: { grpo: boolean }) {
  return (
    <group>
      {MODELS.map((m, i) => {
        const on = grpo ? m.grpo : m.ppo;
        return (
          <group key={m.n} position={[-1.8 + (i % 2) * 3.6, 0.9 - Math.floor(i / 2) * 1.3, 0]}>
            <RoundedBox args={[3.2, 0.95, 0.2]} radius={0.1}><meshStandardMaterial color={on ? '#ede9fe' : '#f8fafc'} /></RoundedBox>
            <Label position={[0, 0, 0.12]} size={0.14} color={on ? '#5b21b6' : '#94a3b8'}>{on ? m.n : `${m.n}: not needed`}</Label>
          </group>
        );
      })}
      <Label position={[0, -1.25, 0]} size={0.15} color="#334155">{grpo ? 'reward = a program that checks the answer; baseline = the group mean' : 'reward from a learned model; baseline from a learned critic'}</Label>
      <Label position={[0, -1.7, 0]} size={0.13} color="#475569">{grpo ? '2 large models in memory instead of 4: GRPO made RL on reasoning practical (DeepSeekMath, DeepSeek-R1)' : 'the critic is as big as the policy and is hard to train for long outputs'}</Label>
    </group>
  );
}
export function CmpMovie() {
  const [g, setG] = useState(true);
  return (
    <Movie3D key={String(g)} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'What each method keeps in GPU memory'}
      controls={<div className="lsn-pills" role="group" aria-label="Method"><button type="button" aria-pressed={!g} onClick={() => setG(false)}>PPO</button><button type="button" aria-pressed={g} onClick={() => setG(true)}>GRPO</button></div>}>
      <CmpScene grpo={g} />
    </Movie3D>
  );
}
