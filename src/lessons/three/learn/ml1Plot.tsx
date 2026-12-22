/** Small 3-D plotting kit shared by the ml1 companion lessons: a framed panel, dots, curves, a probability heat map and pills. */
import { Line } from '@react-three/drei';
import { useMemo, type ReactNode } from 'react';
import { DataTexture, NearestFilter, RGBAFormat } from 'three';
import { Label } from '../parts';

export type P3 = [number, number, number];
export type Box = { x0: number; y0: number; w: number; h: number; xr: [number, number]; yr: [number, number] };
export const mx = (b: Box, v: number) => b.x0 + ((v - b.xr[0]) / (b.xr[1] - b.xr[0])) * b.w;
export const my = (b: Box, v: number) => b.y0 + ((Math.max(b.yr[0], Math.min(b.yr[1], v)) - b.yr[0]) / (b.yr[1] - b.yr[0])) * b.h;
export const at = (b: Box, x: number, y: number, z = 0.02): P3 => [mx(b, x), my(b, y), z];
export const C0 = '#2563eb', C1 = '#ea580c';

export function Frame({ b, title, xl, yl, children }: { b: Box; title?: string; xl?: string; yl?: string; children?: ReactNode }) {
  return (
    <group>
      <mesh position={[b.x0 + b.w / 2, b.y0 + b.h / 2, -0.03]}><planeGeometry args={[b.w, b.h]} /><meshStandardMaterial color="#f8fafc" /></mesh>
      <Line points={[[b.x0, b.y0 + b.h, 0], [b.x0, b.y0, 0], [b.x0 + b.w, b.y0, 0]]} color="#64748b" lineWidth={1.4} />
      {title && <Label position={[b.x0 + b.w / 2, b.y0 + b.h + 0.22, 0]} size={0.14} color="#334155">{title}</Label>}
      {xl && <Label position={[b.x0 + b.w / 2, b.y0 - 0.22, 0]} size={0.12} color="#475569">{xl}</Label>}
      {yl && <Label position={[b.x0 - 0.12, b.y0 + b.h / 2, 0]} size={0.12} color="#475569" anchorX="right">{yl}</Label>}
      {children}
    </group>
  );
}

/** Frame with captions clear of tick labels: x caption lower, y caption above the axis. */
export function FrameClear({ b, title, xl, yl, children }: { b: Box; title?: string; xl?: string; yl?: string; children?: ReactNode }) {
  return (
    <group>
      <mesh position={[b.x0 + b.w / 2, b.y0 + b.h / 2, -0.03]}><planeGeometry args={[b.w, b.h]} /><meshStandardMaterial color="#f8fafc" /></mesh>
      <Line points={[[b.x0, b.y0 + b.h, 0], [b.x0, b.y0, 0], [b.x0 + b.w, b.y0, 0]]} color="#64748b" lineWidth={1.4} />
      {title && <Label position={[b.x0 + b.w / 2, b.y0 + b.h + 0.22, 0]} size={0.14} color="#334155">{title}</Label>}
      {xl && <Label position={[b.x0 + b.w / 2, b.y0 - 0.6, 0]} size={0.12} color="#475569">{xl}</Label>}
      {yl && <Label position={[b.x0, b.y0 + b.h + 0.5, 0]} size={0.12} color="#475569" anchorX="left">{yl}</Label>}
      {children}
    </group>
  );
}

export function Dots({ b, pts, r = 0.06, colorOf, scaleOf }: { b: Box; pts: { x: number; y: number; c?: number }[]; r?: number; colorOf?: (i: number) => string; scaleOf?: (i: number) => number }) {
  return (
    <group>
      {pts.map((p, i) => (
        <mesh key={`d${i}`} position={at(b, p.x, p.y, 0.06)} scale={scaleOf ? scaleOf(i) : 1}>
          <sphereGeometry args={[r, 12, 10]} />
          <meshStandardMaterial color={colorOf ? colorOf(i) : p.c ? C1 : C0} />
        </mesh>
      ))}
    </group>
  );
}

