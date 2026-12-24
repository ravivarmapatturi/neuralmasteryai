/** Shared drawing pieces for the prompt-engineering story movies: the supervised-fine-tuning kit plus labelled cell grids, vertical bars and signed bars. Numbers: peStoryData.ts. */
import type { ReactNode } from 'react';
import { COL, Cell, Label, R } from './SftKit';
import { Bar } from './EflKit';

export * from './SftKit';
export { Bar };

export const FILL = { ok: '#bbf7d0', bad: '#fecaca', neu: '#f1f5f9', amb: '#fef3c7', blu: '#dbeafe', vio: '#ede9fe', org: '#ffedd5' };
/** the colour of a ticket label: refund blue, shipping green, login violet */
export const LAB_FILL = ['#dbeafe', '#bbf7d0', '#ede9fe'];
export const LAB_COL = [COL.blu, COL.grn, COL.vio];

export type ColSpec = { head: string; at: number; cells: { t: string; fill?: string; color?: string; at?: number }[] };
/** a grid of cells with a row label column; column j appears at card row cols[j].at (a cell can override with its own at) */
export function Cols({ x, top, labels, cols, s, cw = 0.72, ch = 0.3, lw = 0.95, size = 0.105 }: { x: number; top: number; labels: string[]; cols: ColSpec[]; s: (i: number) => boolean; cw?: number; ch?: number; lw?: number; size?: number }): ReactNode {
  return (
    <group>
      {cols.map((c, j) => s(c.at) && <Label key={`h${j}`} position={[x + lw + (j + 0.5) * cw, top + 0.17, 0.1]} size={0.1} color={COL.slate}>{c.head}</Label>)}
      {labels.map((l, i) => <Label key={`l${i}`} position={[x, top - (i + 0.5) * ch, 0.1]} size={size} color={COL.ink} anchorX="left">{l}</Label>)}
      {cols.map((c, j) => c.cells.map((q, i) => s(q.at ?? c.at) && <Cell key={`${j}-${i}`} x={x + lw + (j + 0.5) * cw} y={top - (i + 0.5) * ch} w={cw} h={ch} fill={q.fill ?? FILL.neu} text={q.t} color={q.color ?? COL.ink} size={size} />))}
    </group>
  );
}

export type VBi = { v: number; color: string; text?: string; name?: string };
/** vertical bars standing on y0, `k` world units tall per unit of value; bar i is drawn when show(i) */
export function VBars({ x0, y0, items, k, gap = 0.9, bw = 0.5, show = () => true, size = 0.11 }: { x0: number; y0: number; items: VBi[]; k: number; gap?: number; bw?: number; show?: (i: number) => boolean; size?: number }): ReactNode {
  return <group>{items.map((b, i) => show(i) && <Bar key={i} x={x0 + i * gap} y0={y0} w={bw} h={b.v * k} color={b.color} text={b.text} name={b.name} size={size} />)}</group>;
}
/** a bar that starts at x0 and goes right for a positive value and left for a negative one, `k` units per unit of value */
export function SBar({ x0, y, v, k, color, h = 0.2, text, label }: { x0: number; y: number; v: number; k: number; color: string; h?: number; text?: string; label?: string }): ReactNode {
  const len = Math.max(Math.abs(v) * k, 0.02);
  return (
    <group>
      <R x={v >= 0 ? x0 : x0 - len} y={y - h / 2} w={len} h={h} color={color} z={0.05} />
      {text !== undefined && <Label position={[v >= 0 ? x0 + len + 0.08 : x0 - len - 0.08, y, 0.1]} size={0.12} color={COL.ink} anchorX={v >= 0 ? 'left' : 'right'}>{text}</Label>}
      {label !== undefined && <Label position={[x0 - 2.35, y, 0.1]} size={0.115} color={COL.slate} anchorX="left">{label}</Label>}
    </group>
  );
}
