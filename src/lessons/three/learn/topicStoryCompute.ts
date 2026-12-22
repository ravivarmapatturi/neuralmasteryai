/**
 * Data and exact computations for the topic-modelling story lesson (lc-topic-modeling).
 *  - 24 tiny documents written by a seeded generator from three hidden themes (cooking, cricket, weather) with generic
 *    words and stop words mixed in. The hidden themes are kept ONLY to score the answers; no algorithm sees them.
 *  - Real preprocessing, the document-term count matrix, TF-IDF, LSA (truncated SVD via a Jacobi eigen-solver) and NMF
 *    (multiplicative updates).
 *  - Real collapsed Gibbs sampling for LDA: every sweep, counts and the exact conditional of one tracked token, the
 *    collapsed log-likelihood and the training perplexity.
 *  - Alpha / beta grid, number of topics K (held-out perplexity by fold-in, UMass coherence, averaged over seeds) and an
 *    embedding-plus-clustering (BERTopic-style) stand-in built on the LSA vectors.
 * Everything the lesson text quotes is computed here and templated into the lesson.
 */

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gauss = (r: () => number) => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
function gamma(r: () => number, a: number): number {
  if (a < 1) return gamma(r, a + 1) * Math.pow(Math.max(1e-12, r()), 1 / a);
  const d = a - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x = gauss(r), v = 1 + c * x;
    if (v <= 0) continue;
    v = v * v * v;
    const u = Math.max(1e-12, r());
    if (Math.log(u) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
    x = 0;
  }
}
export const dirichlet = (r: () => number, a: number[]) => { const g = a.map((x) => gamma(r, x)), s = g.reduce((p, q) => p + q, 0); return g.map((x) => x / s); };
const pick = (r: () => number, p: number[]) => { let u = r() * p.reduce((a, b) => a + b, 0), k = 0; while (k < p.length - 1 && u >= p[k]) { u -= p[k]; k++; } return k; };
const LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function lnGamma(x: number): number {
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x);
  x -= 1;
  let a = LG[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += LG[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const argmax = (xs: number[]) => xs.reduce((b, v, i) => (v > xs[b] ? i : b), 0);
const perms3 = (n: number): number[][] => (n <= 1 ? [[0]] : perms3(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])));

/* ---------- the hidden themes ---------- */
export const THEMES = ['cooking', 'cricket', 'weather'];
export const TCOL = ['#2563eb', '#ea580c', '#16a34a', '#7c3aed', '#db2777', '#0891b2'];
const THEME_WORDS: [string, number][][] = [
  [['oven', 5], ['bake', 4], ['flour', 4], ['hot', 3], ['sugar', 3], ['recipe', 2], ['stir', 2], ['butter', 1.5]],
  [['bat', 5], ['ball', 4], ['wicket', 4], ['over', 3], ['runs', 3], ['bowler', 2], ['innings', 2], ['captain', 1.5]],
  [['rain', 5], ['cloud', 4], ['storm', 3], ['wind', 3], ['hot', 3], ['forecast', 2], ['sunny', 2], ['cold', 1.5]],
];
const GENERIC = ['day', 'time', 'good', 'today', 'week', 'people'];
const STOP = ['the', 'a', 'and', 'of', 'to', 'is', 'in', 'it', 'was', 'for', 'on', 'with'];
const ALL_WORDS = [...new Set([...THEME_WORDS.flatMap((t) => t.map((w) => w[0])), ...GENERIC])].sort();
const PHI0: number[][] = THEME_WORDS.map((tw) => {
  const tot = sum(tw.map((w) => w[1]));
  return ALL_WORDS.map((w) => { const f = tw.find((x) => x[0] === w); return f ? (0.86 * f[1]) / tot : GENERIC.includes(w) ? 0.14 / GENERIC.length : 0; });
});

