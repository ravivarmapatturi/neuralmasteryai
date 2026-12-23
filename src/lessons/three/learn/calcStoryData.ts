/**
 * Every number of the Calculus & Optimization lesson. One running example, computed exactly (no random data):
 * a tiny model  ŷ = w·x + b  fitted to four points (hours studied → exam score). Step 1 fits one weight w with b held at
 * its best value; later steps fit both. Also: the one-example computation graph used for backprop, the bumpy
 * 1-D loss, the saddle, the Taylor function, the constrained problems and the float32 gradient check.
 */
export const XS = [1, 2, 3, 4];
export const YS = [2.5, 3.0, 4.5, 5.5];
export const N = XS.length;
export const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
export const MX2 = mean(XS.map((x) => x * x)); // 7.5
export const MX = mean(XS); // 2.5

export const yhat = (w: number, b: number, x: number) => w * x + b;
export const mse = (w: number, b: number) => mean(XS.map((x, i) => (yhat(w, b, x) - YS[i]) ** 2));
export const gradWB = (w: number, b: number): [number, number] => [
  mean(XS.map((x, i) => 2 * x * (yhat(w, b, x) - YS[i]))), mean(XS.map((x, i) => 2 * (yhat(w, b, x) - YS[i]))),
];
/** Hessian of the MSE (constant: the loss is exactly quadratic in (w, b)) */
export const HESS: [[number, number], [number, number]] = [[2 * MX2, 2 * MX], [2 * MX, 2]];
const tr = HESS[0][0] + HESS[1][1], det = HESS[0][0] * HESS[1][1] - HESS[0][1] ** 2;
export const EIG = (() => {
  const d = Math.sqrt(tr * tr / 4 - det), l1 = tr / 2 + d, l2 = tr / 2 - d;
  const vec = (l: number): [number, number] => { const a = HESS[0][1], b = l - HESS[0][0]; const n = Math.hypot(a, b); return [a / n, b / n]; };
  return { l1, l2, v1: vec(l1), v2: vec(l2), cond: l1 / l2, maxLr: 2 / l1 };
})();
export const B_STAR = 1.25, W_STAR = 1.05;
export const L_STAR = mse(W_STAR, B_STAR);
/** one-weight view: b is frozen at its best value */
export const L1 = (w: number) => mse(w, B_STAR);
export const dL1 = (w: number) => gradWB(w, B_STAR)[0];
export const D2L1 = HESS[0][0];
export const W0 = 0;
export const START2: [number, number] = [0, 0];
export const GOOD = gradWB(...START2);

/* ---------- 1. secant -> tangent at w = 0 ---------- */
export const SECANT_H = [2, 1, 0.5, 0.1, 0.01];
export const secantSlope = (w0: number, h: number) => (L1(w0 + h) - L1(w0)) / h;
export const SECANT = SECANT_H.map((h) => ({ h, slope: secantSlope(W0, h) }));
export const SLOPE0 = dL1(W0);

/* ---------- 2. power rule: error square ---------- */
export const SQ_SIDE = 2.0;
export const SQ_DX = [0.8, 0.4, 0.1];
export const squareGrow = (dx: number) => ({ dx, strip: 2 * SQ_SIDE * dx, corner: dx * dx, total: (SQ_SIDE + dx) ** 2 - SQ_SIDE ** 2, rate: ((SQ_SIDE + dx) ** 2 - SQ_SIDE ** 2) / dx });

/* ---------- 3. sum rule: four per-example losses ---------- */
export const PER_EX = XS.map((x, i) => ({
  x, y: YS[i], loss: (w: number) => (yhat(w, B_STAR, x) - YS[i]) ** 2,
  slope: 2 * x * (yhat(W0, B_STAR, x) - YS[i]),
}));
export const SUM_SLOPE = PER_EX.reduce((s, p) => s + p.slope, 0);

