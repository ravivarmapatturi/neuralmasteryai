/**
 * Every number in the search-autocomplete lesson.
 * Typed in and labelled where shown (assumed): the made-up query log (nine queries with counts), the traffic figures of the page (10 million users, 5 searches,
 * 8 prefix requests), 8-byte references, 5 million prefix states, the daily counts of two queries and the half-life, the typed prefix of the typo example, the
 * history and blend weight of the personalisation example, the key gaps and the debounce wait, the latency budget, the send times and delays of the three requests,
 * the hash-free shard placement, the denylist and its spare slots, the 20-search sample size and the seed of its shuffle.
 * Computed here: every trie node, count and layout, every top list, merge, walk, scan cost, decayed score, edit-distance table, fuzzy-search visit count,
 * blended score, request count, arrival order, shard load, cache hit rate, reciprocal rank, saved keystroke and byte total. The one shuffle is Fisher-Yates.
 */
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);
export const nt = (v: number) => f3(v).replace(/0+$/, '').replace(/\.$/, '');
export const pc = (v: number, d = 0) => `${f2(v * 100, d)}%`;
export const ci = (v: number) => Math.round(v).toLocaleString('en-US');
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

/* ================= the made-up query log (assumed) ================= */
export const LOG: [string, number][] = [['cat', 50], ['car', 40], ['cart', 30], ['card', 20], ['care', 15], ['camera', 12], ['cap', 8], ['dog', 25], ['dot', 5]];
export const LOG_TOTAL = sum(LOG.map(([, n]) => n));
export const LETTERS = sum(LOG.map(([t]) => t.length));
export const cnt = (t: string) => LOG.find(([q]) => q === t)![1];
const under = (p: string) => LOG.filter(([t]) => t.startsWith(p));
/** the k best completions of a prefix: by count, ties alphabetical */
export const top = (p: string, k: number) => [...under(p)].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, k).map(([t]) => t);
export const TOPS = (p: string, k: number) => top(p, k).map((t) => `${t} ${cnt(t)}`);
export const SUBTOTAL = (p: string) => sum(under(p).map(([, n]) => n));

/* ================= 1. traffic ================= */
export const T1 = { users: 10_000_000, searches: 5, prefixes: 8, coalesced: 3, peakX: 10, day: 86_400 };
export const T1_DAY = T1.users * T1.searches * T1.prefixes;
export const T1_AVG = T1_DAY / T1.day, T1_PEAK = T1_AVG * T1.peakX;
export const T1_DAY3 = T1.users * T1.searches * T1.coalesced, T1_AVG3 = T1_DAY3 / T1.day, T1_PEAK3 = T1_AVG3 * T1.peakX;
export const T1_CUT = 1 - T1_AVG3 / T1_AVG;

