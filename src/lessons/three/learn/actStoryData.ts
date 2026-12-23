/**
 * Every number in the activation-functions lesson, computed here (exact formulas, seeded generators, real training and back-propagation
 * on tiny networks). Running example: a small network that must fit a wavy curve of 25 noisy points. Training results are computed
 * lazily on first use and cached, so importing this file is instant.
 */

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const erf = (x: number) => {
  const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a));
};
export const Phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
const phi = (z: number) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
export const sig = (z: number) => 1 / (1 + Math.exp(-z));

/* ================= the activation family ================= */
export type ActKey = 'step' | 'sigmoid' | 'tanh' | 'relu' | 'leaky' | 'elu' | 'gelu' | 'silu';
export interface Act { key: ActKey; name: string; color: string; f: (z: number) => number; d: (z: number) => number; formula: string }
export const LEAK = 0.1; // drawn leak (0.01 in practice) is exaggerated only in the curve catalogue; numbers use LEAK_REAL
export const LEAK_REAL = 0.01;
export const ACTS: Act[] = [
  { key: 'step', name: 'step', color: '#64748b', f: (z) => (z > 0 ? 1 : 0), d: () => 0, formula: '1 if z > 0, else 0' },
  { key: 'sigmoid', name: 'sigmoid', color: '#2563eb', f: sig, d: (z) => sig(z) * (1 - sig(z)), formula: '1 / (1 + e^−z)' },
  { key: 'tanh', name: 'tanh', color: '#7c3aed', f: Math.tanh, d: (z) => 1 - Math.tanh(z) ** 2, formula: '(e^z − e^−z) / (e^z + e^−z)' },
  { key: 'relu', name: 'ReLU', color: '#dc2626', f: (z) => Math.max(0, z), d: (z) => (z > 0 ? 1 : 0), formula: 'max(0, z)' },
  { key: 'leaky', name: 'Leaky ReLU', color: '#ea580c', f: (z) => (z > 0 ? z : LEAK_REAL * z), d: (z) => (z > 0 ? 1 : LEAK_REAL), formula: 'z if z > 0, else 0.01 z' },
  { key: 'elu', name: 'ELU', color: '#d97706', f: (z) => (z > 0 ? z : Math.exp(z) - 1), d: (z) => (z > 0 ? 1 : Math.exp(z)), formula: 'z if z > 0, else e^z − 1' },
  { key: 'gelu', name: 'GELU', color: '#0d9488', f: (z) => z * Phi(z), d: (z) => Phi(z) + z * phi(z), formula: 'z · Φ(z)' },
  { key: 'silu', name: 'SiLU (Swish)', color: '#16a34a', f: (z) => z * sig(z), d: (z) => sig(z) * (1 + z * (1 - sig(z))), formula: 'z · σ(z)' },
];
export const act = (k: ActKey) => ACTS.find((a) => a.key === k)!;

export interface ActRow { key: ActKey; lo: number | null; hi: number | null; peak: number; dAt: [number, number, number]; fAt: [number, number, number]; sat: number | null; meanOut: number }
/** per-activation facts: range, peak slope, slope at -3/0/3, half-width of the saturated zone (slope < 5% of peak), mean output for z ~ N(0,1) */
export const TABLE: ActRow[] = ACTS.map((a) => {
  let peak = 0, sat: number | null = null, mn = 0, mx = 0;
  for (let z = -8; z <= 8; z += 0.01) { peak = Math.max(peak, a.d(z)); mn = Math.min(mn, a.f(z)); mx = Math.max(mx, a.f(z)); }
  if (a.key === 'sigmoid' || a.key === 'tanh') for (let z = 0; z <= 12; z += 0.01) if (a.d(z) < 0.05 * peak) { sat = z; break; }
  let m = 0, w = 0;
  for (let z = -5; z <= 5; z += 0.01) { const p = phi(z); m += a.f(z) * p; w += p; }
  const bounded = a.key === 'step' || a.key === 'sigmoid' || a.key === 'tanh';
  return {
    key: a.key, lo: a.key === 'relu' || a.key === 'leaky' || a.key === 'step' ? (a.key === 'leaky' ? null : 0) : bounded ? a.f(-9) : a.key === 'elu' ? -1 : mn, hi: bounded ? a.f(9) : null,
    peak, dAt: [a.d(-3), a.d(0), a.d(3)], fAt: [a.f(-3), a.f(0), a.f(3)], sat, meanOut: m / w,
  };
});
export const row = (k: ActKey) => TABLE.find((r) => r.key === k)!;

