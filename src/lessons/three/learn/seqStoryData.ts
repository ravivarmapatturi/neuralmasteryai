/**
 * Every number in the sequence-models lesson. One running sentence, "the film was not good", read by tiny 2-unit
 * networks with weights of one decimal. Every state is rounded to 2 decimals after each step, so a learner can redo
 * any line with a calculator and get the number on screen. Nothing is typed in except the weights and the words.
 */
export type V = number[];
export const r2 = (v: number) => Math.round(v * 100) / 100;
const rv = (v: V) => v.map(r2);
export const sig = (z: number) => 1 / (1 + Math.exp(-z));
const dot = (a: V, b: V) => a.reduce((s, v, i) => s + v * b[i], 0);
const mv = (M: V[], v: V) => M.map((row) => dot(row, v));
const add = (...vs: V[]) => vs[0].map((_, i) => vs.reduce((s, v) => s + v[i], 0));
const mul = (a: V, b: V) => a.map((v, i) => v * b[i]);
const mt = (M: V[]) => M[0].map((_, j) => M.map((row) => row[j]));

/* ================= the sentence ================= */
export const WORDS = ['the', 'film', 'was', 'not', 'good'];
/** 2-d word vectors: (positive-ness, negation) */
export const EMB: Record<string, V> = { the: [0.1, 0], film: [0.3, 0.1], was: [0, 0.1], not: [0, 1], good: [1, 0], bad: [-1, 0] };
export const X = WORDS.map((w) => EMB[w]);
export const SWAPPED = ['the', 'film', 'was', 'good', 'not'];
export const BAG = (ws: string[]) => ['the', 'film', 'was', 'not', 'good'].map((w) => ws.filter((x) => x === w).length);

/* ================= 1. the plain RNN ================= */
export const W: V[] = [[0.5, -0.6], [0.4, 0.3]];
export const U: V[] = [[1.0, -0.8], [0.2, 1.2]];
export const B: V = [0.1, -0.1];
export const VO: V = [-1.2, 0.9]; // read-out, set by hand so that "not good" scores below zero: score = VO . h
export type RnnStep = { h0: V; x: V; wh: V; ux: V; z: V; h: V };
export function rnnStep(h0: V, x: V, w = W, u = U, b = B): RnnStep {
  const wh = rv(mv(w, h0)), ux = rv(mv(u, x)), z = rv(add(wh, ux, b));
  return { h0, x, wh, ux, z, h: rv(z.map(Math.tanh)) };
}
export function rnnRun(xs: V[], w = W, u = U, b = B): RnnStep[] {
  const out: RnnStep[] = []; let h: V = [0, 0];
  for (const x of xs) { const s = rnnStep(h, x, w, u, b); out.push(s); h = s.h; }
  return out;
}
export const RUN = rnnRun(X);
export const RUN_SWAP = rnnRun(SWAPPED.map((w) => EMB[w]));
export const score = (h: V) => r2(dot(VO, h));
export const HAND_T = 3; // the worked step reads "not" (index 3), with the state left by "the film was"
export const HAND = RUN[HAND_T];

/* ================= 2. backprop through time ================= */
export const TARGET = -1; // true score for "the film was not good"
export const YHAT = score(RUN[4].h);
export const DL_DY = r2(YHAT - TARGET);
/** gradient flowing back: delta_T = dL/dy * VO, then delta_{t-1} = W^T ((1 - h_t^2) * delta_t) */
export type Back = { t: number; d: V; gate: V; pre: V; norm: number };
export function backRun(run: RnnStep[], w = W, d0: V): Back[] {
  const out: Back[] = []; let d = d0;
  for (let t = run.length - 1; t >= 0; t--) {
    const gate = rv(run[t].h.map((h) => 1 - h * h)), pre = rv(mul(gate, d));
    out.push({ t, d, gate, pre, norm: Math.hypot(d[0], d[1]) });
    d = rv(mv(mt(w), pre));
  }
  return out;
}
export const D0: V = rv(VO.map((v) => v * DL_DY));
export const BACK = backRun(RUN, W, D0);
/** a long read: the same sentence repeated 6 times (30 steps); gradient norm at each distance back, for three sizes of W */
const LONG_X = Array.from({ length: 30 }, (_, i) => X[i % 5]);
export const SCALES = [0.6, 1, 3];
export const LONG = SCALES.map((s) => {
  const w = W.map((r) => r.map((v) => v * s)), run = rnnRun(LONG_X, w);
  const d0: V = [1, 0]; let d = d0; const norms: number[] = [];
  for (let t = run.length - 1; t >= 0; t--) {
    norms.push(Math.hypot(d[0], d[1]));
    const g = run[t].h.map((h) => 1 - h * h);
    d = mv(mt(w), mul(g, d));
  }
  return { s, norms };
});

