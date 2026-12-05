/**
 * DPO on the same prompt, answers and 8 preference pairs as the RLHF lesson.
 * The policy is a softmax over 5 answers; DPO loss is minimised for real with gradient descent, no reward model.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { ANS, PAIRS, policy, REF } from './RlhfScenes';

const sm = (z: number[]) => { const m = Math.max(...z); const e = z.map((x) => Math.exp(x - m)); const s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); };
const sig = (z: number) => 1 / (1 + Math.exp(-z));
export const dpoLoss = (th: number[], beta: number) => {
  const p = sm(th);
  return -PAIRS.reduce((s, [w, l]) => s + Math.log(sig(beta * (Math.log(p[w] / REF[w]) - Math.log(p[l] / REF[l])))), 0) / PAIRS.length;
};
export function trainDpo(beta: number, steps = 400, lr = 0.5) {
  let th = REF.map(Math.log);
  const hist = [{ pi: sm(th), L: dpoLoss(th, beta) }];
  for (let t = 1; t <= steps; t++) {
    const g = th.map((_, k) => { const a = [...th], b = [...th]; a[k] += 1e-4; b[k] -= 1e-4; return (dpoLoss(a, beta) - dpoLoss(b, beta)) / 2e-4; });
    th = th.map((v, k) => v - lr * g[k]);
    if (t % 10 === 0) hist.push({ pi: sm(th), L: dpoLoss(th, beta) });
  }
  return hist;
}
export const implicitR = (pi: number[], beta: number) => pi.map((p, i) => beta * Math.log(p / REF[i]));
const f2 = (v: number) => v.toFixed(2);

function Bars({ pi, y = -1.6, compare }: { pi: number[]; y?: number; compare?: number[] }) {
  return (
    <group>
      {ANS.map((a, i) => (
        <group key={i} position={[-3.6 + i * 1.8, y, 0]}>
          <mesh position={[-0.27, (REF[i] * 2.2) / 2, 0]}><boxGeometry args={[0.32, REF[i] * 2.2, 0.2]} /><meshStandardMaterial color="#cbd5e1" /></mesh>
          <mesh position={[0.1, Math.max(0.01, pi[i] * 2.2) / 2, 0]}><boxGeometry args={[0.32, Math.max(0.01, pi[i] * 2.2), 0.2]} /><meshStandardMaterial color="#0d9488" /></mesh>
          {compare && <mesh position={[0.45, Math.max(0.01, compare[i] * 2.2) / 2, 0]}><boxGeometry args={[0.32, Math.max(0.01, compare[i] * 2.2), 0.2]} /><meshStandardMaterial color="#7c3aed" /></mesh>}
          <Label position={[0.1, pi[i] * 2.2 + 0.2, 0]} size={0.12} color="#0f766e">{f2(pi[i])}</Label>
          <Label position={[0, -0.3, 0]} size={0.11} color="#334155" maxWidth={1.6}>{a.t}</Label>
        </group>
      ))}
    </group>
  );
}

/* ---------- 1. training ---------- */
function TrainScene() {
  const t = useSceneTime();
  const hist = useMemo(() => trainDpo(1), []);
  const k = Math.min(hist.length - 1, Math.floor(seg(t, 0.3, 5.5) * hist.length));
  const h = hist[k];
  const X = (i: number) => 1.2 + (i / (hist.length - 1)) * 2.8, Y = (L: number) => 1.0 + (L / 0.8) * 1.1;
  return (
    <group>
      <Bars pi={h.pi} />
      <Line points={[[1.2, 1.0, 0], [4.0, 1.0, 0]]} color="#94a3b8" lineWidth={1.2} />
      {k > 0 && <Line points={hist.slice(0, k + 1).map((x, i) => [X(i), Y(x.L), 0] as [number, number, number])} color="#0d9488" lineWidth={2.5} />}
      <Label position={[2.6, 2.4, 0]} size={0.14} color="#334155">{`DPO loss ${f2(h.L)} (step ${k * 10})`}</Label>
      <Label position={[-2.2, 2.35, 0]} size={0.14} color="#334155">grey = reference (SFT) · teal = DPO policy</Label>
      <Label position={[-2.2, 1.98, 0]} size={0.12} color="#475569">no reward model, no sampling: just the 8 preference pairs</Label>
    </group>
  );
}
export function TrainMovie() {
  return (
    <Movie3D duration={6} camera={[0, 0.2, 9.6]} caption={() => 'DPO trains the policy directly on preference pairs (real gradient steps, β = 1)'}>
      <TrainScene />
    </Movie3D>
  );
}

/* ---------- 2. beta ---------- */
function BetaScene({ beta }: { beta: number }) {
  const h = useMemo(() => trainDpo(beta), [beta]);
  const pi = h[h.length - 1].pi;
  const kl = pi.reduce((s, p, i) => s + p * Math.log(p / REF[i]), 0);
  return (
    <group>
      <Bars pi={pi} />
      <Label position={[0, 2.2, 0]} size={0.16} color="#334155">{`β = ${beta}: KL from reference ${f2(kl)}`}</Label>
      <Label position={[0, 1.8, 0]} size={0.13} color="#475569">with only 8 pairs DPO drives the winners’ margins to infinity; larger β reaches that with smaller moves</Label>
    </group>
  );
}
export function BetaMovie() {
  const [b, setB] = useState(1);
  return (
    <Movie3D key={b} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'β plays the same role as the KL coefficient in RLHF'}
      controls={<div className="lsn-pills" role="group" aria-label="beta">{[0.3, 1, 3].map((v) => <button key={v} type="button" aria-pressed={b === v} onClick={() => setB(v)}>{`β = ${v}`}</button>)}</div>}>
      <BetaScene beta={b} />
    </Movie3D>
  );
}

/* ---------- 3. DPO vs RLHF ---------- */
function CompareScene() {
  const d = useMemo(() => trainDpo(1), []);
  const pi = d[d.length - 1].pi;
  const r = policy(1).pi;
  const ir = implicitR(pi, 1);
  return (
    <group>
      <Bars pi={pi} compare={r} />
      <Label position={[0, 2.2, 0]} size={0.15} color="#334155">teal = DPO policy · purple = RLHF optimal policy (from the trained reward model)</Label>
      <Label position={[0, 1.8, 0]} size={0.13} color="#475569">{`implicit DPO reward β·log(π/π_ref): ${ir.map(f2).join(' · ')}`}</Label>
      <Label position={[0, 1.45, 0]} size={0.12} color="#475569">same ranking, but DPO is far more extreme: on a few pairs it overfits (the RLHF policy is held back by its KL term)</Label>
    </group>
  );
}
export function CompareMovie() {
  return (
    <Movie3D duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Same data, same β: same ranking, very different confidence'}>
      <CompareScene />
    </Movie3D>
  );
}