/* GELU and SiLU dips */
const argmin = (f: (z: number) => number) => { let bz = 0, bv = 0; for (let z = -4; z <= 0; z += 0.001) { const v = f(z); if (v < bv) { bv = v; bz = z; } } return { at: bz, v: bv }; };
export const MINS = { gelu: argmin(act('gelu').f), silu: argmin(act('silu').f) };
/** how far GELU is from the cheap approximation z * sigmoid(1.702 z) */
export const GELU_APPROX = (() => { let m = 0; for (let z = -5; z <= 5; z += 0.01) m = Math.max(m, Math.abs(z * Phi(z) - z * sig(1.702 * z))); return m; })();

/* ================= running example: 25 noisy points on a wavy curve ================= */
export const N_PTS = 25;
export const XR: [number, number] = [-3, 3];
export const target = (x: number) => 0.9 * Math.sin(1.5 * x) + 0.35 * x;
export const DATA = (() => {
  const r = rng(7);
  return Array.from({ length: N_PTS }, (_, i) => { const x = -3 + (6 * i) / (N_PTS - 1); return { x, y: target(x) + 0.07 * gauss(r) }; });
})();

/* ---- tiny MLP: 1 -> h [-> h] -> 1, full-batch Adam on mean squared error ---- */
type Net = { W: number[][][]; b: number[][] };
const fwd = (net: Net, x: number, f: (z: number) => number) => {
  let a = [x]; const zs: number[][] = [], as: number[][] = [a];
  net.W.forEach((Wl, l) => {
    const z = Wl.map((w, j) => w.reduce((s, wi, i) => s + wi * a[i], net.b[l][j]));
    zs.push(z);
    a = l === net.W.length - 1 ? z : z.map(f);
    as.push(a);
  });
  return { y: a[0], zs, as };
};
export interface Fit { net: Net; mse: number; f: (x: number) => number; kinks: number[]; units: number }
function train(hidden: number[], key: ActKey, steps = 1000, seed = 3): Fit {
  const A = act(key), r = rng(seed), sizes = [1, ...hidden, 1];
  const net: Net = { W: [], b: [] };
  for (let l = 0; l < sizes.length - 1; l++) {
    const sd = Math.sqrt((key === 'relu' ? 2 : 1) / sizes[l]);
    net.W.push(Array.from({ length: sizes[l + 1] }, () => Array.from({ length: sizes[l] }, () => gauss(r) * (l === 0 ? 1 : sd))));
    net.b.push(Array.from({ length: sizes[l + 1] }, (_, j) => (l === 0 ? (r() * 2 - 1) * 2.2 : 0) + 0 * j));
  }
  const flat = () => [...net.W.flatMap((m) => m.flat()), ...net.b.flat()];
  const nParam = flat().length, m1 = new Array(nParam).fill(0), m2 = new Array(nParam).fill(0);
  const lr = 0.03;
  for (let s = 1; s <= steps; s++) {
    const gW = net.W.map((m) => m.map((row) => row.map(() => 0))), gb = net.b.map((v) => v.map(() => 0));
    for (const p of DATA) {
      const { y, zs, as } = fwd(net, p.x, A.f);
      let delta = [(2 * (y - p.y)) / N_PTS];
      for (let l = net.W.length - 1; l >= 0; l--) {
        delta.forEach((dj, j) => { gb[l][j] += dj; as[l].forEach((ai, i) => { gW[l][j][i] += dj * ai; }); });
        if (l > 0) { const prev = as[l].map((_, i) => net.W[l].reduce((sum, row, j) => sum + row[i] * delta[j], 0)); delta = prev.map((v, i) => v * A.d(zs[l - 1][i])); }
      }
    }
    const g = [...gW.flatMap((m) => m.flat()), ...gb.flat()], p0 = flat();
    const upd = p0.map((p, i) => {
      m1[i] = 0.9 * m1[i] + 0.1 * g[i]; m2[i] = 0.999 * m2[i] + 0.001 * g[i] * g[i];
      return p - (lr * (m1[i] / (1 - 0.9 ** s))) / (Math.sqrt(m2[i] / (1 - 0.999 ** s)) + 1e-8);
    });
    let k = 0;
    net.W.forEach((m) => m.forEach((row) => row.forEach((_, i) => { row[i] = upd[k++]; })));
    net.b.forEach((v) => v.forEach((_, j) => { v[j] = upd[k++]; }));
  }
  const f = (x: number) => fwd(net, x, A.f).y;
  const mse = DATA.reduce((s, p) => s + (f(p.x) - p.y) ** 2, 0) / N_PTS;
  const kinks = hidden.length === 1 && key === 'relu' ? net.W[0].map((w, j) => -net.b[0][j] / w[0]).filter((x) => x > XR[0] && x < XR[1]).sort((a, b) => a - b) : [];
  return { net, mse, f, kinks, units: hidden.reduce((a, b) => a + b, 0) };
}
const cache = new Map<string, Fit>();
export const fit = (hidden: number[], key: ActKey, steps = 1000, seed = 3) => {
  const id = `${hidden.join('x')}-${key}-${steps}-${seed}`;
  if (!cache.has(id)) cache.set(id, train(hidden, key, steps, seed));
  return cache.get(id)!;
};

