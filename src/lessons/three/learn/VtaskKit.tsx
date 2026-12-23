/** Shared drawing pieces for the vision-tasks story movies: the tiny 8 x 8 scene as a grid, boxes in pixel-edge coordinates, points. */
import { Cells, COL, Dot, Label, Outline, R, Seg } from './SeqKit';
import type { Box } from './vtaskStoryData';

export * from './SeqKit';

/** where an 8 x 8 grid sits: left/top corner and cell size */
export type G = { x: number; top: number; cs: number };
export const GA: G = { x: -4.9, top: 1.5, cs: 0.34 };
export const GB: G = { x: -1.75, top: 1.5, cs: 0.34 };
/** three small grids side by side */
export const GS = (k: number): G => ({ x: -4.9 + k * 1.95, top: 1.3, cs: 0.215 });
export const gx = (g: G, c: number) => g.x + c * g.cs;
export const gy = (g: G, r: number) => g.top - r * g.cs;
/** colours of the classes: background, cat, ball */
export const KC = ['#eef2f7', '#fb923c', '#38bdf8'];
export const KD = ['#64748b', '#c2410c', '#0369a1'];

/** an 8 x 8 grid of class ids (or any numbers coloured by `col`) */
export function Img({ g, m, col, nums = false, reveal, ns, z }: { g: G; m: number[][]; col?: (v: number, i: number, j: number) => string; nums?: boolean; reveal?: (i: number, j: number) => boolean; ns?: number; z?: number }) {
  return <Cells x={g.x} top={g.top} cs={g.cs} g={m} mode="img" nums={nums} numSize={ns} reveal={reveal} z={z} color={col ?? ((v) => KC[v])} />;
}
/** a box given in pixel-edge coordinates [x0, y0, x1, y1] */
export const BoxO = ({ g, b, color, width = 2.6, dashed = false, z = 0.14 }: { g: G; b: Box; color: string; width?: number; dashed?: boolean; z?: number }) => (
  <Outline x={gx(g, b[0])} y={g.top - b[3] * g.cs} w={(b[2] - b[0]) * g.cs} h={(b[3] - b[1]) * g.cs} color={color} width={width} dashed={dashed} z={z} />
);
export const BoxFill = ({ g, b, color, opacity = 0.3, z = 0.12 }: { g: G; b: Box; color: string; opacity?: number; z?: number }) => (
  <R x={gx(g, b[0])} y={g.top - b[3] * g.cs} w={(b[2] - b[0]) * g.cs} h={(b[3] - b[1]) * g.cs} color={color} opacity={opacity} z={z} />
);
/** a point in pixel coordinates (x right, y down; cell centres at +0.5) */
export const pxy = (g: G, x: number, y: number): [number, number] => [gx(g, x), gy(g, y)];
export const Pt = ({ g, p, color, r = 0.07, z = 0.2 }: { g: G; p: [number, number]; color: string; r?: number; z?: number }) => <Dot p={pxy(g, p[0], p[1])} r={r} color={color} z={z} />;
/** a caption line under a grid */
export const Under = ({ g, children, color = COL.slate, size = 0.12, dy = 0.17, n = 8 }: { g: G; children: string; color?: string; size?: number; dy?: number; n?: number }) => (
  <Label position={[g.x + (n * g.cs) / 2, g.top - n * g.cs - dy, 0.1]} size={size} color={color}>{children}</Label>
);
export const Above = ({ g, children, color = COL.ink, size = 0.14, n = 8 }: { g: G; children: string; color?: string; size?: number; n?: number }) => (
  <Label position={[g.x + (n * g.cs) / 2, g.top + 0.17, 0.1]} size={size} color={color}>{children}</Label>
);
export { Cells, COL, Dot, Label, Outline, R, Seg };
export const hl = (g: G, i: number, j: number, color: string, w = 0.3) => <Outline x={gx(g, j)} y={g.top - (i + 1) * g.cs} w={g.cs} h={g.cs} color={color} width={w * 10} z={0.2} />;
/** 2 x 2 small grids */
export const GQ = (k: number): G => ({ x: -4.7 + (k % 2) * 2.9, top: 1.5 - Math.floor(k / 2) * 2.0, cs: 0.18 });
/** a horizontal bar: label on the left, value text at the end, length = v / max * w */
export function HB({ x, y, w, v, max, color, label, text, h = 0.22 }: { x: number; y: number; w: number; v: number; max: number; color: string; label?: string; text?: string; h?: number }) {
  const len = Math.max(0, Math.min(1, v / max)) * w;
  return (
    <group>
      {label && <Label position={[x - 0.08, y + h / 2, 0.1]} size={0.12} color={COL.ink} anchorX="right">{label}</Label>}
      <R x={x} y={y} w={w} h={h} color="#f1f5f9" z={0.02} />
      <R x={x} y={y} w={Math.max(len, 0.02)} h={h} color={color} z={0.05} />
      {text !== undefined && <Label position={[x + Math.max(len, 0.02) + 0.08, y + h / 2, 0.1]} size={0.12} color={COL.ink} anchorX="left">{text}</Label>}
    </group>
  );
}
export { bx, by } from './ProbKit';
export type { Bx } from './ProbKit';
