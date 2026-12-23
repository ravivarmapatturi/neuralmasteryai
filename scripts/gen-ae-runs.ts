// Generates src/lessons/three/learn/aeRuns.json (every trained model of the autoencoders lesson). Run: node scripts/gen-ae-runs.ts
import { writeFileSync } from 'node:fs';
import { makeTrain, makeOdd, NPIX, HAND_IMG, INTERP_A, INTERP_B, ALPHAS, EPS_HAND, EPS_CLOUD, SAMPLE_Z, NOISE_SD, DAE_SHOW, SWEEP_K, SWEEP_SHOW, BETAS } from '../src/lessons/three/learn/aeGlyphs.ts';

function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const rd = (v: number, d = 3) => Number(v.toFixed(d));
const rs = (a: ArrayLike<number>, d = 3) => Array.from(a, (v) => rd(v, d));

type Act = 'tanh' | 'relu' | 'lin';
class Dense {
  nin: number; nout: number; act: Act;
  W: number[][]; b: number[]; gW: number[][]; gb: number[]; mW: number[][]; vW: number[][]; mb: number[]; vb: number[];
  constructor(nin: number, nout: number, act: Act, r: () => number) {
    this.nin = nin; this.nout = nout; this.act = act;
    const s = Math.sqrt(2 / (nin + nout));
    this.W = Array.from({ length: nout }, () => Array.from({ length: nin }, () => gauss(r) * s));
    this.b = new Array(nout).fill(0);
    const z = () => Array.from({ length: nout }, () => new Array(nin).fill(0));
    this.gW = z(); this.mW = z(); this.vW = z();
    this.gb = new Array(nout).fill(0); this.mb = new Array(nout).fill(0); this.vb = new Array(nout).fill(0);
  }
  fwd(x: number[]) {
    const a = this.W.map((row, i) => { let z = this.b[i]; for (let j = 0; j < this.nin; j++) z += row[j] * x[j]; return this.act === 'tanh' ? Math.tanh(z) : this.act === 'relu' ? Math.max(0, z) : z; });
    return { x, a };
  }
  bwd(c: { x: number[]; a: number[] }, da: number[]) {
    const dx = new Array(this.nin).fill(0);
    for (let i = 0; i < this.nout; i++) {
      const d = da[i] * (this.act === 'tanh' ? 1 - c.a[i] ** 2 : this.act === 'relu' ? (c.a[i] > 0 ? 1 : 0) : 1);
      this.gb[i] += d;
      for (let j = 0; j < this.nin; j++) { this.gW[i][j] += d * c.x[j]; dx[j] += d * this.W[i][j]; }
    }
    return dx;
  }
  step(t: number, lr: number, n: number, wd = 0) {
    const adam = (p: number[], g: number[], m: number[], v: number[], k: number) => {
      const gg = g[k] / n + (p === this.b ? 0 : wd * p[k]); m[k] = 0.9 * m[k] + 0.1 * gg; v[k] = 0.999 * v[k] + 0.001 * gg * gg;
      p[k] -= lr * (m[k] / (1 - 0.9 ** t)) / (Math.sqrt(v[k] / (1 - 0.999 ** t)) + 1e-8); g[k] = 0;
    };
    for (let i = 0; i < this.nout; i++) { adam(this.b, this.gb, this.mb, this.vb, i); for (let j = 0; j < this.nin; j++) adam(this.W[i], this.gW[i], this.mW[i], this.vW[i], j); }
  }
}
const chain = (ls: Dense[], x: number[]) => { const cs: { x: number[]; a: number[] }[] = []; let h = x; for (const l of ls) { const c = l.fwd(h); cs.push(c); h = c.a; } return { cs, out: h }; };
const back = (ls: Dense[], cs: { x: number[]; a: number[] }[], d: number[]) => { for (let i = ls.length - 1; i >= 0; i--) d = ls[i].bwd(cs[i], d); return d; };
const mse = (a: number[], b: number[]) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length;
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;

const { x: TR, kind: KIND } = makeTrain();
const ODD = makeOdd();
const ALL = [...TR, ...ODD];
const N = TR.length;
const out: Record<string, unknown> = { kind: KIND };

