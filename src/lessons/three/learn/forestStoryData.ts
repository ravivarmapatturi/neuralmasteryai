/**
 * Data and exact computations for the random-forest story (lc-random-forest).
 *  - 24 listings: asking-price gap (% above a fair-value estimate) and size (m²) → sold within 30 days (1) or not (0).
 *    The true rule is "cheap for its size sells", then a few labels are flipped (label noise) so one deep tree overfits.
 *    Split 16 train / 4 val / 4 test.
 *  - A small CART (gini impurity, every threshold tried, grown until pure) written here; no other lesson's code is used.
 *  - Bootstrap sampling, random feature subsets (max_features = 1 of 2), 100 trees, majority vote, out-of-bag score,
 *    impurity and permutation importance, and a regression forest on days-to-sell.
 */
function rng(seed: number) { let s = (seed * 2654435761) >>> 0; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; for (let i = 0; i < 4; i++) r(); return r; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-9))) * Math.cos(2 * Math.PI * r());

export type Row = { id: number; gap: number; size: number; y: 0 | 1; part: 'train' | 'val' | 'test'; days: number };
export const FEATS = ['price gap', 'size'] as const;
const fv = (r: Row, f: number) => (f === 0 ? r.gap : r.size);

/* ---------- the 24 listings ---------- */
export const DATA_SEED = 29, FLIP_P = 0.22;
export const LIST: Row[] = (() => {
  const r = rng(DATA_SEED), out: Row[] = [];
  for (let i = 0; i < 24; i++) {
    const gap = Math.round((-8 + r() * 30) * 10) / 10, size = Math.round(45 + r() * 140);
    const s = 6 - gap - 0.05 * (size - 115); // > 0: priced low enough for its size
    let y = (s > 0 ? 1 : 0) as 0 | 1;
    if (r() < FLIP_P) y = (1 - y) as 0 | 1; // label noise
    const days = Math.max(3, Math.round(16 + 38 / (1 + Math.exp(-(gap - 6) / 4)) + 5 * gauss(r)));
    out.push({ id: i, gap, size, y, days, part: [2, 7].includes(i % 12) ? 'val' : [4, 11].includes(i % 12) ? 'test' : 'train' });
  }
  return out;
})();
export const TRAIN = LIST.filter((l) => l.part === 'train');
export const VAL = LIST.filter((l) => l.part === 'val');
export const TEST = LIST.filter((l) => l.part === 'test');
export const HELD = [...VAL, ...TEST];
export const SOLD_TRAIN = TRAIN.filter((l) => l.y === 1).length;

/* ---------- a small CART ---------- */
export type Node = { n: number; counts: [number, number]; gini: number; depth: number; leaf: boolean; allowed: number[]; feat?: number; thr?: number; bestAll?: number; gain?: number; l?: Node; r?: Node };
const giniOf = (c: [number, number]) => { const n = c[0] + c[1]; return n === 0 ? 0 : 1 - (c[0] / n) ** 2 - (c[1] / n) ** 2; };
const cnt = (rows: Row[]): [number, number] => [rows.filter((x) => x.y === 0).length, rows.filter((x) => x.y === 1).length];

