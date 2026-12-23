/**
 * A tiny, exact multi-layer perceptron trainer (plain SGD, batch norm and skip connections optional) used to produce
 * every number in the "Training deep networks" lesson. It is run once by scripts/gen-train-runs.ts, which writes
 * trainRuns.json; trainStoryData.ts then derives everything else from that file, so importing the lesson stays fast.
 * Standalone on purpose: no imports, so Node can run it directly.
 */
export function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

export type Act = 'sigmoid' | 'relu' | 'tanh';
export interface Cfg {
  depth: number; width: number; act: Act; lr: number; batch: number; steps: number; seed: number;
  initScale?: number; outScale?: number; resid?: boolean; bn?: boolean; clip?: number; wd?: number;
  /** steps at which the batch is replaced by a wild outlier batch (inputs x40) */
  spikes?: number[]; /** bug: gradients are never cleared between steps */ accumBug?: boolean; inScale?: number;
  /** hook called after every backward pass */ hook?: (step: number, net: Net, fw: Fw, grads: Grads) => void;
  /** learning rate as a function of the step (overrides lr) */ lrAt?: (step: number) => number;
}
export type Data = { X: number[][]; y: number[] };

/** two noisy moons; class = index parity */
export function moons(n: number, noise: number, seed: number): Data {
  const r = rng(seed), X: number[][] = [], y: number[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % 2, th = r() * Math.PI;
    X.push([(c ? 1 - Math.cos(th) : Math.cos(th)) + noise * gauss(r), (c ? 0.5 - Math.sin(th) : Math.sin(th)) + noise * gauss(r)]);
    y.push(c);
  }
  return { X, y };
}

export interface Net { cfg: Cfg; dims: number[]; W: Float64Array[]; b: Float64Array[]; g: Float64Array[]; be: Float64Array[]; rm: Float64Array[]; rv: Float64Array[] }
export interface Grads { W: Float64Array[]; b: Float64Array[]; g: Float64Array[]; be: Float64Array[] }
export interface Fw { A: Float64Array[]; cache: { z: Float64Array; zh?: Float64Array; mu?: Float64Array; vr?: Float64Array; y?: Float64Array; h?: Float64Array }[]; p: Float64Array; B: number }

const sig = (z: number) => 1 / (1 + Math.exp(-z));
const actF = (a: Act, v: number) => (a === 'relu' ? (v > 0 ? v : 0) : a === 'tanh' ? Math.tanh(v) : sig(v));
const actD = (a: Act, h: number) => (a === 'relu' ? (h > 0 ? 1 : 0) : a === 'tanh' ? 1 - h * h : h * (1 - h));
const BN_EPS = 1e-5;

export function makeNet(cfg: Cfg): Net {
  const r = rng(cfg.seed), L = cfg.depth, dims = [2, ...Array(L - 1).fill(cfg.width), 1];
  const W: Float64Array[] = [], b: Float64Array[] = [], g: Float64Array[] = [], be: Float64Array[] = [], rm: Float64Array[] = [], rv: Float64Array[] = [];
  for (let l = 0; l < L; l++) {
    const i = dims[l], o = dims[l + 1], last = l === L - 1;
    const std = (last ? Math.sqrt(1 / i) * (cfg.outScale ?? 1) : (cfg.act === 'relu' ? Math.sqrt(2 / i) : Math.sqrt(1 / i)) * (cfg.initScale ?? 1));
    W.push(Float64Array.from({ length: i * o }, () => std * gauss(r)));
    b.push(new Float64Array(o)); g.push(new Float64Array(o).fill(1)); be.push(new Float64Array(o)); rm.push(new Float64Array(o)); rv.push(new Float64Array(o).fill(1));
  }
  return { cfg, dims, W, b, g, be, rm, rv };
}

