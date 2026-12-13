/**
 * Linear algebra from first principles, on one running example: the vector a = (3, 1) and the matrix A = [[2, 1], [0, 1]].
 * Every symbol the lesson text mentions is drawn and labelled on the stage; every number is computed here.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard } from '../iso';
import { Pills } from './ml1Plot';
import { det, mul, type M2 } from './MsrLinAlgMath';

type V = [number, number];
export const A_VEC: V = [3, 1];
export const B_VEC: V = [1, 2];
export const A_MAT: M2 = [[2, 1], [0, 1]];
export const RANK1: M2 = [[1, 2], [0.5, 1]];
export const len = (v: V) => Math.hypot(v[0], v[1]);
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1];
const f2 = (v: number) => (Math.abs(v) < 0.005 ? '0' : Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : v.toFixed(2));

const U = 0.5;
const O: Vec3 = [-2.0, -0.25, 0];
const P = (v: V, z = 0): Vec3 => [O[0] + v[0] * U, O[1] + v[1] * U, z];
const C = { a: '#ea580c', b: '#2563eb', sum: '#7c3aed', e1: '#dc2626', e2: '#16a34a', grid: '#e2e8f0', axis: '#94a3b8', ink: '#0f172a' };
const lerpM = (M: M2, t: number): M2 => [[lerp(1, M[0][0], t), lerp(0, M[0][1], t)], [lerp(0, M[1][0], t), lerp(1, M[1][1], t)]];

function Arrow({ from = [0, 0], to, color, width = 3.2, label, labelAt = 1, dashed = false, side = 1 }: { from?: V; to: V; color: string; width?: number; label?: string; labelAt?: number; dashed?: boolean; side?: 1 | -1 }) {
  const a = P(from, 0.03), b = P(to, 0.03);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (L < 1e-4) return null;
  const head = Math.min(0.2, L * 0.4);
  const tip: Vec3 = [b[0] - Math.cos(ang) * head * 0.5, b[1] - Math.sin(ang) * head * 0.5, 0.03];
  const lp: Vec3 = [lerp(a[0], b[0], labelAt) - side * Math.sin(ang) * 0.26, lerp(a[1], b[1], labelAt) + side * Math.cos(ang) * 0.26, 0.05];
  return (
    <group>
      <Line points={[a, [b[0] - Math.cos(ang) * head, b[1] - Math.sin(ang) * head, 0.03]]} color={color} lineWidth={width} dashed={dashed} dashSize={0.1} gapSize={0.07} />
      <mesh position={tip} rotation={[0, 0, ang - Math.PI / 2]}><coneGeometry args={[head * 0.45, head, 16]} /><meshBasicMaterial color={color} /></mesh>
      {label && <Label position={lp} size={0.15} color={color}>{label}</Label>}
    </group>
  );
}

/** the coordinate grid, optionally transformed by a matrix (linear maps send lines to lines, so endpoints are enough) */
function Grid({ M = [[1, 0], [0, 1]], n = 4, color = C.grid }: { M?: M2; n?: number; color?: string }) {
  const lines: Vec3[][] = [];
  for (let k = -n; k <= n; k++) {
    lines.push([P(mul(M, [k, -n])), P(mul(M, [k, n]))]);
    lines.push([P(mul(M, [-n, k])), P(mul(M, [n, k]))]);
  }
  return (
    <group>
      {lines.map((l, i) => <Line key={i} points={l} color={color} lineWidth={1} />)}
      <Line points={[P(mul(M, [-n, 0])), P(mul(M, [n, 0]))]} color={C.axis} lineWidth={1.6} />
      <Line points={[P(mul(M, [0, -n])), P(mul(M, [0, n]))]} color={C.axis} lineWidth={1.6} />
    </group>
  );
}
function Clip({ children }: { children: React.ReactNode }) {
  return <group>{children}<mesh position={[O[0], O[1], -0.05]}><planeGeometry args={[30, 30]} /><meshBasicMaterial color="#ffffff" /></mesh></group>;
}

