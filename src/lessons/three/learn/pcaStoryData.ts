/**
 * Running example for the PCA story: 24 houses with three features that move together
 * (size in m², number of rooms, price in ₹ lakh). Everything the lesson shows is computed here:
 * mean/spread, centring, standardising, the covariance matrix, a sweep of candidate directions, eigenvectors (Jacobi)
 * and a power-iteration demo, explained variance, projection, reconstruction error per k, loadings, a separate SVD
 * (one-sided Jacobi on the data matrix itself), whitening, and the three limit demos.
 */
export type PHouse = { id: number; size: number; rooms: number; price: number };
type V3 = [number, number, number];
type M = number[][];

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const r = rng(11);
const gauss = () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

export const FEATS = ['size', 'rooms', 'price'] as const;
export const FEAT_UNIT = ['m²', 'rooms', '₹ lakh'] as const;
export const N = 24;
export const D = 3;

/** size drives the rest: rooms ≈ size/40 + noise, price ≈ 0.42·size + 4·rooms + 4 + noise */
export const HOUSES: PHouse[] = Array.from({ length: N }, (_, i) => {
  const size = Math.round(45 + r() * 150);
  const rooms = Math.max(1, Math.min(6, Math.round(size / 40 + (r() - 0.5) * 1.6)));
  const price = Math.round(0.42 * size + 4 * rooms + 4 + 8 * gauss());
  return { id: i + 1, size, rooms, price };
});
export const rowOf = (h: PHouse): V3 => [h.size, h.rooms, h.price];
export const X: M = HOUSES.map(rowOf);

/* ---------- small linear algebra ---------- */
const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
const norm = (a: number[]) => Math.sqrt(dot(a, a));
const mulMV = (A: M, v: number[]) => A.map((row) => dot(row, v));
const col = (A: M, j: number) => A.map((row) => row[j]);
export const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;

/** eigen-decomposition of a symmetric matrix by Jacobi rotations; eigenvalues sorted high → low, signs fixed */
export function jacobi(A0: M): { values: number[]; vectors: number[][] } {
  const n = A0.length;
  const A = A0.map((row) => row.slice());
  const V: M = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] ** 2;
    if (off < 1e-26) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-300) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
      const t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => A[b][b] - A[a][a]);
  const values = order.map((i) => A[i][i]);
  const vectors = order.map((i) => {
    const v = V.map((row) => row[i]);
    const big = v.reduce((m, x, k) => (Math.abs(x) > Math.abs(v[m]) ? k : m), 0);
    return v[big] < 0 ? v.map((x) => -x) : v;
  });
  return { values, vectors };
}

/** SVD of a tall matrix by one-sided Jacobi: columns of A are rotated until orthogonal; σ = their lengths */
export function svdJacobi(A0: M): { U: M; s: number[]; V: M } {
  const n = A0.length, d = A0[0].length;
  const A = A0.map((row) => row.slice());
  const V: M = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let moved = false;
    for (let p = 0; p < d; p++) for (let q = p + 1; q < d; q++) {
      let al = 0, be = 0, ga = 0;
      for (let i = 0; i < n; i++) { al += A[i][p] ** 2; be += A[i][q] ** 2; ga += A[i][p] * A[i][q]; }
      if (Math.abs(ga) < 1e-14 * Math.sqrt(al * be)) continue;
      moved = true;
      const ze = (be - al) / (2 * ga);
      const t = (ze >= 0 ? 1 : -1) / (Math.abs(ze) + Math.sqrt(1 + ze * ze));
      const c = 1 / Math.sqrt(1 + t * t), s = c * t;
      for (let i = 0; i < n; i++) { const a = A[i][p], b = A[i][q]; A[i][p] = c * a - s * b; A[i][q] = s * a + c * b; }
      for (let i = 0; i < d; i++) { const a = V[i][p], b = V[i][q]; V[i][p] = c * a - s * b; V[i][q] = s * a + c * b; }
    }
    if (!moved) break;
  }
  const sv = Array.from({ length: d }, (_, j) => norm(col(A, j)));
  const order = Array.from({ length: d }, (_, i) => i).sort((a, b) => sv[b] - sv[a]);
  const s = order.map((j) => sv[j]);
  const Vs = V.map((row) => order.map((j) => row[j]));
  const U = A.map((row) => order.map((j) => row[j] / sv[j]));
  return { U, s, V: Vs };
}

