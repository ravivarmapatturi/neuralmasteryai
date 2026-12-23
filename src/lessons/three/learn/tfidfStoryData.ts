/**
 * Every number in the TF-IDF search lesson. One tiny query ("red apple") against six made-up documents.
 * All of it is computed here; only the documents, the query and the BM25-style saturation constant k (labelled as
 * illustrative) are typed in.
 */
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);

/* ================= corpus ================= */
export const RAW = [
  'the red apple is sweet',
  'the green apple tree is tall',
  'the red car has red wheels',
  'the farm sells apple pie and apple cider and the red barn is the oldest on the hill',
  'the green bus is fast',
  'the apple apple apple apple apple',
];
export const NAME = ['sweet apple', 'apple tree', 'red car', 'long farm page', 'green bus', 'apple spam'];
export const tokenize = (s: string) => s.toLowerCase().match(/[a-z]+/g) ?? [];
export const DOCS = RAW.map(tokenize);
export const N = DOCS.length;
export const LEN = DOCS.map((d) => d.length);
export const AVG = LEN.reduce((a, b) => a + b, 0) / N;
export const QUERY = ['red', 'apple'];
export const VOCAB = [...new Set(DOCS.flat())].sort();
export const V = VOCAB.length;
export const vi = (w: string) => VOCAB.indexOf(w);
export const cnt = (d: number, w: string) => DOCS[d].filter((x) => x === w).length;
export const BOW = DOCS.map((_, d) => VOCAB.map((w) => cnt(d, w)));
export const DF = VOCAB.map((_, j) => BOW.filter((r) => r[j] > 0).length);
export const df = (w: string) => DF[vi(w)];

/* ================= inverted index ================= */
export type Post = { d: number; c: number };
/** term -> postings (document number from 1, count), documents in order */
export const INDEX: Record<string, Post[]> = Object.fromEntries(VOCAB.map((w) => [w, DOCS.map((_, d) => ({ d: d + 1, c: cnt(d, w) })).filter((p) => p.c > 0)]));
/** documents that share at least one word with the query: the candidate set */
export const CAND = [...new Set(QUERY.flatMap((w) => INDEX[w].map((p) => p.d)))].sort((a, b) => a - b);
export const SKIPPED = DOCS.map((_, i) => i + 1).filter((d) => !CAND.includes(d));
export const TOTAL_POSTINGS = VOCAB.reduce((s, w) => s + INDEX[w].length, 0);

/* ================= term frequency variants ================= */
export const tfRaw = (c: number) => c;
export const tfLog = (c: number) => (c > 0 ? 1 + Math.log(c) : 0);
export const tfNorm = (c: number, len: number) => c / len;
export const TF_EX = [0, 3, 5].map((d) => { const c = cnt(d, 'apple'), len = LEN[d]; return { d: d + 1, c, len, raw: tfRaw(c), log: tfLog(c), norm: tfNorm(c, len) }; });

/* ================= idf variants ================= */
export const idfPlain = (dfv: number) => Math.log(N / dfv);
export const idfSmooth = (dfv: number) => Math.log((N + 1) / (dfv + 1)) + 1;
export const IDF_UNSEEN = idfSmooth(0);
export const IDF = DF.map(idfPlain);
export const IDFS = DF.map(idfSmooth);
export const idf = (w: string) => IDF[vi(w)];
export const idfs = (w: string) => IDFS[vi(w)];
/** words used as idf examples, rarest to commonest */
export const IDF_WORDS = ['sweet', 'apple', 'red', 'is', 'the'];

