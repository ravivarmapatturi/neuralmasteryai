/**
 * Data and exact computations for the decision-tree story lesson (lc-decision-tree).
 *  - 24 customers: app logins per week and open support tickets -> renewed the subscription (1) or left (0).
 *    Seeded generator; a simple box-shaped rule plus a few flipped labels (real data is noisy); 16 train / 4 val / 4 test.
 *  - A real CART builder (Gini or entropy, exhaustive threshold search, depth / leaf limits),
 *    cost-complexity pruning (weakest link), impurity-based feature importance, and a small regression tree.
 */
import { LTEST, LTRAIN, LVAL } from './linregData';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

export type Cust = { id: number; logins: number; tickets: number; y: 0 | 1; part: 'train' | 'val' | 'test' };
export const FEAT = ['logins per week', 'support tickets'] as const;
export const FSHORT = ['logins', 'tickets'] as const;
export const XR: [number, number] = [0, 10], YR: [number, number] = [0, 8];
const val = (c: { logins: number; tickets: number }, f: 0 | 1) => (f === 0 ? c.logins : c.tickets);

/* ---------- the 24 customers ---------- */
const rule = (lo: number, tk: number) => (lo >= 4.5 ? tk <= 3.5 : lo >= 2.5 && tk <= 1.5);
const SEED = 52;
export const CUST: Cust[] = (() => {
  const r = rng(SEED), out: Omit<Cust, 'id' | 'part'>[] = [];
  while (out.length < 24) {
    const logins = Math.round(r() * 100) / 10, tickets = Math.floor(r() * 9);
    let y: 0 | 1 = rule(logins, tickets) ? 1 : 0;
    if (r() < 0.07) y = (1 - y) as 0 | 1;
    if (out.some((o) => o.logins === logins && o.tickets === tickets)) continue;
    out.push({ logins, tickets, y });
  }
  return out.map((c, i) => ({ ...c, id: i, part: ([2, 7].includes(i % 12) ? 'val' : [4, 11].includes(i % 12) ? 'test' : 'train') as Cust['part'] }));
})();
export const TRAIN = CUST.filter((c) => c.part === 'train');
export const VAL = CUST.filter((c) => c.part === 'val');
export const TEST = CUST.filter((c) => c.part === 'test');

/* ---------- impurity ---------- */
export const gini = (c: [number, number]) => { const n = c[0] + c[1]; if (!n) return 0; const p = c[1] / n; return 1 - p * p - (1 - p) ** 2; };
export const entropy = (c: [number, number]) => { const n = c[0] + c[1]; if (!n) return 0; return [c[0], c[1]].reduce((s, k) => (k ? s - (k / n) * Math.log2(k / n) : s), 0); };
export type Crit = 'gini' | 'entropy';
const imp = (c: [number, number], crit: Crit) => (crit === 'gini' ? gini(c) : entropy(c));
const counts = (ls: Cust[]): [number, number] => [ls.filter((l) => l.y === 0).length, ls.filter((l) => l.y === 1).length];

