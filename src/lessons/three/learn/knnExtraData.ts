/**
 * Extra exact computations for the k-NN lesson movies that sit beside the main story (knnStoryData.ts):
 *  scaling ranks, three metrics (Euclidean, Manhattan, cosine), class imbalance with voting variants, a traced
 *  KD-tree search with counted distance computations, KD-tree cost vs size and dimension, distance concentration
 *  histograms, and k-NN regression vs a straight line outside the data range. Seeded, nothing typed by hand.
 */
import { LFIT, LTRAIN } from './linregData';
import { KTRAIN, KVAL, QNB, QUERY, K_VOTE, dist, sortedNb, voteOf, zs, type Flat, type Nb } from './knnStoryData';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gaussOf = (r: () => number) => () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/* ---------- 1. scaling: the rank of every stored flat under raw vs standardised distance ---------- */
export const RANKS = (() => {
  const raw = sortedNb(QUERY, KTRAIN, 'euclid', 'raw'), std = QNB;
  const maxR = raw[raw.length - 1].d, maxS = std[std.length - 1].d;
  const rows = KTRAIN.map((f) => {
    const rr = raw.findIndex((n) => n.f.id === f.id), rs = std.findIndex((n) => n.f.id === f.id);
    return { f, rankRaw: rr, rankStd: rs, dRaw: raw[rr].d / maxR, dStd: std[rs].d / maxS };
  });
  const top = (nbs: Nb[]) => nbs.slice(0, K_VOTE).map((n) => n.f.id);
  const idsRaw = top(raw), idsStd = top(std);
  return { rows, idsRaw, idsStd, shared: idsRaw.filter((i) => idsStd.includes(i)).length, voteRaw: voteOf(raw, K_VOTE), voteStd: voteOf(std, K_VOTE), maxMove: Math.max(...rows.map((r) => Math.abs(r.rankRaw - r.rankStd))) };
})();

/* ---------- 2. three metrics on the standardised flats: Euclidean, Manhattan, cosine ---------- */
export type Metric3 = 'euclid' | 'manhattan' | 'cosine';
const cosD = (a: [number, number], b: [number, number]) => 1 - (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b) || 1);
const d3 = (a: { size: number; km: number }, b: { size: number; km: number }, m: Metric3) => (m === 'cosine' ? cosD(zs(a), zs(b)) : dist(a, b, m, 'scaled'));
const nb3 = (q: { size: number; km: number }, m: Metric3, skip = false) =>
  KTRAIN.filter((f) => !(skip && f === q)).map((f) => ({ f, d: d3(q, f, m) })).sort((a, b) => a.d - b.d || a.f.id - b.f.id);
export const METRICS3 = (['euclid', 'manhattan', 'cosine'] as Metric3[]).map((m) => {
  const nbs = nb3(QUERY, m);
  const loo = KTRAIN.filter((l) => voteOf(nb3(l, m, true), K_VOTE).y === l.y).length;
  const val = KVAL.filter((l) => voteOf(nb3(l, m), K_VOTE).y === l.y).length;
  return { m, nbs, ids: nbs.slice(0, K_VOTE).map((n) => n.f.id), kth: nbs[K_VOTE - 1].d, vote: voteOf(nbs, K_VOTE), loo, val };
});
export const QZ = zs(QUERY);
export const QANGLE = Math.atan2(QZ[1], QZ[0]);

