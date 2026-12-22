/**
 * Data and exact computations for the learning-to-rank story (lc-learning-to-rank).
 * Running example: a search box. 9 queries, 8 candidate documents each, 3 features per (query, document) pair
 * (text match, freshness, popularity) and a graded relevance label 0..3. Queries 0..5 are used for training,
 * 6..8 are held out. Every number the lesson shows (DCG, NDCG, MRR, MAP, pointwise / RankNet / LambdaRank / ListNet
 * training curves, swap deltas, click propensities, two-stage and interleaving results) is computed here.
 */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gauss = (r: () => number) => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const sigm = (z: number) => 1 / (1 + Math.exp(-z));
const mean = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);

/* ---------- the data ---------- */
export const QUERIES = ['best budget laptop', 'how to bake sourdough', 'flights to lisbon', 'python list sort', 'winter hiking boots', 'home loan rates', 'easy pasta recipe', 'cold and flu remedies', 'cheap hotels in rome'];
export const NQ = QUERIES.length, ND = 8, N_TRAIN = 6;
export const TRAIN_Q = [0, 1, 2, 3, 4, 5], TEST_Q = [6, 7, 8];
export const FEATS = ['text match', 'freshness', 'popularity'] as const;
export const GRADE_NAME = ['not relevant', 'weak', 'good', 'perfect'] as const;
export type Doc = { id: number; q: number; k: number; name: string; x: [number, number, number]; rel: 0 | 1 | 2 | 3 };
const DATA_SEED = Number(process.env.SEED ?? 9);
export const DOCS: Doc[] = (() => {
  const r = rng(DATA_SEED), out: Doc[] = [];
  const fw = [0.6, 0.5, 1.5, 0.4, 0.8, 1.0, 0.5, 1.3, 0.9]; // how much each query cares about freshness
  for (let q = 0; q < NQ; q++) {
    for (;;) {
      const rows = Array.from({ length: ND }, () => {
        const text = Math.round(r() * 100) / 100, fresh = Math.round(r() * 100) / 100, pop = Math.round(r() * 100) / 100;
        const lat = 1.5 * text + fw[q] * fresh + 1.1 * pop + 0.25 * gauss(r);
        return { x: [text, fresh, pop] as [number, number, number], lat };
      });
      const sh = [r() * 0.4, r() * 0.4, r() * 0.4]; // each query has its own typical level for every feature
      rows.forEach((o) => { o.x = [Math.round((o.x[0] * 0.6 + sh[0]) * 100) / 100, Math.round((o.x[1] * 0.6 + sh[1]) * 100) / 100, Math.round((o.x[2] * 0.6 + sh[2]) * 100) / 100]; });
      const lats = rows.map((o) => o.lat).sort((a, b) => b - a);
      const cuts = [lats[1] - 1e-9, lats[3] - 1e-9, lats[5] - 1e-9]; // top 2 -> 3, next 2 -> 2, next 2 -> 1, last 2 -> 0 ... then thinned below
      const rel = rows.map((o) => (o.lat >= cuts[0] ? 3 : o.lat >= cuts[1] ? 2 : o.lat >= cuts[2] ? 1 : 0) as 0 | 1 | 2 | 3);
      // make the grades less uniform: only the single best stays 3 when the 2nd is far behind, etc.
      const adj = rel.map((g, i) => (g === 3 && rows[i].lat < lats[0] - 0.9 ? 2 : g === 2 && rows[i].lat < lats[1] - 1.1 ? 1 : g) as 0 | 1 | 2 | 3);
      if (adj.some((g) => g >= 2) && new Set(adj).size >= 3) {
        rows.forEach((o, k) => out.push({ id: q * ND + k, q, k, name: String.fromCharCode(65 + k), x: o.x, rel: adj[k] }));
        break;
      }
    }
  }
  return out;
})();
export const docsOf = (q: number) => DOCS.filter((d) => d.q === q);
export const GRADE_COUNT = [0, 1, 2, 3].map((g) => DOCS.filter((d) => d.rel === g).length);

