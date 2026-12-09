/**
 * Pure maths for the ml1 companion lessons (supervised learning ... model evaluation).
 * Every number a lesson quotes is computed here on a small seeded toy dataset; no JSX, so it runs under plain node.
 */
export type Pt = { x: number; y: number; c: number };
export type V = number[];

/* ---------- random + small linear algebra ---------- */
export const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const gauss = (r: () => number) => () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());
export const mean = (a: V) => a.reduce((s, v) => s + v, 0) / a.length;
export const sig = (z: number) => 1 / (1 + Math.exp(-z));
export function solve(A: number[][], b: V): V {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
/** ridge normal equations (X^T X + lam I) w = X^T y; column 0 (bias) is not penalised when skip0 */
export function ridgeFit(X: number[][], y: V, lam: number, skip0 = true): V {
  const p = X[0].length;
  const A = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0) + (i === j && !(skip0 && i === 0) ? lam : 0)));
  const b = Array.from({ length: p }, (_, i) => X.reduce((s, r, k) => s + r[i] * y[k], 0));
  return solve(A, b);
}
const dot = (a: V, b: V) => a.reduce((s, v, i) => s + v * b[i], 0);

/* ---------- shared 2-D two-class toy (wavy boundary, 10% label noise) ---------- */
export function wavy(n: number, seed: number): Pt[] {
  const r = rng(seed);
  return Array.from({ length: n }, () => {
    const x = r() * 6 - 3, y = r() * 4 - 2;
    let c = y > 0.9 * Math.sin(1.3 * x) ? 1 : 0;
    if (r() < 0.1) c = 1 - c;
    return { x, y, c };
  });
}
export const TRAIN2 = wavy(80, 21), TEST2 = wavy(600, 99);
export const acc = (pred: (x: number, y: number) => number, pts: Pt[]) => pts.filter((p) => (pred(p.x, p.y) >= 0.5 ? 1 : 0) === p.c).length / pts.length;

/* ======================= 1. supervised learning ======================= */
export const SKEW = [1, 1.5, 2, 2, 2.5, 3, 3.5, 4, 12];
export function bestConstant(loss: 'sq' | 'abs') {
  let best = { c: 0, L: Infinity };
  const curve: [number, number][] = [];
  for (let c = 0; c <= 12.0001; c += 0.05) {
    const L = mean(SKEW.map((v) => (loss === 'sq' ? (v - c) ** 2 : Math.abs(v - c))));
    curve.push([c, L]);
    if (L < best.L) best = { c, L };
  }
  return { ...best, curve };
}
const f1 = (x: number) => Math.sin(1.6 * x) + 0.5 * x;
function sample1(n: number, seed: number, lo = 0, hi = 3) { const r = rng(seed), g = gauss(rng(seed + 1)); return Array.from({ length: n }, () => { const x = lo + r() * (hi - lo); return { x, y: f1(x) + 0.15 * g() }; }); }
export const S1 = sample1(24, 5), S1_TEST = sample1(300, 77), S1_FAR = sample1(200, 78, 3, 4.5);
export const truth1 = f1;
export type Model1 = (x: number) => number;
export function fitFamily(kind: 'linear' | 'knn' | 'tree'): Model1 {
  if (kind === 'linear') { const w = ridgeFit(S1.map((p) => [1, p.x]), S1.map((p) => p.y), 0); return (x) => w[0] + w[1] * x; }
  if (kind === 'knn') return (x) => mean([...S1].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).slice(0, 4).map((p) => p.y));
  return regTree1(S1.map((p) => p.x), S1.map((p) => p.y), 3);
}
export const mse = (m: Model1, pts: { x: number; y: number }[]) => mean(pts.map((p) => (m(p.x) - p.y) ** 2));
export const FAMILY = (['linear', 'knn', 'tree'] as const).map((k) => { const m = fitFamily(k); return { k, m, train: mse(m, S1), test: mse(m, S1_TEST), far: mse(m, S1_FAR) }; });