/* ================= 1. why a nonlinearity: stacked linear layers collapse ================= */
export const LINE = (() => {
  const n = N_PTS, mx = DATA.reduce((s, p) => s + p.x, 0) / n, my = DATA.reduce((s, p) => s + p.y, 0) / n;
  const sxy = DATA.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0), sxx = DATA.reduce((s, p) => s + (p.x - mx) ** 2, 0);
  const w = sxy / sxx, b = my - w * mx;
  return { w, b, mse: DATA.reduce((s, p) => s + (w * p.x + b - p.y) ** 2, 0) / n };
})();
export interface Collapse { depth: number; ws: number[]; bs: number[]; w: number; b: number }
/** L linear layers with random seeded weights, rescaled so the last one makes the product equal the best slope: the whole stack is one line */
export const COLLAPSE: Collapse[] = [1, 2, 4, 8].map((depth) => {
  const r = rng(40 + depth), ws = Array.from({ length: depth }, () => 0.6 + r() * 1.2), bs = Array.from({ length: depth }, () => (r() - 0.5) * 1.4);
  const prod = ws.slice(0, -1).reduce((a, b) => a * b, 1);
  ws[depth - 1] = LINE.w / prod;
  // push the intercept: out = ((x w1 + b1) w2 + b2) ... collapse; shift the last bias to hit the best intercept
  let slope = 1, icpt = 0;
  for (let i = 0; i < depth; i++) { icpt = icpt * ws[i] + bs[i]; slope *= ws[i]; }
  bs[depth - 1] += LINE.b - icpt;
  icpt = 0; slope = 1;
  for (let i = 0; i < depth; i++) { icpt = icpt * ws[i] + bs[i]; slope *= ws[i]; }
  return { depth, ws, bs, w: slope, b: icpt };
});
export const COLLAPSE_RELU = () => fit([8, 8], 'relu', 1000, 5);

/* ================= 3. saturation: big pre-activations kill the slope ================= */
export const SAT_SCALES = [0.5, 1, 3, 10];
export const SAT_BINS = 32, SAT_RANGE = 9;
export interface SatRow { s: number; hist: number[]; sat: Record<'sigmoid' | 'tanh' | 'gelu', number>; dead: number; meanSlope: Record<'sigmoid' | 'tanh' | 'relu', number> }
export const SAT: SatRow[] = SAT_SCALES.map((s) => {
  const r = rng(90), hist = new Array(SAT_BINS).fill(0);
  const total = 4000, zs = Array.from({ length: total }, () => s * gauss(r));
  zs.forEach((z) => { const k = Math.floor(((z + SAT_RANGE) / (2 * SAT_RANGE)) * SAT_BINS); if (k >= 0 && k < SAT_BINS) hist[k]++; });
  const frac = (k: ActKey) => { const a = act(k), pk = row(k).peak; return zs.filter((z) => a.d(z) < 0.05 * pk).length / total; };
  const mean = (k: ActKey) => zs.reduce((a, z) => a + act(k).d(z), 0) / total;
  return { s, hist: hist.map((h) => h / total), sat: { sigmoid: frac('sigmoid'), tanh: frac('tanh'), gelu: frac('gelu') }, dead: zs.filter((z) => z <= 0).length / total, meanSlope: { sigmoid: mean('sigmoid'), tanh: mean('tanh'), relu: mean('relu') } };
});

