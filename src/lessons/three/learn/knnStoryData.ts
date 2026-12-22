/**
 * Data and exact computations for the k-nearest-neighbours story lesson (lc-k-nearest-neighbors).
 *  - 24 flats: size (m²) and distance to the nearest metro station (km) → sold within 30 days (+1) or not (−1).
 *    Seeded generator, a little label noise so that k matters; split 16 train / 4 val / 4 test.
 *  - Features are standardised on the training flats (mean 0, spread 1) before any distance is measured.
 *  - Everything the lesson quotes (distances, neighbour lists, votes, accuracies per k, metric and scaling
 *    comparisons, weighted votes, the regression on the linear-regression houses, curse of dimensionality,
 *    KD-tree work) is computed here.
 */
import { LTEST, LTRAIN, LVAL } from './linregData';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

export type Flat = { id: number; size: number; km: number; y: 1 | -1; part: 'train' | 'val' | 'test' };

/* ---------- the 24 flats ---------- */
const raw: Omit<Flat, 'id' | 'part'>[] = (() => {
  const r = rng(23), out: Omit<Flat, 'id' | 'part'>[] = [];
  const g = () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  while (out.length < 24) {
    const size = Math.round(45 + r() * 145), km = Math.round((0.3 + r() * 3.9) * 10) / 10;
    const s = 2.1 + 0.015 * (size - 115) - km + 0.35 * g(); // > 0: close to the metro for its size → sells fast
    const want = out.length % 2 === 0 ? 1 : -1;
    if ((s > 0 ? 1 : -1) !== want) continue; // alternate so the classes stay balanced
    out.push({ size, km, y: want });
  }
  return out;
})();
export const FLATS: Flat[] = raw.map((l, i) => ({ ...l, id: i, part: [2, 7].includes(i % 12) ? 'val' : [4, 11].includes(i % 12) ? 'test' : 'train' }));
export const KTRAIN = FLATS.filter((l) => l.part === 'train');
export const KVAL = FLATS.filter((l) => l.part === 'val');
export const KTEST = FLATS.filter((l) => l.part === 'test');

/* ---------- standardising ---------- */
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(xs.reduce((a, v) => a + (v - m) ** 2, 0) / xs.length); };
export const SC = { MS: mean(KTRAIN.map((l) => l.size)), MK: mean(KTRAIN.map((l) => l.km)), SS: sd(KTRAIN.map((l) => l.size)), SK: sd(KTRAIN.map((l) => l.km)) };
type Pt = { size: number; km: number };
export const zs = (p: Pt): [number, number] => [(p.size - SC.MS) / SC.SS, (p.km - SC.MK) / SC.SK];

/* ---------- distances ---------- */
export type Metric = 'euclid' | 'manhattan';
export type Space = 'raw' | 'scaled';
const vec = (p: Pt, sp: Space): [number, number] => (sp === 'raw' ? [p.size, p.km] : zs(p));
export const dist = (a: Pt, b: Pt, m: Metric = 'euclid', sp: Space = 'scaled') => {
  const u = vec(a, sp), v = vec(b, sp), d0 = Math.abs(u[0] - v[0]), d1 = Math.abs(u[1] - v[1]);
  return m === 'euclid' ? Math.hypot(d0, d1) : d0 + d1;
};
export type Nb = { f: Flat; d: number };
export const sortedNb = (q: Pt, train: Flat[] = KTRAIN, m: Metric = 'euclid', sp: Space = 'scaled', skipSelf = false): Nb[] =>
  train.filter((f) => !(skipSelf && f.size === (q as Flat).size && f.km === (q as Flat).km && f.id === (q as Flat).id))
    .map((f) => ({ f, d: dist(q, f, m, sp) })).sort((a, b) => a.d - b.d || a.f.id - b.f.id);
export const voteOf = (nbs: Nb[], k: number, weighted = false) => {
  let pos = 0, neg = 0;
  for (const n of nbs.slice(0, k)) { const w = weighted ? 1 / Math.max(n.d, 1e-9) : 1; if (n.f.y > 0) pos += w; else neg += w; }
  return { pos, neg, y: (pos >= neg ? 1 : -1) as 1 | -1 };
};
export const classify = (q: Pt, k: number, m: Metric = 'euclid', sp: Space = 'scaled', weighted = false, train: Flat[] = KTRAIN) =>
  voteOf(sortedNb(q, train, m, sp), k, weighted).y;
const accOn = (ls: Flat[], f: (l: Flat) => number) => ls.filter((l) => f(l) === l.y).length / ls.length;
/** leave-one-out accuracy on the training flats: each flat is predicted from the other 15 */
const loo = (k: number, m: Metric, sp: Space, weighted = false) =>
  KTRAIN.filter((l) => voteOf(sortedNb(l, KTRAIN, m, sp, true), k, weighted).y === l.y).length / KTRAIN.length;

/* ---------- the running query: a new flat the model has not seen ---------- */
export const QUERY: Pt & { y: 1 | -1 } = { size: 100, km: 1.6, y: 1 };
export const QNB = sortedNb(QUERY);
export const K_VOTE = 3;
export const QVOTE = voteOf(QNB, K_VOTE);
export const QD = { min: QNB[0].d, max: QNB[QNB.length - 1].d, kth: QNB[K_VOTE - 1].d };