/** depth-limited 1-D regression tree (also used by boosting) */
export function regTree1(xs: V, ys: V, depth: number, minLeaf = 2): Model1 {
  const m = mean(ys);
  if (depth === 0 || xs.length < 2 * minLeaf) return () => m;
  const idx = xs.map((_, i) => i).sort((a, b) => xs[a] - xs[b]);
  let best = { sse: Infinity, t: 0 };
  for (let k = minLeaf; k <= idx.length - minLeaf; k++) {
    const L = idx.slice(0, k).map((i) => ys[i]), R = idx.slice(k).map((i) => ys[i]);
    const ml = mean(L), mr = mean(R);
    const sse = L.reduce((s, v) => s + (v - ml) ** 2, 0) + R.reduce((s, v) => s + (v - mr) ** 2, 0);
    if (sse < best.sse && xs[idx[k - 1]] < xs[idx[k]]) best = { sse, t: (xs[idx[k - 1]] + xs[idx[k]]) / 2 };
  }
  if (best.sse === Infinity) return () => m;
  const li = xs.map((_, i) => i).filter((i) => xs[i] < best.t), ri = xs.map((_, i) => i).filter((i) => xs[i] >= best.t);
  const l = regTree1(li.map((i) => xs[i]), li.map((i) => ys[i]), depth - 1, minLeaf), r = regTree1(ri.map((i) => xs[i]), ri.map((i) => ys[i]), depth - 1, minLeaf);
  return (x) => (x < best.t ? l(x) : r(x));
}

/* ======================= 2. linear regression ======================= */
export const LR = (() => { const r = rng(3), g = gauss(rng(4)); return Array.from({ length: 20 }, () => { const x = r() * 4; return { x, y: 1 + 0.8 * x + 0.4 * g() }; }); })();
export const lrCost = (b: number, w: number) => mean(LR.map((p) => (b + w * p.x - p.y) ** 2)) / 2;
export const LR_CLOSED = ridgeFit(LR.map((p) => [1, p.x]), LR.map((p) => p.y), 0);
export function lrGD(lr: number, steps = 400) {
  let b = 0, w = 0;
  const out = [{ b, w, J: lrCost(b, w) }];
  for (let t = 1; t <= steps; t++) {
    const e = LR.map((p) => b + w * p.x - p.y);
    b -= lr * mean(e); w -= lr * mean(e.map((v, i) => v * LR[i].x));
    out.push({ b, w, J: lrCost(b, w) });
  }
  return out;
}

/* ======================= 3. ridge (degree-9 polynomial, Bishop's toy) ======================= */
const fsin = (x: number) => Math.sin(2 * Math.PI * x);
export const RD = (() => { const g = gauss(rng(8)); return Array.from({ length: 12 }, (_, i) => { const x = i / 11; return { x, y: fsin(x) + 0.25 * g() }; }); })();
export const RD_TEST = (() => { const r = rng(13), g = gauss(rng(14)); return Array.from({ length: 200 }, () => { const x = r(); return { x, y: fsin(x) + 0.25 * g() }; }); })();
export const truthR = fsin;
export const poly = (x: number, d = 9) => Array.from({ length: d + 1 }, (_, k) => (2 * x - 1) ** k);
export function ridgePoly(lam: number) {
  const w = ridgeFit(RD.map((p) => poly(p.x)), RD.map((p) => p.y), lam);
  const m = (x: number) => dot(w, poly(x));
  return { w, m, train: Math.sqrt(mse(m, RD)), test: Math.sqrt(mse(m, RD_TEST)), norm: Math.sqrt(w.slice(1).reduce((s, v) => s + v * v, 0)) };
}
export const RIDGE_LAMS = [1e-9, 1e-4, 1e-2, 1];
export const RIDGE_SWEEP = Array.from({ length: 41 }, (_, i) => { const l10 = -9 + i * 0.25; const f = ridgePoly(10 ** l10); return { l10, train: f.train, test: f.test }; });
export const RIDGE_BEST = RIDGE_SWEEP.reduce((a, b) => (b.test < a.test ? b : a));

