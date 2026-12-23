/** Shared drawing pieces for the continual-learning story movies: the two-weight landscape, a scatter, a vertical bar, a count matrix. */
import { Axes, Dot, Label, Outline, Poly, R, Seg, COL, type Bx } from './SeqKit';
import { bx, by, DotsI } from './ProbKit';
import { TA, TB, type P2 } from './contStoryData';

export * from './SeqKit';
export { bx, by, DotsI };

/** the plot of the two-weight world */
export const LB: Bx = { x0: -4.6, y0: -1.75, w: 5.3, h: 3.3, xr: [-1.4, 1.6], yr: [-1.8, 1.6] };
export const toS = (b: Bx, p: P2): [number, number] => [bx(b, p[0]), by(b, p[1])];
const inside = (b: Bx, p: P2) => p[0] >= b.xr[0] && p[0] <= b.xr[1] && p[1] >= b.yr[0] && p[1] <= b.yr[1];
/** polyline split into the runs that lie inside the box */
export function Clip({ b, pts, color, width = 1.4 }: { b: Bx; pts: P2[]; color: string; width?: number }) {
  const runs: P2[][] = []; let cur: P2[] = [];
  for (const p of pts) { if (inside(b, p)) cur.push(p); else { if (cur.length > 1) runs.push(cur); cur = []; } }
  if (cur.length > 1) runs.push(cur);
  return <group>{runs.map((r, i) => <Poly key={i} b={b} xy={r} color={color} width={width} />)}</group>;
}
const ellipse = (t: typeof TA, lv: number): P2[] => Array.from({ length: 121 }, (_, i) => { const a = (i / 120) * Math.PI * 2; return [t.c[0] + Math.sqrt((2 * lv) / t.h[0]) * Math.cos(a), t.c[1] + Math.sqrt((2 * lv) / t.h[1]) * Math.sin(a)] as P2; });
/** axes with the contour lines of both bowls; children draw on top */
export function Land({ b = LB, children, labels = true }: { b?: Bx; children?: React.ReactNode; labels?: boolean }) {
  return (
    <Axes b={b} title="two weights, two tasks" xl="θ₁" yl="θ₂" xt={[-1, 0, 1]} yt={[-1, 0, 1]} ts={0.11}>
      {[0.05, 0.3, 1].map((lv) => <Clip key={`a${lv}`} b={b} pts={ellipse(TA, lv)} color={COL.amb} width={1.3} />)}
      {[0.05, 0.3, 1].map((lv) => <Clip key={`b${lv}`} b={b} pts={ellipse(TB, lv)} color={COL.teal} width={1.3} />)}
      {labels && <Label position={[bx(b, TA.c[0]) + 0.1, by(b, TA.c[1]) + 0.2, 0.1]} size={0.12} color={COL.amb} anchorX="left">A's bowl</Label>}
      {labels && <Label position={[bx(b, TB.c[0]) - 0.1, by(b, TB.c[1]) - 0.22, 0.1]} size={0.12} color={COL.teal} anchorX="left">B's bowl</Label>}
      {children}
    </Axes>
  );
}
/** a vertical bar standing on y0 (negative h hangs below) */
export const BarV = ({ x, y0, w, h, color, op = 1 }: { x: number; y0: number; w: number; h: number; color: string; op?: number }) => <R x={x - w / 2} y={h >= 0 ? y0 : y0 + h} w={w} h={Math.abs(h)} color={color} opacity={op} z={0.06} />;
/** points of a scatter, coloured per point */
export function Scatter({ b, pts, col, r = 0.035 }: { b: Bx; pts: number[][]; col: (p: number[]) => string; r?: number }) {
  return <DotsI n={pts.length} r={r} z={0.09} pos={(i) => [bx(b, pts[i][0]), by(b, pts[i][1]), col(pts[i])]} />;
}
export { Dot, Outline, Seg };
