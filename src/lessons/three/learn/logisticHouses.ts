/**
 * Running example for logistic regression, continuing the linear-regression houses: 20 listings, each with a size,
 * an asking price, and whether it sold within 30 days. Main feature: the price gap = asking price minus the fair
 * price the linear-regression lesson learned (0.437 × size + 15.3). Every number in the lesson comes from here.
 */
import { FIT } from './housePrices';

export interface Listing { id: number; size: number; gap: number; ask: number; fast: 0 | 1 }

const RAW: [number, number, 0 | 1][] = [
  [62, -9, 1], [140, -7, 1], [95, -6, 1], [175, -5, 1], [80, -4, 0], [120, -3, 1], [150, -2, 1], [70, -1.5, 1], [185, -1, 0], [105, 0, 1],
  [130, 0.5, 0], [88, 1, 1], [160, 2, 0], [58, 2.5, 0], [112, 3, 0], [145, 4, 1], [76, 5, 0], [170, 6, 0], [100, 8, 0], [190, 10, 0],
];
export const fair = (size: number) => FIT.w * size + FIT.b;
export const LISTINGS: Listing[] = RAW.map(([size, gap, fast], i) => ({ id: i + 1, size, gap, ask: Math.round((fair(size) + gap) * 10) / 10, fast }));

export const SPLIT = { train: [0, 1, 2, 4, 5, 7, 9, 10, 12, 13, 15, 17], val: [3, 8, 14, 18], test: [6, 11, 16, 19] } as const;
export type Part = keyof typeof SPLIT;
export const partOf = (i: number): Part => (SPLIT.train as readonly number[]).includes(i) ? 'train' : (SPLIT.val as readonly number[]).includes(i) ? 'val' : 'test';
export const TRAIN = SPLIT.train.map((i) => LISTINGS[i]), VAL = SPLIT.val.map((i) => LISTINGS[i]), TEST = SPLIT.test.map((i) => LISTINGS[i]);

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/** least-squares line on the 0/1 labels: what goes wrong if you use linear regression for a yes/no question */
const mg = TRAIN.reduce((s, l) => s + l.gap, 0) / TRAIN.length, my = TRAIN.reduce((s, l) => s + l.fast, 0) / TRAIN.length;
const lw = TRAIN.reduce((s, l) => s + (l.gap - mg) * (l.fast - my), 0) / TRAIN.reduce((s, l) => s + (l.gap - mg) ** 2, 0);
export const LINE = { w: lw, b: my - lw * mg };

/** log loss (binary cross-entropy) of p(fast) = σ(w·gap + b) */
export const logLoss = (ls: Listing[], w: number, b: number) =>
  ls.reduce((s, l) => { const p = Math.min(1 - 1e-12, Math.max(1e-12, sigmoid(w * l.gap + b))); return s - (l.fast ? Math.log(p) : Math.log(1 - p)); }, 0) / ls.length;

/** batch gradient descent on log loss, gap feature (already on a small scale, so no standardization needed) */
export function gd(lr: number, steps = 80) {
  let w = 0, b = 0;
  const hist: { w: number; b: number; loss: number }[] = [];
  for (let k = 0; k <= steps; k++) {
    hist.push({ w, b, loss: logLoss(TRAIN, w, b) });
    let gw = 0, gb = 0;
    for (const l of TRAIN) { const e = sigmoid(w * l.gap + b) - l.fast; gw += e * l.gap; gb += e; }
    w -= (lr * gw) / TRAIN.length; b -= (lr * gb) / TRAIN.length;
  }
  return hist;
}
export const LRS = [0.01, 0.1, 0.5] as const;
export const GD_RUNS = LRS.map((lr) => ({ lr, hist: gd(lr) }));
const best = gd(0.1, 3000);
export const FIT_L = best[best.length - 1];
export const prob = (l: Listing, w = FIT_L.w, b = FIT_L.b) => sigmoid(w * l.gap + b);
/** the gap where p = 0.5 */
export const GAP50 = -FIT_L.b / FIT_L.w;

export function confusion(ls: Listing[], th: number) {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (const l of ls) { const yhat = prob(l) >= th ? 1 : 0; if (yhat && l.fast) tp++; else if (yhat) fp++; else if (l.fast) fn++; else tn++; }
  const precision = tp + fp ? tp / (tp + fp) : 0, recall = tp + fn ? tp / (tp + fn) : 0;
  return { tp, fp, fn, tn, acc: (tp + tn) / ls.length, precision, recall };
}
export const THRESHOLDS = [0.3, 0.5, 0.7] as const;
export const ALL = [...TRAIN, ...VAL, ...TEST];

/** two raw features (size, asking price), standardized on train; boundary = where w1·z1 + w2·z2 + b = 0 */
const mean = (f: (l: Listing) => number) => TRAIN.reduce((s, l) => s + f(l), 0) / TRAIN.length;
const std = (f: (l: Listing) => number, m: number) => Math.sqrt(TRAIN.reduce((s, l) => s + (f(l) - m) ** 2, 0) / TRAIN.length);
const mS = mean((l) => l.size), sS = std((l) => l.size, mS), mA = mean((l) => l.ask), sA = std((l) => l.ask, mA);
function gd2(steps = 4000, lr = 0.3) {
  let w1 = 0, w2 = 0, b = 0;
  for (let k = 0; k < steps; k++) {
    let g1 = 0, g2 = 0, gb = 0;
    for (const l of TRAIN) { const z1 = (l.size - mS) / sS, z2 = (l.ask - mA) / sA, e = sigmoid(w1 * z1 + w2 * z2 + b) - l.fast; g1 += e * z1; g2 += e * z2; gb += e; }
    w1 -= (lr * g1) / TRAIN.length; w2 -= (lr * g2) / TRAIN.length; b -= (lr * gb) / TRAIN.length;
  }
  return { w1, w2, b };
}
export const FIT2 = gd2();
const p2 = (l: Listing) => sigmoid(FIT2.w1 * (l.size - mS) / sS + FIT2.w2 * (l.ask - mA) / sA + FIT2.b);
/** asking price on the boundary for a given size */
export const boundaryAsk = (size: number) => mA - (sA / FIT2.w2) * (FIT2.w1 * (size - mS) / sS + FIT2.b);
const acc = (ls: Listing[], p: (l: Listing) => number) => ls.filter((l) => (p(l) >= 0.5 ? 1 : 0) === l.fast).length / ls.length;
export const ACC1 = { train: acc(TRAIN, (l) => prob(l)), val: acc(VAL, (l) => prob(l)), test: acc(TEST, (l) => prob(l)) };
export const ACC2 = { train: acc(TRAIN, p2), val: acc(VAL, p2), test: acc(TEST, p2) };