function bestSplit(rows: Row[], f: number) {
  const s = [...rows].sort((a, b) => fv(a, f) - fv(b, f));
  let best: { thr: number; w: number } | null = null;
  for (let i = 0; i < s.length - 1; i++) {
    const a = fv(s[i], f), b = fv(s[i + 1], f);
    if (a === b) continue;
    const L = s.slice(0, i + 1), R = s.slice(i + 1), w = L.length * giniOf(cnt(L)) + R.length * giniOf(cnt(R));
    if (!best || w < best.w - 1e-12) best = { thr: (a + b) / 2, w };
  }
  return best;
}
export function grow(rows: Row[], rnd: () => number, mtry: number, depth = 0): Node {
  const counts = cnt(rows), g = giniOf(counts), n = rows.length;
  const order = [0, 1].sort(() => rnd() - 0.5), allowed = order.slice(0, mtry);
  const node: Node = { n, counts, gini: g, depth, leaf: true, allowed };
  if (g === 0 || n < 2) return node;
  const cand = [0, 1].map((f) => ({ f, s: bestSplit(rows, f) })).filter((c) => c.s);
  if (!cand.length) return node;
  const best = (list: typeof cand) => list.reduce((a, b) => (b.s!.w < a.s!.w - 1e-12 ? b : a));
  const pool = cand.filter((c) => allowed.includes(c.f)), pick = best(pool.length ? pool : cand);
  node.bestAll = best(cand).f; node.leaf = false; node.feat = pick.f; node.thr = pick.s!.thr; node.gain = n * g - pick.s!.w;
  node.l = grow(rows.filter((x) => fv(x, pick.f) <= pick.s!.thr), rnd, mtry, depth + 1);
  node.r = grow(rows.filter((x) => fv(x, pick.f) > pick.s!.thr), rnd, mtry, depth + 1);
  return node;
}
/** the leaf (or the node at depth cap) a point lands in */
export function descend(t: Node, gap: number, size: number, cap = 99): Node {
  let nd = t;
  while (!nd.leaf && nd.depth < cap) nd = (nd.feat === 0 ? gap : size) <= nd.thr! ? nd.l! : nd.r!;
  return nd;
}
const vote1 = (nd: Node) => (nd.counts[1] > nd.counts[0] ? 1 : 0);
const walk = (t: Node, f: (n: Node) => void) => { f(t); if (!t.leaf) { walk(t.l!, f); walk(t.r!, f); } };
export const leaves = (t: Node) => { let k = 0; walk(t, (n) => { if (n.leaf) k++; }); return k; };
export const depthOf = (t: Node) => { let d = 0; walk(t, (n) => { d = Math.max(d, n.depth); }); return d; };
const acc = (pred: (l: Row) => number, rows: Row[]) => rows.filter((l) => pred(l) === l.y).length / rows.length;
const cntOk = (pred: (l: Row) => number, rows: Row[]) => rows.filter((l) => pred(l) === l.y).length;

/* ---------- one deep tree on the 16 training listings (all features, no bootstrap) ---------- */
export const SINGLE = (() => {
  const tree = grow(TRAIN, rng(77), 2), pred = (l: Row) => vote1(descend(tree, l.gap, l.size));
  const D = depthOf(tree);
  return {
    tree, leaves: leaves(tree), depth: D, train: acc(pred, TRAIN), val: acc(pred, VAL), test: acc(pred, TEST),
    valOk: cntOk(pred, VAL), testOk: cntOk(pred, TEST), pred,
    /** P(sold) of the tree cut off at depth d: the regions the tree has carved after d splits */
    byDepth: Array.from({ length: D + 1 }, (_, d) => (g: number, s: number) => { const nd = descend(tree, g, s, d); return nd.counts[1] / nd.n; }),
  };
})();

/* ---------- the forest: 100 trees, each on its own bootstrap sample, max_features = 1 ---------- */
export const MTRY = 1, N_MAX = 100;
export type Tree = { tree: Node; draws: number[]; counts: number[]; oob: number[]; distinct: number; maxDup: number };
export const FOREST: Tree[] = Array.from({ length: N_MAX }, (_, k) => {
  const r = rng(1000 + k * 7919);
  const draws = TRAIN.map(() => Math.floor(r() * TRAIN.length)); // row positions drawn with replacement
  const counts = TRAIN.map((_, i) => draws.filter((d) => d === i).length);
  const oob = counts.map((c, i) => (c === 0 ? i : -1)).filter((i) => i >= 0);
  return { tree: grow(draws.map((d) => TRAIN[d]), r, MTRY), draws, counts, oob, distinct: TRAIN.length - oob.length, maxDup: Math.max(...counts) };
});
export const BOOT0 = FOREST[0];
export const MEAN_UNIQUE = FOREST.reduce((a, t) => a + t.distinct, 0) / (N_MAX * TRAIN.length);
export const MEAN_OOB_ROWS = FOREST.reduce((a, t) => a + t.oob.length, 0) / N_MAX;

