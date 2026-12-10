/** Classical NLP toy: the "they can fish" HMM from the Learn page, decoded greedily and with Viterbi; BIO span F1. */
export const MISC_TAGS = ['PRON', 'MODAL', 'VERB', 'NOUN'] as const;
export const MISC_WORDS = ['they', 'can', 'fish'];
const START = [0.6, 0.05, 0.15, 0.2];
const TRANS = [
  [0.01, 0.4, 0.49, 0.1],
  [0.05, 0.01, 0.9, 0.04],
  [0.2, 0.01, 0.09, 0.7],
  [0.1, 0.2, 0.4, 0.3],
];
const EMIT: Record<string, number>[] = [{ they: 0.3 }, { can: 0.2 }, { can: 0.3, fish: 0.2 }, { can: 0.05, fish: 0.1 }];
const em = (t: number, w: string, fishVerb: number) => (t === 2 && w === 'fish' ? fishVerb : EMIT[t][w] ?? 1e-6);

/** Viterbi table p[word][tag] = best joint probability of any path ending in tag at word */
export function miscViterbi(fishVerb = 0.2) {
  const n = MISC_WORDS.length;
  const p: number[][] = [START.map((s, t) => s * em(t, MISC_WORDS[0], fishVerb))];
  const back: number[][] = [[0, 0, 0, 0]];
  for (let i = 1; i < n; i++) {
    const row: number[] = [], b: number[] = [];
    for (let t = 0; t < 4; t++) {
      let best = -1, arg = 0;
      for (let q = 0; q < 4; q++) { const v = p[i - 1][q] * TRANS[q][t]; if (v > best) { best = v; arg = q; } }
      row.push(best * em(t, MISC_WORDS[i], fishVerb)); b.push(arg);
    }
    p.push(row); back.push(b);
  }
  let last = 0;
  for (let t = 1; t < 4; t++) if (p[n - 1][t] > p[n - 1][last]) last = t;
  const path = [last];
  for (let i = n - 1; i > 0; i--) path.unshift(back[i][path[0]]);
  return { p, back, path, prob: p[n - 1][last] };
}
/** greedy: commit to the best tag at each word given only the previous choice */
export function miscGreedy(fishVerb = 0.2) {
  const path: number[] = [];
  let prob = 1;
  MISC_WORDS.forEach((w, i) => {
    let best = -1, arg = 0;
    for (let t = 0; t < 4; t++) {
      const v = (i === 0 ? START[t] : TRANS[path[i - 1]][t]) * em(t, w, fishVerb);
      if (v > best) { best = v; arg = t; }
    }
    path.push(arg); prob *= best;
  });
  return { path, prob };
}

export const MISC_NER_TOK = ['Ada', 'Lovelace', 'met', 'Charles', 'Babbage', 'in', 'London', 'in', '1833'];
export const MISC_NER_GOLD = ['B-PER', 'I-PER', 'O', 'B-PER', 'I-PER', 'O', 'B-LOC', 'O', 'B-DATE'];
export const MISC_NER_PRED = ['B-PER', 'I-PER', 'O', 'B-PER', 'O', 'O', 'B-LOC', 'O', 'B-DATE'];
export function miscSpans(tags: string[]) {
  const out: string[] = [];
  let s = -1, lab = '';
  [...tags, 'O'].forEach((tag, i) => {
    if (tag.startsWith('B-') || tag === 'O' || (tag.startsWith('I-') && tag.slice(2) !== lab)) {
      if (s >= 0) out.push(`${s}-${i}-${lab}`);
      if (tag === 'O') { s = -1; lab = ''; } else { s = i; lab = tag.slice(2); }
    }
  });
  return out;
}
export function miscNerScore(pred: string[]) {
  const g = miscSpans(MISC_NER_GOLD), p = miscSpans(pred);
  const tp = p.filter((x) => g.includes(x)).length;
  const prec = tp / p.length, rec = tp / g.length;
  const f1 = prec + rec ? (2 * prec * rec) / (prec + rec) : 0;
  const acc = pred.filter((t, i) => t === MISC_NER_GOLD[i]).length / pred.length;
  return { prec, rec, f1, acc, tp, nPred: p.length, nGold: g.length };
}
