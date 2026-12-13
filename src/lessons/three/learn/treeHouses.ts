/**
 * Decision tree (CART, Gini) on the house listings of logisticHouses.ts: features price gap and size, label sold within 30 days.
 * A tiny exact implementation, so every count, impurity and accuracy in the lesson is computed, not typed.
 */
import { LISTINGS, TEST, TRAIN, VAL, type Listing } from './logisticHouses';

export type Feat = 'gap' | 'size';
export const FEAT_NAME: Record<Feat, string> = { gap: 'price gap', size: 'size' };
export const unit = (f: Feat) => (f === 'gap' ? ' L' : ' m²');

export const gini = (ls: Listing[]) => { if (!ls.length) return 0; const p = ls.filter((l) => l.fast).length / ls.length; return 1 - p * p - (1 - p) * (1 - p); };
export const weighted = (a: Listing[], b: Listing[]) => (a.length * gini(a) + b.length * gini(b)) / (a.length + b.length);

/** every midpoint threshold for a feature, with the weighted Gini of the split it makes */
export function candidates(ls: Listing[], f: Feat) {
  const vs = [...new Set(ls.map((l) => l[f]))].sort((a, b) => a - b);
  return vs.slice(1).map((v, i) => {
    const th = (vs[i] + v) / 2, left = ls.filter((l) => l[f] <= th), right = ls.filter((l) => l[f] > th);
    return { f, th, left, right, g: weighted(left, right) };
  });
}

export interface Node { id: string; depth: number; rows: Listing[]; gini: number; fast: number; slow: number; pred: 0 | 1; split?: { f: Feat; th: number; gain: number }; left?: Node; right?: Node }

export function grow(rows: Listing[], maxDepth: number, depth = 0, id = 'r', feats: () => Feat[] = () => ['gap', 'size']): Node {
  const fast = rows.filter((l) => l.fast).length;
  const node: Node = { id, depth, rows, gini: gini(rows), fast, slow: rows.length - fast, pred: fast * 2 >= rows.length ? 1 : 0 };
  if (depth >= maxDepth || node.gini === 0 || rows.length < 2) return node;
  const best = feats().flatMap((f) => candidates(rows, f)).sort((a, b) => a.g - b.g)[0];
  if (!best || best.g >= node.gini - 1e-12) return node;
  node.split = { f: best.f, th: best.th, gain: node.gini - best.g };
  node.left = grow(best.left, maxDepth, depth + 1, id + 'L', feats);
  node.right = grow(best.right, maxDepth, depth + 1, id + 'R', feats);
  return node;
}

export const predictTree = (n: Node, l: Listing): 0 | 1 => (!n.split ? n.pred : l[n.split.f] <= n.split.th ? predictTree(n.left!, l) : predictTree(n.right!, l));
export const accuracy = (n: Node, ls: Listing[]) => ls.filter((l) => predictTree(n, l) === l.fast).length / ls.length;
export const nodes = (n: Node): Node[] => [n, ...(n.left ? nodes(n.left) : []), ...(n.right ? nodes(n.right) : [])];
export const leaves = (n: Node) => nodes(n).filter((x) => !x.split);

export const DEPTHS = [1, 2, 3] as const;
export const TREES = DEPTHS.map((d) => { const t = grow(TRAIN, d); return { d, tree: t, leaves: leaves(t).length, train: accuracy(t, TRAIN), val: accuracy(t, VAL), test: accuracy(t, TEST) }; });
export const ROOT = grow(TRAIN, 0);
export const ROOT_CANDS = candidates(TRAIN, 'gap');
export const BEST_ROOT = [...ROOT_CANDS, ...candidates(TRAIN, 'size')].sort((a, b) => a.g - b.g)[0];
export const TREE2 = TREES[1].tree;
export const ALL_LISTINGS = LISTINGS;
