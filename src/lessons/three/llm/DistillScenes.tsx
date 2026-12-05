/**
 * Knowledge distillation on one next-token prediction: "The small ___ purred".
 * Teacher logits are fixed; a student's logits are trained for real with gradient descent
 * either on the hard label (cross-entropy) or on the teacher's softened distribution (KL at temperature T).
 */
import { RoundedBox, Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

export const VOCAB = ['cat', 'kitten', 'dog', 'car', 'idea'];
export const TEACHER = [4.0, 3.2, 1.2, -1.0, -2.0];
export const sm = (z: number[], T = 1) => { const m = Math.max(...z); const e = z.map((x) => Math.exp((x - m) / T)); const s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); };
const LABEL = 0;
/** train student logits from zero; mode 'hard' = CE to one-hot, 'soft' = KL(teacher_T || student_T) */
export function trainStudent(mode: 'hard' | 'soft', T = 2, steps = 60, lr = 0.5) {
  let z = [0, 0, 0, 0, 0];
  const out = [sm(z)];
  const pt = sm(TEACHER, T);
  for (let t = 0; t < steps; t++) {
    const ps = sm(z, T);
    const g = mode === 'hard' ? sm(z).map((p, i) => p - (i === LABEL ? 1 : 0)) : ps.map((p, i) => (p - pt[i]) / T);
    z = z.map((v, i) => v - lr * g[i] * (mode === 'soft' ? T * T : 1));
    out.push(sm(z));
  }
  return out;
}
const f2 = (v: number) => v.toFixed(2);
const COL = ['#2563eb', '#7c3aed', '#c2410c', '#64748b', '#94a3b8'];

function Dist({ p, x, title, color = '#334155', H = 2.4 }: { p: number[]; x: number; title: string; color?: string; H?: number }) {
  return (
    <group position={[x, -1.3, 0]}>
      {p.map((v, i) => (
        <group key={i} position={[(i - 2) * 0.55, 0, 0]}>
          <mesh position={[0, Math.max(0.01, v * H) / 2, 0]}><boxGeometry args={[0.4, Math.max(0.01, v * H), 0.2]} /><meshStandardMaterial color={COL[i]} /></mesh>
          <Label position={[0, v * H + 0.18, 0]} size={0.1} color="#0f172a">{f2(v)}</Label>
          <Label position={[0, -0.22, 0]} size={0.1} color="#334155">{VOCAB[i]}</Label>
        </group>
      ))}
      <Label position={[0, H + 0.6, 0]} size={0.14} color={color}>{title}</Label>
    </group>
  );
}

/* ---------- 1. temperature ---------- */
function TempScene({ T }: { T: number }) {
  const p = sm(TEACHER, T);
  return (
    <group>
      <Dist p={[1, 0, 0, 0, 0]} x={-3.0} title="hard label (one-hot)" />
      <Dist p={p} x={2.4} title={`teacher softmax at T = ${T}`} color="#5b21b6" />
      <Label position={[0, -2.15, 0]} size={0.13} color="#475569">{'"The small ___ purred": the teacher knows kitten is nearly as good as cat and dog is closer than car'}</Label>
    </group>
  );
}
export function TempMovie() {
  const [T, setT] = useState(2);
  return (
    <Movie3D key={T} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Temperature softens the teacher’s distribution and reveals what it knows about similar tokens'}
      controls={<div className="lsn-pills" role="group" aria-label="Temperature">{[1, 2, 4].map((v) => <button key={v} type="button" aria-pressed={T === v} onClick={() => setT(v)}>{`T = ${v}`}</button>)}</div>}>
      <TempScene T={T} />
    </Movie3D>
  );
}

/* ---------- 2. training a student ---------- */
function TrainScene() {
  const t = useSceneTime();
  const hard = useMemo(() => trainStudent('hard'), []);
  const soft = useMemo(() => trainStudent('soft'), []);
  const k = Math.min(60, Math.floor(seg(t, 0.3, 5.5) * 61));
  return (
    <group>
      <Dist p={hard[k]} x={-3.0} title={`student trained on hard labels (step ${k})`} color="#1d4ed8" />
      <Dist p={soft[k]} x={2.4} title={`student distilled from teacher, T = 2 (step ${k})`} color="#5b21b6" />
      <Label position={[0, -2.15, 0]} size={0.13} color="#475569">same student, same steps: soft targets teach the whole ranking (kitten ≫ dog ≫ car), not just the top word</Label>
    </group>
  );
}
export function TrainMovie() {
  return (
    <Movie3D duration={6} camera={[0, 0.2, 9.6]} caption={() => 'Real gradient steps on the student’s logits'}>
      <TrainScene />
    </Movie3D>
  );
}

/* ---------- 3. kinds of LLM distillation ---------- */
const KINDS = [
  { n: 'Logit distillation', d: 'match the teacher’s full next-token distribution (needs its logits: white-box)', c: '#ede9fe', e: '#5b21b6' },
  { n: 'Sequence-level', d: 'teacher writes answers; student is SFT-trained on them (works through an API)', c: '#dbeafe', e: '#1d4ed8' },
  { n: 'Reasoning traces', d: 'student learns the teacher’s step-by-step solutions (e.g. DeepSeek-R1 → small models)', c: '#dcfce7', e: '#15803d' },
];
function KindScene() {
  const t = useSceneTime();
  return (
    <group>
      <group position={[-3.6, 0.2, 0]}>
        <RoundedBox args={[1.8, 1.6, 0.3]} radius={0.12}><meshStandardMaterial color="#fde68a" /></RoundedBox>
        <Label position={[0, 0.2, 0.2]} size={0.16} color="#92400e">teacher</Label>
        <Label position={[0, -0.2, 0.2]} size={0.12} color="#92400e">large, slow</Label>
      </group>
      {KINDS.map((k, i) => {
        const on = seg(t, 0.3 + i * 0.9, 1.0 + i * 0.9);
        return on > 0 && (
          <group key={k.n} position={[1.0, 1.3 - i * 1.1, 0]}>
            <Line points={[[-3.6, 0, 0], [-2.7, 0, 0]]} color="#475569" lineWidth={2} />
            <RoundedBox args={[5.2, 0.85, 0.15]} radius={0.08}><meshStandardMaterial color={k.c} /></RoundedBox>
            <Label position={[0, 0.17, 0.1]} size={0.14} color={k.e}>{k.n}</Label>
            <Label position={[0, -0.17, 0.1]} size={0.11} color="#334155">{k.d}</Label>
          </group>
        );
      })}
      <Label position={[0, -2.1, 0]} size={0.13} color="#475569">DistilBERT: 40% fewer parameters (66 M vs 110 M), 60% faster, keeps about 97% of BERT’s GLUE score</Label>
    </group>
  );
}
export function KindMovie() {
  return (
    <Movie3D duration={3.5} camera={[0, 0, 9.6]} caption={() => 'Three ways to transfer a big model’s knowledge into a small one'}>
      <KindScene />
    </Movie3D>
  );
}