/* ---------- step 2-3: centre and standardise ---------- */
export const MEAN: V3 = [0, 1, 2].map((j) => mean(col(X, j))) as V3;
export const SD: V3 = [0, 1, 2].map((j) => Math.sqrt(col(X, j).reduce((s, v) => s + (v - MEAN[j]) ** 2, 0) / (N - 1))) as V3;
export const CENT: M = X.map((row) => row.map((v, j) => v - MEAN[j]));
export const Z: M = CENT.map((row) => row.map((v, j) => v / SD[j]));
const covOf = (A: M): M => {
  const d = A[0].length;
  return Array.from({ length: d }, (_, a) => Array.from({ length: d }, (_, b) => A.reduce((s, row) => s + row[a] * row[b], 0) / (A.length - 1)));
};
/** covariance of the standardised data = the correlation matrix (1s on the diagonal) */
export const COV = covOf(Z);
export const CHECK_STD = {
  meanAbs: Math.max(...[0, 1, 2].map((j) => Math.abs(mean(col(Z, j))))),
  varMin: Math.min(...[0, 1, 2].map((j) => COV[j][j])),
  varMax: Math.max(...[0, 1, 2].map((j) => COV[j][j])),
};
/** raw covariance (centred but NOT standardised) for contrast */
export const COV_RAW = covOf(CENT);

/* ---------- eigen-decomposition ---------- */
const EIG = jacobi(COV);
export const LAM = EIG.values as V3;
export const PCV = EIG.vectors as V3[]; // PCV[k] = k-th principal direction (unit vector over [size, rooms, price])
export const TOTAL_VAR = LAM[0] + LAM[1] + LAM[2];
export const RATIO = LAM.map((l) => l / TOTAL_VAR) as V3;
export const CUM = RATIO.map((_, k) => RATIO.slice(0, k + 1).reduce((s, v) => s + v, 0)) as V3;
export const EIG_CHECK = {
  /** largest |Σv − λv| over the three eigenpairs */
  resid: Math.max(...PCV.map((v, k) => Math.max(...mulMV(COV, v).map((x, i) => Math.abs(x - LAM[k] * v[i]))))),
  dot12: dot(PCV[0], PCV[1]), dot13: dot(PCV[0], PCV[2]), dot23: dot(PCV[1], PCV[2]),
  traceMinusSum: COV[0][0] + COV[1][1] + COV[2][2] - TOTAL_VAR,
};
export const K90 = CUM.findIndex((c) => c >= 0.9) + 1;
export const K95 = CUM.findIndex((c) => c >= 0.95) + 1;
export const KAISER = LAM.filter((l) => l > 1).length;

/** power iteration on the covariance matrix: v ← Σv / |Σv| */
export const POWER = (() => {
  let v: number[] = [1, 0.3, -0.5];
  v = v.map((x) => x / norm(v));
  const steps: { it: number; v: number[]; lam: number; angle: number }[] = [];
  let doneAt = -1;
  for (let it = 0; it <= 30; it++) {
    const lam = dot(v, mulMV(COV, v));
    const angle = (Math.acos(Math.min(1, Math.abs(dot(v, PCV[0])))) * 180) / Math.PI;
    steps.push({ it, v: v.slice(), lam, angle });
    if (doneAt < 0 && Math.abs(lam - LAM[0]) < 1e-6) doneAt = it;
    const w = mulMV(COV, v);
    const nw = norm(w);
    v = w.map((x) => x / nw);
  }
  return { steps, doneAt };
})();

/* ---------- the sweep: a candidate direction turning from PC2 towards PC1 ---------- */
export const varAlong = (u: number[]) => Z.reduce((s, row) => s + dot(row, u) ** 2, 0) / (N - 1);
export const SWEEP_N = 60;
export const S0 = -1.45;
export const SWEEP = Array.from({ length: SWEEP_N + 1 }, (_, i) => {
  const s = S0 * (1 - i / SWEEP_N);
  const u = [0, 1, 2].map((j) => Math.cos(s) * PCV[0][j] + Math.sin(s) * PCV[1][j]) as V3;
  return { s, u, variance: varAlong(u), deg: (Math.acos(Math.min(1, Math.abs(dot(u, PCV[0])))) * 180) / Math.PI };
});
export const SWEEP_MAX = Math.max(...SWEEP.map((p) => p.variance));
/** the same sweep along the original size axis, for comparison */
export const VAR_SIZE_AXIS = varAlong([1, 0, 0]);
export const VAR_PRICE_AXIS = varAlong([0, 0, 1]);