/* ================= tf-idf vectors (raw count x ln(N/df)) ================= */
export const W = DOCS.map((_, d) => VOCAB.map((_, j) => BOW[d][j] * IDF[j]));
export const WS = DOCS.map((_, d) => VOCAB.map((_, j) => BOW[d][j] * IDFS[j]));
/** query vector: each query word once, same idf */
export const Q = VOCAB.map((w, j) => (QUERY.includes(w) ? IDF[j] : 0));
export const QS = VOCAB.map((w, j) => (QUERY.includes(w) ? IDFS[j] : 0));
export const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
export const norm = (a: number[]) => Math.hypot(...a);
export const cosine = (a: number[], b: number[]) => dot(a, b) / (norm(a) * norm(b));
export const DOT = W.map((w) => dot(Q, w));
export const NRM = W.map(norm);
export const QN = norm(Q);
export const COS = W.map((w) => cosine(Q, w));
export const RANK = COS.map((c, i) => ({ d: i + 1, c })).sort((a, b) => b.c - a.c);
export const COS_S = WS.map((w) => cosine(QS, w));
export const RANK_S = COS_S.map((c, i) => ({ d: i + 1, c })).sort((a, b) => b.c - a.c);
/** the hand example for the cosine step: document 1 */
export const H1 = (() => {
  const d = 0, parts = QUERY.map((w) => ({ w, q: IDF[vi(w)], d: W[d][vi(w)] }));
  const dt = parts.reduce((s, p) => s + p.q * p.d, 0);
  return { parts, dot: dt, qn: QN, dn: NRM[d], cos: dt / (QN * NRM[d]) };
})();
/** the other query-sharing pair, document 6 (spam) */
export const H6 = (() => {
  const d = 5, parts = QUERY.map((w) => ({ w, q: IDF[vi(w)], d: W[d][vi(w)] }));
  const dt = parts.reduce((s, p) => s + p.q * p.d, 0);
  return { parts, dot: dt, dn: NRM[d], cos: dt / (QN * NRM[d]) };
})();
/** nonzero entries of a document's tf-idf vector, vocabulary order */
export const NZ = (d: number) => VOCAB.map((w, j) => ({ w, j, c: BOW[d][j], idf: IDF[j], wt: W[d][j] })).filter((o) => o.c > 0);

/* ================= length normalisation ================= */
/** document 4 (long) against document 1 (short): the dot product alone versus cosine */
export const LN = [0, 3, 5].map((d) => ({ d: d + 1, len: LEN[d], dot: DOT[d], nrm: NRM[d], cos: COS[d] }));
export const DOT_RANK = DOT.map((v, i) => ({ d: i + 1, v })).sort((a, b) => b.v - a.v);
/** the same score with tf as a share of the document (count / length), no vector norm */
export const SHARE = DOCS.map((_, d) => QUERY.reduce((s, w) => s + (cnt(d, w) / LEN[d]) * IDF[vi(w)], 0));
export const SHARE_RANK = SHARE.map((v, i) => ({ d: i + 1, v })).sort((a, b) => b.v - a.v);

/* ================= stop words ================= */
export const STOP = ['the', 'is'];
/** ranking if "the" and "is" are dropped before indexing: weights of the other words are untouched */
export const W_NOSTOP = W.map((w) => w.map((x, j) => (STOP.includes(VOCAB[j]) ? 0 : x)));
export const COS_NOSTOP = W_NOSTOP.map((w) => cosine(Q, w));
export const SAME_NOSTOP = COS.map((c, i) => Math.abs(c - COS_NOSTOP[i]) < 1e-12);
/** cosine if "the" is dropped but "is" kept: only the zero-weight word is removed, so nothing moves */
export const COS_NO_THE = W.map((w) => w.map((x, j) => (VOCAB[j] === 'the' ? 0 : x))).map((w) => cosine(Q, w));
export const NO_THE_SAME = COS.every((c, i) => Math.abs(c - COS_NO_THE[i]) < 1e-12);
export const THE_ROW = DOCS.map((_, d) => ({ d: d + 1, c: BOW[d][vi('the')], wt: W[d][vi('the')], wts: WS[d][vi('the')] }));

/* ================= limits ================= */
/** document 6 weight of "apple" as the count grows: linear in tf-idf, saturating in the BM25-style curve */
export const K1 = 1.2; // illustrative constant, set by hand (not fitted)
export const sat = (c: number) => (c * (K1 + 1)) / (c + K1);
export const SAT = [1, 2, 3, 4, 5, 10].map((c) => ({ c, lin: c * idf('apple'), sat: sat(c) * idf('apple'), satRaw: sat(c) }));
/** a longer page repeating the same count looks the same to tf-idf cosine only through the norm; the raw dot ignores length */
export const LIMIT = { spamBeatsSweet: COS[5] > COS[0], spamRank: RANK.findIndex((r) => r.d === 6) + 1, sweetRank: RANK.findIndex((r) => r.d === 1) + 1 };
