/**
 * Every number in the neural-network-fundamentals lesson, computed here by real training in plain TypeScript (seeded, a few
 * milliseconds). Running example: 60 points in four blobs, the XOR pattern (blobs in quadrants 1 and 3 are class 1, blobs in
 * quadrants 2 and 4 are class 0), which no single straight line can separate. A neuron, a hidden layer, the forward pass,
 * the log loss, backpropagation edge by edge, the training loop, width/depth, bumps, overfitting, mini-batches, initialisation.
 */

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const sigm = (z: number) => 1 / (1 + Math.exp(-z));

/* ================= a tiny MLP with exact backprop ================= */
export type Act = 'tanh' | 'relu' | 'linear';
export type Layer = { W: number[][]; b: number[] };
export type Net = { sizes: number[]; L: Layer[]; act: Act };
const actF = (a: Act, z: number) => (a === 'tanh' ? Math.tanh(z) : a === 'relu' ? Math.max(0, z) : z);
const actD = (a: Act, z: number, o: number) => (a === 'tanh' ? 1 - o * o : a === 'relu' ? (z > 0 ? 1 : 0) : 1);

export function mkNet(sizes: number[], seed: number, std = 0.8, act: Act = 'tanh', same?: number): Net {
  const r = rng(seed);
  return { sizes, act, L: sizes.slice(1).map((n, l) => ({ W: Array.from({ length: n }, () => Array.from({ length: sizes[l] }, () => (same !== undefined ? same : std * gauss(r)))), b: Array(n).fill(0) })) };
}
export const copyNet = (n: Net): Net => ({ ...n, L: n.L.map((l) => ({ W: l.W.map((r) => r.slice()), b: l.b.slice() })) });
export function fwd(net: Net, x: number[]) {
  const a: number[][] = [x], z: number[][] = [x];
  net.L.forEach((ly, l) => {
    const last = l === net.L.length - 1, zz = ly.W.map((row, j) => row.reduce((s, w, i) => s + w * a[l][i], ly.b[j]));
    z.push(zz); a.push(zz.map((v) => (last ? sigm(v) : actF(net.act, v))));
  });
  return { a, z, p: a[a.length - 1][0] };
}
export const prob = (net: Net, x: number[]) => fwd(net, x).p;
export const ll = (p: number, y: number) => -(y * Math.log(Math.max(p, 1e-12)) + (1 - y) * Math.log(Math.max(1 - p, 1e-12)));
/** gradient of the log loss of one example: dz[l] is the error signal at layer l's pre-activation (index 1 = first layer after the input) */
export function grad(net: Net, x: number[], y: number) {
  const f = fwd(net, x), nl = net.L.length;
  const dz: number[][] = Array(nl + 1).fill(null).map(() => []);
  dz[nl] = [f.p - y];
  const gW: number[][][] = net.L.map((l) => l.W.map((r) => r.map(() => 0))), gb: number[][] = net.L.map((l) => l.b.map(() => 0));
  for (let l = nl; l >= 1; l--) {
    net.L[l - 1].W.forEach((row, j) => { row.forEach((_, i) => { gW[l - 1][j][i] = dz[l][j] * f.a[l - 1][i]; }); gb[l - 1][j] = dz[l][j]; });
    if (l > 1) dz[l - 1] = f.a[l - 1].map((o, i) => net.L[l - 1].W.reduce((s, row, j) => s + row[i] * dz[l][j], 0) * actD(net.act, f.z[l - 1][i], o));
  }
  return { gW, gb, dz, f, loss: ll(f.p, y) };
}
export function lossAcc(net: Net, X: number[][], Y: number[]) {
  let L = 0, c = 0;
  X.forEach((x, i) => { const p = prob(net, x); L += ll(p, Y[i]); if ((p > 0.5 ? 1 : 0) === Y[i]) c++; });
  return { loss: L / X.length, acc: c / X.length };
}
export type TrainOpts = { lr: number; epochs: number; batch?: number; seed?: number; every?: number; snapEvery?: number; test?: [number[][], number[]]; perUpdate?: boolean };
export function train(start: Net, X: number[][], Y: number[], o: TrainOpts) {
  const net = copyNet(start), n = X.length, bs = o.batch ?? n, r = rng(o.seed ?? 1), every = o.every ?? 1, snapEvery = o.snapEvery ?? 0;
  const hist: { e: number; loss: number; acc: number; tl?: number; ta?: number }[] = [], snaps: { e: number; net: Net }[] = [{ e: 0, net: copyNet(net) }], upd: number[] = [];
  const rec = (e: number) => { const m = lossAcc(net, X, Y), t = o.test ? lossAcc(net, o.test[0], o.test[1]) : null; hist.push({ e, loss: m.loss, acc: m.acc, tl: t?.loss, ta: t?.acc }); };
  rec(0);
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let e = 1; e <= o.epochs; e++) {
    if (bs < n) for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    for (let s = 0; s < n; s += bs) {
      const gW = net.L.map((l) => l.W.map((q) => q.map(() => 0))), gb = net.L.map((l) => l.b.map(() => 0)), m = Math.min(bs, n - s);
      for (let q = s; q < s + m; q++) { const g = grad(net, X[idx[q]], Y[idx[q]]); g.gW.forEach((a, l) => a.forEach((row, j) => row.forEach((v, i) => { gW[l][j][i] += v / m; }))); g.gb.forEach((a, l) => a.forEach((v, j) => { gb[l][j] += v / m; })); }
      net.L.forEach((ly, l) => ly.W.forEach((row, j) => { row.forEach((_, i) => { row[i] -= o.lr * gW[l][j][i]; }); ly.b[j] -= o.lr * gb[l][j]; }));
      if (o.perUpdate) upd.push(lossAcc(net, X, Y).loss);
    }
    if (e % every === 0 || e === o.epochs) rec(e);
    if (snapEvery && e % snapEvery === 0) snaps.push({ e, net: copyNet(net) });
  }
  return { net, hist, snaps, upd };
}

/* ================= the data: four blobs, XOR pattern ================= */
const CEN: { c: [number, number]; y: number; name: string }[] = [
  { c: [1.1, 1.1], y: 1, name: 'top right' }, { c: [-1.1, 1.1], y: 0, name: 'top left' }, { c: [-1.1, -1.1], y: 1, name: 'bottom left' }, { c: [1.1, -1.1], y: 0, name: 'bottom right' },
];
export function blobs(per: number, sd: number, seed: number) {
  const r = rng(seed), X: number[][] = [], Y: number[] = [], B: number[] = [];
  // interleave so that any prefix holds all four blobs
  for (let k = 0; k < per; k++) CEN.forEach((q, bi) => { X.push([q.c[0] + sd * gauss(r), q.c[1] + sd * gauss(r)]); Y.push(q.y); B.push(bi); });
  return { X, Y, B };
}

const D = blobs(15, 0.42, 7);
export const X = D.X, Y = D.Y, BL = D.B, NPTS = X.length;
export const BLOBS = CEN;
export const LIM = 2.2;
export const C0 = '#2563eb', C1 = '#ea580c';

/** decision-region grid: G x G probabilities over [-LIM, LIM]^2, row-major from the bottom */
export const G = 16;
export function heat(net: Net): number[] {
  const out: number[] = [];
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) out.push(prob(net, [-LIM + ((i + 0.5) / G) * 2 * LIM, -LIM + ((j + 0.5) / G) * 2 * LIM]));
  return out;
}

