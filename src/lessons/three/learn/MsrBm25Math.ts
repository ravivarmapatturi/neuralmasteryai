/** BM25 toy: saturation curves, length normalisation, and a 4-document ranking against raw-count TF-IDF. */
export const MSR_N = 1000, MSR_AVGDL = 100;
export const msrBmIdf = (df: number) => Math.log(1 + (MSR_N - df + 0.5) / (df + 0.5));
export const msrBmTf = (tf: number, len: number, k1 = 1.2, b = 0.75) => (tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * len) / MSR_AVGDL));
/** the Learn page's benchmark: N 1000, df 100, tf 3, |D| = avgdl */
export const MSR_BENCH = { idf: msrBmIdf(100), tfPart: msrBmTf(3, 100), score: msrBmIdf(100) * msrBmTf(3, 100), score30: msrBmIdf(100) * msrBmTf(30, 100) };
export const MSR_TERMS = [{ w: 'neural', df: 50 }, { w: 'ranking', df: 200 }];
export const MSR_BM_DOCS = [
  { id: 'D1', note: 'on-topic article', tf: [3, 2], len: 100 },
  { id: 'D2', note: 'keyword-stuffed page', tf: [20, 0], len: 400 },
  { id: 'D3', note: 'short abstract', tf: [1, 1], len: 30 },
  { id: 'D4', note: 'long survey', tf: [6, 4], len: 300 },
];
export const msrTfidfRaw = (d: (typeof MSR_BM_DOCS)[number]) => d.tf.reduce((s, tf, i) => s + tf * Math.log(MSR_N / MSR_TERMS[i].df), 0);
export const msrBm25 = (d: (typeof MSR_BM_DOCS)[number], k1 = 1.2, b = 0.75) => d.tf.reduce((s, tf, i) => s + msrBmIdf(MSR_TERMS[i].df) * msrBmTf(tf, d.len, k1, b), 0);
export const MSR_BM_TABLE = MSR_BM_DOCS.map((d) => ({ id: d.id, tfidf: msrTfidfRaw(d), bm25: msrBm25(d), bm25b0: msrBm25(d, 1.2, 0) }));
