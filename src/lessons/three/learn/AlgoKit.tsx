/** Small drawing kit shared by the algorithm movies: palette, readout, text cells, balls, wrapped notes. */
import { Edges, Line } from '@react-three/drei';
import { Label, type Vec3 } from '../parts';

export const INK = '#0f172a', BLUE = '#2563eb', RED = '#dc2626', GRN = '#16a34a', AMB = '#f59e0b', VIO = '#7c3aed', SLATE = '#64748b', ORG = '#ea580c', TEAL = '#0d9488', PALE = '#f8fafc', GREY = '#e2e8f0';
export const Readout = ({ lines, p = [-4.9, 1.75, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => (txt ? <Label key={i} position={[0, -i * 0.3, 0]} size={0.125} color={c} anchorX="left">{txt}</Label> : null))}</group>
);
/** a framed text cell */
export function Cell({ x, y, text, color = INK, fill = PALE, w = 0.5, h = 0.4, size = 0.11, z = 0, sub, subColor }: { x: number; y: number; text: string; color?: string; fill?: string; w?: number; h?: number; size?: number; z?: number; sub?: string; subColor?: string }) {
  return (
    <group position={[x, y, z]}>
      <mesh><boxGeometry args={[w, h, 0.05]} /><meshStandardMaterial color={fill} /><Edges color={color} /></mesh>
      <Label position={[0, sub ? 0.15 : 0, 0.05]} size={size} color={color}>{text}</Label>
      {sub && <Label position={[0, -0.15, 0.05]} size={size * 0.9} color={subColor ?? SLATE}>{sub}</Label>}
    </group>
  );
}
export const Ball = ({ p, c = ORG, r = 0.11 }: { p: Vec3; c?: string; r?: number }) => <mesh position={p}><sphereGeometry args={[r, 14, 10]} /><meshStandardMaterial color={c} /></mesh>;
export const Seg = ({ a, b, c = SLATE, w = 1.6, dashed = false }: { a: Vec3; b: Vec3; c?: string; w?: number; dashed?: boolean }) => <Line points={[a, b]} color={c} lineWidth={w} dashed={dashed} dashSize={0.07} gapSize={0.05} />;
export const Rect = ({ x0, y0, x1, y1, c, o = 0.25, z = 0.01 }: { x0: number; y0: number; x1: number; y1: number; c: string; o?: number; z?: number }) => (
  <mesh position={[(x0 + x1) / 2, (y0 + y1) / 2, z]}><planeGeometry args={[Math.max(1e-4, Math.abs(x1 - x0)), Math.max(1e-4, Math.abs(y1 - y0))]} /><meshBasicMaterial color={c} transparent opacity={o} toneMapped={false} /></mesh>
);
/** break a sentence into lines of at most n characters */
export function wrap(s: string, n = 32): string[] {
  const out: string[] = []; let cur = '';
  for (const w of s.split(' ')) { if ((cur + ' ' + w).trim().length > n) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) out.push(cur); return out;
}
export const f1 = (v: number) => v.toFixed(1);
export const f2 = (v: number) => v.toFixed(2);
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const cnt = (t: number, t0: number, per: number, max: number) => clamp(Math.floor((t - t0) / per) + 1, 0, max);
/** the 16 vocabulary words as two rows of 8: [x, y] of word i */
export const wordXY = (i: number, y0 = 1.6, gap = 0.55): [number, number] => [(i % 8 - 3.5) * 0.95, y0 - Math.floor(i / 8) * gap];