export function forward(n: Net, X: Float64Array, B: number, train: boolean): Fw {
  const L = n.cfg.depth, A: Float64Array[] = [X], cache: Fw['cache'] = [];
  let a = X;
  for (let l = 0; l < L; l++) {
    const i = n.dims[l], o = n.dims[l + 1], z = new Float64Array(B * o);
    for (let s = 0; s < B; s++) for (let j = 0; j < o; j++) { let v = n.b[l][j]; for (let k = 0; k < i; k++) v += a[s * i + k] * n.W[l][k * o + j]; z[s * o + j] = v; }
    if (l === L - 1) { const p = z.map(sig); cache.push({ z }); A.push(p); a = p; break; }
    let y = z, zh: Float64Array | undefined, mu: Float64Array | undefined, vr: Float64Array | undefined;
    if (n.cfg.bn) {
      mu = new Float64Array(o); vr = new Float64Array(o);
      if (train) {
        for (let j = 0; j < o; j++) { let m = 0; for (let s = 0; s < B; s++) m += z[s * o + j]; m /= B; let v = 0; for (let s = 0; s < B; s++) v += (z[s * o + j] - m) ** 2; v /= B; mu[j] = m; vr[j] = v; n.rm[l][j] = 0.9 * n.rm[l][j] + 0.1 * m; n.rv[l][j] = 0.9 * n.rv[l][j] + 0.1 * v; }
      } else { mu.set(n.rm[l]); vr.set(n.rv[l]); }
      zh = new Float64Array(B * o); y = new Float64Array(B * o);
      for (let s = 0; s < B; s++) for (let j = 0; j < o; j++) { const q = s * o + j; zh[q] = (z[q] - mu[j]) / Math.sqrt(vr[j] + BN_EPS); y[q] = n.g[l][j] * zh[q] + n.be[l][j]; }
    }
    const h = y.map((v) => actF(n.cfg.act, v));
    let out = h;
    if (n.cfg.resid && i === o) { out = new Float64Array(B * o); for (let q = 0; q < out.length; q++) out[q] = a[q] + h[q]; }
    cache.push({ z, zh, mu, vr, y, h }); A.push(out); a = out;
  }
  return { A, cache, p: a, B };
}

export function backward(n: Net, fw: Fw, y: number[]): Grads {
  const L = n.cfg.depth, B = fw.B;
  const gr: Grads = { W: [], b: [], g: [], be: [] };
  for (let l = 0; l < L; l++) { gr.W.push(new Float64Array(n.W[l].length)); gr.b.push(new Float64Array(n.b[l].length)); gr.g.push(new Float64Array(n.g[l].length)); gr.be.push(new Float64Array(n.be[l].length)); }
  let dOut = new Float64Array(B);
  for (let s = 0; s < B; s++) dOut[s] = (fw.p[s] - y[s]) / B;
  for (let l = L - 1; l >= 0; l--) {
    const i = n.dims[l], o = n.dims[l + 1], a = fw.A[l], c = fw.cache[l];
    let dz: Float64Array;
    if (l === L - 1) dz = dOut;
    else {
      const dy = new Float64Array(B * o);
      for (let q = 0; q < dy.length; q++) dy[q] = dOut[q] * actD(n.cfg.act, c.h![q]);
      if (n.cfg.bn) {
        dz = new Float64Array(B * o);
        for (let j = 0; j < o; j++) {
          let sdh = 0, sdhz = 0;
          for (let s = 0; s < B; s++) { const q = s * o + j, dzh = dy[q] * n.g[l][j]; sdh += dzh; sdhz += dzh * c.zh![q]; gr.g[l][j] += dy[q] * c.zh![q]; gr.be[l][j] += dy[q]; }
          const inv = 1 / Math.sqrt(c.vr![j] + BN_EPS);
          for (let s = 0; s < B; s++) { const q = s * o + j, dzh = dy[q] * n.g[l][j]; dz[q] = (inv / B) * (B * dzh - sdh - c.zh![q] * sdhz); }
        }
      } else dz = dy;
    }
    const da = new Float64Array(B * i);
    for (let s = 0; s < B; s++) for (let j = 0; j < o; j++) {
      const d = dz[s * o + j]; if (d === 0) continue; gr.b[l][j] += d;
      for (let k = 0; k < i; k++) { gr.W[l][k * o + j] += a[s * i + k] * d; da[s * i + k] += d * n.W[l][k * o + j]; }
    }
    if (l < L - 1 && n.cfg.resid && i === o) for (let q = 0; q < da.length; q++) da[q] += dOut[q];
    dOut = da;
  }
  return gr;
}

