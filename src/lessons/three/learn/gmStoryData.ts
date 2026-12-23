/**
 * Every number in the generative-models lesson. One tiny running example: twelve 2-D points in two tight clusters
 * (a few strays), drawn from a seeded generator and rounded to 0.1. Its first coordinate is the 1-D data used for flows and
 * diffusion. All arithmetic is exact. Anything a real network would learn (encoder weights, a noise guess, a trained
 * discriminator) is a hand-set illustrative value and is labelled so wherever it is shown.
 */
export const n2 = (v: number) => (Math.abs(v) < 5e-3 ? 0 : v).toFixed(2);
export const n3 = (v: number) => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(3);
export const sg2 = (v: number) => (v < -5e-3 ? `−${Math.abs(v).toFixed(2)}` : n2(v));
export const sg3 = (v: number) => (v < -5e-4 ? `−${Math.abs(v).toFixed(3)}` : n3(v));
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function makeRng(seed: number) {
  const u = mulberry(seed);
  const g = () => Math.sqrt(-2 * Math.log(Math.max(1e-12, u()))) * Math.cos(2 * Math.PI * u());
  return { u, g };
}
const phi = (z: number) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
const sig = (v: number) => 1 / (1 + Math.exp(-v));
/** error function (Abramowitz and Stegun 7.1.26, error below 1.5e-7) */
export function erf(x: number) {
  const s = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}

/* ---------- 1. the data and a counting model ---------- */
export type Pt = { x: number; y: number; g: 'A' | 'B' | 'C' | 'D' };
export const DATA: Pt[] = (() => {
  const { g } = makeRng(11);
  const out: Pt[] = [];
  const mk = (cx: number, cy: number, k: number, grp: Pt['g'], sd: number) => { for (let i = 0; i < k; i++) out.push({ x: r1(cx + sd * g()), y: r1(cy + sd * g()), g: grp }); };
  mk(-1.5, -1.5, 5, 'A', 0.3);
  mk(1.5, 1.5, 5, 'B', 0.3);
  mk(-1.5, 1.5, 1, 'C', 0.2);
  mk(1.5, -1.5, 1, 'D', 0.2);
  // fixed interleaved order so the first points are not all one cluster
  const order = [0, 5, 1, 6, 2, 7, 3, 8, 4, 9, 10, 11];
  return order.map((i) => out[i]);
})();
export const N = DATA.length;
/** cells: index a*2+b where a = 0 if x1 < 0 (L) else 1 (R) and b the same for x2 */
export const cellOf = (p: { x: number; y: number }) => (p.x < 0 ? 0 : 1) * 2 + (p.y < 0 ? 0 : 1);
export const CELL_NAME = ['LL', 'LR', 'RL', 'RR'];
export const COUNTS = [0, 0, 0, 0].map((_, c) => DATA.filter((p) => cellOf(p) === c).length);
export const PCELL = COUNTS.map((c) => c / N);
export const CUM = PCELL.reduce<number[]>((a, p, i) => { a.push((a[i - 1] ?? 0) + p); return a; }, []);
export const CELL_MEAN = COUNTS.map((_, c) => {
  const pts = DATA.filter((p) => cellOf(p) === c);
  return { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length };
});
export const CELL_SD = 0.3;
const pickCell = (u: number) => { const k = CUM.findIndex((c) => u < c); return k < 0 ? 3 : k; };
export const SAMPLE1 = (() => {
  const { u, g } = makeRng(3);
  const u1 = r2(0.12 + 0.8 * u());
  const cell = pickCell(u1);
  const m = CELL_MEAN[cell];
  return { u: u1, cell, x: r1(m.x + CELL_SD * g()), y: r1(m.y + CELL_SD * g()) };
})();
/** ten new points drawn from the counting model: pick a cell by its probability, then jitter around that cell's mean */
export const NEW_PTS = (() => {
  const { u, g } = makeRng(19);
  return Array.from({ length: 12 }, () => { const c = pickCell(u()); return { x: CELL_MEAN[c].x + CELL_SD * g(), y: CELL_MEAN[c].y + CELL_SD * g(), c }; });
})();

