/**
 * Two-tower toy: 60 users (3 taste groups) and 30 items (3 genres, Zipf popularity). Each tower is an id-embedding lookup into a
 * shared 3-D space; training uses in-batch softmax, with or without the logQ popularity correction.
 */
import { msrGauss, msrRng } from './MsrKit';

export const NU = 60, NI = 30, DIM = 3;
export const msrUserGenre = (u: number) => u % 3;
export const msrItemGenre = (i: number) => Math.floor(i / 10);
/** popularity within genre: Zipf over the 10 items */
const POP = Array.from({ length: NI }, (_, i) => 1 / ((i % 10) + 1));
const draw = (r: () => number, w: number[]) => { let s = w.reduce((a, b) => a + b, 0) * r(), k = 0; while ((s -= w[k]) > 0) k++; return k; };
function sample(n: number, seed: number) {
  const r = msrRng(seed), out: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    const u = Math.floor(r() * NU), g = msrUserGenre(u);
    const w = POP.map((p, i) => (msrItemGenre(i) === g ? p : p * 0.05));
    out.push([u, draw(r, w)]);
  }
  return out;
}
export const MSR_TRAIN_PAIRS = sample(3000, 1), MSR_TEST_PAIRS = sample(1000, 2);
/** item sampling probability in a batch = its frequency in training data */
export const MSR_Q = (() => { const c = new Array(NI).fill(1e-3); MSR_TRAIN_PAIRS.forEach(([, i]) => c[i]++); const s = c.reduce((a, b) => a + b, 0); return c.map((x) => x / s); })();
const dot = (a: number[], b: number[]) => a.reduce((s, x, k) => s + x * b[k], 0);
export type MsrDr = 'plain' | 'logq';
export function msrTrainTwoTower(kind: MsrDr, epochs = 30, B = 32, lr = 0.08, seed = 4) {
  const r = msrRng(seed);
  const U = Array.from({ length: NU }, () => Array.from({ length: DIM }, () => 0.1 * msrGauss(r)));
  const V = Array.from({ length: NI }, () => Array.from({ length: DIM }, () => 0.1 * msrGauss(r)));
  const hist: { recall: number; popShare: number; U: number[][]; V: number[][] }[] = [];
  const evalNow = () => {
    let hit = 0, pop = 0;
    const top5 = U.map((u) => [...V.keys()].sort((a, b) => dot(u, V[b]) - dot(u, V[a])).slice(0, 5));
    MSR_TEST_PAIRS.forEach(([u, i]) => { if (top5[u].includes(i)) hit++; });
    top5.forEach((t, u) => { if (t.includes(msrUserGenre(u) * 10)) pop++; });
    hist.push({ recall: hit / MSR_TEST_PAIRS.length, popShare: pop / NU, U: U.map((x) => [...x]), V: V.map((x) => [...x]) });
  };
  evalNow();
  for (let ep = 0; ep < epochs; ep++) {
    const order = [...MSR_TRAIN_PAIRS.keys()].sort(() => r() - 0.5);
    for (let s = 0; s + B <= order.length; s += B) {
      const batch = order.slice(s, s + B).map((k) => MSR_TRAIN_PAIRS[k]);
      const gu = batch.map(() => new Array(DIM).fill(0)), gv = batch.map(() => new Array(DIM).fill(0));
      batch.forEach(([u], a) => {
        const logits = batch.map(([, j]) => dot(U[u], V[j]) - (kind === 'logq' ? Math.log(MSR_Q[j]) : 0));
        const m = Math.max(...logits), e = logits.map((x) => Math.exp(x - m)), z = e.reduce((p, q) => p + q, 0);
        batch.forEach(([, j], b) => {
          const g = e[b] / z - (a === b ? 1 : 0);
          for (let k = 0; k < DIM; k++) { gu[a][k] += g * V[j][k]; gv[b][k] += g * U[u][k]; }
        });
      });
      batch.forEach(([u, j], a) => { for (let k = 0; k < DIM; k++) { U[u][k] -= lr * gu[a][k]; V[j][k] -= lr * gv[a][k]; } });
    }
    evalNow();
  }
  return hist;
}
export const MSR_TT: Record<MsrDr, ReturnType<typeof msrTrainTwoTower>> = { plain: msrTrainTwoTower('plain'), logq: msrTrainTwoTower('logq') };
/** ground truth: share of test interactions that hit the most popular item of a genre */
export const MSR_TRUE_POP = MSR_TEST_PAIRS.filter(([, i]) => i % 10 === 0).length / MSR_TEST_PAIRS.length;
/** best possible recall@5: recommend each genre's top-5 popular items */
export const MSR_ORACLE = MSR_TEST_PAIRS.filter(([u, i]) => msrItemGenre(i) === msrUserGenre(u) && i % 10 < 5).length / MSR_TEST_PAIRS.length;
