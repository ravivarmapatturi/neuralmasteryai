/** Shared bits for the vision-architecture story movies. */
import type { ReactNode } from 'react';
import { CAM, COL, CX, CycleMovie, Label, Outline, R, StepCard, ease, seg } from './CnnKit';

export const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
export const seq = (from: number, gap: number, len: number) => Array.from({ length: len }, (_, i) => from + i * gap);
export type Tone = 'amber' | 'teal' | 'violet' | 'rose' | 'blue' | 'green';
export const card = (title: string, rows: ReactNode[], times: number[], tone: Tone = 'amber', y = 0.2) => <StepCard position={[CX, y, 0]} tone={tone} title={title} rows={rows} times={times} />;
type Cfg<K extends string> = { keys: readonly K[]; dur: Record<K, number>; cap: Record<K, string>; names: Record<K, string>; render: (k: K) => ReactNode };
export function Mv<K extends string>({ keys, dur, cap, names, render }: Cfg<K>) {
  return <CycleMovie<K> keys={keys} dur={(k) => dur[k]} cap={(k) => cap[k]} name={(k) => names[k]} label="Scene" render={render} camera={CAM} />;
}
/** a tinted, outlined box with a centred label and an optional line under it */
export function Slab({ x, y, w, h, color, label, sub, op = 0.22, size = 0.12, above = false }: { x: number; y: number; w: number; h: number; color: string; label?: string; sub?: string; op?: number; size?: number; above?: boolean }) {
  if (w < 1e-3 || h < 1e-3) return null;
  return (
    <group>
      <R x={x} y={y} w={w} h={h} color={color} opacity={op} z={0.03} />
      <Outline x={x} y={y} w={w} h={h} color={color} width={1.8} z={0.06} />
      {label && <Label position={[x + w / 2, above ? y + h + 0.13 : y + h / 2, 0.1]} size={size} color={COL.ink}>{label}</Label>}
      {sub && <Label position={[x + w / 2, y - 0.14, 0.1]} size={0.11} color="#475569">{sub}</Label>}
    </group>
  );
}
export const sci = (v: number) => (v >= 0.01 ? v.toFixed(3) : v.toExponential(1).replace('e-', '×10⁻').replace('+', ''));
