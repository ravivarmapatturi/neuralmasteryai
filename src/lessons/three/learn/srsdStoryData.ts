/**
 * Search + recommendation system design story data. Everything is arithmetic, computed here; no browser imports.
 * Every requirement, per-item size, per-stage cost, rate and rule below is an ASSUMPTION chosen for the example (the lesson labels them).
 * What is derived (QPS, bytes, shard counts, hit rates, sample sizes, availability) is computed from those assumptions.
 */
export const nz = (v: number, d = 2) => {
  const t = (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d);
  return (t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t).replace('-', '−');
};
/** whole number with thousands separators */
export const c = (v: number) => Math.round(v).toLocaleString('en-US');
/** bytes to GB (decimal), MB */
export const gb = (b: number, d = 2) => nz(b / 1e9, d);
export const mb = (b: number, d = 1) => nz(b / 1e6, d);
export const pct = (v: number, d = 1) => `${nz(v * 100, d)}%`;

/* ---------- 1. requirements ---------- */
export const REQ = { dau: 10_000_000, perUser: 10, peakX: 3, sloMs: 150, items: 20_000_000, users: 100_000_000, shown: 20, searchShare: 0.6, freshS: 60, avail: 0.999 };
export const REQ_DAY = REQ.dau * REQ.perUser;
export const SEC_DAY = 24 * 3600;
export const QPS_AVG = REQ_DAY / SEC_DAY;
export const QPS_PEAK = QPS_AVG * REQ.peakX;
export const QPS_PLAN = Math.ceil(QPS_PEAK / 100) * 100;
export const PLAN_SEARCH = QPS_PLAN * REQ.searchShare;
export const PLAN_FEED = QPS_PLAN - PLAN_SEARCH;
export const QPS_SEARCH_AVG = QPS_AVG * REQ.searchShare;

/* ---------- 2. capacity: bytes ---------- */
export const SZ = { terms: 120, postingB: 6, docB: 2000, dim: 64, floatB: 4, links: 32, linkB: 4, itemFeat: 40, userFeat: 30 };
export const ONE = {
  postings: SZ.terms * SZ.postingB,
  emb: SZ.dim * SZ.floatB,
  embQ: SZ.dim,
  graph: SZ.links * SZ.linkB,
  feat: SZ.itemFeat * 4,
};
export const STORE = {
  index: REQ.items * ONE.postings,
  docs: REQ.items * SZ.docB,
  emb: REQ.items * ONE.emb,
  embQ: REQ.items * ONE.embQ,
  graph: REQ.items * ONE.graph,
  itemFeat: REQ.items * ONE.feat,
  userFeat: REQ.users * SZ.userFeat * 4,
  userEmb: REQ.users * ONE.emb,
};
export const HOT = STORE.index + STORE.emb + STORE.graph;
export const HOT_Q = STORE.index + STORE.embQ + STORE.graph;

/* ---------- 3. capacity: machines ---------- */
export const NODE = { ramB: 6e9, cores: 16, util: 0.6, shardMs: 4 };
export const SHARDS = Math.ceil(HOT / NODE.ramB);
export const SHARD_B = HOT / SHARDS;
export const NODE_QPS = (NODE.cores * NODE.util) / (NODE.shardMs / 1000);
export const SHARD_Q = QPS_PLAN * SHARDS;
export const REPL_MIN = Math.ceil(QPS_PLAN / NODE_QPS);
export const REPL = REPL_MIN + 1;
export const IDX_NODES = SHARDS * REPL;
export const RANK_MS = 0.02;

/* ---------- 4. the funnel ---------- */
export const SRC = [{ k: 'BM25', n: 1000 }, { k: 'ANN', n: 600 }, { k: 'Co-visit', n: 300 }];
export const OVL = { ba: 120, bc: 40, ac: 90, abc: 10 };
export const SUM_SRC = SRC.reduce((a, s) => a + s.n, 0);
export const UNION = SUM_SRC - OVL.ba - OVL.bc - OVL.ac + OVL.abc;
export const ONLY = { b: SRC[0].n - OVL.ba - OVL.bc + OVL.abc, a: SRC[1].n - OVL.ba - OVL.ac + OVL.abc, c: SRC[2].n - OVL.bc - OVL.ac + OVL.abc, ba: OVL.ba - OVL.abc, bc: OVL.bc - OVL.abc, ac: OVL.ac - OVL.abc, abc: OVL.abc };
export const TOP = 100;
export const SHOWN = REQ.shown;
export const RANK_CORES = (QPS_PLAN * UNION * RANK_MS) / 1000;
export const RANK_NODES = Math.ceil(RANK_CORES / NODE.util / NODE.cores);
export const RANK_MS_ALL = UNION * RANK_MS;

