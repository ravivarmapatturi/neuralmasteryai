import { randn, rng } from './ml2Common';

export const dcg = (rels: number[], k = rels.length) => rels.slice(0, k).reduce((s, r, i) => s + (2 ** r - 1) / Math.log2(i + 2), 0);
export const ndcg = (rels: number[], k = rels.length) => { const ideal = dcg([...rels].sort((a, b) => b - a), k); return ideal ? dcg(rels, k) / ideal : 0; };

/** One example query: 6 documents with grades 0-3. */
export const DOCS = ['A', 'B', 'C', 'D', 'E', 'F'];
export const GRADES = [3, 2, 0, 1, 0, 2];
export const ORDERS: Record<string, number[]> = {
  ideal: [0, 1, 5, 3, 2, 4],
  'swap top two': [1, 0, 5, 3, 2, 4],
  'swap 4th and 5th': [0, 1, 5, 2, 3, 4],
  'best doc last': [1, 5, 3, 2, 4, 0],
};

/** Synthetic LTR data: 60 queries × 12 docs, 4 features, graded relevance from a nonlinear score. */
const r = rng(303);
type Q = { X: number[][]; y: number[] };
const makeQ = (): Q => {
  const X = Array.from({ length: 12 }, () => Array.from({ length: 4 }, () => randn(r)));
  const y = X.map((x) => { const s = 1.2 * x[0] + 0.8 * x[1] - 0.4 * x[2] + 0.5 * randn(r); return s > 2.0 ? 3 : s > 1.0 ? 2 : s > 0.2 ? 1 : 0; });
  return { X, y };
};
export const TRAIN = Array.from({ length: 40 }, makeQ), TESTQ = Array.from({ length: 20 }, makeQ);
const score = (w: number[], x: number[]) => x.reduce((s, v, j) => s + v * w[j], 0);
export const evalNdcg = (w: number[], qs: Q[], k = 5) => qs.reduce((s, q) => { const ord = q.X.map((x, i) => ({ s: score(w, x), y: q.y[i] })).sort((a, b) => b.s - a.s).map((d) => d.y); return s + ndcg(ord, k); }, 0) / qs.length;

export type Method = 'pointwise' | 'pairwise' | 'lambdarank';
export function train(method: Method, epochs = 30, lr = 0.02): { w: number[]; curve: number[] } {
  let w = [0.01, 0, 0, 0]; const curve = [evalNdcg(w, TESTQ)];
  for (let e = 0; e < epochs; e++) {
    const g = [0, 0, 0, 0];
    for (const q of TRAIN) {
      if (method === 'pointwise') { q.X.forEach((x, i) => { const err = score(w, x) - q.y[i]; x.forEach((v, j) => { g[j] += err * v / 12; }); }); continue; }
      const s = q.X.map((x) => score(w, x));
      const rank = s.map((_, i) => i).sort((a, b) => s[b] - s[a]); const pos = new Array(12); rank.forEach((d, p) => { pos[d] = p; });
      const idcg = dcg([...q.y].sort((a, b) => b - a)) || 1;
      for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
        if (q.y[i] <= q.y[j]) continue;
        const rho = 1 / (1 + Math.exp(s[i] - s[j]));
        let wt = 1;
        if (method === 'lambdarank') wt = Math.abs(((2 ** q.y[i] - 2 ** q.y[j]) * (1 / Math.log2(pos[i] + 2) - 1 / Math.log2(pos[j] + 2))) / idcg) * 10;
        q.X[i].forEach((v, k) => { g[k] -= rho * wt * (v - q.X[j][k]) / 12; });
      }
    }
    w = w.map((v, j) => v - lr * g[j] / TRAIN.length * (method === 'pointwise' ? 40 : 4));
    curve.push(evalNdcg(w, TESTQ));
  }
  return { w, curve };
}
export const METHODS: Method[] = ['pointwise', 'pairwise', 'lambdarank'];
export const RESULTS = METHODS.map((m) => ({ m, ...train(m) }));
export const RANDOM_NDCG = TESTQ.reduce((s, q) => s + ndcg(q.y, 5), 0) / TESTQ.length;
