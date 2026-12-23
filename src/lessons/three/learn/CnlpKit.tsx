/** Shared drawing pieces for the classical-NLP story movies: a text table, word chips in a row, horizontal bars, the step card. */
import type { ReactNode } from 'react';
import { COL, CX, Label, Node, R, Seg, StepCard, sp, useSceneTime } from './SeqKit';

export * from './SeqKit';

/** seconds at which row i of a card appears, and the scene length for n rows */
export const AT = (i: number) => 0.6 + 0.9 * i;
export const DUR = (n: number) => +(0.6 + 0.9 * n + 2.4).toFixed(1);
export const CARD_Y = 0.15;
/** the step card: rows appear one after another (AT) */
export function Card({ rows, title, tone = 'blue', y = CARD_Y }: { rows: ReactNode[]; title: string; tone?: 'blue' | 'amber' | 'violet' | 'teal' | 'green' | 'rose' | 'slate'; y?: number }) {
  return <StepCard position={[CX, y, 0]} tone={tone as never} title={title} from={0.6} gap={0.9} rows={rows} />;
}
/** scene time, reveal flag for row i */
export function useRow() { const t = useSceneTime(); return { t, on: (i: number) => t >= AT(i) - 0.05 }; }

/** a grid of text cells with optional column heads and row labels */
export function Tbl({ x, top, cw, ch = 0.3, head, side, rows, fill, color, size = 0.12, show, sideW = 0.9, headSize }: {
  x: number; top: number; cw: number | number[]; ch?: number; head?: string[]; side?: string[]; rows: (string | number)[][];
  fill?: (i: number, j: number) => string | undefined; color?: (i: number, j: number) => string | undefined; size?: number; show?: (i: number, j: number) => boolean; sideW?: number; headSize?: number;
}) {
  const w = (j: number) => (Array.isArray(cw) ? cw[j] : cw), x0 = (j: number) => x + Array.from({ length: j }, (_, k) => w(k)).reduce((a, b) => a + b, 0);
  return (
    <group>
      {head && head.map((h, j) => <Label key={`h${j}`} position={[x0(j) + w(j) / 2, top + 0.15 + (head.length > 8 && j % 2 ? 0.15 : 0), 0.06]} size={headSize ?? size * 0.92} color="#334155">{h}</Label>)}
      {side && side.map((s, i) => <Label key={`s${i}`} position={[x - 0.06, top - (i + 0.5) * ch, 0.06]} size={size} color="#334155" anchorX="right">{s}</Label>)}
      {rows.map((r, i) => r.map((v, j) => {
        const on = show ? show(i, j) : true, f = fill?.(i, j);
        return (
          <group key={`${i}-${j}`}>
            <R x={x0(j) + 0.015} y={top - (i + 1) * ch + 0.015} w={w(j) - 0.03} h={ch - 0.03} color={on ? f ?? '#f8fafc' : '#f1f5f9'} opacity={on ? 1 : 0.5} z={0.03} />
            {on && <Label position={[x0(j) + w(j) / 2, top - (i + 0.5) * ch, 0.08]} size={size} color={color?.(i, j) ?? '#0f172a'}>{String(v).replace('-', '−')}</Label>}
          </group>
        );
      }))}
    </group>
  );
  void sideW;
}

/** word chips laid out in a row from x; returns nothing, but `chipX` can recompute centres */
export const chipW = (s: string, k = 0.095) => Math.max(0.42, k * s.length + 0.26);
export function chipXs(words: string[], x: number, gap = 0.08, k = 0.095) {
  const out: number[] = []; let cur = x;
  for (const w of words) { const cw = chipW(w, k); out.push(cur + cw / 2); cur += cw + gap; }
  return { xs: out, end: cur - gap };
}
export function Chips({ words, x, y, color = '#64748b', fill = '#ffffff', size = 0.12, gap = 0.08, show, col, k = 0.095, h = 0.3 }: {
  words: string[]; x: number; y: number; color?: string; fill?: string; size?: number; gap?: number; show?: (i: number) => boolean; col?: (i: number) => string; k?: number; h?: number;
}) {
  const { xs } = chipXs(words, x, gap, k);
  return <group>{words.map((w, i) => (show && !show(i) ? null : <Node key={i} x={xs[i]} y={y} w={chipW(w, k)} h={h} label={w} color={col ? col(i) : color} fill={fill} size={size} />))}</group>;
}

/** horizontal bars: label left, bar, value right */
export function HBars({ x, top, w, items, max, bh = 0.26, gap = 0.12, show, size = 0.12, labW = 0.9 }: {
  x: number; top: number; w: number; items: { label: string; v: number; text?: string; color: string }[]; max: number; bh?: number; gap?: number; show?: (i: number) => number; size?: number; labW?: number;
}) {
  return (
    <group>
      <Seg a={[x + labW, top + 0.1]} b={[x + labW, top - items.length * (bh + gap) + gap * 0.5]} color="#cbd5e1" width={1.2} z={0.05} />
      {items.map((it, i) => {
        const y = top - i * (bh + gap) - bh / 2, f = show ? show(i) : 1;
        return (
          <group key={i}>
            <Label position={[x + labW - 0.08, y, 0.06]} size={size} color="#334155" anchorX="right">{it.label}</Label>
            {f > 0 && <R x={x + labW} y={y - bh / 2} w={Math.max(0.02, (it.v / max) * (w - labW) * f)} h={bh} color={it.color} opacity={0.85} z={0.06} />}
            {f > 0.95 && <Label position={[x + labW + Math.max(0.02, (it.v / max) * (w - labW)) + 0.08, y, 0.08]} size={size} color="#0f172a" anchorX="left">{it.text ?? String(it.v)}</Label>}
          </group>
        );
      })}
    </group>
  );
}
/** a short caption line in the picture area */
export const Cap = ({ y, children, color = '#64748b', x = -1.9, size = 0.125 }: { y: number; children: string; color?: string; x?: number; size?: number }) => <Label position={[x, y, 0.1]} size={size} color={color}>{children}</Label>;
export { sp, COL };
export { sci } from './cnlpStoryData';
