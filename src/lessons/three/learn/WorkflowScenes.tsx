/** ML workflow companion: real polynomial fits (train vs validation error) and a real leakage experiment with 5-fold CV. */
import { useState } from 'react';
import Movie3D from '../Movie3D';
import { Label } from '../parts';
import { Bar, Dots, Frame, Pills, Poly, Seg, Title } from './ml2Plot';
import { BEST_DEG, CLEAN, CURVE, FOLDS, KSEL, LEAK, mean, NF, NS, polyEval, polyFit, TR, VA } from './workflowMath';

type V3 = [number, number, number];
function FitScene({ d }: { d: number }) {
  const w = polyFit(d);
  const ax = -4.3, aw = 4.2, ay = -0.2, ah = 1.4;
  const at = (x: number, y: number): V3 => [ax + ((x + 1) / 2) * aw, ay + Math.max(-1.6, Math.min(1.6, y)) * ah * 0.75, 0];
  const xs = Array.from({ length: 81 }, (_, i) => -1 + i / 40);
  const bx = 0.7, bw = 3.6, by = -1.8, bh = 3.4, cap = 0.9;
  const pt = (i: number, v: number): V3 => [bx + (i / 11) * bw, by + (Math.min(v, cap) / cap) * bh, 0];
  const c = CURVE[d];
  return (
    <group>
      <Dots pts={VA.map(([x, y]) => at(x, y))} colors="#fdba74" r={0.035} prefix="va" />
      <Dots pts={TR.map(([x, y]) => at(x, y))} colors="#1d4ed8" r={0.07} prefix="tr" />
      <Poly pts={xs.map((x) => at(x, polyEval(w, x)))} color="#0f172a" w={2.5} />
      <Label position={[ax + aw / 2, -2.2, 0]} size={0.12} color="#475569">blue = 14 training points, orange = 60 validation points</Label>
      <Frame x0={bx} y0={by} w={bw} h={bh} xl="polynomial degree 0 → 11" yl="mean squared error (capped)" />
      <Poly pts={CURVE.map((q, i) => pt(i, q.train))} color="#2563eb" w={2.5} />
      <Poly pts={CURVE.map((q, i) => pt(i, q.val))} color="#ea580c" w={2.5} />
      <Seg a={[pt(d, 0)[0], by, 0]} b={[pt(d, 0)[0], by + bh, 0]} color="#0f172a" dashed />
      <Title y={2.2}>{`degree ${d}: train MSE ${c.train.toFixed(3)}, validation MSE ${c.val.toFixed(3)}`}</Title>
    </group>
  );
}
export function FitMovie() {
  const [d, setD] = useState(BEST_DEG);
  return (
    <Movie3D key={d} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Training error always falls with capacity; validation error is the one that tells the truth'}
      controls={<Pills value={d} options={[0, 1, BEST_DEG, 10]} set={setD} label="Degree" fmt={(v) => `degree ${v}`} />}>
      <FitScene d={d} />
    </Movie3D>
  );
}

type Lk = 'select on all data' | 'select inside each fold';
function LeakScene({ m }: { m: Lk }) {
  const sc = m === 'select on all data' ? LEAK : CLEAN;
  return (
    <group>
      {Array.from({ length: FOLDS }, (_, k) => (
        <group key={`f${k}`} position={[-3.9, 1.5 - k * 0.42, 0]}>
          {Array.from({ length: FOLDS }, (__, j) => <mesh key={`b${j}`} position={[j * 0.5, 0, 0]}><boxGeometry args={[0.46, 0.3, 0.06]} /><meshStandardMaterial color={j === k ? '#f97316' : '#93c5fd'} /></mesh>)}
          <Label position={[2.55, 0, 0]} size={0.12} color="#475569" anchorX="left">{`fold ${k + 1}`}</Label>
        </group>
      ))}
      <Label position={[-2.9, -0.7, 0]} size={0.12} color="#475569">orange = held-out fold, blue = train</Label>
      {sc.map((a, k) => <Bar key={`s${k}`} x={0.8 + k * 0.7} y0={-1.8} h={a * 3.4} w={0.5} color={a > 0.7 ? '#dc2626' : '#16a34a'} top={a.toFixed(2)} label={`fold ${k + 1}`} />)}
      <Seg a={[0.4, -1.8 + 0.5 * 3.4, 0]} b={[4.3, -1.8 + 0.5 * 3.4, 0]} color="#64748b" dashed />
      <Label position={[4.3, -1.8 + 0.5 * 3.4 + 0.15, 0]} size={0.11} color="#64748b" anchorX="right">chance 0.5</Label>
      <Title y={2.2}>{`${m}: mean CV accuracy ${mean(sc).toFixed(2)}`}</Title>
      <Label position={[0, -2.45, 0]} size={0.12} color="#475569">{`${NS} samples, ${NF} pure-noise features, labels random; keep the ${KSEL} features most correlated with the label`}</Label>
    </group>
  );
}
export function LeakMovie() {
  const [m, setM] = useState<Lk>('select on all data');
  return (
    <Movie3D key={m} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Leakage: any step that looks at the labels must happen inside the training fold'}
      controls={<Pills value={m} options={['select on all data', 'select inside each fold'] as Lk[]} set={setM} label="Pipeline" />}>
      <LeakScene m={m} />
    </Movie3D>
  );
}