export function Curve({ b, f, color = '#0f766e', from, to, n = 80, width = 2.4, z = 0.04 }: { b: Box; f: (x: number) => number; color?: string; from?: number; to?: number; n?: number; width?: number; z?: number }) {
  const a = from ?? b.xr[0], e = to ?? b.xr[1];
  const pts = Array.from({ length: n + 1 }, (_, i) => { const x = a + ((e - a) * i) / n; return at(b, x, f(x), z); });
  return <Line points={pts} color={color} lineWidth={width} />;
}

export function Poly({ b, xy, color = '#0f766e', width = 2.2, z = 0.04 }: { b: Box; xy: [number, number][]; color?: string; width?: number; z?: number }) {
  if (xy.length < 2) return null;
  return <Line points={xy.map(([x, y]) => at(b, x, y, z))} color={color} lineWidth={width} />;
}

/** probability map: blue (0) .. white (0.5) .. orange (1), drawn as one textured plane */
export function Heat({ b, f, res = 60 }: { b: Box; f: (x: number, y: number) => number; res?: number }) {
  const tex = useMemo(() => {
    const ry = Math.round((res * b.h) / b.w);
    const data = new Uint8Array(res * ry * 4);
    for (let j = 0; j < ry; j++) for (let i = 0; i < res; i++) {
      const x = b.xr[0] + ((i + 0.5) / res) * (b.xr[1] - b.xr[0]), y = b.yr[0] + ((j + 0.5) / ry) * (b.yr[1] - b.yr[0]);
      const p = f(x, y), k = (j * res + i) * 4;
      const c = p >= 0.5 ? [234, 88, 12] : [37, 99, 235], s = Math.min(1, Math.abs(p - 0.5) * 2) * 0.32 + 0.06;
      data[k] = Math.round(255 + (c[0] - 255) * s); data[k + 1] = Math.round(255 + (c[1] - 255) * s); data[k + 2] = Math.round(255 + (c[2] - 255) * s); data[k + 3] = 255;
    }
    const t = new DataTexture(data, res, ry, RGBAFormat);
    t.magFilter = NearestFilter; t.needsUpdate = true;
    return t;
  }, [b, f, res]);
  return <mesh position={[b.x0 + b.w / 2, b.y0 + b.h / 2, -0.01]}><planeGeometry args={[b.w, b.h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
}

export function Bar3({ x, y0 = -1.8, h, w = 0.6, color, top, bottom, sub }: { x: number; y0?: number; h: number; w?: number; color: string; top?: string; bottom?: string; sub?: string }) {
  const hh = Math.max(0.02, Math.abs(h));
  return (
    <group position={[x, y0, 0]}>
      <mesh position={[0, h >= 0 ? hh / 2 : -hh / 2, 0]}><boxGeometry args={[w, hh, 0.25]} /><meshStandardMaterial color={color} /></mesh>
      {top && <Label position={[0, h >= 0 ? hh + 0.2 : 0.2, 0]} size={0.13} color="#0f172a">{top}</Label>}
      {bottom && <Label position={[0, h >= 0 ? -0.24 : -hh - 0.24, 0]} size={0.12} color="#334155">{bottom}</Label>}
      {sub && <Label position={[0, h >= 0 ? -0.5 : -hh - 0.5, 0]} size={0.11} color="#475569">{sub}</Label>}
    </group>
  );
}

export function Pills<T extends string | number>({ label, opts, value, set, name }: { label: string; opts: readonly T[]; value: NoInfer<T>; set: (v: NoInfer<T>) => void; name?: (v: NoInfer<T>) => string }) {
  return (
    <div className="lsn-pills" role="group" aria-label={label}>
      {opts.map((o) => <button key={String(o)} type="button" aria-pressed={value === o} onClick={() => set(o)}>{name ? name(o) : String(o)}</button>)}
    </div>
  );
}
export const pc = (v: number) => `${(v * 100).toFixed(1)}%`;
export const f2 = (v: number) => v.toFixed(2);
export const f3 = (v: number) => v.toFixed(3);
