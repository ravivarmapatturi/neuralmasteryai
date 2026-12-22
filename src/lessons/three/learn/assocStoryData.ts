/**
 * Data and exact computations for the association-rules story lesson (lc-association-rules).
 *  - 20 grocery baskets over 8 items, seeded generator with a few planted habits (breakfast, tea time, staples).
 *  - support / confidence / lift / leverage / conviction, the itemset lattice, a real Apriori (level by level, with the
 *    Apriori-property prune recorded), rule generation, min-support / min-confidence grid, a real FP-tree + FP-Growth
 *    (checked against Apriori), a confounding example and a noise baseline.
 * Every number the lesson prints comes from this file.
 */

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

export const ITEMS = ['bread', 'milk', 'eggs', 'butter', 'tea', 'sugar', 'rice', 'lentils'] as const;
export const NI = ITEMS.length;
export const ABBR = ['BRD', 'MLK', 'EGG', 'BTR', 'TEA', 'SUG', 'RIC', 'LEN'] as const;
export const ICOL = ['#d97706', '#38bdf8', '#facc15', '#fb923c', '#16a34a', '#a78bfa', '#f472b6', '#b45309'] as const;
export type Basket = number[];

/* ---------- the 20 baskets ---------- */
const PROFILES: { w: number; p: Partial<Record<(typeof ITEMS)[number], number>> }[] = [
  { w: 0.30, p: { bread: 0.9, butter: 0.8, milk: 0.7, eggs: 0.5 } },
  { w: 0.24, p: { tea: 0.9, sugar: 0.85, milk: 0.6, bread: 0.15 } },
  { w: 0.22, p: { rice: 0.9, lentils: 0.85, sugar: 0.15, eggs: 0.2 } },
  { w: 0.24, p: { bread: 0.1, milk: 0.5, eggs: 0.1, butter: 0.05, tea: 0.1, sugar: 0.1, rice: 0.1, lentils: 0.1 } },
];
const SEED = 16 * 7919;
export const BASKETS: Basket[] = (() => {
  const r = rng(SEED), out: Basket[] = [];
  while (out.length < 20) {
    let u = r(), k = 0;
    while (k < 3 && u > PROFILES[k].w) { u -= PROFILES[k].w; k++; }
    const s = ITEMS.map((n, i) => (r() < (PROFILES[k].p[n] ?? 0.03) ? i : -1)).filter((i) => i >= 0);
    if (s.length >= 2) out.push(s);
  }
  return out;
})();
export const N = BASKETS.length;
export const TOTAL_TOKENS = BASKETS.reduce((s, b) => s + b.length, 0);
export const AVG_SIZE = TOTAL_TOKENS / N;

/* ---------- counting and the scores ---------- */
export const has = (b: Basket, set: number[]) => set.every((x) => b.includes(x));
export const countIn = (bs: Basket[], set: number[]) => bs.filter((b) => has(b, set)).length;
export const cnt = (set: number[]) => countIn(BASKETS, set);
export const supp = (set: number[]) => cnt(set) / N;
export const nameOf = (set: number[]) => `{${set.map((i) => ITEMS[i]).join(', ')}}`;
export const abbrOf = (set: number[]) => set.map((i) => ABBR[i]).join('+');
export const ITEM_COUNT = ITEMS.map((_, i) => cnt([i]));

export type Scores = { x: number[]; y: number[]; nXY: number; nX: number; nY: number; supp: number; conf: number; lift: number; leverage: number; conviction: number };
export function scoresOf(x: number[], y: number[], bs: Basket[] = BASKETS): Scores {
  const n = bs.length, nXY = countIn(bs, [...x, ...y]), nX = countIn(bs, x), nY = countIn(bs, y);
  const sY = nY / n, conf = nX ? nXY / nX : 0;
  return {
    x, y, nXY, nX, nY, supp: nXY / n, conf, lift: sY ? conf / sY : 0,
    leverage: nXY / n - (nX / n) * sY, conviction: conf >= 1 ? Infinity : (1 - sY) / (1 - conf),
  };
}
export const ruleText = (s: { x: number[]; y: number[] }) => `${nameOf(s.x)} → ${nameOf(s.y)}`;

