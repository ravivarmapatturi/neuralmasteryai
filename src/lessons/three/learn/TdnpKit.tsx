/**
 * Shared pieces of the deep-network training movies: the Story / Pic / Note / Card fit of RagKit plus a small grid whose cells appear one at a time and a log10 helper.
 * Numbers: tdnpData.ts.
 */
import type { ReactNode } from 'react';
import { COL, Cell, Label } from './RagKit';

export * from './RagKit';
export { Dot } from './ProbKit';
import { pt as pt3, type Bx } from './ProbKit';
export type { Bx };
/** scene position of data point (x, y) on axes b, as [x, y] */
export const pt = (b: Bx, x: number, y: number): [number, number] => { const v = pt3(b, x, y); return [v[0], v[1]]; };

export const OKF = '#bbf7d0', BADF = '#fecaca', BLUF = '#dbeafe', ORGF = '#ffedd5', AMBF = '#fef3c7', VIOF = '#ede9fe', NEUF = '#f1f5f9';
export type GC = { t: string; fill?: string; color?: string } | null;
/** a grid with row labels at the left and column heads on top; cell (i, j) is drawn when cell(i, j) returns something */
export function GridS({ x, top, lw = 0.9, cw = 0.8, ch = 0.3, rows, cols, cell, size = 0.1, headShow = true }: { x: number; top: number; lw?: number; cw?: number | number[]; ch?: number; rows: string[]; cols: string[]; cell: (i: number, j: number) => GC; size?: number; headShow?: boolean }): ReactNode {
  const w = (j: number) => (Array.isArray(cw) ? cw[j] : cw);
  const cx = (j: number) => x + lw + Array.from({ length: j }, (_, k) => w(k)).reduce((a, b) => a + b, 0) + w(j) / 2;
  return (
    <group>
      {headShow && cols.map((c, j) => <Label key={`h${j}`} position={[cx(j), top + 0.17, 0.1]} size={size} color={COL.slate}>{c}</Label>)}
      {rows.map((r, i) => (
        <group key={r + i}>
          {cols.some((_, j) => cell(i, j)) && <Label position={[x + lw - 0.06, top - (i + 0.5) * ch, 0.1]} size={size} color={COL.ink} anchorX="right">{r}</Label>}
          {cols.map((_, j) => { const q = cell(i, j); return q ? <Cell key={j} x={cx(j)} y={top - (i + 0.5) * ch} w={w(j)} h={ch} fill={q.fill ?? NEUF} text={q.t} color={q.color ?? COL.ink} size={size} /> : null; })}
        </group>
      ))}
    </group>
  );
}
/** log10 with a floor, for charts that span many powers of ten */
export const lg = (v: number, floor = -36) => Math.max(floor, Math.log10(Math.max(v, 1e-300)));
/** a number with a plain minus sign and no leading zero, for small cells */
export const q = (v: number, d = 3) => { if (+v.toFixed(d) === 0) return '0'; return v.toFixed(d).replace(/^(-?)0\./, '$1.').replace('-', '−'); };
