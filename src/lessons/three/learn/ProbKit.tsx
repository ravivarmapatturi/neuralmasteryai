/** Shared drawing kit for the probability story movies: axes with numbers, bars, filled curves, rectangles and an instanced dot cloud. */
import { Line } from '@react-three/drei';
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { Color, InstancedMesh, Object3D, Shape } from 'three';
import { Label, type Vec3 } from '../parts';

export const COL = { ink: '#0f172a', org: '#ea580c', blu: '#2563eb', red: '#dc2626', grn: '#16a34a', vio: '#7c3aed', slate: '#64748b', grid: '#e2e8f0', teal: '#0d9488', amb: '#d97706' };
export type Bx = { x0: number; y0: number; w: number; h: number; xr: [number, number]; yr: [number, number] };
export const BX: Bx = { x0: -4.7, y0: -1.75, w: 6.2, h: 3.4, xr: [0, 1], yr: [0, 1] };
export const bx = (b: Bx, v: number) => b.x0 + ((v - b.xr[0]) / (b.xr[1] - b.xr[0])) * b.w;
export const by = (b: Bx, v: number) => b.y0 + ((v - b.yr[0]) / (b.yr[1] - b.yr[0])) * b.h;
export const pt = (b: Bx, x: number, y: number, z = 0.05): Vec3 => [bx(b, x), by(b, y), z];

export type Tick = number | [number, string];
const tv = (t: Tick) => (typeof t === 'number' ? t : t[0]);
const tl = (t: Tick) => (typeof t === 'number' ? (Math.abs(t - Math.round(t)) < 1e-9 ? String(Math.round(t)) : String(+t.toFixed(2))) : t[1]);

/** panel, axes, numbered ticks, captions */
export function Axes({ b, title, xl, yl, xt = [], yt = [], grid = true, ts = 0.1, ylr = false, children }: { b: Bx; ts?: number; ylr?: boolean; title?: string; xl?: string; yl?: string; xt?: Tick[]; yt?: Tick[]; grid?: boolean; children?: ReactNode }) {
  return (
    <group>
      <mesh position={[b.x0 + b.w / 2, b.y0 + b.h / 2, -0.04]}><planeGeometry args={[b.w, b.h]} /><meshStandardMaterial color="#f8fafc" /></mesh>
      {grid && xt.map((t) => <Line key={`gx${tv(t)}`} points={[pt(b, tv(t), b.yr[0], 0.005), pt(b, tv(t), b.yr[1], 0.005)]} color={COL.grid} lineWidth={1} />)}
      {grid && yt.map((t) => <Line key={`gy${tv(t)}`} points={[pt(b, b.xr[0], tv(t), 0.005), pt(b, b.xr[1], tv(t), 0.005)]} color={COL.grid} lineWidth={1} />)}
      <Line points={[[b.x0, b.y0 + b.h, 0.01], [b.x0, b.y0, 0.01], [b.x0 + b.w, b.y0, 0.01]]} color="#64748b" lineWidth={1.5} />
      {xt.map((t) => <Label key={`tx${tv(t)}`} position={[bx(b, tv(t)), b.y0 - 0.15, 0.02]} size={ts} color={COL.slate}>{tl(t)}</Label>)}
      {yt.map((t) => <Label key={`ty${tv(t)}`} position={[b.x0 - 0.1, by(b, tv(t)), 0.02]} size={0.1} color={COL.slate} anchorX="right">{tl(t)}</Label>)}
      {title && <Label position={[b.x0 + b.w / 2, b.y0 + b.h + 0.22, 0]} size={0.14} color="#334155">{title}</Label>}
      {xl && <Label position={[b.x0 + b.w / 2, b.y0 - 0.42, 0.02]} size={0.12} color="#475569">{xl}</Label>}
      {yl && <Label position={[ylr ? b.x0 + b.w - 0.06 : b.x0 + 0.06, b.y0 + b.h - 0.14, 0.02]} size={0.11} color="#475569" anchorX={ylr ? 'right' : 'left'}>{yl}</Label>}
      {children}
    </group>
  );
}