/* ---------- plain / denoising / linear autoencoders ---------- */
interface AeCfg { hid: number; k: number; steps: number; lr?: number; seed: number; linear?: boolean; noise?: number; wd?: number; snaps?: number[]; hidAct?: Act }
function trainAE(c: AeCfg) {
  const r = rng(c.seed), ha: Act = c.linear ? 'lin' : (c.hidAct ?? 'tanh');
  const enc = c.linear ? [new Dense(NPIX, c.k, 'lin', r)] : [new Dense(NPIX, c.hid, ha, r), new Dense(c.hid, c.k, 'lin', r)];
  const dec = c.linear ? [new Dense(c.k, NPIX, 'lin', r)] : [new Dense(c.k, c.hid, ha, r), new Dense(c.hid, NPIX, 'lin', r)];
  const all = [...enc, ...dec], loss: number[] = [], snaps: Record<number, { codes: number[][]; recon: number[][] }> = {}, rn = rng(c.seed + 99);
  const code = (x: number[]) => chain(enc, x).out;
  const recon = (x: number[]) => chain(dec, code(x)).out;
  const grab = (s: number) => { if (c.snaps?.includes(s)) snaps[s] = { codes: ALL.map((x) => rs(code(x))), recon: ALL.map((x) => rs(recon(x), 2)) }; };
  grab(0);
  for (let t = 1; t <= c.steps; t++) {
    let L = 0;
    for (const x of TR) {
      const xin = c.noise ? x.map((v) => v + c.noise! * gauss(rn)) : x;
      const e = chain(enc, xin), d = chain(dec, e.out);
      L += mse(d.out, x);
      const dz = back(dec, d.cs, d.out.map((v, i) => (2 * (v - x[i])) / NPIX));
      back(enc, e.cs, dz);
    }
    loss.push(L / N);
    for (const l of all) l.step(t, c.lr ?? 0.01, N, c.wd ?? 0);
    grab(t);
  }
  return { enc, dec, code, recon, loss, snaps };
}

/* main 2-D autoencoder */
const MAIN_SNAPS = [0, 40, 120, 400, 1500, 4000];
const main = trainAE({ hid: 12, k: 2, steps: 4000, seed: 5, wd: 0.0004, snaps: MAIN_SNAPS });
const trainMse = (m: { recon: (x: number[]) => number[] }) => mean(TR.map((x) => mse(m.recon(x), x)));
{
  const codes = ALL.map((x) => main.code(x));
  const xs = codes.slice(0, N).map((c) => c[0]), ys = codes.slice(0, N).map((c) => c[1]);
  const lo = [Math.min(...xs), Math.min(...ys)], hi = [Math.max(...xs), Math.max(...ys)];
  const G = 5, grid: { z: number[]; img: number[] }[] = [];
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
    const z = [lo[0] + ((hi[0] - lo[0]) * gx) / (G - 1), lo[1] + ((hi[1] - lo[1]) * gy) / (G - 1)];
    grid.push({ z: rs(z), img: rs(chain(main.dec, z).out, 2) });
  }
  out.main = {
    snapSteps: MAIN_SNAPS, snaps: MAIN_SNAPS.map((s) => main.snaps[s]), lossEvery: rs(main.loss.filter((_, i) => i % 20 === 0), 4), mse: rd(trainMse(main), 5),
    recon: ALL.map((x) => rs(main.recon(x), 2)), codes: codes.map((c) => rs(c)), grid, lo: rs(lo), hi: rs(hi),
    errs: ALL.map((x) => rd(mse(main.recon(x), x), 4)),
  };
  // interpolation + sampling with the plain autoencoder
  const za = codes[INTERP_A], zb = codes[INTERP_B];
  out.aeGen = {
    interp: ALPHAS.map((a) => rs(chain(main.dec, za.map((v, i) => v + a * (zb[i] - v))).out, 2)),
    za: rs(za), zb: rs(zb),
    samples: SAMPLE_Z.map((z) => rs(chain(main.dec, z).out, 2)),
  };
}

