/**
 * Linear algebra, computed: (1) a 2x2 matrix morphs the unit circle into its image (ellipse or segment), with
 * eigenvectors and singular directions drawn from the real decomposition; (2) power iteration converging to the top eigenvector;
 * (3) a quadratic form surface, positive definite bowl vs indefinite saddle.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrArrow } from './MsrDraw';
import { det, eig2, mul, MSR_MATS, POWER, qf, QF, rank2, svd2, type M2, type MsrMatKey } from './MsrLinAlgMath';
import { at, f2, Frame, Pills, Poly, type Box } from './ml1Plot';

const PB: Box = { x0: -4.4, y0: -2.3, w: 4.4, h: 4.4, xr: [-3.2, 3.2], yr: [-3.2, 3.2] };
const lerpM = (M: M2, s: number): M2 => [[1 + (M[0][0] - 1) * s, M[0][1] * s], [M[1][0] * s, 1 + (M[1][1] - 1) * s]];

function TransformScene({ k }: { k: MsrMatKey }) {
  const t = useSceneTime();
  const s = ease(seg(t, 0.4, 3.4));
  const M = MSR_MATS[k].M, Mt = lerpM(M, s);
  const circ = Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * 2 * Math.PI; return [Math.cos(a), Math.sin(a)] as [number, number]; });
  const img = circ.map((v) => mul(Mt, v));
  const e = eig2(M), sv = svd2(M), o = at(PB, 0, 0, 0.05);
  const e1 = mul(Mt, [1, 0]), e2 = mul(Mt, [0, 1]);
  return (
    <group>
      <Frame b={PB} xl="x₁" yl="x₂" />
      <Poly b={PB} xy={circ} color="#94a3b8" width={1.4} />
      <Poly b={PB} xy={img} color="#2563eb" width={2.6} z={0.06} />
      <MsrArrow from={o} to={at(PB, e1[0], e1[1], 0.08)} color="#ea580c" />
      <MsrArrow from={o} to={at(PB, e2[0], e2[1], 0.08)} color="#16a34a" />
      {e && e.map((x, i) => (
        <Line key={`ev${i}`} points={[at(PB, -3 * x.v[0], -3 * x.v[1], 0.03), at(PB, 3 * x.v[0], 3 * x.v[1], 0.03)]} color="#a855f7" lineWidth={1.2} dashed dashSize={0.12} gapSize={0.08} />
      ))}
      <Label position={[2.4, 1.9, 0]} size={0.15} color="#0f172a">{`${MSR_MATS[k].name}: [[${M[0].join(', ')}], [${M[1].join(', ')}]]`}</Label>
      <Label position={[2.4, 1.35, 0]} size={0.13} color="#ea580c">orange = A·e₁ (first column)</Label>
      <Label position={[2.4, 1.05, 0]} size={0.13} color="#16a34a">green = A·e₂ (second column)</Label>
      <Label position={[2.4, 0.5, 0]} size={0.13} color="#334155">{`det = ${f2(det(M))}, rank = ${rank2(M)}`}</Label>
      <Label position={[2.4, 0.15, 0]} size={0.13} color="#a855f7">{e ? `eigenvalues ${e.map((x) => f2(x.l)).join(' and ')} (dashed lines)` : 'no real eigenvalues'}</Label>
      <Label position={[2.4, -0.2, 0]} size={0.13} color="#334155">{`singular values ${sv.map((x) => f2(x.s)).join(' and ')}`}</Label>
      <Label position={[2.4, -0.75, 0]} size={0.12} color="#475569">grey circle = all unit vectors</Label>
      <Label position={[2.4, -1.05, 0]} size={0.12} color="#475569">blue = where A sends them</Label>
      <Label position={[2.4, -1.35, 0]} size={0.12} color="#475569">ellipse half-axes = singular values</Label>
    </group>
  );
}
export function MsrTransformMovie({ start = 'sym' as MsrMatKey }) {
  const [k, setK] = useState<MsrMatKey>(start);
  return (
    <Movie3D key={k} duration={4} camera={[0, 0.2, 9.6]} caption={() => 'A matrix is a function: it sends the unit circle to an ellipse (or flattens it to a segment)'}
      controls={<Pills label="Matrix" opts={['sym', 'shear', 'rank1'] as MsrMatKey[]} value={k} set={setK} name={(v) => MSR_MATS[v].name} />}>
      <TransformScene k={k} />
    </Movie3D>
  );
}

const RB: Box = { x0: 1.2, y0: -1.6, w: 3.2, h: 2.6, xr: [0, 8], yr: [1.8, 3.2] };
function PowerScene() {
  const t = useSceneTime();
  const n = Math.min(POWER.length - 1, Math.floor(seg(t, 0.3, 6) * POWER.length));
  const o = at(PB, 0, 0, 0.05);
  return (
    <group>
      <Frame b={PB} xl="x₁" yl="x₂" />
      <Line points={[at(PB, -3, -3, 0.03), at(PB, 3, 3, 0.03)]} color="#a855f7" lineWidth={1.2} dashed dashSize={0.12} gapSize={0.08} />
      {POWER.slice(0, n + 1).map((p, i) => (
        <MsrArrow key={`pw${i}`} from={o} to={at(PB, 2.6 * p.v[0], 2.6 * p.v[1], 0.05 + i * 0.01)} color={i === n ? '#ea580c' : '#cbd5e1'} width={i === n ? 3 : 1.6} />
      ))}
      <Label position={[-2.2, 2.25, 0]} size={0.14} color="#334155">{`v_${n}: ${f2(POWER[n].angErr)}° from the top eigenvector`}</Label>
      <Frame b={RB} title={`Rayleigh quotient vᵀAv = ${POWER[n].ray.toFixed(4)}`} xl="iteration k" />
      <Poly b={RB} xy={POWER.slice(0, n + 1).map((p, i) => [i, p.ray])} color="#2563eb" />
      <Poly b={RB} xy={[[0, 3], [8, 3]]} color="#a855f7" width={1} />
      <Label position={[2.8, -2.35, 0]} size={0.12} color="#475569">purple line = true top eigenvalue 3</Label>
    </group>
  );
}
export function MsrPowerMovie() {
  return (
    <Movie3D duration={6.5} camera={[0, 0.2, 9.6]} caption={() => 'Power iteration: multiply by A, renormalise, repeat; the error shrinks by λ₂/λ₁ = 1/3 each step'}>
      <PowerScene />
    </Movie3D>
  );
}

type QK = 'pd' | 'indef';
function QuadScene({ k }: { k: QK }) {
  const t = useSceneTime();
  const A = QF[k], ry = seg(t, 0.2, 5) * 0.9;
  const N = 14, lines: [number, number, number][][] = [];
  const P = (x: number, y: number): [number, number, number] => [x * 1.6, Math.max(-2.2, Math.min(2.2, qf(A, x, y) * 0.35)) - 0.4, y * 1.6];
  for (let i = 0; i <= N; i++) {
    const u = -1 + (2 * i) / N;
    lines.push(Array.from({ length: N + 1 }, (_, j) => P(u, -1 + (2 * j) / N)));
    lines.push(Array.from({ length: N + 1 }, (_, j) => P(-1 + (2 * j) / N, u)));
  }
  const e = eig2(A)!;
  return (
    <group>
      <group position={[-1.2, 0, 0]} rotation={[0.45, ry, 0]}>
        {lines.map((l, i) => <Line key={`q${i}`} points={l} color={k === 'pd' ? '#2563eb' : '#ea580c'} lineWidth={1.2} />)}
      </group>
      <Label position={[3.0, 1.6, 0]} size={0.15} color="#0f172a">{`f(x) = xᵀAx, A = [[${A[0].join(', ')}], [${A[1].join(', ')}]]`}</Label>
      <Label position={[3.0, 1.1, 0]} size={0.13} color="#334155">{`eigenvalues ${e.map((x) => f2(x.l)).join(' and ')}`}</Label>
      <Label position={[3.0, 0.7, 0]} size={0.13} color="#334155">{k === 'pd' ? 'all positive: a bowl, one minimum' : 'mixed signs: a saddle'}</Label>
      <Label position={[3.0, 0.3, 0]} size={0.13} color="#334155">{k === 'pd' ? 'positive definite' : 'indefinite'}</Label>
    </group>
  );
}
export function MsrQuadMovie() {
  const [k, setK] = useState<QK>('pd');
  return (
    <Movie3D key={k} duration={5} camera={[0, 0.2, 9.6]} caption={() => 'The signs of the eigenvalues decide the shape of a quadratic form'}
      controls={<Pills label="Matrix" opts={['pd', 'indef'] as QK[]} value={k} set={setK} name={(v) => (v === 'pd' ? 'positive definite' : 'indefinite')} />}>
      <QuadScene k={k} />
    </Movie3D>
  );
}
