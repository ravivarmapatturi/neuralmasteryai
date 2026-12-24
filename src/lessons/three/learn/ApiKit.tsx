/** Shared drawing pieces for the calling-the-LLM-API story movies: the prompt-engineering kit plus token rows, proportional blocks and a left-aligned label. Numbers: apiStoryData.ts. */
import type { ReactNode } from 'react';
import { COL, Cell, Label } from './PeKit';

export * from './PeKit';

/** a left-aligned label */
export const Say = ({ x, y, color = COL.slate, size = 0.12, children }: { x: number; y: number; color?: string; size?: number; children: string }): ReactNode => (
  <Label position={[x, y, 0.1]} size={size} color={color} anchorX="left">{children}</Label>
);
/** tokens laid out in rows of `per`, token i drawn when show(i) */
export function Toks({ x, y, toks, per = 10, w = 0.56, h = 0.3, size = 0.1, fill, show = () => true }: { x: number; y: number; toks: string[]; per?: number; w?: number; h?: number; size?: number; fill?: (i: number) => string | undefined; show?: (i: number) => boolean }): ReactNode {
  return (
    <group>
      {toks.map((t, i) => show(i) && <Cell key={i} x={x + ((i % per) + 0.5) * w} y={y - Math.floor(i / per) * (h + 0.06)} w={w} h={h} fill={fill?.(i) ?? '#f1f5f9'} text={t} size={size} />)}
    </group>
  );
}
export type Part = { n: number; label: string; fill: string };
/** blocks laid left to right, each as wide as its token count times k; returns nothing outside show */
export function Blocks({ x, y, parts, k, h = 0.42, size = 0.095, show = () => true }: { x: number; y: number; parts: Part[]; k: number; h?: number; size?: number; show?: (i: number) => boolean }): ReactNode {
  let at = x;
  return (
    <group>
      {parts.map((p, i) => { const w = p.n * k, cx = at + w / 2; at += w; return show(i) && <Cell key={i} x={cx} y={y} w={w} h={h} fill={p.fill} text={p.label} size={size} />; })}
    </group>
  );
}
