/**
 * Every number in the neural-network-layers lesson. One tiny input tensor per layer, pushed through by hand. Values are
 * rounded to 2 decimals after each operation so a learner can redo any line with a calculator and match the screen.
 * Parameter counts come from the formulas in `P`. The one thing that is a random draw (dropout masks) uses a seeded
 * generator and says so on screen. Nothing is typed in except the small weights and inputs.
 */
export type V = number[];
export type M = number[][];
export const r2 = (v: number) => Math.round(v * 100) / 100;
const rv = (v: V) => v.map(r2);
const dot = (a: V, b: V) => a.reduce((s, v, i) => s + v * b[i], 0);
const mv = (A: M, v: V) => A.map((row) => dot(row, v));
export const sig = (z: number) => 1 / (1 + Math.exp(-z));
export const mean = (a: V) => a.reduce((s, v) => s + v, 0) / a.length;
export const variance = (a: V) => { const m = mean(a); return a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length; };
export const EPS = 1e-5;
/** a big number with thousands separators */
export const big = (v: number) => v.toLocaleString('en-US');

/* ================= parameter formulas ================= */
export const P = {
  linear: (i: number, o: number) => i * o + o,
  embedding: (v: number, d: number) => v * d,
  conv: (ci: number, co: number, k: number, dims: 1 | 2) => co * ci * k ** dims + co,
  rnn: (i: number, h: number) => h * (i + h) + 2 * h, // PyTorch: two bias vectors
  gru: (i: number, h: number) => 3 * (h * (i + h) + 2 * h),
  lstm: (i: number, h: number) => 4 * (h * (i + h) + 2 * h),
  mha: (d: number) => 4 * (d * d + d),
  norm: (d: number) => 2 * d,
};
/** real-size layers; `page` is the number PyTorch prints (checked once against the formulas) */
export const REAL = [
  { name: 'Linear 512 → 256', v: P.linear(512, 256), page: 131328 },
  { name: 'Embedding 32,000 × 512', v: P.embedding(32000, 512), page: 16384000 },
  { name: 'Conv1d 64 → 128, k5', v: P.conv(64, 128, 5, 1), page: 41088 },
  { name: 'Conv2d 3 → 64, k3', v: P.conv(3, 64, 3, 2), page: 1792 },
  { name: 'LSTM 128 → 256', v: P.lstm(128, 256), page: 395264 },
  { name: 'GRU 128 → 256', v: P.gru(128, 256), page: 296448 },
  { name: 'MultiheadAttention 512', v: P.mha(512), page: 1050624 },
  { name: 'LayerNorm 512', v: P.norm(512), page: 1024 },
];
export const real = (s: string) => REAL.find((r) => r.name.startsWith(s))!.v;

/* ================= 1. linear ================= */
export const LIN = { x: [1, 2, -1], W: [[0.5, 1, -0.5], [1, -1.5, 0.5]] as M, b: [-1, 0.5] };
export const LIN_TERMS = LIN.W.map((row) => row.map((w, j) => r2(w * LIN.x[j])));
export const LIN_DOT = LIN.W.map((row) => r2(dot(row, LIN.x)));
export const Y = LIN.W.map((row, o) => r2(dot(row, LIN.x) + LIN.b[o])); // (2, -2)
/** the same layer on a batch of 2 rows: still 8 numbers, shape (B,3) -> (B,2) */
export const LIN_BATCH = [LIN.x, [0, 1, 2]].map((x) => LIN.W.map((row, o) => r2(dot(row, x) + LIN.b[o])));

