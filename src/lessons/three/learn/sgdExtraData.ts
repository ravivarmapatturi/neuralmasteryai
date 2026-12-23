/**
 * Extra exact computations for the SGD lesson movies that sit beside the main story (sgdStoryData.ts):
 *  ORDER (sorted vs shuffled visiting order, weight trace over the last passes), GRAD_NOISE (gradient of random mini-batches
 *  of size 1..16 at one fixed point), MOM_BETA (momentum coefficients, loss curves and the memory weights), SCALE_FIELD
 *  (downhill arrows on the raw and the standardised loss bowl) and AVG (plain iterate vs running average, ASGD).
 * Seeded, nothing typed by hand.
 */
import { BATCH, CONT_R, CONT_Z, MIN, MIN_RAW, N, PATH_EPOCHS, SCALE, SGD_LR, SCHED, WIN_R, WIN_Z, XZ, Y, runSgd, type Pt } from './sgdStoryData';
import { LTRAIN } from './sgdStoryData';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/* ---------- 1. visiting order: the weight w over the last passes ---------- */
export const ORD_FROM = 11, ORD_TO = 15;
export const ORDER = ([
  ['sorted by price, no shuffle', 'sorted', '#ea580c', 41],
  ['shuffled every pass', 'shuffle', '#16a34a', 41],
] as const).map(([name, order, color, seed]) => {
  const run = runSgd({ name, color, batch: 1, order, epochs: 15, lr: () => SGD_LR, seed });
  const a = run.epochEnd[ORD_FROM], z = run.epochEnd[ORD_TO];
  const idx = Array.from({ length: z - a }, (_, i) => a + i + 1);           // update numbers (1-based) inside the window
  const w = [run.path[a].w, ...idx.map((i) => run.path[i].w)];               // weight before the window then after every update
  const price = idx.map((i) => Y[run.used[i - 1][0]]);                      // price of the house used by that update
  const passRange = Array.from({ length: ORD_TO - ORD_FROM }, (_, e) => {
    const seg = w.slice(e * N, (e + 1) * N + 1);
    return Math.max(...seg) - Math.min(...seg);
  });
  const driftFirst = (e: number) => run.path[run.epochEnd[ORD_FROM + e] + 8].w - run.path[run.epochEnd[ORD_FROM + e]].w; // first 8 updates of a pass
  const driftLast = (e: number) => run.path[run.epochEnd[ORD_FROM + e + 1]].w - run.path[run.epochEnd[ORD_FROM + e] + 8].w;
  return {
    name, color, order, w, price, passRange, meanRange: mean(passRange), pass: ORD_TO - ORD_FROM,
    first8: mean(Array.from({ length: ORD_TO - ORD_FROM }, (_, e) => driftFirst(e))), last8: mean(Array.from({ length: ORD_TO - ORD_FROM }, (_, e) => driftLast(e))),
    loss: run.epochLoss[15],
  };
});
export const ORD_W = (() => { const all = ORDER.flatMap((o) => o.w); return [Math.min(...all, MIN.w), Math.max(...all, MIN.w)] as [number, number]; })();
export const ORD_PRICE = [Math.min(...Y), Math.max(...Y)] as [number, number];

/* ---------- 2. gradient of a random mini-batch at one fixed point ---------- */
export const GN_POINT: Pt = BATCH.path[BATCH.epochEnd[4]];
const gradOf = (ids: number[], p: Pt) => {
  let gw = 0, gb = 0;
  for (const i of ids) { const e = p.w * XZ[i] + p.b - Y[i]; gw += 2 * e * XZ[i]; gb += 2 * e; }
  return { gw: gw / ids.length, gb: gb / ids.length };
};
export const GN_TRUE = gradOf([...Array(N).keys()], GN_POINT);
export const GN_SIZES = [1, 2, 4, 8, 16] as const;
export const GN_DRAWS = 300;
export const GRAD_NOISE = GN_SIZES.map((bs) => {
  const r = rng(700 + bs), tips: { gw: number; gb: number }[] = [];
  for (let d = 0; d < GN_DRAWS; d++) {
    const idx = [...Array(N).keys()];
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    tips.push(gradOf(idx.slice(0, bs), GN_POINT));
  }
  const mgw = mean(tips.map((t) => t.gw)), mgb = mean(tips.map((t) => t.gb));
  const rms = Math.sqrt(mean(tips.map((t) => (t.gw - GN_TRUE.gw) ** 2 + (t.gb - GN_TRUE.gb) ** 2)));
  const wrong = tips.filter((t) => t.gw * GN_TRUE.gw + t.gb * GN_TRUE.gb < 0).length;
  return { bs, tips, mgw, mgb, rms, wrongWay: wrong, perEpoch: N / bs };
});
export const GN_LIM = Math.max(...GRAD_NOISE[0].tips.flatMap((t) => [Math.abs(t.gw - GN_TRUE.gw), Math.abs(t.gb - GN_TRUE.gb)]), 1) * 1.05;

