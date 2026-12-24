/** Shared drawing pieces for the knowledge-distillation story movies: re-exports the exploration-loops kit (scenes, bars, line charts) and adds a probability-bar group. Numbers: kdStoryData.ts. */
import { Axes, COL, Label, Poly, R, type Bx } from './EflKit';
import type { Tick } from './ProbKit';

export * from './EflKit';

/** a row of vertical probability bars (one per word) standing on y0, with value labels above and word names below */
export function PBars({ x, y0, p, color, scale = 1.3, gap = 0.52, w = 0.34, names, size = 0.095, digits = 3, show, title, titleColor }: {
  x: number; y0: number; p: number[]; color: string; scale?: number; gap?: number; w?: number; names?: string[]; size?: number; digits?: number; show?: (i: number) => boolean; title?: string; titleColor?: string;
}) {
  return (
    <group>
      <R x={x - 0.1} y={y0 - 0.006} w={p.length * gap + 0.05} h={0.012} color="#94a3b8" z={0.05} />
      {title && <Label position={[x + (p.length * gap) / 2 - 0.1, y0 + scale + 0.3, 0.1]} size={0.115} color={titleColor ?? COL.ink}>{title}</Label>}
      {p.map((v, i) => {
        if (show && !show(i)) return null;
        const cx = x + 0.12 + i * gap, h = Math.max(v * scale, 0.012);
        return (
          <group key={i}>
            <R x={cx - w / 2} y={y0} w={w} h={h} color={color} opacity={0.85} z={0.06} />
            <Label position={[cx, y0 + h + 0.11, 0.1]} size={size} color={COL.ink}>{v.toFixed(digits).replace(/^0\./, '.')}</Label>
            {names && <Label position={[cx, y0 - 0.15, 0.1]} size={size} color={COL.slate}>{names[i]}</Label>}
          </group>
        );
      })}
    </group>
  );
}

/** a line chart like Lines, but with labelled ticks ([value, text]) on both axes */
export function LinesT({ b, title, xl, xt, yt, series, p, size = 0.1 }: { b: Bx; title: string; xl: string; xt: Tick[]; yt: Tick[]; series: { xy: [number, number][]; color: string; width?: number }[]; p: number; size?: number }) {
  return (
    <Axes b={b} title={title} xl={xl} xt={xt} yt={yt} ts={size}>
      {series.map((s, i) => <Poly key={i} b={b} xy={s.xy.slice(0, Math.max(2, Math.floor(p * s.xy.length)))} color={s.color} width={s.width ?? 2.6} />)}
    </Axes>
  );
}
