/**
 * Drawing kit for the attention story movies: coloured number cells, vectors, matrices and "bar tables" (rows of tokens,
 * one column per stage of a calculation). Everything is placed in scene units; y is the top edge for grids.
 */
import type { ReactNode } from 'react';
import { Label, Outline, R, Seg, C } from './LossKit';

export { Axes, C, CX, Dot, Label, Poly, R, RD, Seg, bx, by, ease, f2, f3, lerp, seg, sp, useSceneTime, DataCard, type Bx } from './LossKit';
export { CycleMovie, StepCard, Hid } from './HandKit';
export const CAM: [number, number, number] = [0, 0, 7.9];

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => {
  const A = hex(a), B = hex(b);
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
};
/** diverging colour: blue for positive, red for negative, white at zero; m = value that gives the strongest tint */
export const divCol = (v: number, m = 2) => (v >= 0 ? mix('#ffffff', '#3b82f6', Math.min(1, v / m) * 0.7) : mix('#ffffff', '#ef4444', Math.min(1, -v / m) * 0.7));
/** sequential colour for weights between 0 and 1 */
export const seqCol = (v: number, c = '#2563eb') => mix('#ffffff', c, Math.min(1, Math.max(0, v)) * 0.75);
export const sgn = (v: number) => (v < 0 ? '-' : '') + Math.abs(v).toFixed(2);
export const v4 = (v: number[]) => `(${v.map((x) => sgn(x)).join(', ')})`;
export const NAN_TEXT = '-∞';

/** one coloured cell with its number */
export function Cell({ x, y, w, h, fill, text, size = 0.12, color = '#0f172a', edge = '#cbd5e1', z = 0.03 }: { x: number; y: number; w: number; h: number; fill: string; text?: string; size?: number; color?: string; edge?: string; z?: number }) {
  return (
    <group>
      <R x={x} y={y} w={w} h={h} color={fill} z={z} />
      <Outline x={x} y={y} w={w} h={h} color={edge} width={1} z={z + 0.01} />
      {text !== undefined && <Label position={[x + w / 2, y + h / 2, z + 0.06]} size={size} color={color}>{text}</Label>}
    </group>
  );
}

/** a row vector; `n` = how many cells are visible so far (cells appear left to right) */
export function VecRow({ x, y, v, cw = 0.52, ch = 0.34, n, label, lc = C.ink, m = 2, fmt = sgn, fill, labelRight = false, size }: {
  x: number; y: number; v: number[]; cw?: number; ch?: number; n?: number; label?: string; lc?: string; m?: number; fmt?: (v: number) => string; fill?: (v: number) => string; labelRight?: boolean; size?: number;
}) {
  const shown = n ?? v.length;
  return (
    <group>
      {v.map((a, i) => (i < shown ? <Cell key={i} x={x + i * cw} y={y} w={cw} h={ch} fill={(fill ?? ((q) => divCol(q, m)))(a)} text={fmt(a)} size={size} /> : null))}
      {label && (labelRight
        ? <Label position={[x + v.length * cw + 0.1, y + ch / 2, 0.1]} size={0.13} color={lc} anchorX="left">{label}</Label>
        : <Label position={[x - 0.1, y + ch / 2, 0.1]} size={0.13} color={lc} anchorX="right">{label}</Label>)}
    </group>
  );
}

