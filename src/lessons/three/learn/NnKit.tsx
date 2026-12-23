/** Shared drawing kit for the neural-network story movies: square data panels, decision-region heat, scatter, boundary lines. */
import { useLayoutEffect, useMemo, useRef } from 'react';
import { Color, InstancedMesh, Object3D } from 'three';
import { COL, DotsI, Seg, bx, by, type Bx } from './ProbKit';
import { C0, C1, G, LIM, X, Y, sigm } from './nnStoryData';

export { COL, Seg, DotsI, Axes, Area, Curve, Poly, R, RD, Outline, Dot, bx, by, f2, f3, pc, type Bx, type Tick } from './ProbKit';
export { Pills } from './ml1Plot';
export const SQ = (x0: number, s = 2.8, y0 = -1.4): Bx => ({ x0, y0, w: s, h: s, xr: [-LIM, LIM], yr: [-LIM, LIM] });
export const TK = [-2, -1, 0, 1, 2];
const cA = new Color(C0), cB = new Color(C1), cW = new Color('#f8fafc'), tmpC = new Color();
/** colour of a probability: blue (class 0) through near-white to orange (class 1) */
export const pcol = (p: number) => (p < 0.5 ? tmpC.copy(cA).lerp(cW, p * 2) : tmpC.copy(cW).lerp(cB, (p - 0.5) * 2)).getStyle();

