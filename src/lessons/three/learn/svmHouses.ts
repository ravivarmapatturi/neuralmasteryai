/**
 * Linear soft-margin SVM on the house listings (size, asking price → sold within 30 days), trained by sub-gradient
 * descent on the hinge loss (Pegasos-style, deterministic order). Features standardized on the training listings.
 */
import type { Listing } from './logisticHouses';
import { BTRAIN as TRAIN, BVAL as VAL, BTEST as TEST } from './forestHouses';
export { TRAIN as STRAIN };

const ms = TRAIN.reduce((a, l) => a + l.size, 0) / TRAIN.length, ma = TRAIN.reduce((a, l) => a + l.gap, 0) / TRAIN.length;
const ss = Math.sqrt(TRAIN.reduce((a, l) => a + (l.size - ms) ** 2, 0) / TRAIN.length), sa = Math.sqrt(TRAIN.reduce((a, l) => a + (l.gap - ma) ** 2, 0) / TRAIN.length);
export const zx = (l: Listing): [number, number] => [(l.gap - ma) / sa, (l.size - ms) / ss];
export const unz = (x: number, yv: number) => ({ gap: x * sa + ma, size: yv * ss + ms });
const y = (l: Listing) => (l.fast ? 1 : -1);

/** minimise ½|w|² + C·Σ max(0, 1 − y(w·x + b)) */
export function svm(C: number, epochs = 1500) {
  let w = [0, 0], b = 0;
  const n = TRAIN.length, lam = 1 / (C * n);
  for (let t = 1; t <= epochs; t++) {
    const eta = 1 / (lam * t + 50);
    let gw = [lam * w[0], lam * w[1]], gb = 0;
    for (const l of TRAIN) { const x = zx(l), m = y(l) * (w[0] * x[0] + w[1] * x[1] + b); if (m < 1) { gw = [gw[0] - (y(l) * x[0]) / n, gw[1] - (y(l) * x[1]) / n]; gb -= y(l) / n; } }
    w = [w[0] - eta * gw[0], w[1] - eta * gw[1]]; b -= eta * gb;
  }
  const score = (l: Listing) => w[0] * zx(l)[0] + w[1] * zx(l)[1] + b;
  const acc = (ls: Listing[]) => ls.filter((l) => (score(l) >= 0 ? 1 : 0) === l.fast).length / ls.length;
  const margins = TRAIN.map((l) => y(l) * score(l));
  return { C, w, b, score, width: 2 / Math.hypot(w[0], w[1]), sv: margins.filter((m) => m <= 1 + 1e-6).length, violations: margins.filter((m) => m < 0).length, train: acc(TRAIN), val: acc(VAL), test: acc(TEST) };
}
export const CS = [0.01, 0.1, 1, 100] as const;
export const SVMS = CS.map((c) => svm(c));