/* ================= 2. the trie, built by hand ================= */
export type TNode = { id: number; ch: string; path: string; depth: number; parent: number; kids: number[]; end: number; sub: number; first: number; x: number; y: number };
export const NODES: TNode[] = [{ id: 0, ch: '', path: '', depth: 0, parent: -1, kids: [], end: 0, sub: LOG_TOTAL, first: -1, x: 0, y: 0 }];
/** per query, in log order: new nodes made, nodes reused */
export const INS: { term: string; made: number; reused: number }[] = [];
LOG.forEach(([term, n], qi) => {
  let cur = 0, made = 0;
  for (const ch of term) {
    let nx = NODES[cur].kids.find((k) => NODES[k].ch === ch);
    if (nx === undefined) { nx = NODES.length; NODES.push({ id: nx, ch, path: NODES[cur].path + ch, depth: NODES[cur].depth + 1, parent: cur, kids: [], end: 0, sub: 0, first: qi, x: 0, y: 0 }); NODES[cur].kids.push(nx); made++; }
    cur = nx;
  }
  NODES[cur].end = n;
  INS.push({ term, made, reused: term.length - made });
});
NODES.forEach((nd) => { nd.sub = SUBTOTAL(nd.path); nd.kids.sort((a, b) => (NODES[a].ch < NODES[b].ch ? -1 : 1)); });
let leafNo = 0;
const place = (id: number): void => {
  const nd = NODES[id];
  nd.x = nd.depth;
  if (!nd.kids.length) { nd.y = leafNo++; return; }
  nd.kids.forEach(place);
  nd.y = (NODES[nd.kids[0]].y + NODES[nd.kids[nd.kids.length - 1]].y) / 2;
};
place(0);
export const LEAVES = leafNo;
export const N_NODES = NODES.length;
export const MAX_DEPTH = Math.max(...NODES.map((n) => n.depth));
export const node = (p: string) => NODES.find((n) => n.path === p)!;
/** groups of insertions shown one card row at a time */
export const INS_GROUPS = [['cat'], ['car'], ['cart', 'card', 'care'], ['camera'], ['cap', 'dog', 'dot']];
export const groupOf = (qi: number) => INS_GROUPS.findIndex((g) => g.includes(LOG[qi][0]));
export const groupMade = (g: number) => sum(INS_GROUPS[g].map((t) => INS.find((i) => i.term === t)!.made));
export const BY_DEPTH = Array.from({ length: MAX_DEPTH }, (_, i) => ({ depth: i + 1, nodes: NODES.filter((n) => n.depth === i + 1).length, letters: LOG.filter(([t]) => t.length >= i + 1).length }));

/* ================= 3. prefix lookup ================= */
export const walk = (p: string): number[] | null => {
  let cur = 0; const path = [0];
  for (const ch of p) { const nx = NODES[cur].kids.find((k) => NODES[k].ch === ch); if (nx === undefined) return null; cur = nx; path.push(cur); }
  return path;
};
/** letter comparisons a scan over the whole log makes to find the terms that start with p */
export const scanChars = (p: string) => sum(LOG.map(([t]) => { let c = 0; for (let i = 0; i < p.length; i++) { c++; if (t[i] !== p[i]) break; } return c; }));
export const W3 = { prefix: 'car', bad: 'cxr', scale: 10_000_000 };
export const W3_PATH = walk(W3.prefix)!;
export const W3_HOPS = W3_PATH.length - 1;
export const W3_SCAN = scanChars(W3.prefix);
export const W3_BAD_HOPS = (() => { let h = 0, cur = 0; for (const ch of W3.bad) { const nx = NODES[cur].kids.find((k) => NODES[k].ch === ch); if (nx === undefined) break; cur = nx; h++; } return h; })();
/** nodes below a prefix node, itself included */
export const subNodes = (id: number): number => 1 + sum(NODES[id].kids.map(subNodes));
export const W3_CUSTOM = (p: string) => ({ hops: walk(p)!.length - 1, scan: scanChars(p) });

/* ================= 4. top-k per node ================= */
export const K = 3, SPARE = 2, REF_B = 8;
export const NODE_TOP = (id: number, k = K) => top(NODES[id].path, k);
/** merging the children's top lists (and the node's own query) gives the node's own top list */
export const mergeTop = (id: number, k = K) => {
  const nd = NODES[id], pool: [string, number][] = nd.end ? [[nd.path, nd.end]] : [];
  nd.kids.forEach((c) => NODE_TOP(c, k).forEach((t) => pool.push([t, cnt(t)])));
  return pool.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, k).map(([t]) => t);
};
export const M4 = node('ca').id;
export const M4_KIDS = NODES[M4].kids.map((c) => ({ ch: NODES[c].ch, path: NODES[c].path, list: NODE_TOP(c) }));
export const M4_POOL = M4_KIDS.reduce((s, q) => s + q.list.length, 0);
export const M4_MERGED = mergeTop(M4);
export const M4_OK = NODES.every((nd) => mergeTop(nd.id).join() === NODE_TOP(nd.id).join());
export const M4_SUB_C = subNodes(node('c').id);
export const MEM = { nodes: N_NODES, refs: N_NODES * K, bytes: N_NODES * K * REF_B, states: 5_000_000, k: 10, big: 5_000_000 * 10 * REF_B };
export const MEM_K = [1, 3, 5, 10].map((k) => ({ k, bytes: N_NODES * k * REF_B, big: 5_000_000 * k * REF_B }));