/* ---------- the itemset lattice ---------- */
const choose = (n: number, k: number) => { let v = 1; for (let i = 1; i <= k; i++) v = (v * (n - k + i)) / i; return Math.round(v); };
export const LATTICE_LEVELS = Array.from({ length: NI }, (_, k) => choose(NI, k + 1));
export const LATTICE_TOTAL = 2 ** NI - 1;
/** 2^1000 - 1 written as a rounded power of ten (computed from log10, not typed in) */
export const BIG_LOG10 = 1000 * Math.log10(2);
export const BIG_EXP = Math.floor(BIG_LOG10), BIG_MANT = 10 ** (BIG_LOG10 - BIG_EXP);
export const BIG_DIGITS = BIG_EXP + 1;
/** all subsets of 8 items, listed in level order for the lattice picture */
export const ALL_SETS: number[][] = (() => {
  const out: number[][] = [];
  for (let m = 1; m < 1 << NI; m++) out.push(ITEMS.map((_, i) => i).filter((i) => m & (1 << i)));
  return out.sort((a, b) => a.length - b.length || a.join().localeCompare(b.join()));
})();
export const SAMPLE_PER_SEC = 1e9; // a very fast scan: a billion itemsets per second
export const BIG_YEARS_EXP = BIG_LOG10 - Math.log10(SAMPLE_PER_SEC * 3600 * 24 * 365.25);

/* ---------- Apriori ---------- */
export type Cand = { set: number[]; status: 'subset-pruned' | 'infrequent' | 'frequent'; count: number; badSubset?: number[] };
export type Level = { k: number; generated: number; subsetPruned: number; counted: number; kept: number; cands: Cand[] };
const key = (s: number[]) => s.join(',');

export function apriori(bs: Basket[], minCount: number): { levels: Level[]; frequent: { set: number[]; count: number }[] } {
  const levels: Level[] = [], frequent: { set: number[]; count: number }[] = [];
  const c1: Cand[] = ITEMS.map((_, i) => { const count = countIn(bs, [i]); return { set: [i], count, status: count >= minCount ? 'frequent' as const : 'infrequent' as const }; });
  levels.push({ k: 1, generated: NI, subsetPruned: 0, counted: NI, kept: c1.filter((c) => c.status === 'frequent').length, cands: c1 });
  let prev = c1.filter((c) => c.status === 'frequent').map((c) => c.set);
  frequent.push(...c1.filter((c) => c.status === 'frequent').map((c) => ({ set: c.set, count: c.count })));
  for (let k = 2; prev.length; k++) {
    const prevKeys = new Set(prev.map(key)), cands: Cand[] = [];
    for (let a = 0; a < prev.length; a++) for (let b = a + 1; b < prev.length; b++) {
      const A = prev[a], B = prev[b];
      if (A.slice(0, k - 2).join() !== B.slice(0, k - 2).join()) continue;
      const set = [...A, B[k - 2]].sort((p, q) => p - q);
      let bad: number[] | undefined;
      for (let drop = 0; drop < set.length && !bad; drop++) { const sub = set.filter((_, i) => i !== drop); if (!prevKeys.has(key(sub))) bad = sub; }
      if (bad) cands.push({ set, status: 'subset-pruned', count: 0, badSubset: bad });
      else { const count = countIn(bs, set); cands.push({ set, status: count >= minCount ? 'frequent' : 'infrequent', count }); }
    }
    if (!cands.length) break;
    const counted = cands.filter((c) => c.status !== 'subset-pruned').length, kept = cands.filter((c) => c.status === 'frequent');
    levels.push({ k, generated: cands.length, subsetPruned: cands.length - counted, counted, kept: kept.length, cands });
    frequent.push(...kept.map((c) => ({ set: c.set, count: c.count })));
    prev = kept.map((c) => c.set);
  }
  return { levels, frequent };
}
export const MIN_COUNT = 4;
export const MIN_SUP = MIN_COUNT / N;
export const MIN_CONF = 0.6;
export const AP = apriori(BASKETS, MIN_COUNT);
export const AP_SCANS = AP.levels.length;
export const AP_COUNTED = AP.levels.reduce((s, l) => s + l.counted, 0);
export const AP_GENERATED = AP.levels.reduce((s, l) => s + l.generated, 0);
/** the first candidate skipped by the Apriori property (shown in the lesson) */
export const SKIPPED = (() => {
  for (const l of AP.levels) { const c = l.cands.find((x) => x.status === 'subset-pruned'); if (c) return { level: l.k, cand: c }; }
  return null;
})();

