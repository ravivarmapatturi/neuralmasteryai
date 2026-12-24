/** Shared drawing pieces for the GRPO story movies: re-exports the knowledge-distillation kit (scenes, bars, line charts) and adds strategy colours and a signed-bar group. Numbers: grpoStoryData.ts. */
import { Bar, COL, Label, R } from './KdKit';

export * from './KdKit';

/** one colour and one short name per strategy (guess, short working, step by step, ramble, trick) */
export const SCOL = [COL.slate, COL.blu, COL.grn, COL.red, COL.amb];
export const SNAME = ['guess', 'short', 'check', 'ramble', 'trick'];
export const CLS_COL = [COL.grn, COL.amb, COL.red];

/** a row of bars that may go up (green) or down (red) from a baseline, value labels beside the tip */
export function SignedBars({ x, base, vals, scale, gap = 0.45, w = 0.3, size = 0.085, digits = 2, show, names, pos = COL.grn, neg = COL.red }: {
  x: number; base: number; vals: number[]; scale: number; gap?: number; w?: number; size?: number; digits?: number; show?: (i: number) => boolean; names?: string[]; pos?: string; neg?: string;
}) {
  return (
    <group>
      <R x={x - 0.2} y={base - 0.006} w={vals.length * gap + 0.1} h={0.012} color="#94a3b8" z={0.05} />
      {vals.map((v, i) => {
        if (show && !show(i)) return null;
        const h = Math.abs(v) * scale, cx = x + i * gap + 0.1;
        return (
          <group key={i}>
            <R x={cx - w / 2} y={v >= 0 ? base : base - h} w={w} h={Math.max(h, 0.01)} color={v >= 0 ? pos : neg} opacity={0.85} z={0.06} />
            <Label position={[cx, v >= 0 ? base + h + 0.11 : base - h - 0.11, 0.1]} size={size} color={COL.ink}>{(v >= 0 ? '+' : '−') + Math.abs(v).toFixed(digits)}</Label>
            {names && <Label position={[cx, base + (v >= 0 ? -0.14 : 0.14), 0.1]} size={size} color={COL.slate}>{names[i]}</Label>}
          </group>
        );
      })}
    </group>
  );
}
/** bars with a colour per bar (strategy colours) */
export function CBars({ x, y0, vals, colors, scale, gap = 0.5, w = 0.32, size = 0.09, names, digits = 3, show, fmt }: {
  x: number; y0: number; vals: number[]; colors: string[]; scale: number; gap?: number; w?: number; size?: number; names?: string[]; digits?: number; show?: (i: number) => boolean; fmt?: (v: number) => string;
}) {
  return (
    <group>
      <R x={x - 0.15} y={y0 - 0.006} w={vals.length * gap + 0.05} h={0.012} color="#94a3b8" z={0.05} />
      {vals.map((v, i) => (show && !show(i) ? null : <Bar key={i} x={x + i * gap + 0.1} y0={y0} w={w} h={v * scale} color={colors[i % colors.length]} text={fmt ? fmt(v) : v.toFixed(digits).replace(/^0\./, '.')} name={names?.[i]} size={size} />))}
    </group>
  );
}
