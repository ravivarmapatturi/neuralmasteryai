/** Shared drawing pieces for the LLM evaluation and serving story movies. Numbers: evsStoryData.ts. */
import type { ReactNode } from 'react';
import { COL, Cell, Label } from './SrsdKit';

export * from './SrsdKit';

export const FILL = { ok: '#bbf7d0', bad: '#fecaca', neu: '#f1f5f9', amb: '#fef3c7', blu: '#dbeafe', vio: '#ede9fe' };
export type TCell = { t: string; fill?: string; color?: string };
export type TRow = { label: string; cells: TCell[]; lc?: string };
/** a labelled table: row labels at the left edge, one cell per column; row i is drawn when show(i) */
export function Tab({ x, top, rows, cols, show = () => true, cw = 0.75, ch = 0.32, lw = 1.5, size = 0.115 }: { x: number; top: number; rows: TRow[]; cols: string[]; show?: (i: number) => boolean; cw?: number; ch?: number; lw?: number; size?: number }): ReactNode {
  return (
    <group>
      {cols.map((t, j) => <Label key={t + j} position={[x + lw + (j + 0.5) * cw, top + 0.17, 0.1]} size={0.11} color={COL.slate}>{t}</Label>)}
      {rows.map((r, i) => show(i) && (
        <group key={i}>
          <Label position={[x, top - (i + 0.5) * ch, 0.1]} size={size} color={r.lc ?? COL.ink} anchorX="left">{r.label}</Label>
          {r.cells.map((q, j) => <Cell key={j} x={x + lw + (j + 0.5) * cw} y={top - (i + 0.5) * ch} w={cw} h={ch} fill={q.fill ?? FILL.neu} text={q.t} color={q.color ?? COL.ink} size={size} />)}
        </group>
      ))}
    </group>
  );
}
export const tick = (b: boolean) => (b ? '✓' : '✗');
export const tf = (b: boolean): TCell => ({ t: tick(b), fill: b ? FILL.ok : FILL.bad });
