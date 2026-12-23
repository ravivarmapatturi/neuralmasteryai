/** Small drawing kit shared by the calculus movies: palette, readout, rectangles, contour lines, a 3-D surface, a mini data panel. */
import { Line } from '@react-three/drei';
import { useMemo } from 'react';
import { BufferAttribute, BufferGeometry, DoubleSide } from 'three';
import { Label, type Vec3 } from '../parts';
import { at, Frame, type Box } from './ml1Plot';
import { contourSegs, mse, W_STAR, B_STAR, XS, YS } from './calcStoryData';

export const INK = '#0f172a', BLUE = '#2563eb', RED = '#dc2626', GRN = '#16a34a', AMB = '#f59e0b', VIO = '#7c3aed', SLATE = '#64748b', ORG = '#ea580c', TEAL = '#0d9488';
export const Readout = ({ lines, p = [-4.9, 1.5, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => (txt ? <Label key={i} position={[0, -i * 0.3, 0]} size={0.125} color={c} anchorX="left">{txt}</Label> : null))}</group>
);
export const Rect = ({ x0, y0, x1, y1, c, o = 0.25, z = 0.01 }: { x0: number; y0: number; x1: number; y1: number; c: string; o?: number; z?: number }) => (
  <mesh position={[(x0 + x1) / 2, (y0 + y1) / 2, z]}><planeGeometry args={[Math.max(1e-4, Math.abs(x1 - x0)), Math.max(1e-4, Math.abs(y1 - y0))]} /><meshBasicMaterial color={c} transparent opacity={o} toneMapped={false} /></mesh>
);
export const Ball = ({ p, c = ORG, r = 0.11 }: { p: Vec3; c?: string; r?: number }) => <mesh position={p}><sphereGeometry args={[r, 18, 14]} /><meshStandardMaterial color={c} /></mesh>;
export const f2 = (v: number) => (Math.abs(v - Math.round(v)) < 0.0005 ? String(Math.round(v)) : v.toFixed(2));
export const f3 = (v: number) => v.toFixed(3);
export const sg = (v: number) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2);
export const clampV = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** level lines of a function of two weights, drawn on a Box (x = first weight, y = second) */
export function Contours({ b, f, levels, color = '#94a3b8', width = 1.2, z = 0.02 }: { b: Box; f: (x: number, y: number) => number; levels: number[]; color?: string; width?: number; z?: number }) {
  const lines = useMemo(() => levels.map((lv) => contourSegs(f, b.xr, b.yr, lv).map(([x, y]) => at(b, x, y, z))), [b, f, levels, z]);
  return <group>{lines.map((pts, i) => (pts.length >= 2 ? <Line key={i} points={pts} segments color={color} lineWidth={width} /> : null))}</group>;
}
/** thin shaded heat of f on a Box (white = low, blue = high), under the contours */
export function ContourHeat({ b, f, max }: { b: Box; f: (x: number, y: number) => number; max: number }) {
  const lv = useMemo(() => Array.from({ length: 8 }, (_, i) => (max * (i + 1)) / 9), [max]);
  const cols = ['#eff6ff', '#dbeafe', '#bfdbfe', '#93c5fd', '#7ba7f5', '#6590ee', '#5078e0', '#3b63d0'];
  return <group>{lv.map((l, i) => <Contours key={i} b={b} f={f} levels={[l]} color={cols[i]} width={1} z={0.005} />)}</group>;
}

