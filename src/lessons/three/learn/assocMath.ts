/** Ten grocery baskets; Apriori, rule metrics and an FP-tree, all computed. */
export const ITEMS = ['bread', 'milk', 'butter', 'beer', 'chips'];
export const BASKETS: string[][] = [
  ['bread', 'milk', 'butter'],
  ['bread', 'butter'],
  ['milk', 'beer', 'chips'],
  ['bread', 'milk', 'butter', 'chips'],
  ['beer', 'chips'],
  ['bread', 'milk'],
  ['bread', 'butter', 'beer'],
  ['milk', 'butter'],
  ['beer', 'chips', 'milk'],
  ['bread', 'milk', 'butter'],
];
export const N = BASKETS.length;
export const count = (s: string[]) => BASKETS.filter((b) => s.every((i) => b.includes(i))).length;
export const support = (s: string[]) => count(s) / N;
export function rule(x: string[], y: string[]) {
  const sxy = support([...x, ...y]), sx = support(x), sy = support(y);
  return { x, y, support: sxy, confidence: sxy / sx, lift: sxy / (sx * sy), nx: count(x), nxy: count([...x, ...y]) };
}
export const RULES = [rule(['bread'], ['butter']), rule(['beer'], ['chips']), rule(['milk'], ['bread']), rule(['bread', 'milk'], ['butter'])];

export const MINSUP = 3;
export type Level = { sets: { s: string[]; c: number; pruned: 'apriori' | 'support' | null }[] };
/** Apriori: level k candidates from frequent (k-1)-sets; prune by subset check, then by count. */
export function apriori(minsup = MINSUP): Level[] {
  const out: Level[] = [];
  let freq: string[][] = ITEMS.map((i) => [i]);
  out.push({ sets: freq.map((s) => ({ s, c: count(s), pruned: count(s) >= minsup ? null : 'support' })) });
  freq = freq.filter((s) => count(s) >= minsup);
  while (freq.length) {
    const key = (s: string[]) => s.join('|');
    const fk = new Set(freq.map(key));
    const cands = new Map<string, string[]>();
    for (let i = 0; i < freq.length; i++) for (let j = i + 1; j < freq.length; j++) {
      const a = freq[i], b = freq[j];
      if (a.slice(0, -1).join('|') !== b.slice(0, -1).join('|')) continue;
      const c = [...a, b.at(-1)!].sort((p, q) => ITEMS.indexOf(p) - ITEMS.indexOf(q));
      cands.set(key(c), c);
    }
    if (!cands.size) break;
    const lvl: Level = { sets: [] };
    for (const c of cands.values()) {
      const subsOk = c.every((_, k) => fk.has(key(c.filter((__, m) => m !== k))));
      lvl.sets.push({ s: c, c: count(c), pruned: !subsOk ? 'apriori' : count(c) >= MINSUP ? null : 'support' });
    }
    out.push(lvl);
    freq = lvl.sets.filter((x) => !x.pruned).map((x) => x.s);
  }
  return out;
}
export const LEVELS = apriori();
/** naive candidate count: every non-empty subset of 5 items */
export const ALL_SUBSETS = 2 ** ITEMS.length - 1;
export const COUNTED = LEVELS.reduce((s, l) => s + l.sets.filter((x) => x.pruned !== 'apriori').length, 0);

/** FP-tree: items ordered by frequency; each basket is a path. */
export type FPNode = { id: number; item: string; c: number; parent: number; depth: number; kids: number[] };
const order = ITEMS.filter((i) => count([i]) >= MINSUP).sort((a, b) => count([b]) - count([a]) || ITEMS.indexOf(a) - ITEMS.indexOf(b));
export const FP_ORDER = order.map((i) => ({ item: i, c: count([i]) }));
export function fpTree(): { nodes: FPNode[]; steps: number[][] } {
  const nodes: FPNode[] = [{ id: 0, item: 'root', c: 0, parent: -1, depth: 0, kids: [] }];
  const steps: number[][] = [];
  BASKETS.forEach((b) => {
    let cur = 0; const path: number[] = [];
    order.filter((i) => b.includes(i)).forEach((it) => {
      let k = nodes[cur].kids.find((id) => nodes[id].item === it);
      if (k === undefined) { k = nodes.length; nodes.push({ id: k, item: it, c: 0, parent: cur, depth: nodes[cur].depth + 1, kids: [] }); nodes[cur].kids.push(k); }
      nodes[k].c++; path.push(k); cur = k;
    });
    steps.push(nodes.map((n) => n.c));
  });
  return { nodes, steps };
}
export const FP = fpTree();
