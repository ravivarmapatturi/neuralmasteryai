/**
 * Shared pieces of the RAG story movies: a movie made of scene definitions (card rows + picture + one-line note) that uses the Pic / Note / Card fit of
 * BertcFit, so a picture is stretched into the free area beside the step card and never runs under it. Numbers: ragData.ts.
 */
import type { ComponentType, ReactNode } from 'react';
import { COL, Label, Mv, dur } from './SftKit';
import { Card, Note, Pic } from './BertcFit';

export * from './SftKit';
export { Card, Note, Pic };

export type SceneDef = { k: string; cap: string; name: string; title: string; tone?: 'teal' | 'rose' | 'green' | 'blue' | 'amber' | 'violet'; note: string; rows: ReactNode[]; Pic: ComponentType; w?: number };
/** scenes play in the order given (CycleMovie via Mv): each card row appears in turn, then the next scene starts by itself; a click on a pill wins */
export function Story({ defs }: { defs: SceneDef[] }) {
  const keys = defs.map((d) => d.k), get = (k: string) => defs.find((d) => d.k === k) as SceneDef;
  const dr = Object.fromEntries(defs.map((d) => [d.k, dur(d.rows.length)])) as Record<string, number>;
  const cap = Object.fromEntries(defs.map((d) => [d.k, d.cap])) as Record<string, string>;
  const names = Object.fromEntries(defs.map((d) => [d.k, d.name])) as Record<string, string>;
  return (
    <Mv<string> keys={keys} dur={dr} cap={cap} names={names} render={(k) => {
      const d = get(k);
      return <Pic w={d.w}><Note>{d.note}</Note><d.Pic /><Card title={d.title} tone={d.tone} rows={d.rows} /></Pic>;
    }} />
  );
}

/** the colour of each of the six chunks */
export const CCOL = [COL.blu, COL.org, COL.slate, COL.teal, COL.vio, COL.red];
export const CTINT = ['#dbeafe', '#ffedd5', '#e2e8f0', '#ccfbf1', '#ede9fe', '#fee2e2'];
/** a centred caption */
export const Cap = ({ x, y, children, color = COL.slate, size = 0.11 }: { x: number; y: number; children: string; color?: string; size?: number }) => <Label position={[x, y, 0.1]} size={size} color={color}>{children}</Label>;
/** a left-aligned caption */
export const CapL = ({ x, y, children, color = COL.slate, size = 0.11 }: { x: number; y: number; children: string; color?: string; size?: number }) => <Label position={[x, y, 0.1]} size={size} color={color} anchorX="left">{children}</Label>;