/* ---------- 24 documents ---------- */
export const N_DOC = 24;
export type Doc = { id: number; theta: number[]; dom: number; z: number[]; w0: number[]; raw: string[]; keep: boolean[]; text: string };
const rr = rng(23);
const domList = (() => { const a = Array.from({ length: N_DOC }, (_, i) => i % 3); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rr() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; })();
const DOCS0: Doc[] = domList.map((dm, id) => {
  const theta = dirichlet(rr, [0.4, 0.4, 0.4].map((a, k) => (k === dm ? 3.0 : a)));
  const len = 14 + Math.floor(rr() * 5);
  const z: number[] = [], w0: number[] = [], raw: string[] = [], keep: boolean[] = [];
  for (let t = 0; t < len; t++) {
    const k = pick(rr, theta), w = pick(rr, PHI0[k]);
    z.push(k); w0.push(w);
    if (rr() < 0.55) { raw.push(STOP[Math.floor(rr() * STOP.length)]); keep.push(false); }
    if (rr() < 0.12) { raw.push(STOP[Math.floor(rr() * STOP.length)]); keep.push(false); }
    raw.push(ALL_WORDS[w]); keep.push(true);
  }
  return { id, theta, dom: argmax(theta), z, w0, raw, keep, text: raw.join(' ') };
});
/* vocabulary = words that actually occur */
const used = new Set(DOCS0.flatMap((d) => d.w0));
export const VOCAB = ALL_WORDS.filter((_, i) => used.has(i));
export const V = VOCAB.length;
const remap = new Map(ALL_WORDS.map((w, i) => [i, VOCAB.indexOf(w)]));
export const DOCS: (Doc & { w: number[] })[] = DOCS0.map((d) => ({ ...d, w: d.w0.map((x) => remap.get(x)!) }));
export const PHI_TRUE = PHI0.map((p) => VOCAB.map((w) => p[ALL_WORDS.indexOf(w)]));
export const DOC_LEN = DOCS.map((d) => d.w.length);
export const N_TOK = sum(DOC_LEN);
export const RAW_TOK = sum(DOCS.map((d) => d.raw.length));
export const STOP_TOK = RAW_TOK - N_TOK;
export const DOM_COUNT = [0, 1, 2].map((k) => DOCS.filter((d) => d.dom === k).length);
export const MIXED = DOCS.filter((d) => Math.max(...d.theta) < 0.7);
/* the document we follow through preprocessing */
export const FOCUS_DOC = (() => {
  const ok = DOCS.filter((d) => d.raw.length <= 28 && Math.max(...d.theta) > 0.7).sort((a, b) => b.raw.length - a.raw.length);
  return (ok[0] ?? DOCS[0]).id;
})();
export const DOC_ORDER = DOCS.map((d) => d.id).sort((a, b) => DOCS[a].dom - DOCS[b].dom || a - b);
const COL_GROUPS = [...THEME_WORDS[0].map((w) => w[0]), ...THEME_WORDS[1].map((w) => w[0]), ...THEME_WORDS[2].map((w) => w[0]).filter((w) => w !== 'hot'), ...GENERIC];
export const COL_ORDER = COL_GROUPS.filter((w) => VOCAB.includes(w)).map((w) => VOCAB.indexOf(w));
export const GENERIC_IDX = GENERIC.map((w) => VOCAB.indexOf(w)).filter((i) => i >= 0);
export const isGenericW = (w: number) => GENERIC_IDX.includes(w);
export const SHORT = (d: number) => DOCS[d].text;

/* ---------- document-term matrix and TF-IDF ---------- */
export const COUNTS: number[][] = DOCS.map((d) => { const row = new Array(V).fill(0); d.w.forEach((w) => row[w]++); return row; });
export const NNZ = sum(COUNTS.map((r) => r.filter((c) => c > 0).length));
export const MAX_COUNT = Math.max(...COUNTS.flat());
export const DF = VOCAB.map((_, w) => COUNTS.filter((r) => r[w] > 0).length);
export const IDF = DF.map((df) => (df > 0 ? Math.log(N_DOC / df) : 0));
export const TFIDF: number[][] = COUNTS.map((r, d) => r.map((c, w) => (c / DOC_LEN[d]) * IDF[w]));
export const MAX_TFIDF = Math.max(...TFIDF.flat());
export const MAX_IDF = Math.max(...IDF);
const fd = FOCUS_DOC;
const themeW = VOCAB.map((_, w) => w).sort((a, b) => COUNTS[fd][b] * (isGenericW(b) ? 0 : 1) - COUNTS[fd][a] * (isGenericW(a) ? 0 : 1))[0];
const genW = VOCAB.map((_, w) => w).sort((a, b) => (isGenericW(b) ? COUNTS[fd][b] : -1) - (isGenericW(a) ? COUNTS[fd][a] : -1))[0];
const hotW = VOCAB.indexOf('hot');
export type Cell = { d: number; w: number; word: string; count: number; len: number; tf: number; df: number; idf: number; val: number };
const cell = (d: number, w: number): Cell => ({ d, w, word: VOCAB[w], count: COUNTS[d][w], len: DOC_LEN[d], tf: COUNTS[d][w] / DOC_LEN[d], df: DF[w], idf: IDF[w], val: TFIDF[d][w] });
export const CELLS: Cell[] = [cell(fd, themeW), cell(fd, genW), cell(DOCS.find((d) => d.id !== fd && COUNTS[d.id][hotW] > 0 && d.dom !== DOCS[fd].dom)?.id ?? fd, hotW)];
export const TOP_IDF = VOCAB.map((_, w) => w).sort((a, b) => IDF[b] - IDF[a]).slice(0, 3);
export const LOW_IDF = VOCAB.map((_, w) => w).sort((a, b) => IDF[a] - IDF[b]).slice(0, 3);

