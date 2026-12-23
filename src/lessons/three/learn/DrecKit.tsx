/** Shared drawing pieces for the deep-recommender story movies: cells, bars, a step card whose rows pace the picture. Numbers: drecStoryData.ts. */
import type { ReactNode } from 'react';
import { COL, CX, Label, R, StepCard, sp, useSceneTime } from './SeqKit';

export * from './SeqKit';
export { Label, R };

const T0 = 0.4, GAP = 0.85;
/** seconds at which row i of a card appears */
export const at = (i: number) => T0 + i * GAP;
/** scene length that fits n card rows */
export const dur = (n: number) => T0 + n * GAP + 1.4;
/** has row i been shown yet */
export function useRow() { const t = useSceneTime(); return (i: number) => t >= at(i); }
/** the card on the right; its rows appear one by one, the picture on the left uses useRow() with the same indices */
export const Card = ({ title, rows, tone = 'teal' }: { title: string; rows: ReactNode[]; tone?: 'teal' | 'rose' | 'green' | 'blue' | 'amber' | 'violet' }): ReactNode => (
  <StepCard position={[CX, 0.1, 0]} tone={tone} title={title} times={rows.map((_, i) => at(i))} rows={rows} />
);
export { sp, COL, CX };

/** one filled cell centred at (x, y) with a short text */
export const Cell = ({ x, y, w, h, fill = '#f1f5f9', text, color = COL.ink, size = 0.13, z = 0.03 }: { x: number; y: number; w: number; h: number; fill?: string; text?: string; color?: string; size?: number; z?: number }): ReactNode => (
  <group>
    <R x={x - w / 2 + 0.015} y={y - h / 2 + 0.015} w={w - 0.03} h={h - 0.03} color={fill} z={z} />
    {text !== undefined && <Label position={[x, y, z + 0.05]} size={size} color={color}>{text}</Label>}
  </group>
);
/** white (0) to blue (1) */
export const blue = (v: number) => { const k = Math.max(0, Math.min(1, v)); const m = (a: number, b: number) => Math.round(a + (b - a) * k); return `rgb(${m(255, 96)},${m(255, 165)},${m(255, 250)})`; };
/** horizontal bar from x0, centred on y */
export const Hbar = ({ x0, y, len, h = 0.2, color, text, label, lx }: { x0: number; y: number; len: number; h?: number; color: string; text?: string; label?: string; lx?: number }): ReactNode => (
  <group>
    <R x={x0} y={y - h / 2} w={Math.max(len, 0.02)} h={h} color={color} z={0.05} />
    {text !== undefined && <Label position={[x0 + Math.max(len, 0.02) + 0.08, y, 0.1]} size={0.12} color={COL.ink} anchorX="left">{text}</Label>}
    {label !== undefined && <Label position={[lx ?? x0 - 0.08, y, 0.1]} size={0.12} color={COL.slate} anchorX="right">{label}</Label>}
  </group>
);
/** vertical bar standing on y0 */
export const VB = ({ x, y0, w, h, color, label, text }: { x: number; y0: number; w: number; h: number; color: string; label?: string; text?: string }): ReactNode => (
  <group>
    <R x={x - w / 2} y={y0} w={w} h={Math.max(h, 0.015)} color={color} z={0.05} />
    {text !== undefined && <Label position={[x, y0 + Math.max(h, 0.015) + 0.11, 0.1]} size={0.11} color={COL.ink}>{text}</Label>}
    {label !== undefined && <Label position={[x, y0 - 0.14, 0.1]} size={0.11} color={COL.slate}>{label}</Label>}
  </group>
);
/** a small grid of numbers: rows x cols, row labels on the left, column labels on top */
export function Grid({ x, top, cw = 0.62, ch = 0.34, vals, rows, cols, fill, size = 0.12, hiRow, hiCol, shade }: {
  x: number; top: number; cw?: number; ch?: number; vals: string[][]; rows?: string[]; cols?: string[]; fill?: (r: number, c: number) => string; size?: number; hiRow?: number; hiCol?: number; shade?: number[][];
}): ReactNode {
  return (
    <group>
      {cols?.map((c, j) => <Label key={c} position={[x + (j + 0.5) * cw, top + 0.17, 0.1]} size={0.115} color={COL.slate}>{c}</Label>)}
      {vals.map((r, i) => (
        <group key={i}>
          {rows && <Label position={[x - 0.08, top - (i + 0.5) * ch, 0.1]} size={0.115} color={COL.slate} anchorX="right">{rows[i]}</Label>}
          {r.map((v, j) => <Cell key={j} x={x + (j + 0.5) * cw} y={top - (i + 0.5) * ch} w={cw} h={ch} fill={fill ? fill(i, j) : shade ? blue(shade[i][j]) : '#f1f5f9'} text={v} size={size} />)}
        </group>
      ))}
      {hiRow !== undefined && <R x={x - 0.02} y={top - (hiRow + 1) * ch - 0.01} w={vals[0].length * cw + 0.04} h={ch + 0.02} color={COL.org} opacity={0.25} z={0.2} />}
      {hiCol !== undefined && <R x={x + hiCol * cw - 0.01} y={top - vals.length * ch - 0.02} w={cw + 0.02} h={vals.length * ch + 0.04} color={COL.org} opacity={0.25} z={0.2} />}
    </group>
  );
}
