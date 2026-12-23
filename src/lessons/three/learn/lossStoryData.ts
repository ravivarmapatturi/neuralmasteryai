/**
 * Every number in the loss-functions lesson. Nothing is typed in by hand except the tiny example inputs;
 * all losses, gradients, fits and trained embeddings are computed here (exact formulas, seeded random numbers).
 */
export const sigm = (z: number) => 1 / (1 + Math.exp(-z));
export const nl = (p: number) => -Math.log(p);
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

/* ================= 1-3. houses, a line, squares and absolute errors ================= */
export type House = { id: string; x: number; y: number; pred: number; e: number; sq: number; ab: number };
export const LINE = { a: 0.9, b: 0.3 };
const mk = (id: string, x: number, y: number): House => { const pred = LINE.b + LINE.a * x; const e = pred - y; return { id, x, y, pred, e, sq: e * e, ab: Math.abs(e) }; };
export const HOUSES: House[] = [['A', 1, 1.0], ['B', 2, 2.6], ['C', 3, 2.4], ['D', 4, 4.6], ['E', 5, 4.2], ['F', 6, 6.4]].map(([i, x, y]) => mk(i as string, x as number, y as number));
export const ODD = mk('G', 7, 1.2);
export const MSE = mean(HOUSES.map((h) => h.sq));
export const MAE = mean(HOUSES.map((h) => h.ab));
export const mseAt = (a: number, b = LINE.b) => mean(HOUSES.map((h) => (b + a * h.x - h.y) ** 2));
export const SLOPES = Array.from({ length: 61 }, (_, i) => { const a = (i / 60) * 1.8; return [a, mseAt(a)] as [number, number]; });
export const A_BEST = SLOPES.reduce((m, s) => (s[1] < m[1] ? s : m))[0];
/** error 1..5 under both losses: the square explodes, the absolute value only grows in step */
export const GROW = [1, 2, 3, 4, 5].map((e) => ({ e, sq: e * e, ab: e }));

/* ================= 4. one constant fitted to six prices, one mis-keyed ================= */
export const CY = [3.0, 3.2, 3.4, 3.6, 3.8, 9.0];
export const DELTA = 1;
export const hub = (e: number, d = DELTA) => (Math.abs(e) <= d ? 0.5 * e * e : d * (Math.abs(e) - 0.5 * d));
export const hubG = (e: number, d = DELTA) => Math.max(-d, Math.min(d, e));
export const C0 = 4;
const lossC = (c: number, f: (e: number) => number) => mean(CY.map((y) => f(c - y)));
export const CGRID = Array.from({ length: 181 }, (_, i) => 1 + i * 0.05);
export const CURVE_C = { mse: CGRID.map((c) => lossC(c, (e) => e * e)), mae: CGRID.map((c) => lossC(c, Math.abs)), hub: CGRID.map((c) => lossC(c, hub)) };
const argmin = (arr: number[]) => CGRID[arr.reduce((m, v, i) => (v < arr[m] ? i : m), 0)];
export const C_BEST = { mse: mean(CY), mae: 3.5, hub: argmin(CURVE_C.hub) };
export const AT_C0 = {
  e: CY.map((y) => C0 - y), sq: CY.map((y) => (C0 - y) ** 2), ab: CY.map((y) => Math.abs(C0 - y)), hu: CY.map((y) => hub(C0 - y)),
  mse: lossC(C0, (e) => e * e), mae: lossC(C0, Math.abs), hub: lossC(C0, hub),
};
/** the loss and its slope against the error */
export const EGRID = Array.from({ length: 81 }, (_, i) => -4 + i * 0.1);

/* ================= 5. the pull of each house on the line ================= */
export const ALL7 = [...HOUSES, ODD];
export const PULL = ALL7.map((h) => ({ id: h.id, e: h.e, mse: 2 * h.e, mae: Math.sign(h.e), hub: hubG(h.e) }));