/* ---------- 2. autoregressive: chain rule ---------- */
export const AR = (() => {
  const n1 = [COUNTS[0] + COUNTS[1], COUNTS[2] + COUNTS[3]];
  const p1 = n1.map((c) => c / N);
  const cond = [[COUNTS[0] / n1[0], COUNTS[1] / n1[0]], [COUNTS[2] / n1[1], COUNTS[3] / n1[1]]]; // cond[a][b] = p(x2 = b | x1 = a)
  const joint = [p1[0] * cond[0][0], p1[0] * cond[0][1], p1[1] * cond[1][0], p1[1] * cond[1][1]];
  const { u } = makeRng(8);
  const u1 = r2(0.05 + 0.9 * u()), u2 = r2(0.05 + 0.9 * u());
  const a = u1 < p1[0] ? 0 : 1;
  const b = u2 < cond[a][0] ? 0 : 1;
  const bits = -joint.map((p, i) => (COUNTS[i] ? (COUNTS[i] / N) * Math.log2(p) : 0)).reduce((s, v) => s + v, 0);
  return { n1, p1, cond, joint, u1, u2, a, b, jointCheck: joint.reduce((s, v) => s + v, 0), bits, uniformBits: 2 };
})();

/* ---------- 3. VAE: encoder, reparameterisation, sampling ---------- */
export const VAE = (() => {
  const pt = DATA.find((p) => p.g === 'B')!;
  const enc = (p: { x: number; y: number }) => 0.5 * p.x + 0.5 * p.y; // mean = 0.5 x1 + 0.5 x2  (set by hand)
  const logvar = -1.2;                                              // log sigma^2, set by hand
  const mu = enc(pt), sigma = Math.exp(0.5 * logvar);
  const { g } = makeRng(5);
  const eps = r2(g());
  const z = mu + sigma * eps;
  const xhat = { x: z, y: z };                                      // decoder: x_hat = (z, z), set by hand
  const recon = (pt.x - z) ** 2 + (pt.y - z) ** 2;
  const kl = 0.5 * (sigma * sigma + mu * mu - 1 - Math.log(sigma * sigma));
  const reconMean = (pt.x - mu) ** 2 + (pt.y - mu) ** 2;           // recon error when z = mu exactly
  const mus = DATA.map(enc);
  const prior = (() => { const r = makeRng(23); return Array.from({ length: 8 }, () => r2(r.g())); })();
  return { pt, mu, logvar, sigma, sigma2: sigma * sigma, eps, z, xhat, recon, kl, loss: recon + kl, reconMean, mus, prior, enc };
})();
/** expected reconstruction error over z ~ N(mu, s^2) and the KL, as functions of s (mean held fixed): exact */
export const elboAt = (s: number, mu = VAE.mu, pt = VAE.pt) => {
  const rec = (pt.x - mu) ** 2 + (pt.y - mu) ** 2 + 2 * s * s;
  const kl = 0.5 * (s * s + mu * mu - 1 - Math.log(s * s));
  return { rec, kl, tot: rec + kl };
};
export const S_STAR = 1 / Math.sqrt(5);
export const KL_CASES = [
  { n: 'mean 0, sigma 1', mu: 0, s: 1 },
  { n: 'mean 1.5, sigma 1', mu: 1.5, s: 1 },
  { n: 'mean 0, sigma 0.3', mu: 0, s: 0.3 },
  { n: `mean ${n2(VAE.mu)}, sigma ${n2(VAE.sigma)}`, mu: VAE.mu, s: VAE.sigma },
].map((c) => ({ ...c, kl: 0.5 * (c.s * c.s + c.mu * c.mu - 1 - Math.log(c.s * c.s)) }));

