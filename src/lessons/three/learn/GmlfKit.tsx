/** Drawing pieces for the Graph ML Fundamentals movies: the tiny graph (nodes, edges, arrows, weights), the matrix grid. Numbers: gmlfStoryData.ts. */
import { Arr, COL, Dot, Label, Seg, Tbl } from './Bm25sKit';
import { DIR, EDGES, NAMES, POS, f2 } from './gmlfStoryData';

export * from './Bm25sKit';

export const GRP_COL = ['#2563eb', '#ea580c'];
export const GRP_FILL = ['#dbeafe', '#ffedd5'];

type GP = {
  ox?: number; oy?: number; s?: number; r?: number; size?: number; dirs?: boolean;
  fill?: (i: number) => string; ring?: (i: number) => string | undefined; text?: (i: number) => string; sub?: (i: number) => string | undefined; subColor?: string;
  showN?: (i: number) => boolean; showE?: (k: number) => boolean; ecol?: (k: number) => string | undefined; ew?: (k: number) => number; elabel?: (k: number) => string | undefined;
};
/** the 7-node graph; (ox, oy) is where node A's column starts, s scales the layout */
export function Graph({ ox = 0, oy = 0, s = 1, r = 0.2, size = 0.16, dirs = false, fill, ring, text, sub, subColor = COL.slate, showN, showE, ecol, ew, elabel }: GP) {
  const P = (i: number): [number, number] => [ox + s * (POS[i][0] + 4.3), oy + s * POS[i][1]];
  const rr = r * Math.max(0.6, s);
  return (
    <group>
      {EDGES.map(([a, b], k) => {
        if (showE && !showE(k)) return null;
        const col = ecol?.(k) ?? '#94a3b8', w = ew?.(k) ?? 2.2;
        const [u, v] = dirs ? DIR[k] : [a, b], pu = P(u), pv = P(v), dx = pv[0] - pu[0], dy = pv[1] - pu[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
        const mid: [number, number] = [(pu[0] + pv[0]) / 2, (pu[1] + pv[1]) / 2], lab = elabel?.(k);
        return (
          <group key={k}>
            {dirs ? <Arr a={[pu[0] + ux * rr * 1.1, pu[1] + uy * rr * 1.1]} b={[pv[0] - ux * rr * 1.15, pv[1] - uy * rr * 1.15]} color={col} width={w} /> : <Seg a={pu} b={pv} color={col} width={w} z={0.06} />}
            {lab && <Label position={[mid[0] - uy * 0.14 * Math.max(0.7, s), mid[1] + ux * 0.14 * Math.max(0.7, s), 0.16]} size={size * 0.85} color={COL.ink}>{lab}</Label>}
          </group>
        );
      })}
      {NAMES.map((n, i) => {
        if (showN && !showN(i)) return null;
        const p = P(i), rg = ring?.(i);
        return (
          <group key={n}>
            <Dot p={p} r={rr + 0.04} color={rg ?? '#64748b'} z={0.09} />
            <Dot p={p} r={rr} color={fill?.(i) ?? '#f8fafc'} z={0.1} />
            <Label position={[p[0], p[1], 0.16]} size={size} color={COL.ink}>{text ? text(i) : n}</Label>
            {sub?.(i) && <Label position={[p[0], p[1] - rr - 0.14, 0.16]} size={size * 0.8} color={subColor}>{sub(i) as string}</Label>}
          </group>
        );
      })}
    </group>
  );
}

/** the 7 x 7 grid with node names on both axes */
export function MatT({ m, x = -4.3, top = 1.3, cw = 0.46, ch = 0.3, size = 0.12, show, fill, text, color }: {
  m: number[][]; x?: number; top?: number; cw?: number; ch?: number; size?: number; show?: (i: number, j: number) => boolean;
  fill?: (i: number, j: number) => string | undefined; text?: (i: number, j: number) => string; color?: (i: number, j: number) => string | undefined;
}) {
  return (
    <Tbl x={x} top={top} cw={cw} ch={ch} size={size} head={NAMES} side={NAMES} rows={m.map((r, i) => r.map((v, j) => (text ? text(i, j) : String(v))))}
      show={show} fill={(i, j) => fill?.(i, j) ?? (m[i][j] ? '#dbeafe' : '#f8fafc')} color={color} />
  );
}
export const heat = (v: number, max: number) => { const k = Math.max(0, Math.min(1, v / (max || 1))), c = (a: number, b: number) => Math.round(a + (b - a) * k); return `rgb(${c(255, 37)},${c(255, 99)},${c(255, 235)})`; };
export const fl = (v: number[], d = 2) => `(${v.map((x) => f2(x, d)).join(', ')})`;