/* ======================= 4+5. lasso / elastic net (coordinate descent, sklearn scaling) ======================= */
export const soft = (z: number, l: number) => Math.sign(z) * Math.max(0, Math.abs(z) - l);
export function makeReg(seed: number, coef: V, corr = false) {
  const g = gauss(rng(seed)), n = 60;
  const X = Array.from({ length: n }, () => { const r = coef.map(() => g()); if (corr) r[1] = r[0] + 0.1 * g(); return r; });
  const y = X.map((r) => dot(r, coef) + 0.8 * g());
  const my = mean(y);
  const mx = coef.map((_, j) => mean(X.map((r) => r[j])));
  return { X: X.map((r) => r.map((v, j) => v - mx[j])), y: y.map((v) => v - my) };
}
/** minimises (1/2n)||y - Xw||^2 + lam*alpha*|w|_1 + lam*(1-alpha)/2*|w|^2; returns weights after each full sweep */
export function enetCD(X: number[][], y: V, lam: number, alpha: number, sweeps = 200, w0?: V) {
  const n = y.length, p = X[0].length;
  const w = w0 ? [...w0] : new Array(p).fill(0);
  const a = Array.from({ length: p }, (_, j) => X.reduce((s, r) => s + r[j] * r[j], 0) / n);
  const hist: V[] = [[...w]];
  for (let s = 0; s < sweeps; s++) {
    for (let j = 0; j < p; j++) {
      const z = X.reduce((acc, r, i) => acc + r[j] * (y[i] - dot(r, w) + r[j] * w[j]), 0) / n;
      w[j] = soft(z, lam * alpha) / (a[j] + lam * (1 - alpha));
    }
    hist.push([...w]);
  }
  return hist;
}
export const LASSO_COEF = [3, -2, 1.5, 0, 0, 0];
export const LS = makeReg(31, LASSO_COEF);
export const LASSO_LMAX = Math.max(...LASSO_COEF.map((_, j) => Math.abs(LS.X.reduce((s, r, i) => s + r[j] * LS.y[i], 0)) / LS.y.length));
export const LASSO_PATH = (() => {
  const out: { lam: number; w: V }[] = [];
  let w: V | undefined;
  for (let i = 0; i <= 60; i++) { const lam = LASSO_LMAX * 10 ** (-2.5 * i / 60); w = enetCD(LS.X, LS.y, lam, 1, 100, w).at(-1)!; out.push({ lam, w }); }
  return out;
})();
export const enterLam = (j: number) => LASSO_PATH.find((s) => Math.abs(s.w[j]) > 1e-9)?.lam ?? 0;
export const EN = makeReg(41, [2, 2, 0, 0], true);
export const EN_CORR = (() => { const a = EN.X.map((r) => r[0]), b = EN.X.map((r) => r[1]); return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b)); })();
export const EN_LAM = 0.3;
export const EN_FITS = [{ name: 'lasso (α = 1)', alpha: 1 }, { name: 'elastic net (α = 0.5)', alpha: 0.5 }, { name: 'ridge (α = 0)', alpha: 0 }].map((m) => ({ ...m, hist: enetCD(EN.X, EN.y, EN_LAM, m.alpha, 300) }));

/* ======================= 6. logistic regression ======================= */
export const LG: Pt[] = (() => { const g = gauss(rng(17)); return Array.from({ length: 40 }, (_, i) => { const c = i < 20 ? 0 : 1; return { x: (c ? 0.9 : -0.9) + 0.9 * g(), y: (c ? 0.6 : -0.5) + 0.9 * g(), c }; }); })();
export const logLoss = (w: V) => mean(LG.map((p) => { const q = sig(w[0] + w[1] * p.x + w[2] * p.y); return -(p.c * Math.log(q) + (1 - p.c) * Math.log(1 - q)); }));
export function logGD(lr = 0.5, steps = 300) {
  let w = [0, 0, 0];
  const out = [{ w: [...w], L: logLoss(w) }];
  for (let t = 1; t <= steps; t++) {
    const e = LG.map((p) => sig(w[0] + w[1] * p.x + w[2] * p.y) - p.c);
    w = [w[0] - lr * mean(e), w[1] - lr * mean(e.map((v, i) => v * LG[i].x)), w[2] - lr * mean(e.map((v, i) => v * LG[i].y))];
    out.push({ w: [...w], L: logLoss(w) });
  }
  return out;
}
export const LOG_HIST = logGD();
export const LOG_W = LOG_HIST.at(-1)!.w;
export const LOG_ACC = LG.filter((p) => (sig(LOG_W[0] + LOG_W[1] * p.x + LOG_W[2] * p.y) >= 0.5 ? 1 : 0) === p.c).length / LG.length;

