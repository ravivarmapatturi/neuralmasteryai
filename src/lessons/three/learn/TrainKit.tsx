/** Shared pieces for the "Training deep networks" movies: a scene-cycling movie on HandKit, line traces, log bars and legends. */
import type { ReactNode } from 'react';
import { CycleMovie, StepCard } from './HandKit';
import { Axes, C, CAM, CX, DataCard, Label, Poly, R, Seg, Dot, bx, by, ease, lerp, seg, sp, useSceneTime, BLANK, type Bx } from './LossKit';

export { Axes, C, CX, DataCard, Label, Poly, R, Seg, Dot, bx, by, ease, lerp, seg, sp, useSceneTime, BLANK, StepCard };
export type { Bx };
export const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
export const PB = (xr: [number, number], yr: [number, number]): Bx => ({ x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr, yr });
/** card position used by every scene (the plot is on the left, the card on the right) */
export const CARD: [number, number, number] = [CX, 0.4, 0];
export const FNT = '#0f172a';

/** a movie made of several scenes shown in order (auto-advance, a click always wins) */
export function Movie<K extends string>({ order, dur, cap, names, render, label = 'Scene' }: {
  order: readonly K[]; dur: Record<K, number>; cap: Record<K, string>; names: Record<K, string>; render: (k: K) => ReactNode; label?: string;
}) {
  return <CycleMovie<K> keys={order} dur={(k) => dur[k]} cap={(k) => cap[k]} name={(k) => names[k]} label={label} render={render} camera={CAM} />;
}

/** a line that grows with the scene: the first `k` points of ys (x = index + x0) */
export function Trace({ b, ys, k, color, width = 2.4, x0 = 0, xs, z = 0.07 }: { b: Bx; ys: number[]; k: number; color: string; width?: number; x0?: number; xs?: number[]; z?: number }) {
  const n = Math.min(ys.length - 1, Math.floor(k));
  if (n < 1) return null;
  const hi = b.yr[1], lo = b.yr[0];
  return <Poly b={b} xy={ys.slice(0, n + 1).map((y, i) => [xs ? xs[i] : x0 + i, Math.min(hi, Math.max(lo, y))] as [number, number])} color={color} width={width} z={z} />;
}
/** the head of a growing trace */
export function Head({ b, ys, k, color, xs, x0 = 0 }: { b: Bx; ys: number[]; k: number; color: string; xs?: number[]; x0?: number }) {
  const n = Math.min(ys.length - 1, Math.max(0, Math.floor(k)));
  return <Dot p={[bx(b, xs ? xs[n] : x0 + n), by(b, Math.min(b.yr[1], Math.max(b.yr[0], ys[n])))]} r={0.075} color={color} z={0.12} />;
}

/** a bar on a log10 axis: value v between 10^lo and 10^hi */
export function LogBar({ x, y0, w, h, v, lo, hi, color, opacity = 0.9 }: { x: number; y0: number; w: number; h: number; v: number; lo: number; hi: number; color: string; opacity?: number }) {
  const q = Math.max(0, Math.min(1, (Math.log10(Math.max(v, 1e-30)) - lo) / (hi - lo)));
  return <R x={x} y={y0} w={w} h={q * h} color={color} opacity={opacity} z={0.05} />;
}
/** tick list for a log axis (exponents) */
export const logTicks = (lo: number, hi: number, step = 1): [number, string][] => Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => { const e = lo + i * step; return [e, `1e${e}`] as [number, string]; });

/** small legend: coloured dash + text, laid out in a row at the top of the plot */
export function Legend({ items, x = -4.8, y = 2.1, gap = 1.9, xs }: { items: [string, string][]; x?: number; y?: number; gap?: number; xs?: number[] }) {
  return (
    <group>
      {items.map(([c, t], i) => (
        <group key={t}>
          <R x={(xs ? xs[i] : x + i * gap)} y={y - 0.03} w={0.22} h={0.07} color={c} z={0.1} />
          <Label position={[(xs ? xs[i] : x + i * gap) + 0.3, y, 0.1]} size={0.12} color={FNT} anchorX="left">{t}</Label>
        </group>
      ))}
    </group>
  );
}

/** blue -> white -> orange colour for a value in [-m, m] */
export function heat(v: number, m: number): string {
  const q = Math.max(-1, Math.min(1, v / m)), mix = (a: number, b: number, k: number) => Math.round(a + (b - a) * k);
  const A = q < 0 ? [37, 99, 235] : [234, 88, 12], k = Math.abs(q) * 0.85;
  return `rgb(${mix(255, A[0], k)},${mix(255, A[1], k)},${mix(255, A[2], k)})`;
}