/* ---------- rules from frequent itemsets ---------- */
export function rulesFrom(frequent: { set: number[]; count: number }[], bs: Basket[], minConf: number): Scores[] {
  const out: Scores[] = [];
  for (const f of frequent) {
    if (f.set.length < 2) continue;
    for (let m = 1; m < (1 << f.set.length) - 1; m++) {
      const x = f.set.filter((_, i) => m & (1 << i)), y = f.set.filter((_, i) => !(m & (1 << i)));
      const s = scoresOf(x, y, bs);
      if (s.conf >= minConf - 1e-12) out.push(s);
    }
  }
  return out.sort((a, b) => b.lift - a.lift || b.conf - a.conf);
}
export const RULES = rulesFrom(AP.frequent, BASKETS, MIN_CONF);
export const ALL_SPLITS = rulesFrom(AP.frequent, BASKETS, 0);
/** frequent itemsets of size >= 2 (the ones rules come from) */
export const MULTI = AP.frequent.filter((f) => f.set.length >= 2);
/** the itemset whose splits we walk through in the rule-generation step: the largest, then highest support */
export const RULE_SET = [...MULTI].sort((a, b) => b.set.length - a.set.length || b.count - a.count)[0];
export const RULE_SPLITS = ALL_SPLITS.filter((s) => s.x.length + s.y.length === RULE_SET.set.length && key([...s.x, ...s.y].sort((p, q) => p - q)) === key(RULE_SET.set));

/* the grid of min support x min confidence */
export const SUP_OPTS = [3, 4, 5, 6] as const; // counts out of 20
export const CONF_OPTS = [0.5, 0.7, 0.9] as const;
export const GRID = SUP_OPTS.map((mc) => {
  const a = apriori(BASKETS, mc);
  return { minCount: mc, itemsets: a.frequent.length, multi: a.frequent.filter((f) => f.set.length >= 2).length, byConf: CONF_OPTS.map((c) => rulesFrom(a.frequent, BASKETS, c).length) };
});

/* ---------- the three scores for chosen rules ---------- */
type Pair = { x: number; y: number; s: Scores };
const singles: Pair[] = [];
for (let x = 0; x < NI; x++) for (let y = 0; y < NI; y++) if (x !== y) { const s = scoresOf([x], [y]); if (s.nXY >= 2) singles.push({ x, y, s }); }
/** support demo itemsets */
export const SUP_SETS: number[][] = [[0, 3], [4, 5], [1, 0, 3], [6, 7]];
/** best-lift rule among single-item pairs with enough evidence */
export const R_GOOD = [...singles].filter((p) => p.s.nXY >= 4).sort((a, b) => b.s.lift - a.s.lift)[0].s;
/** a confident-looking rule whose consequent is popular: highest confidence among rules ending in the most popular item with lift <= 1.15 */
export const POP_ITEM = ITEM_COUNT.indexOf(Math.max(...ITEM_COUNT));
export const R_MISLEAD = (() => {
  const c = singles.filter((p) => p.y === POP_ITEM && p.s.conf >= 0.75).sort((a, b) => a.s.lift - b.s.lift || b.s.conf - a.s.conf);
  return (c[0] ?? singles.filter((p) => p.y === POP_ITEM).sort((a, b) => b.s.conf - a.s.conf)[0]).s;
})();
/** lowest lift with some co-occurrence: items that avoid each other */
export const R_BELOW = [...singles].sort((a, b) => a.s.lift - b.s.lift)[0].s;
/** closest to independence among pairs with enough evidence */
export const R_NEAR = [...singles].filter((p) => p.s.nX >= 4 && p.s.nY >= 4 && p.s.nXY >= 2).sort((a, b) => Math.abs(a.s.lift - 1) - Math.abs(b.s.lift - 1))[0].s;
export const LIFT_RULES: { tag: string; s: Scores }[] = [
  { tag: 'lift above 1', s: R_GOOD },
  { tag: 'popular-item trap', s: R_MISLEAD },
  { tag: 'about 1', s: R_NEAR },
  { tag: 'lift below 1', s: R_BELOW },
];
/** the rules shown in the confidence step, with the base rate of Y next to each */
export const CONF_RULES: Scores[] = [R_GOOD, R_MISLEAD, R_NEAR];