/** a shaded 3-D surface y = height(x, z) over a rectangle, plus a light grid. x = scene x, z = scene depth. */
export function Surface({ f, xr, zr, size = [4, 4], hs = 0.12, res = 34, pos = [0, 0, 0], maxH = 3, opacity = 0.92, grid = true }: {
  f: (x: number, z: number) => number; xr: [number, number]; zr: [number, number]; size?: [number, number]; hs?: number; res?: number; pos?: Vec3; maxH?: number; opacity?: number; grid?: boolean;
}) {
  const geo = useMemo(() => {
    const g = new BufferGeometry();
    const P: number[] = [], C: number[] = [], I: number[] = [];
    const lo = [0.9, 0.96, 1], hi = [0.18, 0.32, 0.82];
    for (let j = 0; j <= res; j++) for (let i = 0; i <= res; i++) {
      const x = xr[0] + ((xr[1] - xr[0]) * i) / res, z = zr[0] + ((zr[1] - zr[0]) * j) / res;
      const h = Math.min(maxH, f(x, z) * hs);
      P.push(((i / res) - 0.5) * size[0], h, ((j / res) - 0.5) * size[1]);
      const t = Math.min(1, Math.max(0, h / maxH));
      C.push(lo[0] + (hi[0] - lo[0]) * t, lo[1] + (hi[1] - lo[1]) * t, lo[2] + (hi[2] - lo[2]) * t);
    }
    for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
      const a = j * (res + 1) + i, b2 = a + 1, c = a + res + 1, d = c + 1;
      I.push(a, c, b2, b2, c, d);
    }
    g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(C), 3));
    g.setIndex(I); g.computeVertexNormals();
    return g;
  }, [f, xr, zr, size, hs, res, maxH]);
  const lines = useMemo(() => {
    if (!grid) return [] as Vec3[][];
    const out: Vec3[][] = [], n = 10, m = 40;
    for (let a = 0; a <= n; a++) {
      const row: Vec3[] = [], col: Vec3[] = [];
      for (let k = 0; k <= m; k++) {
        const x = xr[0] + ((xr[1] - xr[0]) * k) / m, z = zr[0] + ((zr[1] - zr[0]) * a) / n;
        row.push([((k / m) - 0.5) * size[0], Math.min(maxH, f(x, z) * hs) + 0.012, ((a / n) - 0.5) * size[1]]);
        const x2 = xr[0] + ((xr[1] - xr[0]) * a) / n, z2 = zr[0] + ((zr[1] - zr[0]) * k) / m;
        col.push([((a / n) - 0.5) * size[0], Math.min(maxH, f(x2, z2) * hs) + 0.012, ((k / m) - 0.5) * size[1]]);
      }
      out.push(row, col);
    }
    return out;
  }, [f, xr, zr, size, hs, maxH, grid]);
  return (
    <group position={pos}>
      <mesh geometry={geo}><meshStandardMaterial vertexColors side={DoubleSide} transparent opacity={opacity} roughness={0.9} /></mesh>
      {lines.map((pts, i) => <Line key={i} points={pts} color="#475569" lineWidth={0.7} transparent opacity={0.35} />)}
    </group>
  );
}

/** the four training points and the current line ŷ = w·x + b in a small frame */
export const DB: Box = { x0: -4.5, y0: -2.0, w: 2.4, h: 1.7, xr: [0, 5], yr: [0, 7] };
export function DataPanel({ w, b, title = 'the model on the data', box = DB }: { w: number; b: number; title?: string; box?: Box }) {
  const y = (x: number) => w * x + b;
  const clipY = (v: number) => clampV(v, box.yr[0], box.yr[1]);
  return (
    <group>
      <Frame b={box} title={title} xl="hours studied" yl="score" />
      {XS.map((x, i) => <Ball key={i} p={at(box, x, YS[i], 0.06)} c={INK} r={0.07} />)}
      <Line points={[at(box, 0, clipY(y(0)), 0.05), at(box, 5, clipY(y(5)), 0.05)]} color={RED} lineWidth={2.4} />
      {XS.map((x, i) => <Line key={`r${i}`} points={[at(box, x, clipY(y(x)), 0.05), at(box, x, YS[i], 0.05)]} color={ORG} lineWidth={1.4} />)}
    </group>
  );
}
export const lossAt = (w: number, b: number) => mse(w, b);
export { W_STAR, B_STAR };

/** a short tangent/secant segment through (x0, y0) with the given slope, clipped to the box's y range so it never bends against the clamp */
export function clipSeg(b: Box, x0: number, y0: number, slope: number, half: number, z = 0.07): Vec3[] {
  let a = -half, c = half;
  const [lo, hi] = [b.yr[0], b.yr[1]];
  if (Math.abs(slope) > 1e-9) {
    const t1 = (lo - y0) / slope, t2 = (hi - y0) / slope, tmin = Math.min(t1, t2), tmax = Math.max(t1, t2);
    a = Math.max(a, tmin); c = Math.min(c, tmax);
  }
  return [at(b, x0 + a, y0 + slope * a, z) as Vec3, at(b, x0 + c, y0 + slope * c, z) as Vec3];
}
