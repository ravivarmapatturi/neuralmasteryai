/** Shared drawing kit for the linear-algebra story movies: one plane (clipped grid, arrows, house dots, filled shapes). */
import { Line } from '@react-three/drei';
import { useMemo } from 'react';
import { Shape } from 'three';
import { Label, type Vec3 } from '../parts';
import { mul } from './MsrLinAlgMath';
import { I2, type M2, type V2 } from './linalgStoryData';

export const COL = { ink: '#0f172a', org: '#ea580c', blu: '#2563eb', red: '#dc2626', grn: '#16a34a', vio: '#7c3aed', slate: '#64748b', grid: '#e2e8f0', teal: '#0d9488' };
export const BOX = { x0: -4.9, y0: -2.15, w: 6.2, h: 3.8, xr: [-4.6, 7.8] as [number, number] };
export const UN = BOX.w / (BOX.xr[1] - BOX.xr[0]);
export const YR: [number, number] = [-2.7, -2.7 + BOX.h / UN];
export const P = (v: V2, z = 0.03): Vec3 => [BOX.x0 + (v[0] - BOX.xr[0]) * UN, BOX.y0 + (v[1] - YR[0]) * UN, z];
export const inView = (v: V2) => v[0] >= BOX.xr[0] && v[0] <= BOX.xr[1] && v[1] >= YR[0] && v[1] <= YR[1];

/** Liang-Barsky clip of the segment a-b to the visible rectangle (maths coordinates) */
export function clipSeg(a: V2, b: V2): [V2, V2] | null {
  let t0 = 0, t1 = 1;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const tests: [number, number][] = [[-dx, a[0] - BOX.xr[0]], [dx, BOX.xr[1] - a[0]], [-dy, a[1] - YR[0]], [dy, YR[1] - a[1]]];
  for (const [p, q] of tests) {
    if (Math.abs(p) < 1e-12) { if (q < 0) return null; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return null; t0 = Math.max(t0, r); } else { if (r < t0) return null; t1 = Math.min(t1, r); }
  }
  return [[a[0] + t0 * dx, a[1] + t0 * dy], [a[0] + t1 * dx, a[1] + t1 * dy]];
}
export function Seg({ a, b, color, width = 1, z = 0.03, dashed = false, opacity }: { a: V2; b: V2; color: string; width?: number; z?: number; dashed?: boolean; opacity?: number }) {
  const c = clipSeg(a, b);
  if (!c) return null;
  return <Line points={[P(c[0], z), P(c[1], z)]} color={color} lineWidth={width} dashed={dashed} dashSize={0.09} gapSize={0.06} transparent={opacity !== undefined} opacity={opacity ?? 1} />;
}
export function Path({ pts, color, width = 2, z = 0.04, dashed = false }: { pts: V2[]; color: string; width?: number; z?: number; dashed?: boolean }) {
  const runs: Vec3[][] = [];
  let cur: Vec3[] = [], lastEnd: V2 | null = null;
  for (let i = 0; i + 1 < pts.length; i++) {
    const c = clipSeg(pts[i], pts[i + 1]);
    if (!c) { if (cur.length > 1) runs.push(cur); cur = []; lastEnd = null; continue; }
    if (!cur.length || !lastEnd || Math.hypot(lastEnd[0] - c[0][0], lastEnd[1] - c[0][1]) > 1e-9) { if (cur.length > 1) runs.push(cur); cur = [P(c[0], z)]; }
    cur.push(P(c[1], z)); lastEnd = c[1];
  }
  if (cur.length > 1) runs.push(cur);
  return <group>{runs.map((r, i) => <Line key={i} points={r} color={color} lineWidth={width} dashed={dashed} dashSize={0.09} gapSize={0.06} />)}</group>;
}

