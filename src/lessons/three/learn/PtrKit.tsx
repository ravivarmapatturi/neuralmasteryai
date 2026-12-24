/** Shared drawing pieces for the LLM pretraining story movies. Numbers: ptrStoryData.ts. */
import type { ReactNode } from 'react';
import { Axes, Cell, COL, Label, Poly, R, Seg, type Bx } from './EvsKit';
import { bx, by } from './ProbKit';

export * from './EvsKit';
export { Axes, Poly, bx, by };
export type { Bx };

/** one colour per document / role, used the same way in every scene */
export const DOC_COL = [COL.blu, COL.org, COL.grn, COL.vio, COL.amb, COL.teal];
export const TINT = ['#dbeafe', '#ffedd5', '#dcfce7', '#ede9fe', '#fef3c7', '#ccfbf1'];
/** a row of equal cells starting at (x, y), cell i drawn when show(i) */
export function Strip({ x, y, items, w = 0.5, h = 0.3, size = 0.11, show = () => true }: { x: number; y: number; items: { t: string; fill?: string; color?: string }[]; w?: number; h?: number; size?: number; show?: (i: number) => boolean }): ReactNode {
  return <group>{items.map((q, i) => show(i) && <Cell key={i} x={x + (i + 0.5) * w} y={y} w={w} h={h} fill={q.fill ?? '#f1f5f9'} text={q.t} color={q.color ?? COL.ink} size={size} />)}</group>;
}
/** a horizontal log10 axis between 10^lo and 10^hi; returns the x of a value */
export const logX = (x0: number, W: number, lo: number, hi: number, v: number) => x0 + ((Math.log10(v) - lo) / (hi - lo)) * W;
export function LogAxis({ x0, y, W, lo, hi, ticks }: { x0: number; y: number; W: number; lo: number; hi: number; ticks: number[] }): ReactNode {
  return (
    <group>
      <R x={x0} y={y - 0.01} w={W} h={0.02} color="#94a3b8" z={0.04} />
      {ticks.map((e) => <group key={e}><Seg a={[logX(x0, W, lo, hi, 10 ** e), y - 0.06]} b={[logX(x0, W, lo, hi, 10 ** e), y + 0.06]} color="#64748b" width={1} /><Label position={[logX(x0, W, lo, hi, 10 ** e), y - 0.2, 0.1]} size={0.1} color={COL.slate}>{`1e${e}`.replace('-', '−')}</Label></group>)}
    </group>
  );
}