/* ---------- FP-Growth ---------- */
export type FpNode = { id: number; item: number; parent: number; kids: number[]; basketsThrough: number[]; first: number };
const order = (counts: number[]) => ITEMS.map((_, i) => i).filter((i) => counts[i] >= MIN_COUNT).sort((a, b) => counts[b] - counts[a] || a - b);
export const FP_ORDER = order(ITEM_COUNT);
const rank = new Map(FP_ORDER.map((it, i) => [it, i]));
/** each basket re-written with only frequent items, most common first */
export const FP_SORTED: number[][] = BASKETS.map((b) => b.filter((i) => rank.has(i)).sort((a, c) => rank.get(a)! - rank.get(c)!));
export const FP_NODES: FpNode[] = (() => {
  const nodes: FpNode[] = [{ id: 0, item: -1, parent: -1, kids: [], basketsThrough: [], first: -1 }];
  FP_SORTED.forEach((b, bi) => {
    let cur = 0;
    for (const it of b) {
      let nx = nodes[cur].kids.find((k) => nodes[k].item === it);
      if (nx === undefined) { nx = nodes.length; nodes.push({ id: nx, item: it, parent: cur, kids: [], basketsThrough: [], first: bi }); nodes[cur].kids.push(nx); }
      nodes[nx].basketsThrough.push(bi);
      cur = nx;
    }
  });
  return nodes;
})();
export const fpCount = (id: number, upto = N - 1) => FP_NODES[id].basketsThrough.filter((b) => b <= upto).length;
/** nodes created by basket k, and how many nodes were reused (shared prefix) */
export const FP_STEPS = FP_SORTED.map((b, bi) => {
  const created = FP_NODES.filter((n) => n.first === bi).map((n) => n.id);
  return { basket: bi, created, shared: b.length - created.length, len: b.length };
});
export const FP_REAL_NODES = FP_NODES.length - 1;
export const FP_TOKENS = FP_SORTED.reduce((s, b) => s + b.length, 0);
export const pathOf = (id: number): number[] => { const p: number[] = []; for (let c = id; c > 0; c = FP_NODES[c].parent) p.unshift(c); return p; };

type PBase = { items: number[]; count: number }[];
export type Mined = { set: number[]; count: number };
/** mine a conditional pattern base recursively; returns itemsets with their suffix attached */
function mineBase(base: PBase, suffix: number[], out: Mined[], trace?: (s: number[], b: PBase, freq: Map<number, number>) => void) {
  const counts = new Map<number, number>();
  for (const p of base) for (const it of p.items) counts.set(it, (counts.get(it) ?? 0) + p.count);
  const freq = [...counts.entries()].filter(([, c]) => c >= MIN_COUNT);
  trace?.(suffix, base, counts);
  for (const [it, c] of freq) {
    const set = [it, ...suffix].sort((a, b) => a - b);
    out.push({ set, count: c });
    const sub: PBase = base.filter((p) => p.items.includes(it)).map((p) => ({ items: p.items.slice(0, p.items.indexOf(it)).filter((x) => counts.get(x)! >= MIN_COUNT), count: p.count }));
    mineBase(sub, [it, ...suffix], out);
  }
}
/** conditional pattern base of an item: the prefix path above each of its nodes, with that node's count */
export const condBase = (item: number): PBase =>
  FP_NODES.filter((n) => n.item === item).map((n) => ({ items: pathOf(n.id).slice(0, -1).map((id) => FP_NODES[id].item), count: fpCount(n.id), id: n.id } as { items: number[]; count: number })).filter((p) => p.items.length > 0);