/* ---------- CART ---------- */
export type Node = {
  id: number; depth: number; n: number; c: [number, number]; gini: number; ent: number; pred: 0 | 1;
  feat?: 0 | 1; th?: number; gain?: number; left?: Node; right?: Node;
  box: { x0: number; x1: number; y0: number; y1: number };
  idx: number[];
};
export type Cand = { th: number; nl: number; nr: number; cl: [number, number]; cr: [number, number]; wGini: number; wEnt: number; gainGini: number; gainEnt: number };
/** every candidate threshold on one feature: halfway between neighbouring distinct values */
export function candidates(ls: Cust[], f: 0 | 1): Cand[] {
  const vs = [...new Set(ls.map((l) => val(l, f)))].sort((a, b) => a - b), out: Cand[] = [];
  const pg = gini(counts(ls)), pe = entropy(counts(ls));
  for (let i = 0; i + 1 < vs.length; i++) {
    const th = Math.round(((vs[i] + vs[i + 1]) / 2) * 1000) / 1000, L = ls.filter((l) => val(l, f) <= th), R = ls.filter((l) => val(l, f) > th);
    const cl = counts(L), cr = counts(R), n = ls.length;
    const wGini = (L.length * gini(cl) + R.length * gini(cr)) / n, wEnt = (L.length * entropy(cl) + R.length * entropy(cr)) / n;
    out.push({ th, nl: L.length, nr: R.length, cl, cr, wGini, wEnt, gainGini: pg - wGini, gainEnt: pe - wEnt });
  }
  return out;
}
export type Opts = { maxDepth?: number; crit?: Crit; minLeaf?: number };
export function buildTree(ls: Cust[], o: Opts = {}): Node {
  const { maxDepth = Infinity, crit = 'gini', minLeaf = 1 } = o;
  let nid = 0;
  const grow = (sub: Cust[], depth: number, box: Node['box']): Node => {
    const c = counts(sub);
    const node: Node = { id: nid++, depth, n: sub.length, c, gini: gini(c), ent: entropy(c), pred: c[1] > c[0] ? 1 : 0, box, idx: sub.map((s) => s.id) };
    if (depth >= maxDepth || imp(c, crit) < 1e-12 || sub.length < 2 * minLeaf) return node;
    let best: { f: 0 | 1; cd: Cand; w: number } | null = null;
    for (const f of [0, 1] as const) {
      for (const cd of candidates(sub, f)) {
        if (cd.nl < minLeaf || cd.nr < minLeaf) continue;
        const w = crit === 'gini' ? cd.wGini : cd.wEnt;
        if (!best || w < best.w - 1e-12) best = { f, cd, w };
      }
    }
    if (!best || imp(c, crit) - best.w < 1e-12) return node;
    const { f, cd } = best;
    node.feat = f; node.th = cd.th; node.gain = imp(c, crit) - best.w;
    const bl = { ...box }, br = { ...box };
    if (f === 0) { bl.x1 = cd.th; br.x0 = cd.th; } else { bl.y1 = cd.th; br.y0 = cd.th; }
    node.left = grow(sub.filter((l) => val(l, f) <= cd.th), depth + 1, bl);
    node.right = grow(sub.filter((l) => val(l, f) > cd.th), depth + 1, br);
    return node;
  };
  return grow(ls, 0, { x0: XR[0], x1: XR[1], y0: YR[0], y1: YR[1] });
}
/** `stop` = ids of internal nodes treated as leaves (pruning) */
export function walk(t: Node, x: { logins: number; tickets: number }, stop?: Set<number>): Node[] {
  const path = [t];
  let n = t;
  while (n.left && n.right && !(stop && stop.has(n.id))) { n = val(x, n.feat!) <= n.th! ? n.left : n.right; path.push(n); }
  return path;
}
export const predict = (t: Node, x: { logins: number; tickets: number }, stop?: Set<number>) => { const p = walk(t, x, stop); return p[p.length - 1].pred; };
export const accuracy = (t: Node, ls: Cust[], stop?: Set<number>) => ls.filter((l) => predict(t, l, stop) === l.y).length / ls.length;
export function allNodes(t: Node, stop?: Set<number>): Node[] {
  const out: Node[] = [], q = [t];
  while (q.length) { const n = q.shift()!; out.push(n); if (n.left && n.right && !(stop && stop.has(n.id))) q.push(n.left, n.right); }
  return out; // breadth-first: the order the tree grows level by level
}
export const leavesOf = (t: Node, stop?: Set<number>) => allNodes(t, stop).filter((n) => !n.left || !n.right || (stop && stop.has(n.id)));
export const depthOf = (t: Node, stop?: Set<number>) => Math.max(...allNodes(t, stop).map((n) => n.depth));

/* ---------- the story tree, the root, the threshold scans ---------- */
export const ROOT = { c: counts(TRAIN), gini: gini(counts(TRAIN)), ent: entropy(counts(TRAIN)), n: TRAIN.length };
export const SCAN = ([0, 1] as const).map((f) => candidates(TRAIN, f));
export const BEST_SCAN = SCAN.map((cs) => cs.reduce((b, c) => (c.wGini < b.wGini - 1e-12 ? c : b)));
const FULL = buildTree(TRAIN);
export const BEST_FEAT: 0 | 1 = FULL.feat!;
export const BEST = BEST_SCAN[BEST_FEAT];
/** the story grows the tree until every leaf is pure (or cannot be split further) */
export const STORY = FULL;
export const STORY_NODES = allNodes(STORY);