/* ======================= 7. SGD (2 weights, loss surface) ======================= */
export function sgdData(scale: number) {
  const g = gauss(rng(23));
  return Array.from({ length: 50 }, () => { const a = g(), b = g(); return { a, b: b * scale, y: 1.5 * a + 1.0 * b + 0.3 * g() }; });
}
export const sgdLoss = (D: ReturnType<typeof sgdData>, w1: number, w2: number) => mean(D.map((p) => (w1 * p.a + w2 * p.b - p.y) ** 2)) / 2;
export const sgdOpt = (D: ReturnType<typeof sgdData>) => ridgeFit(D.map((p) => [p.a, p.b]), D.map((p) => p.y), 0, false);
export function runSGD(D: ReturnType<typeof sgdData>, mode: 'full' | 'const' | 'decay', lr: number, epochs = 6) {
  let w = [-1, -1.5];
  const path = [[...w]];
  const r = rng(51);
  let t = 0;
  for (let ep = 0; ep < epochs; ep++) {
    if (mode === 'full') {
      const e = D.map((p) => w[0] * p.a + w[1] * p.b - p.y);
      w = [w[0] - lr * mean(e.map((v, i) => v * D[i].a)), w[1] - lr * mean(e.map((v, i) => v * D[i].b))];
      path.push([...w]); continue;
    }
    for (let k = 0; k < D.length; k++) {
      const p = D[Math.floor(r() * D.length)];
      const eta = mode === 'const' ? lr : lr / (1 + 0.05 * t++);
      const e = w[0] * p.a + w[1] * p.b - p.y;
      w = [w[0] - eta * e * p.a, w[1] - eta * e * p.b];
      path.push([...w]);
    }
  }
  return path;
}
/** full-batch GD steps until loss is within 1% of optimum excess, with the largest stable-ish step 1.9/λmax */
export function gdStepsToConverge(scale: number) {
  const D = sgdData(scale);
  const h11 = mean(D.map((p) => p.a * p.a)), h22 = mean(D.map((p) => p.b * p.b)), h12 = mean(D.map((p) => p.a * p.b));
  const tr = h11 + h22, det = h11 * h22 - h12 * h12;
  const lmax = tr / 2 + Math.sqrt(tr * tr / 4 - det), lmin = tr / 2 - Math.sqrt(tr * tr / 4 - det);
  const lr = 1 / lmax;
  const o = sgdOpt(D), Lo = sgdLoss(D, o[0], o[1]);
  let w = [-1, -1.5], k = 0;
  const L0 = sgdLoss(D, w[0], w[1]) - Lo;
  while (sgdLoss(D, w[0], w[1]) - Lo > 1e-4 * L0 && k < 100000) {
    const e = D.map((p) => w[0] * p.a + w[1] * p.b - p.y);
    w = [w[0] - lr * mean(e.map((v, i) => v * D[i].a)), w[1] - lr * mean(e.map((v, i) => v * D[i].b))];
    k++;
  }
  return { steps: k, cond: lmax / lmin, lr };
}

/* ======================= 8. kNN ======================= */
export function knnPredict(k: number, pts = TRAIN2) {
  return (x: number, y: number) => mean([...pts].map((p) => ({ d: (p.x - x) ** 2 + (p.y - y) ** 2, c: p.c })).sort((a, b) => a.d - b.d).slice(0, k).map((p) => p.c));
}
export const KNN_KS = [1, 5, 15, 45];
export const KNN_RES = KNN_KS.map((k) => { const f = knnPredict(k); return { k, train: acc(f, TRAIN2), test: acc(f, TEST2) }; });
export const CURSE = [2, 10, 100, 1000].map((d) => {
  const r = rng(61 + d);
  const P = Array.from({ length: 300 }, () => Array.from({ length: d }, r));
  let s = 0;
  for (let q = 0; q < 5; q++) {
    const Q = Array.from({ length: d }, r);
    const ds = P.map((p) => Math.sqrt(p.reduce((a, v, i) => a + (v - Q[i]) ** 2, 0)));
    s += (Math.max(...ds) - Math.min(...ds)) / Math.min(...ds);
  }
  return { d, contrast: s / 5 };
});

