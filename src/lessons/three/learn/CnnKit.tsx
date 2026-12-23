/** Shared drawing pieces for the CNN story movies: number grids, windows, arrows, a left-top anchored layout. */
import type { ReactNode } from 'react';
import { Label } from '../parts';
import { COL, Outline, R, Seg } from './ProbKit';
import type { Grid } from './cnnStoryData';

export { COL, Outline, R, Seg, Axes, Dot, Poly } from './ProbKit';
export { Label } from '../parts';
export { ease, seg, lerp, useSceneTime } from '../Movie3D';
export { DataCard } from '../iso';
export { StepCard, CycleMovie, Hid, rv } from './HandKit';

export const CAM: [number, number, number] = [0, 0, 7.9];
export const CX = 3.45;
export const sp = (c: string, t: string): ReactNode => <span style={{ color: c, fontWeight: 700 }}>{t}</span>;
export const BLANK = ' ';
export const sgn = (v: number) => (v < 0 ? `−${Math.abs(v)}` : String(v));
export const fx = (v: number) => (Number.isInteger(v) ? sgn(v) : (v < 0 ? '−' : '') + Math.abs(v).toFixed(2));

const hex = (n: number) => Math.round(n).toString(16).padStart(2, '0');
const mix = (a: [number, number, number], b: [number, number, number], t: number) => `#${a.map((v, i) => hex(v + (b[i] - v) * t)).join('')}`;
/** pixel 0..9 -> white..ink */
export const imgCol = (v: number, max = 9) => mix([248, 250, 252], [15, 23, 42], Math.min(1, Math.max(0, v / max)));
/** signed value -> blue (negative) .. white .. orange (positive) */
export const divCol = (v: number, m: number) => (v >= 0 ? mix([255, 255, 255], [249, 115, 22], Math.min(1, v / (m || 1))) : mix([255, 255, 255], [37, 99, 235], Math.min(1, -v / (m || 1))));
export const chCol = (c: number, v: number, max = 9) => mix([255, 255, 255], c === 0 ? [220, 38, 38] : c === 1 ? [22, 163, 74] : [37, 99, 235], Math.min(1, v / max));

/** x, y of the left/top corner of cell (r, c) of a grid whose top-left is (x, top) */
export const cx = (x: number, cs: number, c: number) => x + c * cs;
export const cy = (top: number, cs: number, r: number) => top - (r + 1) * cs;

/**
 * A grid of numbers. `mode`: 'img' (grey by value), 'div' (blue/orange by sign), or a custom colour function.
 * `reveal(i, j)` hides cells (drawn as faint empty squares) until true. `nums` prints the values.
 */
export function Cells({ x, top, cs, g, mode = 'img', m = 9, nums = true, reveal, numSize, color, z = 0.03 }: {
  x: number; top: number; cs: number; g: Grid; mode?: 'img' | 'div' | 'ch'; m?: number; nums?: boolean; reveal?: (i: number, j: number) => boolean; numSize?: number; color?: (v: number, i: number, j: number) => string; z?: number;
}) {
  const fs = numSize ?? Math.min(0.15, cs * 0.46);
  return (
    <group>
      {g.map((row, i) => row.map((v, j) => {
        const on = reveal ? reveal(i, j) : true;
        const fill = !on ? '#eef2f7' : color ? color(v, i, j) : mode === 'img' ? imgCol(v, m) : divCol(v, m);
        const dark = on && mode === 'img' && v / m > 0.5;
        return (
          <group key={`${i}-${j}`}>
            <R x={cx(x, cs, j) + cs * 0.03} y={cy(top, cs, i) + cs * 0.03} w={cs * 0.94} h={cs * 0.94} color={fill} opacity={on ? 1 : 0.7} z={z} />
            {nums && on && <Label position={[cx(x, cs, j) + cs / 2, cy(top, cs, i) + cs / 2, z + 0.04]} size={fs} color={dark ? '#ffffff' : '#0f172a'}>{String(v).replace('-', '−')}</Label>}
          </group>
        );
      }))}
    </group>
  );
}

/** a coloured frame around an h x w block of cells starting at (r, c) */
export function Win({ x, top, cs, r, c, h = 3, w = 3, color = COL.org, width = 2.6, dashed = false }: { x: number; top: number; cs: number; r: number; c: number; h?: number; w?: number; color?: string; width?: number; dashed?: boolean }) {
  return <Outline x={cx(x, cs, c)} y={cy(top, cs, r + h - 1)} w={cs * w} h={cs * h} color={color} width={width} z={0.12} dashed={dashed} />;
}
/** a pale tint over a block of cells */
export function Tint({ x, top, cs, r, c, h, w, color, opacity = 0.28 }: { x: number; top: number; cs: number; r: number; c: number; h: number; w: number; color: string; opacity?: number }) {
  return <R x={cx(x, cs, c)} y={cy(top, cs, r + h - 1)} w={cs * w} h={cs * h} color={color} opacity={opacity} z={0.09} />;
}
/** centre of cell (r, c) */
export const ctr = (x: number, top: number, cs: number, r: number, c: number): [number, number] => [x + (c + 0.5) * cs, top - (r + 0.5) * cs];
export const gw = (g: Grid, cs: number) => g[0].length * cs;

/** a label that sits above a grid */
export function Cap({ x, top, w, children, color = '#334155', size = 0.13, dy = 0.2 }: { x: number; top: number; w: number; children: string; color?: string; size?: number; dy?: number }) {
  return <Label position={[x + w / 2, top + dy, 0.05]} size={size} color={color}>{children}</Label>;
}
export function Under({ x, top, cs, g, children, color = '#475569', size = 0.12 }: { x: number; top: number; cs: number; g: Grid; children: string; color?: string; size?: number }) {
  return <Label position={[x + gw(g, cs) / 2, top - g.length * cs - 0.16, 0.05]} size={size} color={color}>{children}</Label>;
}
/** a big symbol (x, =, →) between grids */
export const Sym = ({ at, children, color = '#64748b', size = 0.3 }: { at: [number, number]; children: string; color?: string; size?: number }) => <Label position={[at[0], at[1], 0.05]} size={size} color={color}>{children}</Label>;
export const Arrow = ({ a, b, color = '#94a3b8' }: { a: [number, number]; b: [number, number]; color?: string }) => <Seg a={a} b={b} color={color} width={2} z={0.08} />;
/** the floor panel behind a scene */
export const Panel = ({ x0 = -5.0, w = 6.9, y0 = -1.85, h = 3.9 }: { x0?: number; w?: number; y0?: number; h?: number }) => (
  <mesh position={[x0 + w / 2, y0 + h / 2, -0.04]}><planeGeometry args={[w, h]} /><meshStandardMaterial color="#f8fafc" /></mesh>
);