/* ================= 5. recency and decay ================= */
export const D5 = { half: 2, ages: [3, 2, 1, 0], cat: [30, 10, 5, 5], car: [5, 10, 10, 15] };
export const w5 = (age: number, half = D5.half) => 0.5 ** (age / half);
export const wsum = (c: number[], half = D5.half) => sum(c.map((n, i) => n * w5(D5.ages[i], half)));
export const D5_G = w5(1);
export const D5_CAT = wsum(D5.cat), D5_CAR = wsum(D5.car);
export const D5_TERMS = (c: number[]) => c.map((n, i) => n * w5(D5.ages[i]));
export const D5_RUN = (c: number[]) => { const r: number[] = []; let s = 0; c.forEach((n) => { s = s * D5_G + n; r.push(s); }); return r; };
export const D5_RAW = { cat: sum(D5.cat), car: sum(D5.car) };
export const D5_HALVES = [1, 2, 4, 8, 1e9].map((h) => ({ h, cat: wsum(D5.cat, h), car: wsum(D5.car, h) }));

/* ================= 6. typo tolerance ================= */
export const TY = { typed: 'cxr', want: 'car', max: 1 };
export const dpTable = (a: string, b: string) => { const m: number[][] = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))); for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return m; };
export const TY_DP = dpTable(TY.typed, TY.want);
export const TY_DIST = TY_DP[TY.typed.length][TY.want.length];
export const TY_PREFIXES = NODES.filter((n) => n.depth === TY.typed.length).map((n) => ({ p: n.path, d: dpTable(TY.typed, n.path)[TY.typed.length][n.path.length] })).sort((a, b) => a.d - b.d || (a.p < b.p ? -1 : 1));
export const TY_EXACT = walk(TY.typed);
export const TY_FUZZY = (() => {
  let visited = 0; const hit: string[] = [], seen: string[] = [];
  const go = (id: number, row: number[]) => {
    visited++; seen.push(NODES[id].path);
    if (row[row.length - 1] <= TY.max) hit.push(NODES[id].path);
    if (Math.min(...row) > TY.max) return;
    for (const k of NODES[id].kids) { const ch = NODES[k].ch, nr = [row[0] + 1]; for (let j = 1; j < row.length; j++) nr.push(Math.min(nr[j - 1] + 1, row[j] + 1, row[j - 1] + (TY.typed[j - 1] === ch ? 0 : 1))); go(k, nr); }
  };
  go(0, Array.from({ length: TY.typed.length + 1 }, (_, j) => j));
  return { visited, hit, seen };
})();
export const TY_LIST = top(TY_FUZZY.hit[0], K);
export const TY_OK_LIST = top(TY.want, K);

/* ================= 7. personalisation ================= */
export const P7 = { prefix: 'ca', lambda: 0.3, pool: 6, hist: { cart: 6, camera: 3, cat: 1 } as Record<string, number> };
export const P7_POOL = top(P7.prefix, P7.pool);
export const P7_TOT = SUBTOTAL(P7.prefix), P7_HN = sum(Object.values(P7.hist));
export const pg = (t: string) => cnt(t) / P7_TOT, pu = (t: string) => (P7.hist[t] ?? 0) / P7_HN;
export const blend = (t: string, l = P7.lambda) => (1 - l) * pg(t) + l * pu(t);
export const P7_ORDER = [...P7_POOL].sort((a, b) => blend(b) - blend(a));
export const P7_LAMBDAS = [0, 0.1, 0.2, 0.3, 0.5, 1].map((l) => ({ l, order: [...P7_POOL].sort((a, b) => blend(b, l) - blend(a, l)).slice(0, K) }));

