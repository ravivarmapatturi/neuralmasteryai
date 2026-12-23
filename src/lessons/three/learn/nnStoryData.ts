/**
 * Every number in the neural-network-fundamentals lesson. The training runs (a few hundred real gradient-descent epochs each,
 * see nnCompute.ts and scripts/_nnbake.mjs) are baked into nnBaked.json; everything cheap (forward passes, backprop, loss, bumps)
 * is computed live here from those trained weights. Running example: 60 points in four blobs, the XOR pattern.
 */
import baked from './nnBaked.json';
import { C0, C1, G, LIM, NPTS, X, Y, BL, BLOBS, copyNet, fwd, grad, ll, lossAcc, mkNet, prob, sigm, type Net } from './nnNet';

export { C0, C1, G, LIM, NPTS, X, Y, BL, BLOBS, copyNet, fwd, grad, ll, prob, sigm, type Net };
const B = baked as unknown as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/* ================= 1. one neuron ================= */
export type NeuronSet = { key: string; w: [number, number]; b: number; name: string; acc: number; z: number[]; p: number[] };
export const NEURONS: NeuronSet[] = ([
  { key: 'a', w: [1.5, 0], b: 0, name: 'weight on x1 only' }, { key: 'b', w: [0, 1.5], b: 0, name: 'weight on x2 only' },
  { key: 'c', w: [1.5, 1.5], b: 0, name: 'both weights equal' }, { key: 'd', w: [1.5, 1.5], b: 1.5, name: 'same weights, bias 1.5' },
] as { key: string; w: [number, number]; b: number; name: string }[]).map((s) => {
  const z = X.map((x) => s.w[0] * x[0] + s.w[1] * x[1] + s.b);
  return { ...s, z, p: z.map(sigm), acc: z.reduce((c, v, i) => c + ((v > 0 ? 1 : 0) === Y[i] ? 1 : 0), 0) / NPTS };
});

/* ================= 2. where one neuron fails ================= */
export type OneSnap = { e: number; w: [number, number]; b: number; loss: number; acc: number };
export const ONE: { snaps: OneSnap[]; final: { loss: number; acc: number }; hist: { e: number; loss: number; acc: number }[] } = B.ONE;
export const SCAN: { th: number; acc: number; t: number }[] = B.SCAN;
export const SCAN_BEST: number = B.SCAN_BEST;

/* ================= 3. linear layers collapse ================= */
export type CollapseRow = { depth: number; init: Net; w: [number, number]; b: number; accInit: number; accDone: number; lossDone: number; heat: number[]; layers: { W: number[][]; b: number[] }[] };
export const COLLAPSE: CollapseRow[] = B.COLLAPSE;

/* ================= 4. the trained 2-2-1 network and its hidden coordinates ================= */
export const NET2: Net = B.NET2;
export const NET2_SEED: number = B.NET2_SEED;
export const NET2_INIT = mkNet([2, 2, 1], NET2_SEED, 0.9, 'tanh');
export const NET2_FINAL = lossAcc(NET2, X, Y);
export const HID = X.map((x) => fwd(NET2, x).a[1]);
export const HID_LINES = NET2.L[0].W.map((w, j) => ({ w: [w[0], w[1]] as [number, number], b: NET2.L[0].b[j] }));
export const OUT_LINE = { v: [NET2.L[1].W[0][0], NET2.L[1].W[0][1]] as [number, number], c: NET2.L[1].b[0] };

/* ================= 5. forward pass on four points ================= */
export const FWD = [0, 1, 2, 3].map((i) => { const f = fwd(NET2, X[i]); return { i, x: X[i], y: Y[i], z1: f.z[1], a1: f.a[1], z2: f.z[2][0], p: f.p, loss: ll(f.p, Y[i]) }; });

/* ================= 6. loss ================= */
export const LOSSES = ([{ key: 'init', name: 'untrained', net: NET2_INIT }, { key: 'mid', name: 'after 30 epochs', net: B.MID as Net }, { key: 'done', name: 'trained', net: NET2 }]).map((s) => {
  const ps = X.map((x) => prob(s.net, x)), per = ps.map((p, i) => ll(p, Y[i]));
  return { ...s, per, ps, mean: per.reduce((a, c) => a + c, 0) / NPTS, acc: lossAcc(s.net, X, Y).acc };
});
export const LOSS_MAX = Math.max(...LOSSES.map((l) => Math.max(...l.per)));

