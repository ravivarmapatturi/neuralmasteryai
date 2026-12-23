/** Shared drawing pieces for the RL-environments story movies: the 5 x 3 grid world, cells with values, a route, a bar, a line chart. */
import type { ReactNode } from 'react';
import { Arr, COL, Dot, Label, Outline, Poly, R, Axes, type Bx } from './SeqKit';
import { CP, GOAL, H, NS, START, W, xy } from './rlenvStoryData';

export * from './SeqKit';
export { Arr, Dot, Label, Outline, Poly, R, Axes };
export { bx, by } from './ProbKit';
export type G = { x: number; top: number; cs: number };
export const GG: G = { x: -4.85, top: 1.5, cs: 0.88 };
export const GS: G = { x: -4.85, top: 1.2, cs: 0.5 };
export const cen = (g: G, s: number): [number, number] => { const [x, y] = xy(s); return [g.x + (x + 0.5) * g.cs, g.top - (H - 1 - y + 0.5) * g.cs]; };
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mixc = (a: string, b: string, f: number) => { const A = hex(a), B = hex(b), k = Math.max(0, Math.min(1, f)); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
export const heat = (v: number, m: number) => (v >= 0 ? mixc('#ffffff', '#4ade80', v / (m || 1)) : mixc('#ffffff', '#f87171', -v / (m || 1)));
export const upto = (t: number, times: number[]) => times.filter((x) => t >= x).length;
/** evenly spaced reveal times */
export const rt = (n: number, from = 0.4, gap = 0.9) => Array.from({ length: n }, (_, i) => from + i * gap);

/** the world: `val` prints a number in a cell, `fill` colours it, `tags` marks goal / checkpoint / start. Children draw on top. */
export function Grid({ g = GG, fill, val, valColor, tags = true, cp = false, vs = 0.17, children }: {
  g?: G; fill?: (s: number) => string | undefined; val?: (s: number) => string | undefined; valColor?: (s: number) => string; tags?: boolean; cp?: boolean; vs?: number; children?: ReactNode;
}) {
  const cs = g.cs, ts = Math.min(0.11, cs * 0.13);
  return (
    <group>
      {Array.from({ length: NS }, (_, s) => {
        const [cx, cy] = cen(g, s), base = s === GOAL ? '#bbf7d0' : cp && s === CP ? '#fef3c7' : '#f1f5f9', v = val?.(s);
        return (
          <group key={s}>
            <R x={cx - cs / 2 + cs * 0.03} y={cy - cs / 2 + cs * 0.03} w={cs * 0.94} h={cs * 0.94} color={fill?.(s) ?? base} z={0.03} />
            {tags && s === GOAL && <Label position={[cx, cy - cs * 0.34, 0.08]} size={ts} color="#15803d">goal</Label>}
            {tags && cp && s === CP && <Label position={[cx, cy - cs * 0.34, 0.08]} size={ts} color="#b45309">checkpoint</Label>}
            {tags && s === START && <Label position={[cx - cs * 0.3, cy + cs * 0.33, 0.08]} size={ts} color="#1d4ed8">start</Label>}
            {v !== undefined && <Label position={[cx, cy + (tags && (s === GOAL || (cp && s === CP)) ? 0.03 : 0), 0.1]} size={vs} color={valColor?.(s) ?? COL.ink}>{v}</Label>}
          </group>
        );
      })}
      {Array.from({ length: W }, (_, x) => <Label key={`x${x}`} position={[g.x + (x + 0.5) * cs, g.top - H * cs - 0.13, 0.05]} size={0.1} color={COL.slate}>{String(x)}</Label>)}
      {Array.from({ length: H }, (_, y) => <Label key={`y${y}`} position={[g.x - 0.13, g.top - (H - 1 - y + 0.5) * cs, 0.05]} size={0.1} color={COL.slate}>{String(y)}</Label>)}
      {children}
    </group>
  );
}
export const Agent = ({ g = GG, s, color = COL.org }: { g?: G; s: number; color?: string }) => <Dot p={cen(g, s)} r={g.cs * 0.17} color={color} z={0.2} />;
export const Hi = ({ g = GG, s, color = COL.org, w = 3.4 }: { g?: G; s: number; color?: string; w?: number }) => { const [cx, cy] = cen(g, s); return <Outline x={cx - g.cs / 2} y={cy - g.cs / 2} w={g.cs} h={g.cs} color={color} width={w} z={0.14} />; };
/** the cells walked so far, joined by arrows (first `n` moves) */
export function Route({ g = GG, S, n, color = COL.blu }: { g?: G; S: number[]; n: number; color?: string }) {
  const moves = S.slice(0, Math.min(n, S.length - 1) + 1);
  return <group>{moves.slice(1).map((s, i) => (s === moves[i] ? <Hi key={i} g={g} s={s} color={color} w={2} /> : <Arr key={i} a={cen(g, moves[i])} b={cen(g, s)} color={color} width={3} z={0.12} />))}</group>;
}
/** a horizontal bar with the label on the left and the value text at its end */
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
export const CB: Bx = { x0: -4.6, y0: -1.55, w: 5.0, h: 3.1, xr: [0, 200], yr: [0, 1.05] };
