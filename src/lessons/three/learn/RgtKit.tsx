/**
 * Shared pieces of the types-of-RAG story movies: the Story / Pic / Note / Card fit of RagKit plus a small column grid, a chip and a bar row.
 * Numbers: rgtData.ts.
 */
import type { ReactNode } from 'react';
import { COL, Cell, Label } from './RagKit';

export * from './RagKit';
export { Dot } from './ProbKit';

export type GCell = { t: string; fill?: string; color?: string };
export type GCol = { head: string; cells: GCell[]; show: boolean };
/** a grid of columns: column j appears when show is true; row labels at the left */
export function Grid({ x, top, lw = 0.55, cw = 0.8, ch = 0.3, rows, cols, size = 0.1 }: { x: number; top: number; lw?: number; cw?: number; ch?: number; rows: string[]; cols: GCol[]; size?: number }): ReactNode {
  return (
    <group>
      {rows.map((r, i) => <Label key={r} position={[x + lw - 0.06, top - (i + 0.5) * ch, 0.1]} size={size} color={COL.ink} anchorX="right">{r}</Label>)}
      {cols.map((c, j) => c.show && (
        <group key={c.head}>
          <Label position={[x + lw + (j + 0.5) * cw, top + 0.17, 0.1]} size={size} color={COL.slate}>{c.head}</Label>
          {c.cells.map((q, i) => <Cell key={i} x={x + lw + (j + 0.5) * cw} y={top - (i + 0.5) * ch} w={cw} h={ch} fill={q.fill ?? '#f1f5f9'} text={q.t} color={q.color ?? COL.ink} size={size} />)}
        </group>
      ))}
    </group>
  );
}
export const OKF = '#bbf7d0', BADF = '#fecaca', BLUF = '#dbeafe', ORGF = '#ffedd5', AMBF = '#fef3c7', VIOF = '#ede9fe', NEUF = '#f1f5f9';