/* ---------- scores, projection ---------- */
export const SCORES: M = Z.map((row) => PCV.map((v) => dot(row, v)));
export const SCORE_VAR = [0, 1, 2].map((k) => col(SCORES, k).reduce((s, v) => s + v * v, 0) / (N - 1)) as V3;
/** distance of each house from the PC1–PC2 plane (= its PC3 score) */
export const OFF_PLANE = col(SCORES, 2).map(Math.abs);
export const PLANE_STATS = { meanOff: mean(OFF_PLANE), maxOff: Math.max(...OFF_PLANE) };

/* ---------- reconstruction from k components ---------- */
export const RECON = [1, 2, 3].map((k) => {
  const zhat: M = SCORES.map((s) => [0, 1, 2].map((j) => s.slice(0, k).reduce((a, v, c) => a + v * PCV[c][j], 0)));
  const mse = Z.reduce((s, row, i) => s + row.reduce((a, v, j) => a + (v - zhat[i][j]) ** 2, 0), 0) / N;
  const xhat: M = zhat.map((row) => row.map((v, j) => v * SD[j] + MEAN[j]));
  const rmseOrig = [0, 1, 2].map((j) => Math.sqrt(X.reduce((s, row, i) => s + (row[j] - xhat[i][j]) ** 2, 0) / N)) as V3;
  const dropped = LAM.slice(k).reduce((s, v) => s + v, 0);
  return { k, zhat, xhat, mse, lostPct: (1 - CUM[k - 1]) * 100, rmseOrig, formula: ((N - 1) / N) * dropped };
});
/** the house PC1 alone reconstructs worst, shown as a concrete example */
export const WORST = (() => {
  const err = (i: number) => Z[i].reduce((a, v, j) => a + (v - RECON[0].zhat[i][j]) ** 2, 0);
  const i = Z.map((_, q) => q).sort((a, b) => err(b) - err(a))[0];
  return { i, house: HOUSES[i], k1: RECON[0].xhat[i], k2: RECON[1].xhat[i] };
})();

/* ---------- loadings ---------- */
/** correlation between each feature and each component = v_jk · √λ_k (data are standardised) */
export const CORR_FC = [0, 1, 2].map((j) => [0, 1, 2].map((k) => PCV[k][j] * Math.sqrt(LAM[k])));

/* ---------- SVD of the standardised data matrix, by a different algorithm than the eigen step ---------- */
const SVD = svdJacobi(Z);
export const SIGMA = SVD.s as V3;
export const SVD_ROWS = {
  lamFromSigma: SIGMA.map((s) => (s * s) / (N - 1)) as V3,
  maxLamDiff: Math.max(...SIGMA.map((s, k) => Math.abs((s * s) / (N - 1) - LAM[k]))),
  /** how well U Σ Vᵀ rebuilds Z */
  maxRebuild: Math.max(...Z.map((row, i) => Math.max(...row.map((v, j) => Math.abs(v - SIGMA.reduce((a, s, k) => a + SVD.U[i][k] * s * SVD.V[j][k], 0)))))),
  /** columns of V match the covariance eigenvectors up to sign */
  maxVDiff: Math.max(...PCV.map((v, k) => {
    const vs = SVD.V.map((row) => row[k]);
    const sg = dot(v, vs) >= 0 ? 1 : -1;
    return Math.max(...v.map((x, j) => Math.abs(x - sg * vs[j])));
  })),
  /** UᵀU should be the identity */
  maxOrth: Math.max(...[0, 1, 2].map((a) => Math.max(...[0, 1, 2].map((b) => Math.abs(SVD.U.reduce((s, row) => s + row[a] * row[b], 0) - (a === b ? 1 : 0)))))),
};
export const SVD_U = SVD.U;
export const SVD_VT: M = [0, 1, 2].map((k) => SVD.V.map((row) => row[k]));

/* ---------- whitening ---------- */
export const WHITE: M = SCORES.map((s) => s.map((v, k) => v / Math.sqrt(LAM[k])));
export const WHITE_COV = covOf(WHITE);
export const WHITE_INFO = {
  maxOffDiag: Math.max(Math.abs(WHITE_COV[0][1]), Math.abs(WHITE_COV[0][2]), Math.abs(WHITE_COV[1][2])),
  diagMin: Math.min(WHITE_COV[0][0], WHITE_COV[1][1], WHITE_COV[2][2]),
  diagMax: Math.max(WHITE_COV[0][0], WHITE_COV[1][1], WHITE_COV[2][2]),
  /** whitened score = U · √(n−1) */
  maxVsU: Math.max(...WHITE.map((w, i) => Math.max(...w.map((v, k) => Math.abs(Math.abs(v) - Math.abs(SVD.U[i][k]) * Math.sqrt(N - 1)))))),
};