/* ================= 4. vanishing gradients through 10 layers ================= */
export const DEPTH_L = 10, DEPTH_W = 32;
export const VANISH_KEYS: ActKey[] = ['sigmoid', 'tanh', 'relu', 'gelu'];
/** geometric-mean gradient norm at each layer (layer 1 = input side) for a unit gradient at the output, 10 seeded trials, width 32 */
export const VANISH: { key: ActKey; g: number[]; rms: number[] }[] = VANISH_KEYS.map((key) => {
  const A = act(key), trials = 10, logs = new Array(DEPTH_L).fill(0);
  for (let t = 0; t < trials; t++) {
    const r = rng(500 + t), gain = key === 'relu' ? 2 : 1, n = DEPTH_W;
    const Ws = Array.from({ length: DEPTH_L }, () => Array.from({ length: n }, () => Array.from({ length: n }, () => gauss(r) * Math.sqrt(gain / n))));
    let a = Array.from({ length: n }, () => gauss(r));
    const zs: number[][] = [];
    for (let l = 0; l < DEPTH_L; l++) { const z = Ws[l].map((w) => w.reduce((s, wi, i) => s + wi * a[i], 0)); zs.push(z); a = z.map(A.f); }
    let d = Array.from({ length: n }, () => 1 / Math.sqrt(n));
    for (let l = DEPTH_L - 1; l >= 0; l--) {
      d = d.map((v, i) => v * A.d(zs[l][i]));
      logs[l] += Math.log10(Math.sqrt(d.reduce((s, v) => s + v * v, 0)) + 1e-300) / trials;
      if (l > 0) d = Ws[l][0].map((_, i) => Ws[l].reduce((s, row, j) => s + row[i] * d[j], 0));
    }
  }
  return { key, g: logs.map((v) => 10 ** v), rms: logs };
});
export const vanish = (k: ActKey) => VANISH.find((v) => v.key === k)!;

/* ================= 5. zero-centred outputs: sigmoid vs tanh zig-zag ================= */
export interface Zig { key: 'sigmoid' | 'tanh'; C: [[number, number], [number, number]]; means: [number, number]; lr: number; path: [number, number][]; steps: number; lam: [number, number]; axis: [number, number]; flips: number }
export const W_STAR: [number, number] = [1.2, -0.9];
export const W_START: [number, number] = [-0.8, 0.9];
export const ZIG: Zig[] = (['sigmoid', 'tanh'] as const).map((key) => {
  const A = act(key), r = rng(21), n = 4000;
  let m1 = 0, m2 = 0, c11 = 0, c12 = 0, c22 = 0;
  for (let i = 0; i < n; i++) {
    const e1 = gauss(r), e2 = gauss(r), z1 = 1.2 * e1, z2 = 1.2 * (0.5 * e1 + 0.866 * e2), h1 = A.f(z1), h2 = A.f(z2);
    m1 += h1 / n; m2 += h2 / n; c11 += (h1 * h1) / n; c12 += (h1 * h2) / n; c22 += (h2 * h2) / n;
  }
  const C: [[number, number], [number, number]] = [[c11, c12], [c12, c22]];
  const tr = c11 + c22, det = c11 * c22 - c12 * c12, disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
  const lam: [number, number] = [tr / 2 + disc, tr / 2 - disc];
  const lr = 1.85 / lam[0];
  const path: [number, number][] = [[...W_START]];
  let w: [number, number] = [...W_START], flips = 0, lastSign = 0;
  for (let s = 0; s < 400; s++) {
    const d = [w[0] - W_STAR[0], w[1] - W_STAR[1]], g = [C[0][0] * d[0] + C[0][1] * d[1], C[1][0] * d[0] + C[1][1] * d[1]];
    w = [w[0] - lr * g[0], w[1] - lr * g[1]]; path.push([...w]);
    const sg = Math.sign(g[0] * g[1]); if (lastSign !== 0 && sg !== 0 && sg !== lastSign) flips++; if (sg !== 0) lastSign = sg;
    if (Math.hypot(w[0] - W_STAR[0], w[1] - W_STAR[1]) < 0.05) break;
  }
  const axis: [number, number] = Math.abs(c12) < 1e-9 ? [1, 0] : [lam[0] - c22, c12];
  return { key, C, means: [m1, m2], lr, path, steps: path.length - 1, lam, axis, flips };
});
export const zig = (k: 'sigmoid' | 'tanh') => ZIG.find((z) => z.key === k)!;
/** contour of the loss 0.5 d^T C d = level around W_STAR */
export const contour = (C: Zig['C'], level: number, n = 60): [number, number][] => {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const a = (2 * Math.PI * i) / n, u = [Math.cos(a), Math.sin(a)], q = 0.5 * (u[0] * (C[0][0] * u[0] + C[0][1] * u[1]) + u[1] * (C[1][0] * u[0] + C[1][1] * u[1])), rr = Math.sqrt(level / q);
    out.push([W_STAR[0] + rr * u[0], W_STAR[1] + rr * u[1]]);
  }
  return out;
};