/* ================= 6. fitted lines under four losses ================= */
type Fit = { a: number; b: number };
const lossLine = (f: Fit, g: (e: number) => number) => sum(ALL7.map((h) => g(f.b + f.a * h.x - h.y)));
function ols(): Fit { const n = ALL7.length, sx = sum(ALL7.map((h) => h.x)), sy = sum(ALL7.map((h) => h.y)), sxy = sum(ALL7.map((h) => h.x * h.y)), sxx = sum(ALL7.map((h) => h.x * h.x)); const a = (n * sxy - sx * sy) / (n * sxx - sx * sx); return { a, b: (sy - a * sx) / n }; }
/** exact: the best line for an absolute-type loss always passes through two of the points */
function pairBest(g: (e: number) => number): Fit {
  let best: Fit = { a: 0, b: 0 }, bl = Infinity;
  for (let i = 0; i < ALL7.length; i++) for (let j = i + 1; j < ALL7.length; j++) {
    const a = (ALL7[j].y - ALL7[i].y) / (ALL7[j].x - ALL7[i].x), f = { a, b: ALL7[i].y - a * ALL7[i].x }, l = lossLine(f, g);
    if (l < bl - 1e-12) { bl = l; best = f; }
  }
  return best;
}
function huberFit(): Fit {
  let f = ols();
  for (let it = 0; it < 200; it++) {
    const w = ALL7.map((h) => { const r = Math.abs(f.b + f.a * h.x - h.y); return r <= DELTA ? 1 : DELTA / r; });
    const sw = sum(w), sx = sum(ALL7.map((h, i) => w[i] * h.x)), sy = sum(ALL7.map((h, i) => w[i] * h.y)), sxy = sum(ALL7.map((h, i) => w[i] * h.x * h.y)), sxx = sum(ALL7.map((h, i) => w[i] * h.x * h.x));
    const a = (sw * sxy - sx * sy) / (sw * sxx - sx * sx);
    f = { a, b: (sy - a * sx) / sw };
  }
  return f;
}
export const TAU = 0.9;
const pin = (e: number) => (e < 0 ? TAU * -e : (1 - TAU) * e); // e = pred - y; under-prediction (e<0) costs tau
export const FITS = { mse: ols(), mae: pairBest(Math.abs), hub: huberFit(), q: pairBest(pin) };
export const FIT_G = Object.fromEntries((['mse', 'mae', 'hub', 'q'] as const).map((k) => [k, { ...FITS[k], at7: FITS[k].b + FITS[k].a * 7 }])) as Record<'mse' | 'mae' | 'hub' | 'q', Fit & { at7: number }>;
export const ABOVE_Q = ALL7.filter((h) => h.y > FITS.q.b + FITS.q.a * h.x + 1e-9).length;

/* ================= 7. binary cross-entropy on six emails ================= */
export const EMAILS = [[1, 0.9], [1, 0.6], [1, 0.2], [0, 0.1], [0, 0.4], [0, 0.85]].map(([y, p], i) => ({ id: 'abcdef'[i].toUpperCase(), y, p, pt: y === 1 ? p : 1 - p, loss: nl(y === 1 ? p : 1 - p) }));
export const BCE = mean(EMAILS.map((e) => e.loss));
export const BCE_ONE = { p: 0.8, y1: nl(0.8), y0: nl(0.2) };
export const NLP_PTS = [0.9, 0.5, 0.1, 0.01].map((p) => ({ p, l: nl(p) }));

/* ================= 8. softmax and cross-entropy for one example ================= */
export const CLASSES = ['cat', 'dog', 'bird'];
export const LOGITS = [2.0, 1.0, 0.1];
export const TRUE_K = 1;
export const SM = (() => { const ex = LOGITS.map(Math.exp), s = sum(ex), p = ex.map((v) => v / s); return { ex, s, p, loss: nl(p[TRUE_K]), lossOf: (k: number) => nl(p[k]) }; })();

