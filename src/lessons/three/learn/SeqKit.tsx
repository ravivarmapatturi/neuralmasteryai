/** Shared drawing pieces for the sequence-model story movies: boxes, arrows with heads, vectors as cells, a dot that travels a wire. */
import type { ComponentProps, ReactNode } from 'react';
import { Label } from '../parts';
import { Dot, Outline, R, Seg } from './ProbKit';
import { CAM, COL, Cells, CycleMovie, StepCard as BaseCard, Under, ease, seg } from './CnnKit';
import type { V } from './seqStoryData';

export * from './CnnKit';
export type { Bx } from './ProbKit';

/** number with a true minus sign, 2 decimals trimmed (0.50 -> 0.5, -0.08 -> −0.08) */
export const n2 = (v: number) => { const s = (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace(/0+$/, '').replace(/\.$/, ''); return s.replace('-', '−'); };
export const fv = (v: V) => `(${v.map(n2).join(', ')})`;
export const WORD_COL = ['#64748b', '#0d9488', '#64748b', '#dc2626', '#16a34a'];
export const P = [-4.45, -3.25, -2.05, -0.85, 0.35]; // x centres of five word columns

/** a filled box with a centred label */
export function Node({ x, y, w, h, label, color = '#64748b', fill = '#ffffff', size = 0.15, lcolor, z = 0.1, op = 1 }: { x: number; y: number; w: number; h: number; label?: string; color?: string; fill?: string; size?: number; lcolor?: string; z?: number; op?: number }) {
  return (
    <group>
      <R x={x - w / 2} y={y - h / 2} w={w} h={h} color={fill} opacity={op} z={z} />
      <Outline x={x - w / 2} y={y - h / 2} w={w} h={h} color={color} width={2} z={z + 0.01} />
      {label && <Label position={[x, y, z + 0.05]} size={size} color={lcolor ?? color}>{label}</Label>}
    </group>
  );
}
/** a round operator node (×, +, tanh) drawn as a small square-ish chip */
export const Op = ({ x, y, label, color = '#be185d', r = 0.17 }: { x: number; y: number; label: string; color?: string; r?: number }) => (
  <group><Dot p={[x, y]} r={r} color="#fce7f3" z={0.07} /><Label position={[x, y, 0.12]} size={label.length > 2 ? 0.11 : 0.19} color={color}>{label}</Label></group>
);
/** a line with an arrow head at b */
export function Arr({ a, b, color = '#94a3b8', width = 2, z = 0.08 }: { a: [number, number]; b: [number, number]; color?: string; width?: number; z?: number }) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, h = Math.min(0.14, L * 0.5);
  return (
    <group>
      <Seg a={a} b={b} color={color} width={width} z={z} />
      <Seg a={b} b={[b[0] - h * (ux * 0.87 - uy * 0.5), b[1] - h * (uy * 0.87 + ux * 0.5)]} color={color} width={width} z={z} />
      <Seg a={b} b={[b[0] - h * (ux * 0.87 + uy * 0.5), b[1] - h * (uy * 0.87 - ux * 0.5)]} color={color} width={width} z={z} />
    </group>
  );
}
/** polyline wire with a head on the last segment */
export function Wire({ pts, color = '#94a3b8', width = 2 }: { pts: [number, number][]; color?: string; width?: number }) {
  return <group>{pts.slice(0, -2).map((p, i) => <Seg key={i} a={p} b={pts[i + 1]} color={color} width={width} z={0.08} />)}<Arr a={pts[pts.length - 2]} b={pts[pts.length - 1]} color={color} width={width} /></group>;
}
/** the point `f` (0..1) of the way along a wire */
export function along(pts: [number, number][], f: number): [number, number] {
  const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = L.reduce((a, b) => a + b, 0);
  let d = Math.min(1, Math.max(0, f)) * tot;
  for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const u = L[i] ? Math.min(1, d / L[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]; } d -= L[i]; }
  return pts[pts.length - 1];
}
/** a moving dot on a wire */
export const Pulse = ({ pts, f, color = '#ea580c' }: { pts: [number, number][]; f: number; color?: string }) => (f > 0.01 && f < 0.99 ? <Dot p={along(pts, f)} r={0.075} color={color} z={0.2} /> : null);

