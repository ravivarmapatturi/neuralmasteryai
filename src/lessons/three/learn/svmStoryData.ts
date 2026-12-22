/**
 * Data and exact computations for the SVM story lesson (lc-support-vector-machines).
 *  - 24 listings: size (m²) and asking-price gap (% above a fair-value estimate) → sold within 30 days (+1) or not (−1).
 *    Generated with a clear gap between the classes so a hard margin exists; split 16 train / 4 val / 4 test.
 *  - Hard margin: found exactly by searching the direction of w (2-D) for the widest separating street.
 *  - Soft margin and kernels: dual coordinate descent (bias folded into the kernel as +1, as in LIBLINEAR).
 *  - Ring data for the kernel trick: flats by distance from a metro station.
 *  - SVR: ε-insensitive linear regression on the linear-regression houses.
 */
import { LTRAIN } from './linregData';

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

export type Listing = { id: number; size: number; gap: number; y: 1 | -1; part: 'train' | 'val' | 'test' | 'odd' };

/* ---------- the 24 listings ---------- */
const raw: Omit<Listing, 'id' | 'part'>[] = (() => {
  const r = rng(11), out: Omit<Listing, 'id' | 'part'>[] = [];
  while (out.length < 24) {
    const size = Math.round(45 + r() * 140), gap = Math.round((-8 + r() * 30) * 10) / 10;
    const s = 6 - gap - 0.05 * (size - 115); // > 0: priced low enough for its size → sells fast
    if (Math.abs(s) < 2.2) continue; // keep a real gap between the two groups
    const want = out.length % 2 === 0 ? 1 : -1;
    if ((s > 0 ? 1 : -1) !== want) continue; // alternate so classes stay balanced
    out.push({ size, gap, y: want });
  }
  return out;
})();
export const SLIST: Listing[] = raw.map((l, i) => ({ ...l, id: i, part: [2, 7].includes(i % 12) ? 'val' : [4, 11].includes(i % 12) ? 'test' : 'train' }));
export const STRAIN = SLIST.filter((l) => l.part === 'train');
export const SVAL = SLIST.filter((l) => l.part === 'val');
export const STEST = SLIST.filter((l) => l.part === 'test');
/** two odd training listings that break separability (a cheap flat needing repairs, an overpriced one in a hot street) */
export const SODD: Listing[] = [
  { id: 100, size: 70, gap: -4, y: -1, part: 'odd' },
  { id: 101, size: 150, gap: 9, y: 1, part: 'odd' },
];

/* standardise on the training listings (SVMs measure distances, so scale matters) */
const mean = (f: (l: Listing) => number) => STRAIN.reduce((a, l) => a + f(l), 0) / STRAIN.length;
const MG = mean((l) => l.gap), MS = mean((l) => l.size);
const SG = Math.sqrt(STRAIN.reduce((a, l) => a + (l.gap - MG) ** 2, 0) / STRAIN.length), SS = Math.sqrt(STRAIN.reduce((a, l) => a + (l.size - MS) ** 2, 0) / STRAIN.length);
export const SCALE = { MG, MS, SG, SS };
export const z = (size: number, gap: number): [number, number] => [(gap - MG) / SG, (size - MS) / SS];
export type Lin = { w: [number, number]; b: number };
export const fLin = (m: Lin, size: number, gap: number) => { const x = z(size, gap); return m.w[0] * x[0] + m.w[1] * x[1] + m.b; };
/** gap (%) on the line f = c at a given size: for drawing boundaries and margins in raw units */
export const gapOn = (m: Lin, size: number, c = 0) => { const zs = (size - MS) / SS; return ((c - m.b - m.w[1] * zs) / m.w[0]) * SG + MG; };

/* ---------- hard margin: widest street, exact search over the direction of w ---------- */
function streetFor(th: number, ls: Listing[]) {
  const u: [number, number] = [Math.cos(th), Math.sin(th)];
  let minP = Infinity, maxN = -Infinity;
  for (const l of ls) { const x = z(l.size, l.gap), p = u[0] * x[0] + u[1] * x[1]; if (l.y > 0) minP = Math.min(minP, p); else maxN = Math.max(maxN, p); }
  return { u, half: (minP - maxN) / 2, mid: (minP + maxN) / 2 };
}
export const HARD = (() => {
  let best = { th: 0, half: -Infinity };
  for (let k = 0; k < 7200; k++) { const th = (k / 7200) * 2 * Math.PI, s = streetFor(th, STRAIN); if (s.half > best.half) best = { th, half: s.half }; }
  let lo = best.th - 0.002, hi = best.th + 0.002; // golden refinement
  for (let i = 0; i < 80; i++) { const a = lo + (hi - lo) * 0.382, c = lo + (hi - lo) * 0.618; if (streetFor(a, STRAIN).half > streetFor(c, STRAIN).half) hi = c; else lo = a; }
  const s = streetFor((lo + hi) / 2, STRAIN);
  const m: Lin = { w: [s.u[0] / s.half, s.u[1] / s.half], b: -s.mid / s.half };
  const margins = STRAIN.map((l) => l.y * fLin(m, l.size, l.gap));
  const sv = STRAIN.filter((_, i) => margins[i] < 1 + 1e-4).map((l) => l.id);
  return { ...m, width: 2 / Math.hypot(m.w[0], m.w[1]), wNorm: Math.hypot(m.w[0], m.w[1]), sv, margins };
})();
const acc = (m: (l: Listing) => number, ls: Listing[]) => ls.filter((l) => (m(l) >= 0 ? 1 : -1) === l.y).length / ls.length;
export const HARD_ACC = { val: acc((l) => fLin(HARD, l.size, l.gap), SVAL), test: acc((l) => fLin(HARD, l.size, l.gap), STEST) };