/* ================= 9. why cross-entropy and not squared error ================= */
export const Z0 = -6;
export const gCE = (z: number) => sigm(z) - 1;
export const gSE = (z: number) => 2 * (sigm(z) - 1) * sigm(z) * (1 - sigm(z));
export const ZG = Array.from({ length: 121 }, (_, i) => -8 + i * 0.1);
export const RACE = (() => {
  const run = (g: (z: number) => number) => { const zs = [Z0]; for (let i = 0; i < 40; i++) zs.push(zs[i] - 1 * g(zs[i])); return zs; };
  const ce = run(gCE), se = run(gSE);
  return { ce, se, pce: ce.map(sigm), pse: se.map(sigm), firstCE: ce.findIndex((z) => sigm(z) > 0.9) };
})();
export const ONE_SIG = { p: sigm(Z0), gce: gCE(Z0), gse: gSE(Z0), s: sigm(Z0) * (1 - sigm(Z0)) };

/* ================= 10. label smoothing ================= */
export const EPS = 0.1;
export const SMOOTH = (() => { const K = 3, hard = [0, 1, 0], soft = hard.map((v) => v * (1 - EPS) + EPS / K), p = SM.p; return { hard, soft, ceHard: nl(p[1]), ceSoft: -sum(soft.map((t, i) => t * Math.log(p[i]))), gapCap: Math.log(soft[1] / soft[0]) }; })();
export const GAPS = (() => {
  const run = (t: number[]) => { let z = [0, 0, 0]; const out = [0]; for (let s = 1; s <= 200; s++) { const e = z.map(Math.exp), S = sum(e), p = e.map((v) => v / S); z = z.map((v, i) => v - 0.5 * (p[i] - t[i])); out.push(z[1] - z[0]); } return out; };
  return { hard: run(SMOOTH.hard), soft: run(SMOOTH.soft) };
})();

/* ================= 11. class weights and focal loss ================= */
export const GAMMA = 2;
export const focal = (pt: number, g = GAMMA) => (1 - pt) ** g * nl(pt);
export const FOCAL_EX = [{ k: 'easy', pt: 0.95 }, { k: 'hard', pt: 0.1 }].map((q) => ({ ...q, ce: nl(q.pt), fl: focal(q.pt), ratio: nl(q.pt) / focal(q.pt) }));
export const IMB = (() => {
  const nn = 95, np = 5, ptN = 0.9, ptP = 0.3, wN = 100 / (2 * nn), wP = 100 / (2 * np);
  const plain = [nn * nl(ptN), np * nl(ptP)], weighted = [wN * plain[0], wP * plain[1]], foc = [nn * focal(ptN), np * focal(ptP)];
  const share = (v: number[]) => v[1] / (v[0] + v[1]);
  return { nn, np, ptN, ptP, wN, wP, plain, weighted, foc, sh: { plain: share(plain), weighted: share(weighted), foc: share(foc) } };
})();