/* ================= 2. activation ================= */
export const ACT = [
  { name: 'ReLU', f: (z: number) => Math.max(0, z), c: '#ea580c' },
  { name: 'sigmoid', f: sig, c: '#2563eb' },
  { name: 'tanh', f: Math.tanh, c: '#16a34a' },
  { name: 'SiLU', f: (z: number) => z * sig(z), c: '#7c3aed' },
];
export const ACT_OUT = ACT.map((a) => ({ name: a.name, out: rv(Y.map(a.f)) }));
/** two linear layers with nothing between them collapse into one: W2(W1 x) = (W2 W1) x */
export const STACK2 = { W2: [[1, 0.5], [-1, 1]] as M };
export const COLLAPSE = (() => {
  const lin = LIN.W.map((row) => r2(dot(row, LIN.x))); // no bias, to keep the identity exact
  const two = mv(STACK2.W2, lin).map(r2);
  const W21 = STACK2.W2.map((r) => LIN.W[0].map((_, j) => r2(r[0] * LIN.W[0][j] + r[1] * LIN.W[1][j])));
  const one = mv(W21, LIN.x).map(r2);
  // with a ReLU in the middle the shortcut no longer works
  const relu = mv(STACK2.W2, lin.map((v) => Math.max(0, v))).map(r2);
  return { lin, two, W21, one, relu };
})();

/* ================= 3. embedding ================= */
export const VOCAB = ['the', 'film', 'was', 'not', 'good'];
export const E: M = [[0.1, 0, 0.2], [0.3, 0.1, 0], [0, 0.1, 0.1], [-0.6, 0.9, 0.1], [0.8, 0.4, -0.3]];
export const IDS = [3, 4]; // "not good"
export const EMB_OUT = IDS.map((i) => E[i]);
export const ONEHOT = (i: number) => VOCAB.map((_, k) => (k === i ? 1 : 0));
export const EMB_VIA_ONEHOT = IDS.map((i) => E[0].map((_, j) => r2(ONEHOT(i).reduce((s, o, k) => s + o * E[k][j], 0))));

/* ================= 4. convolution ================= */
export const CV = { x: [1, 2, 0, -1, 3, 1], F: [[1, 0, -1], [0.5, 0.5, 0.5]] as M, b: [0, 0.5], k: 3 };
export const CV_LEN = Math.floor((CV.x.length - CV.k) / 1) + 1; // 4
export const CV_TERMS = (c: number, i: number) => CV.F[c].map((f, j) => r2(f * CV.x[i + j]));
export const CV_OUT: M = CV.F.map((f, c) => Array.from({ length: CV_LEN }, (_, i) => r2(dot(f, CV.x.slice(i, i + CV.k)) + CV.b[c])));
/** the same weights on a longer signal: the layer does not grow */
export const CV_LONG_LEN = (n: number) => Math.floor((n - CV.k) / 1) + 1;

/* ================= 5. pooling ================= */
export const POOL_K = 2;
export const POOL_LEN = Math.floor((CV_LEN - POOL_K) / POOL_K) + 1; // 2
export const MAXP: M = CV_OUT.map((r) => Array.from({ length: POOL_LEN }, (_, i) => Math.max(...r.slice(i * POOL_K, i * POOL_K + POOL_K))));
export const AVGP: M = CV_OUT.map((r) => Array.from({ length: POOL_LEN }, (_, i) => r2(mean(r.slice(i * POOL_K, i * POOL_K + POOL_K)))));
/** shift the input by one position: max pooling's output barely moves for this window */
export const SHIFTED = (() => {
  const x = [0, 1, 2, 0, -1, 3];
  const o = CV.F[0].length ? Array.from({ length: CV_LEN }, (_, i) => r2(dot(CV.F[0], x.slice(i, i + CV.k)) + CV.b[0])) : [];
  return { x, conv: o, max: Array.from({ length: POOL_LEN }, (_, i) => Math.max(...o.slice(i * POOL_K, i * POOL_K + POOL_K))) };
})();

