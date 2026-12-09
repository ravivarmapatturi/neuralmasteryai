/** TF-IDF toy, same four documents as the Learn page: TF = count/length, IDF = ln(N/df), score = Σ TF·IDF, plus cosine. */
export const MSR_DOCS = [
  { id: 'D1', text: 'machine learning is powerful' },
  { id: 'D2', text: 'deep learning is part of machine learning' },
  { id: 'D3', text: 'machine learning improves search' },
  { id: 'D4', text: 'cooking food is fun' },
];
const toks = MSR_DOCS.map((d) => d.text.split(' '));
export const MSR_VOCAB = [...new Set(toks.flat())];
export const msrTf = (d: number, w: string) => toks[d].filter((x) => x === w).length / toks[d].length;
export const msrDf = (w: string) => toks.filter((t) => t.includes(w)).length;
export const msrIdf = (w: string) => { const df = msrDf(w); return df ? Math.log(MSR_DOCS.length / df) : 0; };
export const msrScore = (d: number, q: string) => q.split(' ').reduce((s, w) => s + msrTf(d, w) * msrIdf(w), 0);
const vec = (d: number) => MSR_VOCAB.map((w) => msrTf(d, w) * msrIdf(w));
const qvec = (q: string) => { const t = q.split(' '); return MSR_VOCAB.map((w) => (t.filter((x) => x === w).length / t.length) * msrIdf(w)); };
const cos = (a: number[], b: number[]) => { const d = a.reduce((s, x, i) => s + x * b[i], 0), n = Math.hypot(...a) * Math.hypot(...b); return n ? d / n : 0; };
export const msrCos = (d: number, q: string) => cos(vec(d), qvec(q));
export const MSR_QUERIES = ['machine learning', 'learning', 'deep learning'] as const;
export const MSR_TABLE = MSR_QUERIES.map((q) => ({ q, score: MSR_DOCS.map((_, d) => msrScore(d, q)), cos: MSR_DOCS.map((_, d) => msrCos(d, q)) }));