/* ---------- 4. product rule ---------- */
export const PR = { u: 2.0, v: 1.5, du: 0.3, dv: 0.2 };
export const prodGrow = (k: number) => {
  const du = PR.du * k, dv = PR.dv * k;
  return { du, dv, strips: PR.v * du, stripV: PR.u * dv, corner: du * dv, total: (PR.u + du) * (PR.v + dv) - PR.u * PR.v };
};
export const PR_K = [1, 0.5, 0.1];

/* ---------- 5. chain rule through w -> ŷ -> e -> e² (example 4, start w = 0, b = 0) ---------- */
export const CH = (() => {
  const x = XS[3], y = YS[3], w = W0, b = 0;
  const yh = w * x + b, e = yh - y;
  return { x, y, w, b, yh, e, l: e * e, dyhdw: x, dedyh: 1, dldE: 2 * e, total: 2 * e * x };
})();
export const CH_DW = [0.1, 0.01];
export const chainNudge = (dw: number) => {
  const dyh = CH.dyhdw * dw, de = dyh, first = CH.dldE * de, exact = (CH.e + de) ** 2 - CH.e ** 2;
  return { dw, dyh, de, first, exact };
};

/* ---------- 6. computation graph (one example, both weights), forward then backward ---------- */
export const GRAPH = (() => {
  const x = XS[3], y = YS[3], w = W0, b = 0;
  const p = w * x, yh = p + b, e = yh - y, l = e * e;
  const gl = 1, ge = 2 * e, gyh = ge, gp = gyh, gb = gyh, gw = gp * x, gx = gp * w;
  return { x, y, w, b, p, yh, e, l, gl, ge, gyh, gp, gb, gw, gx };
})();
export const GRAPH_ALL = { gw: gradWB(0, 0)[0], gb: gradWB(0, 0)[1] };

/* ---------- 7. partial derivatives: slices of the loss surface at w = 0 ---------- */
export type Slice = 'b0' | 'b125' | 'w0';
export const SLICE_INFO: Record<Slice, { name: string; fixed: string; f: (t: number) => number; slope: number; at: number }> = {
  b0: { name: 'freeze b = 0', fixed: 'b = 0', f: (w) => mse(w, 0), slope: gradWB(0, 0)[0], at: 0 },
  b125: { name: 'freeze b = 1.25', fixed: 'b = 1.25', f: (w) => mse(w, 1.25), slope: gradWB(0, 1.25)[0], at: 0 },
  w0: { name: 'freeze w = 0', fixed: 'w = 0', f: (b) => mse(0, b), slope: gradWB(0, 0)[1], at: 0 },
};

/* ---------- 8. gradient field ---------- */
export const FIELD_BOX = { wr: [-0.4, 2.6] as [number, number], br: [-1.2, 3.8] as [number, number] };
export const FIELD_LEVELS = [0.2, 0.8, 2, 4, 7, 11, 16, 22, 30];
export const FIELD_PT: [number, number] = [0.5, 0.2];

/** marching squares: line segments of f(x,y) = level on a rectangle */
export function contourSegs(f: (x: number, y: number) => number, xr: [number, number], yr: [number, number], level: number, res = 90): [number, number][] {
  const out: [number, number][] = [];
  const xs = Array.from({ length: res + 1 }, (_, i) => xr[0] + ((xr[1] - xr[0]) * i) / res);
  const ys = Array.from({ length: res + 1 }, (_, j) => yr[0] + ((yr[1] - yr[0]) * j) / res);
  const v = ys.map((y) => xs.map((x) => f(x, y) - level));
  const lerpP = (x0: number, y0: number, v0: number, x1: number, y1: number, v1: number): [number, number] => {
    const t = v0 / (v0 - v1); return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
  };
  for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
    const c = [[xs[i], ys[j], v[j][i]], [xs[i + 1], ys[j], v[j][i + 1]], [xs[i + 1], ys[j + 1], v[j + 1][i + 1]], [xs[i], ys[j + 1], v[j + 1][i]]];
    const pts: [number, number][] = [];
    for (let k = 0; k < 4; k++) {
      const a = c[k], b = c[(k + 1) % 4];
      if ((a[2] < 0) !== (b[2] < 0)) pts.push(lerpP(a[0], a[1], a[2], b[0], b[1], b[2]));
    }
    if (pts.length === 2) out.push(pts[0], pts[1]);
    else if (pts.length === 4) { out.push(pts[0], pts[1], pts[2], pts[3]); }
  }
  return out;
}

