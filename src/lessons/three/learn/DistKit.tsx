/** Shared drawing pieces for the distributed-training story movies. Numbers: distStoryData.ts. */
import type { ReactNode } from 'react';
import { Cell, COL, Label } from './EvsKit';
import { Outline } from './ProbKit';

export * from './EvsKit';
export const TINT = ['#dbeafe', '#ffedd5', '#dcfce7', '#ede9fe', '#fef3c7', '#ccfbf1'];
/** a row of equal cells starting at (x, y), cell i drawn when show(i) */
export function Strip({ x, y, items, w = 0.5, h = 0.3, size = 0.11, show = () => true }: { x: number; y: number; items: { t: string; fill?: string; color?: string }[]; w?: number; h?: number; size?: number; show?: (i: number) => boolean }): ReactNode {
  return <group>{items.map((q, i) => show(i) && <Cell key={i} x={x + (i + 0.5) * w} y={y} w={w} h={h} fill={q.fill ?? '#f1f5f9'} text={q.t} color={q.color ?? COL.ink} size={size} />)}</group>;
}
export { Outline };

export const FILLS = { ok: '#bbf7d0', bad: '#fecaca', neu: '#f1f5f9', amb: '#fef3c7', blu: '#dbeafe', vio: '#ede9fe', org: '#ffedd5' };
export const sg = (v: number) => (v < 0 ? '−' : '') + Math.abs(v);
/** a small grid of numbers: rows are workers, columns are chunks; cell fill by (r, k) */
export function Mat({ x, top, v, cs = 0.3, fill, size = 0.12, label, labelColor }: { x: number; top: number; v: number[][]; cs?: number; fill?: (r: number, k: number) => string; size?: number; label?: string; labelColor?: string }): ReactNode {
  return (
    <group>
      {label && <Label position={[x + (v[0].length * cs) / 2, top + 0.2, 0.1]} size={0.11} color={labelColor ?? COL.slate}>{label}</Label>}
      {v.map((row, r) => row.map((n, k) => <Cell key={`${r}-${k}`} x={x + (k + 0.5) * cs} y={top - (r + 0.5) * cs} w={cs} h={cs} fill={fill?.(r, k) ?? FILLS.neu} text={sg(n)} size={size} />))}
    </group>
  );
}
export { COL, Label };