/* ---------- 4. GAN ---------- */
export const GAN = (() => {
  const real = DATA.find((p) => p.g === 'B')!.x;
  let w = 1.0, c = -0.5, a = 0.5, b = -0.6;
  const zn = 0.4, lr = 0.5;
  const snap = () => {
    const fake = a * zn + b, dr = sig(w * real + c), df = sig(w * fake + c);
    return { w, c, a, b, fake, dr, df, lossD: -Math.log(dr) - Math.log(1 - df), lossG: -Math.log(df), minimax: Math.log(1 - df) };
  };
  const first = snap();
  const rounds: ReturnType<typeof snap>[] = [first];
  let hand: { dw: number; dc: number; w1: number; c1: number; df2: number; lossD2: number; db: number; b1: number; df3: number; lossG3: number; fake3: number } | null = null;
  for (let r = 0; r < 8; r++) {
    const s = snap();
    // D step: gradient of -log D(real) - log(1 - D(fake)) with respect to w, c
    const dw = -(1 - s.dr) * real + s.df * s.fake, dc = -(1 - s.dr) + s.df;
    w -= lr * dw; c -= lr * dc;
    const s2 = snap();
    // G step: gradient of -log D(G(z)) with respect to b (and a)
    const dfake = -(1 - s2.df) * w;
    const db = dfake, da = dfake * zn;
    b -= lr * db; a -= lr * da;
    const s3 = snap();
    if (r === 0) hand = { dw, dc, w1: w, c1: c, df2: s2.df, lossD2: s2.lossD, db, b1: b, df3: s3.df, lossG3: s3.lossG, fake3: s3.fake };
    rounds.push(s3);
  }
  return { real, zn, lr, first, rounds, hand: hand! };
})();
/** a staged illustration of mode collapse: real values from both clusters, "generated" values drawn from one cluster by construction */
export const COLLAPSE = (() => {
  const { g } = makeRng(31);
  const real = DATA.map((p) => p.x);
  const fake = Array.from({ length: 12 }, () => r1(1.5 + 0.28 * g()));
  const bins = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];
  const hist = (v: number[]) => bins.slice(0, -1).map((lo, i) => v.filter((x) => x >= lo && x < bins[i + 1]).length);
  return { real, fake, bins, hr: hist(real), hf: hist(fake), covered: (v: number[]) => [v.some((x) => x < 0), v.some((x) => x > 0)] };
})();

/* ---------- 5. normalizing flow, 1-D ---------- */
export const FLOW = (() => {
  const aff = { a: 2, b: 1 };
  const xq = 2.0, zq = (xq - aff.b) / aff.a, pz = phi(zq), px = pz / aff.a;
  const direct = (1 / (aff.a * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((xq - aff.b) / aff.a) ** 2);
  const G = (z: number) => 0.4 * z + 0.6 * Math.sqrt(Math.PI) * erf(z);
  const Gp = (z: number) => 0.4 + 1.2 * Math.exp(-z * z);
  const invG = (x: number) => { let lo = -6, hi = 6; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (G(m) < x) lo = m; else hi = m; } return (lo + hi) / 2; };
  const xn = 1.0, zn = invG(xn), pzn = phi(zn), jac = Gp(zn), pxn = pzn / jac;
  // two layers: u = 2 z + 1 then x = G(u)
  const z0 = 0.2, u = aff.a * z0 + aff.b, x2 = G(u), gp = Gp(u), px2 = phi(z0) / (aff.a * gp);
  const dens = (x: number) => { const z = invG(x); return phi(z) / Gp(z); };
  // check: density integrates to about 1
  let area = 0; for (let x = -6; x < 6; x += 0.01) area += dens(x) * 0.01;
  return { aff, xq, zq, pz, px, direct, G, Gp, invG, xn, zn, pzn, jac, pxn, z0, u, x2, gp, px2, dens, area };
})();