/* ================= 6. dead ReLUs after one oversized update ================= */
export const DEAD_SHIFTS = [0, -4, -6, -8];
export const DEAD_VARIANTS: ActKey[] = ['relu', 'leaky', 'elu'];
export const DEAD_UNITS = 200, DEAD_INPUTS = 2000, DEAD_IN = 100;
export interface DeadRow { shift: number; alive: number[]; dead: Record<'relu' | 'leaky' | 'elu', number>; flow: Record<'relu' | 'leaky' | 'elu', number> }
export const DEAD: DeadRow[] = (() => {
  const r = rng(77);
  const W = Array.from({ length: DEAD_UNITS }, () => Array.from({ length: DEAD_IN }, () => gauss(r) * Math.sqrt(2 / DEAD_IN)));
  const X = Array.from({ length: DEAD_INPUTS }, () => Array.from({ length: DEAD_IN }, () => gauss(r)));
  const Z = W.map((w) => X.map((x) => w.reduce((s, wi, i) => s + wi * x[i], 0)));
  return DEAD_SHIFTS.map((shift) => {
    const alive = Z.map((zs) => zs.filter((z) => z + shift > 0).length / DEAD_INPUTS);
    const dead = { relu: 0, leaky: 0, elu: 0 }, flow = { relu: 0, leaky: 0, elu: 0 };
    (['relu', 'leaky', 'elu'] as const).forEach((k) => {
      const A = act(k);
      let nd = 0, fl = 0;
      Z.forEach((zs) => { const g = zs.reduce((s, z) => s + A.d(z + shift), 0) / DEAD_INPUTS; fl += g / DEAD_UNITS; if (g < 0.005) nd++; });
      dead[k] = nd / DEAD_UNITS; flow[k] = fl;
    });
    return { shift, alive, dead, flow };
  });
})();
export const deadAt = (s: number) => DEAD.find((d) => d.shift === s)!;

/* ================= 7. ReLU nets are piecewise linear ================= */
export const PIECE_WIDTHS = [2, 4, 8, 16];
export const pieceFit = (h: number) => fit([h], 'relu', 1000, 3);

/* ================= 8. smooth activations: GELU/SiLU vs ReLU on the same curve ================= */
export const SMOOTH_KEYS: ActKey[] = ['relu', 'gelu', 'silu'];
export const SMOOTH_W = 8;
export const smoothFit = (k: ActKey) => fit([SMOOTH_W], k, 1000, 3);
/** largest jump in slope between neighbouring points of the fitted curve (kinks make big jumps; smooth curves make small ones) */
export const slopeJump = (f: (x: number) => number) => {
  let m = 0, prev: number | null = null;
  for (let x = -3; x < 3; x += 0.02) { const s = (f(x + 0.01) - f(x)) / 0.01; if (prev !== null) m = Math.max(m, Math.abs(s - prev)); prev = s; }
  return m;
};

