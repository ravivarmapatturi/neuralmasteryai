/** Graph ML toy: sum vs mean aggregation on two graphs, and real node2vec 2nd-order biased walks on a two-community graph. */
import { miscRng } from './MiscKit.ts';

export type MiscGraph = { name: string; pos: [number, number][]; edges: [number, number][] };
export const MISC_G_PATH: MiscGraph = { name: 'path a-b-c', pos: [[-1, 0], [0, 0.6], [1, 0]], edges: [[0, 1], [1, 2]] };
export const MISC_G_STAR: MiscGraph = { name: 'star, 3 leaves', pos: [[0, 0.6], [-1, -0.2], [0, -0.6], [1, -0.2]], edges: [[0, 1], [0, 2], [0, 3]] };

const nbrs = (g: MiscGraph, v: number) => g.edges.flatMap(([a, b]) => (a === v ? [b] : b === v ? [a] : []));
/** one GIN-style layer with eps = 0 and identity MLP: h_v + AGG(neighbours); features all start at 1 */
export function miscAggregate(g: MiscGraph, agg: 'sum' | 'mean', layers = 1) {
  let h = g.pos.map(() => 1);
  for (let k = 0; k < layers; k++) {
    h = h.map((hv, v) => {
      const n = nbrs(g, v).map((u) => h[u]);
      const s = n.reduce((a, b) => a + b, 0);
      return hv + (agg === 'sum' ? s : s / n.length);
    });
  }
  const readout = h.reduce((a, b) => a + b, 0) / h.length;
  return { h, readout };
}

/** two 5-node communities joined by one bridge edge 4-5 */
export const MISC_COMM: MiscGraph = {
  name: 'two communities',
  pos: [[-3.4, 0.9], [-2.4, 1.5], [-1.5, 0.7], [-2.6, -0.3], [-1.2, -0.6], [1.2, -0.6], [2.6, -0.3], [1.5, 0.7], [2.4, 1.5], [3.4, 0.9]],
  edges: [[0, 1], [0, 3], [1, 2], [1, 3], [2, 3], [2, 4], [3, 4], [4, 5], [5, 6], [5, 7], [6, 7], [6, 8], [7, 8], [8, 9], [6, 9]],
};
/** node2vec walk: weight 1/p to return, 1 to a neighbour of prev, 1/q to move further away */
export function miscWalk(p: number, q: number, len: number, seed: number, start = 0) {
  const r = miscRng(seed), g = MISC_COMM;
  const w = [start];
  for (let i = 1; i < len; i++) {
    const cur = w[i - 1], prev = i > 1 ? w[i - 2] : -1, ns = nbrs(g, cur);
    const pn = prev >= 0 ? nbrs(g, prev) : [];
    const wt = ns.map((x) => (prev < 0 ? 1 : x === prev ? 1 / p : pn.includes(x) ? 1 : 1 / q));
    let u = r() * wt.reduce((a, b) => a + b, 0), k = 0;
    while (u > wt[k] && k < wt.length - 1) { u -= wt[k]; k++; }
    w.push(ns[k]);
  }
  return w;
}
/** average over many walks: fraction of steps spent in the other community, and distinct nodes visited */
export function miscWalkStats(p: number, q: number, walks = 2000, len = 12) {
  let cross = 0, distinct = 0;
  for (let s = 0; s < walks; s++) {
    const w = miscWalk(p, q, len, 1000 + s);
    cross += w.filter((v) => v >= 5).length / len;
    distinct += new Set(w).size;
  }
  return { cross: cross / walks, distinct: distinct / walks };
}