/* ======================= 9+10. classification trees, forests ======================= */
export const gini = (c: V) => { if (!c.length) return 0; const p = mean(c); return 2 * p * (1 - p); };
export type TNode = { leaf: boolean; p: number; n: number; f?: 0 | 1; t?: number; l?: TNode; r?: TNode };
const fx = (p: Pt, f: 0 | 1) => (f === 0 ? p.x : p.y);
export function splitScan(pts: Pt[], f: 0 | 1) {
  const s = [...pts].sort((a, b) => fx(a, f) - fx(b, f));
  const out: { t: number; imp: number }[] = [];
  for (let k = 1; k < s.length; k++) {
    if (fx(s[k - 1], f) === fx(s[k], f)) continue;
    const L = s.slice(0, k).map((p) => p.c), R = s.slice(k).map((p) => p.c);
    out.push({ t: (fx(s[k - 1], f) + fx(s[k], f)) / 2, imp: (L.length * gini(L) + R.length * gini(R)) / s.length });
  }
  return out;
}
export function growTree(pts: Pt[], depth: number, feats: () => (0 | 1)[] = () => [0, 1]): TNode {
  const p = mean(pts.map((q) => q.c));
  if (depth === 0 || pts.length < 2 || p === 0 || p === 1) return { leaf: true, p, n: pts.length };
  let best: { f: 0 | 1; t: number; imp: number } | null = null;
  for (const f of feats()) for (const s of splitScan(pts, f)) if (!best || s.imp < best.imp - 1e-12) best = { f, ...s };
  if (!best || best.imp >= gini(pts.map((q) => q.c)) - 1e-12) return { leaf: true, p, n: pts.length };
  const b = best;
  return { leaf: false, p, n: pts.length, f: b.f, t: b.t, l: growTree(pts.filter((q) => fx(q, b.f) < b.t), depth - 1, feats), r: growTree(pts.filter((q) => fx(q, b.f) >= b.t), depth - 1, feats) };
}
export const treePredict = (n: TNode) => (x: number, y: number): number => { let c = n; while (!c.leaf) c = (c.f === 0 ? x : y) < c.t! ? c.l! : c.r!; return c.p; };
export const leaves = (n: TNode): number => (n.leaf ? 1 : leaves(n.l!) + leaves(n.r!));
export const ROOT_SCAN = [splitScan(TRAIN2, 0), splitScan(TRAIN2, 1)];
export const ROOT_GINI = gini(TRAIN2.map((p) => p.c));
export const TREE_DEPTHS = [1, 2, 4, 12];
export const TREES = TREE_DEPTHS.map((d) => { const n = growTree(TRAIN2, d); const f = treePredict(n); return { d, n, leaves: leaves(n), train: acc(f, TRAIN2), test: acc(f, TEST2) }; });

export function forest(B: number, seed = 71) {
  const r = rng(seed);
  const trees: { f: (x: number, y: number) => number; oob: Set<number> }[] = [];
  for (let b = 0; b < B; b++) {
    const idx = TRAIN2.map(() => Math.floor(r() * TRAIN2.length));
    const inb = new Set(idx);
    const n = growTree(idx.map((i) => TRAIN2[i]), 50, () => [r() < 0.5 ? 0 : 1]);
    trees.push({ f: treePredict(n), oob: new Set(TRAIN2.map((_, i) => i).filter((i) => !inb.has(i))) });
  }
  const vote = (x: number, y: number) => mean(trees.map((t) => (t.f(x, y) >= 0.5 ? 1 : 0)));
  let ok = 0, cnt = 0;
  TRAIN2.forEach((p, i) => { const ts = trees.filter((t) => t.oob.has(i)); if (!ts.length) return; cnt++; if ((mean(ts.map((t) => (t.f(p.x, p.y) >= 0.5 ? 1 : 0))) >= 0.5 ? 1 : 0) === p.c) ok++; });
  return { vote, test: acc(vote, TEST2), single: acc(trees[0].f, TEST2), oobAcc: cnt ? ok / cnt : 0, oobFrac: mean(trees.map((t) => t.oob.size / TRAIN2.length)) };
}
export const FOREST_BS = [1, 10, 100];
export const FORESTS = FOREST_BS.map((B) => ({ B, ...forest(B) }));
export const avgVar = (rho: number, B: number) => rho + (1 - rho) / B;