/* ---------- 3. class imbalance: 60 common vs 8 rare, overlapping clouds ---------- */
export type IPt = { x: number; y: number; c: 0 | 1 };
export const IMB = (() => {
  const r = rng(4242), g = gaussOf(r);
  const cloud = (n: number, cx: number, cy: number, s: number, c: 0 | 1): IPt[] => Array.from({ length: n }, () => ({ x: cx + s * g(), y: cy + s * g(), c }));
  const train = [...cloud(60, 0, 0, 1.0, 0), ...cloud(8, 1.5, 0.9, 0.55, 1)];
  const testRare = cloud(40, 1.5, 0.9, 0.55, 1), testCommon = cloud(40, 0, 0, 1.0, 0);
  type Mode = 'uniform' | 'distance' | 'balanced';
  const predict = (p: IPt, k: number, mode: Mode) => {
    const nb = train.map((t) => ({ t, d: Math.hypot(t.x - p.x, t.y - p.y) })).sort((a, b) => a.d - b.d).slice(0, k);
    let s0 = 0, s1 = 0;
    for (const n of nb) {
      const w = mode === 'uniform' ? 1 : mode === 'distance' ? 1 / Math.max(n.d, 1e-9) : 1 / (n.t.c === 1 ? 8 : 60);
      if (n.t.c === 1) s1 += w; else s0 += w;
    }
    return s1 > s0 ? 1 : 0;
  };
  const KS = [1, 5, 15, 31] as const;
  const modes: Mode[] = ['uniform', 'distance', 'balanced'];
  const rows = KS.flatMap((k) => modes.map((mode) => {
    const rec = testRare.filter((p) => predict(p, k, mode) === 1).length / testRare.length;
    const spec = testCommon.filter((p) => predict(p, k, mode) === 0).length / testCommon.length;
    return { k, mode, recall: rec, specificity: spec, balanced: (rec + spec) / 2, caught: testRare.map((p) => predict(p, k, mode)) };
  }));
  return { train, testRare, testCommon, KS, modes, rows, row: (k: number, mode: Mode) => rows.find((x) => x.k === k && x.mode === mode)! };
})();

/* ---------- 4. KD-tree: one traced search, with counted distance computations ---------- */
type KNode = { p: number[]; ax: number; l?: KNode; r?: KNode; lo: number[]; hi: number[]; id: number };
function buildKd(pts: number[][], dim: number, lo: number[], hi: number[], depth = 0, ids?: number[]): KNode | undefined {
  const idx = ids ?? pts.map((_, i) => i);
  if (!idx.length) return undefined;
  const ax = depth % dim, s = [...idx].sort((a, b) => pts[a][ax] - pts[b][ax] || a - b), m = s.length >> 1, id = s[m], v = pts[id][ax];
  const hl = [...hi]; hl[ax] = v; const lr = [...lo]; lr[ax] = v;
  return { p: pts[id], ax, id, lo, hi, l: buildKd(pts, dim, lo, hl, depth + 1, s.slice(0, m)), r: buildKd(pts, dim, lr, hi, depth + 1, s.slice(m + 1)) };
}
function searchKd(root: KNode, q: number[]) {
  let best = Infinity, bestId = -1, visited = 0;
  const go = (n?: KNode) => {
    if (!n) return;
    visited++;
    const d = Math.hypot(...n.p.map((v, i) => v - q[i]));
    if (d < best) { best = d; bestId = n.id; }
    const diff = q[n.ax] - n.p[n.ax], near = diff < 0 ? n.l : n.r, far = diff < 0 ? n.r : n.l;
    go(near);
    if (Math.abs(diff) < best) go(far);
  };
  go(root);
  return { best, bestId, visited };
}
export const KD_TRACE = (() => {
  const r = rng(515), N = 64;
  const pts: [number, number][] = Array.from({ length: N }, () => [r(), r()]);
  const q: [number, number] = [0.27, 0.64];
  const root = buildKd(pts, 2, [0, 0], [1, 1])!;
  const events: { id: number; d: number; best: number; bestId: number; ax: number; split: number; lo: number[]; hi: number[]; pruned: boolean }[] = [];
  const prunedBoxes: { lo: number[]; hi: number[] }[] = [];
  let best = Infinity, bestId = -1;
  const go = (n?: KNode) => {
    if (!n) return;
    const d = Math.hypot(n.p[0] - q[0], n.p[1] - q[1]);
    if (d < best) { best = d; bestId = n.id; }
    events.push({ id: n.id, d, best, bestId, ax: n.ax, split: n.p[n.ax], lo: n.lo, hi: n.hi, pruned: false });
    const diff = q[n.ax] - n.p[n.ax], near = diff < 0 ? n.l : n.r, far = diff < 0 ? n.r : n.l;
    go(near);
    if (Math.abs(diff) < best) go(far);
    else if (far) prunedBoxes.push({ lo: far.lo, hi: far.hi });
  };
  go(root);
  const brute = pts.map((p) => Math.hypot(p[0] - q[0], p[1] - q[1]));
  const trueBest = Math.min(...brute);
  return { pts, q, events, prunedBoxes, N, brute: N, visited: events.length, best, bestId, exact: Math.abs(best - trueBest) < 1e-12, cells: events.map((e) => ({ ax: e.ax, split: e.split, lo: e.lo, hi: e.hi })) };
})();

