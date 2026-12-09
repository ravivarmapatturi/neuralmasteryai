/** Collaborative filtering on the Learn page's 4x4 ratings matrix: user-user (Pearson) and item-item (adjusted cosine) predictions. */
export const MSR_USERS = ['Alice', 'Bob', 'Charlie', 'Diana'];
export const MSR_ITEMS = ['Matrix Algebra', 'Vector Search', 'Two-Tower Nets', 'Graph RAG'];
export const MSR_R: (number | null)[][] = [
  [5, 4, 1, null],
  [4, 5, null, 2],
  [1, 2, 5, 4],
  [null, 1, 4, 5],
];
const R = MSR_R;
export const msrUserMean = (u: number) => { const v = R[u].filter((x): x is number => x !== null); return v.reduce((a, b) => a + b, 0) / v.length; };
/** Pearson correlation over co-rated items (centred on each user's mean over all their ratings) */
export function msrUserSim(u: number, v: number) {
  const mu = msrUserMean(u), mv = msrUserMean(v);
  let num = 0, du = 0, dv = 0;
  for (let i = 0; i < 4; i++) {
    const a = R[u][i], b = R[v][i];
    if (a === null || b === null) continue;
    num += (a - mu) * (b - mv); du += (a - mu) ** 2; dv += (b - mv) ** 2;
  }
  return du && dv ? num / Math.sqrt(du * dv) : 0;
}
export function msrPredictUser(u: number, i: number) {
  let num = 0, den = 0;
  const parts: { v: number; sim: number; dev: number }[] = [];
  for (let v = 0; v < 4; v++) {
    if (v === u || R[v][i] === null) continue;
    const s = msrUserSim(u, v), dev = (R[v][i] as number) - msrUserMean(v);
    num += s * dev; den += Math.abs(s); parts.push({ v, sim: s, dev });
  }
  return { pred: msrUserMean(u) + (den ? num / den : 0), parts };
}
/** adjusted cosine between items: subtract each user's mean first, over users who rated both */
export function msrItemSim(i: number, j: number) {
  let num = 0, di = 0, dj = 0;
  for (let u = 0; u < 4; u++) {
    const a = R[u][i], b = R[u][j];
    if (a === null || b === null) continue;
    const m = msrUserMean(u);
    num += (a - m) * (b - m); di += (a - m) ** 2; dj += (b - m) ** 2;
  }
  return di && dj ? num / Math.sqrt(di * dj) : 0;
}
export function msrPredictItem(u: number, i: number) {
  let num = 0, den = 0;
  for (let j = 0; j < 4; j++) {
    if (j === i || R[u][j] === null) continue;
    const s = msrItemSim(i, j);
    if (s <= 0) continue; // positive neighbours only
    num += s * (R[u][j] as number); den += s;
  }
  return den ? num / den : msrUserMean(u);
}
export const MSR_USIM = [0, 1, 2, 3].map((u) => [0, 1, 2, 3].map((v) => msrUserSim(u, v)));
export const MSR_ISIM = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => msrItemSim(i, j)));
export const MSR_ALICE4 = { user: msrPredictUser(0, 3), item: msrPredictItem(0, 3) };