/* ======================= 11. boosting ======================= */
export const BT = (() => { const g = gauss(rng(91)); return Array.from({ length: 40 }, (_, i) => { const x = (i + 0.5) / 40; return { x, y: fsin(x) + 0.2 * g() }; }); })();
export const BT_TEST = (() => { const r = rng(92), g = gauss(rng(93)); return Array.from({ length: 300 }, () => { const x = r(); return { x, y: fsin(x) + 0.2 * g() }; }); })();
export function gradBoost(lr: number, M = 100) {
  const F0 = mean(BT.map((p) => p.y));
  const stumps: Model1[] = [];
  const pred = (x: number, m: number) => F0 + lr * stumps.slice(0, m).reduce((s, h) => s + h(x), 0);
  const hist: { m: number; train: number; test: number }[] = [];
  for (let m = 0; m <= M; m++) {
    hist.push({ m, train: mse((x) => pred(x, m), BT), test: mse((x) => pred(x, m), BT_TEST) });
    if (m === M) break;
    const res = BT.map((p) => p.y - pred(p.x, m));
    stumps.push(regTree1(BT.map((p) => p.x), res, 1, 1));
  }
  return { pred, hist };
}
export const GB_LRS = [1, 0.3, 0.1];
export const GBS = GB_LRS.map((lr) => ({ lr, ...gradBoost(lr) }));
export function adaboost(T = 20) {
  const n = TRAIN2.length;
  let w = new Array(n).fill(1 / n);
  const hs: { f: 0 | 1; t: number; s: number; a: number }[] = [];
  const hist: { w: V; err: number; a: number; trainErr: number }[] = [];
  for (let k = 0; k < T; k++) {
    let best = { f: 0 as 0 | 1, t: 0, s: 1, err: Infinity };
    for (const f of [0, 1] as const) for (const p of TRAIN2) for (const s of [1, -1]) {
      const t = fx(p, f);
      const err = TRAIN2.reduce((acc, q, i) => acc + (((fx(q, f) >= t ? 1 : -1) * s) !== (q.c ? 1 : -1) ? w[i] : 0), 0);
      if (err < best.err) best = { f, t, s, err };
    }
    const a = 0.5 * Math.log((1 - best.err) / best.err);
    hs.push({ ...best, a });
    w = w.map((wi, i) => wi * Math.exp(-a * (TRAIN2[i].c ? 1 : -1) * (fx(TRAIN2[i], best.f) >= best.t ? 1 : -1) * best.s));
    const Z = w.reduce((s, v) => s + v, 0); w = w.map((v) => v / Z);
    const F = (x: number, y: number) => hs.reduce((s, h) => s + h.a * h.s * ((h.f === 0 ? x : y) >= h.t ? 1 : -1), 0);
    hist.push({ w: [...w], err: best.err, a, trainErr: 1 - acc((x, y) => (F(x, y) > 0 ? 1 : 0), TRAIN2) });
  }
  const F = (x: number, y: number) => hs.reduce((s, h) => s + h.a * h.s * ((h.f === 0 ? x : y) >= h.t ? 1 : -1), 0);
  return { hs, hist, F, test: acc((x, y) => (F(x, y) > 0 ? 1 : 0), TEST2) };
}
export const ADA = adaboost();

/* ======================= 12. XGBoost / LightGBM / CatBoost ======================= */
export const XG = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((x, i) => ({ x, y: [1.0, 1.2, 0.8, 1.1, 3.0, 3.3, 2.9, 3.4, 3.1, 6.0][i] }));
export const XG_BASE = 0.5;
export function xgSplits(lam: number, gamma = 0) {
  const g = XG.map((p) => XG_BASE - p.y), h = XG.map(() => 1);
  const G = g.reduce((a, b) => a + b, 0), H = h.length;
  const score = (G: number, H: number) => (G * G) / (H + lam);
  return XG.slice(0, -1).map((p, k) => {
    const GL = g.slice(0, k + 1).reduce((a, b) => a + b, 0), HL = k + 1;
    const gain = 0.5 * (score(GL, HL) + score(G - GL, H - HL) - score(G, H)) - gamma;
    return { t: p.x + 0.5, gain, wL: -GL / (HL + lam), wR: -(G - GL) / (H - HL + lam) };
  });
}
export const XG_LAMS = [0, 1, 10];
export const HB = (() => { const r = rng(111), g = gauss(rng(112)); return Array.from({ length: 400 }, () => { const x = r() * 10; return { x, y: (x > 6.3 ? 2 : 0) + 0.5 * g() }; }); })();
export function bestSplitBins(bins: number) {
  const ys = HB.map((p) => p.y), my = mean(ys);
  const tot = ys.reduce((s, v) => s + (v - my) ** 2, 0);
  const cands = bins === 0 ? [...new Set(HB.map((p) => p.x))].sort((a, b) => a - b).slice(1) : Array.from({ length: bins - 1 }, (_, i) => ((i + 1) * 10) / bins);
  let best = { t: 0, red: -1 };
  for (const t of cands) {
    const L = HB.filter((p) => p.x < t).map((p) => p.y), R = HB.filter((p) => p.x >= t).map((p) => p.y);
    if (!L.length || !R.length) continue;
    const ml = mean(L), mr = mean(R);
    const red = tot - L.reduce((s, v) => s + (v - ml) ** 2, 0) - R.reduce((s, v) => s + (v - mr) ** 2, 0);
    if (red > best.red) best = { t, red };
  }
  return { ...best, cands: cands.length, frac: best.red / tot };
}
export const HIST_BINS = [0, 64, 16, 4];
export const HIST_RES = HIST_BINS.map((b) => ({ b, ...bestSplitBins(b) }));
/** random categorical feature (unrelated to y, many rare categories): greedy vs ordered target statistics */
export const CAT = (() => {
  const r = rng(121);
  const mk = (n: number) => Array.from({ length: n }, () => ({ cat: Math.floor(r() * 150), y: r() < 0.3 ? 1 : 0 }));
  const train = mk(300), test = mk(2000);
  const prior = mean(train.map((p) => p.y)), a = 1;
  const greedy = train.map((p) => { const s = train.filter((q) => q.cat === p.cat); return (s.reduce((t, q) => t + q.y, 0) + a * prior) / (s.length + a); });
  const ordered = train.map((p, i) => { const s = train.slice(0, i).filter((q) => q.cat === p.cat); return (s.reduce((t, q) => t + q.y, 0) + a * prior) / (s.length + a); });
  const testEnc = test.map((p) => { const s = train.filter((q) => q.cat === p.cat); return (s.reduce((t, q) => t + q.y, 0) + a * prior) / (s.length + a); });
  const corr = (u: V, v: V) => { const mu = mean(u), mv = mean(v); const c = u.reduce((s, x, i) => s + (x - mu) * (v[i] - mv), 0); return c / Math.sqrt(u.reduce((s, x) => s + (x - mu) ** 2, 0) * v.reduce((s, x) => s + (x - mv) ** 2, 0)); };
  return { train, greedy, ordered, greedyCorr: corr(greedy, train.map((p) => p.y)), orderedCorr: corr(ordered, train.map((p) => p.y)), testCorr: corr(testEnc, test.map((p) => p.y)) };
})();