/* ================= 12. triplet loss: one triplet, then many points ================= */
type V = [number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]], nrm = (a: V) => Math.hypot(a[0], a[1]);
export const MARGIN = 1;
export const TRIP = (() => {
  const a: V = [0, 0], p: V = [1.2, 1.6], n: V = [0.8, 0.6];
  const dap = nrm(sub(a, p)), dan = nrm(sub(a, n));
  return { a, p, n, dap, dan, loss: Math.max(0, dap - dan + MARGIN) };
})();
export const TRIP_PATH = (() => {
  let { a, p, n } = TRIP;
  const lr = 0.08, out = [{ a, p, n, loss: TRIP.loss }];
  for (let s = 0; s < 80; s++) {
    const dap = nrm(sub(a, p)), dan = nrm(sub(a, n)), L = dap - dan + MARGIN;
    if (L > 0) {
      const ua = sub(a, p).map((v) => v / dap) as V, un = sub(a, n).map((v) => v / dan) as V;
      a = [a[0] - lr * (ua[0] - un[0]), a[1] - lr * (ua[1] - un[1])]; p = [p[0] + lr * ua[0], p[1] + lr * ua[1]]; n = [n[0] - lr * un[0], n[1] - lr * un[1]];
    }
    out.push({ a, p, n, loss: Math.max(0, nrm(sub(a, p)) - nrm(sub(a, n)) + MARGIN) });
  }
  return out;
})();
export const EMB = (() => {
  const r = rng(12), cen: V[] = [[-1.1, 0.9], [1.1, 0.7], [0, -1.1]], per = 6;
  const cls: number[] = [], pts: V[] = [];
  cen.forEach((c, k) => { for (let i = 0; i < per; i++) { cls.push(k); pts.push([c[0] + 0.85 * gauss(r), c[1] + 0.85 * gauss(r)]); } });
  const n = pts.length, snaps: V[][] = [pts.map((q) => [...q] as V)], losses: number[] = [];
  const cur = pts.map((q) => [...q] as V);
  const lossNow = () => { let s = 0, c = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) if (cls[i] === cls[j] && i !== j && cls[k] !== cls[i]) { s += Math.max(0, nrm(sub(cur[i], cur[j])) - nrm(sub(cur[i], cur[k])) + MARGIN); c++; } return s / c; };
  losses.push(lossNow());
  for (let s = 1; s <= 120; s++) {
    const g: V[] = cur.map(() => [0, 0]); let c = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
      if (!(cls[i] === cls[j] && i !== j && cls[k] !== cls[i])) continue;
      const dp = nrm(sub(cur[i], cur[j])), dn = nrm(sub(cur[i], cur[k]));
      if (dp - dn + MARGIN <= 0) continue;
      c++;
      const up = sub(cur[i], cur[j]).map((v) => v / dp) as V, un = sub(cur[i], cur[k]).map((v) => v / dn) as V;
      g[i][0] += up[0] - un[0]; g[i][1] += up[1] - un[1]; g[j][0] -= up[0]; g[j][1] -= up[1]; g[k][0] += un[0]; g[k][1] += un[1];
    }
    const sc = 0.012;
    for (let i = 0; i < n; i++) { cur[i][0] -= sc * g[i][0]; cur[i][1] -= sc * g[i][1]; }
    void c; losses.push(lossNow());
    if (s === 6 || s === 25 || s === 120) snaps.push(cur.map((q) => [...q] as V));
  }
  const intra = (P: V[]) => { let s = 0, c = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (cls[i] === cls[j]) { s += nrm(sub(P[i], P[j])); c++; } return s / c; };
  const inter = (P: V[]) => { let s = 0, c = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (cls[i] !== cls[j]) { s += nrm(sub(P[i], P[j])); c++; } return s / c; };
  return { cls, snaps, losses, steps: [0, 6, 25, 120], intra: snaps.map(intra), inter: snaps.map(inter) };
})();

/* ================= 13. KL divergence between two bar distributions ================= */
export const KL_NAMES = ['sunny', 'rain', 'cloud', 'snow'];
export const KP = [0.5, 0.3, 0.15, 0.05];
export const KQ = [0.25, 0.25, 0.25, 0.25];
export const KLD = (() => {
  const terms = KP.map((p, i) => p * Math.log(p / KQ[i]));
  const rev = KQ.map((q, i) => q * Math.log(q / KP[i]));
  const H = -sum(KP.map((p) => p * Math.log(p))), CE = -sum(KP.map((p, i) => p * Math.log(KQ[i])));
  return { terms, kl: sum(terms), rev, klRev: sum(rev), H, CE, ce: KP.map((p, i) => -p * Math.log(KQ[i])), hs: KP.map((p) => -p * Math.log(p)) };
})();
export const klOf = (Q: number[]) => sum(KP.map((p, i) => p * Math.log(p / Q[i])));
export const qMix = (t: number) => KQ.map((q, i) => q + (KP[i] - q) * t);

/* ================= 14. loss is not the metric ================= */
export const MARG = [2.4, 1.8, 1.2, 0.6, 0.3, -0.4, -1.0, -2.2];
export const SCALES = Array.from({ length: 40 }, (_, i) => 0.1 + i * 0.1);
export const OVERCONF = SCALES.map((s) => ({ s, loss: mean(MARG.map((m) => Math.log(1 + Math.exp(-s * m)))), acc: MARG.filter((m) => m > 0).length / MARG.length }));
export const S_BEST = OVERCONF.reduce((m, o) => (o.loss < m.loss ? o : m)).s;
export const lossOverconf = (s: number) => mean(MARG.map((m) => Math.log(1 + Math.exp(-s * m))));
export const STEP_EX = { lo: 0.45, hi: 0.55, lLo: nl(0.45), lHi: nl(0.55) };
