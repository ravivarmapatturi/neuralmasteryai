/**
 * Every number in the "Training deep networks" lesson. The heavy runs (a real 6-layer network trained with SGD on
 * two noisy moons, plus variants) are produced by scripts/gen-train-runs.ts into trainRuns.json; everything shown
 * "by hand" (batch norm on one batch, clipping, fp16 rounding, loss scaling, patience, accumulation ...) is computed here.
 */
import RUNS from './trainRuns.json';

export const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3), f4 = (v: number) => v.toFixed(4);
export const pc = (v: number) => `${Math.round(v * 100)}%`;
/** scientific notation with one digit: 4.2e-1 */
export const sci = (v: number, d = 1) => (v === 0 ? '0' : v.toExponential(d).replace('e+', 'e'));
export const lg = (v: number) => Math.log10(Math.max(v, 1e-30));
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
const mn = (a: number[]) => Math.min(...a);
const mx = (a: number[]) => Math.max(...a);
function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

/* ================= 1. the training loop on one batch of four ================= */
const L1 = RUNS.loop1;
export const LOOP = (() => {
  const li = L1.p.map((p, i) => -Math.log(L1.y[i] ? p : 1 - p));
  const loss = mean(li), wNew = L1.w - L1.lr * L1.g;
  return { ...L1, li, loss, wNew };
})();
export const RUN = { loss: RUNS.loopRun.loss, smooth: RUNS.loopRun.perEpoch, evals: RUNS.loopRun.evalAt, bs: 32, n: 400 };
export const STEPS_PER_EPOCH = 400 / 32;

/* ================= 2. gradient per layer ================= */
export type GradKey = 'sigmoid' | 'healthy' | 'explode';
export const GRAD = RUNS.grad as Record<GradKey, { layer: number[][]; loss: number[]; acc: number }>;
export const GRAD_NAME: Record<GradKey, string> = { sigmoid: 'sigmoid', healthy: 'ReLU + He', explode: 'ReLU, init x2.2' };
export const GRAD_LR: Record<GradKey, number> = { sigmoid: 0.5, healthy: 0.1, explode: 0.002 };
/** the layer-to-layer ratios at step 0 for the sigmoid net, from the output back to the input (the by-hand chain) */
export const CHAIN = (() => {
  const g = GRAD.sigmoid.layer[0]; // index 0 = first layer .. 5 = last
  return [5, 4, 3, 2, 1, 0].map((l, i, a) => ({ layer: l + 1, g: g[l], ratio: i === 0 ? 1 : g[l] / g[a[i - 1]] }));
})();

/* ================= 3. histograms ================= */
export type HistKey = 'small' | 'good' | 'big';
export const HIST = RUNS.hist as Record<HistKey, { snaps: { s: number; acts: number[][]; grads: number[][]; ln: number[] }[]; loss: number[]; acc: number }>;
export const HIST_NAME: Record<HistKey, string> = { small: 'weights too small (x0.3)', good: 'Xavier scale (x1)', big: 'weights too big (x3.5)' };
/** one layer, one example: eight neurons -> tanh -> a five-bar histogram */
export const HZ = [-2.1, -0.6, 0.2, 0.9, 1.4, -0.1, 2.6, 0.5];
export const HA = HZ.map(Math.tanh);
export const HBINS = [-1, -0.6, -0.2, 0.2, 0.6, 1.0];
export const HCNT = HBINS.slice(0, 5).map((lo, i) => HA.filter((a) => a >= lo && (a < HBINS[i + 1] || (i === 4 && a <= 1))).length);