/* ---------- 9/10. gradient descent: one weight, then two ---------- */
export const LR1 = [0.01, 0.06, 0.12, 0.14];
export const LR1_NAME: Record<number, string> = { 0.01: 'too small', 0.06: 'just right', 0.12: 'overshoots', 0.14: 'too big' };
export function gd1(lr: number, steps = 12, w0 = W0) {
  const path = [{ w: w0, l: L1(w0), g: dL1(w0) }];
  let w = w0;
  for (let k = 0; k < steps; k++) { w -= lr * dL1(w); path.push({ w, l: L1(w), g: dL1(w) }); }
  return path;
}
export const GD1 = Object.fromEntries(LR1.map((lr) => [lr, gd1(lr)])) as Record<number, ReturnType<typeof gd1>>;
export const LR2 = [0.02, 0.06, 0.1, 0.13];
export const LR2_NAME: Record<number, string> = { 0.02: 'small', 0.06: 'smooth', 0.1: 'zig-zag', 0.13: 'too big' };
export function gd2(lr: number, steps = 60, start = START2) {
  let [w, b] = start;
  const path = [{ w, b, l: mse(w, b) }];
  for (let k = 0; k < steps; k++) { const g = gradWB(w, b); w -= lr * g[0]; b -= lr * g[1]; path.push({ w, b, l: mse(w, b) }); }
  return path;
}
export const GD2 = Object.fromEntries(LR2.map((lr) => [lr, gd2(lr)])) as Record<number, ReturnType<typeof gd2>>;
export const STEPS2 = 60;

/* ---------- 11. convex vs bumpy ---------- */
export const BUMPY = (w: number) => 0.05 * w ** 4 - 0.5 * w * w + 0.4 * w + 2;
export const dBUMPY = (w: number) => 0.2 * w ** 3 - w + 0.4;
export const d2BUMPY = (w: number) => 0.6 * w * w - 1;
export const BUMPY_STARTS = [-3, 0.3, 0.5, 3];
export function bumpyRun(w0: number, lr = 0.1, steps = 60) {
  const path = [w0]; let w = w0;
  for (let k = 0; k < steps; k++) { w -= lr * dBUMPY(w); path.push(w); }
  return path;
}
export const BUMPY_RUNS = BUMPY_STARTS.map((w0) => { const path = bumpyRun(w0); return { w0, path, end: path[path.length - 1], loss: BUMPY(path[path.length - 1]) }; });
export const BUMPY_MIN = (() => { let best = -5, v = Infinity; for (let w = -5; w <= 5; w += 0.001) if (BUMPY(w) < v) { v = BUMPY(w); best = w; } return { w: best, v }; })();
/** chord test: a bowl lies below every chord; a bumpy curve does not */
export const CHORD = { bowl: [0.2, 2.4] as [number, number], bumpy: [-2.6, 2.4] as [number, number] };
export const chordGap = (f: (w: number) => number, a: number, b: number, t: number) => ((1 - t) * f(a) + t * f(b)) - f((1 - t) * a + t * b);
export const chordMinGap = (f: (w: number) => number, a: number, b: number) => { let m = Infinity; for (let t = 0; t <= 1; t += 0.01) m = Math.min(m, chordGap(f, a, b, t)); return m; };

/* ---------- 12. saddle ---------- */
export const SADDLE = (x: number, y: number) => 0.5 * (x * x - y * y);
export function saddleRun(y0: number, lr = 0.1, steps = 70) {
  let x = 1.5, y = y0; const path = [{ x, y, f: SADDLE(x, y) }];
  for (let k = 0; k < steps; k++) { x -= lr * x; y += lr * y; path.push({ x, y, f: SADDLE(x, y) }); if (Math.abs(y) > 1.9) break; }
  return path;
}
export const SADDLE_RUNS = { ridge: saddleRun(0), nudged: saddleRun(0.05) };

