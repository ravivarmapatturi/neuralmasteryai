/**
 * Contrastive training (InfoNCE / multiple-negatives ranking loss) on a batch of 4 question–answer pairs.
 * Embeddings are 2-D unit vectors (angles) so every step can be drawn; training is real gradient descent
 * on those angles (central-difference gradients of the actual loss).
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../mech';
import { Mat } from './SelfAttentionScenes';

export const QS = ['reset my password?', 'download my invoice?', 'cancel my plan?', 'card declined?'];
export const AS = ['Forgot password → email link', 'Billing → order → invoice', 'Plan settings → Cancel', 'Check card or call bank'];
export const COLS = ['#2563eb', '#16a34a', '#c2410c', '#7c3aed'];
const FILLS = ['#dbeafe', '#dcfce7', '#ffedd5', '#ede9fe'];
/** untrained angles (radians): questions then answers; deliberately scrambled */
export const START = [0.2, 1.9, 3.4, 5.0, 2.6, 4.4, 0.9, 3.0];
const vec = (a: number): [number, number] => [Math.cos(a), Math.sin(a)];
export const simMat = (ang: number[]) => QS.map((_, i) => QS.map((__, j) => { const q = vec(ang[i]), a = vec(ang[4 + j]); return q[0] * a[0] + q[1] * a[1]; }));
const lse = (v: number[]) => { const m = Math.max(...v); return m + Math.log(v.reduce((s, x) => s + Math.exp(x - m), 0)); };
export function rowProbs(S: number[][], tau: number) { return S.map((r) => { const z = r.map((x) => x / tau); const l = lse(z); return z.map((x) => Math.exp(x - l)); }); }
/** mean InfoNCE over rows (question → answers); optionally symmetric (+ answer → questions) */
export function loss(ang: number[], tau: number, sym = false) {
  const S = simMat(ang);
  let L = S.reduce((s, r, i) => s - (r[i] / tau - lse(r.map((x) => x / tau))), 0) / S.length;
  if (sym) { const T = S[0].map((_, j) => S.map((r) => r[j])); L = (L + T.reduce((s, r, i) => s - (r[i] / tau - lse(r.map((x) => x / tau))), 0) / T.length) / 2; }
  return L;
}
export function train(steps: number, tau: number, lr = 0.02) {
  let a = [...START];
  const hist = [{ ang: [...a], L: loss(a, tau, true) }];
  for (let s = 0; s < steps; s++) {
    const g = a.map((_, k) => { const p = [...a], m = [...a]; p[k] += 1e-4; m[k] -= 1e-4; return (loss(p, tau, true) - loss(m, tau, true)) / 2e-4; });
    a = a.map((x, k) => x - lr * g[k]);
    hist.push({ ang: [...a], L: loss(a, tau, true) });
  }
  return hist;
}
const f2 = (v: number) => v.toFixed(2);

/* ---------- circle of embeddings ---------- */
function Circle({ ang, x = -2.6, y = -0.1, R = 1.7, highlight = -1 }: { ang: number[]; x?: number; y?: number; R?: number; highlight?: number }) {
  return (
    <group position={[x, y, 0]}>
      <Line points={Array.from({ length: 65 }, (_, i) => [Math.cos((i / 64) * Math.PI * 2) * R, Math.sin((i / 64) * Math.PI * 2) * R, -0.02] as Vec3)} color="#e2e8f0" lineWidth={1.4} />
      {QS.map((_, i) => {
        const q = vec(ang[i]), a = vec(ang[4 + i]);
        const dim = highlight >= 0 && highlight !== i;
        return (
          <group key={i}>
            <Arrow from={[0, 0, 0]} to={[q[0] * R, q[1] * R, 0]} color={dim ? '#cbd5e1' : COLS[i]} width={dim ? 1.4 : 2.6} head={0.16} />
            <mesh position={[a[0] * R, a[1] * R, 0.05]}><boxGeometry args={[0.2, 0.2, 0.2]} /><meshStandardMaterial color={dim ? '#e2e8f0' : COLS[i]} /></mesh>
            <Label position={[q[0] * (R + 0.32), q[1] * (R + 0.32), 0]} size={0.14} color={dim ? '#94a3b8' : COLS[i]}>{`Q${i + 1}`}</Label>
            <Label position={[a[0] * (R + 0.3), a[1] * (R + 0.3) - 0.17, 0]} size={0.13} color={dim ? '#94a3b8' : COLS[i]}>{`A${i + 1}`}</Label>
          </group>
        );
      })}
      <Label position={[0, -R - 0.75, 0]} size={0.13} color="#475569">arrows = questions, squares = answers</Label>
    </group>
  );
}

