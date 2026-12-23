/** Shared drawing pieces for the ranking-fundamentals story movies: a strip of ranked documents coloured by relevance label, bars. */
import { Label, Node, R, COL } from './SeqKit';

export * from './SeqKit';

/** relevance label 0..3 -> fill and edge colour */
export const LABFILL = ['#f1f5f9', '#fef3c7', '#bbf7d0', '#86efac'];
export const LABEDGE = ['#94a3b8', '#d97706', '#16a34a', '#15803d'];
export const RX0 = -4.75, RW = 0.66;
export const rx = (i: number) => RX0 + i * RW;

/** a row of document boxes starting at x0; item i shows id and, under it, an optional second line */
export function Strip({ y, items, x0 = RX0, w = RW, h = 0.5, show, fills, edges, sub, subColor = COL.slate, mark }: {
  y: number; items: string[]; x0?: number; w?: number; h?: number; show?: (i: number) => boolean; fills?: (i: number) => string; edges?: (i: number) => string;
  sub?: (i: number) => string | undefined; subColor?: string | ((i: number) => string); mark?: (i: number) => string | undefined;
}) {
  return (
    <group>
      {items.map((id, i) => {
        if (show && !show(i)) return null;
        const sc = typeof subColor === 'function' ? subColor(i) : subColor, sb = sub?.(i), mk = mark?.(i);
        return (
          <group key={`${id}${i}`}>
            <Node x={x0 + i * w + w / 2} y={y} w={w * 0.9} h={h} label={id} color={edges?.(i) ?? '#64748b'} fill={fills?.(i) ?? '#ffffff'} size={0.14} lcolor={COL.ink} />
            {sb !== undefined && <Label position={[x0 + i * w + w / 2, y - h / 2 - 0.14, 0.1]} size={0.12} color={sc}>{sb}</Label>}
            {mk !== undefined && <Label position={[x0 + i * w + w / 2, y + h / 2 + 0.14, 0.1]} size={0.12} color={COL.slate}>{mk}</Label>}
          </group>
        );
      })}
    </group>
  );
}
/** vertical bar standing on y0, height h */
export const VB = ({ x, y0, w, h, color, label, text, z = 0.05 }: { x: number; y0: number; w: number; h: number; color: string; label?: string; text?: string; z?: number }) => (
  <group>
    <R x={x - w / 2} y={y0} w={w} h={Math.max(h, 0.015)} color={color} z={z} />
    {text !== undefined && <Label position={[x, y0 + Math.max(h, 0.015) + 0.11, 0.1]} size={0.11} color={COL.ink}>{text}</Label>}
    {label !== undefined && <Label position={[x, y0 - 0.14, 0.1]} size={0.11} color={COL.slate}>{label}</Label>}
  </group>
);
export const labFill = (l: number) => LABFILL[l];
export const labEdge = (l: number) => LABEDGE[l];
/** which of `times` have passed */
export const upto = (t: number, times: number[]) => times.filter((x) => t >= x).length;