export type Cand = { id: string; cat: string; s: number; oos?: boolean };
export const CANDS: Cand[] = [
  { id: 'A', cat: 'shoe', s: 0.91 }, { id: 'B', cat: 'shoe', s: 0.88 }, { id: 'C', cat: 'shoe', s: 0.85 }, { id: 'D', cat: 'bag', s: 0.8, oos: true },
  { id: 'E', cat: 'shoe', s: 0.78 }, { id: 'F', cat: 'hat', s: 0.74 }, { id: 'G', cat: 'bag', s: 0.7 }, { id: 'H', cat: 'hat', s: 0.69 },
];
export const MAXCAT = 2, TOPN = 5;
/** greedy re-rank: drop out-of-stock; at most MAXCAT of a category in the first TOPN; skipped ones go below */
export const RERANK = (() => {
  const live = CANDS.filter((x) => !x.oos), cnt: Record<string, number> = {}, top: Cand[] = [], later: Cand[] = [];
  const log: { id: string; act: string }[] = [];
  CANDS.forEach((x) => { if (x.oos) log.push({ id: x.id, act: 'drop (out of stock)' }); });
  for (const x of live) {
    if (top.length < TOPN && (cnt[x.cat] ?? 0) < MAXCAT) { top.push(x); cnt[x.cat] = (cnt[x.cat] ?? 0) + 1; log.push({ id: x.id, act: `keep (${x.cat} ${cnt[x.cat]})` }); }
    else { later.push(x); log.push({ id: x.id, act: top.length < TOPN ? `defer (${x.cat} already ${MAXCAT})` : 'below the top 5' }); }
  }
  return { top, later, order: [...top, ...later], log };
})();

/* ---------- 5. latency budget ---------- */
export const RET = { bm25: 30, ann: 25, cov: 12 };
export const STAGES = [
  { k: 'Gateway, parse', ms: 10 }, { k: 'Retrieval (parallel)', ms: Math.max(RET.bm25, RET.ann, RET.cov) }, { k: 'Merge, dedupe', ms: 5 },
  { k: 'Feature fetch', ms: 20 }, { k: 'Ranker', ms: Math.ceil(RANK_MS_ALL) }, { k: 'Re-rank', ms: 6 }, { k: 'Response', ms: 10 },
];
export const TOTAL_MS = STAGES.reduce((a, s) => a + s.ms, 0);
export const RET_SEQ = RET.bm25 + RET.ann + RET.cov;
export const TOTAL_SEQ = TOTAL_MS - STAGES[1].ms + RET_SEQ;
export const SLACK_MS = REQ.sloMs - TOTAL_MS;
export const CUM = STAGES.reduce<number[]>((a, s) => [...a, (a[a.length - 1] ?? 0) + s.ms], []);

/* ---------- 6. feature store and skew ---------- */
export const SK = { w: 4, base: 0.3, ctrTrain: 0.043, ctrServe: 0.037, ctrY: 0.04 };
export const SK_SC = {
  xTrain: SK.base + SK.w * SK.ctrTrain, xServe: SK.base + SK.w * SK.ctrServe, y: SK.base + SK.w * SK.ctrY,
};
export const FEAT_ROW_B = SZ.itemFeat * 4;
export const FETCH_B = UNION * FEAT_ROW_B;
export const FETCH_BPS = FETCH_B * QPS_PLAN;
export const SKEW = [
  { f: 'item ctr 7d', served: 0.037, replay: 0.043 }, { f: 'item price', served: 49.0, replay: 49.0 }, { f: 'user age bucket', served: 3, replay: 3 },
  { f: 'item views 1h', served: 118, replay: 131 }, { f: 'seller rating', served: 4.6, replay: 4.6 }, { f: 'user ctr 30d', served: 0.052, replay: 0.049 },
].map((r) => ({ ...r, rel: Math.abs(r.served - r.replay) / r.replay }));
export const SKEW_ALERT = 0.05;
export const SKEW_BAD = SKEW.filter((r) => r.rel > SKEW_ALERT).length;