/* 1. a vector: walk 3 right, 1 up, then the arrow */
function VectorScene() {
  const t = useSceneTime();
  const wx = ease(seg(t, 0.3, 1.4)), wy = ease(seg(t, 1.5, 2.3)), ar = ease(seg(t, 2.5, 3.2));
  return (
    <Clip>
      <Grid />
      <Line points={[P([0, 0], 0.02), P([3 * wx, 0], 0.02)]} color={C.e1} lineWidth={3} dashed dashSize={0.1} gapSize={0.06} />
      {wx > 0.95 && <Label position={[P([1.5, 0])[0], P([0, 0])[1] - 0.22, 0.05]} size={0.14} color={C.e1}>3 steps right</Label>}
      {wy > 0 && <Line points={[P([3, 0], 0.02), P([3, wy], 0.02)]} color={C.e2} lineWidth={3} dashed dashSize={0.1} gapSize={0.06} />}
      {wy > 0.95 && <Label position={[P([3, 0])[0] + 0.62, P([0, 0.5])[1], 0.05]} size={0.14} color={C.e2}>1 step up</Label>}
      {ar > 0 && <Arrow to={[3 * ar, 1 * ar]} color={C.a} label={ar > 0.9 ? 'a = (3, 1)' : undefined} labelAt={0.55} />}
      <mesh position={P([0, 0], 0.04)}><circleGeometry args={[0.06, 16]} /><meshBasicMaterial color={C.ink} /></mesh>
      <Label position={[P([0, 0])[0] - 0.55, P([0, 0])[1] + 0.2, 0.05]} size={0.12} color="#475569">origin (0, 0)</Label>
      {ar > 0.9 && <DataCard position={[3.6, 1.1, 0]} title="vector a" tone="amber" rows={['a = (3, 1)', 'direction: the way it points', 'length |a| = √(3² + 1²)', `        = ${f2(len(A_VEC))}`]} />}
    </Clip>
  );
}

/* 2. adding and scaling */
function AddScene() {
  const t = useSceneTime();
  const slide = ease(seg(t, 0.8, 2.0)), sum = ease(seg(t, 2.2, 2.9)), sc = ease(seg(t, 3.6, 4.6));
  const s: V = [A_VEC[0] + B_VEC[0], A_VEC[1] + B_VEC[1]];
  const bFrom: V = [A_VEC[0] * slide, A_VEC[1] * slide];
  return (
    <Clip>
      <Grid />
      {t < 3.4 ? (
        <group>
          <Arrow to={A_VEC} color={C.a} label="a = (3, 1)" labelAt={0.5} />
          <Arrow from={bFrom} to={[bFrom[0] + B_VEC[0], bFrom[1] + B_VEC[1]]} color={C.b} label="b = (1, 2)" labelAt={0.5} />
          {sum > 0 && <Arrow to={[s[0] * sum, s[1] * sum]} color={C.sum} label={sum > 0.9 ? 'a + b = (4, 3)' : undefined} labelAt={0.45} />}
          <DataCard position={[3.7, 1.1, 0]} title="add: tip to tail" tone="violet" rows={['a + b = (3 + 1, 1 + 2)', '      = (4, 3)', 'add matching entries']} />
        </group>
      ) : (
        <group>
          <Arrow to={[A_VEC[0] * (1 + sc), A_VEC[1] * (1 + sc)]} color={C.a} label={sc > 0.9 ? '2a = (6, 2)' : 'a'} labelAt={0.6} />
          <DataCard position={[3.7, 1.1, 0]} title="scale: multiply by a number" tone="amber" rows={['2a = (2·3, 2·1) = (6, 2)', 'same direction,', 'twice as long']} />
        </group>
      )}
    </Clip>
  );
}