/** share of the first n trees that vote "sold" */
export const voteShare = (n: number, gap: number, size: number) => { let s = 0; for (let k = 0; k < n; k++) s += vote1(descend(FOREST[k].tree, gap, size)); return s / n; };
export const forestPred = (n: number) => (l: Row) => (voteShare(n, l.gap, l.size) > 0.5 ? 1 : 0);
export const treePred = (k: number) => (g: number, s: number) => vote1(descend(FOREST[k].tree, g, s));

/** out-of-bag score of the first n trees: each training listing is judged only by trees that never saw it */
export function oobScore(n: number) {
  let ok = 0, used = 0;
  TRAIN.forEach((l, i) => {
    const vs = FOREST.slice(0, n).filter((t) => t.counts[i] === 0).map((t) => vote1(descend(t.tree, l.gap, l.size)));
    if (!vs.length) return;
    used++; if ((vs.filter((v) => v === 1).length / vs.length > 0.5 ? 1 : 0) === l.y) ok++;
  });
  return { acc: used ? ok / used : 0, used, ok };
}
export const SIZES = [1, 5, 25, 100];
export const KNOB = SIZES.map((n) => {
  const p = forestPred(n), o = oobScore(n);
  return { n, train: acc(p, TRAIN), val: acc(p, VAL), test: acc(p, TEST), valOk: cntOk(p, VAL), testOk: cntOk(p, TEST), oob: o.acc, oobUsed: o.used, oobOk: o.ok, vote: (g: number, s: number) => 1 - voteShare(n, g, s) };
});
export const [K1, K5, K25, K100] = KNOB;
/** a held-out listing for the vote demo: the one where the first five trees disagree most (ties broken by id) */
export const VOTE_ROW = HELD.reduce((a, b) => (Math.abs(voteShare(5, b.gap, b.size) - 0.5) < Math.abs(voteShare(5, a.gap, a.size) - 0.5) ? b : a));
export const VOTE_ROW_VOTES = FOREST.slice(0, 5).map((t) => vote1(descend(t.tree, VOTE_ROW.gap, VOTE_ROW.size)));

/* ---------- random features: which feature the trees actually used ---------- */
const rootFeat = (t: Node) => t.feat ?? 0;
export const ROOT_USE = [0, 1].map((f) => FOREST.filter((t) => rootFeat(t.tree) === f).length);
/** splits across the whole forest and how many were forced away from the best feature by the random subset */
export const SPLITS = (() => {
  let total = 0, forced = 0; const byFeat = [0, 0];
  FOREST.forEach((t) => walk(t.tree, (n) => { if (!n.leaf) { total++; byFeat[n.feat!]++; if (n.feat !== n.bestAll) forced++; } }));
  return { total, forced, byFeat };
})();
/** the first tree's top nodes for the diagram (breadth first, at most 7) */
export const TREE0_NODES = (() => {
  const out: { node: Node; x: number; y: number }[] = [], q: { n: Node; x: number; y: number }[] = [{ n: BOOT0.tree, x: 0, y: 0 }];
  while (q.length && out.length < 7) {
    const { n, x, y } = q.shift()!; out.push({ node: n, x, y });
    if (!n.leaf) { const dx = y >= 2 ? 0.2 : 1 / 2 ** (y + 1); q.push({ n: n.l!, x: x - dx, y: y + 1 }, { n: n.r!, x: x + dx, y: y + 1 }); }
  }
  return out;
})();
export const T0_FORCED = TREE0_NODES.filter((q) => !q.node.leaf && q.node.feat !== q.node.bestAll).length;

