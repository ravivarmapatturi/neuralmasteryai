/** Shared drawing pieces for the prompt / RAG / fine-tune story movies: the exploration kit (scenes, bars, line charts) plus bars that appear with the card rows. Numbers: prfStoryData.ts. */
import { CARD_Y, COL, Cap, DUR, HBars, Label, Mv, R, StepCard, useRow, type SceneDef } from './EflKit';

export * from './EflKit';
export { BX } from './ProbKit';

export const PCOL = { P: COL.blu, R: COL.vio, F: COL.grn, B: COL.org } as const;
export const PNAME = { P: 'prompt', R: 'RAG', F: 'fine-tune', B: 'RAG + FT' } as const;

/** horizontal bars that appear one by one, bar i with card row `from + i` */
export function RevBars({ title, items, max, from = 1, top = 1.3, w = 5.3, labW = 1.55, size = 0.115, bh = 0.3, gap = 0.17, headroom = 1.6 }: {
  title: string; items: { label: string; v: number; text?: string; color: string; at?: number }[]; max?: number; from?: number; top?: number; w?: number; labW?: number; size?: number; bh?: number; gap?: number; headroom?: number;
}) {
  const { on } = useRow();
  const shown = items.filter((q, i) => on(q.at ?? from + i));
  const m = (max ?? Math.max(...items.map((q) => q.v))) * headroom;
  return (
    <group>
      <Cap x={-3.0} y={1.68} size={0.12} color={COL.slate}>{title}</Cap>
      <HBars x={-5.6} top={top} w={w} labW={labW} items={shown} max={m} bh={bh} gap={gap} size={size} />
    </group>
  );
}

/** one row of stacked boxes whose widths are proportional to `v`; labels above (name) and below (value) */
export function Stack({ x, y, scale, parts, h = 0.38, size = 0.1, show, plain = false }: { x: number; y: number; scale: number; parts: { name: string; v: number; color: string; text?: string }[]; h?: number; size?: number; show?: (i: number) => boolean; plain?: boolean }) {
  let cx = x, narrow = 0;
  return (
    <group>
      {parts.map((p, i) => {
        const w = p.v * scale, x0 = cx;
        cx += w;
        const lift = w < 0.75 ? 0.16 + (narrow++ % 2) * 0.17 : 0.16;
        if (show && !show(i)) return null;
        return (
          <group key={i}>
            <R x={x0} y={y} w={Math.max(w - 0.02, 0.02)} h={h} color={p.color} opacity={0.75} z={0.06} />
            {!plain && <Label position={[x0 + w / 2, y + h + lift, 0.1]} size={size} color={COL.ink}>{p.name}</Label>}
            {!plain && <Label position={[x0 + w / 2, y - 0.16, 0.1]} size={size} color={COL.slate}>{p.text ?? String(p.v)}</Label>}
          </group>
        );
      })}
    </group>
  );
}

/** a Story whose card sits a little left (so rows of 70 characters stay inside the picture) and whose picture is moved right by the same amount */
export function PrfStory({ defs }: { defs: SceneDef[] }) {
  const keys = defs.map((d) => d.k);
  const get = (k: string) => defs.find((d) => d.k === k) as SceneDef;
  const dur = Object.fromEntries(defs.map((d) => [d.k, DUR(d.rows.length)])) as Record<string, number>;
  const cap = Object.fromEntries(defs.map((d) => [d.k, d.cap])) as Record<string, string>;
  const names = Object.fromEntries(defs.map((d) => [d.k, d.name])) as Record<string, string>;
  return (
    <Mv<string> keys={keys} dur={dur} cap={cap} names={names} render={(k) => {
      const d = get(k);
      return (
        <>
          <StepCard position={[3.05, CARD_Y, 0]} tone={(d.tone ?? 'blue') as never} title={d.title} from={0.6} gap={0.9} rows={d.rows} />
          <group position={[0.8, 0, 0]}><d.Pic /></group>
        </>
      );
    }} />
  );
}