/* ---------- ranking metrics ---------- */
export const gain = (rel: number) => 2 ** rel - 1;
export const disc = (pos: number) => 1 / Math.log2(pos + 1); // pos is 1-based
export const dcg = (rels: number[], k = rels.length) => rels.slice(0, k).reduce((s, g, i) => s + gain(g) * disc(i + 1), 0);
export const idealRels = (q: number) => docsOf(q).map((d) => d.rel).sort((a, b) => b - a);
export const idcg = (q: number, k = 5) => dcg(idealRels(q), k);
export const ndcgOf = (q: number, order: number[], k = 5) => {
  const ds = docsOf(q), i = idcg(q, k);
  return i > 0 ? dcg(order.map((j) => ds[j].rel), k) / i : 0;
};
export const REL_AT = 2; // binary "relevant" for MRR and MAP = good or perfect
export const rrOf = (q: number, order: number[]) => {
  const ds = docsOf(q), p = order.findIndex((j) => ds[j].rel >= REL_AT);
  return p < 0 ? 0 : 1 / (p + 1);
};
export const apOf = (q: number, order: number[]) => {
  const ds = docsOf(q); let hits = 0, s = 0;
  order.forEach((j, p) => { if (ds[j].rel >= REL_AT) { hits++; s += hits / (p + 1); } });
  return hits ? s / hits : 0;
};
const orderByScore = (sc: number[]) => sc.map((s, i) => ({ s, i })).sort((a, b) => b.s - a.s || a.i - b.i).map((o) => o.i);
export const IDEAL_ORDER = (q: number) => docsOf(q).map((d, i) => ({ r: d.rel, i })).sort((a, b) => b.r - a.r || a.i - b.i).map((o) => o.i);

/** plain text-match ranking (the old baseline) */
export const BASE_ORDER = (q: number) => orderByScore(docsOf(q).map((d) => d.x[0]));
const rowsAll = <T,>(f: (q: number) => T): T[] => Array.from({ length: NQ }, (_, q) => f(q));
export const BASE = {
  ndcg: rowsAll((q) => ndcgOf(q, BASE_ORDER(q))),
  rr: rowsAll((q) => rrOf(q, BASE_ORDER(q))),
  ap: rowsAll((q) => apOf(q, BASE_ORDER(q))),
};
export const BASE_MEAN = { ndcg: mean(BASE.ndcg), rr: mean(BASE.rr), ap: mean(BASE.ap) };
export const BASE_MEAN_TRAIN = mean(TRAIN_Q.map((q) => BASE.ndcg[q]));
export const BASE_MEAN_TEST = mean(TEST_Q.map((q) => BASE.ndcg[q]));

/** the worked DCG table for query 0 under the baseline order */
export const WORK_Q = 0;
export const WORK = (() => {
  const ds = docsOf(WORK_Q), order = BASE_ORDER(WORK_Q), ideal = IDEAL_ORDER(WORK_Q);
  let run = 0, irun = 0;
  const rows = Array.from({ length: 5 }, (_, i) => {
    const rel = ds[order[i]].rel, irel = ds[ideal[i]].rel, part = gain(rel) * disc(i + 1), ipart = gain(irel) * disc(i + 1);
    run += part; irun += ipart;
    return { pos: i + 1, doc: order[i], rel, gain: gain(rel), disc: disc(i + 1), part, run, irel, igain: gain(irel), ipart, irun };
  });
  return { order, ideal, rows, dcg: run, idcg: irun, ndcg: run / irun, rr: rrOf(WORK_Q, order), ap: apOf(WORK_Q, order) };
})();

/* ---------- scorers and training ---------- */
export type Method = 'point' | 'ranknet' | 'lambda' | 'listnet';
export const METHOD_NAME: Record<Method, string> = { point: 'pointwise (regression)', ranknet: 'pairwise (RankNet)', lambda: 'LambdaRank', listnet: 'listwise (ListNet)' };
export const EPOCHS = 64;
export const SNAP = [0, 1, 2, 4, 8, 16, 32, 64];
const W0 = [-0.5, 0.35, 0.25];
const LR: Record<Method, number> = { point: 0.2, ranknet: 1.0, lambda: 1.0, listnet: 6.0 };
const scoreOf = (w: number[], d: Doc) => w[0] * d.x[0] + w[1] * d.x[1] + w[2] * d.x[2];

/** all training pairs: same query, different grades; i is the more relevant one */
export const PAIRS = (() => {
  const out: { q: number; i: number; j: number }[] = [];
  for (const q of TRAIN_Q) for (let a = 0; a < ND; a++) for (let b = 0; b < ND; b++) if (docsOf(q)[a].rel > docsOf(q)[b].rel) out.push({ q, i: a, j: b });
  return out;
})();
export const PAIRS_PER_Q = TRAIN_Q.map((q) => PAIRS.filter((p) => p.q === q).length);
export const PAIRS_Q0 = PAIRS.filter((p) => p.q === 0);
export const ALL_ND_PAIRS = ND * (ND - 1) / 2;