/* ---------- feature importance (all 100 trees) ---------- */
export const IMPURITY = (() => {
  const tot = [0, 0];
  FOREST.forEach((t) => {
    const g = [0, 0]; walk(t.tree, (n) => { if (!n.leaf) g[n.feat!] += n.gain!; });
    const s = g[0] + g[1]; if (s > 0) { tot[0] += g[0] / s; tot[1] += g[1] / s; }
  });
  const s = tot[0] + tot[1]; return [tot[0] / s, tot[1] / s];
})();
export const PERM_REPEATS = 200;
export const PERMUTATION = (() => {
  const r = rng(555), p = forestPred(N_MAX), base = acc(p, HELD), drop = [0, 0];
  for (let f = 0; f < 2; f++) {
    for (let rep = 0; rep < PERM_REPEATS; rep++) {
      const col = HELD.map((l) => fv(l, f)); for (let i = col.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [col[i], col[j]] = [col[j], col[i]]; }
      const ok = HELD.filter((l, i) => ((voteShare(N_MAX, f === 0 ? col[i] : l.gap, f === 1 ? col[i] : l.size) > 0.5 ? 1 : 0) === l.y)).length / HELD.length;
      drop[f] += (base - ok) / PERM_REPEATS;
    }
  }
  return { base, drop };
})();

/* ---------- regression: days to sell as a function of the price gap (one feature) ---------- */
type RNode = { leaf: boolean; mean: number; thr?: number; l?: RNode; r?: RNode };
function growReg(rows: Row[]): RNode {
  const mean = rows.reduce((a, l) => a + l.days, 0) / rows.length, node: RNode = { leaf: true, mean };
  if (rows.length < 2 || rows.every((l) => l.days === rows[0].days)) return node;
  const s = [...rows].sort((a, b) => a.gap - b.gap); let best: { thr: number; sse: number } | null = null;
  const sse = (xs: Row[]) => { const m = xs.reduce((a, l) => a + l.days, 0) / xs.length; return xs.reduce((a, l) => a + (l.days - m) ** 2, 0); };
  for (let i = 0; i < s.length - 1; i++) {
    if (s[i].gap === s[i + 1].gap) continue;
    const e = sse(s.slice(0, i + 1)) + sse(s.slice(i + 1));
    if (!best || e < best.sse - 1e-9) best = { thr: (s[i].gap + s[i + 1].gap) / 2, sse: e };
  }
  if (!best) return node;
  node.leaf = false; node.thr = best.thr;
  node.l = growReg(rows.filter((l) => l.gap <= best!.thr)); node.r = growReg(rows.filter((l) => l.gap > best!.thr));
  return node;
}
const predReg = (t: RNode, g: number): number => (t.leaf ? t.mean : predReg(g <= t.thr! ? t.l! : t.r!, g));
export const R_TREES = 25;
export const REG = (() => {
  const single = growReg(TRAIN);
  const trees = Array.from({ length: R_TREES }, (_, k) => { const r = rng(9000 + k * 131); return growReg(TRAIN.map(() => TRAIN[Math.floor(r() * TRAIN.length)])); });
  const mean = (g: number) => trees.reduce((a, t) => a + predReg(t, g), 0) / trees.length;
  const one = (g: number) => predReg(single, g);
  const mse = (f: (g: number) => number, rows: Row[]) => rows.reduce((a, l) => a + (f(l.gap) - l.days) ** 2, 0) / rows.length;
  return { one, mean, tree: (k: number, g: number) => predReg(trees[k], g), trainOne: mse(one, TRAIN), trainForest: mse(mean, TRAIN), heldOne: mse(one, HELD), heldForest: mse(mean, HELD) };
})();
export const NEW_REG = { gap: 8 };
export const NEW_REG_PRED = { one: REG.one(NEW_REG.gap), forest: REG.mean(NEW_REG.gap), trees: [0, 1, 2, 3, 4].map((k) => REG.tree(k, NEW_REG.gap)) };

/* ---------- a new listing for the forest to classify ---------- */
export const NEW_L = { gap: 3, size: 100 };
export const NEW_SHARE = voteShare(N_MAX, NEW_L.gap, NEW_L.size);

/* ---------- out-of-bag detail per training listing (all 100 trees) ---------- */
export const OOB_ROWS = TRAIN.map((l, i) => {
  const vs = FOREST.filter((t) => t.counts[i] === 0).map((t) => vote1(descend(t.tree, l.gap, l.size)));
  const sold = vs.filter((v) => v === 1).length, pred = vs.length && sold / vs.length > 0.5 ? 1 : 0;
  return { id: l.id, y: l.y, trees: vs.length, sold, ok: vs.length > 0 && pred === l.y };
});