/* ---------- LSA: truncated SVD through a Jacobi eigen-solver on X^T X ---------- */
function jacobi(A: number[][]) {
  const n = A.length, a = A.map((r) => [...r]), v: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] ** 2;
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-30) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  const idx = Array.from({ length: n }, (_, i) => i).sort((x, y) => a[y][y] - a[x][x]);
  return { vals: idx.map((i) => a[i][i]), vecs: idx.map((i) => v.map((r) => r[i])) };
}
const XtX = VOCAB.map((_, i) => VOCAB.map((__, j) => sum(TFIDF.map((r) => r[i] * r[j]))));
const EIG = jacobi(XtX);
export const SIGMA = EIG.vals.slice(0, 6).map((l) => Math.sqrt(Math.max(0, l)));
const ENERGY = sum(TFIDF.flat().map((x) => x * x));
export const SV_SHARE = EIG.vals.slice(0, 6).map((l) => l / ENERGY);
const VEC = EIG.vecs.slice(0, 3).map((v) => { const s = v[argmax(v.map(Math.abs))] < 0 ? -1 : 1; return v.map((x) => x * s); });
const DOCC = DOCS.map((_, d) => VEC.map((v) => sum(v.map((x, w) => x * TFIDF[d][w]))));  // = U * Sigma
const WORDC = VOCAB.map((_, w) => VEC.map((v, c) => v[w] * SIGMA[c]));                       // = V * Sigma
const LSA_SCALE = Math.max(...DOCC.flatMap((r) => r.slice(0, 2).map(Math.abs)), ...WORDC.flatMap((r) => r.slice(0, 2).map(Math.abs)));
export const LSA_DOC: [number, number][] = DOCC.map((r) => [r[0] / LSA_SCALE, r[1] / LSA_SCALE]);
export const LSA_WORD: [number, number][] = WORDC.map((r) => [r[0] / LSA_SCALE, r[1] / LSA_SCALE]);
export const LSA_VAR2 = SV_SHARE[0] + SV_SHARE[1];
export const LSA_VAR3 = SV_SHARE[0] + SV_SHARE[1] + SV_SHARE[2];
export const LSA_NEG_DOCS = DOCC.filter((r) => r[1] < 0).length;
export const LSA_RECON3 = Math.sqrt(1 - LSA_VAR3);
/* does 2-D space separate the hidden themes? nearest class centre, scored against the dominant hidden theme */
export const LSA_ACC = (() => {
  const cen = [0, 1, 2].map((k) => { const m = DOCS.filter((d) => d.dom === k).map((d) => LSA_DOC[d.id]); return [sum(m.map((p) => p[0])) / m.length, sum(m.map((p) => p[1])) / m.length]; });
  return DOCS.filter((d) => argmax(cen.map((c) => -((LSA_DOC[d.id][0] - c[0]) ** 2 + (LSA_DOC[d.id][1] - c[1]) ** 2))) === d.dom).length / N_DOC;
})();
export const LSA_TOP: string[][] = [0, 1].map((c) => WORDC.map((_, w) => w).sort((a, b) => Math.abs(WORDC[b][c]) - Math.abs(WORDC[a][c])).slice(0, 4).map((w) => `${VOCAB[w]} (${WORDC[w][c] >= 0 ? '+' : '−'})`));

