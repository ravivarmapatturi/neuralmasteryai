/**
 * Shared drawing pieces for the neural-network-layers story movies. Builds on SeqKit (boxes, arrows, vectors, cells) and adds
 * the "general view" scene used at the end of every step: shapes in and out of the layer, and real-size parameter counts as bars.
 */
import type { ReactNode } from 'react';
import { Arr, COL, CX, Label, Node, R, StepCard, n2, tt, useSceneTime } from './SeqKit';
import { big } from './layersStoryData';

export * from './SeqKit';
export { Curve } from './ProbKit';

/** "1×0.5 + 2×1 + −1×−0.5" : the products of a row with a vector, written the way a learner would write them */
export const terms = (a: number[], b: number[]) => a.map((m, i) => `${n2(m)}×${n2(b[i])}`).join(' + ');
export const arr = (v: number[]) => `(${v.map(n2).join(', ')})`;
/** exponent form for tiny / huge numbers */
export const sci = (v: number) => (v === 0 ? '0' : Math.abs(v) < 0.01 || Math.abs(v) >= 1e6 ? v.toExponential(1) : String(Math.round(v * 100) / 100));

export type Flow = { label: string; sub?: string; color?: string; layer?: boolean };
export type Bar = { name: string; v: number; color?: string };

/**
 * The general view: a left-to-right flow of shapes with the layer in the middle, optional bars of parameter counts (log scale,
 * so a 16-million table and a 4-number layer fit on one axis) and the step card on the right.
 */
export function ShapeScene({ flow, bars, title, rows, tone = 'slate', gap = 0.8, flowY = 1.25, barNote = 'bar length = number of digits (log scale)' }: {
  flow: Flow[]; bars?: Bar[]; title: string; rows: ReactNode[]; tone?: 'slate' | 'blue' | 'teal' | 'amber' | 'violet' | 'green' | 'rose'; gap?: number; flowY?: number; barNote?: string;
}) {
  const t = useSceneTime(), n = flow.length, x0 = -4.55, x1 = 0.4, step = n > 1 ? (x1 - x0) / (n - 1) : 0;
  const by0 = flowY - 1.15, bw = 2.5;
  return (
    <group>
      {flow.map((f, i) => {
        const at = 0.4 + i * 0.7, on = t >= at, x = x0 + i * step, w = f.layer ? 1.45 : 1.2;
        return (
          <group key={i}>
            {on && <Node x={x} y={flowY} w={w} h={f.layer ? 0.56 : 0.46} label={f.label} color={f.color ?? (f.layer ? COL.blu : COL.slate)} fill={f.layer ? '#dbeafe' : '#ffffff'} size={0.125} />}
            {on && f.sub && <Label position={[x, flowY - 0.44, 0.1]} size={0.105} color={COL.slate}>{f.sub}</Label>}
            {on && i > 0 && <Arr a={[x - step + (flow[i - 1].layer ? 1.45 : 1.2) / 2 + 0.04, flowY]} b={[x - w / 2 - 0.04, flowY]} color={COL.slate} width={2} />}
          </group>
        );
      })}
      {bars && bars.map((b, k) => {
        const at = 1.6 + k * 0.7, y = by0 - k * 0.36, w = Math.max(0.05, (Math.log10(Math.max(1, b.v)) / 7.4) * bw);
        return t >= at ? (
          <group key={b.name}>
            <Label position={[-5.35, y, 0.1]} size={0.12} color={COL.ink} anchorX="left">{b.name}</Label>
            <R x={-2.6} y={y - 0.11} w={w} h={0.22} color={b.color ?? COL.blu} opacity={0.75} z={0.04} />
            <Label position={[-2.6 + w + 0.1, y, 0.1]} size={0.12} color={b.color ?? COL.blu} anchorX="left">{big(b.v)}</Label>
          </group>
        ) : null;
      })}
      {bars && t > 2.2 && <Label position={[-1.6, by0 - bars.length * 0.36 - 0.02, 0.1]} size={0.1} color={COL.slate}>{barNote}</Label>}
      <StepCard position={[CX, 0.3, 0]} tone={tone} title={title} from={0.6} gap={gap} rows={rows} />
    </group>
  );
}
/** how long a scene with `rows` card rows needs */
export const dur = (rows: number, gap = 0.8, extra = 2.4) => Math.round((0.6 + rows * gap + extra) * 10) / 10;
export { tt };
