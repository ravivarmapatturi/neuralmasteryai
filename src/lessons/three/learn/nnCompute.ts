/** Heavy training for the neural-network lesson. Run by scripts/_nnbake.mjs, which writes nnBaked.json; never imported by the page. */
import { ll, X, Y, NPTS, blobs, copyNet, fwd, grad, heat, lossAcc, mkNet, prob, rng, sigm, train, type Act, type Net } from './nnNet';
/* ================= 1. one neuron ================= */
export type NeuronSet = { key: string; w: [number, number]; b: number; name: string; acc: number; z: number[]; p: number[] };
const nacc = (w: [number, number], b: number) => X.reduce((c, x, i) => c + ((sigm(w[0] * x[0] + w[1] * x[1] + b) > 0.5 ? 1 : 0) === Y[i] ? 1 : 0), 0) / NPTS;
export const NEURONS: NeuronSet[] = ([
  { key: 'a', w: [1.5, 0], b: 0, name: 'weight on x1 only' }, { key: 'b', w: [0, 1.5], b: 0, name: 'weight on x2 only' },
  { key: 'c', w: [1.5, 1.5], b: 0, name: 'both weights equal' }, { key: 'd', w: [1.5, 1.5], b: 1.5, name: 'same weights, bias 1.5' },
] as { key: string; w: [number, number]; b: number; name: string }[]).map((s) => {
  const z = X.map((x) => s.w[0] * x[0] + s.w[1] * x[1] + s.b);
  return { ...s, acc: nacc(s.w, s.b), z, p: z.map(sigm) };
});
/** the sample point carried through the single-neuron demo, forward pass and backprop */
export const PICKS = [0, 1, 2, 3];

/* ================= 2. where one neuron fails ================= */
const one = train(mkNet([2, 1], 3, 0.3), X, Y, { lr: 0.5, epochs: 400, snapEvery: 1 });
const ONE_AT = [0, 5, 20, 100, 400];
export const ONE = {
  snaps: ONE_AT.map((e) => one.snaps.find((s) => s.e === e)!).map((s) => ({ e: s.e, w: [s.net.L[0].W[0][0], s.net.L[0].W[0][1]] as [number, number], b: s.net.L[0].b[0], ...lossAcc(s.net, X, Y) })),
  final: lossAcc(one.net, X, Y),
  hist: one.hist.filter((h) => h.e % 8 === 0),
};
/** best accuracy any straight line of direction theta can reach (threshold chosen freely) */
export const SCAN = Array.from({ length: 120 }, (_, k) => {
  const th = (k * 2 * Math.PI) / 120, c = Math.cos(th), s = Math.sin(th), pr = X.map((x) => c * x[0] + s * x[1]);
  let best = 0, bt = 0;
  for (const t of pr) { const a = pr.reduce((q, v, i) => q + ((v > t - 1e-9 ? 1 : 0) === Y[i] ? 1 : 0), 0) / NPTS; if (a > best) { best = a; bt = t; } }
  return { th, acc: best, t: bt };
});
export const SCAN_BEST = Math.max(...SCAN.map((s) => s.acc));

/* ================= 3. linear layers collapse ================= */
export const COLLAPSE = [1, 2, 3].map((d) => {
  const sizes = [2, ...Array(d - 1).fill(2), 1], init = mkNet(sizes, 11 + d, 0.9, 'linear');
  const t = train(init, X, Y, { lr: 0.3, epochs: 400 });
  // product of the weight matrices (everything before the sigmoid) collapses into one row and one bias
  const collapse = (net: Net) => {
    let M = net.L[0].W.map((r) => r.slice()), c = net.L[0].b.slice();
    for (let l = 1; l < net.L.length; l++) {
      const W = net.L[l].W, bb = net.L[l].b;
      M = W.map((row) => M[0].map((_, i) => row.reduce((s2, w, k) => s2 + w * M[k][i], 0)));
      c = W.map((row, j) => row.reduce((s2, w, k) => s2 + w * c[k], bb[j]));
    }
    return { w: [M[0][0], M[0][1]] as [number, number], b: c[0] };
  };
  const m0 = collapse(init);
  return { depth: d, init, ...m0, accInit: lossAcc(init, X, Y).acc, accDone: lossAcc(t.net, X, Y).acc, lossDone: lossAcc(t.net, X, Y).loss, heat: heat(init), layers: init.L.map((l) => ({ W: l.W, b: l.b })) };
});

