/** Shared drawing pieces for the exploration and feedback-loops story movies: re-exports the story kit and adds small helpers. Numbers: eflStoryData.ts. */
import { Axes, COL, Label, Poly, R, type Bx } from './RecfKit';

export * from './RecfKit';
export type { Bx };
export { bx, by } from './ProbKit';

/** a vertical bar standing on y0, value label above, name below */
export const Bar = ({ x, y0, w = 0.5, h, color, text, name, size = 0.12, op = 0.85 }: { x: number; y0: number; w?: number; h: number; color: string; text?: string; name?: string; size?: number; op?: number }) => (
  <group>
    <R x={x - w / 2} y={y0} w={w} h={Math.max(h, 0.012)} color={color} opacity={op} z={0.06} />
    {text !== undefined && <Label position={[x, y0 + Math.max(h, 0.012) + 0.12, 0.1]} size={size} color={COL.ink}>{text}</Label>}
    {name !== undefined && <Label position={[x, y0 - 0.15, 0.1]} size={size} color={COL.slate}>{name}</Label>}
  </group>
);

/** a line chart over a list of (x, y) checkpoints, drawn up to progress p (0..1) */
export function Lines({ b, title, xl, xt, yt, series, p, size = 0.1 }: { b: Bx; title: string; xl: string; xt: number[]; yt: number[]; series: { xy: [number, number][]; color: string; width?: number }[]; p: number; size?: number }) {
  return (
    <Axes b={b} title={title} xl={xl} xt={xt} yt={yt} ts={size}>
      {series.map((s, i) => {
        const m = Math.max(2, Math.floor(p * s.xy.length));
        return <Poly key={i} b={b} xy={s.xy.slice(0, m)} color={s.color} width={s.width ?? 2.6} />;
      })}
    </Axes>
  );
}
