/** Shared pieces for the TF-IDF search story movies: three-scene movies (by hand, picture, general view), word tiles, a doc line. */
import type { ComponentType, ReactNode } from 'react';
import { Card, COL, DUR, Label, Mv, Node, R } from './CnlpKit';
import { chipW } from './CnlpKit';
import { QUERY } from './tfidfStoryData';

export { AT, Card, Cap, COL, DUR, Label, Node, R, useRow, Arr, Seg, Dot, HBars, Tbl, Chips, sp } from './CnlpKit';

export type Tone = 'blue' | 'amber' | 'violet' | 'teal' | 'green' | 'rose' | 'slate';
export type Sc = { key: 'hand' | 'pic' | 'gen'; name: string; cap: string; title: string; tone: Tone; rows: ReactNode[]; Draw: ComponentType };

/** a movie of 2 or 3 scenes, each with its own step card; scene length follows the number of card rows */
export function Story({ scenes }: { scenes: Sc[] }) {
  const by = Object.fromEntries(scenes.map((s) => [s.key, s])) as Record<string, Sc>;
  const keys = scenes.map((s) => s.key);
  return <Mv<'hand' | 'pic' | 'gen'> keys={keys} dur={Object.fromEntries(scenes.map((s) => [s.key, DUR(s.rows.length)])) as never}
    cap={Object.fromEntries(scenes.map((s) => [s.key, s.cap])) as never} names={Object.fromEntries(scenes.map((s) => [s.key, s.name])) as never}
    render={(k) => { const s = by[k]; return <><Card rows={s.rows} title={s.title} tone={s.tone} /><s.Draw /></>; }} />;
}

/** word tiles in rows of `per`; words in the query are coloured, others grey; `hi` marks more words */
export function Tiles({ words, x, y, per = 9, w = 0.62, h = 0.28, size = 0.1, hi = (s: string) => QUERY.includes(s), show = () => true, color = COL.slate, hiColor = COL.org }: {
  words: string[]; x: number; y: number; per?: number; w?: number; h?: number; size?: number; hi?: (s: string) => boolean; show?: (i: number) => boolean; color?: string; hiColor?: string;
}) {
  return <group>{words.map((s, i) => (show(i) ? <Node key={i} x={x + (i % per) * (w + 0.06) + w / 2} y={y - Math.floor(i / per) * (h + 0.08)} w={w} h={h} label={s} size={size} color={hi(s) ? hiColor : color} fill={hi(s) ? '#ffedd5' : '#ffffff'} /> : null))}</group>;
}
void chipW;

/** plain text line in the picture */
export const Txt = ({ x, y, children, size = 0.12, color = '#334155' }: { x: number; y: number; children: string; size?: number; color?: string }) => <Label position={[x, y, 0.1]} size={size} color={color} anchorX="left">{children}</Label>;
export { R as Rect };

/** light blue shading for a value between 0 and 1 (plain rgb so the canvas colour parser accepts it) */
export const blueHeat = (v: number) => { const k = Math.max(0, Math.min(1, v)), a = [248, 250, 252], b = [96, 165, 250]; return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * k)).join(',')})`; };