const scoresQ = (w: number[], q: number) => docsOf(q).map((d) => scoreOf(w, d));
export const orderW = (w: number[], q: number) => orderByScore(scoresQ(w, q));
const pairAcc = (w: number[]) => mean(PAIRS.map((p) => { const ds = docsOf(p.q); return scoreOf(w, ds[p.i]) > scoreOf(w, ds[p.j]) ? 1 : 0; }));
const meanNdcg = (w: number[], qs: number[]) => mean(qs.map((q) => ndcgOf(q, orderW(w, q))));
const D5 = (pos: number) => (pos <= 5 ? disc(pos) : 0);
/** |change in NDCG@5| when documents a and b of query q trade places in the order `pos` (pos[doc] = 1-based position) */
export const deltaNdcg = (q: number, a: number, b: number, pos: number[]) => {
  const ds = docsOf(q), id = idcg(q, 5);
  return id > 0 ? Math.abs((gain(ds[a].rel) - gain(ds[b].rel)) * (D5(pos[a]) - D5(pos[b]))) / id : 0;
};
const positions = (order: number[]) => { const p = new Array(order.length); order.forEach((j, r) => { p[j] = r + 1; }); return p; };

export type Run = { w: number[][]; b: number[]; train: number[]; test: number[]; pacc: number[]; loss: number[] };
function train(method: Method): Run {
  let w = [...W0], b = 0;
  const run: Run = { w: [], b: [], train: [], test: [], pacc: [], loss: [] };
  const lossOf = (): number => {
    if (method === 'point') return mean(DOCS.filter((d) => d.q < N_TRAIN).map((d) => (scoreOf(w, d) + b - d.rel) ** 2));
    if (method === 'listnet') {
      return mean(TRAIN_Q.map((q) => {
        const ds = docsOf(q), s = scoresQ(w, q), m = Math.max(...s), z = s.reduce((a, v) => a + Math.exp(v - m), 0), tg = ds.map((d) => gain(d.rel)), tz = tg.reduce((a, v) => a + v, 0);
        return -ds.reduce((a, _, i) => a + (tg[i] / tz) * (s[i] - m - Math.log(z)), 0);
      }));
    }
    return mean(PAIRS.map((p) => { const ds = docsOf(p.q); return Math.log1p(Math.exp(-(scoreOf(w, ds[p.i]) - scoreOf(w, ds[p.j])))); }));
  };
  const snap = () => { run.w.push([...w]); run.b.push(b); run.train.push(meanNdcg(w, TRAIN_Q)); run.test.push(meanNdcg(w, TEST_Q)); run.pacc.push(pairAcc(w)); run.loss.push(lossOf()); };
  snap();
  for (let e = 1; e <= EPOCHS; e++) {
    const g = [0, 0, 0]; let gb = 0;
    if (method === 'point') {
      const ds = DOCS.filter((d) => d.q < N_TRAIN);
      for (const d of ds) { const err = scoreOf(w, d) + b - d.rel; for (let f = 0; f < 3; f++) g[f] += (2 * err * d.x[f]) / ds.length; gb += (2 * err) / ds.length; }
    } else if (method === 'listnet') {
      for (const q of TRAIN_Q) {
        const ds = docsOf(q), s = scoresQ(w, q), m = Math.max(...s), ex = s.map((v) => Math.exp(v - m)), z = ex.reduce((a, v) => a + v, 0);
        const tg = ds.map((d) => gain(d.rel)), tz = tg.reduce((a, v) => a + v, 0);
        ds.forEach((d, i) => { const c = ex[i] / z - tg[i] / tz; for (let f = 0; f < 3; f++) g[f] += (c * d.x[f]) / N_TRAIN; });
      }
    } else {
      let wts = PAIRS.map(() => 1);
      if (method === 'lambda') {
        const pos: Record<number, number[]> = {};
        for (const q of TRAIN_Q) pos[q] = positions(orderW(w, q));
        const raw = PAIRS.map((p) => deltaNdcg(p.q, p.i, p.j, pos[p.q])), mu = mean(raw) || 1;
        wts = raw.map((v) => v / mu); // scaled so the average weight is 1: same step budget as RankNet
      }
      PAIRS.forEach((p, n) => {
        const ds = docsOf(p.q), d = scoreOf(w, ds[p.i]) - scoreOf(w, ds[p.j]), c = (-sigm(-d) * wts[n]) / PAIRS.length;
        for (let f = 0; f < 3; f++) g[f] += c * (ds[p.i].x[f] - ds[p.j].x[f]);
      });
    }
    w = w.map((v, f) => v - LR[method] * g[f]); b -= LR[method] * gb;
    snap();
  }
  return run;
}
export const RUNS: Record<Method, Run> = { point: train('point'), ranknet: train('ranknet'), lambda: train('lambda'), listnet: train('listnet') };
export const METHODS: Method[] = ['point', 'ranknet', 'lambda', 'listnet'];
export const orderAt = (m: Method, q: number, epoch: number) => orderW(RUNS[m].w[epoch], q);
export const FINAL = Object.fromEntries(METHODS.map((m) => [m, { train: RUNS[m].train[EPOCHS], test: RUNS[m].test[EPOCHS], pacc: RUNS[m].pacc[EPOCHS], w: RUNS[m].w[EPOCHS], loss: RUNS[m].loss[EPOCHS] }])) as Record<Method, { train: number; test: number; pacc: number; w: number[]; loss: number }>;
export const START = { train: RUNS.ranknet.train[0], test: RUNS.ranknet.test[0], pacc: RUNS.ranknet.pacc[0] };
export const PER_Q_FINAL = (m: Method) => rowsAll((q) => ndcgOf(q, orderAt(m, q, EPOCHS)));