/* linear autoencoder vs PCA, 2 components */
{
  const lin = trainAE({ hid: 0, k: 2, steps: 6000, seed: 8, linear: true, lr: 0.01 });
  const mu = Array.from({ length: NPIX }, (_, j) => mean(TR.map((x) => x[j])));
  // PCA by power iteration with deflation on the covariance (centred) matrix
  const Xc = TR.map((x) => x.map((v, j) => v - mu[j]));
  const cov = Array.from({ length: NPIX }, (_, a) => Array.from({ length: NPIX }, (_, b) => Xc.reduce((s, x) => s + x[a] * x[b], 0) / N));
  const pcs: number[][] = [], eig: number[] = [];
  const C = cov.map((r) => r.slice());
  const rp = rng(3);
  for (let p = 0; p < 6; p++) {
    let v = Array.from({ length: NPIX }, () => rp() - 0.5);
    for (let it = 0; it < 500; it++) { const w = C.map((row) => row.reduce((s, q, j) => s + q * v[j], 0)); const n = Math.hypot(...w); v = w.map((q) => q / n); }
    const lam = v.reduce((s, q, a) => s + q * C[a].reduce((u, w, j) => u + w * v[j], 0), 0);
    pcs.push(v); eig.push(lam);
    for (let a = 0; a < NPIX; a++) for (let b = 0; b < NPIX; b++) C[a][b] -= lam * v[a] * v[b];
  }
  const pcaRec = (x: number[], k: number) => { const xc = x.map((v, j) => v - mu[j]); const o = mu.slice(); for (let p = 0; p < k; p++) { const s = xc.reduce((q, v, j) => q + v * pcs[p][j], 0); for (let j = 0; j < NPIX; j++) o[j] += s * pcs[p][j]; } return o; };
  const pcaMse = (k: number) => mean(TR.map((x) => mse(pcaRec(x, k), x)));
  // The linear AE has biases, so compare the subspaces of its decoder (columns) with PCA's: orthonormalise the 2 decoder columns
  const D = [0, 1].map((k) => lin.dec[0].W.map((row) => row[k]));
  const q0 = D[0].map((v) => v / Math.hypot(...D[0]));
  const d1 = D[1].map((v, i) => v - q0[i] * D[1].reduce((s, w, j) => s + w * q0[j], 0)); const q1 = d1.map((v) => v / Math.hypot(...d1));
  // principal angles: singular values of Q_ae^T Q_pca (2x2)
  const M = [q0, q1].map((q) => pcs.slice(0, 2).map((p) => q.reduce((s, v, j) => s + v * p[j], 0)));
  const mtm = [[M[0][0] ** 2 + M[1][0] ** 2, M[0][0] * M[0][1] + M[1][0] * M[1][1]], [M[0][0] * M[0][1] + M[1][0] * M[1][1], M[0][1] ** 2 + M[1][1] ** 2]];
  const tr = mtm[0][0] + mtm[1][1], det = mtm[0][0] * mtm[1][1] - mtm[0][1] ** 2, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
  const cosA = [Math.sqrt(Math.min(1, tr / 2 + disc)), Math.sqrt(Math.max(0, tr / 2 - disc))];
  out.lin = {
    pcaMse: rd(pcaMse(2), 5), linMse: rd(trainMse(lin), 5), pca1: rd(pcaMse(1), 5), pca3: rd(pcaMse(3), 5), cosAngles: rs(cosA, 4), eig: rs(eig, 4), total: rd(cov.reduce((s, r, i) => s + r[i], 0), 4),
    pcs: pcs.slice(0, 2).map((p) => rs(p, 3)), decCols: [q0, q1].map((q) => rs(q, 3)), mu: rs(mu, 3),
    pcaRecon: ALL.map((x) => rs(pcaRec(x, 2), 2)), linRecon: ALL.map((x) => rs(lin.recon(x), 2)),
    pcaCodes: ALL.map((x) => rs([0, 1].map((p) => x.reduce((s, v, j) => s + (v - mu[j]) * pcs[p][j], 0)))), linCodes: ALL.map((x) => rs(lin.code(x))),
    loss: rs(lin.loss.filter((_, i) => i % 40 === 0), 4),
  };
}