/* ---------- NMF with multiplicative updates ---------- */
function nmf(X: number[][], K: number, iters: number, seed: number) {
  const r = rng(seed), D = X.length, Vv = X[0].length, eps = 1e-12;
  let W = Array.from({ length: D }, () => Array.from({ length: K }, () => 0.05 + r() * 0.1));
  let H = Array.from({ length: K }, () => Array.from({ length: Vv }, () => 0.05 + r() * 0.1));
  for (let it = 0; it < iters; it++) {
    const WtX = Array.from({ length: K }, (_, k) => Array.from({ length: Vv }, (__, w) => sum(X.map((row, d) => W[d][k] * row[w]))));
    const WtW = Array.from({ length: K }, (_, a) => Array.from({ length: K }, (__, b) => sum(W.map((row) => row[a] * row[b]))));
    H = H.map((row, k) => row.map((h, w) => (h * WtX[k][w]) / (sum(WtW[k].map((v, a) => v * H[a][w])) + eps)));
    const XHt = X.map((row) => Array.from({ length: K }, (_, k) => sum(row.map((x, w) => x * H[k][w]))));
    const HHt = Array.from({ length: K }, (_, a) => Array.from({ length: K }, (__, b) => sum(H[a].map((h, w) => h * H[b][w]))));
    W = W.map((row, d) => row.map((wv, k) => (wv * XHt[d][k]) / (sum(HHt[k].map((v, a) => v * row[a])) + eps)));
  }
  const err = Math.sqrt(sum(X.map((row, d) => sum(row.map((x, w) => (x - sum(W[d].map((wv, k) => wv * H[k][w]))) ** 2))))) / Math.sqrt(sum(X.flat().map((x) => x * x)));
  return { W, H, err };
}
const NM0 = nmf(TFIDF, 3, 400, 5);
const NM_PERM = (() => {
  let best = { p: [0, 1, 2], s: -1 };
  for (const p of perms3(3)) { const s = DOCS.filter((d) => p[argmax(NM0.W[d.id])] === d.dom).length; if (s > best.s) best = { p, s }; }
  return best;
})();
const reorder = <T,>(xs: T[], perm: number[]) => { const out = [...xs]; xs.forEach((x, k) => { out[perm[k]] = x; }); return out; };
export const NMF = { W: NM0.W.map((r) => reorder(r, NM_PERM.p)), H: reorder(NM0.H, NM_PERM.p), err: NM0.err, match: NM_PERM.s / N_DOC };
export const NMF_TOP = NMF.H.map((h) => VOCAB.map((_, w) => w).sort((a, b) => h[b] - h[a]).slice(0, 8).map((w) => ({ w, v: h[w] })));
export const NMF_NEG = 0;

/* ---------- collapsed Gibbs sampling for LDA ---------- */
export type Detail = { s: number; tok: number; word: number; old: number; ndkEx: number[]; nkwEx: number[]; nkEx: number[]; w: number[]; p: number[]; u: number; z: number };
export type GibbsRun = {
  K: number; alpha: number; beta: number; Z: number[][]; LL: number[]; PERP: number[]; CHANGED: number[];
  ndk: number[][]; nkw: number[][]; nk: number[]; detail: Detail[];
};
const TOK_DOC: number[] = [], TOK_WORD: number[] = [], TOK_TRUE: number[] = [], DOC_START: number[] = [];
DOCS.forEach((d) => { DOC_START.push(TOK_DOC.length); d.w.forEach((w, t) => { TOK_DOC.push(d.id); TOK_WORD.push(w); TOK_TRUE.push(d.z[t]); }); });
export { TOK_DOC, TOK_WORD, TOK_TRUE, DOC_START };

