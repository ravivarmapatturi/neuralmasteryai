/** Drawing kit for the looped-transformer story movies: numbered squares (one block evaluation each), boxes and arrows. */
import { C, Label, R, Seg, ease, seg } from './AttnKit';

export * from './AttnKit';
export const CARD = 4.9;
export const TT = (t: number, a: number, b: number) => ease(seg(t, a, b));
export const LC = { rnn: '#dc2626', tf: '#64748b', loop: '#2563eb', rlt: '#16a34a', amb: '#d97706', vio: '#7c3aed', ink: C.ink };

/** a box with a centred label */
export function Blk({ x, y, w = 1.0, h = 0.5, color, text, tc = '#ffffff', op = 0.9, size = 0.13 }: { x: number; y: number; w?: number; h?: number; color: string; text?: string; tc?: string; op?: number; size?: number }) {
  return (
    <group>
      <R x={x} y={y} w={w} h={h} color={color} opacity={op} z={0.03} />
      {text && <Label position={[x + w / 2, y + h / 2, 0.1]} size={size} color={tc}>{text}</Label>}
    </group>
  );
}
/** one small numbered square (a single block evaluation) */
export const Sq = ({ x, y, s = 0.3, color, text }: { x: number; y: number; s?: number; color: string; text?: string }) => <Blk x={x} y={y} w={s - 0.03} h={s - 0.03} color={color} text={text} size={0.11} />;
/** line with a small arrowhead at b */
export function Arw({ a, b, color = '#64748b', width = 2, z = 0.06 }: { a: [number, number]; b: [number, number]; color?: string; width?: number; z?: number }) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, h = 0.11;
  const p = (s: number): [number, number] => [b[0] - ux * h + -uy * s * h * 0.6, b[1] - uy * h + ux * s * h * 0.6];
  return (
    <group>
      <Seg a={a} b={b} color={color} width={width} z={z} />
      <Seg a={b} b={p(1)} color={color} width={width} z={z} />
      <Seg a={b} b={p(-1)} color={color} width={width} z={z} />
    </group>
  );
}