/* ---------- 13. curvature (1-D) ---------- */
export const CURV = [3, 15, 40];
export const curvLoss = (k: number) => (w: number) => 0.5 * k * (w - W_STAR) ** 2 + L_STAR;
export const CURV_A = 0, CURV_B = 0.5;
export const curvInfo = (k: number) => {
  const f = curvLoss(k), d = (w: number) => k * (w - W_STAR);
  return { k, f, sA: d(CURV_A), sB: d(CURV_B), change: d(CURV_B) - d(CURV_A), newtonStep: -d(CURV_A) / k, maxLr: 2 / k };
};

/* ---------- 14. Hessian / Newton in two weights ---------- */
export const NEWTON2 = (() => {
  const [gw, gb] = gradWB(...START2);
  const [[a, b], [c, d]] = HESS, D = a * d - b * c;
  const step: [number, number] = [-(d * gw - b * gb) / D, -(-c * gw + a * gb) / D];
  return { g: [gw, gb] as [number, number], step, landing: [START2[0] + step[0], START2[1] + step[1]] as [number, number] };
})();
export const GD_STEP_LR = 0.1;

/* ---------- 15. Taylor (the bumpy 1-D loss) ---------- */
export const TAY_A = [-2.2, 0.5, 2.0];
export const taylor = (a: number, order: 1 | 2) => (w: number) => BUMPY(a) + dBUMPY(a) * (w - a) + (order === 2 ? 0.5 * d2BUMPY(a) * (w - a) ** 2 : 0);
export const taylorTrust = (a: number, order: 1 | 2, tol = 0.15) => {
  const f = taylor(a, order); let lo = 0, hi = 0;
  while (a - lo > -5 && Math.abs(f(a - lo) - BUMPY(a - lo)) < tol) lo += 0.01;
  while (a + hi < 5 && Math.abs(f(a + hi) - BUMPY(a + hi)) < tol) hi += 0.01;
  return [a - lo, a + hi] as [number, number];
};
export const TAY_NEWTON = (a: number) => a - dBUMPY(a) / d2BUMPY(a);

/* ---------- 16. momentum and Adam on the two-weight loss ---------- */
export type Opt = 'gd' | 'momentum' | 'adam';
export const OPT_NAME: Record<Opt, string> = { gd: 'plain GD', momentum: 'momentum', adam: 'Adam' };
export const OPT_CFG = { gd: { lr: 0.1 }, momentum: { lr: 0.03, beta: 0.9 }, adam: { lr: 0.1, b1: 0.9, b2: 0.999 } };
export function runOpt(o: Opt, steps = 80) {
  let [w, b] = START2, vw = 0, vb = 0, mw = 0, mb = 0, sw = 0, sb = 0;
  const path = [{ w, b, l: mse(w, b) }];
  for (let k = 1; k <= steps; k++) {
    const [gw, gb] = gradWB(w, b);
    if (o === 'gd') { w -= OPT_CFG.gd.lr * gw; b -= OPT_CFG.gd.lr * gb; }
    else if (o === 'momentum') { const { lr, beta } = OPT_CFG.momentum; vw = beta * vw + gw; vb = beta * vb + gb; w -= lr * vw; b -= lr * vb; }
    else {
      const { lr, b1, b2 } = OPT_CFG.adam;
      mw = b1 * mw + (1 - b1) * gw; mb = b1 * mb + (1 - b1) * gb; sw = b2 * sw + (1 - b2) * gw * gw; sb = b2 * sb + (1 - b2) * gb * gb;
      const c1 = 1 - b1 ** k, c2 = 1 - b2 ** k;
      w -= (lr * mw) / c1 / (Math.sqrt(sw / c2) + 1e-8); b -= (lr * mb) / c1 / (Math.sqrt(sb / c2) + 1e-8);
    }
    path.push({ w, b, l: mse(w, b) });
  }
  return path;
}
export const OPTS = Object.fromEntries((['gd', 'momentum', 'adam'] as Opt[]).map((o) => [o, runOpt(o)])) as Record<Opt, ReturnType<typeof runOpt>>;
export const reached = (o: Opt, tol = 0.01) => OPTS[o].findIndex((p) => p.l - L_STAR < tol);