/** a matrix drawn from its top-left corner; show(i, j) decides which cells exist yet; hi = row to outline */
export function Grid({ x, y, m, cw = 0.5, ch = 0.34, color, fmt = sgn, show, rows, rowCols, cols, colCols, hiRow, hiCol, noText = false, mask, size, title, titleColor = '#334155', rowSide = 'left' }: {
  x: number; y: number; m: number[][]; cw?: number; ch?: number; color?: (v: number) => string; fmt?: (v: number) => string; show?: (i: number, j: number) => boolean;
  rows?: string[]; rowCols?: string[]; cols?: string[]; colCols?: string[]; hiRow?: number; hiCol?: number; noText?: boolean; mask?: (i: number, j: number) => boolean; size?: number; title?: string; titleColor?: string; rowSide?: 'left' | 'right';
}) {
  const col = color ?? ((v) => divCol(v, 2));
  const nr = m.length, nc = m[0].length;
  return (
    <group>
      {title && <Label position={[x + (nc * cw) / 2, y + (cols ? 0.42 : 0.2), 0.1]} size={0.14} color={titleColor}>{title}</Label>}
      {m.map((r, i) => r.map((v, j) => {
        if (show && !show(i, j)) return null;
        const masked = mask?.(i, j);
        return <Cell key={`${i}-${j}`} x={x + j * cw} y={y - (i + 1) * ch} w={cw} h={ch} fill={masked ? '#e2e8f0' : col(v)} text={noText ? undefined : masked ? NAN_TEXT : fmt(v)} size={size} color={masked ? '#64748b' : '#0f172a'} />;
      }))}
      {rows?.map((t, i) => (rowSide === 'left'
        ? <Label key={i} position={[x - 0.08, y - (i + 0.5) * ch, 0.1]} size={0.13} color={rowCols?.[i] ?? C.ink} anchorX="right">{t}</Label>
        : <Label key={i} position={[x + nc * cw + 0.08, y - (i + 0.5) * ch, 0.1]} size={0.13} color={rowCols?.[i] ?? C.ink} anchorX="left">{t}</Label>))}
      {cols?.map((t, j) => <Label key={j} position={[x + (j + 0.5) * cw, y + 0.15, 0.1]} size={0.13} color={colCols?.[j] ?? C.ink}>{t}</Label>)}
      {hiRow !== undefined && <Outline x={x} y={y - (hiRow + 1) * ch} w={nc * cw} h={ch} color={C.vio} width={3} z={0.12} />}
      {hiCol !== undefined && <Outline x={x + hiCol * cw} y={y - nr * ch} w={cw} h={nr * ch} color={C.vio} width={3} z={0.12} />}
    </group>
  );
}

/** a column vector (one cell per row), same geometry as a one-column Grid */
export const ColVec = (p: Omit<Parameters<typeof Grid>[0], 'm'> & { v: number[] }) => <Grid {...p} m={p.v.map((a) => [a])} />;

/** one number with a horizontal bar behind it (bar length = value / max) */
export function BarCell({ x, y, w, h, v, max, text, color, dim = false }: { x: number; y: number; w: number; h: number; v: number; max: number; text: string; color: string; dim?: boolean }) {
  const len = Math.max(0, Math.min(1, v / max)) * (w - 0.06);
  return (
    <group>
      <R x={x} y={y} w={w - 0.04} h={h - 0.04} color="#f1f5f9" z={0.02} />
      {len > 0.005 && <R x={x} y={y} w={len} h={h - 0.04} color={color} opacity={dim ? 0.25 : 0.6} z={0.03} />}
      <Label position={[x + 0.06, y + (h - 0.04) / 2, 0.1]} size={0.13} color="#0f172a" anchorX="left">{text}</Label>
    </group>
  );
}

/** rows of tokens, one column per stage of a calculation; stages appear one at a time (cols is revealed up to `n`) */
export function BarTable({ x, y, rows, rowCols, stages, n, cw = 1.3, ch = 0.4, color = C.blu }: {
  x: number; y: number; rows: string[]; rowCols: string[]; stages: { head: string; vals: number[]; text?: (v: number, i: number) => string; max: number; color?: string; dimIf?: (i: number) => boolean }[]; n: number; cw?: number; ch?: number; color?: string;
}) {
  return (
    <group>
      {rows.map((t, i) => <Label key={i} position={[x - 0.08, y - (i + 0.5) * ch, 0.1]} size={0.14} color={rowCols[i]} anchorX="right">{t}</Label>)}
      {stages.map((s, k) => (k < n ? (
        <group key={k}>
          <Label position={[x + k * cw + (cw - 0.04) / 2, y + 0.18, 0.1]} size={0.13} color="#334155">{s.head}</Label>
          {s.vals.map((v, i) => <BarCell key={i} x={x + k * cw} y={y - (i + 1) * ch} w={cw} h={ch} v={v} max={s.max} text={s.text ? s.text(v, i) : sgn(v)} color={s.color ?? color} dim={s.dimIf?.(i)} />)}
        </group>
      ) : null))}
    </group>
  );
}

/** a labelled arrow-ish connector line with a caption */
export function Link({ a, b, text, color = '#94a3b8', width = 2 }: { a: [number, number]; b: [number, number]; text?: string; color?: string; width?: number }) {
  return (
    <group>
      <Seg a={a} b={b} color={color} width={width} />
      {text && <Label position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.16, 0.1]} size={0.13} color="#475569">{text}</Label>}
    </group>
  );
}

export const rows = (...r: (ReactNode | false)[]) => r.map((x) => x || ' ');
