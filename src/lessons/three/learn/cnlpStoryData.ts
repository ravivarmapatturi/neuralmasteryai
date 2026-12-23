/**
 * Every number in the classical-NLP lesson. One tiny corpus of six made-up movie-review sentences (three positive, three
 * negative), run through every classical tool: tokens, counts, TF-IDF, a bigram language model, naive Bayes, co-occurrence
 * embeddings, a skip-gram step, byte-pair merges, an HMM tagger and span scoring. All of it is computed here; the only things
 * typed in are the sentences, the labels, and a few hand-set weights (marked where they appear).
 */
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const n2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) || r === 0 ? 0 : r).toFixed(d).replace('-', '−'); };
export const n3 = (v: number) => n2(v, 3);
export const n4 = (v: number) => n2(v, 4);
export const frac = (a: number, b: number) => `${a}/${b}`;

/* ================= the corpus ================= */
export const RAW = ['Great film, loved the acting!', 'The plot was great.', 'Loved the great ending.', 'Boring film, terrible acting.', 'The plot was boring and slow.', 'Terrible, slow ending.'];
export const LABEL = ['pos', 'pos', 'pos', 'neg', 'neg', 'neg'] as const;
export type Lab = 'pos' | 'neg';
/** lowercase, then split into letter runs: punctuation disappears */
export const tokenize = (s: string): string[] => s.toLowerCase().match(/[a-z]+/g) ?? [];
export const DOCS = RAW.map(tokenize);
export const N = DOCS.length;
export const VOCAB = [...new Set(DOCS.flat())].sort();
export const V = VOCAB.length;
export const TOKENS = DOCS.reduce((s, d) => s + d.length, 0);
/** tokenising one sentence in steps, for the first scene */
export const TOK_STEP = (() => {
  const s = 'Don’t miss "Dr. Who", 2 pm!';
  const lower = s.toLowerCase();
  const naive = lower.split(' ');
  const tokens = lower.match(/[a-z]+(?:’[a-z]+)?|\d+|[.,!"]/g) ?? [];
  return { s, lower, naive, tokens };
})();
/** crude suffix stripping versus a dictionary base form */
export const STEM_DEMO: { w: string; stem: string; lemma: string }[] = (() => {
  const strip = (w: string) => w.replace(/(ing|ed|es|s)$/, '');
  const lem: Record<string, string> = { better: 'good', loved: 'love', studies: 'study', running: 'run', universities: 'university' };
  return ['running', 'loved', 'studies', 'better', 'universities'].map((w) => ({ w, stem: strip(w), lemma: lem[w] }));
})();

/* ================= bag of words ================= */
export const COUNT = (d: string[]) => VOCAB.map((w) => d.filter((x) => x === w).length);
export const BOW = DOCS.map(COUNT);
export const DF = VOCAB.map((_, j) => BOW.filter((r) => r[j] > 0).length);
export const vi = (w: string) => VOCAB.indexOf(w);
export const BOW_SWAP = { a: ['plot', 'was', 'great'], b: ['great', 'was', 'plot'] };

/* ================= TF-IDF ================= */
export const IDF = DF.map((df) => Math.log(N / df));
export const TFIDF = DOCS.map((d, i) => VOCAB.map((_, j) => (BOW[i][j] / d.length) * IDF[j]));
/** worked example: document 2 ("the plot was great"), words the / plot / great */
export const TF_EX = (() => {
  const i = 1, d = DOCS[i];
  return ['the', 'plot', 'great'].map((w) => { const j = vi(w), tf = BOW[i][j] / d.length; return { w, c: BOW[i][j], len: d.length, tf, df: DF[j], idf: IDF[j], tfidf: tf * IDF[j] }; });
})();
export const norm = (v: number[]) => Math.hypot(...v);
export const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
export const cosine = (a: number[], b: number[]) => dot(a, b) / (norm(a) * norm(b));
export const TFIDF_COS = { a: 0, b: 2, v: cosine(TFIDF[0], TFIDF[2]), c: 3, v2: cosine(TFIDF[0], TFIDF[3]), cb: cosine(BOW[0], BOW[2]) };

/* ================= bigram language model ================= */
export const S = '<s>', E = '</s>';
export const SENT = DOCS.map((d) => [S, ...d, E]);
export const UNI = new Map<string, number>(), BI = new Map<string, number>();
for (const s of SENT) s.forEach((w, i) => { if (i < s.length - 1) UNI.set(w, (UNI.get(w) ?? 0) + 1); if (i > 0) BI.set(`${s[i - 1]} ${w}`, (BI.get(`${s[i - 1]} ${w}`) ?? 0) + 1); });
export const cU = (w: string) => UNI.get(w) ?? 0;
export const cB = (a: string, b: string) => BI.get(`${a} ${b}`) ?? 0;
/** vocabulary of the model: the words plus the end marker */
export const VLM = V + 1;
export const pMLE = (a: string, b: string) => cB(a, b) / cU(a);
export const pADD = (a: string, b: string) => (cB(a, b) + 1) / (cU(a) + VLM);
export const LM_TEXT = ['the', 'plot', 'was', 'great'];
export const LM_UNSEEN = ['the', 'film', 'was', 'great'];
export const lmRows = (words: string[], p: (a: string, b: string) => number) => {
  const seq = [S, ...words, E], out: { a: string; b: string; c: number; ca: number; p: number }[] = [];
  for (let i = 1; i < seq.length; i++) out.push({ a: seq[i - 1], b: seq[i], c: cB(seq[i - 1], seq[i]), ca: cU(seq[i - 1]), p: p(seq[i - 1], seq[i]) });
  return out;
};
export const LM_A = lmRows(LM_TEXT, pMLE), LM_B = lmRows(LM_UNSEEN, pMLE), LM_C = lmRows(LM_UNSEEN, pADD), LM_D = lmRows(LM_TEXT, pADD);
export const prod = (r: { p: number }[]) => r.reduce((s, x) => s * x.p, 1);
export const PA = prod(LM_A), PB = prod(LM_B), PC = prod(LM_C), PD = prod(LM_D);
export const NTOK_LM = LM_C.length; // 4 words + </s>
export const ppl = (p: number) => p ** (-1 / NTOK_LM);
export const PPL_C = ppl(PC), PPL_D = ppl(PD);
export const LOGP_C = LM_C.map((r) => Math.log2(r.p));
export const PPL_FROM_LOG = 2 ** (-LOGP_C.reduce((s, x) => s + x, 0) / NTOK_LM);
/** the 'the' row of the bigram table */
export const THE_ROW = [...new Set([...BI.keys()].filter((k) => k.startsWith('the ')).map((k) => k.slice(4)))].map((w) => ({ w, c: cB('the', w) })).sort((a, b) => b.c - a.c || a.w.localeCompare(b.w));
/** uniform-guess perplexity = vocabulary size */
export const PPL_UNIFORM = VLM;

/* ================= naive Bayes ================= */
export const CLS: Lab[] = ['pos', 'neg'];
export const IDXS = (c: Lab) => DOCS.map((_, i) => i).filter((i) => LABEL[i] === c);
export const PRIOR = { pos: IDXS('pos').length / N, neg: IDXS('neg').length / N };
export const WC = (c: Lab) => VOCAB.map((w) => IDXS(c).reduce((s, i) => s + DOCS[i].filter((x) => x === w).length, 0));
export const WCOUNT = { pos: WC('pos'), neg: WC('neg') };
export const CTOT = { pos: WCOUNT.pos.reduce((a, b) => a + b, 0), neg: WCOUNT.neg.reduce((a, b) => a + b, 0) };
export const pw = (w: string, c: Lab) => (WCOUNT[c][vi(w)] + 1) / (CTOT[c] + V);
export const NB_TEST = ['great plot but slow', 'terrible plot'];
export function nbScore(words: string[], c: Lab) {
  const known = words.filter((w) => VOCAB.includes(w));
  const terms = known.map((w) => ({ w, c: WCOUNT[c][vi(w)], p: pw(w, c), lg: Math.log(pw(w, c)) }));
  const lp = Math.log(PRIOR[c]);
  return { known, terms, lp, total: lp + terms.reduce((s, t) => s + t.lg, 0), prod: PRIOR[c] * terms.reduce((s, t) => s * t.p, 1) };
}
export const nbPredict = (words: string[]): Lab => (nbScore(words, 'pos').total >= nbScore(words, 'neg').total ? 'pos' : 'neg');
export const NB_HAND = tokenize('great plot but slow');
export const NB_H = { pos: nbScore(NB_HAND, 'pos'), neg: nbScore(NB_HAND, 'neg') };
export const NB_POST = (() => { const a = Math.exp(NB_H.pos.total), b = Math.exp(NB_H.neg.total); return { pos: a / (a + b), neg: b / (a + b) }; })();
/** held-out sentences for evaluation */
export const HELD: { text: string; y: Lab }[] = [
  { text: 'Loved the plot', y: 'pos' }, { text: 'Slow and boring film', y: 'neg' }, { text: 'Great acting, terrible ending', y: 'neg' },
  { text: 'The film was great', y: 'pos' }, { text: 'Terrible plot and boring acting', y: 'neg' }, { text: 'The ending was slow but great', y: 'pos' },
].map((h) => ({ ...h, y: h.y as Lab }));
export const HELD_PRED = HELD.map((h) => nbPredict(tokenize(h.text)));
export const CONF = (() => {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  HELD.forEach((h, i) => { const p = HELD_PRED[i]; if (h.y === 'pos' && p === 'pos') tp++; else if (h.y === 'neg' && p === 'pos') fp++; else if (h.y === 'pos' && p === 'neg') fn++; else tn++; });
  const prec = tp / (tp + fp), rec = tp / (tp + fn), f1 = (2 * prec * rec) / (prec + rec), acc = (tp + tn) / HELD.length;
  return { tp, fp, fn, tn, prec, rec, f1, acc };
})();

/* ================= co-occurrence embeddings ================= */
/** count of word pairs that stand within one position of each other in a sentence */
export const COOC = VOCAB.map(() => VOCAB.map(() => 0));
for (const d of DOCS) d.forEach((w, i) => { for (const k of [i - 1, i + 1]) if (k >= 0 && k < d.length) COOC[vi(w)][vi(d[k])]++; });
export const COOC_ROW = (w: string) => COOC[vi(w)];
/** every pair of different words, with cosine of their co-occurrence rows */
export const SIMS = (() => {
  const out: { a: string; b: string; s: number }[] = [];
  for (let i = 0; i < V; i++) for (let j = i + 1; j < V; j++) { if (!norm(COOC[i]) || !norm(COOC[j])) continue; out.push({ a: VOCAB[i], b: VOCAB[j], s: cosine(COOC[i], COOC[j]) }); }
  return out.sort((x, y) => y.s - x.s);
})();
export const sim = (a: string, b: string) => cosine(COOC_ROW(a), COOC_ROW(b));
export const PAIRS_SHOWN: [string, string][] = [['boring', 'terrible'], ['great', 'loved'], ['great', 'slow'], ['boring', 'great']];
/** the contexts a word is seen with, in words */
export const NEIGH = (w: string) => { const out: string[] = []; for (const d of DOCS) d.forEach((x, i) => { if (x === w) { if (i > 0) out.push(d[i - 1]); if (i < d.length - 1) out.push(d[i + 1]); } }); return out; };

/* ================= skip-gram, one step ================= */
export const SG_WORDS = ['the', 'plot', 'was', 'great', 'boring', 'slow'];
export const SG_PAIRS = (() => { const d = ['the', 'plot', 'was', 'great'], out: [string, string][] = []; d.forEach((c, i) => { for (const k of [i - 1, i + 1]) if (k >= 0 && k < d.length) out.push([c, d[k]]); }); return out; })();
/** hand-set starting vectors, two numbers each (a trained model starts random); u = word as centre, v = word as context */
export const SG_U: Record<string, number[]> = { the: [0.2, 0.1], plot: [0.1, 0.4], was: [0.3, -0.2], great: [-0.1, 0.2], boring: [0.2, -0.3], slow: [0.0, -0.2] };
export const SG_V: Record<string, number[]> = { the: [0.1, 0.0], plot: [0.2, 0.3], was: [-0.2, 0.1], great: [0.0, 0.2], boring: [0.3, -0.1], slow: [-0.1, -0.2] };
export const SG_LR = 0.5;
export const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((x) => Math.exp(x - m)), s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); };
/** centre "was", target "great" */
export const SG = (() => {
  const c = 'was', t = 'great', u = SG_U[c];
  const z = SG_WORDS.map((w) => dot(SG_V[w], u)), p = softmax(z), e = z.map(Math.exp), sumE = e.reduce((a, b) => a + b, 0);
  const y = SG_WORDS.map((w) => (w === t ? 1 : 0)), err = p.map((q, j) => q - y[j]);
  const gu = [0, 1].map((k) => SG_WORDS.reduce((s, w, j) => s + err[j] * SG_V[w][k], 0));
  const u2 = u.map((x, k) => x - SG_LR * gu[k]);
  const V2b = SG_WORDS.map((w, j) => SG_V[w].map((x, k) => x - SG_LR * err[j] * u[k]));
  const z2 = SG_WORDS.map((_w, j) => dot(V2b[j], u2)), p2 = softmax(z2), jt = SG_WORDS.indexOf(t);
  return { c, t, u, z, e, sumE, p, err, gu, u2, V2: V2b, z2, p2, jt, loss: -Math.log(p[jt]), loss2: -Math.log(p2[jt]) };
})();