/* ================= 8. latency, debounce, order ================= */
export const KEYS = 'camera'.split('');
export const GAPS = [120, 90, 160, 105, 110];
export const KEY_T = KEYS.map((_, i) => sum(GAPS.slice(0, i)));
export const DEB = (wait: number) => KEYS.map((_, i) => ({ i, t: KEY_T[i], fire: i === KEYS.length - 1 || GAPS[i] >= wait, at: KEY_T[i] + wait })).filter((q) => q.fire);
export const DEB_WAITS = [0, 100, 150, 200].map((w) => ({ w, n: DEB(w).length }));
export const D8 = { wait: 150, req: DEB(150) };
export const BUD = { debounce: 100, net: 40, server: 50, render: 10, ui: 200, lookup: 1, filter: 2, queue: 5 };
export const BUD_SUM = BUD.debounce + BUD.net + BUD.server + BUD.render;
export const BUD_REAL = BUD.queue + BUD.lookup + BUD.filter;
export const REPLY = { send: [0, 100, 200], delay: [260, 120, 30], prefix: ['c', 'ca', 'cat'] };
export const REPLY_ARR = REPLY.send.map((s, i) => ({ i, p: REPLY.prefix[i], gen: i + 1, sent: s, arrive: s + REPLY.delay[i] })).sort((a, b) => a.arrive - b.arrive);
export const REPLY_LAST = REPLY_ARR[REPLY_ARR.length - 1].p;
export const REPLY_GEN = (() => { let latest = 0, shown = ''; const log: { p: string; at: number; ok: boolean }[] = []; REPLY_ARR.forEach((r) => { latest = Math.max(...REPLY.send.map((s, i) => (s <= r.arrive ? i + 1 : 0))); const ok = r.gen === latest; if (ok) shown = r.p; log.push({ p: r.p, at: r.arrive, ok }); }); return { shown, log }; })();

/* ================= 9. sharding and cache ================= */
export const REQ_TOT = sum(LOG.map(([t, n]) => n * t.length));
export const SHORT = 2;
export const REQ_SHORT = sum(LOG.map(([t, n]) => n * Math.min(t.length, SHORT)));
const grp = (t: string) => t.slice(0, SHORT + 1);
export const GROUPS = (() => { const m = new Map<string, number>(); LOG.forEach(([t, n]) => m.set(grp(t), (m.get(grp(t)) ?? 0) + n * (t.length - SHORT))); return [...m.entries()].map(([g, load]) => ({ g, load })).sort((a, b) => b.load - a.load || (a.g < b.g ? -1 : 1)); })();
export const LOAD_SHARD = sum(GROUPS.map((q) => q.load));
export const BY_LETTER = (() => { const m = new Map<string, number>(); GROUPS.forEach((q) => m.set(q.g[0], (m.get(q.g[0]) ?? 0) + q.load)); return [...m.entries()].map(([l, load]) => ({ l, load })).sort((a, b) => b.load - a.load); })();
export const PLACED = (() => { const s = [{ load: 0, g: [] as string[] }, { load: 0, g: [] as string[] }]; GROUPS.forEach((q) => { const t = s[0].load <= s[1].load ? s[0] : s[1]; t.load += q.load; t.g.push(q.g); }); return s; })();
export const PREFIX_LOAD = NODES.filter((n) => n.depth > 0).map((n) => ({ p: n.path, load: sum(LOG.filter(([t]) => t.startsWith(n.path)).map(([, c]) => c)) })).sort((a, b) => b.load - a.load || (a.p < b.p ? -1 : 1));
export const HIT = (m: number) => sum(PREFIX_LOAD.slice(0, m).map((q) => q.load)) / REQ_TOT;
export const HIT_M = [1, 2, 4, 6, 8, 12].map((m) => ({ m, hit: HIT(m) }));
export const CACHE_SHORT = NODES.filter((n) => n.depth > 0 && n.depth <= SHORT).length;
export const HIT_SHORT = REQ_SHORT / REQ_TOT;