/* ---------- why pointwise is not ideal: same squared error, very different NDCG ---------- */
export const SAME_MSE = (() => {
  const ds = docsOf(WORK_Q), ideal = IDEAL_ORDER(WORK_Q), grade = (p: number) => ds[ideal[p]].rel;
  // find two disjoint adjacent pairs (in the ideal order) with the same label gap: one near the top, one near the bottom
  for (let g = 1; g <= 3; g++) {
    for (let a = 0; a < ND - 1; a++) for (let c = ND - 2; c > a + 1; c--) {
      if (grade(a) - grade(a + 1) === g && grade(c) - grade(c + 1) === g) {
        const mk = (p: number) => {
          const s = ideal.map((j) => ds[j].rel), t = s.slice(); t[p] = s[p + 1]; t[p + 1] = s[p]; // swap the predicted values of the two docs
          const mse = mean(s.map((v, i) => (t[i] - v) ** 2));
          const sc = new Array(ND).fill(0); ideal.forEach((j, i) => { sc[j] = t[i]; });
          const order = orderByScore(sc);
          return { p, mse, ndcg: ndcgOf(WORK_Q, order), order };
        };
        const top = mk(a), bottom = mk(c);
        return { gap: g, top, bottom };
      }
    }
  }
  return null;
})();

/* ---------- swaps ---------- */
export const SWAP_OPTS: [number, number][] = [[1, 2], [1, 3], [2, 5], [4, 5], [7, 8]];
export const SWAPS = SWAP_OPTS.map(([a, b]) => {
  const ds = docsOf(WORK_Q), order = WORK.order, pos = positions(order);
  const da = order[a - 1], db = order[b - 1], ra = ds[da].rel, rb = ds[db].rel;
  const sw = order.slice(); sw[a - 1] = db; sw[b - 1] = da;
  const before = dcg(order.map((j) => ds[j].rel), 5), after = dcg(sw.map((j) => ds[j].rel), 5), id = idcg(WORK_Q, 5);
  return { a, b, da, db, ra, rb, before, after, id, d: deltaNdcg(WORK_Q, da, db, pos), dSigned: (after - before) / id, order: sw };
});

/** the LambdaRank weights of query 0's pairs under the starting scorer, with the top few listed */
export const LAMBDA_W = (() => {
  const pos = positions(orderW(W0, WORK_Q)), ds = docsOf(WORK_Q);
  const raw = PAIRS_Q0.map((p) => ({ ...p, v: deltaNdcg(WORK_Q, p.i, p.j, pos), pi: pos[p.i], pj: pos[p.j], ri: ds[p.i].rel, rj: ds[p.j].rel }));
  const all = PAIRS.map((p) => { const pp = positions(orderW(W0, p.q)); return deltaNdcg(p.q, p.i, p.j, pp); });
  const mu = mean(all);
  const sorted = raw.map((o) => ({ ...o, w: o.v / mu })).sort((a, b) => b.w - a.w);
  return { top: sorted.slice(0, 6), mu, zero: sorted.filter((o) => o.v === 0).length, total: sorted.length };
})();

/* ---------- listwise view of query 0 ---------- */
export const LIST_Q = (() => {
  const ds = docsOf(WORK_Q), tg = ds.map((d) => gain(d.rel)), tz = tg.reduce((a, v) => a + v, 0), target = tg.map((v) => v / tz);
  const at = (e: number) => { const s = scoresQ(RUNS.listnet.w[e], WORK_Q), m = Math.max(...s), ex = s.map((v) => Math.exp(v - m)), z = ex.reduce((a, v) => a + v, 0); return ex.map((v) => v / z); };
  return { target, at, order: IDEAL_ORDER(WORK_Q) };
})();

