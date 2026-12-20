/**
 * One-unit RNN, LSTM and GRU cells run on three real months of the agency's listings (tsHouses.ts), so every
 * number inside the cell diagrams is computed, not drawn. One hidden unit keeps each value printable; the weights
 * are hand-set (not trained) and stated in the lesson. Real cells do exactly this with vectors and matrices.
 */
import { SERIES, TRAIN_N } from './tsHouses';

const MU = 160, SD = 30;
export const CELL_MONTHS = [TRAIN_N - 3, TRAIN_N - 2, TRAIN_N - 1];
export const CELL_RAW = CELL_MONTHS.map((t) => SERIES[t]);
export const CELL_X = CELL_RAW.map((v) => (v - MU) / SD);
const sig = (z: number) => 1 / (1 + Math.exp(-z));

/** RNN: h = tanh(w_h·h + w_x·x + b) */
export const RNN_W = { wh: 0.8, wx: 1.0, b: 0 };
export type RnnStep = { x: number; hPrev: number; pre: number; h: number };
export const RNN_STEPS: RnnStep[] = (() => {
  let h = 0;
  return CELL_X.map((x) => { const pre = RNN_W.wh * h + RNN_W.wx * x + RNN_W.b; const s = { x, hPrev: h, pre, h: Math.tanh(pre) }; h = s.h; return s; });
})();

/** LSTM: f, i, o = σ(·); g = tanh(·); c = f·c_prev + i·g; h = o·tanh(c) */
export const LSTM_W = { f: [1.0, 0.8, 1.0], i: [0.6, 1.2, -0.2], g: [0.5, 1.0, 0], o: [0.7, 0.5, 0.3] }; // [w_h, w_x, b]
export type LstmStep = { x: number; hPrev: number; cPrev: number; f: number; i: number; g: number; o: number; c: number; tc: number; h: number };
export const LSTM_STEPS: LstmStep[] = (() => {
  let h = 0, c = 0;
  const lin = (w: number[], hp: number, x: number) => w[0] * hp + w[1] * x + w[2];
  return CELL_X.map((x) => {
    const f = sig(lin(LSTM_W.f, h, x)), i = sig(lin(LSTM_W.i, h, x)), g = Math.tanh(lin(LSTM_W.g, h, x)), o = sig(lin(LSTM_W.o, h, x));
    const cn = f * c + i * g, tc = Math.tanh(cn), hn = o * tc;
    const s = { x, hPrev: h, cPrev: c, f, i, g, o, c: cn, tc, h: hn };
    h = hn; c = cn;
    return s;
  });
})();

/** GRU: z, r = σ(·); n = tanh(w_h·(r·h_prev) + w_x·x + b); h = (1 − z)·h_prev + z·n */
export const GRU_W = { z: [0.6, 1.1, -0.3], r: [0.9, 0.4, 0.5], n: [0.8, 1.0, 0] };
export type GruStep = { x: number; hPrev: number; z: number; r: number; rh: number; n: number; keep: number; add: number; h: number };
export const GRU_STEPS: GruStep[] = (() => {
  let h = 0;
  return CELL_X.map((x) => {
    const z = sig(GRU_W.z[0] * h + GRU_W.z[1] * x + GRU_W.z[2]), r = sig(GRU_W.r[0] * h + GRU_W.r[1] * x + GRU_W.r[2]);
    const rh = r * h, n = Math.tanh(GRU_W.n[0] * rh + GRU_W.n[1] * x + GRU_W.n[2]);
    const keep = (1 - z) * h, add = z * n, hn = keep + add;
    const s = { x, hPrev: h, z, r, rh, n, keep, add, h: hn };
    h = hn;
    return s;
  });
})();