/* ================= 4. the hidden layer warps the plane ================= */
function bestNet(sizes: number[], act: Act, seeds: number[], lr: number, epochs: number, std = 0.9) {
  let best: { net: Net; seed: number; acc: number; loss: number } | null = null;
  for (const s of seeds) {
    const t = train(mkNet(sizes, s, std, act), X, Y, { lr, epochs });
    const m = lossAcc(t.net, X, Y);
    if (!best || m.loss < best.loss) best = { net: t.net, seed: s, ...m };
    if (m.acc >= 0.99 && m.loss < 0.12) break;
  }
  return best!;
}
const W2 = bestNet([2, 2, 1], 'tanh', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 0.5, 600);
export const NET2 = W2.net;
export const NET2_SEED = W2.seed;
export const NET2_INIT = mkNet([2, 2, 1], W2.seed, 0.9, 'tanh');
export const NET2_FINAL = lossAcc(NET2, X, Y);
export const hid = (x: number[]) => fwd(NET2, x).a[1];
export const HID = X.map(hid);
export const HID_LINES = NET2.L[0].W.map((w, j) => ({ w: [w[0], w[1]] as [number, number], b: NET2.L[0].b[j] }));
export const OUT_LINE = { v: [NET2.L[1].W[0][0], NET2.L[1].W[0][1]] as [number, number], c: NET2.L[1].b[0] };

/* ================= 5. forward pass on four points ================= */
export const FWD = [0, 1, 2, 3].map((i) => { const f = fwd(NET2, X[i]); return { i, x: X[i], y: Y[i], z1: f.z[1], a1: f.a[1], z2: f.z[2][0], p: f.p, loss: ll(f.p, Y[i]) }; });

/* ================= 6. loss ================= */
export const MID = train(NET2_INIT, X, Y, { lr: 0.5, epochs: 30 }).net;
export const LOSSES = [
  { key: 'init', name: 'untrained', net: NET2_INIT }, { key: 'mid', name: 'after 30 epochs', net: MID }, { key: 'done', name: 'trained', net: NET2 },
].map((s) => {
  const per = X.map((x, i) => ll(prob(s.net, x), Y[i])), ps = X.map((x) => prob(s.net, x));
  return { ...s, per, ps, mean: per.reduce((a, b) => a + b, 0) / NPTS, acc: lossAcc(s.net, X, Y).acc };
});
export const LOSS_MAX = Math.max(...LOSSES.map((l) => Math.max(...l.per)));

/* ================= 7. backprop edge by edge ================= */
export const BP_LR = 0.5;
export const BP = [0, 1].map((i) => {
  const g = grad(NET2_INIT, X[i], Y[i]);
  // finite-difference check of every weight and bias
  let worst = 0;
  const probe = (get: () => number, set: (v: number) => void, analytic: number) => { const h = 1e-5, v0 = get(); const n = copyNet(NET2_INIT); void n; set(v0 + h); const up = grad(cur, X[i], Y[i]).loss; set(v0 - h); const dn = grad(cur, X[i], Y[i]).loss; set(v0); worst = Math.max(worst, Math.abs((up - dn) / (2 * h) - analytic)); };
  const cur = copyNet(NET2_INIT);
  cur.L.forEach((ly, l) => ly.W.forEach((row, j) => { row.forEach((_, k) => probe(() => row[k], (v) => { row[k] = v; }, g.gW[l][j][k])); probe(() => ly.b[j], (v) => { ly.b[j] = v; }, g.gb[l][j]); }));
  const next = copyNet(NET2_INIT);
  next.L.forEach((ly, l) => ly.W.forEach((row, j) => { row.forEach((_, k) => { row[k] -= BP_LR * g.gW[l][j][k]; }); ly.b[j] -= BP_LR * g.gb[l][j]; }));
  const after = grad(next, X[i], Y[i]);
  return { i, x: X[i], y: Y[i], g, worst, after: after.loss, afterP: after.f.p, before: g.loss, beforeP: g.f.p, next };
});

/* ================= 8. the training loop at three learning rates ================= */
export const LRS = [0.05, 0.5, 8].map((lr) => {
  const t = train(NET2_INIT, X, Y, { lr, epochs: 400, snapEvery: 20 });
  return { lr, hist: t.hist.filter((h) => h.e % 4 === 0), snaps: t.snaps.map((s) => ({ e: s.e, heat: heat(s.net), ...lossAcc(s.net, X, Y) })), final: lossAcc(t.net, X, Y) };
});
export const TRAIN_EPOCHS = 400;