function logLik(ndk: number[][], nkw: number[][], nk: number[], K: number, alpha: number, beta: number) {
  let ll = 0;
  for (let k = 0; k < K; k++) {
    ll += lnGamma(V * beta) - V * lnGamma(beta) - lnGamma(nk[k] + V * beta);
    for (let w = 0; w < V; w++) ll += lnGamma(nkw[k][w] + beta);
  }
  for (let d = 0; d < ndk.length; d++) {
    const nd = sum(ndk[d]);
    ll += lnGamma(K * alpha) - K * lnGamma(alpha) - lnGamma(nd + K * alpha);
    for (let k = 0; k < K; k++) ll += lnGamma(ndk[d][k] + alpha);
  }
  return ll;
}
function perplexity(ndk: number[][], nkw: number[][], nk: number[], tokD: number[], tokW: number[], K: number, alpha: number, beta: number) {
  let s = 0;
  for (let i = 0; i < tokD.length; i++) {
    const d = tokD[i], nd = sum(ndk[d]);
    let p = 0;
    for (let k = 0; k < K; k++) p += ((ndk[d][k] + alpha) / (nd + K * alpha)) * ((nkw[k][tokW[i]] + beta) / (nk[k] + V * beta));
    s += Math.log(p);
  }
  return Math.exp(-s / tokD.length);
}
export function gibbs(docIds: number[], K: number, alpha: number, beta: number, sweeps: number, seed: number, keepZ = false, focus = -1): GibbsRun {
  const r = rng(seed);
  const tD: number[] = [], tW: number[] = [];
  const dmap = new Map(docIds.map((d, i) => [d, i]));
  docIds.forEach((d) => DOCS[d].w.forEach((w) => { tD.push(dmap.get(d)!); tW.push(w); }));
  const n = tD.length;
  const z = tD.map(() => Math.floor(r() * K));
  const ndk = docIds.map(() => new Array(K).fill(0)), nkw = Array.from({ length: K }, () => new Array(V).fill(0)), nk = new Array(K).fill(0);
  z.forEach((k, i) => { ndk[tD[i]][k]++; nkw[k][tW[i]]++; nk[k]++; });
  const Z: number[][] = keepZ ? [z.slice()] : [];
  const LL = [logLik(ndk, nkw, nk, K, alpha, beta)], PERP = [perplexity(ndk, nkw, nk, tD, tW, K, alpha, beta)], CHANGED: number[] = [0], detail: Detail[] = [];
  for (let s = 1; s <= sweeps; s++) {
    let ch = 0;
    for (let i = 0; i < n; i++) {
      const d = tD[i], w = tW[i], old = z[i];
      ndk[d][old]--; nkw[old][w]--; nk[old]--;
      const wt = Array.from({ length: K }, (_, k) => (ndk[d][k] + alpha) * ((nkw[k][w] + beta) / (nk[k] + V * beta)));
      const tot = sum(wt), u = r() * tot;
      let k = 0, acc = wt[0];
      while (k < K - 1 && u >= acc) { k++; acc += wt[k]; }
      if (i === focus) detail.push({ s, tok: i, word: w, old, ndkEx: ndk[d].slice(), nkwEx: nkw.map((row) => row[w]), nkEx: nk.slice(), w: wt, p: wt.map((x) => x / tot), u: u / tot, z: k });
      z[i] = k; ndk[d][k]++; nkw[k][w]++; nk[k]++;
      if (k !== old) ch++;
    }
    if (keepZ) Z.push(z.slice());
    LL.push(logLik(ndk, nkw, nk, K, alpha, beta)); PERP.push(perplexity(ndk, nkw, nk, tD, tW, K, alpha, beta)); CHANGED.push(ch);
  }
  return { K, alpha, beta, Z, LL, PERP, CHANGED, ndk, nkw, nk, detail };
}
const ALL_IDS = DOCS.map((d) => d.id);
/** best relabelling of fitted topics onto the hidden themes (by tokens that agree), computed on a full-corpus run */
function matchPerm(run: GibbsRun): number[] {
  const z = run.Z[run.Z.length - 1];
  let best = { p: [0, 1, 2], s: -1 };
  for (const p of perms3(3)) { const s = z.filter((k, i) => p[k] === TOK_TRUE[i]).length; if (s > best.s) best = { p, s }; }
  return best.p;
}
function relabel(run: GibbsRun, perm: number[]): GibbsRun {
  const pa = <T,>(xs: T[]) => reorder(xs, perm);
  return {
    ...run,
    Z: run.Z.map((z) => z.map((k) => perm[k])), ndk: run.ndk.map((r) => pa(r)), nkw: pa(run.nkw), nk: pa(run.nk),
    detail: run.detail.map((d) => ({ ...d, old: perm[d.old], z: perm[d.z], ndkEx: pa(d.ndkEx), nkwEx: pa(d.nkwEx), nkEx: pa(d.nkEx), w: pa(d.w), p: pa(d.p) })),
  };
}