/* ---------- the knob: k = 1, 3, 7, 15 ---------- */
export const KS = [1, 3, 7, 15] as const;
export const BY_K = KS.map((k) => ({
  k,
  train: accOn(KTRAIN, (l) => classify(l, k)), // each training flat is its own nearest neighbour
  val: accOn(KVAL, (l) => classify(l, k)),
  loo: loo(k, 'euclid', 'scaled'),
  query: voteOf(QNB, k),
}));
export const K_BEST = BY_K.reduce((b, c) => (c.val > b.val || (c.val === b.val && c.loo > b.loo) ? c : b)).k;
/** fraction of the k neighbours that sold fast, anywhere on the (size, km) map (scaled space, Euclidean) */
export const fracSold = (size: number, km: number, k: number) => {
  const nb = sortedNb({ size, km }).slice(0, k);
  return nb.filter((n) => n.f.y > 0).length / k;
};

/* ---------- metrics: Euclidean vs Manhattan ---------- */
export const METRIC = (['euclid', 'manhattan'] as Metric[]).map((m) => {
  const nbs = sortedNb(QUERY, KTRAIN, m, 'scaled');
  return { m, nbs, ids: nbs.slice(0, K_VOTE).map((n) => n.f.id), kth: nbs[K_VOTE - 1].d, vote: voteOf(nbs, K_VOTE), val: accOn(KVAL, (l) => classify(l, K_VOTE, m)), loo: loo(K_VOTE, m, 'scaled') };
});
/** one worked example: the nearest neighbour, step by step */
export const WORK = (() => {
  const n = QNB[0].f, a = zs(QUERY), b = zs(n), d0 = a[0] - b[0], d1 = a[1] - b[1];
  return { n, d0, d1, euclid: Math.hypot(d0, d1), manhattan: Math.abs(d0) + Math.abs(d1) };
})();
export const METRIC_SAME = METRIC[0].ids.join() === METRIC[1].ids.slice().join();

/* ---------- scaling: raw units vs standardised ---------- */
export const SCALING = (['raw', 'scaled'] as Space[]).map((sp) => {
  const nbs = sortedNb(QUERY, KTRAIN, 'euclid', sp);
  const shares = KTRAIN.map((f) => { const u = vec(QUERY, sp), v = vec(f, sp); return (u[0] - v[0]) ** 2 / ((u[0] - v[0]) ** 2 + (u[1] - v[1]) ** 2); });
  const sizeShare = mean(shares);
  return {
    sp, nbs, ids: nbs.slice(0, K_VOTE).map((n) => n.f.id), kth: nbs[K_VOTE - 1].d, vote: voteOf(nbs, K_VOTE),
    sizeShare, val: accOn(KVAL, (l) => classify(l, K_VOTE, 'euclid', sp)), test: accOn(KTEST, (l) => classify(l, K_VOTE, 'euclid', sp)),
    loo: loo(K_VOTE, 'euclid', sp),
  };
});
/** the nearest neighbour under each scaling, with its raw differences */
export const SCALE_DIFF = (() => {
  const n = SCALING[0].nbs[0].f;
  return { n, dSize: Math.abs(QUERY.size - n.size), dKm: Math.abs(QUERY.km - n.km) };
})();

/* ---------- weighted k-NN ---------- */
export const K_W = 7;
export const WEIGHTED = (() => {
  const nbs = QNB.slice(0, K_W);
  return { nbs, uniform: voteOf(QNB, K_W), weighted: voteOf(QNB, K_W, true), w: nbs.map((n) => 1 / n.d) };
})();
export const WVAL = { uniform: BY_K.find((b) => b.k === 7)!.val, weighted: accOn(KVAL, (l) => classify(l, 7, 'euclid', 'scaled', true)), looU: loo(7, 'euclid', 'scaled'), looW: loo(7, 'euclid', 'scaled', true) };

/* ---------- k-NN regression on the linear-regression houses (size → price) ---------- */
export const RK = [1, 3, 5, 16] as const;
export const RQ = LVAL[1];
const rpred = (size: number, k: number, train = LTRAIN) => {
  const nb = [...train].sort((a, b) => Math.abs(a.size - size) - Math.abs(b.size - size) || a.id - b.id).slice(0, k);
  return { nb, value: nb.reduce((s, h) => s + h.price, 0) / k };
};
export const regPredict = (size: number, k: number) => rpred(size, k).value;
export const regNeighbours = (size: number, k: number) => rpred(size, k).nb;
const rmse = (hs: typeof LVAL, k: number) => Math.sqrt(hs.reduce((s, h) => s + (regPredict(h.size, k) - h.price) ** 2, 0) / hs.length);
export const REG_BY_K = RK.map((k) => ({ k, train: rmse(LTRAIN, k), val: rmse(LVAL, k), test: rmse(LTEST, k), q: regPredict(RQ.size, k) }));
export const REG_BEST = REG_BY_K.reduce((b, c) => (c.val < b.val ? c : b));

