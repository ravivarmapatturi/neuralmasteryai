/** Shared drawing pieces for the search + recommendation system design story movies. Numbers: srsdStoryData.ts. */
import type { ReactNode } from 'react';
import { COL, Cell, Hbar, Label, Node } from './DrecKit';

export * from './DrecKit';

export type BarItem = { label: string; v: number; color: string; text?: string };
/** a list of horizontal bars, one per row; bar i is drawn when show(i) is true */
export function Bars({ items, x0 = -2.7, top = 1.4, gap = 0.4, W = 2.2, h = 0.24, show = () => true, max }: { items: BarItem[]; x0?: number; top?: number; gap?: number; W?: number; h?: number; show?: (i: number) => boolean; max?: number }): ReactNode {
  const m = max ?? Math.max(...items.map((b) => b.v));
  return (
    <group>
      {items.map((b, i) => show(i) && <Hbar key={i} x0={x0} y={top - i * gap} len={(b.v / m) * W} h={h} color={b.color} text={b.text} label={b.label} />)}
    </group>
  );
}
/** a small left-aligned note line */
export const Note = ({ y, children, color = COL.slate, x = -4.75 }: { y: number; children: string; color?: string; x?: number }): ReactNode => (
  <Label position={[x, y, 0.1]} size={0.12} color={color} anchorX="left">{children}</Label>
);
/** a labelled chain of boxes, box i shown when show(i) */
export function Chain({ y, items, x0 = -4.7, w = 1.0, gap = 0.18, colors, show = () => true }: { y: number; items: string[]; x0?: number; w?: number; gap?: number; colors?: string[]; show?: (i: number) => boolean }): ReactNode {
  return (
    <group>
      {items.map((s, i) => show(i) && <Node key={i} x={x0 + w / 2 + i * (w + gap)} y={y} w={w} h={0.42} label={s} size={0.1} color={colors?.[i] ?? COL.blu} />)}
    </group>
  );
}
export { Cell };