/** background panel, axes, number marks and axis names */
export function Plane({ title, xl = 'size', yl = 'rooms', children }: { title?: string; xl?: string; yl?: string; children?: React.ReactNode }) {
  const cx = BOX.x0 + BOX.w / 2, cy = BOX.y0 + BOX.h / 2;
  return (
    <group>
      <mesh position={[cx, cy, -0.04]}><planeGeometry args={[BOX.w, BOX.h]} /><meshStandardMaterial color="#f8fafc" /></mesh>
      {Array.from({ length: 14 }, (_, i) => Math.ceil(BOX.xr[0]) + i).filter((k) => k <= BOX.xr[1]).map((k) => <Seg key={`x${k}`} a={[k, YR[0]]} b={[k, YR[1]]} color={k === 0 ? '#94a3b8' : COL.grid} width={k === 0 ? 1.6 : 1} z={0.005} />)}
      {Array.from({ length: 10 }, (_, i) => Math.ceil(YR[0]) + i).filter((k) => k <= YR[1]).map((k) => <Seg key={`y${k}`} a={[BOX.xr[0], k]} b={[BOX.xr[1], k]} color={k === 0 ? '#94a3b8' : COL.grid} width={k === 0 ? 1.6 : 1} z={0.005} />)}
      {[2, 4, 6].map((k) => <Label key={`tx${k}`} position={[P([k, 0])[0], P([0, 0])[1] - 0.17, 0.02]} size={0.1} color={COL.slate}>{String(k)}</Label>)}
      {[2, 4].map((k) => <Label key={`ty${k}`} position={[P([0, 0])[0] - 0.14, P([0, k])[1], 0.02]} size={0.1} color={COL.slate}>{String(k)}</Label>)}
      <Label position={[BOX.x0 + BOX.w - 0.06, P([0, 0])[1] + 0.16, 0.02]} size={0.11} color={COL.slate} anchorX="right">{`${xl} →`}</Label>
      <Label position={[P([0, 0])[0] + 0.28, BOX.y0 + BOX.h - 0.42, 0.02]} size={0.11} color={COL.slate} anchorX="left">{`↑ ${yl}`}</Label>
      {title && <Label position={[cx, BOX.y0 - 0.3, 0]} size={0.14} color="#334155">{title}</Label>}
      {children}
    </group>
  );
}

/** the coordinate grid pushed through M (lines stay lines, so endpoints suffice) */
export function GridM({ M = I2, color = '#93c5fd', width = 1.1, r = 8, off = [0, 0] }: { M?: M2; color?: string; width?: number; r?: number; off?: V2 }) {
  const lines: [V2, V2][] = [];
  const f = (v: V2): V2 => { const o = mul(M, v); return [o[0] + off[0], o[1] + off[1]]; };
  for (let k = -r; k <= r; k++) { lines.push([f([k, -r]), f([k, r])]); lines.push([f([-r, k]), f([r, k])]); }
  return <group>{lines.map(([a, b], i) => <Seg key={i} a={a} b={b} color={color} width={width} z={0.015} opacity={0.9} />)}</group>;
}

export function Arrow({ from = [0, 0], to, color, width = 3, label, labelAt = 0.55, dashed = false, side = 1, size = 0.14 }: { from?: V2; to: V2; color: string; width?: number; label?: string; labelAt?: number; dashed?: boolean; side?: 1 | -1; size?: number }) {
  const a = P(from, 0.06), b = P(to, 0.06), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (L < 1e-3) return null;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), head = Math.min(0.2, L * 0.4);
  const lp: Vec3 = [a[0] + (b[0] - a[0]) * labelAt - side * Math.sin(ang) * 0.24, a[1] + (b[1] - a[1]) * labelAt + side * Math.cos(ang) * 0.24, 0.08];
  return (
    <group>
      <Line points={[a, [b[0] - Math.cos(ang) * head, b[1] - Math.sin(ang) * head, 0.06]]} color={color} lineWidth={width} dashed={dashed} dashSize={0.1} gapSize={0.07} />
      <mesh position={[b[0] - Math.cos(ang) * head * 0.5, b[1] - Math.sin(ang) * head * 0.5, 0.06]} rotation={[0, 0, ang - Math.PI / 2]}><coneGeometry args={[head * 0.45, head, 16]} /><meshBasicMaterial color={color} /></mesh>
      {label && <Label position={lp} size={size} color={color}>{label}</Label>}
    </group>
  );
}

export function Pt({ v, color = COL.blu, r = 0.075, label, dx = 0.17, dy = 0.17, lc, z = 0.09, size = 0.13 }: { v: V2; color?: string; r?: number; label?: string; dx?: number; dy?: number; lc?: string; z?: number; size?: number }) {
  if (!inView(v)) return null;
  const p = P(v, z);
  return (
    <group>
      <mesh position={p}><sphereGeometry args={[r, 14, 10]} /><meshStandardMaterial color={color} /></mesh>
      {label && <Label position={[p[0] + dx, p[1] + dy, z + 0.02]} size={size} color={lc ?? color}>{label}</Label>}
    </group>
  );
}

export function Fill({ pts, color, opacity = 0.3, z = 0.02 }: { pts: V2[]; color: string; opacity?: number; z?: number }) {
  const geo = useMemo(() => {
    const s = new Shape();
    pts.forEach((p, i) => { const q = P(p, 0); if (i === 0) s.moveTo(q[0], q[1]); else s.lineTo(q[0], q[1]); });
    return s;
  }, [pts]);
  return <mesh position={[0, 0, z]}><shapeGeometry args={[geo]} /><meshBasicMaterial color={color} transparent opacity={opacity} side={2} toneMapped={false} /></mesh>;
}
