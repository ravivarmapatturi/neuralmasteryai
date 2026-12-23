/**
 * Every number in the BM25 lesson. One tiny query ("solar panel") against six made-up documents of different lengths.
 * All of it is computed here. Typed in by hand and labelled where shown: the six documents, the query, k1 = 1.2 and b = 0.75
 * (the usual defaults), the made-up two-field pages for BM25F and the made-up dense-model similarities for the hybrid step.
 */
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);

/* ================= corpus ================= */
export const RAW = [
  'solar panel cost guide',
  'how a solar panel turns sunlight into power for your home',
  'solar solar solar solar solar solar solar solar',
  'a long page about home repairs that covers roofs gutters paint and floors and finally mentions one solar panel near the end of the page',
  'cheap solar loans for solar farms',
  'wind turbine basics',
];
export const NAME = ['short guide', 'how-to', 'solar spam', 'long page', 'solar loans', 'wind page'];
export const tokenize = (s: string) => s.toLowerCase().match(/[a-z]+/g) ?? [];
export const DOCS = RAW.map(tokenize);
export const N = DOCS.length;
export const LEN = DOCS.map((d) => d.length);
export const AVG = LEN.reduce((a, b) => a + b, 0) / N;
export const QUERY = ['solar', 'panel'];
export const TF = DOCS.map((d) => QUERY.map((q) => d.filter((x) => x === q).length));
export const DF = QUERY.map((_, j) => TF.filter((r) => r[j] > 0).length);
export const K1 = 1.2, B = 0.75;
const ids = (i: number) => `d${i + 1}`;
export const ID = DOCS.map((_, i) => ids(i));

/* ================= IDF ================= */
export const idfClassic = (df: number, n = N) => Math.log(n / df);
export const idfRaw = (df: number, n = N) => Math.log((n - df + 0.5) / (df + 0.5));
export const idfBm = (df: number, n = N) => Math.log(1 + (n - df + 0.5) / (df + 0.5));
export const IDF = DF.map((df) => idfBm(df));
export const IDF_STEP = DF.map((df) => ({ df, ratio: (N - df + 0.5) / (df + 0.5), plus1: 1 + (N - df + 0.5) / (df + 0.5), idf: idfBm(df), raw: idfRaw(df), classic: idfClassic(df) }));
export const IDF_CURVE = [1, 2, 3, 4, 5, 6].map((df) => ({ df, bm: idfBm(df), classic: idfClassic(df), raw: idfRaw(df) }));

/* ================= TF-IDF (raw count x ln(N/df)) ================= */
export const TFIDF_T = TF.map((r) => r.map((tf, j) => tf * idfClassic(DF[j])));
export const TFIDF = TFIDF_T.map((r) => r.reduce((a, b) => a + b, 0));

/* ================= saturation and length ================= */
export const norm = (dl: number, b = B) => 1 - b + (b * dl) / AVG;
export const kk = (dl: number, k1 = K1, b = B) => k1 * norm(dl, b);
export const tfPart = (tf: number, dl: number, k1 = K1, b = B) => (tf * (k1 + 1)) / (tf + kk(dl, k1, b));
/** BM25 score of document i */
export const bm25 = (i: number, k1 = K1, b = B) => QUERY.reduce((s, _, j) => s + (TF[i][j] > 0 ? IDF[j] * tfPart(TF[i][j], LEN[i], k1, b) : 0), 0);
export const BM_T = DOCS.map((_, i) => QUERY.map((_q, j) => (TF[i][j] > 0 ? IDF[j] * tfPart(TF[i][j], LEN[i]) : 0)));
export const BM = DOCS.map((_, i) => bm25(i));
export const rankOf = (sc: number[]) => sc.map((s) => sc.filter((o) => o > s + 1e-12).length + 1);
export const order = (sc: number[]) => sc.map((_, i) => i).sort((a, b) => sc[b] - sc[a] || a - b);
export const BM_RANK = rankOf(BM);
export const TFIDF_RANK = rankOf(TFIDF);
export const BM_ORDER = order(BM);
export const TFIDF_ORDER = order(TFIDF);

/** worked example 1: "solar" in d3 (spam) */
export const SAT = (() => {
  const i = 2, tf = TF[i][0], dl = LEN[i];
  const nm = norm(dl), K = kk(dl), num = tf * (K1 + 1), den = tf + K;
  return { i, tf, dl, nm, K, num, den, part: num / den, idf: IDF[0], term: IDF[0] * (num / den), lin: tf, limit: K1 + 1 };
})();
/** worked example 2: "panel" in d1 (short guide) */
export const SAT2 = (() => {
  const i = 0, j = 1, tf = TF[i][j], dl = LEN[i];
  const nm = norm(dl), K = kk(dl), num = tf * (K1 + 1), den = tf + K;
  return { i, tf, dl, nm, K, num, den, part: num / den, idf: IDF[j], term: IDF[j] * (num / den) };
})();
export const K1S = [0.5, 1.2, 2, 3];
export const SAT_CURVE = (k1: number, dl = AVG) => Array.from({ length: 41 }, (_, i) => { const tf = (i * 12) / 40; return [tf, tfPart(tf, dl, k1)] as [number, number]; });
export const SAT_TABLE = K1S.map((k1) => ({ k1, parts: [1, 2, 4, 8, 12].map((tf) => tfPart(tf, AVG, k1)), limit: k1 + 1 }));