/* ---------- 7. training data and propensities ---------- */
export const TD = { impr: REQ_DAY * REQ.shown, rowB: 200, ctr: 0.02, keep: 0.1, days: 30 };
export const TD_DAY_B = TD.impr * TD.rowB;
export const TD_KEEP_B = TD_DAY_B * TD.days;
export const SAMPLE_P = TD.ctr / (TD.ctr + (1 - TD.ctr) * TD.keep);
export const SAMPLE_FIX = (TD.keep * SAMPLE_P) / (1 - SAMPLE_P + TD.keep * SAMPLE_P);
export const SAMPLE_ROWS_KEPT = TD.impr * (TD.ctr + (1 - TD.ctr) * TD.keep);
export const IPS = { rA: 1, rB: 4, impr: 1000, cA: 100, cB: 40, seen: (k: number) => 1 / k };
export const IPS_R = { ctrA: IPS.cA / IPS.impr, ctrB: IPS.cB / IPS.impr, relA: IPS.cA / IPS.impr / IPS.seen(IPS.rA), relB: IPS.cB / IPS.impr / IPS.seen(IPS.rB) };
export const LOG_FIELDS = ['request id', 'user id', 'item id', 'position', 'features as served', 'model version', 'P(shown) / explore flag', 'clicked?'];

/* ---------- 8. caching ---------- */
export const CA = { Q: 1_000_000, T: [10, 60, 300], cacheable: 0.4, hitMs: 3 };
const HARM = (() => { let s = 0; for (let k = 1; k <= CA.Q; k++) s += 1 / k; return s; })();
export const CA_H = HARM;
export const caQuery = (k: number, T: number) => { const share = 1 / k / HARM, lam = QPS_SEARCH_AVG * share, x = lam * T; return { share, lam, x, hit: x / (1 + x) }; };
export const caHit = (T: number) => { let s = 0; for (let k = 1; k <= CA.Q; k++) { const q = caQuery(k, T); s += q.share * q.hit; } return s; };
export const CA_HITS = CA.T.map((T) => ({ T, hit: caHit(T), all: CA.cacheable * caHit(T) }));
export const CA_SAMPLE = [1, 10, 100, 1000, 10000, 100000].map((k) => ({ k, ...caQuery(k, 60) }));
export const CA60 = CA_HITS[1];
export const CA_BACK = QPS_PLAN * (1 - CA60.all);
export const CA_MEAN_MS = CA60.all * CA.hitMs + (1 - CA60.all) * TOTAL_MS;

/* ---------- 9. freshness ---------- */
export const FR = { stream: 2, index: 8, refresh: 15, ttl: 60, ttlFix: 30, upd: 0.02, newDay: 100_000, deltaH: 1, ins: 2000 };
export const FR_IDX = FR.stream + FR.index + FR.refresh;
export const FR_AVG = FR.stream + FR.index + FR.refresh / 2;
export const FR_CACHED = FR_IDX + FR.ttl;
export const FR_FIXED = FR_IDX + FR.ttlFix;
export const FR_UPD_DAY = REQ.items * FR.upd;
export const FR_CHG_DAY = FR_UPD_DAY + FR.newDay;
export const FR_RATE = FR_CHG_DAY / SEC_DAY;
export const FR_DELTA = FR_CHG_DAY / 24 * FR.deltaH;
export const FR_DELTA_IDX_B = FR_DELTA * ONE.postings;
export const FR_DELTA_DOC_B = FR_DELTA * SZ.docB;
export const FR_REBUILD_S = REQ.items / SHARDS / FR.ins;