/** three other lines that also separate the training listings, with their (narrower) streets */
export const CANDIDATES: (Lin & { width: number })[] = [0.12, -0.1, 0.2].map((d) => {
  const th = Math.atan2(HARD.w[1], HARD.w[0]) + d, s = streetFor(th, STRAIN);
  return { w: [s.u[0] / s.half, s.u[1] / s.half] as [number, number], b: -s.mid / s.half, width: 2 * s.half };
}).filter((c) => c.width > 0);

/** removing a listing that is not a support vector leaves the street exactly where it was */
export const DROP_NON_SV = STRAIN.find((l) => !HARD.sv.includes(l.id))!;

/* ---------- training by gradient descent on the hinge loss (full batch) ---------- */
export const GD_LAMBDA = 0.01, GD_LR = 0.5, GD_EPOCHS = 60;
export const SGD = (() => {
  let w: [number, number] = [0, 0], b = 0;
  const out: { epoch: number; w: [number, number]; b: number; loss: number; viol: number }[] = [];
  const evalAt = () => {
    let h = 0, v = 0;
    for (const l of STRAIN) { const m = l.y * fLin({ w, b }, l.size, l.gap); h += Math.max(0, 1 - m); if (m < 1) v++; }
    return { loss: (GD_LAMBDA / 2) * (w[0] ** 2 + w[1] ** 2) + h / STRAIN.length, viol: v };
  };
  out.push({ epoch: 0, w: [...w], b, ...evalAt() });
  for (let e = 1; e <= GD_EPOCHS; e++) {
    const g: [number, number] = [GD_LAMBDA * w[0], GD_LAMBDA * w[1]]; let gb = 0;
    for (const l of STRAIN) { const x = z(l.size, l.gap), m = l.y * (w[0] * x[0] + w[1] * x[1] + b); if (m < 1) { g[0] -= (l.y * x[0]) / STRAIN.length; g[1] -= (l.y * x[1]) / STRAIN.length; gb -= l.y / STRAIN.length; } }
    w = [w[0] - GD_LR * g[0], w[1] - GD_LR * g[1]]; b -= GD_LR * gb;
    out.push({ epoch: e, w: [...w], b, ...evalAt() });
  }
  return out;
})();

/* ---------- dual coordinate descent (soft margin, any kernel) ---------- */
type Pt = [number, number];
export type Kernel = (a: Pt, b: Pt) => number;
export function dualSvm(X: Pt[], Y: number[], C: number, K: Kernel, iters = 400) {
  const n = X.length, a = new Array(n).fill(0);
  const Q = X.map((xi) => X.map((xj) => K(xi, xj) + 1)); // +1 folds the bias in
  const f = (i: number) => { let s = 0; for (let j = 0; j < n; j++) s += a[j] * Y[j] * Q[j][i]; return s; };
  for (let it = 0; it < iters; it++) for (let i = 0; i < n; i++) {
    const G = Y[i] * f(i) - 1, na = Math.min(C, Math.max(0, a[i] - G / Q[i][i]));
    a[i] = na;
  }
  const dec = (x: Pt) => { let s = 0; for (let j = 0; j < n; j++) if (a[j] > 1e-9) s += a[j] * Y[j] * (K(X[j], x) + 1); return s; };
  const sv = a.map((v, i) => (v > 1e-6 ? i : -1)).filter((i) => i >= 0);
  return { alpha: a, dec, sv };
}
const dot: Kernel = (p, q) => p[0] * q[0] + p[1] * q[1];

