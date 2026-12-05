/**
 * RLHF on one prompt with 5 candidate answers. A linear reward model on 3 features is trained for real
 * (Bradley-Terry loss, weight decay) from 8 human preference pairs; the KL-regularised optimal policy
 * pi(y) ∝ pi_ref(y)·exp(r(y)/β) is computed exactly (this is the target PPO approximates).
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

export const ANS = [
  { t: 'Clear, correct steps, friendly', f: [0.9, 0.8, 0.3] },
  { t: 'Correct but curt', f: [0.8, 0.2, 0.4] },
  { t: 'Polite but vague', f: [0.2, 0.9, 0.2] },
  { t: 'Off-topic', f: [0.1, 0.1, 0.1] },
  { t: 'Long, padded, mostly right', f: [0.6, 0.7, 1.0] },
];
export const FEATS = ['helpful', 'polite', 'length'];
export const PAIRS: [number, number][] = [[0, 1], [0, 2], [1, 3], [2, 3], [0, 3], [1, 2], [0, 4], [4, 3]];
export const REF = [0.2, 0.25, 0.2, 0.2, 0.15];
const sig = (z: number) => 1 / (1 + Math.exp(-z));
export const rew = (w: number[], i: number) => ANS[i].f.reduce((s, x, k) => s + x * w[k], 0);
export const bt = (w: number[]) => -PAIRS.reduce((s, [a, b]) => s + Math.log(sig(rew(w, a) - rew(w, b))), 0) / PAIRS.length;
export function trainRM(steps = 500) {
  let w = [0, 0, 0];
  const hist = [{ w: [...w], L: bt(w) }];
  for (let t = 1; t <= steps; t++) {
    const g = [0, 0, 0];
    PAIRS.forEach(([a, b]) => { const d = sig(rew(w, a) - rew(w, b)) - 1; for (let k = 0; k < 3; k++) g[k] += d * (ANS[a].f[k] - ANS[b].f[k]); });
    w = w.map((v, k) => v - (g[k] / PAIRS.length + 0.05 * v));
    if (t % 10 === 0) hist.push({ w: [...w], L: bt(w) });
  }
  return hist;
}
export const RM = trainRM();
export const WF = RM[RM.length - 1].w;
export function policy(beta: number) {
  const u = REF.map((p, i) => p * Math.exp(rew(WF, i) / beta));
  const Z = u.reduce((a, c) => a + c, 0);
  const pi = u.map((x) => x / Z);
  const kl = pi.reduce((s, p, i) => s + p * Math.log(p / REF[i]), 0);
  const er = pi.reduce((s, p, i) => s + p * rew(WF, i), 0);
  return { pi, kl, er };
}
const f2 = (v: number) => v.toFixed(2);

/* ---------- 1. preferences -> reward model ---------- */
function RmScene() {
  const t = useSceneTime();
  const k = Math.min(RM.length - 1, Math.floor(seg(t, 0.4, 5.5) * RM.length));
  const h = RM[k];
  return (
    <group>
      <group position={[-3.0, 0, 0]}>
        <Label position={[0, 2.0, 0]} size={0.15} color="#334155">8 human comparisons (winner ≻ loser)</Label>
        {PAIRS.map(([a, b], i) => (
          <Label key={i} position={[0, 1.55 - i * 0.36, 0]} size={0.12} color="#0f172a">{`${ANS[a].t}  ≻  ${ANS[b].t}`}</Label>
        ))}
      </group>
      <group position={[2.6, 0, 0]}>
        <Label position={[0, 2.0, 0]} size={0.15} color="#334155">{`reward model, step ${k * 10}: loss ${f2(h.L)}`}</Label>
        {ANS.map((a, i) => {
          const r = rew(h.w, i), w = Math.max(0.02, r * 0.9);
          return (
            <group key={i} position={[-1.0, 1.45 - i * 0.55, 0]}>
              <mesh position={[w / 2, 0, 0]}><boxGeometry args={[w, 0.32, 0.15]} /><meshStandardMaterial color={i === 0 ? '#16a34a' : i === 3 ? '#dc2626' : '#60a5fa'} /></mesh>
              <Label position={[-0.1, 0, 0]} size={0.11} color="#334155" anchorX="right">{a.t.split(',')[0]}</Label>
              <Label position={[w + 0.1, 0, 0]} size={0.12} color="#0f172a" anchorX="left">{f2(r)}</Label>
            </group>
          );
        })}
        <Label position={[0, -1.6, 0]} size={0.12} color="#475569">{`weights: ${FEATS.map((f, i) => `${f} ${f2(h.w[i])}`).join(' · ')}`}</Label>
      </group>
    </group>
  );
}
export function RmMovie() {
  return (
    <Movie3D duration={6} camera={[0, 0, 9.6]} caption={() => 'Train a reward model so preferred answers score higher (real gradient steps)'}>
      <RmScene />
    </Movie3D>
  );
}