export const flat = (d: { X: number[][] }, idx: number[], scale = 1) => Float64Array.from(idx.flatMap((k) => d.X[k].map((v) => v * scale)));
const bce = (p: number, y: number) => -(y * Math.log(Math.max(p, 1e-12)) + (1 - y) * Math.log(Math.max(1 - p, 1e-12)));
export function evaluate(n: Net, d: Data): { loss: number; acc: number } {
  const idx = d.X.map((_, i) => i), fw = forward(n, flat(d, idx, n.cfg.inScale ?? 1), d.X.length, false);
  let l = 0, c = 0;
  for (let s = 0; s < d.X.length; s++) { l += bce(fw.p[s], d.y[s]); c += (fw.p[s] > 0.5 ? 1 : 0) === d.y[s] ? 1 : 0; }
  return { loss: l / d.X.length, acc: c / d.X.length };
}
export const gnormOf = (g: Grads) => { let s = 0; for (const a of [g.W, g.b, g.g, g.be]) for (const v of a) for (const x of v) s += x * x; return Math.sqrt(s); };
export const gmaxOf = (g: Grads) => { let m = 0; for (const a of [g.W, g.b]) for (const v of a) for (const x of v) m = Math.max(m, Math.abs(x)); return m; };
export const layerNorm = (g: Grads, l: number) => Math.sqrt(g.W[l].reduce((s, v) => s + v * v, 0));

export interface Step { loss: number; gnorm: number; gclip: number; gmax: number; layer: number[]; lr: number }
export interface Result { net: Net; steps: Step[]; train: { loss: number; acc: number }; val: { loss: number; acc: number } | null; evalAt: { step: number; tl: number; vl: number; ta: number; va: number }[] }

/** plain SGD with optional clipping / weight decay; evalEvery records train and validation loss */
export function train(cfg: Cfg, tr: Data, va: Data | null, evalEvery = 0): Result {
  const net = makeNet(cfg), r = rng(cfg.seed + 101), N = tr.X.length, L = cfg.depth;
  let perm: number[] = [], pos = 0;
  const shuffle = () => { perm = tr.X.map((_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; } pos = 0; };
  shuffle();
  const steps: Step[] = [], evalAt: Result['evalAt'] = [];
  let acc: Grads | null = null;
  for (let s = 0; s < cfg.steps; s++) {
    const bs = Math.min(cfg.batch, N);
    if (pos + bs > N) shuffle();
    const idx = perm.slice(pos, pos + bs); pos += bs;
    const spike = cfg.spikes?.includes(s);
    const fw = forward(net, flat(tr, idx, (cfg.inScale ?? 1) * (spike ? 40 : 1)), bs, true);
    const yb = idx.map((k) => tr.y[k]);
    let loss = 0; for (let q = 0; q < bs; q++) loss += bce(fw.p[q], yb[q]); loss /= bs;
    let g = backward(net, fw, yb);
    if (cfg.accumBug) { if (acc) for (const key of ['W', 'b', 'g', 'be'] as const) for (let l = 0; l < L; l++) for (let q = 0; q < g[key][l].length; q++) g[key][l][q] += acc[key][l][q]; acc = g; }
    const gnorm = gnormOf(g), gmax = gmaxOf(g), layer = Array.from({ length: L }, (_, l) => layerNorm(g, l));
    let sc = 1; if (cfg.clip && gnorm > cfg.clip) sc = cfg.clip / gnorm;
    const lr = cfg.lrAt ? cfg.lrAt(s) : cfg.lr;
    cfg.hook?.(s, net, fw, g);
    for (let l = 0; l < L; l++) {
      for (let q = 0; q < net.W[l].length; q++) net.W[l][q] -= lr * (sc * g.W[l][q] + (cfg.wd ?? 0) * net.W[l][q]);
      for (let q = 0; q < net.b[l].length; q++) { net.b[l][q] -= lr * sc * g.b[l][q]; net.g[l][q] -= lr * sc * g.g[l][q]; net.be[l][q] -= lr * sc * g.be[l][q]; }
    }
    steps.push({ loss, gnorm, gclip: gnorm * sc, gmax, layer, lr });
    if (evalEvery && (s % evalEvery === 0 || s === cfg.steps - 1) && va) { const a = evaluate(net, tr), b = evaluate(net, va); evalAt.push({ step: s, tl: a.loss, vl: b.loss, ta: a.acc, va: b.acc }); }
  }
  return { net, steps, train: evaluate(net, tr), val: va ? evaluate(net, va) : null, evalAt };
}