/** a vector as a column of numbered cells, hidden until `show` */
export function Vec({ x, top, v, cs = 0.3, color, m = 1, show = true, name, under, rev }: { x: number; top: number; v: V; cs?: number; color?: string; m?: number; show?: boolean; name?: string; under?: string; rev?: number }) {
  if (!show) return null;
  const g = v.map((a) => [a]);
  return (
    <group>
      <Cells x={x} top={top} cs={cs} g={g} mode="div" m={m} numSize={0.115} color={color ? () => color : undefined} reveal={rev === undefined ? undefined : (i) => i < rev} />
      {name && <Label position={[x + cs / 2, top + 0.14, 0.05]} size={0.12} color="#334155">{name}</Label>}
      {under && <Under x={x} top={top} cs={cs} g={g} size={0.11}>{under}</Under>}
    </group>
  );
}
/** a small matrix of numbers (rows of V) */
export function Mat({ x, top, m: M, cs = 0.3, name, hi, show = true }: { x: number; top: number; m: V[]; cs?: number; name?: string; hi?: number; show?: boolean }) {
  if (!show) return null;
  return (
    <group>
      <Cells x={x} top={top} cs={cs} g={M} mode="div" m={1.2} numSize={0.115} />
      {hi !== undefined && <Outline x={x - 0.02} y={top - (hi + 1) * cs - 0.02} w={cs * M[0].length + 0.04} h={cs + 0.04} color={COL.org} width={2.6} z={0.14} />}
      {name && <Label position={[x + (cs * M[0].length) / 2, top + 0.14, 0.05]} size={0.12} color="#334155">{name}</Label>}
    </group>
  );
}
/** two signed bars (a 2-number state): green up / red down from a baseline, inside a frame */
export function Bars2({ x, y, v, color = COL.blu, w = 0.6, h = 0.7, show = true }: { x: number; y: number; v: V; color?: string; w?: number; h?: number; show?: boolean }) {
  if (!show) return null;
  const bw = w * 0.32;
  return (
    <group>
      <Outline x={x - w / 2} y={y - h / 2} w={w} h={h} color="#cbd5e1" width={1.3} z={0.04} />
      <Seg a={[x - w / 2, y]} b={[x + w / 2, y]} color="#cbd5e1" width={1} z={0.05} />
      {v.map((a, i) => <R key={i} x={x - w / 2 + w * (0.16 + i * 0.5)} y={a >= 0 ? y : y + a * (h / 2)} w={bw} h={Math.abs(a) * (h / 2)} color={i === 0 ? color : '#f59e0b'} z={0.06} />)}
    </group>
  );
}
/** a coloured text chip for a word */
export const Word = ({ x, y, w = 0.95, label, color, on = true }: { x: number; y: number; w?: number; label: string; color: string; on?: boolean }) => (
  <Node x={x} y={y} w={w} h={0.34} label={label} color={color} fill={on ? '#ffffff' : '#f1f5f9'} size={0.15} />
);
/** a frame around one row of cells */
export const RowHi = ({ x, top, cs, w, i, color = COL.org }: { x: number; top: number; cs: number; w: number; i: number; color?: string }) => (
  <Outline x={x - 0.02} y={top - (i + 1) * cs - 0.02} w={w + 0.04} h={cs + 0.04} color={color} width={2.6} z={0.14} />
);
/** a movie of scenes watched in order (auto-advancing, a learner's click wins) with a name per pill */
export function Mv<K extends string>({ keys, dur, cap, names, render }: { keys: readonly K[]; dur: Record<K, number>; cap: Record<K, string>; names: Record<K, string>; render: (k: K) => ReactNode }) {
  return <CycleMovie<K> keys={keys} dur={(k) => dur[k]} cap={(k) => cap[k]} name={(k) => names[k]} label="Scene" render={render} camera={CAM} />;
}
export const tt = (t: number, a: number, b: number) => ease(seg(t, a, b));

/** the step card with spaces kept as typed (so columns line up) */
export function StepCard(p: ComponentProps<typeof BaseCard>) {
  return <BaseCard {...p} rows={p.rows.map((r, i) => <span key={i} style={{ whiteSpace: 'pre' }}>{r}</span>)} />;
}
