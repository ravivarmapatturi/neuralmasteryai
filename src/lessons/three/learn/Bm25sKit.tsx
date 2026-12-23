/** Shared pieces for the BM25 story movies: a movie built from scene definitions (card rows + picture), bar columns. */
import type { ComponentType, ReactNode } from 'react';
import { Card, COL, DUR, Label, Mv, R } from './CnlpKit';

export * from './CnlpKit';

export type SceneDef = { k: string; cap: string; name: string; title: string; tone?: 'blue' | 'amber' | 'violet' | 'teal' | 'green' | 'rose' | 'slate'; rows: ReactNode[]; Pic: ComponentType };
/** an auto-advancing movie: scenes play in the order given, each card row appears in turn, then the next scene starts */
export function Story({ defs }: { defs: SceneDef[] }) {
  const keys = defs.map((d) => d.k);
  const get = (k: string) => defs.find((d) => d.k === k) as SceneDef;
  const dur = Object.fromEntries(defs.map((d) => [d.k, DUR(d.rows.length)])) as Record<string, number>;
  const cap = Object.fromEntries(defs.map((d) => [d.k, d.cap])) as Record<string, string>;
  const names = Object.fromEntries(defs.map((d) => [d.k, d.name])) as Record<string, string>;
  return <Mv<string> keys={keys} dur={dur} cap={cap} names={names} render={(k) => { const d = get(k); return <><Card rows={d.rows} title={d.title} tone={d.tone} /><d.Pic /></>; }} />;
}
/** a vertical bar standing on y0 with a value label above and a name below */
export const Col = ({ x, y0, w = 0.5, h, color, text, name, size = 0.12 }: { x: number; y0: number; w?: number; h: number; color: string; text?: string; name?: string; size?: number }) => (
  <group>
    <R x={x - w / 2} y={y0} w={w} h={Math.max(h, 0.012)} color={color} z={0.06} />
    {text !== undefined && <Label position={[x, y0 + Math.max(h, 0.012) + 0.12, 0.1]} size={size} color={COL.ink}>{text}</Label>}
    {name !== undefined && <Label position={[x, y0 - 0.15, 0.1]} size={size} color={COL.slate}>{name}</Label>}
  </group>
);
export const DCOL = ['#2563eb', '#0d9488', '#ea580c', '#7c3aed', '#d97706', '#64748b'];
