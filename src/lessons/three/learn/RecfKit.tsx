/** Drawing pieces for the recommendation-foundations story movies: the rating grid and signed vertical bars. Numbers: recfStoryData.ts. */
import { COL, Label, R, Tbl } from './Bm25sKit';
import { INAME, ITEMS, USERS, f2 } from './recfStoryData';

export * from './Bm25sKit';

const rateFill = (v: number) => (v === 0 ? '#e2e8f0' : v >= 4 ? '#bbf7d0' : v === 3 ? '#fef3c7' : '#fecaca');
/** the user x item grid; `hi` can recolour single cells, `showRow` hides whole rows until they are counted */
export function MatGrid({ m, x = -4.4, top = 1.35, cw = 0.6, ch = 0.34, size = 0.12, hi, showRow, side = true, text }: {
  m: number[][]; x?: number; top?: number; cw?: number; ch?: number; size?: number; hi?: (u: number, i: number) => string | undefined; showRow?: (u: number) => boolean; side?: boolean; text?: (u: number, i: number) => string;
}) {
  return (
    <Tbl x={x} top={top} cw={cw} ch={ch} size={size} head={ITEMS} side={side ? USERS : undefined}
      rows={m.map((r, u) => r.map((v, i) => (text ? text(u, i) : v ? String(v) : '?')))}
      show={(u) => (showRow ? showRow(u) : true)} fill={(u, i) => hi?.(u, i) ?? rateFill(m[u][i])} />
  );
}
export const ITEM_LINES = [INAME.slice(0, 3).map((n, i) => `${ITEMS[i]} ${n}`).join('  |  '), INAME.slice(3).map((n, i) => `${ITEMS[i + 3]} ${n}`).join('  |  ')];

/** vertical bars standing on a baseline, up for positive values and down for negative ones */
export function SBars({ x, base, items, scale, bw = 0.42, gap = 0.62, size = 0.12, show, digits = 2, labelY }: {
  x: number; base: number; items: { name: string; v: number; color: string }[]; scale: number; bw?: number; gap?: number; size?: number; show?: (i: number) => boolean; digits?: number; labelY?: number;
}) {
  return (
    <group>
      <R x={x - 0.2} y={base - 0.006} w={items.length * gap + 0.1} h={0.012} color="#94a3b8" z={0.05} />
      {items.map((it, i) => {
        if (show && !show(i)) return null;
        const cx = x + 0.2 + i * gap, h = Math.abs(it.v) * scale;
        return (
          <group key={i}>
            <R x={cx - bw / 2} y={it.v >= 0 ? base : base - h} w={bw} h={Math.max(h, 0.012)} color={it.color} opacity={0.85} z={0.06} />
            <Label position={[cx, it.v >= 0 ? base + h + 0.13 : base - h - 0.13, 0.1]} size={size} color={COL.ink}>{f2(it.v, digits)}</Label>
            <Label position={[cx, labelY ?? base - 0.95, 0.1]} size={size} color={COL.slate}>{it.name}</Label>
          </group>
        );
      })}
    </group>
  );
}