/* ================= 6. recurrent ================= */
export const RN = { W: [[0.5, -0.6], [0.4, 0.3]] as M, U: [[1, -0.8], [0.2, 1.2]] as M, b: [0.1, -0.1], h0: [0.5, -0.5], xs: [[1, 0], [0, 1]] };
export type RnnStep = { h0: V; x: V; wh: V; ux: V; z: V; h: V };
export function rnnStep(h0: V, x: V): RnnStep {
  const wh = rv(mv(RN.W, h0)), ux = rv(mv(RN.U, x)), z = rv(wh.map((v, i) => v + ux[i] + RN.b[i]));
  return { h0, x, wh, ux, z, h: rv(z.map(Math.tanh)) };
}
export const RN1 = rnnStep(RN.h0, RN.xs[0]);
export const RN2 = rnnStep(RN1.h, RN.xs[1]);
export const RN_PARAMS = { hand: 2 * 2 + 2 * 2 + 2, rnn: P.rnn(2, 2), gru: P.gru(2, 2), lstm: P.lstm(2, 2) };

/* ================= 7. attention ================= */
export const AT = {
  X: [[1, 0], [0, 1], [1, 1]] as M,
  Wq: [[1, 1], [-1, 1]] as M, Wk: [[1, 0], [1, 1]] as M, Wv: [[1, 0], [0, 2]] as M,
  words: ['the', 'cat', 'sat'],
};
export const AT_D = 2;
export const AT_Q = AT.X.map((x) => mv(AT.Wq, x).map(r2));
export const AT_K = AT.X.map((x) => mv(AT.Wk, x).map(r2));
export const AT_V = AT.X.map((x) => mv(AT.Wv, x).map(r2));
export const AT_SQ = r2(Math.sqrt(AT_D));
export const AT_RAW: M = AT_Q.map((q) => AT_K.map((k) => r2(dot(q, k))));
export const AT_S: M = AT_RAW.map((r) => r.map((v) => r2(v / Math.sqrt(AT_D))));
/** e^z rounded first, then the sum of the rounded numbers, so the screen adds up on a calculator */
export const softmax = (z: V) => { const e = rv(z.map(Math.exp)), s = r2(e.reduce((a, b) => a + b, 0)); return { e, sum: s, w: rv(e.map((v) => v / s)) }; };
export const AT_ROW = softmax(AT_S[2]); // last word, sees all three
export const AT_OUT = [0, 1].map((j) => r2(AT_ROW.w.reduce((s, w, i) => s + w * AT_V[i][j], 0)));
/** causal: row i may read columns 0..i only, future scores become -inf before the softmax */
export const AT_MASKED: M = AT_S.map((r, i) => r.map((v, j) => (j <= i ? v : -Infinity)));
export const AT_W_FREE: M = AT_S.map((r) => softmax(r).w);
export const AT_W_CAUSAL: M = AT_MASKED.map((r) => { const k = r.filter((v) => v > -Infinity); const s = softmax(k); return r.map((v, j) => (v > -Infinity ? s.w[j] : 0)); });
export const AT_PARAMS = { toy: P.mha(AT_D), real: real('MultiheadAttention') };

/* ================= 8. normalisation ================= */
export const NB = { X: [[2, 4, 6], [1, 7, 4], [6, 1, 5]] as M, gamma: 1, beta: 0 };
const norm = (a: V) => { const m = mean(a), v = variance(a), s = Math.sqrt(v + EPS); return { m: r2(m), v: r2(v), s: r2(s), z: a.map((x) => r2((x - m) / s)) }; };
export const BN_COLS = [0, 1, 2].map((j) => norm(NB.X.map((r) => r[j])));
export const BN_OUT: M = NB.X.map((_, i) => BN_COLS.map((c) => c.z[i]));
export const LN_ROWS = NB.X.map((r) => norm(r));
export const LN_OUT: M = LN_ROWS.map((r) => r.z);
/** swap the third example for [10, 1, 5] and look at example 1 again */
export const NB2 = [NB.X[0], NB.X[1], [10, 1, 5]];
export const BN_OUT2: M = NB2.map((_, i) => [0, 1, 2].map((j) => norm(NB2.map((r) => r[j])).z[i]));
export const LN_OUT2: M = NB2.map((r) => norm(r).z);
export const NORM_PARAMS = { bn: P.norm(3), ln: P.norm(3), real: real('LayerNorm') };