/* ================= 7. backprop edge by edge ================= */
export const BP_LR = 0.5;
export const BP = [0, 1].map((i) => {
  const g = grad(NET2_INIT, X[i], Y[i]);
  const cur = copyNet(NET2_INIT);
  let worst = 0;
  const probe = (get: () => number, set: (v: number) => void, analytic: number) => { const h = 1e-5, v0 = get(); set(v0 + h); const up = grad(cur, X[i], Y[i]).loss; set(v0 - h); const dn = grad(cur, X[i], Y[i]).loss; set(v0); worst = Math.max(worst, Math.abs((up - dn) / (2 * h) - analytic)); };
  cur.L.forEach((ly, l) => ly.W.forEach((row, j) => { row.forEach((_, k) => probe(() => row[k], (v) => { row[k] = v; }, g.gW[l][j][k])); probe(() => ly.b[j], (v) => { ly.b[j] = v; }, g.gb[l][j]); }));
  const next = copyNet(NET2_INIT);
  next.L.forEach((ly, l) => ly.W.forEach((row, j) => { row.forEach((_, k) => { row[k] -= BP_LR * g.gW[l][j][k]; }); ly.b[j] -= BP_LR * g.gb[l][j]; }));
  const after = grad(next, X[i], Y[i]);
  return { i, x: X[i], y: Y[i], g, worst, next, before: g.loss, beforeP: g.f.p, after: after.loss, afterP: after.f.p };
});

/* ================= 8. the training loop at three learning rates ================= */
export type LrRun = { lr: number; hist: { e: number; loss: number; acc: number }[]; snaps: { e: number; heat: number[]; loss: number; acc: number }[]; final: { loss: number; acc: number } };
export const LRS: LrRun[] = B.LRS;
export const TRAIN_EPOCHS = 400;

/* ================= 9. width and depth ================= */
export type Knob = { key: string; sizes: number[]; name: string; params: number; heat0: number[]; heat: number[]; acc: number; loss: number };
export const KNOBS: Knob[] = B.KNOBS;

/* ================= 10. universal approximation: sums of bumps ================= */
export const U_LO = -2, U_HI = 2;
export const target = (x: number) => 0.5 + 0.28 * Math.sin(2.4 * x) + 0.16 * Math.cos(4.1 * x) * Math.exp(-0.15 * x * x);
type Bump = { a: number; b: number; c: number; h: number };
export const UNIV = (B.UNIV as { n: number; hidden: number; steep: number; bumps: Bump[]; err: number }[]).map((u) => ({
  ...u,
  bump: (q: Bump, x: number) => q.h * (sigm(u.steep * (x - q.a)) - sigm(u.steep * (x - q.b))),
  sum: (x: number) => u.bumps.reduce((t, q) => t + q.h * (sigm(u.steep * (x - q.a)) - sigm(u.steep * (x - q.b))), 0),
}));

/* ================= 11. overfitting ================= */
export const OVER_X: number[][] = B.OVER_X, OVER_Y: number[] = B.OVER_Y, OVER_FLIP: number[] = B.OVER_FLIP;
export const OVER_TEST: { x: number[][]; y: number[] } = B.OVER_TEST;
export type OverRun = { h: number; hist: { e: number; loss: number; acc: number; tl: number; ta: number }[]; heat: number[]; trainAcc: number; trainLoss: number; testAcc: number; testLoss: number };
export const OVER: OverRun[] = B.OVER;

/* ================= 12. mini-batches ================= */
export const BATCHES: { bs: number; perEpoch: number; upd: number[]; final: { loss: number; acc: number }; order: number[] }[] = B.BATCHES;
export const BATCH_EPOCHS = 20;

/* ================= 13. symmetric start ================= */
export const SYM: { key: string; name: string; wt: number[][]; heat: number[]; loss: number; acc: number; lines: { w: [number, number]; b: number }[] }[] = B.SYM;