/* ---------- 10. A/B test ---------- */
const erf = (x: number) => { const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a); return s * y; };
const cdf = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
export const zq = (p: number) => { let lo = -8, hi = 8; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (cdf(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; };
export const AB = { p: 0.2, rel: 0.01, alpha: 0.05, power: 0.8, tests: 5 };
export const Z_A = zq(1 - AB.alpha / 2), Z_B = zq(AB.power), Z_A_BON = zq(1 - AB.alpha / AB.tests / 2);
export const nArm = (p: number, rel: number, za = Z_A) => (2 * (za + Z_B) ** 2 * p * (1 - p)) / (p * rel) ** 2;
export const AB_N = nArm(AB.p, AB.rel);
export const AB_N_BON = nArm(AB.p, AB.rel, Z_A_BON);
export const AB_DELTA = AB.p * AB.rel;
export const AB_LIFTS = [0.005, 0.01, 0.02, 0.05].map((r) => ({ r, n: nArm(AB.p, r) }));
export const AB_ARM_SHARE = AB_N / REQ.dau;
export const AB_RES = (() => {
  const n = 700_000, pc = 0.2, pt = 0.2045, d = pt - pc, se = Math.sqrt((pc * (1 - pc)) / n + (pt * (1 - pt)) / n), z = d / se;
  return { n, pc, pt, d, se, z, lo: d - Z_A * se, hi: d + Z_A * se };
})();
export const GUARD = [
  { k: 'p99 latency (ms)', ctrl: 112, treat: 115, limit: 5, dir: 1 }, { k: 'zero-result rate (%)', ctrl: 2.0, treat: 2.1, limit: 0.2, dir: 1 },
  { k: 'distinct sellers in top 20', ctrl: 9.1, treat: 9.0, limit: 0.5, dir: -1 }, { k: 'error rate (%)', ctrl: 0.1, treat: 0.1, limit: 0.05, dir: 1 },
].map((g) => ({ ...g, change: g.treat - g.ctrl, ok: g.dir === 1 ? g.treat - g.ctrl <= g.limit + 1e-9 : g.ctrl - g.treat <= g.limit + 1e-9 }));

/* ---------- 11. failure modes ---------- */
export const TAIL = { shards: SHARDS, p: 0.01 };
export const TAIL_ANY = 1 - (1 - TAIL.p) ** TAIL.shards;
export const TAIL_Q = (1 - TAIL.p) ** (1 / TAIL.shards);
export const HEDGE = { after: 0.95, extra: 0.05, both: 0.01 * 0.01 };
export const AV = { each: REQ.avail, parts: 7 };
export const AV_ALL = AV.each ** AV.parts;
export const AV_FB = AV.each * (1 - (1 - AV.each) ** 3);
export const MIN_MONTH = 30 * 24 * 60;
export const DOWN_ALL = (1 - AV_ALL) * MIN_MONTH;
export const DOWN_FB = (1 - AV_FB) * MIN_MONTH;
export const LADDER = (() => {
  const base = TOTAL_MS, cap = 800, r1 = base - STAGES[4].ms + cap * RANK_MS, r2 = base - STAGES[3].ms - STAGES[4].ms, r3 = STAGES[0].ms + CA.hitMs + 2;
  return [
    { k: 'full path', ms: base, what: `${c(UNION)} candidates ranked` },
    { k: 'cap the ranker', ms: r1, what: `rank only ${cap} candidates` },
    { k: 'skip the ranker', ms: r2, what: 'order by retrieval score, no features' },
    { k: 'precomputed list', ms: r3, what: 'popular items per segment' },
  ];
})();

/* ---------- 12. interview plan and trace ---------- */
export const PLAN45 = [
  { k: 'Requirements, numbers', m: 5 }, { k: 'Capacity', m: 6 }, { k: 'Funnel, stages', m: 10 }, { k: 'Features, data, training', m: 8 },
  { k: 'Cache, freshness', m: 6 }, { k: 'Experiments', m: 5 }, { k: 'Failures, wrap-up', m: 5 },
];
export const PLAN_SUM = PLAN45.reduce((a, p) => a + p.m, 0);
export const TRACE = [
  { k: 'catalogue', n: REQ.items }, { k: 'retrieved', n: UNION }, { k: 'ranked top', n: TOP }, { k: 'shown', n: SHOWN },
];