/* ---------- depth knob ---------- */
export const DEPTHS = [1, 2, 3, 0] as const; // 0 = grow fully
export const DEPTH_TREES = DEPTHS.map((d) => {
  const t = d ? buildTree(TRAIN, { maxDepth: d }) : FULL;
  return { d, label: d ? String(d) : 'full', tree: t, depth: depthOf(t), leaves: leavesOf(t).length, train: accuracy(t, TRAIN), val: accuracy(t, VAL), test: accuracy(t, TEST) };
});
export const FULL_INFO = DEPTH_TREES[3];
/** best validation accuracy; ties go to the simpler (shallower) tree */
export const CHOSEN = DEPTH_TREES.reduce((b, d) => (d.val > b.val + 1e-12 ? d : b));
export const MIN_LEAF = buildTree(TRAIN, { minLeaf: 3 });
export const MIN_LEAF_INFO = { leaves: leavesOf(MIN_LEAF).length, depth: depthOf(MIN_LEAF), train: accuracy(MIN_LEAF, TRAIN), val: accuracy(MIN_LEAF, VAL), test: accuracy(MIN_LEAF, TEST) };
export const ENTROPY_TREE = buildTree(TRAIN, { crit: 'entropy' });
export const ENTROPY_SAME = (() => {
  const a = allNodes(FULL), b = allNodes(ENTROPY_TREE);
  return a.length === b.length && a.every((n, i) => n.feat === b[i].feat && n.th === b[i].th);
})();

/* ---------- cost-complexity pruning (weakest link) ---------- */
const miss = (n: Node) => (n.n - Math.max(n.c[0], n.c[1])) / TRAIN.length; // training error share if this node were a leaf
export type Prune = { alpha: number; stop: Set<number>; leaves: number; train: number; val: number; test: number };
export const PRUNE: Prune[] = (() => {
  const seq: Prune[] = [];
  const stop = new Set<number>();
  const snap = (alpha: number) => seq.push({ alpha, stop: new Set(stop), leaves: leavesOf(FULL, stop).length, train: accuracy(FULL, TRAIN, stop), val: accuracy(FULL, VAL, stop), test: accuracy(FULL, TEST, stop) });
  snap(0);
  for (;;) {
    const internals = allNodes(FULL, stop).filter((n) => n.left && !stop.has(n.id));
    if (!internals.length) break;
    const gOf = (n: Node) => { const lv = leavesOf(n, stop); return (miss(n) - lv.reduce((s, l) => s + miss(l), 0)) / (lv.length - 1); };
    const gs = internals.map((n) => ({ n, g: gOf(n) })), gm = Math.min(...gs.map((x) => x.g));
    gs.filter((x) => Math.abs(x.g - gm) < 1e-12).forEach((x) => stop.add(x.n.id));
    // a collapsed node inside a collapsed ancestor no longer matters; keep the set as is (walk stops at the first one)
    snap(Math.max(gm, 0));
  }
  return seq.filter((s, i) => i === 0 || s.leaves !== seq[i - 1].leaves);
})();
/** four pills: the full tree and three progressively smaller trees */
export const PRUNE_PICK: Prune[] = (() => {
  const k = PRUNE.length;
  const ids = [...new Set([0, Math.round((k - 1) / 3), Math.round((2 * (k - 1)) / 3), k - 1])];
  return ids.map((i) => PRUNE[i]);
})();
export const PRUNE_BEST = PRUNE.reduce((b, p) => (p.val > b.val + 1e-12 ? p : b));

/* ---------- predicting a new customer ---------- */
export const NEW_C = { logins: 6.3, tickets: 2 };
export const NEW_PATH = walk(CHOSEN.tree, NEW_C);
export const NEW_PRED = NEW_PATH[NEW_PATH.length - 1];

/* ---------- feature importance (impurity decrease, weighted by node size) ---------- */
export const nodeDecrease = (n: Node) => (n.left && n.right ? (n.n * n.gini - n.left.n * n.left.gini - n.right.n * n.right.gini) / TRAIN.length : 0);
export const IMPORTANCE = (() => {
  const raw = [0, 0];
  for (const n of allNodes(FULL)) if (n.left && n.right) raw[n.feat!] += (n.n * n.gini - n.left.n * n.left.gini - n.right.n * n.right.gini) / TRAIN.length;
  const tot = raw[0] + raw[1];
  return { raw, share: [raw[0] / tot, raw[1] / tot], rootShare: (FULL.n * FULL.gini - FULL.left!.n * FULL.left!.gini - FULL.right!.n * FULL.right!.gini) / TRAIN.length / tot };
})();