/* 3. dot product: the shadow of b on a */
const ANGLES = [0, 45, 90, 135, 180] as const;
function DotScene({ deg }: { deg: number }) {
  const t = useSceneTime();
  const th = (lerp(deg === 0 ? 0 : deg - 30, deg, ease(seg(t, 0.1, 1.2))) * Math.PI) / 180;
  const a: V = [3, 0], bl = 2.4, b: V = [bl * Math.cos(th), bl * Math.sin(th)];
  const shadow = bl * Math.cos(th);
  const d = 3 * shadow;
  return (
    <Clip>
      <Grid />
      {Math.abs(shadow) > 0.02 && <Line points={[P([0, 0], 0.025), P([shadow, 0], 0.025)]} color={C.sum} lineWidth={9} transparent opacity={0.55} />}
      <Line points={[P(b, 0.02), P([shadow, 0], 0.02)]} color="#64748b" lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
      <Arrow to={a} color={C.a} label="a" labelAt={1.05} />
      <Arrow to={b} color={C.b} label="b" labelAt={1.08} />
      <Label position={[P([shadow / 2, 0])[0], P([0, 0])[1] - 0.25, 0.05]} size={0.13} color={C.sum}>{`shadow of b on a = ${f2(shadow)}`}</Label>
      <Label position={[P([0.9 * Math.cos(th / 2), 0.9 * Math.sin(th / 2)])[0] + 0.1, P([0.9 * Math.cos(th / 2), 0.9 * Math.sin(th / 2)])[1], 0.05]} size={0.13} color={C.ink}>{`θ = ${Math.round((th * 180) / Math.PI)}°`}</Label>
      <DataCard position={[3.7, 1.0, 0]} title="a · b = |a| × shadow" tone={d > 0.01 ? 'teal' : d < -0.01 ? 'rose' : 'slate'}
        rows={[`|a| = 3, |b| = 2.4`, `cos θ = ${f2(Math.cos(th))}`, `shadow = |b| cos θ = ${f2(shadow)}`, `a · b = 3 × ${f2(shadow)} = ${f2(d)}`, d > 0.01 ? 'same direction → positive' : d < -0.01 ? 'opposite → negative' : 'perpendicular → zero']} />
    </Clip>
  );
}

/* 4. basis vectors: a = 3·e1 + 1·e2 */
function BasisScene() {
  const t = useSceneTime();
  const k = Math.min(4, Math.floor(seg(t, 0.8, 3.6) * 4.999));
  return (
    <Clip>
      <Grid />
      <Arrow to={[1, 0]} color={C.e1} label="e₁ = (1, 0)" labelAt={0.5} side={-1} />
      <Arrow to={[0, 1]} color={C.e2} label="e₂ = (0, 1)" labelAt={1.15} />
      {[1, 2].map((i) => k > i - 1 && <Arrow key={i} from={[i, 0]} to={[i + 1, 0]} color={C.e1} width={2.4} />)}
      {k >= 3 && <Arrow from={[3, 0]} to={[3, 1]} color={C.e2} width={2.4} />}
      {k >= 4 && <Arrow to={A_VEC} color={C.a} label="a = 3e₁ + 1e₂" labelAt={1.3} />}
      <DataCard position={[3.7, 1.0, 0]} title="basis = the building blocks" tone="slate"
        rows={['e₁: one step right', 'e₂: one step up', 'every vector is a mix:', '(3, 1) = 3·e₁ + 1·e₂']} />
    </Clip>
  );
}

/* 5. a matrix moves the whole grid; its columns are where e1 and e2 land */
export const MATS: Record<string, { name: string; M: M2 }> = {
  A: { name: 'A = [2 1; 0 1]', M: A_MAT },
  stretch: { name: 'stretch', M: [[2, 0], [0, 1]] },
  rotate: { name: 'rotate 90°', M: [[0, -1], [1, 0]] },
  rank1: { name: 'rank 1', M: RANK1 },
};
const MAT_KEYS = ['A', 'stretch', 'rotate', 'rank1'] as const;
function MatrixScene({ k, showA = true, circle = false }: { k: string; showA?: boolean; circle?: boolean }) {
  const t = useSceneTime();
  const u = ease(seg(t, 0.6, 2.6));
  const { M } = MATS[k];
  const Mt = lerpM(M, u);
  const c1: V = [Mt[0][0], Mt[1][0]], c2: V = [Mt[0][1], Mt[1][1]];
  const Aa = mul(Mt, A_VEC);
  const ring = Array.from({ length: 49 }, (_, i) => { const q = (i / 48) * Math.PI * 2; return P(mul(Mt, [Math.cos(q) * 1.6, Math.sin(q) * 1.6]), 0.02); });
  const done = u > 0.98;
  return (
    <Clip>
      <Grid color="#f1f5f9" />
      <Grid M={Mt} color="#c7d2fe" />
      {circle && <Line points={ring} color={C.sum} lineWidth={2.6} />}
      <Arrow to={c1} color={C.e1} label={done ? `A e₁ = (${f2(c1[0])}, ${f2(c1[1])})` : 'e₁'} labelAt={0.9} side={-1} />
      <Arrow to={c2} color={C.e2} label={done ? `A e₂ = (${f2(c2[0])}, ${f2(c2[1])})` : 'e₂'} labelAt={1.25} />
      {showA && !circle && <Arrow to={Aa} color={C.a} label={done ? `A a = (${f2(Aa[0])}, ${f2(Aa[1])})` : 'a'} labelAt={0.85} />}
      <DataCard position={[3.75, 1.05, 0]} title={MATS[k].name} tone="violet"
        rows={[`column 1 = (${M[0][0]}, ${M[1][0]}) = where e₁ lands`, `column 2 = (${M[0][1]}, ${M[1][1]}) = where e₂ lands`,
          circle ? (Math.abs(det(M)) < 1e-9 ? 'circle → a line segment' : 'circle → ellipse') : `A a = 3·(col 1) + 1·(col 2)`, circle ? `area × ${f2(det(M))} (determinant)` : `= (${f2(mul(M, A_VEC)[0])}, ${f2(mul(M, A_VEC)[1])})`]} />
    </Clip>
  );
}

