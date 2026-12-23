/** Shared pieces for the matrix-factorization story movies: three-scene movies, the rating grid, the 2-D taste map, small vector chips. */
import type { ComponentType, ReactNode } from 'react';
import { Card, COL, DUR, Label, Mv, R, Seg, Arr, Dot, Axes, bx, by, type Bx } from './MfeBase';
import { IN, UCOL, ICOL, UN, type V2 } from './mfeStoryData';

export * from './MfeBase';

export type Tone = 'blue' | 'amber' | 'violet' | 'teal' | 'green' | 'rose' | 'slate';
export type Sc = { key: 'hand' | 'pic' | 'gen'; name: string; cap: string; title: string; tone: Tone; rows: ReactNode[]; Draw: ComponentType };

/** a movie of 1 to 3 scenes, each with its own step card; scenes play in order and the next one starts by itself (CycleMovie via Mv) */
export function Story({ scenes }: { scenes: Sc[] }) {
  const by2 = Object.fromEntries(scenes.map((s) => [s.key, s])) as Record<string, Sc>;
  const keys = scenes.map((s) => s.key);
  return <Mv<'hand' | 'pic' | 'gen'> keys={keys} dur={Object.fromEntries(scenes.map((s) => [s.key, DUR(s.rows.length)])) as never}
    cap={Object.fromEntries(scenes.map((s) => [s.key, s.cap])) as never} names={Object.fromEntries(scenes.map((s) => [s.key, s.name])) as never}
    render={(k) => { const s = by2[k]; return <><Card rows={s.rows} title={s.title} tone={s.tone} /><s.Draw /></>; }} />;
}

/** plain text line */
export const Txt = ({ x, y, children, size = 0.12, color = '#334155', anchor = 'left' }: { x: number; y: number; children: string; size?: number; color?: string; anchor?: 'left' | 'center' | 'right' }) => <Label position={[x, y, 0.1]} size={size} color={color} anchorX={anchor}>{children}</Label>;

export type Cell = { t: string; fill?: string; color?: string } | null;
/** a 4x4 grid with user names on the left and item names on top */
export function Grid({ x, top, cs = 0.74, ch = 0.5, cells, show = () => true, hs = 0.095, size = 0.14, names = true }: {
  x: number; top: number; cs?: number; ch?: number; cells: (u: number, i: number) => Cell; show?: (u: number, i: number) => boolean; hs?: number; size?: number; names?: boolean;
}) {
  return (
    <group>
      {names && IN.map((n, i) => <Label key={n} position={[x + (i + 0.5) * cs, top + 0.16, 0.08]} size={hs} color="#334155">{n}</Label>)}
      {names && UN.map((n, u) => <Label key={n} position={[x - 0.06, top - (u + 0.5) * ch, 0.08]} size={hs + 0.01} color={UCOL[u]} anchorX="right">{n}</Label>)}
      {UN.map((_, u) => IN.map((_, i) => {
        const c = cells(u, i), on = show(u, i);
        return (
          <group key={`${u}-${i}`}>
            <R x={x + i * cs + 0.02} y={top - (u + 1) * ch + 0.02} w={cs - 0.04} h={ch - 0.04} color={on ? c?.fill ?? '#f8fafc' : '#f1f5f9'} opacity={on ? 1 : 0.5} z={0.03} />
            {on && c && <Label position={[x + (i + 0.5) * cs, top - (u + 0.5) * ch, 0.08]} size={size} color={c.color ?? '#0f172a'}>{c.t}</Label>}
          </group>
        );
      }))}
    </group>
  );
}
/** light heat colour for a rating 1..5 (plain rgb) */
export const rateFill = (v: number) => { const k = Math.max(0, Math.min(1, (v - 1) / 4)), a = [254, 226, 226], b = [187, 247, 208]; return `rgb(${a.map((q, i) => Math.round(q + (b[i] - q) * k)).join(',')})`; };

/** the 2-D taste map */
export const MB: Bx = { x0: -4.9, y0: -1.7, w: 3.5, h: 3.4, xr: [-1, 2.6], yr: [-1, 2.6] };
export function TasteAxes({ children, title = 'taste map (k = 2)' }: { children?: ReactNode; title?: string }) {
  return <Axes b={MB} title={title} xl="hidden dimension 1" yl="hidden dim 2" xt={[-1, 0, 1, 2]} yt={[-1, 0, 1, 2]} ts={0.1}>{children}</Axes>;
}
/** one point of the map: a user (circle) or an item (square), optionally with an arrow from the origin */
export function Pt({ v, label, kind, k, arrow = false, ghost = false, dx = 0.1, dy = 0.0, size = 0.1, color, b = MB }: { b?: Bx; v: V2; label?: string; kind: 'u' | 'i'; k: number; arrow?: boolean; ghost?: boolean; dx?: number; dy?: number; size?: number; color?: string }) {
  const c = color ?? (kind === 'u' ? UCOL[k] : ICOL[k]), X = bx(b, v[0]), Y = by(b, v[1]);
  return (
    <group>
      {arrow && <Arr a={[bx(b, 0), by(b, 0)]} b={[X, Y]} color={c} width={ghost ? 1 : 1.8} />}
      {kind === 'u' ? <Dot p={[X, Y]} r={ghost ? 0.05 : 0.085} color={c} /> : <R x={X - 0.07} y={Y - 0.07} w={0.14} h={0.14} color={c} opacity={ghost ? 0.45 : 1} z={0.12} />}
      {label && <Label position={[X + dx, Y + dy, 0.12]} size={size} color={c} anchorX="left">{label}</Label>}
    </group>
  );
}
/** a small row of numbers as boxes: used for vectors */
export function VecBox({ x, y, v, color = COL.ink, name, fill = '#ffffff', w = 0.62, d = 2 }: { x: number; y: number; v: number[]; color?: string; name?: string; fill?: string; w?: number; d?: number }) {
  return (
    <group>
      {name && <Label position={[x - 0.1, y, 0.1]} size={0.12} color={color} anchorX="right">{name}</Label>}
      {v.map((q, k) => (
        <group key={k}>
          <R x={x + k * w} y={y - 0.19} w={w - 0.04} h={0.38} color={fill} z={0.04} />
          <Label position={[x + k * w + (w - 0.04) / 2, y, 0.1]} size={0.13} color={color}>{(Math.abs(q) < 1e-9 ? 0 : q).toFixed(d).replace('-', '−')}</Label>
        </group>
      ))}
    </group>
  );
}
export { Seg };