/* ================= 9. softmax temperature ================= */
export const CLASSES = ['cat', 'dog', 'fox', 'bird'];
export const LOGITS = [3.2, 1.1, 0.4, -0.5];
export const TEMPS = [0.25, 0.5, 1, 2, 4];
export const softmax = (z: number[], T = 1) => { const m = Math.max(...z), e = z.map((v) => Math.exp((v - m) / T)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
export const entropyBits = (p: number[]) => -p.reduce((s, v) => s + (v > 0 ? v * Math.log2(v) : 0), 0);
export const SOFT = TEMPS.map((T) => { const p = softmax(LOGITS, T); return { T, p, ent: entropyBits(p), top: Math.max(...p) }; });
export const soft = (T: number) => SOFT.find((s) => s.T === T)!;
export const BIG = [1000, 1001, 1002];
export const BIG_STABLE = softmax(BIG);
export const BIG_NAIVE = (() => { const e = BIG.map((v) => Math.exp(v)); const s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); })();
export const SIGMOID_OUT = LOGITS.map(sig); // independent sigmoids on the same logits: do not sum to 1
export const SIGMOID_SUM = SIGMOID_OUT.reduce((a, b) => a + b, 0);

/* ================= 10. gated feed-forward blocks ================= */
export type GluKey = 'glu' | 'reglu' | 'geglu' | 'swiglu';
export const GLU_KEYS: GluKey[] = ['glu', 'reglu', 'geglu', 'swiglu'];
export const GLU_INFO: Record<GluKey, { name: string; gate: (a: number) => number; gname: string; color: string }> = {
  glu: { name: 'GLU', gate: sig, gname: 'sigmoid', color: '#2563eb' },
  reglu: { name: 'ReGLU', gate: (a) => Math.max(0, a), gname: 'ReLU', color: '#dc2626' },
  geglu: { name: 'GeGLU', gate: (a) => a * Phi(a), gname: 'GELU', color: '#0d9488' },
  swiglu: { name: 'SwiGLU', gate: (a) => a * sig(a), gname: 'SiLU', color: '#16a34a' },
};
export const GLU_A = (x: number) => 1.4 * x + 0.3; // the gate branch  a = W1 x
export const GLU_V = (x: number) => 0.8 * x - 0.4; // the value branch v = W3 x
export const gluOut = (k: GluKey, x: number) => GLU_INFO[k].gate(GLU_A(x)) * GLU_V(x);
export const GLU_D = 512;
export const FFN_PLAIN = { hidden: 4 * GLU_D, params: 2 * GLU_D * 4 * GLU_D };
export const FFN_GATED = (() => { const h = Math.round((8 * GLU_D) / 3 / 64) * 64; return { hidden: h, params: 3 * GLU_D * h }; })();

/* ================= 11. choosing guide ================= */
export interface Choice { key: string; place: string; pick: ActKey | 'softmax' | 'swiglu' | 'linear'; avoid: ActKey | 'softmax'; why: string; fact: string }
export const CHOICES: Choice[] = [
  { key: 'cnn', place: 'CNN hidden layers', pick: 'relu', avoid: 'sigmoid', why: 'Slope is exactly 1 on active units, one comparison to compute.', fact: `10-layer gradient reaching layer 1: ReLU ${vanish('relu').g[0].toFixed(2)} vs sigmoid ${vanish('sigmoid').g[0].toExponential(1)}` },
  { key: 'tf', place: 'Transformer feed-forward', pick: 'swiglu', avoid: 'relu', why: 'A smooth gate, no dead zone; used by most current LLMs.', fact: `${FFN_GATED.params.toLocaleString('en-US')} params gated vs ${FFN_PLAIN.params.toLocaleString('en-US')} plain` },
  { key: 'bin', place: 'Binary output', pick: 'sigmoid', avoid: 'relu', why: 'Squashes one score into a probability between 0 and 1.', fact: `sigmoid(${LOGITS[0]}) = ${sig(LOGITS[0]).toFixed(2)}` },
  { key: 'multi', place: 'One of K classes', pick: 'softmax', avoid: 'sigmoid', why: 'Makes the K scores positive and sum to exactly 1.', fact: `softmax sums to 1; sigmoids on the same scores sum to ${SIGMOID_SUM.toFixed(2)}` },
  { key: 'reg', place: 'Regression output', pick: 'linear', avoid: 'sigmoid', why: 'Targets are unbounded, so leave the output unsquashed.', fact: 'a sigmoid output can never go above 1' },
  { key: 'gan', place: 'GAN discriminator / small nets that die', pick: 'leaky', avoid: 'relu', why: 'A small slope on the negative side keeps gradients alive.', fact: `after a big update ReLU keeps ${(deadAt(-6).flow.relu * 100).toFixed(1)}% of gradient, Leaky ${(deadAt(-6).flow.leaky * 100).toFixed(1)}%` },
];