/* ---------- limits ---------- */
/** (a) scale sensitivity: PCA on centred-but-not-standardised data, and with price counted in rupees */
const rawEig = jacobi(COV_RAW);
const rupees: M = CENT.map((row) => [row[0], row[1], row[2] * 100000]);
const rupEig = jacobi(covOf(rupees));
const shareOf = (e: { values: number[] }) => e.values[0] / e.values.reduce((s, v) => s + v, 0);
export const SCALE = {
  raw: { share: shareOf(rawEig), pc1: rawEig.vectors[0], var: COV_RAW.map((_, i) => COV_RAW[i][i]) },
  rupees: { share: shareOf(rupEig), pc1: rupEig.vectors[0] },
  std: { share: RATIO[0], pc1: PCV[0] },
};

/** (b) a curved cloud (a spiral): the best straight line folds different turns on top of each other */
export const SPIRAL = (() => {
  const n = 48;
  const pts = Array.from({ length: n }, (_, i) => {
    const t = (i / (n - 1)) * 2.6 * Math.PI + 0.3;
    const rad = 0.25 + t / 7;
    return { t, x: rad * Math.cos(t) + 0.03 * gauss(), y: rad * Math.sin(t) + 0.03 * gauss() };
  });
  const mx = mean(pts.map((p) => p.x)), my = mean(pts.map((p) => p.y));
  const C = pts.map((p) => [p.x - mx, p.y - my]);
  const e = jacobi(covOf(C));
  const u = e.vectors[0];
  const proj = C.map((p) => dot(p, u));
  // neighbour fidelity: is each point's nearest neighbour in 1-D also within 2 steps along the curve?
  let kept = 0;
  for (let i = 0; i < n; i++) {
    let best = -1, bd = Infinity;
    for (let j = 0; j < n; j++) if (j !== i && Math.abs(proj[i] - proj[j]) < bd) { bd = Math.abs(proj[i] - proj[j]); best = j; }
    if (Math.abs(best - i) <= 2) kept++;
  }
  return { pts: pts.map((p, i) => ({ ...p, cx: C[i][0], cy: C[i][1], proj: proj[i] })), u, share: e.values[0] / (e.values[0] + e.values[1]), keptPct: (kept / n) * 100, n };
})();

/** (c) variance is not importance: two groups that differ only along the LOW-variance axis */
export const LABELS = (() => {
  const n = 30;
  const pts = Array.from({ length: n }, (_, i) => ({ cls: i % 2, x: 3 * gauss(), y: (i % 2 ? -0.7 : 0.7) + 0.25 * gauss() }));
  const mx = mean(pts.map((p) => p.x)), my = mean(pts.map((p) => p.y));
  const C = pts.map((p) => [p.x - mx, p.y - my]);
  const e = jacobi(covOf(C));
  const bestAcc = (vals: number[]) => {
    const ss = [...vals].sort((a, b) => a - b);
    let best = 0;
    for (let i = 0; i < ss.length - 1; i++) {
      const th = (ss[i] + ss[i + 1]) / 2;
      const hi1 = vals.reduce((s, v, k) => s + ((v > th ? 1 : 0) === pts[k].cls ? 1 : 0), 0);
      best = Math.max(best, hi1, n - hi1);
    }
    return best / n;
  };
  const p1 = C.map((p) => dot(p, e.vectors[0])), p2 = C.map((p) => dot(p, e.vectors[1]));
  return { pts: pts.map((p, i) => ({ ...p, cx: C[i][0], cy: C[i][1], p1: p1[i], p2: p2[i] })), u1: e.vectors[0], u2: e.vectors[1], share: e.values[0] / (e.values[0] + e.values[1]), acc1: bestAcc(p1), acc2: bestAcc(p2), n };
})();

/** a new house the model has never seen, and where it lands on PC1 and PC2 */
export const NEW_HOUSE: PHouse = { id: 25, size: 120, rooms: 3, price: 62 };
export const NEW_SCORES = (() => {
  const z = rowOf(NEW_HOUSE).map((v, j) => (v - MEAN[j]) / SD[j]);
  return PCV.map((v) => dot(z, v)) as V3;
})();