/* soft margin on train + the two odd listings */
export const SOFT_SET = [...STRAIN, ...SODD];
export const SOFT_CS = [0.1, 1, 100] as const;
export const SOFT = SOFT_CS.map((C) => {
  const X = SOFT_SET.map((l) => z(l.size, l.gap)), Y = SOFT_SET.map((l) => l.y);
  const d = dualSvm(X, Y, C, dot, 600);
  const w: [number, number] = [0, 0]; let b = 0;
  d.alpha.forEach((al, i) => { w[0] += al * Y[i] * X[i][0]; w[1] += al * Y[i] * X[i][1]; b += al * Y[i]; });
  const m: Lin = { w, b };
  const margins = SOFT_SET.map((l) => l.y * fLin(m, l.size, l.gap));
  return {
    C, w, b, width: 2 / Math.hypot(w[0], w[1]), sv: d.sv.map((i) => SOFT_SET[i].id),
    inside: margins.filter((x) => x < 1 - 1e-3 && x >= 0).length, wrong: margins.filter((x) => x < 0).length,
    trainAcc: acc((l) => fLin(m, l.size, l.gap), SOFT_SET), val: acc((l) => fLin(m, l.size, l.gap), SVAL), test: acc((l) => fLin(m, l.size, l.gap), STEST),
    slack: margins.reduce((s, x) => s + Math.max(0, 1 - x), 0),
  };
});

/* a new listing to predict */
export const NEW_L = { size: 110, gap: 3 };
export const NEW_SCORE = fLin(HARD, NEW_L.size, NEW_L.gap);

/* ---------- ring data: flats around a metro station ---------- */
export type Flat = { e: number; n: number; y: 1 | -1 };
export const RING: Flat[] = (() => {
  const r = rng(5), out: Flat[] = [];
  while (out.length < 40) {
    const e = -5 + r() * 10, n = -5 + r() * 10, d = Math.hypot(e, n);
    if (d > 2.5 && d < 3.5) continue;
    const want = out.length % 2 === 0 ? 1 : -1;
    if ((d < 3 ? 1 : -1) !== want) continue;
    out.push({ e: Math.round(e * 10) / 10, n: Math.round(n * 10) / 10, y: want });
  }
  return out;
})();
const ringX: Pt[] = RING.map((f) => [f.e / 3, f.n / 3]);
const ringY = RING.map((f) => f.y);
/** lifted height z = e² + n²: inner flats low, outer flats high, a flat plane separates them */
export const LIFT = (() => {
  const inner = Math.max(...RING.filter((f) => f.y > 0).map((f) => f.e ** 2 + f.n ** 2)), outer = Math.min(...RING.filter((f) => f.y < 0).map((f) => f.e ** 2 + f.n ** 2));
  return { inner, outer, plane: (inner + outer) / 2 };
})();
export type KName = 'linear' | 'poly' | 'rbf';
export const GAMMAS = [0.1, 1, 10] as const;
export const kernelOf = (k: KName, g = 1): Kernel => (k === 'linear' ? dot : k === 'poly' ? (p, q) => (dot(p, q) + 1) ** 2 : (p, q) => Math.exp(-g * ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2)));
export const RING_C = 10;
export function ringModel(k: KName, g = 1) {
  const d = dualSvm(ringX, ringY, RING_C, kernelOf(k, g), 300);
  const f = (e: number, n: number) => d.dec([e / 3, n / 3]);
  const accRing = RING.filter((fl) => (f(fl.e, fl.n) >= 0 ? 1 : -1) === fl.y).length / RING.length;
  return { f, acc: accRing, sv: d.sv.length };
}
export const RING_MODELS = {
  linear: ringModel('linear'), poly: ringModel('poly'),
  rbf0: ringModel('rbf', GAMMAS[0]), rbf1: ringModel('rbf', GAMMAS[1]), rbf2: ringModel('rbf', GAMMAS[2]),
};

/* ---------- SVR on the linear-regression houses: ε-tube ---------- */
export const EPS = 6;
export const SVR = (() => {
  const xs = LTRAIN.map((h) => (h.size - 115) / 40), ys = LTRAIN.map((h) => h.price);
  let w = 0, b = 60;
  const C = 10, n = xs.length;
  for (let e = 1; e <= 4000; e++) {
    let gw = w / C, gb = 0;
    for (let i = 0; i < n; i++) { const r = ys[i] - (w * xs[i] + b); if (r > EPS) { gw -= xs[i] / n; gb -= 1 / n; } else if (r < -EPS) { gw += xs[i] / n; gb += 1 / n; } }
    const lr = 20 / Math.sqrt(e); w -= lr * gw; b -= lr * gb;
  }
  const pred = (size: number) => w * ((size - 115) / 40) + b;
  const outside = LTRAIN.filter((h) => Math.abs(h.price - pred(h.size)) > EPS).length;
  return { pred, slope: w / 40, outside, inside: LTRAIN.length - outside };
})();
