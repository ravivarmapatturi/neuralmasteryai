import { randn, rng } from './ml2Common';

/** y = sin(2x) + noise whose spread grows with x, x in [0, 3]. */
const r = rng(919);
export const sd = (x: number) => 0.05 + 0.22 * x;
const gen = (n: number) => Array.from({ length: n }, () => { const x = r() * 3; return [x, Math.sin(2 * x) + sd(x) * randn(r)] as [number, number]; });
export const TRAIN = gen(300), CAL = gen(300), TEST = gen(1000);
export const ALPHA = 0.1;
const feats = (x: number) => [1, x, x * x, x ** 3, Math.sin(2 * x), Math.cos(2 * x)];
function fit(loss: 'sq' | number, iters = 3000, lr = 0.05) {
  let w = new Array(6).fill(0);
  for (let it = 0; it < iters; it++) {
    const g = new Array(6).fill(0);
    for (const [x, y] of TRAIN) {
      const f = feats(x); const p = f.reduce((s, v, j) => s + v * w[j], 0);
      const d = loss === 'sq' ? p - y : (y < p ? 1 - loss : -loss);
      f.forEach((v, j) => { g[j] += d * v / TRAIN.length; });
    }
    w = w.map((v, j) => v - lr * g[j] / (j === 3 ? 9 : j === 2 ? 3 : 1));
  }
  return (x: number) => feats(x).reduce((s, v, j) => s + v * w[j], 0);
}
export const MEAN = fit('sq');
export const LOQ = fit(ALPHA / 2), HIQ = fit(1 - ALPHA / 2);
const qhat = (scores: number[]) => { const s = [...scores].sort((a, b) => a - b); const k = Math.ceil((s.length + 1) * (1 - ALPHA)) - 1; return s[Math.min(k, s.length - 1)]; };
/** split conformal on absolute residuals */
export const CAL_SCORES = CAL.map(([x, y]) => Math.abs(y - MEAN(x)));
export const Q_ABS = qhat(CAL_SCORES);
/** CQR: conformity = max(lo − y, y − hi) */
export const Q_CQR = qhat(CAL.map(([x, y]) => Math.max(LOQ(x) - y, y - HIQ(x))));
export type Band = (x: number) => [number, number];
export const BANDS: Record<string, Band> = {
  'split conformal': (x) => [MEAN(x) - Q_ABS, MEAN(x) + Q_ABS],
  'raw quantile regression': (x) => [LOQ(x), HIQ(x)],
  CQR: (x) => [LOQ(x) - Q_CQR, HIQ(x) + Q_CQR],
};
export function evaluate(b: Band) {
  const cov = (pts: [number, number][]) => pts.filter(([x, y]) => { const [l, h] = b(x); return y >= l && y <= h; }).length / pts.length;
  return { all: cov(TEST), low: cov(TEST.filter((p) => p[0] < 1)), high: cov(TEST.filter((p) => p[0] >= 2)), width: TEST.reduce((s, [x]) => { const [l, h] = b(x); return s + h - l; }, 0) / TEST.length };
}
export const EVAL = Object.fromEntries(Object.entries(BANDS).map(([k, b]) => [k, evaluate(b)])) as Record<string, ReturnType<typeof evaluate>>;
