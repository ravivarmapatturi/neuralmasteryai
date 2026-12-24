/**
 * Seeded runs for the fine-tuning-embedding-models lesson, built on the tiny text world of tembSim.ts.
 * A general model is trained on topics 0 to 5; four fine-tuning recipes then adapt it to the unseen topics 6 and 7, and domain and general recall are measured after every epoch.
 * Also: recall on the training queries against held-out queries, and a BM25 baseline on the same documents.
 */
import { makeData, train, evalRet, initE, C, S, GEN_T, N_TR, type Data } from './tembSim.ts';

export const EPOCH_STEPS = 20; // 12 domain classes x 20 training pairs = 240 pairs, 12 pairs per batch
export const EPOCHS = 8;
export type Recipe = { id: string; name: string; lr: number; mix: boolean };
export const RECIPES: Recipe[] = [
  { id: 'hot', name: 'high lr, domain only', lr: 0.1, mix: false },
  { id: 'hotmix', name: 'high lr, with general pairs', lr: 0.1, mix: true },
  { id: 'cool', name: 'small lr, domain only', lr: 0.01, mix: false },
  { id: 'coolmix', name: 'small lr, with general pairs', lr: 0.01, mix: true },
];
export const all = Array.from({ length: C }, (_, i) => i);
export const gen = all.filter((c) => Math.floor(c / S) < GEN_T);
export const dom = all.filter((c) => Math.floor(c / S) >= GEN_T);

export function baseModel(data: Data, seed: number) { return train(data, { arm: 'random', seed, classes: gen }); }
export function tune(data: Data, base: number[][], seed: number, r: Recipe, epochs: number) {
  return train(data, { arm: 'random', seed: seed + 50, classes: dom, E0: base, steps: EPOCH_STEPS * epochs, lr: r.lr, mix: r.mix ? { classes: gen, every: 2 } : undefined });
}
/** recall@1 of the training queries against the training documents (memorisation check) */
export function trainRecall(E: number[][], data: Data, qc: number[], dc: number[]) {
  const swapped: Data = { ...data, teQ: data.trQ, teD: data.trD.map((d) => d[0]) };
  void N_TR;
  return evalRet(E, swapped, qc, dc).r1;
}

/** BM25 (k1 1.2, b 0.75, Lucene idf) over token-id documents; returns recall@1 of held-out queries of classes qc against the held-out documents of classes dc */
export function bm25Recall1(data: Data, qc: number[], dc: number[]) {
  const docs = dc.map((c) => data.teD[c]), N = docs.length, avg = docs.reduce((a, d) => a + d.length, 0) / N, k1 = 1.2, b = 0.75;
  const df = new Map<number, number>(); for (const d of docs) for (const t of new Set(d)) df.set(t, (df.get(t) ?? 0) + 1);
  const idf = (t: number) => { const n = df.get(t) ?? 0; return Math.log(1 + (N - n + 0.5) / (n + 0.5)); };
  let n = 0, hit = 0;
  for (const c of qc) for (const q of data.teQ[c]) {
    const sc = docs.map((d) => { let s = 0; for (const t of new Set(q)) { const tf = d.filter((x) => x === t).length; if (tf) s += idf(t) * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * d.length / avg)); } return s; });
    const rel = dc.indexOf(c); n++; if (sc.filter((x) => x > sc[rel]).length === 0 && sc.filter((x) => x === sc[rel]).length === 1) hit++;
  }
  return hit / n;
}
export { makeData, evalRet, initE, train };