/* 6. multiply with numbers: each output entry is a row · a */
function MultiplyScene() {
  const t = useSceneTime();
  const r = Math.min(2, Math.floor(seg(t, 0.4, 3.0) * 2.999));
  const out = mul(A_MAT, A_VEC);
  const rows = [
    `A = [2 1; 0 1],  a = (3, 1)`,
    `row 1 = (2, 1),  row 2 = (0, 1)`,
    r >= 1 ? `row 1 · a = 2·3 + 1·1 = ${out[0]}` : ' ',
    r >= 2 ? `row 2 · a = 0·3 + 1·1 = ${out[1]}` : ' ',
    r >= 2 ? `A a = (${out[0]}, ${out[1]})` : ' ',
  ];
  return (
    <Clip>
      <Grid color="#f1f5f9" />
      <Arrow to={A_VEC} color={C.a} label="a = (3, 1)" labelAt={0.5} />
      {r >= 2 && <Arrow to={out} color={C.sum} label={`A a = (${out[0]}, ${out[1]})`} labelAt={0.7} />}
      <DataCard position={[3.7, 1.0, 0]} title="matrix × vector, by numbers" tone="violet" rows={rows} />
    </Clip>
  );
}

const movie = (node: React.ReactNode, dur: number, cap: string, controls?: React.ReactNode, key?: string | number) => (
  <Movie3D key={key} duration={dur} camera={[0, 0, 9.6]} fit={5.8} caption={() => cap} controls={controls}>{node}</Movie3D>
);
export const VectorMovie = () => movie(<VectorScene />, 3.6, 'A vector is a list of numbers, drawn as an arrow from the origin');
export const AddMovie = () => movie(<AddScene />, 5, 'Add: put b at the tip of a. Scale: stretch the arrow.');
export function DotMovie() {
  const [d, setD] = useState<number>(45);
  return movie(<DotScene deg={d} />, 1.4, 'The dot product = length of a × the shadow b casts on a', <Pills label="Angle θ" opts={ANGLES} value={d as (typeof ANGLES)[number]} set={setD} name={(v) => `${v}°`} />, d);
}
export const BasisMovie = () => movie(<BasisScene />, 4, 'e₁ and e₂ are the basis: every vector is built from them');
export function MatrixMovie({ start = 'A', circle = false }: { start?: string; circle?: boolean }) {
  const [k, setK] = useState<string>(start);
  return movie(<MatrixScene k={k} circle={circle} />, 3, circle ? 'Every point on the circle moves; together they form an ellipse' : 'The matrix moves every point of the grid; e₁ and e₂ land on its columns',
    <Pills label="Matrix" opts={MAT_KEYS} value={k as (typeof MAT_KEYS)[number]} set={setK} name={(v) => MATS[v].name.split(' =')[0]} />, k + String(circle));
}
export const MultiplyMovie = () => movie(<MultiplyScene />, 3.4, 'Each output number is one row of A dotted with a');