/** length normalisation: "panel" with tf = 1 in the short guide (d1) and the long page (d4) */
export const BS = [0, 0.75, 1];
export const LENX = BS.map((b) => ({ b, short: tfPart(1, LEN[0], K1, b), long: tfPart(1, LEN[3], K1, b), nShort: norm(LEN[0], b), nLong: norm(LEN[3], b), kShort: kk(LEN[0], K1, b), kLong: kk(LEN[3], K1, b) }));
export const LEN_CURVE = (b: number) => Array.from({ length: 41 }, (_, i) => { const dl = 1 + (i * 39) / 40; return [dl, tfPart(1, dl, K1, b)] as [number, number]; });

/* ================= tuning ================= */
export const GRID_K1 = [0.5, 1.2, 2.0], GRID_B = [0, 0.75, 1];
export const GRID = GRID_B.map((b) => GRID_K1.map((k1) => { const sc = DOCS.map((_, i) => bm25(i, k1, b)); const ord = order(sc); return { k1, b, sc, ord, top: ord[0], spamRank: rankOf(sc)[2], longRank: rankOf(sc)[3] }; }));
export const K1_SPAM = [0.2, 0.5, 1.2, 2, 3, 5].map((k1) => ({ k1, spam: bm25(2, k1), short: bm25(0, k1) }));
export const K1_ZERO = { b0: bm25(2, 1.2, 0), b1: bm25(2, 1.2, 1) };

/* ================= BM25F: two-field pages (made up) ================= */
export const FIELDS = { wT: 3, wB: 1, bT: 0.5, bB: 0.75, avgT: 4, avgB: 40 };
export const PAGES = [
  { name: 'page A', tT: 1, lT: 3, tB: 0, lB: 40, note: 'panel in the title only' },
  { name: 'page B', tT: 0, lT: 5, tB: 2, lB: 40, note: 'panel twice in the body' },
];
export const bm25f = (p: (typeof PAGES)[number]) => {
  const nT = 1 - FIELDS.bT + (FIELDS.bT * p.lT) / FIELDS.avgT, nB = 1 - FIELDS.bB + (FIELDS.bB * p.lB) / FIELDS.avgB;
  const cT = (FIELDS.wT * p.tT) / nT, cB = (FIELDS.wB * p.tB) / nB, tfp = cT + cB;
  const part = (tfp * (K1 + 1)) / (tfp + K1);
  return { nT, nB, cT, cB, tfp, part, score: IDF[1] * part };
};
export const F_A = bm25f(PAGES[0]), F_B = bm25f(PAGES[1]);
/** the same two pages when title and body are simply glued together (one field, b = 0.75, avg length 44) */
export const GLUED = PAGES.map((p) => { const dl = p.lT + p.lB, tf = p.tT + p.tB, K = K1 * (1 - B + (B * dl) / 44); const part = (tf * (K1 + 1)) / (tf + K); return { tf, dl, part, score: IDF[1] * part }; });

/* ================= hybrid with a dense retriever ================= */
/** made-up cosine similarities between the query "solar panel" and each document from an imaginary embedding model */
export const DENSE = [0.71, 0.83, 0.35, 0.42, 0.74, 0.3];
export const DENSE_RANK = rankOf(DENSE);
export const RRF_K = 60;
export const rrf = (i: number, k = RRF_K) => 1 / (k + BM_RANK[i]) + 1 / (k + DENSE_RANK[i]);
export const RRF = DOCS.map((_, i) => rrf(i));
export const RRF_ORDER = order(RRF);
export const RRF_RANK = rankOf(RRF);
const mm = (a: number[]) => { const lo = Math.min(...a), hi = Math.max(...a); return a.map((v) => (v - lo) / (hi - lo)); };
export const BM_MM = mm(BM), DENSE_MM = mm(DENSE);
export const ALPHA = 0.5;
export const FUSE = DOCS.map((_, i) => ALPHA * BM_MM[i] + (1 - ALPHA) * DENSE_MM[i]);
export const FUSE_ORDER = order(FUSE);
export const FUSE_RANK = rankOf(FUSE);
/** the problem with adding raw scores: BM25 spans 0 to ~1.2, cosine spans 0.3 to 0.83 */
export const RAW_SUM = DOCS.map((_, i) => BM[i] + DENSE[i]);
export const RAW_SUM_ORDER = order(RAW_SUM);
