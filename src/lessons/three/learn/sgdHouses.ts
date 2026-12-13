/**
 * Batch gradient descent vs stochastic gradient descent on the 9 training houses (price from standardized size).
 * Every update is recorded: the (w, b) path and the training MSE after it. Seeded shuffles; numbers in the lesson come from here.
 */
import { TRAIN } from './housePrices';

const M = TRAIN.reduce((a, h) => a + h.size, 0) / TRAIN.length;
const S = Math.sqrt(TRAIN.reduce((a, h) => a + (h.size - M) ** 2, 0) / TRAIN.length);
const Z = TRAIN.map((h) => ({ z: (h.size - M) / S, y: h.price }));
export const mse = (w: number, b: number) => Z.reduce((a, p) => a + (w * p.z + b - p.y) ** 2, 0) / Z.length;
const MY = Z.reduce((a, p) => a + p.y, 0) / Z.length;
export const BEST = { w: Z.reduce((a, p) => a + p.z * (p.y - MY), 0) / Z.length, b: MY };
export const BEST_MSE = mse(BEST.w, BEST.b);

export type Mode = 'batch' | 'sgd' | 'sgdBig' | 'decay';
export const MODES: Mode[] = ['batch', 'sgd', 'sgdBig', 'decay'];
export const MODE_NAME: Record<Mode, string> = { batch: 'batch GD', sgd: 'SGD α 0.05', sgdBig: 'SGD α 0.2', decay: 'SGD decaying α' };
export const EPOCHS = 12;
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

/** path of (w, b, mse) after every update, plus the update index where each epoch ends */
export function run(mode: Mode) {
  let w = 0, b = 0;
  const path = [{ w, b, mse: mse(w, b) }], epochEnds: number[] = [];
  const r = rng(5);
  for (let e = 0; e < EPOCHS; e++) {
    if (mode === 'batch') {
      let gw = 0, gb = 0;
      for (const p of Z) { const err = w * p.z + b - p.y; gw += (2 * err * p.z) / Z.length; gb += (2 * err) / Z.length; }
      w -= 0.2 * gw; b -= 0.2 * gb; path.push({ w, b, mse: mse(w, b) });
    } else {
      const lr = mode === 'sgd' ? 0.05 : mode === 'sgdBig' ? 0.2 : 0.2 / (1 + 0.5 * e);
      const order = Z.map((_, i) => ({ i, k: r() })).sort((x, y) => x.k - y.k).map((x) => x.i);
      for (const i of order) { const p = Z[i], err = w * p.z + b - p.y; w -= lr * 2 * err * p.z; b -= lr * 2 * err; path.push({ w, b, mse: mse(w, b) }); }
    }
    epochEnds.push(path.length - 1);
  }
  return { mode, path, epochEnds, finalMse: path[path.length - 1].mse, afterOne: path[epochEnds[0]].mse, lastEpochs: epochEnds.slice(-4).map((i) => path[i].mse) };
}
export const RUNS = Object.fromEntries(MODES.map((m) => [m, run(m)])) as Record<Mode, ReturnType<typeof run>>;