/* ---------- 1. pairs ---------- */
function PairsScene() {
  const t = useSceneTime();
  const k = Math.min(3, Math.floor(seg(t, 0.3, 3.5) * 4));
  return (
    <group>
      {QS.map((q, i) => (
        <group key={i}>
          <group position={[-2.6, 1.6 - i * 0.95, 0]}>
            <RoundedBox args={[3.1, 0.6, 0.15]} radius={0.08}><meshStandardMaterial color={FILLS[i]} /></RoundedBox>
            <Label position={[0, 0, 0.1]} size={0.15} color="#0f172a">{`Q${i + 1}: How do I ${q.replace('card declined?', '').trim() || 'fix a declined card?'}`}</Label>
          </group>
          <group position={[2.6, 1.6 - i * 0.95, 0]}>
            <RoundedBox args={[3.1, 0.6, 0.15]} radius={0.08}><meshStandardMaterial color={FILLS[i]} /></RoundedBox>
            <Label position={[0, 0, 0.1]} size={0.15} color="#0f172a">{`A${i + 1}: ${AS[i]}`}</Label>
          </group>
          <Line points={[[-1.0, 1.6 - i * 0.95, 0.1], [1.0, 1.6 - i * 0.95, 0.1]]} color={i <= k ? COLS[i] : '#e2e8f0'} lineWidth={i <= k ? 3 : 1} />
        </group>
      ))}
      <Label position={[0, -2.1, 0]} size={0.15} color="#475569">each question has exactly one right answer in the batch: a positive pair</Label>
    </group>
  );
}
export function PairsMovie() {
  return (
    <Movie3D duration={4} camera={[0, 0.2, 9.6]} caption={() => 'Training data: (question, correct answer) pairs. Goal: their vectors should point the same way'}>
      <PairsScene />
    </Movie3D>
  );
}

/* ---------- 2. similarity matrix + softmax per row ---------- */
function MatrixScene({ tau, trained, row }: { tau: number; trained: boolean; row: number }) {
  const ang = useMemo(() => (trained ? train(60, 0.1)[60].ang : START), [trained]);
  const S = simMat(ang), P = rowProbs(S, tau);
  const Li = -Math.log(P[row][row]);
  return (
    <group>
      <Circle ang={ang} x={-3.2} y={0.1} R={1.35} highlight={row} />
      <Mat data={S} x={0.35} y={0.9} cell={0.42} title="cosine similarity S" shape={false} rowLabels={['Q1', 'Q2', 'Q3', 'Q4']} colLabels={['A1', 'A2', 'A3', 'A4']} cells={[0, 1, 2, 3].map((i) => ({ r: i, c: i, color: '#bbf7d0' }))} hlRow={row} />
      <Mat data={P} x={3.2} y={0.9} cell={0.42} title={`softmax(S / ${tau}) per row`} shape={false} colLabels={['A1', 'A2', 'A3', 'A4']} hlRow={row} heat />
      <Label position={[1.8, -1.0, 0]} size={0.16} color="#334155">{`Q${row + 1}: loss = −ln p(A${row + 1}) = −ln ${f2(P[row][row])} = ${f2(Li)}`}</Label>
      <Label position={[1.8, -1.45, 0]} size={0.15} color="#b45309">{`batch loss (mean of rows) = ${f2(S.reduce((s, _r, i) => s - Math.log(P[i][i]), 0) / 4)}`}</Label>
      <Label position={[1.8, -1.9, 0]} size={0.13} color="#475569">green diagonal = positives · every other cell in the row = an in-batch negative</Label>
    </group>
  );
}
export function MatrixMovie({ initialTrained = false }: { initialTrained?: boolean }) {
  const [trained, setTrained] = useState(initialTrained);
  const [row, setRow] = useState(0);
  return (
    <Movie3D key={`${trained}${row}`} duration={1} camera={[0, 0.2, 9.6]} caption={() => (trained ? 'After training: each question’s own answer wins its row' : 'Untrained: the right answers do not stand out yet')}
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Model">
            <button type="button" aria-pressed={!trained} onClick={() => setTrained(false)}>Untrained</button>
            <button type="button" aria-pressed={trained} onClick={() => setTrained(true)}>Trained</button>
          </div>
          <div className="lsn-pills" role="group" aria-label="Row">{[0, 1, 2, 3].map((i) => <button key={i} type="button" aria-pressed={row === i} onClick={() => setRow(i)}>{`Q${i + 1}`}</button>)}</div>
        </div>
      }>
      <MatrixScene tau={0.1} trained={trained} row={row} />
    </Movie3D>
  );
}

/* ---------- 3. training moves the points ---------- */
function TrainScene() {
  const t = useSceneTime();
  const hist = useMemo(() => train(60, 0.1), []);
  const k = Math.min(60, Math.floor(seg(t, 0.4, 7.5) * 61));
  const L0 = hist[0].L;
  const pts: Vec3[] = hist.slice(0, k + 1).map((h, i) => [1.3 + (i / 60) * 3.3, -1.6 + (h.L / L0) * 3.0, 0]);
  return (
    <group>
      <Circle ang={hist[k].ang} x={-2.6} y={0.1} R={1.6} />
      <Line points={[[1.3, -1.6, 0], [4.6, -1.6, 0]]} color="#334155" lineWidth={1.6} />
      <Line points={[[1.3, -1.6, 0], [1.3, 1.5, 0]]} color="#334155" lineWidth={1.6} />
      {pts.length > 1 && <Line points={pts} color="#dc2626" lineWidth={3} />}
      <Label position={[2.95, -1.95, 0]} size={0.13} color="#334155">gradient step 0 → 60</Label>
      <Label position={[2.95, 1.85, 0]} size={0.16} color="#b91c1c">{`step ${k}: loss ${f2(hist[k].L)}`}</Label>
    </group>
  );
}
export function TrainMovie() {
  return (
    <Movie3D duration={8} camera={[0, 0.2, 9.6]} caption={() => 'Gradient descent pulls each question toward its answer and pushes it away from the other answers'}>
      <TrainScene />
    </Movie3D>
  );
}