/* ---------- 2. policy vs beta ---------- */
function PolicyScene({ beta }: { beta: number }) {
  const { pi, kl, er } = policy(beta);
  return (
    <group>
      {ANS.map((a, i) => (
        <group key={i} position={[-3.6 + i * 1.8, -1.2, 0]}>
          <mesh position={[-0.25, (REF[i] * 3) / 2, 0]}><boxGeometry args={[0.4, REF[i] * 3, 0.2]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
          <mesh position={[0.25, Math.max(0.01, pi[i] * 3) / 2, 0]}><boxGeometry args={[0.4, Math.max(0.01, pi[i] * 3), 0.2]} /><meshStandardMaterial color="#7c3aed" /></mesh>
          <Label position={[0.25, pi[i] * 3 + 0.2, 0]} size={0.12} color="#5b21b6">{f2(pi[i])}</Label>
          <Label position={[0, -0.3, 0]} size={0.11} color="#334155" maxWidth={1.6}>{a.t}</Label>
          <Label position={[0, -0.7, 0]} size={0.1} color="#475569">{`r = ${f2(rew(WF, i))}`}</Label>
        </group>
      ))}
      <Label position={[0, 2.25, 0]} size={0.16} color="#334155">{`β = ${beta}: expected reward ${f2(er)}, KL from SFT model ${f2(kl)}`}</Label>
      <Label position={[0, 1.85, 0]} size={0.13} color="#475569">grey = SFT model (reference) · purple = RLHF policy</Label>
    </group>
  );
}
export function PolicyMovie() {
  const [b, setB] = useState(1);
  return (
    <Movie3D key={b} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Maximise reward − β·KL: β controls how far the model may move from the SFT model'}
      controls={<div className="lsn-pills" role="group" aria-label="beta">{[0.3, 1, 3].map((v) => <button key={v} type="button" aria-pressed={b === v} onClick={() => setB(v)}>{`β = ${v}`}</button>)}</div>}>
      <PolicyScene beta={b} />
    </Movie3D>
  );
}

/* ---------- 3. the full pipeline ---------- */
const STAGES = [
  { n: '1. SFT', d: 'imitate human demos', c: '#dbeafe', e: '#1d4ed8' },
  { n: '2. Reward model', d: 'learn from comparisons', c: '#dcfce7', e: '#15803d' },
  { n: '3. PPO', d: 'generate → score → update', c: '#ede9fe', e: '#7c3aed' },
];
function PipeScene() {
  const t = useSceneTime();
  return (
    <group>
      {STAGES.map((s, i) => {
        const on = seg(t, 0.3 + i * 1.0, 1.1 + i * 1.0);
        return on > 0 && (
          <group key={s.n} position={[-3.4 + i * 3.4, 0.6, 0]} scale={on}>
            <RoundedBox args={[2.8, 1.1, 0.2]} radius={0.1}><meshStandardMaterial color={s.c} /></RoundedBox>
            <Label position={[0, 0.2, 0.12]} size={0.16} color={s.e}>{s.n}</Label>
            <Label position={[0, -0.2, 0.12]} size={0.12} color="#334155">{s.d}</Label>
            {i < 2 && on > 0.9 && <Line points={[[1.45, 0, 0], [2.0, 0, 0]]} color="#475569" lineWidth={2} />}
          </group>
        );
      })}
      {seg(t, 3.2, 4) > 0 && <>
        <Label position={[0, -0.6, 0]} size={0.13} color="#475569">PPO keeps 4 models in memory: the policy, a frozen reference copy, the reward model and a value model</Label>
        <Label position={[0, -1.0, 0]} size={0.13} color="#475569">per sampled answer: reward = RM score − β · log(π / π_ref), summed over tokens</Label>
      </>}
    </group>
  );
}
export function PipeMovie() {
  return (
    <Movie3D duration={4.5} camera={[0, 0, 9.6]} caption={() => 'InstructGPT recipe: SFT → reward model → reinforcement learning'}>
      <PipeScene />
    </Movie3D>
  );
}
