/** Shared drawing pieces for the search learning-to-rank story movies: a labelled number cell, a feature table, horizontal bars. */
import type { ReactNode } from 'react';
import { COL, Label, R } from './RankfKit';

export * from './RankfKit';
export { Label, R };

/** one filled cell centred at (x, y) with a number or word in it */
export const Cell = ({ x, y, w, h, fill = '#f1f5f9', text, color = COL.ink, size = 0.13, z = 0.03 }: { x: number; y: number; w: number; h: number; fill?: string; text?: string; color?: string; size?: number; z?: number }): ReactNode => (
  <group>
    <R x={x - w / 2 + 0.015} y={y - h / 2 + 0.015} w={w - 0.03} h={h - 0.03} color={fill} z={z} />
    {text !== undefined && <Label position={[x, y, z + 0.05]} size={size} color={color}>{text}</Label>}
  </group>
);
/** white (0) to blue (1) */
export const blue = (v: number) => { const k = Math.max(0, Math.min(1, v)); const m = (a: number, b: number) => Math.round(a + (b - a) * k); return `rgb(${m(255, 96)},${m(255, 165)},${m(255, 250)})`; };
/** a horizontal bar from x0, centred on y, `len` long */
export const Hbar = ({ x0, y, len, h = 0.2, color, text, label, lx }: { x0: number; y: number; len: number; h?: number; color: string; text?: string; label?: string; lx?: number }): ReactNode => (
  <group>
    <R x={x0} y={y - h / 2} w={Math.max(len, 0.02)} h={h} color={color} z={0.05} />
    {text !== undefined && <Label position={[x0 + Math.max(len, 0.02) + 0.08, y, 0.1]} size={0.12} color={COL.ink} anchorX="left">{text}</Label>}
    {label !== undefined && <Label position={[lx ?? x0 - 0.08, y, 0.1]} size={0.12} color={COL.slate} anchorX="right">{label}</Label>}
  </group>
);
export const DOCIDS = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8'];