/* ================= byte-pair encoding ================= */
export const BPE_WORDS: [string, number][] = [['low', 5], ['lower', 2], ['newest', 6], ['widest', 3]];
export type Pair = [string, string];
type Seg = { sym: string[]; n: number };
export const bpeStart = (): Seg[] => BPE_WORDS.map(([w, n]) => ({ sym: [...w.split(''), '_'], n }));
export const pairCounts = (segs: Seg[]) => { const m = new Map<string, number>(); for (const s of segs) for (let i = 0; i < s.sym.length - 1; i++) { const k = `${s.sym[i]}|${s.sym[i + 1]}`; m.set(k, (m.get(k) ?? 0) + s.n); } return m; };
export const applyMerge = (segs: Seg[], p: Pair): Seg[] => segs.map((s) => { const sym: string[] = []; for (let i = 0; i < s.sym.length; i++) { if (i < s.sym.length - 1 && s.sym[i] === p[0] && s.sym[i + 1] === p[1]) { sym.push(p[0] + p[1]); i++; } else sym.push(s.sym[i]); } return { ...s, sym }; });
export const BPE = (() => {
  let segs = bpeStart(); const steps: { pair: Pair; count: number; top: [string, number][]; segs: Seg[] }[] = [];
  for (let k = 0; k < 6; k++) {
    const m = pairCounts(segs), all = [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const [key, count] = all[0], pair = key.split('|') as Pair;
    segs = applyMerge(segs, pair);
    steps.push({ pair, count, top: all.slice(0, 4).map(([k2, c]) => [k2.replace('|', ' + '), c] as [string, number]), segs });
  }
  return { start: bpeStart(), steps, merges: steps.map((s) => s.pair) };
})();
/** segment a new word with the learned merges, in order */
export const bpeSegment = (w: string) => { let segs: Seg[] = [{ sym: [...w.split(''), '_'], n: 1 }]; const trace = [segs[0].sym.slice()]; for (const m of BPE.merges) { segs = applyMerge(segs, m); trace.push(segs[0].sym.slice()); } return { final: segs[0].sym, trace }; };
export const BPE_NEW = 'lowest';
export const BPE_SEG = bpeSegment(BPE_NEW);
export const BPE_SEG2 = bpeSegment('newer');
export const CHARS = new Set(BPE_WORDS.flatMap(([w]) => w.split(''))).size + 1;

/* ================= HMM part-of-speech tagging ================= */
export const TAGS = ['PRON', 'MODAL', 'VERB', 'NOUN'] as const;
export const HMM_WORDS = ['they', 'can', 'fish'];
export const START = [0.6, 0.05, 0.15, 0.2];
export const TRANS = [[0.01, 0.4, 0.49, 0.1], [0.05, 0.01, 0.9, 0.04], [0.2, 0.01, 0.09, 0.7], [0.1, 0.2, 0.4, 0.3]];
export const EMIT: Record<string, number>[] = [{ they: 0.3 }, { can: 0.2 }, { can: 0.3, fish: 0.2 }, { can: 0.05, fish: 0.1 }];
export const em = (t: number, w: string) => EMIT[t][w] ?? 0;
export const VIT = (() => {
  const n = HMM_WORDS.length, p: number[][] = [START.map((s, t) => s * em(t, HMM_WORDS[0]))], back: number[][] = [[0, 0, 0, 0]];
  const cand: number[][][] = [[]];
  for (let i = 1; i < n; i++) {
    const row: number[] = [], b: number[] = [], cs: number[][] = [];
    for (let t = 0; t < 4; t++) {
      const c = [0, 1, 2, 3].map((q) => p[i - 1][q] * TRANS[q][t]); let arg = 0;
      c.forEach((v, q) => { if (v > c[arg]) arg = q; });
      row.push(c[arg] * em(t, HMM_WORDS[i])); b.push(arg); cs.push(c);
    }
    p.push(row); back.push(b); cand.push(cs);
  }
  let last = 0; for (let t = 1; t < 4; t++) if (p[n - 1][t] > p[n - 1][last]) last = t;
  const path = [last]; for (let i = n - 1; i > 0; i--) path.unshift(back[i][path[0]]);
  return { p, back, cand, path, prob: p[n - 1][last] };
})();
/** greedy tagger: the best single tag word by word */
export const GREEDY = (() => {
  const path: number[] = []; let prob = 1;
  HMM_WORDS.forEach((w, i) => { let best = -1, arg = 0; for (let t = 0; t < 4; t++) { const v = (i === 0 ? START[t] : TRANS[path[i - 1]][t]) * em(t, w); if (v > best) { best = v; arg = t; } } path.push(arg); prob *= best; });
  return { path, prob };
})();
/** the product of one specific tag path */
export const pathProb = (path: number[]) => path.reduce((pr, t, i) => pr * (i === 0 ? START[t] : TRANS[path[i - 1]][t]) * em(t, HMM_WORDS[i]), 1);
export const N_PATHS = 4 ** HMM_WORDS.length;
export const ALL_PATHS = (() => { const out: { path: number[]; p: number }[] = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) { const p = pathProb([a, b, c]); if (p > 0) out.push({ path: [a, b, c], p }); } return out.sort((x, y) => y.p - x.p); })();

