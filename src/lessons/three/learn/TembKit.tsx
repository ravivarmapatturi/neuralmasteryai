/** Shared drawing pieces for the text-embedding-training story movies: re-exports the LoRA kit (scenes, bars, tables, line charts). Numbers: tembStoryData.ts. */
export * from './LoraKit';

import { Axes, Poly, type Bx } from './LoraKit';
import type { Tick } from './ProbKit';

/** a line chart with labelled ticks on the x axis; each series is a list of (x, y) points, drawn when it has two or more */
export function Chart({ b, title, xl, xt, yt, series }: { b: Bx; title: string; xl: string; xt: Tick[]; yt: number[]; series: { xy: [number, number][]; color: string }[] }) {
  return (
    <Axes b={b} title={title} xl={xl} xt={xt} yt={yt} ts={0.085}>
      {series.map((s, i) => <Poly key={i} b={b} xy={s.xy} color={s.color} width={2.6} />)}
    </Axes>
  );
}