/* ======================= 13. SVM (dual coordinate descent, bias as an extra constant feature) ======================= */
export const SV: Pt[] = (() => { const g = gauss(rng(131)); const pts = Array.from({ length: 24 }, (_, i) => { const c = i < 12 ? 0 : 1; return { x: (c ? 1.3 : -1.3) + 0.7 * g(), y: (c ? 0.5 : -0.4) + 0.7 * g(), c }; }); pts.push({ x: 0.9, y: 0.2, c: 0 }); return pts; })();
export function linSVM(pts: { f: V; c: number }[], C: number, iters = 3000) {
  const n = pts.length, d = pts[0].f.length + 1;
  const X = pts.map((p) => [...p.f, 1]), yy = pts.map((p) => (p.c ? 1 : -1));
  const alpha = new Array(n).fill(0), w = new Array(d).fill(0);
  const Q = X.map((x) => dot(x, x));
  for (let it = 0; it < iters; it++) for (let i = 0; i < n; i++) {
    const G = yy[i] * dot(w, X[i]) - 1;
    const old = alpha[i];
    alpha[i] = Math.min(C, Math.max(0, old - G / Q[i]));
    const dl = (alpha[i] - old) * yy[i];
    if (dl) for (let k = 0; k < d; k++) w[k] += dl * X[i][k];
  }
  const margins = X.map((x, i) => yy[i] * dot(w, x));
  return { w, alpha, sv: alpha.map((a, i) => (a > 1e-6 ? i : -1)).filter((i) => i >= 0), width: 2 / Math.hypot(...w.slice(0, -1)), margins, errors: margins.filter((m) => m < 0).length };
}
export const SVM_CS = [0.05, 1, 100];
export const SVMS = SVM_CS.map((C) => ({ C, ...linSVM(SV.map((p) => ({ f: [p.x, p.y], c: p.c })), C) }));
export const RING = Array.from({ length: 16 }, (_, i) => { const x = -3 + (i * 6) / 15; return { x, c: Math.abs(x) < 1.3 ? 1 : 0 }; });
export const LIFT = linSVM(RING.map((p) => ({ f: [p.x, p.x * p.x / 3], c: p.c })), 100);