/* ---------- 4. temperature ---------- */
function TempScene({ tau }: { tau: number }) {
  const ang = useMemo(() => train(60, 0.1)[60].ang, []);
  const P = rowProbs(simMat(ang), tau)[0];
  return (
    <group>
      {P.map((p, j) => (
        <group key={j} position={[-2.4 + j * 1.6, -1.6, 0]}>
          <mesh position={[0, (p * 3.2) / 2, 0]}><boxGeometry args={[0.8, Math.max(0.02, p * 3.2), 0.3]} /><meshPhysicalMaterial color={j === 0 ? '#16a34a' : '#cbd5e1'} clearcoat={0.4} /></mesh>
          <Label position={[0, p * 3.2 + 0.2, 0]} size={0.16} color="#0f172a">{f2(p)}</Label>
          <Label position={[0, -0.25, 0]} size={0.15} color={COLS[j]}>{`A${j + 1}`}</Label>
        </group>
      ))}
      <Label position={[0, 2.0, 0]} size={0.17} color="#334155">{`Q1's row after training, softmax(S / τ), τ = ${tau}: loss ${f2(-Math.log(P[0]))}`}</Label>
    </group>
  );
}
export function TempMovie() {
  const [tau, setTau] = useState(0.1);
  return (
    <Movie3D key={tau} duration={1} camera={[0, 0.2, 9.6]} caption={() => (tau < 0.1 ? 'Small τ: tiny similarity gaps become huge probability gaps (sharp)' : tau > 0.5 ? 'Large τ: probabilities stay flat; the loss can never get low' : 'A typical τ ≈ 0.05–0.1')}
      controls={<label className="m3d-range">temperature τ <b>{tau.toFixed(2)}</b><input type="range" min={0.02} max={1} step={0.01} value={tau} onChange={(e) => setTau(Number(e.target.value))} /></label>}>
      <TempScene tau={tau} />
    </Movie3D>
  );
}

/* ---------- 5. hard negatives ---------- */
function HardScene({ hard }: { hard: boolean }) {
  const ang = useMemo(() => train(60, 0.1)[60].ang, []);
  const q = vec(ang[0]);
  const easy = [1, 2, 3].map((j) => q[0] * vec(ang[4 + j])[0] + q[1] * vec(ang[4 + j])[1]);
  const hardSim = Math.cos(0.35); // "Forgot username → email link": very close to A1
  const sims = [q[0] * vec(ang[4])[0] + q[1] * vec(ang[4])[1], ...easy, ...(hard ? [hardSim] : [])];
  const z = sims.map((s) => s / 0.1), l = lse(z);
  const p = z.map((x) => Math.exp(x - l));
  const names = ['A1 (right)', 'A2', 'A3', 'A4', ...(hard ? ['A1′ hard'] : [])];
  return (
    <group>
      {p.map((v, j) => (
        <group key={j} position={[-3.2 + j * 1.6, -1.6, 0]}>
          <mesh position={[0, (v * 3) / 2, 0]}><boxGeometry args={[0.8, Math.max(0.02, v * 3), 0.3]} /><meshPhysicalMaterial color={j === 0 ? '#16a34a' : j === 4 ? '#dc2626' : '#cbd5e1'} clearcoat={0.4} /></mesh>
          <Label position={[0, v * 3 + 0.2, 0]} size={0.15} color="#0f172a">{f2(v)}</Label>
          <Label position={[0, -0.25, 0]} size={0.13} color="#334155">{names[j]}</Label>
        </group>
      ))}
      <Label position={[0, 2.0, 0]} size={0.17} color="#334155">{hard ? `hard negative "Forgot username → email link": loss ${f2(-Math.log(p[0]))} — a strong learning signal` : `only easy negatives: loss ${f2(-Math.log(p[0]))} — almost nothing left to learn`}</Label>
    </group>
  );
}
export function HardMovie() {
  const [hard, setHard] = useState(true);
  return (
    <Movie3D key={String(hard)} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Hard negatives are wrong answers that look right; they teach the fine distinctions'}
      controls={<div className="lsn-pills" role="group" aria-label="Negatives"><button type="button" aria-pressed={!hard} onClick={() => setHard(false)}>Easy negatives only</button><button type="button" aria-pressed={hard} onClick={() => setHard(true)}>Add a hard negative</button></div>}>
      <HardScene hard={hard} />
    </Movie3D>
  );
}
