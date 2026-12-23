/** Shared drawing pieces for the RL-fundamentals story movies: the 5 x 3 cliff gridworld, value heat, arrows, bars. */
import type { ReactNode } from 'react';
import { Arr, COL, Dot, Label, Outline, R, Seg } from './SeqKit';
import { H, W, NS, START, isCliff, isGoal, isTerm, xy } from './rlfStoryData';

export * from './SeqKit';
export { Arr, Dot, Label, Outline, R, Seg };

export { bx, by } from './ProbKit';
export type G = { x: number; top: number; cs: number };
export const GG: G = { x: -4.85, top: 1.5, cs: 0.88 };
/** two small grids side by side (left / right) */
export const GL: G = { x: -4.9, top: 1.2, cs: 0.54 };
export const GR: G = { x: -1.9, top: 1.2, cs: 0.54 };
export const cen = (g: G, s: number): [number, number] => { const [x, y] = xy(s); return [g.x + (x + 0.5) * g.cs, g.top - (H - 1 - y + 0.5) * g.cs]; };
export const cell = (s: number) => { const [x, y] = xy(s); return `(${x},${y})`; };
const DX: [number, number][] = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export const dirV = (a: number) => DX[a];

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mixc = (a: string, b: string, f: number) => { const A = hex(a), B = hex(b), k = Math.max(0, Math.min(1, f)); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
/** white to green for positive values, white to red for negative, scaled by m */
export const heat = (v: number, m: number) => (v >= 0 ? mixc('#ffffff', '#4ade80', v / (m || 1)) : mixc('#ffffff', '#f87171', -v / (m || 1)));

/**
 * The world. `val` prints a number in a cell, `fill` colours it, `arrows` draws one arrow per listed action,
 * `show` hides cells that have not been reached yet. Children are drawn on top.
 */
export function World({ g = GG, fill, val, valColor, arrows, arrowColor = '#1d4ed8', show, tag = true, coords = true, vs = 0.17, children }: {
  g?: G; fill?: (s: number) => string | undefined; val?: (s: number) => string | undefined; valColor?: (s: number) => string; arrows?: (s: number) => number[];
  arrowColor?: string | ((s: number) => string); show?: (s: number) => boolean; tag?: boolean; coords?: boolean; vs?: number; children?: ReactNode;
}) {
  const cs = g.cs;
  return (
    <group>
      {Array.from({ length: NS }, (_, s) => {
        const [cx, cy] = cen(g, s), on = show ? show(s) : true;
        const base = isCliff(s) ? '#fecaca' : isGoal(s) ? '#bbf7d0' : '#f1f5f9';
        const v = on ? val?.(s) : undefined, ar = on && arrows ? arrows(s) : [];
        const single = ar.length === 1, col = typeof arrowColor === 'function' ? arrowColor(s) : arrowColor;
        return (
          <group key={s}>
            <R x={cx - cs / 2 + cs * 0.03} y={cy - cs / 2 + cs * 0.03} w={cs * 0.94} h={cs * 0.94} color={on ? fill?.(s) ?? base : '#f8fafc'} z={0.03} />
            {tag && isCliff(s) && <Label position={[cx, cy - cs * 0.32, 0.08]} size={Math.min(0.1, cs * 0.12)} color="#b91c1c">cliff −50</Label>}
            {tag && isGoal(s) && <Label position={[cx, cy - cs * 0.32, 0.08]} size={Math.min(0.1, cs * 0.12)} color="#15803d">goal +10</Label>}
            {tag && s === START && <Label position={[cx - cs * 0.32, cy + cs * 0.34, 0.08]} size={Math.min(0.11, cs * 0.13)} color="#1d4ed8">S</Label>}
            {v !== undefined && <Label position={[cx, cy + (ar.length ? cs * 0.24 : isTerm(s) && tag ? cs * 0.06 : 0), 0.1]} size={vs} color={valColor?.(s) ?? COL.ink}>{v}</Label>}
            {ar.map((a) => {
              const k = v !== undefined ? 0.5 : 1, oy = v !== undefined ? -cs * 0.17 : 0;
              return <Arr key={a} a={[cx + DX[a][0] * cs * (single ? -0.2 * k : 0.08), cy + oy + DX[a][1] * cs * (single ? -0.2 * k : 0.08)]} b={[cx + DX[a][0] * cs * (single ? 0.32 * (v !== undefined ? 0.8 : 1) : 0.34), cy + oy + DX[a][1] * cs * (single ? 0.32 * (v !== undefined ? 0.7 : 1) : 0.34)]} color={col} width={single ? 3 : 2} z={0.12} />;
            })}
          </group>
        );
      })}
      {coords && Array.from({ length: W }, (_, x) => <Label key={`cx${x}`} position={[g.x + (x + 0.5) * cs, g.top - H * cs - 0.13, 0.05]} size={0.1} color={COL.slate}>{String(x)}</Label>)}
      {coords && Array.from({ length: H }, (_, y) => <Label key={`cy${y}`} position={[g.x - 0.13, g.top - (H - 1 - y + 0.5) * cs, 0.05]} size={0.1} color={COL.slate}>{String(y)}</Label>)}
      {children}
    </group>
  );
}
export const Hi = ({ g = GG, s, color = COL.org, w = 3.4 }: { g?: G; s: number; color?: string; w?: number }) => { const [cx, cy] = cen(g, s); return <Outline x={cx - g.cs / 2} y={cy - g.cs / 2} w={g.cs} h={g.cs} color={color} width={w} z={0.14} />; };
export const Agent = ({ g = GG, s, color = COL.org }: { g?: G; s: number; color?: string }) => <Dot p={cen(g, s)} r={g.cs * 0.17} color={color} z={0.2} />;
/** an arrow from the middle of one cell to the middle of another */
export const Hop = ({ g = GG, a, b, color = COL.org, width = 3, trim = 0.2 }: { g?: G; a: number; b: number; color?: string; width?: number; trim?: number }) => {
  const A = cen(g, a), B = cen(g, b), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, k = g.cs * 0.2, e = g.cs * trim;
  return <Arr a={[A[0] + (dx / L) * k, A[1] + (dy / L) * k]} b={[B[0] - (dx / L) * e, B[1] - (dy / L) * e]} color={color} width={width} z={0.16} />;
};
/** route polyline through cells (as hops) */
export const Route = ({ g = GG, S, upTo = S.length - 1, color = COL.org, width = 3 }: { g?: G; S: number[]; upTo?: number; color?: string; width?: number }) => (
  <group>{S.slice(0, upTo).map((s, i) => (S[i + 1] !== s ? <Hop key={i} g={g} a={s} b={S[i + 1]} color={color} width={width} /> : null))}</group>
);
/** a horizontal bar with the label on the left and the value at its end */
export function HB({ x, y, w, v, max, color, label, text, h = 0.26 }: { x: number; y: number; w: number; v: number; max: number; color: string; label?: string; text?: string; h?: number }) {
  const len = Math.max(0, Math.min(1, v / max)) * w;
  return (
    <group>
      {label && <Label position={[x - 0.08, y + h / 2, 0.1]} size={0.12} color={COL.ink} anchorX="right">{label}</Label>}
      <R x={x} y={y} w={w} h={h} color="#f1f5f9" z={0.02} />
      <R x={x} y={y} w={Math.max(len, 0.02)} h={h} color={color} z={0.05} />
      {text !== undefined && <Label position={[x + Math.max(len, 0.02) + 0.08, y + h / 2, 0.1]} size={0.12} color={COL.ink} anchorX="left">{text}</Label>}
    </group>
  );
}
export const sc = (t: number, a: number) => t >= a;
/** which of the `times` have passed */
export const upto = (t: number, times: number[]) => times.filter((x) => t >= x).length;