/* ---------- position bias in click data ---------- */
export const exam = (pos: number) => 1 / pos ** 0.8;
export const CLICK_P = [0.04, 0.25, 0.5, 0.8]; // chance a user who looks at a result of that grade clicks it
export const BIAS = (() => {
  const r = rng(99), N_IMP = 3000, eqP = 0.5;
  const sim = (p: number, pos: number) => { let c = 0; for (let i = 0; i < N_IMP; i++) if (r() < exam(pos) && r() < p) c++; return c; };
  const rows = Array.from({ length: ND }, (_, k) => { const clicks = sim(eqP, k + 1); return { pos: k + 1, exam: exam(k + 1), clicks, rate: clicks / N_IMP, ipw: clicks / N_IMP / exam(k + 1) }; });
  const A = { p: 0.4, pos: 1 }, B = { p: 0.65, pos: 5 };
  const ca = sim(A.p, A.pos), cb = sim(B.p, B.pos);
  return { N_IMP, eqP, rows, A: { ...A, clicks: ca, rate: ca / N_IMP, ipw: ca / N_IMP / exam(A.pos) }, B: { ...B, clicks: cb, rate: cb / N_IMP, ipw: cb / N_IMP / exam(B.pos) } };
})();

/* ---------- two-stage retrieval then re-ranking ---------- */
export const STAGES = (() => {
  const corpus = 1_000_000, cand = 1000, keep = 10, cheapMs = 0.002, heavyMs = 0.5;
  const all = corpus * heavyMs / 1000, two = (corpus * cheapMs + cand * heavyMs) / 1000;
  return { corpus, cand, keep, cheapMs, heavyMs, allSeconds: all, twoSeconds: two, speedup: all / two };
})();
export const TWO = (() => {
  const K = 5, final = 'lambda' as Method;
  const per = (q: number) => {
    const ds = docsOf(q), cand = BASE_ORDER(q).slice(0, K), rel = ds.filter((d) => d.rel >= REL_AT).length;
    const kept = cand.filter((j) => ds[j].rel >= REL_AT).length;
    const w = RUNS[final].w[EPOCHS], rer = cand.slice().sort((a, b) => scoreOf(w, ds[b]) - scoreOf(w, ds[a]) || a - b);
    return { recall: rel ? kept / rel : 1, nd1: ndcgOf(q, cand), nd2: ndcgOf(q, rer), full: ndcgOf(q, orderW(w, q)) };
  };
  const rows = rowsAll(per);
  return { K, recall: mean(rows.map((o) => o.recall)), textOnly: mean(rows.map((o) => o.nd1)), twoStage: mean(rows.map((o) => o.nd2)), fullModel: mean(rows.map((o) => o.full)) };
})();

/* ---------- online testing: team-draft interleaving of pointwise (A) against LambdaRank (B) ---------- */
export const ONLINE = (() => {
  const r = rng(2024), N_USERS = 4000;
  let a = 0, b = 0, tie = 0, none = 0, clicksA = 0, clicksB = 0;
  for (let u = 0; u < N_USERS; u++) {
    const q = u % NQ, ds = docsOf(q), oa = orderAt('point', q, EPOCHS).slice(), ob = orderAt('lambda', q, EPOCHS).slice();
    const used = new Set<number>(), list: { d: number; t: 'A' | 'B' }[] = [];
    let na = 0, nb = 0;
    while (list.length < ND) {
      const aFirst = na < nb || (na === nb && r() < 0.5);
      const pick = (o: number[], t: 'A' | 'B') => { const d = o.find((j) => !used.has(j)); if (d !== undefined) { used.add(d); list.push({ d, t }); if (t === 'A') na++; else nb++; } };
      if (aFirst) { pick(oa, 'A'); if (list.length < ND) pick(ob, 'B'); } else { pick(ob, 'B'); if (list.length < ND) pick(oa, 'A'); }
    }
    let ca = 0, cb = 0;
    list.slice(0, ND).forEach((it, i) => { if (r() < exam(i + 1) && r() < CLICK_P[ds[it.d].rel]) { if (it.t === 'A') ca++; else cb++; } });
    clicksA += ca; clicksB += cb;
    if (ca + cb === 0) none++; else if (ca > cb) a++; else if (cb > ca) b++; else tie++;
  }
  return { N_USERS, a, b, tie, none, share: b / Math.max(1, a + b), clicksA, clicksB };
})();

export const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3), pct = (v: number) => `${Math.round(v * 100)}%`;
