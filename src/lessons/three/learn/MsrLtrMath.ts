/**
 * Learning-to-rank toy: queries of 8 docs with 2 features. x₁ drives the within-query order; x₂ is a noisy copy of a per-query
 * offset that shifts every grade in the query. A linear scorer is trained pointwise (MSE), pairwise (RankNet) and LambdaRank.
 */
import { msrGauss, msrRng, msrSig } from './MsrKit';

export type MsrDoc = { x: [number, number]; g: number };
function makeQueries(n: number, seed: number) {
  const r = msrRng(seed);
  return Array.from({ length: n }, () => {
    const off = 1.5 * msrGauss(r);
    return Array.from({ length: 8 }, (): MsrDoc => {
      const x1 = msrGauss(r), lat = x1 + off + 0.3 * msrGauss(r);
      return { x: [x1, off + 0.6 * msrGauss(r)], g: Math.max(0, Math.min(3, Math.floor(lat + 1.5))) };
    });
  });
}
export const MSR_TRAIN = makeQueries(60, 9), MSR_TEST = makeQueries(60, 10);
const gain = (g: number) => 2 ** g - 1, disc = (i: number) => 1 / Math.log2(i + 2);
export function msrNdcg(docs: MsrDoc[], s: number[], k = 5) {
  const ord = [...docs.keys()].sort((a, b) => s[b] - s[a]);
  const dcg = ord.slice(0, k).reduce((acc, d, i) => acc + gain(docs[d].g) * disc(i), 0);
  const ideal = [...docs].sort((a, b) => b.g - a.g).slice(0, k).reduce((acc, d, i) => acc + gain(d.g) * disc(i), 0);
  return ideal ? dcg / ideal : 1;
}
const score = (w: number[], d: MsrDoc) => w[0] * d.x[0] + w[1] * d.x[1] + w[2];
export const msrMeanNdcg = (w: number[], Q: MsrDoc[][]) => Q.reduce((s, q) => s + msrNdcg(q, q.map((d) => score(w, d))), 0) / Q.length;
export type MsrLtrKind = 'point' | 'pair' | 'lambda';
export function msrTrainLtr(kind: MsrLtrKind, epochs = 120, lr = 0.05) {
  const w = [0.01, 0.01, 0];
  const hist: { w: number[]; train: number; test: number }[] = [];
  for (let e = 0; e <= epochs; e++) {
    hist.push({ w: [...w], train: msrMeanNdcg(w, MSR_TRAIN), test: msrMeanNdcg(w, MSR_TEST) });
    const gw = [0, 0, 0];
    let cnt = 0;
    for (const q of MSR_TRAIN) {
      const s = q.map((d) => score(w, d));
      if (kind === 'point') { q.forEach((d, i) => { const err = s[i] - d.g; gw[0] += err * d.x[0]; gw[1] += err * d.x[1]; gw[2] += err; cnt++; }); continue; }
      const ord = [...q.keys()].sort((a, b) => s[b] - s[a]), rank = new Array(q.length);
      ord.forEach((d, i) => (rank[d] = i));
      const ideal = [...q].sort((a, b) => b.g - a.g).slice(0, 5).reduce((acc, d, i) => acc + gain(d.g) * disc(i), 0) || 1;
      for (let i = 0; i < q.length; i++) for (let j = 0; j < q.length; j++) {
        if (q[i].g <= q[j].g) continue;
        let lam = msrSig(-(s[i] - s[j]));
        if (kind === 'lambda') {
          const di = rank[i] < 5 ? disc(rank[i]) : 0, dj = rank[j] < 5 ? disc(rank[j]) : 0;
          lam *= Math.abs((gain(q[i].g) - gain(q[j].g)) * (di - dj)) / ideal * 10;
        }
        gw[0] -= lam * (q[i].x[0] - q[j].x[0]); gw[1] -= lam * (q[i].x[1] - q[j].x[1]); cnt++;
      }
    }
    for (let k = 0; k < 3; k++) w[k] -= (lr * gw[k] * 10) / Math.max(1, cnt);
  }
  return hist;
}
export const MSR_LTR: Record<MsrLtrKind, ReturnType<typeof msrTrainLtr>> = { point: msrTrainLtr('point'), pair: msrTrainLtr('pair'), lambda: msrTrainLtr('lambda') };
/** a test query with varied grades, ranked by the pairwise model: |ΔNDCG@5| from swapping each adjacent pair of positions */
export const MSR_DEMO = (() => {
  const qi = MSR_TEST.reduce((b, q, i) => (new Set(q.map((d) => d.g)).size > new Set(MSR_TEST[b].map((d) => d.g)).size ? i : b), 0);
  const q = MSR_TEST[qi], w = MSR_LTR.pair[MSR_LTR.pair.length - 1].w, s = q.map((d) => score(w, d));
  const ord = [...q.keys()].sort((a, b) => s[b] - s[a]);
  const base = msrNdcg(q, s);
  const swaps = ord.slice(0, -1).map((d, k) => { const s2 = [...s]; const e = ord[k + 1]; [s2[d], s2[e]] = [s2[e], s2[d]]; return Math.abs(msrNdcg(q, s2) - base); });
  return { q, ord, base, swaps, grades: ord.map((d) => q[d].g) };
})();