/* ================= 3. LSTM ================= */
export const NH = 2;
/** each gate: 2 rows over [h1, h2, x1, x2] */
export const LW = {
  f: [[0.4, 0.2, 0.3, -1.0], [0.1, 0.5, 0.2, 0.4]],
  i: [[0.6, -0.3, 0.8, 0.5], [-0.2, 0.4, 0.5, 0.1]],
  g: [[0.5, 0.4, 1.0, -0.6], [-0.3, 0.2, -0.4, 0.9]],
  o: [[0.3, 0.1, 0.4, 0.2], [0.2, 0.6, 0.1, 0.5]],
};
export const LB = { f: [1.0, 1.0], i: [0, 0], g: [0, 0], o: [0, 0] };
export type LstmStep = { h0: V; c0: V; x: V; cat: V; zf: V; zi: V; zg: V; zo: V; f: V; i: V; g: V; o: V; fc: V; ig: V; c: V; tc: V; h: V };
export function lstmStep(h0: V, c0: V, x: V, bf = LB.f): LstmStep {
  const cat = [...h0, ...x];
  const z = (k: 'f' | 'i' | 'g' | 'o', b: V) => rv(add(mv(LW[k], cat), b));
  const zf = z('f', bf), zi = z('i', LB.i), zg = z('g', LB.g), zo = z('o', LB.o);
  const f = rv(zf.map(sig)), i = rv(zi.map(sig)), g = rv(zg.map(Math.tanh)), o = rv(zo.map(sig));
  const fc = rv(mul(f, c0)), ig = rv(mul(i, g)), c = rv(add(fc, ig)), tc = rv(c.map(Math.tanh)), h = rv(mul(o, tc));
  return { h0, c0, x, cat, zf, zi, zg, zo, f, i, g, o, fc, ig, c, tc, h };
}
export function lstmRun(xs: V[], bf = LB.f): LstmStep[] {
  const out: LstmStep[] = []; let h: V = [0, 0], c: V = [0, 0];
  for (const x of xs) { const s = lstmStep(h, c, x, bf); out.push(s); h = s.h; c = s.c; }
  return out;
}
export const LRUN = lstmRun(X);
export const LHAND = LRUN[HAND_T];
/** the cell state is a conveyor: gradient back along it is the product of the forget gates; 30 steps, forget bias 0 / 1 / 3 */
export const CONV = [0, 1, 3].map((bf) => {
  const run = lstmRun(LONG_X, [bf, bf]); let p = 1; const prod: number[] = [1];
  for (let t = run.length - 1; t >= 1; t--) { p *= run[t].f[0]; prod.push(p); }
  return { bf, prod, meanF: run.reduce((s, r) => s + r.f[0], 0) / run.length };
});
/** the RNN comparison along the same 30 steps: gradient norm at the same distance */
export const RNN30 = LONG[1].norms;

/* ================= 4. GRU ================= */
export const GW = {
  z: [[0.5, -0.2, 0.6, 0.3], [0.1, 0.4, -0.3, 0.8]],
  r: [[0.4, 0.3, 0.2, -0.5], [-0.1, 0.6, 0.5, 0.2]],
  n: [[0.7, -0.4, 1.0, -0.7], [0.3, 0.5, -0.2, 1.0]], // acts on [r*h, x]
};
export type GruStep = { h0: V; x: V; zz: V; zr: V; z: V; r: V; rh: V; zn: V; n: V; keep: V; put: V; h: V };
export function gruStep(h0: V, x: V): GruStep {
  const cat = [...h0, ...x];
  const zz = rv(mv(GW.z, cat)), zr = rv(mv(GW.r, cat)), z = rv(zz.map(sig)), r = rv(zr.map(sig));
  const rh = rv(mul(r, h0)), zn = rv(mv(GW.n, [...rh, ...x])), n = rv(zn.map(Math.tanh));
  const keep = rv(z.map((v, i) => (1 - v) * h0[i])), put = rv(mul(z, n));
  return { h0, x, zz, zr, z, r, rh, zn, n, keep, put, h: rv(add(keep, put)) };
}
export function gruRun(xs: V[]): GruStep[] { const out: GruStep[] = []; let h: V = [0, 0]; for (const x of xs) { const s = gruStep(h, x); out.push(s); h = s.h; } return out; }
export const GRUN = gruRun(X);
export const GHAND = GRUN[HAND_T];
export const PARAMS = { rnn: 2 * 2 + 2 * 2 + 2, gru: 3 * (2 * 4 + 2) , lstm: 4 * (2 * 4 + 2) };