/* ================= 4. batch norm on one mini-batch ================= */
export const BN_Z = RUNS.bnEx.map((v) => Math.round(v * 10) / 10); // four values of ONE feature
export const BN_G = 2, BN_B = 1;
export const BN = (() => {
  const m = mean(BN_Z), v = mean(BN_Z.map((z) => (z - m) ** 2)), sd = Math.sqrt(v + 1e-5);
  const zh = BN_Z.map((z) => (z - m) / sd), out = zh.map((z) => BN_G * z + BN_B);
  return { m, v, sd, zh, out, dev: BN_Z.map((z) => z - m) };
})();
/** six features x eight samples, each feature on its own offset and scale: before / after normalisation */
export const BN_COLS = (() => {
  const r = rng(11), offs = [3.2, -2.0, 0.5, 6.0, -4.5, 1.5], scs = [0.5, 2.4, 1.0, 0.7, 1.6, 3.2];
  return offs.map((o, j) => { const raw = Array.from({ length: 8 }, () => o + scs[j] * gauss(r)), m = mean(raw), s = Math.sqrt(mean(raw.map((v) => (v - m) ** 2))); return { raw, norm: raw.map((v) => (v - m) / s), m, s }; });
})();
export const BNRUN = RUNS.bnRun, BNLOW = RUNS.bnLow;

/* ================= 5. layer norm vs batch norm ================= */
export const NM = [[2, 4, 6, 8, 10], [1, 3, 2, 6, 3], [5, 5, 7, 3, 5], [4, 8, 4, 2, 7]]; // 4 samples (rows) x 5 features (columns)
const stats = (a: number[]) => { const m = mean(a), v = mean(a.map((x) => (x - m) ** 2)); return { m, v, sd: Math.sqrt(v), n: a.map((x) => (x - m) / Math.sqrt(v + 1e-5)) }; };
export const NM_COL = stats(NM.map((r) => r[1])); // batch norm: feature 2 across the 4 samples
export const NM_ROW = stats(NM[1]); // layer norm: sample 2 across the 5 features
export const NM_BN = NM[0].map((_, j) => stats(NM.map((r) => r[j]))); // all columns
export const NM_LN = NM.map((r) => stats(r));
/** how noisy is a batch statistic? std of the batch mean over many draws, for growing batch size */
export const BSTAT = (() => {
  const r = rng(5), pool = Array.from({ length: 4000 }, () => gauss(r));
  return [1, 2, 4, 8, 32, 128].map((b) => { const ms = Array.from({ length: 400 }, () => mean(Array.from({ length: b }, () => pool[Math.floor(r() * pool.length)]))); const m = mean(ms); return { b, sd: Math.sqrt(mean(ms.map((x) => (x - m) ** 2))) }; });
})();

/* ================= 6. residual connections ================= */
export const RES_F = 0.2, RES_N = 6;
export const RES_HAND = Array.from({ length: RES_N + 1 }, (_, k) => ({ k, plain: RES_F ** k, skip: (1 + RES_F) ** k }));
export const RES = RUNS.resid as Record<'plain' | 'skip', { layer0: number[]; layerEnd: number[]; loss: number[]; acc: number }>;

/* ================= 7. gradient clipping ================= */
export const CLIP_G = [6, -8], CLIP_MAX = 1;
export const CLIP = (() => { const n = Math.hypot(CLIP_G[0], CLIP_G[1]), s = Math.min(1, CLIP_MAX / n); return { n, s, out: CLIP_G.map((v) => v * s) }; })();
export const CLIPRUN = RUNS.clip;
export const SPIKES = [30, 62];

/* ================= 8. learning-rate finder ================= */
export const LRF = (() => {
  const lr = RUNS.lrf.lr, loss = RUNS.lrf.loss, imin = loss.indexOf(mn(loss));
  let isteep = 0, steep = 0;
  for (let i = 3; i < imin; i++) { const d = (loss[i - 3] - loss[i]) / (lg(lr[i]) - lg(lr[i - 3])); if (d > steep) { steep = d; isteep = i; } }
  return { lr, loss, imin, isteep, lrMin: lr[imin], lrPick: lr[imin] / 10, rows: [0, 30, 60, 90, 110].map((i) => ({ i, lr: lr[i], loss: loss[i] })) };
})();
export const LRRUNS = RUNS.lrRuns as Record<string, number[]>;

/* ================= 9. batch size, noise, generalisation ================= */
export const BSZ = [1, 4, 16, 64, 256];
export const NOISE = RUNS.noise as unknown as Record<string, [number, number]>;
export const GS = RUNS.gs as Record<string, number[]>;
export const BHAND = { one: GS.g1.slice(0, 4), sixteen: GS.g16.slice(0, 4) };
export const BATCHRUN = RUNS.batch as Record<string, { steps: number; va: number; vl: number; tl: number; ta: number; gap: number; loss: number[] }>;
export const NOISE_TRUE = NOISE['256'][0];