/* ================= NER spans and evaluation ================= */
export const NER_TOK = ['Ada', 'Lovelace', 'met', 'Charles', 'Babbage', 'in', 'London', 'in', '1833'];
export const NER_GOLD = ['B-PER', 'I-PER', 'O', 'B-PER', 'I-PER', 'O', 'B-LOC', 'O', 'B-DATE'];
export const NER_PRED = ['B-PER', 'I-PER', 'O', 'B-PER', 'O', 'O', 'B-LOC', 'O', 'B-DATE'];
export type Span = { s: number; e: number; lab: string };
export const spans = (tags: string[]): Span[] => {
  const out: Span[] = []; let cur: Span | null = null;
  tags.forEach((t, i) => {
    if (t.startsWith('B-') || (t.startsWith('I-') && (!cur || cur.lab !== t.slice(2)))) { if (cur) out.push(cur); cur = { s: i, e: i, lab: t.slice(2) }; }
    else if (t.startsWith('I-') && cur) cur.e = i;
    else { if (cur) out.push(cur); cur = null; }
  });
  if (cur) out.push(cur);
  return out;
};
export const spanKey = (s: Span) => `${s.s}-${s.e}-${s.lab}`;
export const SP_GOLD = spans(NER_GOLD), SP_PRED = spans(NER_PRED);
export const SP_OK = SP_PRED.filter((p) => SP_GOLD.some((g) => spanKey(g) === spanKey(p)));
export const NER = (() => {
  const tp = SP_OK.length, prec = tp / SP_PRED.length, rec = tp / SP_GOLD.length, f1 = (2 * prec * rec) / (prec + rec);
  return { tp, prec, rec, f1, acc: NER_PRED.filter((t, i) => t === NER_GOLD[i]).length / NER_PRED.length, nTok: NER_PRED.length, nRight: NER_PRED.filter((t, i) => t === NER_GOLD[i]).length };
})();
export const spanText = (s: Span) => NER_TOK.slice(s.s, s.e + 1).join(' ');

/** scientific-ish short number: 0.0000103 -> 1.03 × 10⁻⁵ */
export const sci = (v: number, d = 2) => { if (v === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(v))); return e >= -3 ? String(+v.toPrecision(3)) : `${(v / 10 ** e).toFixed(d)}e${String(e).replace('-', '−')}`; };
