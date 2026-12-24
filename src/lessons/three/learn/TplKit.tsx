/** Shared drawing pieces for the training-pipeline story movies: the RAG story kit (Pic / Note / Card fit, auto-advancing scenes) plus bars that appear with the card rows. Numbers: tplStoryData.ts. */
import { COL, Hbar, useRow } from './RagKit';

export * from './RagKit';

export const X0 = -4.75;
export type HbItem = { label: string; v: number; text: string; color: string; at: number };
/** horizontal bars, one per item, each appearing with its card row */
export function Hb({ items, max, top = 1.3, gap = 0.4, labW = 1.3, W = 2.6, h = 0.26 }: { items: HbItem[]; max: number; top?: number; gap?: number; labW?: number; W?: number; h?: number }) {
  const s = useRow();
  return (
    <group>
      {items.map((q, i) => s(q.at) && <Hbar key={i} x0={X0 + labW} y={top - i * gap} len={(q.v / max) * W} h={h} color={q.color} text={q.text} label={q.label} lx={X0 + labW - 0.06} />)}
    </group>
  );
}
export { COL };