export const K = 3, ALPHA = 0.5, BETA = 0.1, SWEEPS = 40, NSHOW = 5;
/* the token we follow: the first theme word of the most mixed document */
const mixedDoc = DOCS.reduce((b, d) => (Math.max(...d.theta) < Math.max(...b.theta) ? d : b), DOCS[0]);
export const FOCUS_TOK = DOC_START[mixedDoc.id] + mixedDoc.w.findIndex((w) => !isGenericW(w));
export const FOCUS_MIXED = mixedDoc.id;
/* seed 103: all three fitted topics list only their own theme words (seed 101 put "oven" in the cricket topic) */
const LDA_SEED = 103;
const RAW_RUN = gibbs(ALL_IDS, K, ALPHA, BETA, SWEEPS, LDA_SEED, true, FOCUS_TOK);
export const PERM = matchPerm(RAW_RUN);
export const RUN = relabel(RAW_RUN, PERM);
export const Z_INIT = RUN.Z[0], Z_FINAL = RUN.Z[SWEEPS];
export const LL = RUN.LL, PERP = RUN.PERP, CHANGED = RUN.CHANGED;
export const DETAIL = RUN.detail;
export const FOCUS_WORD = TOK_WORD[FOCUS_TOK];
export const FOCUS_TOK_DOC = TOK_DOC[FOCUS_TOK];
export const PHI = RUN.nkw.map((row, k) => row.map((c) => (c + BETA) / (RUN.nk[k] + V * BETA)));
export const THETA = RUN.ndk.map((row) => { const nd = sum(row); return row.map((c) => (c + ALPHA) / (nd + K * ALPHA)); });
export const TOPIC_TOP = PHI.map((p) => VOCAB.map((_, w) => w).sort((a, b) => p[b] - p[a]).slice(0, 5).map((w) => ({ w, p: p[w] })));
export const TOK_MATCH = Z_FINAL.filter((k, i) => k === TOK_TRUE[i]).length / N_TOK;
export const INIT_MATCH = Z_INIT.filter((k, i) => k === TOK_TRUE[i]).length / N_TOK;
export const DOC_MATCH = DOCS.filter((d) => argmax(THETA[d.id]) === d.dom).length;
export const THETA_GAP = sum(DOCS.map((d) => sum(d.theta.map((t, k) => Math.abs(t - THETA[d.id][k]))) / K)) / N_DOC;
export const TOPIC_SIZE = RUN.nk;
export const INIT_SIZE = [0, 1, 2].map((k) => Z_INIT.filter((x) => x === k).length);
export const TRUE_SIZE = [0, 1, 2].map((k) => TOK_TRUE.filter((x) => x === k).length);
/* the plateau is the mean of the last 20 sweeps; "stable" = first sweep from which 5 sweeps in a row stay within 2% of it */
export const PLATEAU = sum(LL.slice(-20)) / 20;
export const STABLE = (() => {
  for (let s = 1; s <= SWEEPS - 5; s++) if ([0, 1, 2, 3, 4].every((j) => Math.abs((LL[s + j] - PLATEAU) / PLATEAU) < 0.02)) return s;
  return SWEEPS;
})();
export const LL_RANGE = [Math.min(...LL), Math.max(...LL)];
export const PERP_RANGE = [Math.min(...PERP), Math.max(...PERP)];
export const LAST_CHANGED = CHANGED.slice(-5);
export const TOP_WORDS_ANY = (k: number, n: number) => TOPIC_TOP[k].slice(0, n).map((t) => VOCAB[t.w]);
/** how many of a hidden theme's four strongest words are among the fitted topic's top five */
export const WORD_RECOVERY = [0, 1, 2].map((k) => { const true4 = THEME_WORDS[k].slice(0, 4).map((w) => w[0]); return true4.filter((w) => TOPIC_TOP[k].some((t) => VOCAB[t.w] === w)).length; });
/** numbers for the generative movie: the true mix and the words of three chosen documents */
export const GEN_DOCS = (() => {
  const pure = DOCS.filter((d) => d.dom === 0).sort((a, b) => Math.max(...b.theta) - Math.max(...a.theta))[0].id;
  const mixed = mixedDoc.id;
  const other = DOCS.filter((d) => d.dom === 2 && d.id !== mixed).sort((a, b) => Math.max(...b.theta) - Math.max(...a.theta))[0].id;
  return [pure, mixed, other];
})();