/* bottleneck sweep */
{
  const rows = SWEEP_K.map((k) => {
    const m = trainAE({ hid: 16, k, steps: 2500, seed: 20 + k, wd: 0.0004 });
    return { k, mse: rd(trainMse(m), 5), recon: SWEEP_SHOW.map((i) => rs(m.recon(TR[i]), 2)) };
  });
  out.sweep = rows;
}

/* denoising */
{
  const cfg = { hid: 16, k: 4, steps: 3000 };
  const plain = trainAE({ ...cfg, seed: 31, wd: 0.0004 }), dae = trainAE({ ...cfg, seed: 31, wd: 0.0004, noise: NOISE_SD });
  const rn = rng(404);
  const noisy = DAE_SHOW.map((i) => TR[i].map((v) => rd(v + NOISE_SD * gauss(rn), 2)));
  const cl = DAE_SHOW.map((i) => TR[i]);
  // evaluation on 400 fresh noisy copies
  const re = rng(405), ev = (m: typeof plain) => mean(Array.from({ length: 400 }, (_, q) => { const x = TR[q % N], xn = x.map((v) => v + NOISE_SD * gauss(re)); return mse(m.recon(xn), x); }));
  out.dae = {
    noisy, plain: noisy.map((n) => rs(plain.recon(n), 2)), dae: noisy.map((n) => rs(dae.recon(n), 2)),
    mseIn: rd(mean(noisy.map((n, i) => mse(n, cl[i]))), 4), msePlain: rd(mean(noisy.map((n, i) => mse(plain.recon(n), cl[i]))), 4), mseDae: rd(mean(noisy.map((n, i) => mse(dae.recon(n), cl[i]))), 4),
    evPlain: rd(ev(plain), 4), evDae: rd(ev(dae), 4), evIn: rd(NOISE_SD ** 2, 4),
  };
}

/* sparse autoencoder */
{
  const H = 12;
  const mk = (lam: number, seed: number) => {
    const r = rng(seed), e = new Dense(NPIX, H, 'relu', r), d = new Dense(H, NPIX, 'lin', r);
    for (let t = 1; t <= 4000; t++) {
      for (const x of TR) {
        const ce = e.fwd(x), cd = d.fwd(ce.a);
        const dh = d.bwd(cd, cd.a.map((v, i) => (2 * (v - x[i])) / NPIX));
        e.bwd(ce, dh.map((g, j) => g + lam * (ce.a[j] > 0 ? 1 : 0)));
      }
      e.step(t, 0.01, N); d.step(t, 0.01, N);
    }
    const H_ = TR.map((x) => e.fwd(x).a), R_ = TR.map((x, i) => d.fwd(H_[i]).a);
    return { h: H_, rec: R_, e, d, dec: Array.from({ length: H }, (_, j) => d.W.map((row) => row[j])) };
  };
  const dense = mk(0, 41), sparse = mk(0.006, 41);
  const rows = (m: ReturnType<typeof mk>, lam: number) => ({
    lam, h: m.h.map((r) => rs(r, 2)), mse: rd(mean(TR.map((x, i) => mse(m.rec[i], x))), 5), l1: rd(mean(m.h.map((r) => r.reduce((s, v) => s + Math.abs(v), 0))), 3),
    active: rd(mean(m.h.map((r) => r.filter((v) => v > 0.05).length)), 2), dec: m.dec.map((c) => rs(c, 2)), rec: m.rec.map((r) => rs(r, 2)),
    enc: m.e.W.map((row) => rs(row, 2)), eb: rs(m.e.b, 2),
  });
  out.sparse = { dense: rows(dense, 0), sparse: rows(sparse, 0.006) };
}