export const FP_MINED: Mined[] = (() => {
  const out: Mined[] = [];
  for (const it of FP_ORDER) {
    const base = condBase(it);
    out.push({ set: [it], count: ITEM_COUNT[it] });
    mineBase(base, [it], out);
  }
  return out;
})();
/** per-item mining detail for the pills: base, conditional counts, itemsets found ending in that item */
export const FP_ITEM = FP_ORDER.map((it) => {
  const base = condBase(it), counts = new Map<number, number>();
  for (const p of base) for (const x of p.items) counts.set(x, (counts.get(x) ?? 0) + p.count);
  const found: Mined[] = [];
  mineBase(base, [it], found);
  return { item: it, nodes: FP_NODES.filter((n) => n.item === it).map((n) => n.id), base, counts: [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]), found };
});
const norm = (m: Mined[]) => m.map((x) => `${key(x.set)}:${x.count}`).sort().join('|');
export const FP_MATCHES_APRIORI = norm(FP_MINED) === norm(AP.frequent);
export const FP_SCANS = 2;

/* ---------- pitfalls ---------- */
/** big shops (more items) vs small shops: a hidden third factor */
export const BIG_CUT = 4;
export const BIG = BASKETS.filter((b) => b.length >= BIG_CUT), SMALL = BASKETS.filter((b) => b.length < BIG_CUT);
export type Confound = { x: number; y: number; all: Scores; big: Scores; small: Scores };
/** the pair with the largest overall lift whose lift vanishes (<= 1.05) inside both kinds of shop */
export const CONFOUND: Confound = (() => {
  let best: Confound | null = null;
  for (let x = 0; x < NI; x++) for (let y = 0; y < NI; y++) {
    if (x === y) continue;
    const all = scoresOf([x], [y]), big = scoresOf([x], [y], BIG), small = scoresOf([x], [y], SMALL);
    if (all.lift < 1.2 || big.nX < 2 || big.nY < 2 || small.nX < 2 || small.nY < 2) continue;
    if (Math.max(big.lift, small.lift) > 1.05) continue;
    if (!best || all.lift > best.all.lift) best = { x, y, all, big, small };
  }
  return best!;
})();

/** noise baseline: independent baskets with the same item frequencies, many more rules than people expect */
export const NOISE = (() => {
  const r = rng(4242), bs: Basket[] = [];
  while (bs.length < N) { const b = ITEMS.map((_, i) => (r() < ITEM_COUNT[i] / N ? i : -1)).filter((i) => i >= 0); if (b.length >= 2) bs.push(b); }
  const a = apriori(bs, 2), rules = rulesFrom(a.frequent, bs, 0.5);
  const strong = rules.filter((s) => s.lift >= 1.5);
  return { baskets: bs, itemsets: a.frequent.length, rules: rules.length, strong: strong.length, best: strong[0] ?? rules[0] };
})();
/** the same count on the real baskets at the same (loose) settings, for comparison */
export const REAL_LOOSE = (() => { const a = apriori(BASKETS, 2); const rules = rulesFrom(a.frequent, BASKETS, 0.5); return { rules: rules.length, strong: rules.filter((s) => s.lift >= 1.5).length }; })();
/** rules explosion: every rule at very loose settings */
export const LOOSE = (() => { const a = apriori(BASKETS, 2); return { itemsets: a.frequent.length, rules: rulesFrom(a.frequent, BASKETS, 0).length }; })();