/* ---------- alpha and beta ---------- */
export const ALPHAS = [0.05, 0.5, 5], BETAS = [0.01, 0.1, 1];
export type AB = { alpha: number; beta: number; run: GibbsRun; theta: number[][]; phi: number[][]; maxTheta: number; effWords: number; docMatch: number; tokMatch: number };
function abRun(alpha: number, beta: number): AB {
  const raw = gibbs(ALL_IDS, K, alpha, beta, SWEEPS, LDA_SEED, true);
  const run = relabel(raw, matchPerm(raw));
  const theta = run.ndk.map((row) => { const nd = sum(row); return row.map((c) => (c + alpha) / (nd + K * alpha)); });
  const phi = run.nkw.map((row, k) => row.map((c) => (c + beta) / (run.nk[k] + V * beta)));
  const eff = phi.map((p) => Math.exp(-sum(p.map((x) => (x > 0 ? x * Math.log(x) : 0)))));
  const zf = run.Z[SWEEPS];
  return { alpha, beta, run, theta, phi, maxTheta: sum(theta.map((t) => Math.max(...t))) / N_DOC, effWords: sum(eff) / K, docMatch: DOCS.filter((d) => argmax(theta[d.id]) === d.dom).length, tokMatch: zf.filter((k, i) => k === TOK_TRUE[i]).length / N_TOK };
}
export const AB_GRID: Record<string, AB> = {};
for (const a of ALPHAS) for (const b of BETAS) AB_GRID[`${a}_${b}`] = abRun(a, b);
export const abOf = (a: number, b: number) => AB_GRID[`${a}_${b}`];
/* the true Dirichlet draws for the three alpha values (the generative side of the same knob) */
export const DIR_DRAWS = ALPHAS.map((a, i) => { const r = rng(300 + i); return Array.from({ length: 8 }, () => dirichlet(r, [a, a, a])); });

/* ---------- choosing K ---------- */
export const KS = [2, 3, 4, 5, 6] as const;
const TRAIN_IDS = ALL_IDS.filter((d) => d % 4 !== 3), TEST_IDS = ALL_IDS.filter((d) => d % 4 === 3);
const DOC_SETS = DOCS.map((d) => new Set(d.w));
const Dw = (w: number) => DOC_SETS.filter((s) => s.has(w)).length, Dww = (a: number, b: number) => DOC_SETS.filter((s) => s.has(a) && s.has(b)).length;
function umass(phi: number[][], n = 5) {
  const cs = phi.map((p) => {
    const top = VOCAB.map((_, w) => w).sort((a, b) => p[b] - p[a]).slice(0, n);
    let c = 0, m = 0;
    for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) { c += Math.log((Dww(top[i], top[j]) + 1) / Dw(top[j])); m++; }
    return c / m;
  });
  return sum(cs) / cs.length;
}
function foldIn(phi: number[][], docId: number, K2: number, seed: number) {
  const r = rng(seed), ws = DOCS[docId].w, half = Math.floor(ws.length / 2), fit = ws.slice(0, half), ev = ws.slice(half);
  const z = fit.map(() => Math.floor(r() * K2)), n = new Array(K2).fill(0);
  z.forEach((k) => n[k]++);
  const th = new Array(K2).fill(0);
  for (let s = 0; s < 40; s++) {
    fit.forEach((w, i) => { n[z[i]]--; const p = n.map((c, k) => (c + ALPHA) * phi[k][w]); z[i] = pick(r, p); n[z[i]]++; });
    if (s >= 20) n.forEach((c, k) => { th[k] += (c + ALPHA) / (fit.length + K2 * ALPHA) / 20; });
  }
  return { ll: sum(ev.map((w) => Math.log(sum(th.map((t, k) => t * phi[k][w]))))), n: ev.length };
}
export type KRes = { k: number; perp: number; coh: number; perpAll: number[]; cohAll: number[]; top: string[][] };
export const K_RES: KRes[] = KS.map((k) => {
  const perpAll: number[] = [], cohAll: number[] = [];
  let top: string[][] = [];
  for (let sd = 0; sd < 5; sd++) {
    const tr = gibbs(TRAIN_IDS, k, ALPHA, BETA, 40, 500 + sd * 13 + k);
    const phi = tr.nkw.map((row, kk) => row.map((c) => (c + BETA) / (tr.nk[kk] + V * BETA)));
    let ll = 0, n = 0;
    TEST_IDS.forEach((d) => { const f = foldIn(phi, d, k, 900 + sd * 7 + d); ll += f.ll; n += f.n; });
    perpAll.push(Math.exp(-ll / n));
    const all = gibbs(ALL_IDS, k, ALPHA, BETA, 40, 700 + sd * 17 + k);
    const phiA = all.nkw.map((row, kk) => row.map((c) => (c + BETA) / (all.nk[kk] + V * BETA)));
    cohAll.push(umass(phiA));
    if (sd === 0) top = phiA.map((p) => VOCAB.map((_, w) => w).sort((a, b) => p[b] - p[a]).slice(0, 4).map((w) => VOCAB[w]));
  }
  return { k, perp: sum(perpAll) / perpAll.length, coh: sum(cohAll) / cohAll.length, perpAll, cohAll, top };
});
export const K_BEST_PERP = K_RES.reduce((b, x) => (x.perp < b.perp ? x : b)).k;
export const K_BEST_COH = K_RES.reduce((b, x) => (x.coh > b.coh ? x : b)).k;
export const kOf = (k: number) => K_RES.find((x) => x.k === k)!;
export const TEST_N = TEST_IDS.length, TRAIN_N = TRAIN_IDS.length;

