/** Shared drawing pieces for the LoRA and PEFT story movies: re-exports the exploration-loops kit (scenes, bars, line charts) and adds a matrix grid. Numbers: loraStoryData.ts. */
import { COL, Label, R, Tbl } from './EflKit';

export * from './EflKit';

/** a small matrix drawn as a grid of numbers; `hi` can recolour cells, `show` hides rows until they are worked out */
export function MatG({ x, top, m, cw = 0.4, ch = 0.3, size = 0.12, fill, show, text }: {
  x: number; top: number; m: number[][]; cw?: number; ch?: number; size?: number; fill?: (i: number, j: number) => string | undefined; show?: (i: number, j: number) => boolean; text?: (v: number) => string;
}) {
  return <Tbl x={x} top={top} cw={cw} ch={ch} size={size} rows={m.map((r) => r.map((v) => (text ? text(v) : String(Math.round(v * 100) / 100))))} fill={(i, j) => fill?.(i, j) ?? '#f1f5f9'} show={show} />;
}

/** a bar that grows up from y0 for positive values and down for negative ones, value label beyond its end */
export const SBar = ({ x, y0, w = 0.3, v, scale, color, text, size = 0.1 }: { x: number; y0: number; w?: number; v: number; scale: number; color: string; text: string; size?: number }) => {
  const h = Math.max(Math.abs(v) * scale, 0.012);
  return (
    <group>
      <R x={x - w / 2} y={v >= 0 ? y0 : y0 - h} w={w} h={h} color={color} opacity={0.85} z={0.06} />
      <Label position={[x, v >= 0 ? y0 + h + 0.12 : y0 - h - 0.12, 0.1]} size={size} color={COL.ink}>{text}</Label>
    </group>
  );
};
