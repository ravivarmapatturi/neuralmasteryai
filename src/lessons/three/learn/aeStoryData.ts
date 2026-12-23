/**
 * Every number of the autoencoders lesson. The running example is forty 5x5 glyphs (five kinds, eight images each,
 * aeGlyphs.ts). The trained models (a 2-number-code autoencoder, a linear one, a bottleneck sweep, denoising, sparse and
 * variational ones) come from scripts/gen-ae-runs.ts as aeRuns.json; everything worked by hand (one 2x2 image through a
 * 4 -> 2 -> 4 network, the pixel-by-pixel loss, the toy PCA, KL, z = mu + sigma*eps ...) is computed here from them.
 */
import RUNS from './aeRuns.json';
import { ALPHAS, BETAS, DAE_SHOW, EPS_CLOUD, EPS_HAND, HAND_IMG, INTERP_A, INTERP_B, KINDS, KIND_COLORS, NOISE_SD, NPIX, ODD_NAMES, SAMPLE_Z, SIDE, SWEEP_K, SWEEP_SHOW, makeOdd, makeTrain } from './aeGlyphs';

export { ALPHAS, BETAS, DAE_SHOW, EPS_CLOUD, EPS_HAND, HAND_IMG, INTERP_A, INTERP_B, KINDS, KIND_COLORS, NOISE_SD, NPIX, ODD_NAMES, SAMPLE_Z, SIDE, SWEEP_K, SWEEP_SHOW };
export const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3), f4 = (v: number) => v.toFixed(4);
/** signed with a real minus sign */
export const sg = (v: number, d = 2) => (v < -0.5 * 10 ** -d ? '−' : '') + Math.abs(v).toFixed(d);
export const pc = (v: number) => `${Math.round(v * 100)}%`;
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);

/* ================= the image set ================= */
const T = makeTrain();
export const TRAIN = T.x;
export const KIND = T.kind;
export const ODD = makeOdd();
export const ALL = [...TRAIN, ...ODD];
export const N = TRAIN.length;
export const kindOf = (i: number) => (i < N ? KIND[i] : -1);
/** one pixel formatted for a card */
export const px = (v: number) => (Math.abs(v) < 0.005 ? '0.00' : sg(v, 2));

/* ================= 1. encoder - bottleneck - decoder, one 2x2 image by hand ================= */
export const H2 = (() => {
  const x = [0.9, 0.1, 0.2, 0.7];
  const enc = [[0.5, 0, 0, 0.5], [0, 0.5, 0.5, 0]];
  const dec = [[1, 0], [0, 1], [0, 1], [1, 0]];
  const z = enc.map((row) => sum(row.map((w, j) => w * x[j])));
  const xh = dec.map((row) => sum(row.map((w, j) => w * z[j])));
  const e = xh.map((v, i) => v - x[i]);
  return { x, enc, dec, z, xh, e, se: e.map((v) => v * v), mse: mean(e.map((v) => v * v)) };
})();
export const MAIN = RUNS.main;
export const ENC_DIMS = [25, 12, 2, 12, 25];

/* ================= 2. reconstruction loss, worked on one 5x5 image ================= */
export const LOSS_SNAP = 2; // the loss is worked by hand on the network as it was at step 120
export const LOSS1 = (() => {
  const x = TRAIN[HAND_IMG], xh = MAIN.snaps[LOSS_SNAP].recon[HAND_IMG], e = x.map((v, i) => xh[i] - v), se = e.map((v) => v * v);
  const order = e.map((_, i) => i).sort((a, b) => se[b] - se[a]);
  const shown = [...order.slice(0, 4)].sort((a, b) => a - b);
  const mseOf = mean(se);
  return { x, xh, e, se, shown, sum: sum(se), mse: mseOf, rest: sum(se) - sum(shown.map((i) => se[i])) };
})();
export const IMG_ERR = MAIN.errs;
export const LOSS_CURVE = MAIN.lossEvery; // every 20 steps of 4000
export const SNAP_STEPS = MAIN.snapSteps;
export const SNAP_RECON = MAIN.snaps.map((s) => s.recon[HAND_IMG]);
export const SNAP_MSE = MAIN.snaps.map((s) => mean(TRAIN.map((x, i) => mean(x.map((v, p) => (s.recon[i][p] - v) ** 2)))));