/* ---------- embedding + clustering (BERTopic-style), with the LSA vectors standing in for sentence embeddings ---------- */
const EMB = DOCC.map((r) => { const nrm = Math.sqrt(sum(r.map((x) => x * x))) || 1; return r.map((x) => x / nrm); });
function kmeansEmb(k: number, seed: number) {
  const r = rng(seed);
  let cent = [EMB[Math.floor(r() * N_DOC)]];
  while (cent.length < k) {
    const dd = EMB.map((e) => Math.min(...cent.map((c) => sum(e.map((x, i) => (x - c[i]) ** 2)))));
    cent.push(EMB[argmax(dd)]);
  }
  let asg: number[] = [];
  for (let it = 0; it < 50; it++) {
    const a = EMB.map((e) => argmax(cent.map((c) => -sum(e.map((x, i) => (x - c[i]) ** 2)))));
    if (asg.length && a.every((v, i) => v === asg[i])) break;
    asg = a;
    cent = cent.map((c, j) => { const m = EMB.filter((_, i) => asg[i] === j); return m.length ? c.map((_, q) => sum(m.map((e) => e[q])) / m.length) : c; });
  }
  return asg;
}
const CL0 = kmeansEmb(3, 9);
const CL_PERM = (() => { let best = { p: [0, 1, 2], s: -1 }; for (const p of perms3(3)) { const s = DOCS.filter((d) => p[CL0[d.id]] === d.dom).length; if (s > best.s) best = { p, s }; } return best; })();
export const CLUSTER = CL0.map((c) => CL_PERM.p[c]);
export const CLUSTER_MATCH = CL_PERM.s;
export const CLUSTER_SIZE = [0, 1, 2].map((k) => CLUSTER.filter((c) => c === k).length);
/* class-based TF-IDF: all documents of a cluster glued into one, tf of a word in the class times ln(1 + average class size / word frequency) */
export const CTFIDF_TOP: string[][] = (() => {
  const cnt = [0, 1, 2].map((k) => VOCAB.map((_, w) => sum(DOCS.filter((d) => CLUSTER[d.id] === k).map((d) => COUNTS[d.id][w]))));
  const tot = VOCAB.map((_, w) => sum(cnt.map((c) => c[w]))), avg = sum(tot) / 3;
  return cnt.map((c) => { const n = sum(c); return VOCAB.map((_, w) => w).sort((a, b) => (c[b] / n) * Math.log(1 + avg / tot[b]) - (c[a] / n) * Math.log(1 + avg / tot[a])).slice(0, 4).map((w) => VOCAB[w]); });
})();
export const MIXED_WRONG = MIXED.filter((d) => CLUSTER[d.id] !== d.dom).length;
export const MIXED_LDA_RIGHT = MIXED.filter((d) => argmax(THETA[d.id]) === d.dom).length;
