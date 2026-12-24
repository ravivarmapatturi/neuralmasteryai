/** Shared drawing pieces for the debugging-training-runs story movies. Numbers: dbgStoryData.ts + dbgRuns.json. */
import type { ComponentType, ReactNode } from 'react';
import { Axes, COL, Card, Label, Mv, Poly, Seg, bx, by, dur, type Bx } from './PtrKit';

export * from './PtrKit';

export type Tone = 'teal' | 'rose' | 'green' | 'blue' | 'amber' | 'violet';
export type Sc = { key: string; name: string; cap: string; title: string; tone?: Tone; rows: string[]; Draw: ComponentType };

/** a movie of 1 to 3 scenes, each with its own step card whose rows pace the picture; scenes play in order and the next starts by itself (Mv = CycleMovie) */
export function Story({ scenes }: { scenes: Sc[] }) {
  const by2 = Object.fromEntries(scenes.map((s) => [s.key, s])) as Record<string, Sc>;
  const rec = (f: (s: Sc) => string | number) => Object.fromEntries(scenes.map((s) => [s.key, f(s)])) as never;
  return <Mv<string> keys={scenes.map((s) => s.key)} dur={rec((s) => dur(s.rows.length))} cap={rec((s) => s.cap)} names={rec((s) => s.name)}
    render={(k) => { const s = by2[k]; return <><Card rows={s.rows} title={s.title} tone={s.tone} /><s.Draw /></>; }} />;
}

/** (x, y) points of a series that may hold nulls (not finite): nulls are dropped */
export const xyOf = (a: (number | null)[], dx = 1, x0 = 0): [number, number][] => a.flatMap((v, i) => (v === null ? [] : [[x0 + i * dx, v] as [number, number]]));

export type Ser = { xy: [number, number][]; color: string; name?: string; dashed?: boolean; width?: number };
/** axes with lines drawn left to right as `prog` goes 0 to 1; values above the top are drawn at the top edge */
export function CurveBox({ b, series, title, xl, yl, xt, yt, prog = 1, refs = [], legend = true, children }: {
  b: Bx; series: Ser[]; title?: string; xl?: string; yl?: string; xt: number[]; yt: number[]; prog?: number; refs?: { y: number; color: string; label?: string }[]; legend?: boolean; children?: ReactNode;
}) {
  const cl = (v: number) => Math.min(b.yr[1], Math.max(b.yr[0], v));
  return (
    <group>
      <Axes b={b} title={title} xl={xl} yl={yl} xt={xt} yt={yt} ts={0.1}>
        {refs.map((r, i) => <Seg key={i} a={[bx(b, b.xr[0]), by(b, r.y)]} b={[bx(b, b.xr[1]), by(b, r.y)]} color={r.color} width={1} dashed />)}
        {series.map((s, i) => {
          const n = Math.max(2, Math.ceil(prog * s.xy.length));
          return <Poly key={i} b={b} xy={s.xy.slice(0, n).map(([x, y]) => [x, cl(y)] as [number, number])} color={s.color} width={s.width ?? 2.6} />;
        })}
      </Axes>
      {refs.map((r, i) => r.label && <Label key={i} position={[bx(b, b.xr[1]) - 0.05, by(b, r.y) + 0.12, 0.2]} size={0.1} color={r.color} anchorX="right">{r.label}</Label>)}
      {legend && series.map((s, i) => s.name && (
        <group key={i}>
          <Seg a={[b.x0 + (i % 2) * 2.2, 1.5 - Math.floor(i / 2) * 0.2]} b={[b.x0 + 0.3 + (i % 2) * 2.2, 1.5 - Math.floor(i / 2) * 0.2]} color={s.color} width={3} />
          <Label position={[b.x0 + 0.38 + (i % 2) * 2.2, 1.5 - Math.floor(i / 2) * 0.2, 0.2]} size={0.1} color={s.color} anchorX="left">{s.name}</Label>
        </group>
      ))}
      {children}
    </group>
  );
}
/** the standard plot box on the left of the card */
export const PB = (xr: [number, number], yr: [number, number]): Bx => ({ x0: -4.6, y0: -1.45, w: 4.4, h: 2.2, xr, yr });
export { COL };
