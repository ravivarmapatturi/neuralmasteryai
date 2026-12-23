/** Shared drawing pieces for the optimizer story movies: the valley with its contours, a ball's trail, a log-loss plot, number formats. */
import type { ReactNode } from 'react';
import { Axes, Dot, PB, Poly, Seg, bx, by, type Bx } from './LossKit';
import { LEVELS, contour, type V2 } from './optStoryData';

export * from './LossKit';
export { StepCard, Hid, rv } from './HandKit';

/** the valley plot box: w1 along (gentle), w2 across (steep) */
export const VB = PB([-5, 5], [-0.62, 0.62]);
export const SB: Bx = { x0: 2.3, y0: -1.85, w: 2.6, h: 0.95, xr: [0, 100], yr: [-2, 1.5] };
export const CARD_X = 3.6;
/** number with a true minus sign, trimmed to d decimals (default 2) */
export const q = (v: number, d = 2) => { const s = Math.abs(v) < 0.5 * 10 ** -d ? (0).toFixed(d) : v.toFixed(d); const t = s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s; return t.replace('-', '−'); };
export const qv = (v: V2, d = 2) => `(${q(v[0], d)}, ${q(v[1], d)})`;
export const lg = (l: number) => Math.log10(Math.max(l, 1e-3));
export const clampTo = (b: Bx, p: V2): V2 => [Math.min(b.xr[1], Math.max(b.xr[0], p[0])), Math.min(b.yr[1], Math.max(b.yr[0], p[1]))];

export function Valley({ title, children, b = VB, xl = 'w1 (gentle slope)', yl = 'w2 (steep wall)' }: { title: string; children?: ReactNode; b?: Bx; xl?: string; yl?: string }) {
  return (
    <Axes b={b} title={title} xl={xl} yl={yl} xt={[-4, -2, 0, 2, 4]} yt={[-0.5, 0, 0.5]} ts={0.11}>
      {LEVELS.map((c) => <Poly key={c} b={b} xy={contour(c)} color="#cbd5e1" width={1.2} z={0.02} />)}
      <Dot p={[bx(b, 0), by(b, 0)]} r={0.05} color="#16a34a" z={0.08} />
      {children}
    </Axes>
  );
}

/** the first k points of a path (k may be fractional: the head slides between points) plus a ball */
export function Trail({ pts: all, k, color, width = 2.4, ball = true, b = VB, z = 0.09, r = 0.085, cut = false }: { pts: V2[]; k: number; color: string; width?: number; ball?: boolean; b?: Bx; z?: number; r?: number; cut?: boolean }) {
  const out = cut ? all.findIndex((p) => p[0] < b.xr[0] || p[0] > b.xr[1] || p[1] < b.yr[0] || p[1] > b.yr[1]) : -1;
  const pts = out > 0 ? all.slice(0, out + 1) : all;
  const n = Math.min(pts.length - 1, Math.max(0, k)), i = Math.floor(n), f = n - i;
  const head: V2 = i < pts.length - 1 ? [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f] : pts[i];
  const xy = [...pts.slice(0, i + 1), head].map((p) => clampTo(b, p));
  return (
    <group>
      <Poly b={b} xy={xy} color={color} width={width} z={z} />
      {ball && <Dot p={[bx(b, xy[xy.length - 1][0]), by(b, xy[xy.length - 1][1])]} r={r} color={color} z={z + 0.02} />}
    </group>
  );
}
/** an arrow in data coordinates: line plus a small head */
export function Arr({ from, to, color, width = 3, b = VB, z = 0.1 }: { from: V2; to: V2; color: string; width?: number; b?: Bx; z?: number }) {
  const a: V2 = [bx(b, from[0]), by(b, from[1])], e: V2 = [bx(b, to[0]), by(b, to[1])];
  const dx = e[0] - a[0], dy = e[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, h = Math.min(0.16, L * 0.5);
  return (
    <group>
      <Seg a={a} b={e} color={color} width={width} z={z} />
      <Seg a={e} b={[e[0] - h * (ux * 0.87 - uy * 0.5), e[1] - h * (uy * 0.87 + ux * 0.5)]} color={color} width={width} z={z} />
      <Seg a={e} b={[e[0] - h * (ux * 0.87 + uy * 0.5), e[1] - h * (uy * 0.87 - ux * 0.5)]} color={color} width={width} z={z} />
    </group>
  );
}

export type CurveSpec = { loss: number[]; color: string; label?: string };
/** loss against step on a log scale, drawn up to step k; a dashed line marks the "done" level */
export function LossPlot({ b, curves, k, xmax, title, ticks }: { b: Bx; curves: CurveSpec[]; k: number; xmax: number; title: string; ticks?: number[] }) {
  const bb: Bx = { ...b, xr: [0, xmax], yr: [-2.5, 1.5] };
  return (
    <Axes b={bb} title={title} xl="step" xt={ticks ?? [0, xmax / 2, xmax]} yt={[-2, -1, 0, 1]} ts={0.1}>
      <Seg a={[bx(bb, 0), by(bb, -2)]} b={[bx(bb, xmax), by(bb, -2)]} color="#16a34a" width={1.4} dashed z={0.05} />
      {curves.map((c, i) => {
        const n = Math.min(c.loss.length - 1, Math.floor(k)), xy = c.loss.slice(0, n + 1).map((l, j) => [j, Math.max(-2.5, Math.min(1.5, lg(l)))] as [number, number]);
        return <group key={i}><Poly b={bb} xy={xy} color={c.color} width={2.2} z={0.07 + i * 0.002} />{xy.length > 0 && <Dot p={[bx(bb, xy[xy.length - 1][0]), by(bb, xy[xy.length - 1][1])]} r={0.06} color={c.color} z={0.12} />}</group>;
      })}
    </Axes>
  );
}