/* ================= 10. offline evaluation ================= */
const rank = (q: string, p: string, k: number) => top(p, k).indexOf(q) + 1;
export const EV = { k: 3, at: 2, pick: 1, sample: 20, seed: 20240611 };
export const rr = (q: string, k = EV.k, at = EV.at) => { const r = rank(q, q.slice(0, at), k); return r ? 1 / r : 0; };
export const typedAt = (q: string, k = EV.k) => { for (let p = 1; p <= q.length; p++) if (rank(q, q.slice(0, p), k)) return p; return q.length; };
export const savedFor = (q: string, k = EV.k) => Math.max(0, q.length - typedAt(q, k) - EV.pick);
export const MRR = (k = EV.k) => sum(LOG.map(([q, n]) => n * rr(q, k))) / LOG_TOTAL;
export const SAVED = (k = EV.k) => sum(LOG.map(([q, n]) => n * savedFor(q, k)));
export const SAVED_SHARE = (k = EV.k) => SAVED(k) / REQ_TOT;
export const MRR_K = [1, 3, 5, 10].map((k) => ({ k, mrr: MRR(k), saved: SAVED_SHARE(k) }));
const rng = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Fisher-Yates shuffle with a seeded generator (in place) */
export function shuffle<T>(a: T[], r: () => number): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const EXPANDED = LOG.flatMap(([t, n]) => Array.from({ length: n }, () => t));
export const SAMPLE = shuffle([...EXPANDED], rng(EV.seed)).slice(0, EV.sample);
export const SAMPLE_MRR = sum(SAMPLE.map((q) => rr(q))) / SAMPLE.length;
export const SAMPLE_SAVED = sum(SAMPLE.map((q) => savedFor(q)));
export const SAMPLE_TYPED = sum(SAMPLE.map((q) => q.length));
export const HAND5 = SAMPLE.slice(0, 5).map((q) => ({ q, rr: rr(q), typed: typedAt(q), saved: savedFor(q) }));
export const HAND5_MRR = sum(HAND5.map((h) => h.rr)) / 5;
export const EV_ROWS = LOG.map(([q, n]) => ({ q, n, rr: rr(q), typed: typedAt(q), saved: savedFor(q) }));

/* ================= 11. safety filtering ================= */
export const SF = { block: 'car', rebuildS: 3600, denyS: 60 };
export const shown = (p: string, stored: number, filter = true) => top(p, stored).filter((t) => !filter || t !== SF.block).slice(0, K);
export const SF_NODES = NODES.filter((n) => n.depth > 0);
export const SF_HIT = SF_NODES.filter((n) => top(n.path, K).includes(SF.block)).map((n) => n.path);
export const SF_SHORT = (stored: number) => SF_NODES.filter((n) => shown(n.path, stored).length < Math.min(K, under(n.path).length - (n.path.startsWith(SF.block) ? 1 : 0))).map((n) => n.path);
export const SF_BIG_SPARE = 5_000_000 * SPARE * REF_B;
export const SF_MEM = { plain: N_NODES * K * REF_B, spare: N_NODES * (K + SPARE) * REF_B };

/* ================= 12. one request, end to end ================= */
export const E12 = { typed: 'car', shard: PLACED.findIndex((s) => s.g.includes('car')) };
export const E12_LIST = top('car', K + SPARE);
export const E12_SHOWN = shown('car', K + SPARE);

/* ================= requests by prefix length ================= */
export const BY_LEN = Array.from({ length: Math.max(...LOG.map(([t]) => t.length)) }, (_, i) => ({ len: i + 1, req: sum(LOG.filter(([t]) => t.length >= i + 1).map(([, n]) => n)) }));
/** letter checks a scan makes for the prefix "car", one per query */
export const W3_PER = LOG.map(([t]) => { let c = 0; for (let i = 0; i < W3.prefix.length; i++) { c++; if (t[i] !== W3.prefix[i]) break; } return { t, c }; });