/* ================= 3. the latent map ================= */
export const CODES = MAIN.codes; // 45 x 2 (40 images, then the 5 odd glyphs)
export const LAT_BOX = { lo: MAIN.lo, hi: MAIN.hi };
export const LAT_SNAPS = MAIN.snaps.map((s) => s.codes);
export const LAT_GRID = MAIN.grid;
export const LAT_VIEW = { lo: [-3.5, -2.5] as [number, number], hi: [2.5, 2.8] as [number, number] };
export const KIND_MEAN = KINDS.map((_, k) => [0, 1].map((j) => mean(CODES.slice(0, N).filter((_, i) => KIND[i] === k).map((c) => c[j]))));
const nnSame = (c: number[][]) => mean(Array.from({ length: N }, (_, i) => {
  let best = -1, bd = 1e9;
  for (let j = 0; j < N; j++) if (j !== i) { const d = (c[i][0] - c[j][0]) ** 2 + (c[i][1] - c[j][1]) ** 2; if (d < bd) { bd = d; best = j; } }
  return KIND[best] === KIND[i] ? 1 : 0;
}));
export const LAT_NN = LAT_SNAPS.map(nnSame);
export const NN_SAME = LAT_NN[LAT_NN.length - 1];
export const CODE_HAND = [HAND_IMG, 0, 24].map((i) => ({ i, z: CODES[i] }));

/* ================= 4. a linear autoencoder is PCA ================= */
export const TOY = (() => {
  const pts: [number, number][] = [[-2, -1.6], [-1.2, -0.5], [-0.4, -0.5], [0.6, 0.7], [1.4, 1.0], [1.6, 1.8]];
  const m: [number, number] = [mean(pts.map((p) => p[0])), mean(pts.map((p) => p[1]))];
  const c = pts.map((p) => [p[0] - m[0], p[1] - m[1]]);
  const sxx = sum(c.map((q) => q[0] * q[0])) / pts.length, sxy = sum(c.map((q) => q[0] * q[1])) / pts.length, syy = sum(c.map((q) => q[1] * q[1])) / pts.length;
  const th = 0.5 * Math.atan2(2 * sxy, sxx - syy), d: [number, number] = [Math.cos(th), Math.sin(th)];
  const z = c.map((q) => q[0] * d[0] + q[1] * d[1]);
  const rec = z.map((v) => [m[0] + v * d[0], m[1] + v * d[1]] as [number, number]);
  const err = pts.map((p, i) => (p[0] - rec[i][0]) ** 2 + (p[1] - rec[i][1]) ** 2);
  const lam1 = (sxx + syy) / 2 + Math.sqrt(((sxx - syy) / 2) ** 2 + sxy * sxy), lam2 = sxx + syy - lam1;
  return { pts, m, c, d, z, rec, err, sxx, sxy, syy, lam1, lam2, mse: mean(err) / 2 };
})();
export const LIN = RUNS.lin;
export const PCA_IMG = HAND_IMG;
export const LIN_PCS = LIN.pcs;

/* ================= 5. the bottleneck knob ================= */
export const SWEEP = RUNS.sweep;
export const SWEEP_PCA: Record<number, number> = { 1: LIN.pca1, 2: LIN.pcaMse, 3: LIN.pca3 };

/* ================= 6. denoising ================= */
export const DAE = RUNS.dae;
export const DAE_HAND = (() => {
  const i = 0, clean = TRAIN[DAE_SHOW[i]], noisy = DAE.noisy[i], out = DAE.dae[i], plain = DAE.plain[i];
  const nz = noisy.map((v, p) => v - clean[p]);
  const byNoise = (p: number[]) => p.sort((a, b) => Math.abs(nz[b]) - Math.abs(nz[a]));
  const idx = nz.map((_, p) => p);
  const shown = [...byNoise(idx.filter((p) => clean[p] > 0.5)).slice(0, 2), ...byNoise(idx.filter((p) => clean[p] <= 0.5)).slice(0, 2)].sort((a, b) => a - b);
  return { i, clean, noisy, out, plain, nz, shown, mseIn: mean(nz.map((v) => v * v)), mseOut: mean(out.map((v, p) => (v - clean[p]) ** 2)), msePlain: mean(plain.map((v, p) => (v - clean[p]) ** 2)) };
})();