/* ---------- 3. momentum coefficients ---------- */
export const MOM_B = [0, 0.5, 0.8, 0.95];
export const MOMB_EPOCHS = 20;
const lg = (v: number) => Math.log10(Math.max(1e-3, v));
export const MOM_BETA = MOM_B.map((beta, k) => {
  const run = runSgd({ name: `β = ${beta}`, color: ['#64748b', '#2563eb', '#7c3aed', '#dc2626'][k], batch: 4, order: 'shuffle', epochs: MOMB_EPOCHS, lr: () => 0.02, mom: beta, seed: 61 });
  const first = run.epochLoss.findIndex((l) => l <= MIN.loss * 1.2);
  const peak = Math.max(...run.epochLoss.slice(1));
  return {
    beta, run, color: run.color, loss5: run.epochLoss[5], loss10: run.epochLoss[10], loss20: run.epochLoss[MOMB_EPOCHS], first: first < 0 ? null : first,
    window: beta === 0 ? 1 : 1 / (1 - beta), memory: Array.from({ length: 12 }, (_, i) => beta ** i), peak,
    curve: run.epochLoss.map(lg),
  };
});
export const MOMB_LG = [Math.floor(Math.min(...MOM_BETA.flatMap((m) => m.curve))), Math.ceil(Math.max(...MOM_BETA.flatMap((m) => m.curve)))] as [number, number];

/* ---------- 4. downhill arrows on the raw and the standardised loss bowl ---------- */
const XR = LTRAIN.map((h) => h.size);
const fieldFor = (x: number[], win: { xr: [number, number]; yr: [number, number] }, min: Pt, nx: number, ny: number) => {
  const arrows: { p: Pt; dx: number; dy: number; cos: number }[] = [];
  const sx = (win.xr[1] - win.xr[0]), sy = (win.yr[1] - win.yr[0]);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const p = { w: win.xr[0] + ((i + 0.5) / nx) * sx, b: win.yr[0] + ((j + 0.5) / ny) * sy };
    let gw = 0, gb = 0;
    for (let k = 0; k < N; k++) { const e = p.w * x[k] + p.b - Y[k]; gw += 2 * e * x[k]; gb += 2 * e; }
    gw /= N; gb /= N;
    // as drawn on the 5.0 x 3.7 plot frame: each axis scaled by (frame size / window range)
    const dxs = (-gw / sx) * 5.0, dys = (-gb / sy) * 3.7, mxs = ((min.w - p.w) / sx) * 5.0, mys = ((min.b - p.b) / sy) * 3.7;
    const nd = Math.hypot(dxs, dys) || 1, nm = Math.hypot(mxs, mys) || 1;
    arrows.push({ p, dx: dxs / nd, dy: dys / nd, cos: (dxs * mxs + dys * mys) / (nd * nm) });
  }
  return arrows;
};
export const SCALE_FIELD = [
  { name: 'standardised size', color: '#16a34a', win: WIN_Z, cont: CONT_Z, min: { w: MIN.w, b: MIN.b }, arrows: fieldFor(XZ, WIN_Z, MIN, 7, 5), path: SCALE.z.pts, kappa: SCALE.kappaZ, reach: SCALE.z.reach, loss60: SCALE.z.lossKeep },
  { name: 'raw size (m²)', color: '#dc2626', win: WIN_R, cont: CONT_R, min: { w: MIN_RAW.w, b: MIN_RAW.b }, arrows: fieldFor(XR, WIN_R, MIN_RAW, 7, 5), path: SCALE.r.pts, kappa: SCALE.kappaR, reach: SCALE.r.reach, loss60: SCALE.r.lossKeep },
].map((s) => ({
  ...s, meanCos: mean(s.arrows.map((a) => a.cos)), badShare: s.arrows.filter((a) => a.cos < 0.7).length / s.arrows.length,
}));
export const SCALE_PATH_EPOCHS = PATH_EPOCHS;

/* ---------- 5. averaging the iterates (ASGD): constant step, running mean of the weights ---------- */
export const AVG_FROM = 20;
export const AVG = (() => {
  const run = SCHED[0].run, n = run.path.length, start = run.epochEnd[AVG_FROM];
  const d = (p: Pt) => Math.hypot(p.w - MIN.w, p.b - MIN.b);
  let sw = 0, sb = 0, cnt = 0;
  const raw: number[] = [], avg: number[] = [], avgPts: Pt[] = [];
  for (let i = start; i < n; i++) {
    sw += run.path[i].w; sb += run.path[i].b; cnt++;
    const a = { w: sw / cnt, b: sb / cnt };
    raw.push(d(run.path[i])); avg.push(d(a)); avgPts.push(a);
  }
  const lossAt = (p: Pt) => mean(XZ.map((z, i) => (p.w * z + p.b - Y[i]) ** 2));
  const last = run.path[n - 1], lastAvg = avgPts[avgPts.length - 1];
  const at = (k: number) => ({ raw: raw[k], avg: avg[k] });
  return {
    run, raw, avg, avgPts, startPass: AVG_FROM, updates: raw.length, lastRaw: raw[raw.length - 1], lastAvg: avg[avg.length - 1],
    meanRaw: mean(raw.slice(-N * 20)), meanAvg: mean(avg.slice(-N * 20)), lossRaw: lossAt(last), lossAvg: lossAt(lastAvg), at,
    lastPts: run.path.slice(n - N * 3),
  };
})();