/* VAE */
function trainVAE(beta: number, seed: number) {
  const r = rng(seed), rn = rng(seed + 7);
  const e = [new Dense(NPIX, 10, 'tanh', r), new Dense(10, 4, 'lin', r)], d = [new Dense(2, 10, 'tanh', r), new Dense(10, NPIX, 'lin', r)];
  const all = [...e, ...d];
  for (let t = 1; t <= 5000; t++) {
    for (const x of TR) {
      const ce = chain(e, x), mu = ce.out.slice(0, 2), lv = ce.out.slice(2, 4), eps = [gauss(rn), gauss(rn)];
      const sd = lv.map((v) => Math.exp(0.5 * v)), z = mu.map((m, i) => m + sd[i] * eps[i]);
      const cd = chain(d, z);
      const dz = back(d, cd.cs, cd.out.map((v, i) => 20 * (v - x[i])));
      const dmu = mu.map((m, i) => dz[i] + beta * m), dlv = lv.map((v, i) => dz[i] * eps[i] * 0.5 * sd[i] + beta * 0.5 * (Math.exp(v) - 1));
      back(e, ce.cs, [...dmu, ...dlv]);
    }
    for (const l of all) l.step(t, 0.005, N, 0.001);
  }
  const enc = (x: number[]) => { const o = chain(e, x).out; return { mu: o.slice(0, 2), lv: o.slice(2, 4) }; };
  const dec = (z: number[]) => chain(d, z).out;
  return { enc, dec };
}
{
  const res = BETAS.map((beta) => {
    const m = trainVAE(beta, 61);
    const pr = TR.map((x) => m.enc(x));
    const recon = TR.map((x, i) => m.dec(pr[i].mu));
    const sse = mean(TR.map((x, i) => x.reduce((s, v, j) => s + (v - recon[i][j]) ** 2, 0)));
    const kl = mean(pr.map((p) => p.mu.reduce((s, mu, i) => s + 0.5 * (Math.exp(p.lv[i]) + mu * mu - 1 - p.lv[i]), 0)));
    const za = pr[INTERP_A].mu, zb = pr[INTERP_B].mu;
    const zh = pr[HAND_IMG].mu.map((mu, i) => mu + Math.exp(0.5 * pr[HAND_IMG].lv[i]) * EPS_HAND[i]);
    return {
      beta, mu: pr.map((p) => rs(p.mu, 3)), lv: pr.map((p) => rs(p.lv, 3)), sse: rd(sse, 4), kl: rd(kl, 4), recon: recon.map((r) => rs(r, 2)),
      za: rs(za), zb: rs(zb), interp: ALPHAS.map((a) => rs(m.dec(za.map((v, i) => v + a * (zb[i] - v))), 2)),
      samples: SAMPLE_Z.map((z) => rs(m.dec(z), 2)), handZ: rs(zh, 3), handOut: rs(m.dec(zh), 2),
      cloud: EPS_CLOUD.map((ep) => { const z = pr[HAND_IMG].mu.map((mu, i) => mu + Math.exp(0.5 * pr[HAND_IMG].lv[i]) * ep[i]); return { z: rs(z, 3), img: rs(m.dec(z), 2) }; }),
      // a 7x? sweep of a decoded straight line from -2 to 2 along each axis is not needed
    };
  });
  out.vae = res;
}

writeFileSync(new URL('../src/lessons/three/learn/aeRuns.json', import.meta.url), JSON.stringify(out));
console.log('bytes', JSON.stringify(out).length);
const o = out as any;
console.log('main mse', o.main.mse, 'lin', o.lin.pcaMse, o.lin.linMse, o.lin.cosAngles, 'pca1/3', o.lin.pca1, o.lin.pca3);
console.log('sweep', o.sweep.map((r: any) => `${r.k}:${r.mse}`).join(' '));
console.log('dae', o.dae.mseIn, o.dae.msePlain, o.dae.mseDae, o.dae.evIn, o.dae.evPlain, o.dae.evDae);
console.log('sparse', o.sparse.dense.mse, o.sparse.dense.active, o.sparse.sparse.mse, o.sparse.sparse.active);
console.log('vae', o.vae.map((v: any) => `b${v.beta}: sse ${v.sse} kl ${v.kl}`).join(' | '));
const er = o.main.errs; console.log('anom errs train max', Math.max(...er.slice(0, 40)), 'odd', er.slice(40));