/* ---------- curse of dimensionality and cost of a prediction ---------- */
export const DIMS = [1, 2, 5, 10, 50, 200];
export const CURSE = DIMS.map((d) => {
  const r = rng(1000 + d), n = 300, pts = Array.from({ length: n }, () => Array.from({ length: d }, () => r()));
  const q = Array.from({ length: d }, () => r());
  const ds = pts.map((p) => Math.hypot(...p.map((v, i) => v - q[i]))).sort((a, b) => a - b);
  return { d, near: ds[0], far: ds[ds.length - 1], ratio: (ds[ds.length - 1] - ds[0]) / ds[0] };
});
/** a KD-tree on 5000 random 2-D points: how many points does one nearest-neighbour search actually look at? */
export const KDTREE = (() => {
  type Node = { p: [number, number]; l?: Node; r?: Node; ax: number };
  const r = rng(77), N = 5000;
  const pts: [number, number][] = Array.from({ length: N }, () => [r(), r()]);
  const build = (ps: [number, number][], depth: number): Node | undefined => {
    if (!ps.length) return undefined;
    const ax = depth % 2, s = [...ps].sort((a, b) => a[ax] - b[ax]), m = s.length >> 1;
    return { p: s[m], ax, l: build(s.slice(0, m), depth + 1), r: build(s.slice(m + 1), depth + 1) };
  };
  const root = build(pts, 0)!;
  const search = (q: [number, number]) => {
    let best = Infinity, visited = 0;
    const go = (n?: Node) => {
      if (!n) return;
      visited++;
      const d = Math.hypot(n.p[0] - q[0], n.p[1] - q[1]);
      if (d < best) best = d;
      const diff = q[n.ax] - n.p[n.ax], near = diff < 0 ? n.l : n.r, far = diff < 0 ? n.r : n.l;
      go(near);
      if (Math.abs(diff) < best) go(far);
    };
    go(root);
    return { best, visited };
  };
  const qs = Array.from({ length: 200 }, () => [r(), r()] as [number, number]);
  const res = qs.map(search);
  const brute = qs.map((q) => Math.min(...pts.map((p) => Math.hypot(p[0] - q[0], p[1] - q[1]))));
  const exact = res.every((x, i) => Math.abs(x.best - brute[i]) < 1e-12);
  return { n: N, avgVisited: mean(res.map((x) => x.visited)), exact };
})();
export const COST = { n: KTRAIN.length, d: 2, ops: KTRAIN.length * 2 };

/* ---------- predict and check with the chosen k ---------- */
export const HELD = (ls: Flat[]) => ls.map((l) => ({ f: l, pred: classify(l, K_BEST), ok: classify(l, K_BEST) === l.y }));
export const VAL_CHECK = HELD(KVAL), TEST_CHECK = HELD(KTEST);
export const FINAL_ACC = { val: VAL_CHECK.filter((x) => x.ok).length, test: TEST_CHECK.filter((x) => x.ok).length };

if (typeof process !== 'undefined' && process.argv[1]?.includes('knnStoryData')) {
  const f = (v: number) => v.toFixed(3);
  console.log('flats', FLATS.map((l) => `${l.id}:${l.part[0]}${l.y > 0 ? '+' : '-'} ${l.size}m ${l.km}km`).join(' | '));
  console.log('class counts train/val/test +:', [KTRAIN, KVAL, KTEST].map((a) => a.filter((l) => l.y > 0).length + '/' + a.length));
  console.log('scale', SC);
  console.log('query nb (id,d,y):', QNB.map((n) => `${n.f.id}:${f(n.d)}:${n.f.y}`).join(' '));
  console.log('vote k=3', QVOTE, 'D', QD);
  console.log('BY_K', JSON.stringify(BY_K.map((b) => ({ k: b.k, tr: b.train, va: b.val, loo: b.loo, q: b.query.y, pos: b.query.pos, neg: b.query.neg }))), 'best', K_BEST);
  console.log('METRIC', METRIC.map((m) => ({ m: m.m, ids: m.ids, kth: f(m.kth), vote: m.vote.y, val: m.val, loo: m.loo })), 'work', WORK);
  console.log('SCALING', SCALING.map((s) => ({ sp: s.sp, ids: s.ids, kth: f(s.kth), vote: s.vote.y, share: f(s.sizeShare), val: s.val, test: s.test, loo: s.loo })), SCALE_DIFF);
  console.log('WEIGHTED', WEIGHTED.uniform, WEIGHTED.weighted, WEIGHTED.nbs.map((n) => `${n.f.id}:${f(n.d)}:${n.f.y}`).join(' '), WVAL);
  console.log('REG', REG_BY_K, 'query', RQ, 'best', REG_BEST.k, regNeighbours(RQ.size, 3).map((h) => `${h.size}:${h.price}`));
  console.log('CURSE', CURSE.map((c) => `${c.d}:${f(c.ratio)}`).join(' '));
  console.log('KD', KDTREE, 'COST', COST);
  console.log('FINAL', FINAL_ACC, VAL_CHECK.map((x) => x.ok), TEST_CHECK.map((x) => x.ok));
}