/* ================= 10. under- and over-fitting, early stopping ================= */
export type FitKey = 'under' | 'good' | 'over';
export const FIT = RUNS.fit as Record<FitKey, { s: number[]; tl: number[]; vl: number[]; ta: number[]; va: number[] }>;
export const FIT_NAME: Record<FitKey, string> = { under: 'too small', good: 'wide + decay', over: 'wide, no brakes' };
export const EARLY = (() => {
  const o = FIT.over, patience = 3, rows: { s: number; vl: number; best: number; bad: number }[] = [];
  let best = Infinity, bi = 0, bad = 0, stop = -1;
  for (let i = 0; i < o.s.length; i++) {
    if (o.vl[i] < best) { best = o.vl[i]; bi = i; bad = 0; } else bad++;
    rows.push({ s: o.s[i], vl: o.vl[i], best, bad });
    if (bad >= patience && stop < 0) { stop = i; break; }
  }
  return { patience, rows, bi, stop, best, bestStep: o.s[bi], stopStep: o.s[stop], endVl: o.vl[o.vl.length - 1], endVa: o.va[o.va.length - 1], bestVa: o.va[bi] };
})();

/* ================= 11. mixed precision ================= */
/** round a number to the nearest fp16 value (1 sign, 5 exponent, 10 mantissa bits) */
export function fp16(x: number): number {
  if (x === 0 || !Number.isFinite(x)) return x;
  const s = Math.sign(x), a = Math.abs(x);
  if (a >= 65520) return s * Infinity;
  const e = Math.max(Math.floor(Math.log2(a)), -14), q = 2 ** (e - 10);
  return s * Math.round(a / q) * q;
}
export const FP16 = { max: 65504, minNormal: 2 ** -14, minSub: 2 ** -24 };
export const MPH = (() => {
  const g = 2.0e-8, S = 8192, big = 9.0;
  const sc = g * S, sh = fp16(sc);
  return { g, S, plain: fp16(g), sc, sh, back: sh / S, big, bigSc: big * S, bigH: fp16(big * S) };
})();
export const MPG = (RUNS.mpGrads as number[]).filter((v) => v !== 0).map((v) => Math.abs(v));
export const mpCount = (scale: number) => { let under = 0, sub = 0, over = 0; for (const v of MPG) { const h = fp16(v * scale); if (!Number.isFinite(h)) over++; else if (h === 0) under++; else if (Math.abs(h) < FP16.minNormal) sub++; } return { under, sub, over, n: MPG.length }; };
/** dynamic loss scaling: halve and skip the step on overflow, double after 10 clean steps */
export const DLS = (() => {
  const gm = RUNS.mpMax as number[], sc: number[] = [], skipped: boolean[] = [];
  let S = 2 ** 16, good = 0;
  for (let i = 0; i < gm.length; i++) {
    sc.push(S);
    if (gm[i] * S > FP16.max) { skipped.push(true); S /= 2; good = 0; } else { skipped.push(false); good++; if (good >= 10) { S *= 2; good = 0; } }
  }
  return { sc, skipped, gm, nSkip: skipped.filter(Boolean).length };
})();

/* ================= 12. gradient accumulation ================= */
export const ACC = { micro: RUNS.accum.micro, full: RUNS.accum.full, sumMean: mean(RUNS.accum.micro) };
export const ACCMEM = [[32, 1], [16, 2], [8, 4], [4, 8], [1, 32]].map(([m, k]) => ({ micro: m, k, eff: m * k, mem: m / 32 }));

/* ================= 13. debugging ================= */
export type DbgKey = 'healthy' | 'slow' | 'raw' | 'nozero' | 'zeros';
export const DBG = RUNS.debug as Record<DbgKey, { loss: number[]; acc: number }>;
export const DBG_NAME: Record<DbgKey, string> = { healthy: 'healthy', slow: 'lr 5e-5', raw: 'inputs x400', nozero: 'no zero_grad', zeros: 'all-zero init' };
export const LN2 = Math.log(2);
export { RUNS };
export { mean, sum, mn, mx };