/* ================= 7. sparse autoencoder ================= */
export const SPARSE = RUNS.sparse;
export const SPARSE_HAND = (() => {
  const make = (m: typeof SPARSE.dense) => {
    const h = m.h[HAND_IMG], rec = m.rec[HAND_IMG], se = mean(TRAIN[HAND_IMG].map((v, p) => (rec[p] - v) ** 2));
    const l1 = sum(h.map(Math.abs)), lam = SPARSE.sparse.lam;
    return { h, se, l1, lam, pen: lam * l1, total: se + lam * l1 };
  };
  return { dense: make(SPARSE.dense), sparse: make(SPARSE.sparse) };
})();

/* ================= 8. anomaly detection by reconstruction error ================= */
export const THR = 0.01;
export const ERR_TRAIN_MAX = Math.max(...MAIN.errs.slice(0, N));
export const ERR_ODD = MAIN.errs.slice(N);

/* ================= 9-12. the variational autoencoder ================= */
export const VAE = RUNS.vae;
export const VB = (beta: number) => VAE[BETAS.indexOf(beta)];
export const V1 = VB(1);
export const VAE_HAND = (() => {
  const mu = V1.mu[HAND_IMG], lv = V1.lv[HAND_IMG], sd = lv.map((v) => Math.exp(0.5 * v));
  const z = mu.map((m, i) => m + sd[i] * EPS_HAND[i]);
  const kl = mu.map((m, i) => 0.5 * (sd[i] ** 2 + m * m - 1 - lv[i]));
  return { mu, lv, sd, eps: EPS_HAND, z, kl, klSum: sum(kl), out: V1.handOut, zRun: V1.handZ };
})();
export const vaeLoss = (v: (typeof VAE)[number]) => ({ rec: 10 * v.sse, kl: v.kl, total: 10 * v.sse + v.beta * v.kl });
export const INTERP_HAND = (() => {
  const a = ALPHAS.indexOf(0.25), za = V1.za, zb = V1.zb, z = za.map((v, i) => v + 0.25 * (zb[i] - v));
  return { za, zb, z, img: V1.interp[a] };
})();
/** spread of the means of the 40 images around the origin, per beta */
export const spreadOf = (v: (typeof VAE)[number]) => Math.sqrt(mean(v.mu.map((m) => m[0] ** 2 + m[1] ** 2)) / 2);
export const sdOf = (v: (typeof VAE)[number]) => mean(v.lv.map((l) => mean(l.map((q) => Math.exp(0.5 * q)))));

/** the plain autoencoder's straight-line path between two codes, and what it draws at fixed codes */
export const AE_GEN = RUNS.aeGen;
/** per hidden unit of the sparse net: the kind it fires for most, and how strongly (mean over that kind) */
export const SPARSE_UNITS = Array.from({ length: 12 }, (_, j) => {
  const means = KINDS.map((_, k) => mean(SPARSE.sparse.h.filter((_, i) => KIND[i] === k).map((h) => h[j])));
  const best = means.indexOf(Math.max(...means));
  return { j, kind: best, on: means[best], used: means[best] > 0.05 };
});
export const mseImg = (a: number[], b: number[]) => mean(a.map((v, i) => (v - b[i]) ** 2));

/** how far a picture is from the closest training image (mean squared pixel difference): a measure of "looks like a real glyph" */
export const nearTrain = (img: number[]) => Math.min(...TRAIN.map((t) => mseImg(img, t)));
export const SAMPLE_DIST = {
  ae: mean(AE_GEN.samples.map(nearTrain)),
  vae: VAE.map((v) => mean(v.samples.map(nearTrain))),
  aeInterp: mean(AE_GEN.interp.map(nearTrain)),
  vaeInterp: mean(V1.interp.map(nearTrain)),
};