/* ======================= 14. NB / LDA / QDA ======================= */
type Cov = [number, number, number];
const GA = { m: [-0.9, 0], L: [[0.8, 0], [0.6, 0.45]] }, GB = { m: [0.9, 0.4], L: [[0.6, 0], [-0.25, 1.1]] };
function draw(n: number, seed: number) {
  const g = gauss(rng(seed));
  return Array.from({ length: n * 2 }, (_, i) => { const G = i < n ? GA : GB; const a = g(), b = g(); return { x: G.m[0] + G.L[0][0] * a, y: G.m[1] + G.L[1][0] * a + G.L[1][1] * b, c: i < n ? 0 : 1 }; });
}
export const GD_TRAIN = draw(40, 141), GD_TEST = draw(500, 142);
const stats = (pts: Pt[]) => { const mx = mean(pts.map((p) => p.x)), my = mean(pts.map((p) => p.y)); const n = pts.length - 1; return { m: [mx, my], S: [pts.reduce((s, p) => s + (p.x - mx) ** 2, 0) / n, pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / n, pts.reduce((s, p) => s + (p.y - my) ** 2, 0) / n] as Cov }; };
const logN = (x: number, y: number, m: V, S: Cov) => { const det = S[0] * S[2] - S[1] * S[1]; const dx = x - m[0], dy = y - m[1]; return -0.5 * ((S[2] * dx * dx - 2 * S[1] * dx * dy + S[0] * dy * dy) / det) - 0.5 * Math.log(det); };
export type GenKind = 'naive Bayes' | 'LDA' | 'QDA';
export function genModel(kind: GenKind) {
  const A = stats(GD_TRAIN.filter((p) => !p.c)), B = stats(GD_TRAIN.filter((p) => p.c));
  let SA = A.S, SB = B.S;
  if (kind === 'naive Bayes') { SA = [SA[0], 0, SA[2]]; SB = [SB[0], 0, SB[2]]; }
  if (kind === 'LDA') { const P: Cov = [(SA[0] + SB[0]) / 2, (SA[1] + SB[1]) / 2, (SA[2] + SB[2]) / 2]; SA = P; SB = P; }
  const f = (x: number, y: number) => sig(logN(x, y, B.m, SB) - logN(x, y, A.m, SA));
  return { f, train: acc(f, GD_TRAIN), test: acc(f, GD_TEST) };
}
export const GEN_KINDS: GenKind[] = ['naive Bayes', 'LDA', 'QDA'];
export const GENS = GEN_KINDS.map((k) => ({ k, ...genModel(k) }));
export const genParams = (kind: GenKind, d: number, K = 2) => (kind === 'naive Bayes' ? 2 * K * d : kind === 'LDA' ? K * d + (d * (d + 1)) / 2 : K * (d + (d * (d + 1)) / 2));

/* ======================= 15. model evaluation ======================= */
export const SC = (() => { const g = gauss(rng(151)); return [...Array.from({ length: 200 }, () => ({ s: g(), c: 0 })), ...Array.from({ length: 50 }, () => ({ s: 1.5 + g(), c: 1 }))]; })();
export function confusion(th: number) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  for (const p of SC) { const pos = p.s >= th; if (pos && p.c) tp++; else if (pos) fp++; else if (p.c) fn++; else tn++; }
  const prec = tp / Math.max(1, tp + fp), rec = tp / (tp + fn);
  return { tp, fp, tn, fn, prec, rec, f1: (2 * prec * rec) / Math.max(1e-9, prec + rec), acc: (tp + tn) / SC.length, fpr: fp / (fp + tn) };
}
export const THRESHOLDS = [0, 1, 2];
export const ROC = (() => { const ts = [...new Set(SC.map((p) => p.s))].sort((a, b) => b - a); return [{ fpr: 0, tpr: 0 }, ...ts.map((t) => { const c = confusion(t); return { fpr: c.fpr, tpr: c.rec }; })]; })();
export const AUC = (() => { const P = SC.filter((p) => p.c), N = SC.filter((p) => !p.c); let w = 0; for (const a of P) for (const b of N) w += a.s > b.s ? 1 : a.s === b.s ? 0.5 : 0; return w / (P.length * N.length); })();
export function costCurve(cFN: number, cFP: number) {
  const pts: { t: number; cost: number }[] = [];
  for (let t = -3; t <= 4.0001; t += 0.05) { const c = confusion(t); pts.push({ t, cost: cFN * c.fn + cFP * c.fp }); }
  return { pts, best: pts.reduce((a, b) => (b.cost < a.cost ? b : a)) };
}
export const COSTS = [{ name: 'FN = FP = 1', fn: 1, fp: 1 }, { name: 'FN costs 10×', fn: 10, fp: 1 }].map((c) => ({ ...c, ...costCurve(c.fn, c.fp) }));
