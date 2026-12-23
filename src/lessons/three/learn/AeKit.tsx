/** Shared drawing pieces for the autoencoder movies: a pixel grid (a 5x5 image, optionally with its numbers), a map box, kind colours. */
import { Dot, Label, Seg, R, C, FNT, heat, Axes, bx, by, type Bx } from './TrainKit';
import { Outline, Curve } from './ProbKit';
import { KIND_COLORS, SIDE, px } from './aeStoryData';

export { Movie, StepCard, T, sp, Trace, Poly, Legend, CARD, PB, Head, LogBar, useSceneTime, lerp, ease, seg } from './TrainKit';
export { Axes, C, Dot, Label, Seg, R, bx, by, FNT, heat, Outline, Curve, KIND_COLORS };
export type { Bx };

const ink = (v: number) => {
  const q = Math.max(0, Math.min(1, v)), m = (a: number, b: number) => Math.round(a + (b - a) * q);
  return `rgb(${m(255, 30)},${m(255, 41)},${m(255, 59)})`;
};

/**
 * A 5x5 picture. (x, y) is the lower-left corner, `cell` the side of one pixel. mode 'gray': 0 = white, 1 = dark;
 * 'diff': blue for negative, orange for positive (scaled by `m`). `show` limits how many rows are drawn (0..1 reveal), `marks` outlines pixels.
 */
export function Grid({ x, y, cell, v, mode = 'gray', m = 1, nums = false, fmt = px, marks, markColor = '#dc2626', frame = '#94a3b8', show = 1, ns = 0.1, z = 0.05, side = SIDE }: {
  x: number; y: number; cell: number; v: number[]; mode?: 'gray' | 'diff'; m?: number; nums?: boolean | number[]; fmt?: (v: number) => string; marks?: number[]; markColor?: string; frame?: string; show?: number; ns?: number; z?: number; side?: number;
}) {
  const NP = side * side, n = Math.round(NP * Math.max(0, Math.min(1, show)));
  return (
    <group>
      <R x={x - 0.02} y={y - 0.02} w={side * cell + 0.04} h={side * cell + 0.04} color={frame} z={z - 0.02} />
      {v.slice(0, NP).map((q, i) => {
        const r = Math.floor(i / side), c = i % side, px0 = x + c * cell, py0 = y + (side - 1 - r) * cell;
        const col = mode === 'gray' ? ink(q) : heat(q, m);
        const dark = mode === 'gray' ? q > 0.5 : Math.abs(q) / m > 0.6;
        return (
          <group key={i}>
            {i < n && <R x={px0 + 0.006} y={py0 + 0.006} w={cell - 0.012} h={cell - 0.012} color={col} z={z} />}
            {(nums === true || (Array.isArray(nums) && nums.includes(i))) && i < n && <Label position={[px0 + cell / 2, py0 + cell / 2, z + 0.02]} size={ns} color={dark ? '#fff' : FNT}>{fmt(q)}</Label>}
          </group>
        );
      })}
      {marks?.map((i) => <Outline key={`m${i}`} x={x + (i % side) * cell} y={y + (side - 1 - Math.floor(i / side)) * cell} w={cell} h={cell} color={markColor} width={1.6} z={z + 0.04} />)}
    </group>
  );
}

/** map box for 2-number codes (data coordinates) */
export const mapBox = (x0: number, y0: number, w: number, h: number, lo: [number, number], hi: [number, number]): Bx => ({ x0, y0, w, h, xr: [lo[0], hi[0]], yr: [lo[1], hi[1]] });

/** a small coloured dot per image, coloured by kind (grey for the odd glyphs) */
export function KindDot({ p, k, r = 0.07, z = 0.12 }: { p: [number, number]; k: number; r?: number; z?: number }) {
  return <Dot p={p} r={r} color={k >= 0 ? KIND_COLORS[k] : '#dc2626'} z={z} />;
}

/** an arrow from a to b with a head */
export function Arrow({ a, b, color = '#64748b', width = 2, z = 0.08 }: { a: [number, number]; b: [number, number]; color?: string; width?: number; z?: number }) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, h = 0.13;
  return (
    <group>
      <Seg a={a} b={b} color={color} width={width} z={z} />
      <Seg a={b} b={[b[0] - ux * h - uy * h * 0.55, b[1] - uy * h + ux * h * 0.55]} color={color} width={width} z={z} />
      <Seg a={b} b={[b[0] - ux * h + uy * h * 0.55, b[1] - uy * h - ux * h * 0.55]} color={color} width={width} z={z} />
    </group>
  );
}

export const circle = (cx: number, cy: number, rx: number, ry: number, n = 40): [number, number][] => Array.from({ length: n + 1 }, (_, i) => [cx + rx * Math.cos((i / n) * 2 * Math.PI), cy + ry * Math.sin((i / n) * 2 * Math.PI)] as [number, number]);
