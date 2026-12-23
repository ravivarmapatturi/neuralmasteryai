/** Small drawing helpers shared by the generative-models story movies. */
import { Arrow, COL, Dot, Label, R, Seg } from './CnnKit';
import { Axes, bx, by, type Bx } from './ProbKit';
import { type Pt } from './gmStoryData';

export { Mv, Slab, T, card, seq } from './VarchKit';
export { Arrow, Axes, COL, Dot, Label, R, Seg, sp, useSceneTime } from './CnnKit';
export { bx, by } from './ProbKit';
export type { Bx } from './ProbKit';

/** 2-D scatter box: x from -3 to 3, y from -3 to 3 */
export const B2: Bx = { x0: -4.7, y0: -1.5, w: 2.7, h: 2.7, xr: [-3, 3], yr: [-3, 3] };
export const GRPCOL: Record<Pt['g'], string> = { A: '#2563eb', B: '#ea580c', C: '#7c3aed', D: '#16a34a' };
export const CELLCOL = ['#2563eb', '#7c3aed', '#16a34a', '#ea580c'];
export const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));
export const phiN = (z: number) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);

export function Scatter({ b = B2, title, children }: { b?: Bx; title?: string; children?: React.ReactNode }) {
  return <Axes b={b} title={title} xl="x1" yl="x2" xt={[-2, 0, 2]} yt={[-2, 0, 2]} grid>{children}</Axes>;
}
export function Pts({ b = B2, pts, color, r = 0.075, upto = 99, hollow = false }: { b?: Bx; pts: { x: number; y: number }[]; color: string | ((i: number) => string); r?: number; upto?: number; hollow?: boolean }) {
  return (
    <group>
      {pts.slice(0, Math.max(0, Math.floor(upto))).map((p, i) => {
        const c = typeof color === 'function' ? color(i) : color, pos: [number, number] = [bx(b, p.x), by(b, p.y)];
        return hollow ? <group key={i}><Dot p={pos} r={r} color={c} z={0.1} /><Dot p={pos} r={r * 0.55} color="#ffffff" z={0.11} /></group> : <Dot key={i} p={pos} r={r} color={c} />;
      })}
    </group>
  );
}
/** a small horizontal bar with a value label */
export function Bar({ x, y, w, h = 0.3, color, label, anchor = 'right' }: { x: number; y: number; w: number; h?: number; color: string; label?: string; anchor?: 'right' | 'in' }) {
  return (
    <group>
      <R x={x} y={y - h / 2} w={Math.max(0, w)} h={h} color={color} opacity={0.9} z={0.05} />
      {label && <Label position={[x + (anchor === 'right' ? w + 0.1 : w / 2), y, 0.1]} size={0.12} color={anchor === 'in' ? '#fff' : COL.ink} anchorX={anchor === 'right' ? 'left' : 'center'}>{label}</Label>}
    </group>
  );
}
export const Arr = Arrow;
export { Seg as Line2 };