/* ================= 9. width and depth ================= */
export const KNOBS = ([
  { key: 'h1', sizes: [2, 1, 1], name: '1 hidden unit' }, { key: 'h2', sizes: [2, 2, 1], name: '2 units' }, { key: 'h4', sizes: [2, 4, 1], name: '4 units' },
  { key: 'h12', sizes: [2, 12, 1], name: '12 units' }, { key: 'd2', sizes: [2, 4, 4, 1], name: '2 layers of 4' },
] as { key: string; sizes: number[]; name: string }[]).map((k) => {
  let best: { init: Net; net: Net; acc: number; loss: number } | null = null;
  for (let sd = 21; sd < 26; sd++) {
    const init = mkNet(k.sizes, sd, 0.9), t = train(init, X, Y, { lr: 0.4, epochs: 500 }), m = lossAcc(t.net, X, Y);
    if (!best || m.loss < best.loss) best = { init, net: t.net, ...m };
  }
  const params = k.sizes.slice(1).reduce((s2, n, l) => s2 + n * k.sizes[l] + n, 0);
  return { ...k, params, heat0: heat(best!.init), heat: heat(best!.net), acc: best!.acc, loss: best!.loss };
});

/* ================= 10. universal approximation: sums of bumps ================= */
export const U_LO = -2, U_HI = 2;
export const target = (x: number) => 0.5 + 0.28 * Math.sin(2.4 * x) + 0.16 * Math.cos(4.1 * x) * Math.exp(-0.15 * x * x);
export const BUMP_COUNTS = [2, 4, 8, 16, 32];
export const UNIV = BUMP_COUNTS.map((n) => {
  const lo = U_LO - 0.3, hi = U_HI + 0.3, w = (hi - lo) / n, st = 30 / w, bumps = Array.from({ length: n }, (_, k) => { const a = lo + k * w, b = a + w, c = a + w / 2; return { a, b, c, h: target(c) }; });
  const sum = (x: number) => bumps.reduce((t, q) => t + q.h * (sigm(st * (x - q.a)) - sigm(st * (x - q.b))), 0);
  let err = 0;
  for (let i = 0; i <= 400; i++) { const x = U_LO + ((U_HI - U_LO) * i) / 400; err = Math.max(err, Math.abs(sum(x) - target(x))); }
  return { n, hidden: 2 * n, steep: st, bumps, err };
});

/* ================= 11. overfitting: many units on a few noisy points ================= */
const OT = (() => {
  const d = blobs(6, 0.5, 33), flip = [3, 10, 17, 22];
  const Yn = d.Y.map((y, i) => (flip.includes(i) ? 1 - y : y));
  const te = blobs(150, 0.5, 99);
  return { X: d.X, Y: Yn, flip, tx: te.X, ty: te.Y };
})();
export const OVER_X = OT.X, OVER_Y = OT.Y, OVER_FLIP = OT.flip;
export const OVER_TEST = { x: OT.tx.filter((_, i) => i % 5 === 0), y: OT.ty.filter((_, i) => i % 5 === 0) };
export const OVER = [2, 6, 60].map((h) => {
  const t = train(mkNet([2, h, 1], 5, h > 20 ? 1.5 : 0.9), OT.X, OT.Y, { lr: 0.3, epochs: 3000, every: 50, test: [OT.tx, OT.ty] });
  const m = lossAcc(t.net, OT.X, OT.Y), te = lossAcc(t.net, OT.tx, OT.ty);
  return { h, hist: t.hist, heat: heat(t.net), trainAcc: m.acc, trainLoss: m.loss, testAcc: te.acc, testLoss: te.loss };
});

/* ================= 12. mini-batches ================= */
export const BATCHES = [60, 12, 4].map((bs) => {
  const t = train(NET2_INIT, X, Y, { lr: 0.3, epochs: 20, batch: bs, seed: 4, perUpdate: true });
  const r = rng(9), idx = Array.from({ length: NPTS }, (_, i) => i);
  for (let i = NPTS - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return { bs, perEpoch: Math.ceil(NPTS / bs), upd: t.upd, final: t.hist[t.hist.length - 1], order: idx };
});
export const BATCH_EPOCHS = 20;

/* ================= 13. symmetric start ================= */
export const SYM = ([['same', 'every weight starts at 0.5'], ['rand', 'small random weights']] as const).map(([key, name]) => {
  const init = key === 'same' ? mkNet([2, 2, 1], 1, 0, 'tanh', 0.5) : mkNet([2, 2, 1], NET2_SEED, 0.9, 'tanh');
  const t = train(init, X, Y, { lr: 0.5, epochs: 400, every: 8, snapEvery: 8 });
  const wt = t.snaps.map((s2) => [s2.net.L[0].W[0][0], s2.net.L[0].W[1][0], s2.net.L[0].W[0][1], s2.net.L[0].W[1][1]]);
  return { key, name, wt, heat: heat(t.net), ...lossAcc(t.net, X, Y), lines: t.net.L[0].W.map((w, j) => ({ w: [w[0], w[1]] as [number, number], b: t.net.L[0].b[j] })) };
});