/** a flat rectangle in scene coordinates (x, y = lower-left) */
export function R({ x, y, w, h, color, opacity = 1, z = 0.03 }: { x: number; y: number; w: number; h: number; color: string; opacity?: number; z?: number }) {
  if (w < 1e-4 || h < 1e-4) return null;
  return <mesh position={[x + w / 2, y + h / 2, z]}><planeGeometry args={[w, h]} /><meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} /></mesh>;
}
/** rectangle in data coordinates */
export function RD({ b, x0, x1, y0, y1, color, opacity = 1, z = 0.03 }: { b: Bx; x0: number; x1: number; y0: number; y1: number; color: string; opacity?: number; z?: number }) {
  return <R x={bx(b, x0)} y={by(b, y0)} w={bx(b, x1) - bx(b, x0)} h={by(b, y1) - by(b, y0)} color={color} opacity={opacity} z={z} />;
}
export function Outline({ x, y, w, h, color, width = 1.4, z = 0.06, dashed = false }: { x: number; y: number; w: number; h: number; color: string; width?: number; z?: number; dashed?: boolean }) {
  if (w < 1e-4 || h < 1e-4) return null;
  return <Line points={[[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z], [x, y, z]]} color={color} lineWidth={width} dashed={dashed} dashSize={0.07} gapSize={0.05} />;
}
export function Seg({ a, b, color, width = 1.5, z = 0.06, dashed = false }: { a: [number, number]; b: [number, number]; color: string; width?: number; z?: number; dashed?: boolean }) {
  return <Line points={[[a[0], a[1], z], [b[0], b[1], z]]} color={color} lineWidth={width} dashed={dashed} dashSize={0.07} gapSize={0.05} />;
}
export function Curve({ b, f, from, to, n = 120, color, width = 2.6, z = 0.07 }: { b: Bx; f: (x: number) => number; from?: number; to?: number; n?: number; color: string; width?: number; z?: number }) {
  const a = from ?? b.xr[0], e = to ?? b.xr[1];
  if (e - a < 1e-9) return null;
  const pts = Array.from({ length: n + 1 }, (_, i) => { const x = a + ((e - a) * i) / n; return pt(b, x, Math.min(b.yr[1], Math.max(b.yr[0], f(x))), z); });
  return <Line points={pts} color={color} lineWidth={width} />;
}
export function Poly({ b, xy, color, width = 2, z = 0.07 }: { b: Bx; xy: [number, number][]; color: string; width?: number; z?: number }) {
  if (xy.length < 2) return null;
  return <Line points={xy.map(([x, y]) => pt(b, x, y, z))} color={color} lineWidth={width} />;
}
/** area under f between from and to */
export function Area({ b, f, from, to, color, opacity = 0.35, n = 80, z = 0.04 }: { b: Bx; f: (x: number) => number; from: number; to: number; color: string; opacity?: number; n?: number; z?: number }) {
  const geo = useMemo(() => {
    const s = new Shape();
    if (to - from < 1e-9) return s;
    s.moveTo(bx(b, from), by(b, b.yr[0]));
    for (let i = 0; i <= n; i++) { const x = from + ((to - from) * i) / n; s.lineTo(bx(b, x), by(b, Math.min(b.yr[1], Math.max(b.yr[0], f(x))))); }
    s.lineTo(bx(b, to), by(b, b.yr[0]));
    return s;
  }, [b, f, from, to, n]);
  if (to - from < 1e-9) return null;
  return <mesh position={[0, 0, z]}><shapeGeometry args={[geo]} /><meshBasicMaterial color={color} transparent opacity={opacity} side={2} toneMapped={false} /></mesh>;
}
export function Dot({ p, r = 0.07, color, z = 0.1 }: { p: [number, number]; r?: number; color: string; z?: number }) {
  return <mesh position={[p[0], p[1], z]}><circleGeometry args={[r, 16]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>;
}
/** many flat dots in one draw call; pos(i) returns scene x, y and a colour */
export function DotsI({ n, pos, r = 0.03, z = 0.06 }: { n: number; pos: (i: number) => [number, number, string]; r?: number; z?: number }) {
  const ref = useRef<InstancedMesh>(null);
  const tmp = useMemo(() => new Object3D(), []), col = useMemo(() => new Color(), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < n; i++) { const [x, y, c] = pos(i); tmp.position.set(x, y, z); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); m.setColorAt(i, col.set(c)); }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return <instancedMesh key={n} ref={ref} args={[undefined, undefined, n]} frustumCulled={false}><circleGeometry args={[r, 8]} /><meshBasicMaterial toneMapped={false} /></instancedMesh>;
}
export const pc = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;
const z0 = (v: number) => (Math.abs(v) < 5e-4 ? 0 : v);
export const f2 = (v: number) => z0(v).toFixed(2);
export const f3 = (v: number) => z0(v).toFixed(3);