/* ================= 5. bidirectional ================= */
export const W2: V[] = [[0.3, 0.5], [-0.4, 0.6]];
export const U2: V[] = [[0.8, -0.5], [0.4, 1.0]];
export const B2: V = [0, 0.1];
/** forward run (left to right) and backward run (right to left, stored by word position) */
export const FWD = rnnRun(X);
const bwdRaw = rnnRun([...X].reverse(), W2, U2, B2);
export const BWD = [...bwdRaw].reverse();
/** at the word "not": forward state vs backward state, and the same two when the last word is "bad" instead of "good" */
export const BI_POS = 3;
const X_BAD = [...X.slice(0, 4), EMB.bad];
export const FWD_BAD = rnnRun(X_BAD);
export const BWD_BAD = [...rnnRun([...X_BAD].reverse(), W2, U2, B2)].reverse();

/* ================= 6. seq2seq ================= */
export const CONTEXT = RUN[4].h; // the encoder's last state: the whole sentence in two numbers
/** how much one changed first word moves the final encoder state, by sentence length (the first word is changed from "the" to "good") */
export const FIRST_WORD = [1, 2, 3, 4, 5, 6, 8, 10].map((n) => {
  const xs = Array.from({ length: n }, (_, i) => X[i % 5]); const ys = xs.map((x, i) => (i === 0 ? EMB.good : x));
  const a = rnnRun(xs).pop()!.h, b = rnnRun(ys).pop()!.h;
  return { n, d: Math.hypot(a[0] - b[0], a[1] - b[1]) };
});
/** a decoder that writes one number per step: s_k = tanh(WD s_{k-1} + ud y_{k-1}), y_k = vd . s_k */
export const WD: V[] = [[0.6, 0.2], [-0.3, 0.7]];
export const UD: V = [0.9, -0.5];
export const VD: V = [1.0, 0.8];
export type DecStep = { s0: V; yin: number; ws: V; uy: V; z: V; s: V; y: number };
export function decStep(s0: V, yin: number): DecStep {
  const ws = rv(mv(WD, s0)), uy = rv(UD.map((u) => u * yin)), z = rv(add(ws, uy)), s = rv(z.map(Math.tanh));
  return { s0, yin, ws, uy, z, s, y: r2(dot(VD, s)) };
}
export const DEC: DecStep[] = (() => { const o: DecStep[] = []; let s = CONTEXT, y = 0; for (let k = 0; k < 4; k++) { const d = decStep(s, y); o.push(d); s = d.s; y = d.y; } return o; })();

/* ================= 7. teacher forcing ================= */
/** the true output series: a wave with a little seeded wobble */
const wob = [0.04, -0.05, 0.03, -0.06, 0.05, -0.03, 0.06, -0.04, 0.02, -0.05, 0.05, -0.02, 0.06, -0.06, 0.03, -0.04];
export const TRUTH = wob.map((e, k) => r2(0.9 * Math.sin(0.55 * k) + e));
/** a one-step model y_k = a*y_{k-1} + c*y_{k-2} fitted by least squares on the true series (this is what teacher forcing trains) */
const rows = TRUTH.slice(2).map((y, i) => ({ p1: TRUTH[i + 1], p2: TRUTH[i], y }));
const s11 = rows.reduce((q, r) => q + r.p1 * r.p1, 0), s12 = rows.reduce((q, r) => q + r.p1 * r.p2, 0), s22 = rows.reduce((q, r) => q + r.p2 * r.p2, 0);
const t1 = rows.reduce((q, r) => q + r.p1 * r.y, 0), t2 = rows.reduce((q, r) => q + r.p2 * r.y, 0), det = s11 * s22 - s12 * s12;
export const FIT_A = r2((t1 * s22 - t2 * s12) / det), FIT_C = r2((s11 * t2 - s12 * t1) / det);
export const oneStep = (y1: number, y2: number) => r2(FIT_A * y1 + FIT_C * y2);
/** teacher forcing: inputs are the true previous values; free-running: inputs are the model's own previous outputs */
export const TF = TRUTH.slice(2).map((_, i) => oneStep(TRUTH[i + 1], TRUTH[i]));
export const FREE = (() => { const o = [TRUTH[0], TRUTH[1]]; for (let k = 2; k < TRUTH.length; k++) o.push(oneStep(o[k - 1], o[k - 2])); return o.slice(2); })();
export const TF_ERR = TF.map((p, i) => r2(Math.abs(p - TRUTH[i + 2])));
export const FREE_ERR = FREE.map((p, i) => r2(Math.abs(p - TRUTH[i + 2])));

/* ================= 8. attention ================= */
/** the decoder state before writing output 2, against the five encoder states */
export const ATT_Q: V = [-1.5, 2.0]; // a decoder state set by hand to be "looking for a negation"
export const ATT_H = RUN.map((r) => r.h);
export const ATT_SCORE = ATT_H.map((h) => r2(dot(ATT_Q, h)));
export const ATT_W = (() => { const e = ATT_SCORE.map((s) => Math.exp(s)), t = e.reduce((a, b) => a + b, 0); return e.map((v) => r2(v / t)); })();
export const ATT_CTX = rv(ATT_H[0].map((_, j) => ATT_H.reduce((s, h, i) => s + ATT_W[i] * h[j], 0)));