/* ================= 9. dropout ================= */
export const DR = { h: [2, 4, -2, 6], p: 0.5 };
function mulberry(seed: number) { let a = seed; return () => { a += 0x6d2b79f5; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const draw = (rand: () => number) => DR.h.map(() => (rand() >= DR.p ? 1 : 0));
export const DR_SEED = 7;
export const DR_MASK = draw(mulberry(DR_SEED));
export const DR_SCALE = 1 / (1 - DR.p);
export const DR_OUT = DR.h.map((v, i) => r2(v * DR_MASK[i] * DR_SCALE));
export const DR_TRIALS = 2000;
export const DR_MEAN = (() => {
  const rand = mulberry(99), acc = DR.h.map(() => 0);
  for (let t = 0; t < DR_TRIALS; t++) { const m = draw(rand); m.forEach((k, i) => { acc[i] += DR.h[i] * k * DR_SCALE; }); }
  return acc.map((a) => r2(a / DR_TRIALS));
})();
/** several example masks to draw (seeded) */
export const DR_MASKS = (() => { const rand = mulberry(DR_SEED + 1); return Array.from({ length: 3 }, () => draw(rand)); })();

/* ================= 10. residual ================= */
export const RS = { x: [1, 2, -1], W: [[0.1, 0, 0.2], [0, 0.2, 0], [-0.1, 0.1, 0.1]] as M };
export const RS_F = RS.W.map((row) => r2(dot(row, RS.x)));
export const RS_Y = RS.x.map((v, i) => r2(v + RS_F[i]));
export const RS_SLOPE = 0.1;
export const RS_DEPTHS = [1, 5, 10, 20];
export const RS_PLAIN = RS_DEPTHS.map((d) => RS_SLOPE ** d);
export const RS_RES = RS_DEPTHS.map((d) => (1 + RS_SLOPE) ** d);

/* ================= 11. output heads ================= */
export const HD = { z: [2, 1, 0.1], target: 0, zbin: 2, zreg: 2 };
export const HD_SOFT = softmax(HD.z);
export const HD_CE = r2(-Math.log(HD_SOFT.w[HD.target]));
export const HD_BIN = r2(sig(HD.zbin));
export const HD_PARAMS = { head: P.linear(2, 3) };

/* ================= 12. a whole stack, counted ================= */
export const STK = [
  { name: 'Embedding(5, 3)', shape: '(2) → (2, 3)', f: '5 × 3', p: P.embedding(5, 3) },
  { name: 'mean over words', shape: '(2, 3) → (3)', f: 'none', p: 0 },
  { name: 'Linear(3, 2)', shape: '(3) → (2)', f: '3·2 + 2', p: P.linear(3, 2) },
  { name: 'LayerNorm(2)', shape: '(2) → (2)', f: '2 × 2', p: P.norm(2) },
  { name: 'ReLU', shape: '(2) → (2)', f: 'none', p: 0 },
  { name: 'Linear(2, 3) head', shape: '(2) → (3)', f: '2·3 + 3', p: P.linear(2, 3) },
];
export const STK_TOTAL = STK.reduce((s, r) => s + r.p, 0);
/** one real transformer block, d = 512, feed-forward 2048 */
export const BLOCK = [
  { name: 'attention (4 projections)', v: P.mha(512) },
  { name: 'LayerNorm 1', v: P.norm(512) },
  { name: 'feed-forward 512 → 2048', v: P.linear(512, 2048) },
  { name: 'feed-forward 2048 → 512', v: P.linear(2048, 512) },
  { name: 'LayerNorm 2', v: P.norm(512) },
];
export const BLOCK_TOTAL = BLOCK.reduce((s, r) => s + r.v, 0);
export const EMB_REAL = P.embedding(32000, 512);
