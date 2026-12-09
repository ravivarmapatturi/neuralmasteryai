/** Small drawing helpers shared by the ml2 Learn companions. */
import { Line } from '@react-three/drei';
import type { ReactNode } from 'react';
import { Label } from '../parts';

export const PAL = ['#2563eb', '#ea580c', '#16a34a', '#9333ea', '#db2777', '#0891b2'];
export const NOISE = '#94a3b8';
export const colOf = (k: number) => (k < 0 ? NOISE : PAL[k % PAL.length]);
type V3 = [number, number, number];

export function Dot({ p, color, r = 0.06 }: { p: V3; color: string; r?: number }) {
  return <mesh position={p}><sphereGeometry args={[r, 12, 10]} /><meshStandardMaterial color={color} /></mesh>;
}
export function Dots({ pts, colors, r = 0.06, prefix = 'd' }: { pts: V3[]; colors: string[] | string; r?: number; prefix?: string }) {
  return <>{pts.map((p, i) => <Dot key={`${prefix}${i}`} p={p} r={r} color={typeof colors === 'string' ? colors : colors[i]} />)}</>;
}
export function Seg({ a, b, color = '#334155', w = 1.5, dashed = false }: { a: V3; b: V3; color?: string; w?: number; dashed?: boolean }) {
  return <Line points={[a, b]} color={color} lineWidth={w} dashed={dashed} dashSize={0.08} gapSize={0.06} />;
}
export function Poly({ pts, color = '#334155', w = 2 }: { pts: V3[]; color?: string; w?: number }) {
  return pts.length > 1 ? <Line points={pts} color={color} lineWidth={w} /> : null;
}
/** Axes frame: origin at bottom-left (x0,y0), width w, height h. */
export function Frame({ x0, y0, w, h, xl, yl }: { x0: number; y0: number; w: number; h: number; xl?: string; yl?: string }) {
  return (
    <group>
      <Seg a={[x0, y0, 0]} b={[x0 + w, y0, 0]} color="#64748b" />
      <Seg a={[x0, y0, 0]} b={[x0, y0 + h, 0]} color="#64748b" />
      {xl && <Label position={[x0 + w / 2, y0 - 0.25, 0]} size={0.12} color="#475569">{xl}</Label>}
      {yl && <Label position={[x0, y0 + h + 0.2, 0]} size={0.12} color="#475569" anchorX="left">{yl}</Label>}
    </group>
  );
}
export function Bar({ x, y0, h, w = 0.5, color, label, top }: { x: number; y0: number; h: number; w?: number; color: string; label?: string; top?: string }) {
  const hh = Math.max(0.02, h);
  return (
    <group>
      <mesh position={[x, y0 + hh / 2, 0]}><boxGeometry args={[w, hh, 0.2]} /><meshStandardMaterial color={color} /></mesh>
      {top && <Label position={[x, y0 + hh + 0.18, 0]} size={0.12} color="#0f172a">{top}</Label>}
      {label && <Label position={[x, y0 - 0.2, 0]} size={0.12} color="#475569">{label}</Label>}
    </group>
  );
}
export function Pills<T extends string | number>({ value, options, set, label, fmt }: { value: T; options: T[]; set: (v: NoInfer<T>) => void; label: string; fmt?: (v: NoInfer<T>) => string }) {
  return (
    <div className="lsn-pills" role="group" aria-label={label}>
      {options.map((v) => <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => set(v)}>{fmt ? fmt(v) : String(v)}</button>)}
    </div>
  );
}
export function Title({ children, y = 2.0, x = 0, size = 0.15, color = '#334155' }: { children: string; y?: number; x?: number; size?: number; color?: string }) {
  return <Label position={[x, y, 0]} size={size} color={color}>{children}</Label>;
}
export type Kids = { children?: ReactNode };
