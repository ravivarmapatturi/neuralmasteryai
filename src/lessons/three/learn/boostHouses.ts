/** Gradient boosting with depth-1 trees (stumps) on the houses: price from size. Every round fits a stump to the current errors. */
import { TRAIN, VAL } from './housePrices';

export interface Stump { th: number; lm: number; rm: number }
function stump(xs: number[], rs: number[]): Stump {
  let best: (Stump & { sse: number }) | null = null;
  const vs = [...new Set(xs)].sort((a, b) => a - b);
  for (let i = 1; i < vs.length; i++) {
    const th = (vs[i - 1] + vs[i]) / 2;
    const L = rs.filter((_, j) => xs[j] <= th), R = rs.filter((_, j) => xs[j] > th);
    const lm = L.reduce((a, b) => a + b, 0) / L.length, rm = R.reduce((a, b) => a + b, 0) / R.length;
    const sse = L.reduce((a, b) => a + (b - lm) ** 2, 0) + R.reduce((a, b) => a + (b - rm) ** 2, 0);
    if (!best || sse < best.sse) best = { th, lm, rm, sse };
  }
  return best!;
}
export const F0 = TRAIN.reduce((a, h) => a + h.price, 0) / TRAIN.length;
export function boost(rounds: number, lr: number) {
  const stumps: Stump[] = [];
  const predict = (x: number, upto = stumps.length) => F0 + stumps.slice(0, upto).reduce((a, s) => a + lr * (x <= s.th ? s.lm : s.rm), 0);
  const curve: { train: number; val: number }[] = [];
  const rmse = (hs: typeof TRAIN, upto: number) => Math.sqrt(hs.reduce((a, h) => a + (predict(h.size, upto) - h.price) ** 2, 0) / hs.length);
  for (let m = 0; m <= rounds; m++) {
    curve.push({ train: rmse(TRAIN, m), val: rmse(VAL, m) });
    if (m < rounds) stumps.push(stump(TRAIN.map((h) => h.size), TRAIN.map((h) => h.price - predict(h.size))));
  }
  return { lr, stumps, predict, curve };
}
export const SLOW = boost(100, 0.3), FAST = boost(100, 1);
export const ROUNDS = [0, 1, 2, 3, 10, 100] as const;
export const BEST_ROUND = SLOW.curve.reduce((b, c, i) => (c.val < SLOW.curve[b].val ? i : b), 0);