/** decision-region cells for a G x G grid of probabilities */
export function Heat({ b, vals, opacity = 0.55, z = 0.02 }: { b: Bx; vals: number[]; opacity?: number; z?: number }) {
  const ref = useRef<InstancedMesh>(null);
  const tmp = useMemo(() => new Object3D(), []), col = useMemo(() => new Color(), []);
  const cw = b.w / G, ch = b.h / G;
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    vals.forEach((p, k) => {
      const i = k % G, j = Math.floor(k / G);
      tmp.position.set(b.x0 + (i + 0.5) * cw, b.y0 + (j + 0.5) * ch, z); tmp.scale.set(cw * 1.02, ch * 1.02, 1); tmp.updateMatrix();
      m.setMatrixAt(k, tmp.matrix); m.setColorAt(k, col.set(pcol(p)));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[undefined, undefined, G * G]} frustumCulled={false}><planeGeometry args={[1, 1]} /><meshBasicMaterial transparent opacity={opacity} toneMapped={false} /></instancedMesh>;
}
/** class-coloured points; pts are data coordinates; ids optional highlight */
export function Scatter({ b, pts, ys = Y, r = 0.045, z = 0.08 }: { b: Bx; pts: number[][]; ys?: number[]; r?: number; z?: number }) {
  return <DotsI n={pts.length} r={r} z={z} pos={(i) => [bx(b, pts[i][0]), by(b, pts[i][1]), ys[i] === 1 ? C1 : C0]} />;
}
export const dataPts = X;
/** the straight line w.x + c = 0 clipped to the square panel */
export function lineEnds(w: [number, number], c: number, lim = LIM): [[number, number], [number, number]] | null {
  const pts: [number, number][] = [];
  if (Math.abs(w[1]) > 1e-9) { for (const x of [-lim, lim]) { const y = -(w[0] * x + c) / w[1]; if (Math.abs(y) <= lim + 1e-9) pts.push([x, y]); } }
  if (Math.abs(w[0]) > 1e-9) { for (const y of [-lim, lim]) { const x = -(w[1] * y + c) / w[0]; if (Math.abs(x) <= lim + 1e-9 && !pts.some((q) => Math.abs(q[0] - x) < 1e-6 && Math.abs(q[1] - y) < 1e-6)) pts.push([x, y]); } }
  return pts.length >= 2 ? [pts[0], pts[1]] : null;
}
export function Bound({ b, w, c, color = COL.ink, width = 2.6, dashed = false, lim = LIM }: { b: Bx; w: [number, number]; c: number; color?: string; width?: number; dashed?: boolean; lim?: number }) {
  const e = lineEnds(w, c, lim);
  if (!e) return null;
  return <Seg a={[bx(b, e[0][0]), by(b, e[0][1])]} b={[bx(b, e[1][0]), by(b, e[1][1])]} color={color} width={width} dashed={dashed} z={0.09} />;
}

export const nheat = (w: [number, number], c: number): number[] => Array.from({ length: G * G }, (_, k) => sigm(w[0] * (-LIM + (((k % G) + 0.5) / G) * 2 * LIM) + w[1] * (-LIM + ((Math.floor(k / G) + 0.5) / G) * 2 * LIM) + c));

/* ================= the network diagram ================= */
import { Line } from '@react-three/drei';
import { Label } from '../parts';
import type { Net } from './nnStoryData';
import { Dot } from './ProbKit';

export type NodeTxt = { text: string; color?: string };
/**
 * A drawn network (2 inputs, hidden units, 1 output). Edge colour = sign (orange +, blue −), thickness = size.
 * ev gives each edge's label, nl each node's text, op the edge/node opacity (for reveal phases), fill the node colour.
 */
export function NetDiag({ net, x0 = -4.2, dx = 2.5, ev, nl, eop, nop, ecol, fill, ysp = 1.0 }: {
  net: Net; x0?: number; dx?: number; ysp?: number;
  ev?: (l: number, j: number, i: number) => NodeTxt | null; nl?: (l: number, j: number) => NodeTxt | null;
  eop?: (l: number, j: number, i: number) => number; nop?: (l: number, j: number) => number;
  ecol?: (l: number, j: number, i: number) => string | null; fill?: (l: number, j: number) => string;
}) {
  const sizes = net.sizes, lx = (l: number) => x0 + l * dx;
  const ly = (l: number, j: number) => (sizes[l] === 1 ? 0 : (sizes[l] === 2 ? 1 : 1) * ysp * (j === 0 ? 1 : -1));
  const nodes: [number, number][][] = sizes.map((n, l) => Array.from({ length: n }, (_, j) => [lx(l), ly(l, j)]));
  return (
    <group>
      {net.L.map((ly2, l) => ly2.W.map((row, j) => row.map((w, i) => {
        const a = nodes[l][i], b = nodes[l + 1][j], o = eop ? eop(l, j, i) : 1, t = l === 0 ? 0.3 : 0.5;
        const c = ecol?.(l, j, i) ?? (w >= 0 ? COL.org : COL.blu), lab = ev?.(l, j, i);
        return (
          <group key={`${l}-${j}-${i}`}>
            <Line points={[[a[0], a[1], 0.02], [b[0], b[1], 0.02]]} color={c} lineWidth={1 + Math.min(5, Math.abs(w) * 0.9)} transparent opacity={0.85 * o} />
            {lab && o > 0.05 && <Label position={[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + (Math.abs(b[1] - a[1]) < 0.01 || l === 1 ? 0.17 : 0.0), 0.2]} size={0.1} color={lab.color ?? c}>{lab.text}</Label>}
          </group>
        );
      })))}
      {nodes.map((col, l) => col.map((p, j) => {
        const o = nop ? nop(l, j) : 1, t = nl?.(l, j);
        return (
          <group key={`n${l}-${j}`}>
            <Dot p={p} r={0.34} color={COL.slate} z={0.05} />
            <Dot p={p} r={0.31} color={fill ? fill(l, j) : '#f1f5f9'} z={0.06} />
            {t && o > 0.05 && <Label position={[p[0], p[1], 0.2]} size={0.11} color={t.color ?? COL.ink}>{t.text}</Label>}
          </group>
        );
      }))}
      {['inputs', sizes.length > 3 ? 'hidden layers' : 'hidden layer', 'output'].map((s, l) => <Label key={s} position={[lx(l === 2 ? sizes.length - 1 : l), -1.75, 0.1]} size={0.11} color="#475569">{s}</Label>)}
    </group>
  );
}

/* ================= info cards stacked on the right, never overlapping ================= */
import { DataCard } from '../iso';
import type { ReactNode } from 'react';
import type { IsoTone } from '../iso';
/** a card pinned to the top or the bottom of the right column; its height follows its row count */
export function Card({ at, title, rows, tone }: { at: 'top' | 'bottom'; title: string; rows: ReactNode[]; tone?: IsoTone }) {
  const h = 0.62 + 0.285 * rows.length, y = at === 'top' ? 2.0 - h / 2 : -2.0 + h / 2;
  return <DataCard position={[3.3, y, 0]} tone={tone} title={title} rows={rows} />;
}