/* ---------- 6. diffusion, 1-D ---------- */
export const T = 10;
export const BETA = Array.from({ length: T }, (_, i) => 0.05 + (0.5 - 0.05) * (i / (T - 1)));
export const ALPHA = BETA.map((b) => 1 - b);
export const ABAR = ALPHA.reduce<number[]>((a, v, i) => { a.push((a[i - 1] ?? 1) * v); return a; }, []); // ABAR[t-1] = abar_t
export const abar = (t: number) => (t === 0 ? 1 : ABAR[t - 1]);
export const X1 = DATA.map((p) => p.x);
export const DIFF = (() => {
  const x0 = DATA.find((p) => p.g === 'B')!.x;
  const t = 4, ab = abar(t), sa = Math.sqrt(ab), sn = Math.sqrt(1 - ab);
  const { g } = makeRng(13);
  const eps = r2(g());
  const xt = sa * x0 + sn * eps;
  const prodSqrt = ALPHA.slice(0, t).reduce((p, a) => p * Math.sqrt(a), 1);
  const guess = r2(eps - 0.25); // the "network's guess" for illustration
  const loss = (eps - guess) ** 2;
  const x0hat = (xt - sn * guess) / sa;
  const mean = (1 / Math.sqrt(ALPHA[t - 1])) * (xt - (BETA[t - 1] / sn) * guess);
  const path = Array.from({ length: T + 1 }, (_, k) => (k === 0 ? x0 : Math.sqrt(abar(k)) * x0 + Math.sqrt(1 - abar(k)) * eps));
  return { x0, t, ab, sa, sn, eps, xt, prodSqrt, guess, loss, x0hat, mean, path, beta: BETA[t - 1], alpha: ALPHA[t - 1] };
})();
/** exact density of x_t when x_0 is one of the twelve training values (a mixture of twelve Gaussians) */
export const densAt = (t: number, x: number) => {
  const m = Math.sqrt(abar(t)), s = Math.sqrt(Math.max(1e-9, 1 - abar(t)));
  return X1.reduce((sum, x0) => sum + phi((x - m * x0) / s) / s, 0) / X1.length;
};
/** the ideal noise predictor for the twelve training values: exact posterior mean of x0 given x_t */
export const idealEps = (t: number, x: number) => {
  const m = Math.sqrt(abar(t)), s2 = 1 - abar(t);
  const w = X1.map((x0) => Math.exp(-((x - m * x0) ** 2) / (2 * s2)));
  const z = w.reduce((a, b) => a + b, 0) || 1e-300;
  const x0hat = X1.reduce((a, x0, i) => a + (w[i] / z) * x0, 0);
  return (x - m * x0hat) / Math.sqrt(s2);
};
export const REV = (() => {
  const { g } = makeRng(41);
  const run = (n: number) => Array.from({ length: n }, () => {
    let x = g();
    const path = [x];
    for (let t = T; t >= 1; t--) {
      const e = idealEps(t, x);
      x = (1 / Math.sqrt(ALPHA[t - 1])) * (x - (BETA[t - 1] / Math.sqrt(1 - abar(t))) * e) + (t > 1 ? Math.sqrt(BETA[t - 1]) * g() : 0);
      path.push(x);
    }
    return path;
  });
  const show = run(8);
  const many = run(400).map((p) => p[p.length - 1]);
  const nearTrain = many.filter((x) => X1.some((d) => Math.abs(x - d) < 0.4)).length / many.length;
  const negShare = many.filter((x) => x < 0).length / many.length;
  const dataNeg = X1.filter((x) => x < 0).length / X1.length;
  const noiseNear = (() => { const r = makeRng(77); const a = Array.from({ length: 400 }, () => r.g()); return a.filter((x) => X1.some((d) => Math.abs(x - d) < 0.4)).length / 400; })();
  return { show, many, nearTrain, negShare, dataNeg, noiseNear };
})();

/* ---------- 7. comparison ---------- */
export const CMP = {
  evals: [
    { id: 'ar', n: 'autoregressive', toy: 2, why: 'one per coordinate' },
    { id: 'vae', n: 'VAE', toy: 1, why: 'one decoder pass' },
    { id: 'gan', n: 'GAN', toy: 1, why: 'one generator pass' },
    { id: 'flow', n: 'flow', toy: 1, why: 'one inverse pass' },
    { id: 'diff', n: 'diffusion', toy: T, why: `one per step, T = ${T}` },
  ],
  pixels28: 28 * 28,
  ddpmSteps: 1000,
};