/* ---------- 5. KD-tree cost vs data size and vs dimension (average distance computations per query) ---------- */
function avgVisited(N: number, dim: number, seed: number, nq = 100) {
  const r = rng(seed), pts = Array.from({ length: N }, () => Array.from({ length: dim }, () => r()));
  const root = buildKd(pts, dim, Array(dim).fill(0), Array(dim).fill(1))!;
  const qs = Array.from({ length: nq }, () => Array.from({ length: dim }, () => r()));
  let ok = true, tot = 0;
  for (const q of qs) {
    const res = searchKd(root, q); tot += res.visited;
    if (nq <= 100 && N <= 5000) { const bf = Math.min(...pts.map((p) => Math.hypot(...p.map((v, i) => v - q[i])))); if (Math.abs(bf - res.best) > 1e-9) ok = false; }
  }
  return { N, dim, visited: tot / nq, exact: ok };
}
export const SPEED_N = [100, 1000, 10000, 40000].map((N) => avgVisited(N, 2, 900 + N, N > 10000 ? 40 : 100));
export const SPEED_D = [2, 4, 8, 16].map((d) => avgVisited(5000, d, 700 + d, 60));

/* ---------- 6. distance concentration: histogram of distance ÷ mean distance from one query ---------- */
export const HIST_DIMS = [2, 10, 100, 1000];
export const HIST_BINS = 16, HIST_MAX = 2.0;
export const HIST = HIST_DIMS.map((d) => {
  const r = rng(3000 + d), n = 400;
  const q = Array.from({ length: d }, () => r());
  const ds = Array.from({ length: n }, () => Math.hypot(...q.map((v) => r() - v)));
  const m = mean(ds), norm = ds.map((x) => x / m), counts = Array(HIST_BINS).fill(0);
  norm.forEach((v) => { counts[Math.min(HIST_BINS - 1, Math.floor((v / HIST_MAX) * HIST_BINS))]++; });
  const sorted = [...ds].sort((a, b) => a - b);
  return { d, counts, near: sorted[0] / m, far: sorted[n - 1] / m, spread: Math.sqrt(mean(norm.map((v) => (v - 1) ** 2))), n };
});

/* ---------- 7. k-NN regression vs a straight line outside the stored range ---------- */
export const EXTRAP = (() => {
  const knn = (size: number, k = 3) => mean([...LTRAIN].sort((a, b) => Math.abs(a.size - size) - Math.abs(b.size - size) || a.id - b.id).slice(0, k).map((h) => h.price));
  const line = (size: number) => LFIT.w * size + LFIT.b;
  const maxSize = Math.max(...LTRAIN.map((h) => h.size)), minSize = Math.min(...LTRAIN.map((h) => h.size));
  const far = 250;
  const top3 = [...LTRAIN].sort((a, b) => b.size - a.size).slice(0, 3);
  return { knn, line, maxSize, minSize, far, knnFar: knn(far), lineFar: line(far), top3 };
})();

if (typeof process !== 'undefined' && process.argv[1]?.includes('knnExtraData')) {
  const f = (v: number) => v.toFixed(3);
  console.log('RANKS', RANKS.idsRaw, RANKS.idsStd, 'shared', RANKS.shared, RANKS.voteRaw, RANKS.voteStd, 'maxMove', RANKS.maxMove);
  console.log('METRICS3', METRICS3.map((m) => ({ m: m.m, ids: m.ids, kth: f(m.kth), y: m.vote.y, pos: m.vote.pos, loo: m.loo, val: m.val })), 'q', QZ, 'ang', QANGLE);
  console.log('IMB', IMB.rows.map((x) => `${x.k}/${x.mode}: rec ${x.recall.toFixed(2)} spec ${x.specificity.toFixed(2)} bal ${x.balanced.toFixed(2)}`).join('\n'));
  console.log('KD', KD_TRACE.visited, KD_TRACE.best, KD_TRACE.exact, KD_TRACE.prunedBoxes.length);
  console.log('SPEED_N', SPEED_N, 'SPEED_D', SPEED_D);
  console.log('HIST', HIST.map((h) => ({ d: h.d, near: f(h.near), far: f(h.far), spread: f(h.spread), c: h.counts.join(',') })));
  console.log('EXTRAP', { ...EXTRAP, knn: undefined, line: undefined });
  void (null as unknown as Flat);
}
