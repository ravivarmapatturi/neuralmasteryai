/** Classical interpretability toys: permutation importance, exact Shapley values over 3! orderings, and LIME stability. */

export const rng = (seed: number) => { let x = seed; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };
export const gauss = (r: () => number) => () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

/* ---------- permutation importance on 40 loan applicants ---------- */
export type Feat = 'income' | 'age' | 'zip_code';
export const FEATS: Feat[] = ['income', 'age', 'zip_code'];
export interface Row { income: number; age: number; zip_code: number; y: number }
export const ROWS: Row[] = (() => {
  const r = rng(3);
  return Array.from({ length: 40 }, () => {
    const income = Math.round(20 + r() * 80), age = Math.round(21 + r() * 44), zip_code = Math.floor(r() * 10);
    // ground truth: mostly income, a little age, a little label noise
    const score = income + (age > 40 ? 8 : 0) + (r() - 0.5) * 12;
    return { income, age, zip_code, y: score > 58 ? 1 : 0 };
  });
})();
/** The model: income is the primary split, age a tiebreaker in a middle band; zip_code is never used. */
export const predict = (x: { income: number; age: number; zip_code: number }) => (x.income > 58 ? 1 : x.income > 48 && x.age > 40 ? 1 : 0);
export const accuracy = (rows: Row[]) => rows.filter((x) => predict(x) === x.y).length / rows.length;
export function permutation(feat: Feat, repeats = 3) {
  const base = accuracy(ROWS);
  const drops = Array.from({ length: repeats }, (_, k) => {
    const r = rng(100 + k);
    const col = ROWS.map((x) => x[feat]);
    for (let i = col.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [col[i], col[j]] = [col[j], col[i]]; }
    const shuffled = ROWS.map((x, i) => ({ ...x, [feat]: col[i] }));
    return { acc: accuracy(shuffled), shuffled };
  });
  return { base, drops: drops.map((d) => base - d.acc), accs: drops.map((d) => d.acc), shuffled: drops[0].shuffled, importance: drops.reduce((s, d) => s + (base - d.acc), 0) / repeats };
}

/* ---------- Shapley values: v(S) = model output with excluded features at their baseline ---------- */
export const SH_FEATS = ['income', 'credit', 'debt'] as const;
export type ShFeat = typeof SH_FEATS[number];
const BASE_X: Record<ShFeat, number> = { income: 0.5, credit: 0.5, debt: 0.5 };
export const INSTANCE: Record<ShFeat, number> = { income: 0.9, credit: 0.8, debt: 0.7 };
/** Loan score with an income×credit interaction. */
export const model = (x: Record<ShFeat, number>) => 0.2 + 0.4 * x.income + 0.2 * x.credit - 0.3 * x.debt + 0.4 * x.income * x.credit;
export const v = (S: ShFeat[]) => model(Object.fromEntries(SH_FEATS.map((f) => [f, S.includes(f) ? INSTANCE[f] : BASE_X[f]])) as Record<ShFeat, number>);
export const ORDERINGS: ShFeat[][] = [
  ['income', 'credit', 'debt'], ['income', 'debt', 'credit'], ['credit', 'income', 'debt'],
  ['credit', 'debt', 'income'], ['debt', 'income', 'credit'], ['debt', 'credit', 'income'],
];
export function marginals(order: ShFeat[]) {
  const out: Record<string, number> = {};
  order.forEach((f, i) => { out[f] = v(order.slice(0, i + 1)) - v(order.slice(0, i)); });
  return out as Record<ShFeat, number>;
}
export function shapley() {
  const phi = Object.fromEntries(SH_FEATS.map((f) => [f, ORDERINGS.reduce((s, o) => s + marginals(o)[f], 0) / ORDERINGS.length])) as Record<ShFeat, number>;
  return { phi, base: v([]), pred: v([...SH_FEATS]), sum: v([]) + SH_FEATS.reduce((s, f) => s + phi[f], 0) };
}

/* ---------- LIME around an instance near a circular boundary ---------- */
export const blackBox = (x: number, y: number) => 1 / (1 + Math.exp(-4 * (1.5 - x * x - y * y)));
export const LIME_AT: [number, number] = [0.9, 0.7];
export function lime(seed: number, n: number, sigma = 0.5) {
  const r = rng(seed), g = gauss(r);
  const pts: { x: number; y: number; f: number; w: number }[] = [];
  for (let i = 0; i < n; i++) {
    const x = LIME_AT[0] + g() * 0.6, y = LIME_AT[1] + g() * 0.6;
    const d2 = (x - LIME_AT[0]) ** 2 + (y - LIME_AT[1]) ** 2;
    pts.push({ x, y, f: blackBox(x, y), w: Math.exp(-d2 / (sigma * sigma)) });
  }
  // weighted least squares on [1, x, y]
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
  for (const p of pts) { const z = [1, p.x, p.y]; for (let i = 0; i < 3; i++) { b[i] += p.w * z[i] * p.f; for (let j = 0; j < 3; j++) A[i][j] += p.w * z[i] * z[j]; } }
  const coef = solve3(A, b);
  return { pts, b0: coef[0], bx: coef[1], by: coef[2] };
}
/** True local gradient of the black box at the instance (finite difference). */
export function trueGrad() {
  const h = 1e-4, [x, y] = LIME_AT;
  return { gx: (blackBox(x + h, y) - blackBox(x - h, y)) / (2 * h), gy: (blackBox(x, y + h) - blackBox(x, y - h)) / (2 * h) };
}
export function limeSpread(n: number, runs = 5) {
  const fits = Array.from({ length: runs }, (_, k) => lime(40 + k, n));
  const bx = fits.map((f) => f.bx);
  const mean = bx.reduce((s, v) => s + v, 0) / runs;
  return { fits, sd: Math.sqrt(bx.reduce((s, v) => s + (v - mean) ** 2, 0) / runs), min: Math.min(...bx), max: Math.max(...bx) };
}
function solve3(A: number[][], b: number[]) {
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < 3; c++) {
    let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < 3; r++) if (r !== c) { const k = M[r][c] / M[c][c]; for (let j = c; j < 4; j++) M[r][j] -= k * M[c][j]; }
  }
  return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
}
