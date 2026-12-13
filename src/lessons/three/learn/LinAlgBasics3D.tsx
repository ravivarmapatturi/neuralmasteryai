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
const O: Vec3 = [-3.2, -0.4, 0];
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
function Grid({ M = [[1, 0], [0, 1]], x0 = -3, x1 = 7, y0 = -3, y1 = 4, color = C.grid }: { M?: M2; x0?: number; x1?: number; y0?: number; y1?: number; color?: string }) {
  const lines: Vec3[][] = [];
  for (let k = x0; k <= x1; k++) lines.push([P(mul(M, [k, y0])), P(mul(M, [k, y1]))]);
  for (let k = y0; k <= y1; k++) lines.push([P(mul(M, [x0, k])), P(mul(M, [x1, k]))]);
  return (
    <group>
      {lines.map((l, i) => <Line key={i} points={l} color={color} lineWidth={1} />)}
      <Line points={[P(mul(M, [x0, 0])), P(mul(M, [x1, 0]))]} color={C.axis} lineWidth={1.6} />
      <Line points={[P(mul(M, [0, y0])), P(mul(M, [0, y1]))]} color={C.axis} lineWidth={1.6} />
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
function Arrow3({ base, h, color, label }: { base: V; h: number; color: string; label?: string }) {
  const a = P(base, 0), z0 = 0, z1 = h * U;
  if (h <= 0.001) return null;
  return (
    <group>
      <Line points={[[a[0], a[1], z0], [a[0], a[1], z1 - 0.12]]} color={color} lineWidth={3.2} />
      <mesh position={[a[0], a[1], z1 - 0.06]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.07, 0.16, 16]} /><meshBasicMaterial color={color} /></mesh>
      {label && <Label position={[a[0] - 0.75, a[1] + 0.1, z1 + 0.1]} size={0.15} color={color}>{label}</Label>}
    </group>
  );
}
function BasisScene() {
  const t = useSceneTime();
  const k = Math.min(4, Math.floor(seg(t, 0.8, 3.6) * 4.999));
  const tilt = ease(seg(t, 4.4, 5.6));
  const z = ease(seg(t, 5.8, 7.0)) * 2;
  const in3d = tilt > 0.02;
  return (
    <group>
      <group position={O} rotation={[-1.05 * tilt, 0, -0.55 * tilt]}>
        <group position={[-O[0], -O[1], 0]}>
          <Grid />
          <Arrow to={[1, 0]} color={C.e1} label="e₁ = (1, 0)" labelAt={0.5} side={-1} />
          <Arrow to={[0, 1]} color={C.e2} label={in3d ? undefined : 'e₂ = (0, 1)'} labelAt={1.15} />
          {[1, 2].map((i) => k > i - 1 && <Arrow key={i} from={[i, 0]} to={[i + 1, 0]} color={C.e1} width={2.4} />)}
          {k >= 3 && <Arrow from={[3, 0]} to={[3, 1]} color={C.e2} width={2.4} />}
          {k >= 4 && !in3d && <Arrow to={A_VEC} color={C.a} label="a = 3e₁ + 1e₂" labelAt={1.3} />}
          {in3d && <Arrow3 base={[0, 0]} h={tilt} color={C.b} label={tilt > 0.9 ? 'e₃ = (0, 0, 1)' : undefined} />}
          {z > 0 && <Arrow3 base={[3, 1]} h={z} color={C.b} label={z > 1.9 ? '(3, 1, 2) = 3e₁ + 1e₂ + 2e₃' : undefined} />}
        </group>
      </group>
      <DataCard position={[3.7, 1.0, 0]} title="basis = the building blocks" tone="slate"
        rows={in3d ? ['3D needs a third block:', 'e₁ = (1, 0, 0)  right', 'e₂ = (0, 1, 0)  forward', 'e₃ = (0, 0, 1)  up', '(3, 1, 2) = 3e₁ + 1e₂ + 2e₃'] : ['2D: two blocks', 'e₁ = (1, 0)  one step right', 'e₂ = (0, 1)  one step up', '(3, 1) = 3·e₁ + 1·e₂']} />
    </group>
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
  const sq = ([[0, 0], [1, 0], [1, 1], [0, 1]] as V[]);
  const t = useSceneTime();
  const u = ease(seg(t, 0.6, 2.6));
  const { M } = MATS[k];
  const Mt = lerpM(M, u);
  const c1: V = [Mt[0][0], Mt[1][0]], c2: V = [Mt[0][1], Mt[1][1]];
  const Aa = mul(Mt, A_VEC);
    const done = u > 0.98;
  return (
    <Clip>
      <Grid color="#f1f5f9" />
      <Grid M={Mt} color="#c7d2fe" />
      {circle && (
        <group>
          <mesh><bufferGeometry attach="geometry" onUpdate={(g) => g.computeBoundingSphere()}>
            <bufferAttribute attach="attributes-position" args={[new Float32Array([0, 1, 2, 0, 2, 3].flatMap((i) => P(mul(Mt, sq[i]), 0.015))), 3]} />
          </bufferGeometry><meshBasicMaterial color={C.sum} transparent opacity={0.25} side={2} /></mesh>
          <Line points={[0, 1, 2, 3, 0].map((i) => P(mul(Mt, sq[i]), 0.02))} color={C.sum} lineWidth={2.4} />
          <Label position={[P(mul(Mt, [0.5, 0.5]))[0] + 0.05, P(mul(Mt, [0.5, 0.5]))[1] + 0.02, 0.05]} size={0.13} color={C.sum}>{`area ${f2(det(Mt))}`}</Label>
        </group>
      )}
      <Arrow to={c1} color={C.e1} label={done ? `A e₁ = (${f2(c1[0])}, ${f2(c1[1])})` : 'e₁'} labelAt={0.9} side={-1} />
      <Arrow to={c2} color={C.e2} label={done ? `A e₂ = (${f2(c2[0])}, ${f2(c2[1])})` : 'e₂'} labelAt={1.25} />
      {showA && !circle && <Arrow to={Aa} color={C.a} label={done ? `A a = (${f2(Aa[0])}, ${f2(Aa[1])})` : 'a'} labelAt={0.85} />}
      <DataCard position={[3.75, 1.05, 0]} title={MATS[k].name} tone="violet"
        rows={[`column 1 = (${M[0][0]}, ${M[1][0]}) = where e₁ lands`, `column 2 = (${M[0][1]}, ${M[1][1]}) = where e₂ lands`,
          circle ? (Math.abs(det(M)) < 1e-9 ? '1×1 square → flat line, area 0' : `1×1 square → area ${f2(det(M))}`) : `A a = 3·(col 1) + 1·(col 2)`, circle ? `determinant = ${M[0][0]}·${M[1][1]} − ${M[0][1]}·${M[1][0]} = ${f2(det(M))}` : `= (${f2(mul(M, A_VEC)[0])}, ${f2(mul(M, A_VEC)[1])})`]} />
    </Clip>
  );
}

/* 6. multiply with numbers: each output entry is a row · a */
/* number cells drawn in the scene: a matrix or a vector with brackets, cells can light up */
const CELL = 0.62;
export function Cells({ at, vals, hi = () => false, tone = '#7c3aed', label }: { at: Vec3; vals: (number | string)[][]; hi?: (r: number, c: number) => boolean; tone?: string; label?: string }) {
  const R = vals.length, K = vals[0].length, w = K * CELL, h = R * CELL;
  const x0 = at[0] - w / 2, y0 = at[1] + h / 2;
  const br = (x: number, d: number): Vec3[] => [[x + d * 0.12, y0 + 0.05, 0.02], [x, y0 + 0.05, 0.02], [x, y0 - h - 0.05, 0.02], [x + d * 0.12, y0 - h - 0.05, 0.02]];
  return (
    <group>
      {vals.map((row, r) => row.map((v, c) => {
        const on = hi(r, c);
        return (
          <group key={`${r}${c}`} position={[x0 + (c + 0.5) * CELL, y0 - (r + 0.5) * CELL, 0]}>
            <mesh><planeGeometry args={[CELL - 0.06, CELL - 0.06]} /><meshBasicMaterial color={on ? tone : '#f8fafc'} transparent opacity={on ? 0.22 : 1} /></mesh>
            <Label position={[0, 0, 0.03]} size={0.24} color={on ? tone : C.ink}>{String(v)}</Label>
          </group>
        );
      }))}
      <Line points={br(x0 - 0.04, 1)} color={C.ink} lineWidth={2} />
      <Line points={br(x0 + w + 0.04, -1)} color={C.ink} lineWidth={2} />
      {label && <Label position={[at[0], y0 + 0.32, 0.03]} size={0.15} color="#475569">{label}</Label>}
    </group>
  );
}

/* What a matrix is: a grid of numbers with rows and columns, and a machine that turns one vector into another */
function MatrixIntroScene() {
  const t = useSceneTime();
  const showRows = seg(t, 0.8, 1.2) > 0, showCols = seg(t, 1.8, 2.2) > 0;
  const go = ease(seg(t, 3.0, 4.6));
  const out = mul(A_MAT, A_VEC);
  return (
    <group>
      <Cells at={[-2.6, 0.9, 0]} vals={A_MAT} label="the matrix A" hi={(r, c) => (showCols && t < 2.8 ? c === 0 : showRows && t < 1.8 ? r === 0 : false)} tone={showCols ? C.e1 : C.sum} />
      {showRows && t < 1.8 && <Label position={[-4.25, 1.2, 0.03]} size={0.15} color={C.sum}>row 1 →</Label>}
      {showCols && t < 2.8 && <Label position={[-2.9, -0.65, 0.03]} size={0.15} color={C.e1}>↑ column 1</Label>}
      <Label position={[-2.6, -1.25, 0.03]} size={0.13} color="#475569">2 rows × 2 columns of numbers</Label>
      {/* the machine */}
      <mesh position={[1.4, 0.2, -0.05]}><boxGeometry args={[1.5, 1.2, 0.3]} /><meshStandardMaterial color="#ede9fe" /></mesh>
      <Label position={[1.4, 0.35, 0.15]} size={0.3} color={C.sum}>A</Label>
      <Label position={[1.4, -0.05, 0.15]} size={0.12} color="#475569">multiply by A</Label>
      {go < 0.5 && <Cells at={[lerp(-0.9, 0.2, go * 2), 0.2, 0.2]} vals={[[3], [1]]} label="vector in: a" tone={C.a} />}
      {go > 0.5 && <Cells at={[lerp(2.2, 3.6, (go - 0.5) * 2), 0.2, 0.2]} vals={[[out[0]], [out[1]]]} label="vector out: A a" tone={C.sum} hi={() => true} />}
    </group>
  );
}

/* Multiplying, cell by cell: row 1 · a, then row 2 · a, then the arrow */
function MultiplyScene() {
  const t = useSceneTime();
  const out = mul(A_MAT, A_VEC);
  const r1 = seg(t, 0.6, 1.0) > 0, r2 = seg(t, 2.0, 2.4) > 0, fin = seg(t, 3.4, 3.8) > 0;
  const row = r2 ? 1 : r1 ? 0 : -1;
  return (
    <group>
      <group position={[-1.2, 0, 0]} scale={0.8}>
        <Grid color="#f1f5f9" />
        <Arrow to={A_VEC} color={C.a} label="a = (3, 1)" labelAt={0.5} />
        {fin && <Arrow to={out} color={C.sum} label={`A a = (${out[0]}, ${out[1]})`} labelAt={0.75} />}
      </group>
      <Cells at={[1.5, 1.2, 0]} vals={A_MAT} label="A" hi={(r) => r === row && !fin} />
      <Label position={[2.4, 1.2, 0.03]} size={0.26} color={C.ink}>×</Label>
      <Cells at={[3.0, 1.2, 0]} vals={[[3], [1]]} label="a" tone={C.a} hi={() => row >= 0 && !fin} />
      <Label position={[3.6, 1.2, 0.03]} size={0.26} color={C.ink}>=</Label>
      <Cells at={[4.2, 1.2, 0]} vals={[[r1 ? out[0] : '?'], [r2 ? out[1] : '?']]} label="A a" hi={(r) => r === row && !fin} />
      {r1 && <Label position={[2.8, 0.05, 0.03]} size={0.16} color={row === 0 ? C.sum : '#475569'}>{`row 1 · a = 2×3 + 1×1 = ${out[0]}`}</Label>}
      {r2 && <Label position={[2.8, -0.35, 0.03]} size={0.16} color={row === 1 && !fin ? C.sum : '#475569'}>{`row 2 · a = 0×3 + 1×1 = ${out[1]}`}</Label>}
      {fin && <Label position={[2.8, -0.85, 0.03]} size={0.16} color={C.sum}>{`so A moves a = (3, 1) to (${out[0]}, ${out[1]})`}</Label>}
    </group>
  );
}

/* Where e1 and e2 go: multiply A by each building block, they land on the columns; then a = 3e1 + 1e2 follows */
function ColumnsScene() {
  const t = useSceneTime();
  const p1 = seg(t, 0.4, 1.6), p2 = seg(t, 2.4, 3.6), p3 = seg(t, 4.4, 6.0);
  const c1 = mul(A_MAT, [1, 0]), c2 = mul(A_MAT, [0, 1]);
  const e1to: V = [lerp(1, c1[0], ease(p1)), lerp(0, c1[1], ease(p1))];
  const e2to: V = [lerp(0, c2[0], ease(p2)), lerp(1, c2[1], ease(p2))];
  const stage = p3 > 0 ? 3 : p2 > 0 ? 2 : 1;
  const steps = Math.min(4, Math.floor(p3 * 4.999));
  const input: V = stage === 1 ? [1, 0] : [0, 1];
  const outV: V = stage === 1 ? c1 : c2;
  return (
    <group>
      <group position={[-1.0, 0, 0]} scale={0.85}>
        <Grid color="#f1f5f9" />
        {stage < 3 && <Arrow to={e1to} color={C.e1} label={p1 > 0.95 ? 'e₁ → (2, 0)' : 'e₁'} labelAt={0.9} side={-1} />}
        {stage < 3 && <Arrow to={e2to} color={C.e2} label={stage === 2 ? (p2 > 0.95 ? 'e₂ → (1, 1)' : 'e₂') : 'e₂'} labelAt={1.2} />}
        {stage === 3 && steps < 1 && <Arrow to={c1} color={C.e1} label="column 1 = (2, 0)" labelAt={0.6} side={-1} />}
        {stage === 3 && steps < 1 && <Arrow to={c2} color={C.e2} label="column 2 = (1, 1)" labelAt={1.2} />}
        {stage === 3 && [0, 1, 2].map((j) => steps > j && <Arrow key={j} from={[j * 2, 0]} to={[j * 2 + 2, 0]} color={C.e1} width={2.4} label={j === 1 ? '3 × (2, 0)' : undefined} labelAt={0.5} side={-1} />)}
        {stage === 3 && steps > 3 && <Arrow from={[6, 0]} to={[7, 1]} color={C.e2} width={2.4} label="+ (1, 1)" labelAt={0.4} side={-1} />}
        {stage === 3 && steps > 3 && <Arrow to={[7, 1]} color={C.a} label="A a = (7, 1)" labelAt={0.6} />}
      </group>
      {stage < 3 ? (
        <group>
          <Cells at={[2.1, 1.3, 0]} vals={A_MAT} label="A" hi={(_, c) => c === stage - 1} tone={stage === 1 ? C.e1 : C.e2} />
          <Label position={[2.95, 1.3, 0.03]} size={0.24} color={C.ink}>×</Label>
          <Cells at={[3.45, 1.3, 0]} vals={[[input[0]], [input[1]]]} label={stage === 1 ? 'e₁' : 'e₂'} tone={stage === 1 ? C.e1 : C.e2} />
          <Label position={[3.95, 1.3, 0.03]} size={0.24} color={C.ink}>=</Label>
          <Cells at={[4.45, 1.3, 0]} vals={[[outV[0]], [outV[1]]]} label="lands at" tone={stage === 1 ? C.e1 : C.e2} hi={() => true} />
          <Label position={[3.3, 0.05, 0.03]} size={0.15} color={stage === 1 ? C.e1 : C.e2}>{stage === 1 ? 'e₁ lands on column 1 of A' : 'e₂ lands on column 2 of A'}</Label>
        </group>
      ) : (
        <group>
          <Label position={[3.2, 1.6, 0.03]} size={0.16} color={C.ink}>a = 3e₁ + 1e₂, so</Label>
          <Label position={[3.2, 1.2, 0.03]} size={0.16} color={C.ink}>A a = 3 × (2, 0) + 1 × (1, 1)</Label>
          <Label position={[3.2, 0.8, 0.03]} size={0.16} color={C.sum}>= (7, 1), the same as step 6</Label>
        </group>
      )}
    </group>
  );
}

/* Eigenvectors: apply S to eight arrows; most turn, two only stretch */
export const SYM: M2 = [[2, 1], [1, 2]];
function EigenScene() {
  const t = useSceneTime();
  const u = ease(seg(t, 0.8, 2.8));
  const angs = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 8);
  const Mt = lerpM(SYM, u);
  const done = u > 0.98;
  const isEig = (i: number) => i === 2 || i === 6;
  return (
    <group>
      <group position={[1.0, 0.0, 0]}>
        <Grid color="#f1f5f9" />
        {[[1, 1], [1, -1]].map((d, j) => <Line key={j} points={[P([-3 * d[0], -3 * d[1]]), P([3.5 * d[0], 3.5 * d[1]])]} color={j ? C.e2 : C.sum} lineWidth={1.4} dashed dashSize={0.1} gapSize={0.08} transparent opacity={done ? 0.9 : 0.25} />)}
        {angs.map((q, i) => {
          const v: V = [Math.cos(q) * 1.2, Math.sin(q) * 1.2];
          const w = mul(Mt, v);
          const col = isEig(i) ? (i === 2 ? C.sum : C.e2) : '#94a3b8';
          return <Arrow key={i} to={w} color={col} width={isEig(i) ? 3.4 : 2} />;
        })}
        {done && <Label position={[P(mul(SYM, [0.85, 0.85]))[0] + 0.55, P(mul(SYM, [0.85, 0.85]))[1], 0.05]} size={0.14} color={C.sum}>(1, 1) → (3, 3): same line, 3× longer</Label>}
        {done && <Label position={[P([-1.4, 1.2])[0] - 0.2, P([-1.4, 1.2])[1] + 0.25, 0.05]} size={0.14} color={C.e2}>(−1, 1) → (−1, 1): unchanged</Label>}
        {done && <Label position={[P(mul(SYM, [1.2, 0]))[0] + 1.0, P(mul(SYM, [1.2, 0]))[1] - 0.05, 0.05]} size={0.13} color="#64748b">(1, 0) → (2, 1): turned</Label>}
      </group>
      <Cells at={[-4.4, 1.7, 0]} vals={SYM} label="the matrix S" />
      <DataCard position={[3.9, 1.6, 0]} title="eigenvectors of S" tone="violet" rows={['grey arrows change direction', 'purple: (1, 1), stretched 3×', '  → eigenvalue λ = 3', 'green: (−1, 1), stretched 1×', '  → eigenvalue λ = 1']} />
    </group>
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
export const BasisMovie = () => movie(<BasisScene />, 7.4, 'e₁ and e₂ are the basis in 2D; 3D adds e₃');
export function MatrixMovie({ start = 'A', circle = false }: { start?: string; circle?: boolean }) {
  const [k, setK] = useState<string>(start);
  return movie(<MatrixScene k={k} circle={circle} />, 3, circle ? 'Follow the 1×1 square: its new area is the determinant' : 'The matrix moves every point of the grid; e₁ and e₂ land on its columns',
    <Pills label="Matrix" opts={MAT_KEYS} value={k as (typeof MAT_KEYS)[number]} set={setK} name={(v) => MATS[v].name.split(' =')[0]} />, k + String(circle));
}
export const MultiplyMovie = () => movie(<MultiplyScene />, 4.2, 'Each output number is one row of A times a, entry by entry, added up');
export const ColumnsMovie = () => movie(<ColumnsScene />, 6.4, 'Multiply A by each building block: e₁ lands on column 1, e₂ on column 2');
export const EigenMovie = () => movie(<EigenScene />, 3.2, 'Most arrows turn; eigenvectors only get longer or shorter');
export const MatrixIntroMovie = () => movie(<MatrixIntroScene />, 5, 'A matrix is a grid of numbers; multiplying by it turns one vector into another');