/* ---------- 17. constrained optimisation ---------- */
export type Constraint = 'circle' | 'line';
export const CONS = {
  circle: { name: 'weight budget  w² + b² = 1', g: (w: number, b: number) => w * w + b * b - 1, gradG: (w: number, b: number): [number, number] => [2 * w, 2 * b], pts: (t: number): [number, number] => [Math.cos(t), Math.sin(t)], tr: [0, 2 * Math.PI] as [number, number] },
  line: { name: 'tied weights  w + b = 1', g: (w: number, b: number) => w + b - 1, gradG: (): [number, number] => [1, 1], pts: (t: number): [number, number] => [t, 1 - t], tr: [-1.5, 3] as [number, number] },
};
export const CONS_SOL = (['circle', 'line'] as Constraint[]).reduce((acc, c) => {
  const C = CONS[c]; let best = C.tr[0], v = Infinity;
  const n = 200000;
  for (let i = 0; i <= n; i++) { const t = C.tr[0] + ((C.tr[1] - C.tr[0]) * i) / n; const p = C.pts(t); const l = mse(p[0], p[1]); if (l < v) { v = l; best = t; } }
  const [w, b] = C.pts(best), g = gradWB(w, b), gg = C.gradG(w, b);
  const lam = (g[0] * gg[0] + g[1] * gg[1]) / (gg[0] ** 2 + gg[1] ** 2);
  acc[c] = { w, b, loss: v, grad: g, gradG: gg, lambda: lam, resid: Math.hypot(g[0] - lam * gg[0], g[1] - lam * gg[1]) };
  return acc;
}, {} as Record<Constraint, { w: number; b: number; loss: number; grad: [number, number]; gradG: [number, number]; lambda: number; resid: number }>);

/* ---------- 18. gradient check in float32 ---------- */
const f32 = Math.fround;
export const NEURON = { x: 1.5, y: 0.8, w: 0.7 };
export const neuronLoss = (w: number) => (Math.tanh(w * NEURON.x) - NEURON.y) ** 2;
export const neuronGrad = (w: number) => { const t = Math.tanh(w * NEURON.x); return 2 * (t - NEURON.y) * NEURON.x * (1 - t * t); };
/** float32 evaluation: every operation rounded like a 32-bit float */
const neuronLoss32 = (w: number) => { const t = f32(Math.tanh(f32(f32(w) * f32(NEURON.x)))); const e = f32(t - f32(NEURON.y)); return f32(e * e); };
export const CHECK_H = Array.from({ length: 13 }, (_, i) => 10 ** (-1 - 0.5 * i)); // 1e-1 .. 1e-7
export const CHECK = CHECK_H.map((h) => {
  const w = NEURON.w, g = neuronGrad(w);
  const fwd = (neuronLoss32(f32(w + h)) - neuronLoss32(w)) / h;
  const cen = (neuronLoss32(f32(w + h)) - neuronLoss32(f32(w - h))) / (2 * h);
  return { h, fwd, cen, errF: Math.abs(fwd - g) / Math.abs(g), errC: Math.abs(cen - g) / Math.abs(g) };
});
export const CHECK_BEST = {
  fwd: CHECK.reduce((a, c) => (c.errF < a.errF ? c : a)),
  cen: CHECK.reduce((a, c) => (c.errC < a.errC ? c : a)),
};
export const CHECK_ROWS = (() => {
  const h = 1e-3, g = gradWB(...START2);
  const num = [(mse(h, 0) - mse(-h, 0)) / (2 * h), (mse(0, h) - mse(0, -h)) / (2 * h)];
  return [{ name: '∂L/∂w', a: g[0], n: num[0] }, { name: '∂L/∂b', a: g[1], n: num[1] }];
})();
