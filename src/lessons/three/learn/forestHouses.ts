/**
 * Random forest on the agency's full record: 200 listings generated (seeded) by the same rule as the 20-house example
 * (overpriced houses sell slower; very large houses a bit slower, small ones a bit faster), split 140 / 30 / 30.
 * Bootstrap samples, one random feature per split, deep trees, majority vote. Every number in the lesson comes from here.
 */
import type { Listing } from './logisticHouses';
import { accuracy, grow, leaves, predictTree, type Feat, type Node } from './treeHouses';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const sig = (z: number) => 1 / (1 + Math.exp(-z));
const g = rng(2026);
export const BIG: Listing[] = Array.from({ length: 200 }, (_, i) => {
  const size = Math.round(50 + g() * 150), gap = Math.round((-10 + g() * 20) * 2) / 2;
  const p = sig(-0.45 * gap + (size > 160 ? -1.2 : 0) + (size < 70 ? 0.8 : 0));
  return { id: i + 1, size, gap, ask: 0, fast: g() < p ? 1 : 0 };
});
export const BTRAIN = BIG.slice(0, 140), BVAL = BIG.slice(140, 170), BTEST = BIG.slice(170);

export const DEEP_DEPTH = 10;
export const SINGLE = (() => { const t = grow(BTRAIN, DEEP_DEPTH); return { tree: t, leaves: leaves(t).length, train: accuracy(t, BTRAIN), val: accuracy(t, BVAL), test: accuracy(t, BTEST) }; })();

export interface Member { k: number; idx: number[]; oob: number[]; tree: Node; unique: number }
export const N_TREES = 50;
const r = rng(9);
export const FOREST: Member[] = Array.from({ length: N_TREES }, (_, k) => {
  const idx = Array.from({ length: BTRAIN.length }, () => Math.floor(r() * BTRAIN.length));
  const seen = new Set(idx);
  const oob = BTRAIN.map((_, i) => i).filter((i) => !seen.has(i));
  const tree = grow(idx.map((i) => BTRAIN[i]), DEEP_DEPTH, 0, 'r', (): Feat[] => [r() < 0.5 ? 'gap' : 'size']);
  return { k, idx, oob, tree, unique: seen.size };
});

export const votes = (l: Listing, n = N_TREES) => FOREST.slice(0, n).reduce((s, m) => s + predictTree(m.tree, l), 0);
export const predictForest = (l: Listing, n = N_TREES): 0 | 1 => (votes(l, n) * 2 > n ? 1 : 0);
export const forestAcc = (ls: Listing[], n = N_TREES) => ls.filter((l) => predictForest(l, n) === l.fast).length / ls.length;

export const SIZES = [1, 5, 25, 50] as const;
export const BY_SIZE = SIZES.map((n) => ({ n, train: forestAcc(BTRAIN, n), val: forestAcc(BVAL, n), test: forestAcc(BTEST, n) }));
/** each tree alone on the validation houses: how much single trees disagree */
export const SOLO = FOREST.map((m) => accuracy(m.tree, BVAL));
export const uniqueShare = FOREST.reduce((s, m) => s + m.unique, 0) / (N_TREES * BTRAIN.length);

/** out-of-bag accuracy: each training house is judged only by the trees whose bootstrap sample left it out */
export const OOB = (() => {
  let right = 0, n = 0;
  BTRAIN.forEach((l, i) => {
    const ms = FOREST.filter((m) => m.oob.includes(i)); if (!ms.length) return;
    const v = ms.reduce((s, m) => s + predictTree(m.tree, l), 0); n++;
    if ((v * 2 > ms.length ? 1 : 0) === l.fast) right++;
  });
  return { acc: right / n, n };
})();