/* ---------- instability: drop one training customer, the tree changes ---------- */
export const STAB = (() => {
  const sig = (t: Node) => `${t.feat}:${t.th}`;
  const rootSig = sig(FULL);
  const loo = TRAIN.map((c) => ({ c, tree: buildTree(TRAIN.filter((x) => x.id !== c.id), { maxDepth: 2 }) }));
  const base = buildTree(TRAIN, { maxDepth: 2 });
  const changed = loo.filter((x) => sig(x.tree) !== sig(buildTree(TRAIN, { maxDepth: 2 })));
  const regionsDiffer = loo.filter((x) => leavesOf(x.tree).map((l) => JSON.stringify(l.box)).join() !== leavesOf(base).map((l) => JSON.stringify(l.box)).join());
  const pick = (changed[0] ?? regionsDiffer[0] ?? loo[0]);
  return { rootSig, base, removed: pick.c, other: pick.tree, rootChanged: changed.length, anyChanged: regionsDiffer.length, n: TRAIN.length };
})();

/* ---------- regression tree: variance reduction, leaf = mean ---------- */
export type RLeaf = { lo: number; hi: number; mean: number; n: number };
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const sse = (a: number[]) => { const m = mean(a); return a.reduce((s, v) => s + (v - m) ** 2, 0); };
export type RNode = { lo: number; hi: number; n: number; mean: number; mse: number; th?: number; l?: RNode; r?: RNode };
function growReg(pts: { size: number; price: number }[], depth: number, maxDepth: number, lo: number, hi: number): RNode {
  const ys = pts.map((p) => p.price), node: RNode = { lo, hi, n: pts.length, mean: mean(ys), mse: sse(ys) / pts.length };
  if (depth >= maxDepth || pts.length < 2 || node.mse < 1e-12) return node;
  const vs = [...new Set(pts.map((p) => p.size))].sort((a, b) => a - b);
  let best: { th: number; w: number } | null = null;
  for (let i = 0; i + 1 < vs.length; i++) {
    const th = (vs[i] + vs[i + 1]) / 2;
    const w = (sse(pts.filter((p) => p.size <= th).map((p) => p.price)) + sse(pts.filter((p) => p.size > th).map((p) => p.price))) / pts.length;
    if (!best || w < best.w - 1e-12) best = { th, w };
  }
  if (!best || node.mse - best.w < 1e-12) return node;
  node.th = best.th;
  node.l = growReg(pts.filter((p) => p.size <= best!.th), depth + 1, maxDepth, lo, best.th);
  node.r = growReg(pts.filter((p) => p.size > best!.th), depth + 1, maxDepth, best.th, hi);
  return node;
}
export const regLeaves = (t: RNode): RNode[] => (t.l && t.r ? [...regLeaves(t.l), ...regLeaves(t.r)] : [t]);
export const regPredict = (t: RNode, size: number): number => (t.l && t.r ? regPredict(size <= t.th! ? t.l : t.r, size) : t.mean);
const regMse = (t: RNode, hs: { size: number; price: number }[]) => mean(hs.map((h) => (regPredict(t, h.size) - h.price) ** 2));
export const REG_RANGE = { lo: 40, hi: 190 };
export const REG_ROOT = { n: LTRAIN.length, mean: mean(LTRAIN.map((h) => h.price)), mse: sse(LTRAIN.map((h) => h.price)) / LTRAIN.length };
export const REG_SCAN = (() => {
  const vs = [...new Set(LTRAIN.map((p) => p.size))].sort((a, b) => a - b), out: { th: number; w: number; nl: number; nr: number }[] = [];
  for (let i = 0; i + 1 < vs.length; i++) {
    const th = (vs[i] + vs[i + 1]) / 2, L = LTRAIN.filter((p) => p.size <= th), R = LTRAIN.filter((p) => p.size > th);
    out.push({ th, nl: L.length, nr: R.length, w: (sse(L.map((p) => p.price)) + sse(R.map((p) => p.price))) / LTRAIN.length });
  }
  return out;
})();
export const REG_BEST = REG_SCAN.reduce((b, c) => (c.w < b.w - 1e-12 ? c : b));
export const REG_DEPTHS = [1, 2, 3, 0].map((d) => {
  const t = growReg(LTRAIN, 0, d || Infinity, REG_RANGE.lo, REG_RANGE.hi);
  return { d, label: d ? String(d) : 'full', tree: t, leaves: regLeaves(t), train: regMse(t, LTRAIN), val: regMse(t, LVAL), test: regMse(t, LTEST) };
});
export const REG_NEW = { size: 120, pred: regPredict(REG_DEPTHS[1].tree, 120) };

/* ---------- plain-text helpers for the lesson ---------- */
export const rule2 = (n: Node) => `${FSHORT[n.feat!]} ≤ ${n.th}`;
