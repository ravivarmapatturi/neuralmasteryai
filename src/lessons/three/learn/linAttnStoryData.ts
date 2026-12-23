/**
 * Every number in the linear attention and state-space models lesson. One running sentence "the cat sat down" with
 * 2-number vectors, so each operation can be followed by hand. The attention part is built so the arithmetic stays exact:
 * the raw q and k have one decimal and the feature map phi(x) = x + 1 on positive inputs keeps one decimal, so every
 * product is exact to 2 or 3 decimals and the two orders of multiplying agree digit for digit. The softmax row follows the
 * attention lesson (each term rounded to 2 decimals, the next stage computed from the rounded value). The SSM part uses
 * small hand-picked matrices and is computed at full precision, shown to 3 decimals at most. Seeded random numbers appear
 * only in the recall curves and the long noise run (marked as such on screen).
 */
import { r2, TOK, TOK_COL } from './attnStoryData';

export { TOK, TOK_COL };
export type Vec = number[];
export type Mat = number[][];

const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
const r3 = (v: number) => Math.round(v * 1e3) / 1e3;
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r: () => number) => () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const fN = (v: number) => String(r3(v)); // trims trailing zeros: 1.5, 0.432

/* ================= 1-4. softmax attention vs linear attention on "the cat sat down" ================= */
/** the word whose output we work out: "down", the last word, which may look at all four words */
export const QI = 3;
/** raw queries / keys / values (one decimal). The 1/sqrt(d) of softmax attention is already folded into q. */
export const QR: Mat = [[0.2, 0.6], [1.0, 0.3], [0.5, 1.2], [2.4, 0.4]];
export const KR: Mat = [[0.1, 0.6], [1.0, 0.2], [0.3, 0.8], [0.5, 0.4]];
export const VV: Mat = [[0.2, 0.1], [1.0, 0.8], [-0.3, 0.6], [0.4, -0.5]];

export const dot = (a: Vec, b: Vec) => r6(sum(a.map((v, i) => v * b[i])));
export const dotTerms = (a: Vec, b: Vec): Vec => a.map((v, i) => r6(v * b[i]));

/** feature map phi(x) = elu(x) + 1: x + 1 for x > 0, e^x otherwise (always positive) */
export const phi = (x: number) => (x > 0 ? r6(x + 1) : r2(Math.exp(x)));
export const phiV = (v: Vec) => v.map(phi);
export const PQ: Mat = QR.map(phiV), PK: Mat = KR.map(phiV);

export type SoftRow = { s: number[]; ex: number[]; sum: number; w: number[]; terms: Vec[]; out: Vec };
/** softmax attention for query i over keys 0..i (causal) */
export function softRow(i: number): SoftRow {
  const idx = Array.from({ length: i + 1 }, (_, j) => j);
  const s = idx.map((j) => dot(QR[i], KR[j])), ex = s.map((v) => r2(Math.exp(v))), tot = r2(sum(ex)), w = ex.map((v) => r2(v / tot));
  const terms = idx.map((j) => VV[j].map((v) => r2(w[j] * v)));
  return { s, ex, sum: tot, w, terms, out: [0, 1].map((c) => r2(sum(terms.map((t) => t[c])))) };
}
export const SOFT = [0, 1, 2, 3].map(softRow);

export type LinRow = { s: number[]; den: number; w: number[]; terms: Vec[]; num: Vec; out: Vec };
/** linear attention, attention form: scores phi(q).phi(k_j), output = sum s_j v_j / sum s_j */
export function linRow(i: number): LinRow {
  const idx = Array.from({ length: i + 1 }, (_, j) => j);
  const s = idx.map((j) => dot(PQ[i], PK[j])), den = r6(sum(s));
  const terms = idx.map((j) => VV[j].map((v) => r6(s[j] * v)));
  const num = [0, 1].map((c) => r6(sum(terms.map((t) => t[c]))));
  return { s, den, w: s.map((v) => r2(v / den)), terms, num, out: num.map((v) => r2(v / den)) };
}
export const LIN = [0, 1, 2, 3].map(linRow);

/** the outer product phi(k_j) v_j^T as a 2x2 matrix */
export const outer = (a: Vec, b: Vec): Mat => a.map((x) => b.map((y) => r6(x * y)));
export const matAdd = (A: Mat, B: Mat): Mat => A.map((r, i) => r.map((v, j) => r6(v + B[i][j])));
export const ZERO: Mat = [[0, 0], [0, 0]];
export const OUTERS: Mat[] = PK.map((k, j) => outer(k, VV[j]));
/** running state S_t, normaliser z_t and the output y_t after reading word t */
export const RUN = [0, 1, 2, 3].map((t) => {
  const S = OUTERS.slice(0, t + 1).reduce(matAdd, ZERO);
  const z = [0, 1].map((c) => r6(sum(PK.slice(0, t + 1).map((k) => k[c]))));
  const num = [0, 1].map((c) => r6(sum(PQ[t].map((p, a) => p * S[a][c])))); // phi(q)^T S
  const den = dot(PQ[t], z);
  return { S, z, num, den, out: num.map((v) => r2(v / den)) };
});
/** phi(q)^T S column terms for the hand scene */
export const qsTerms = (t: number, c: number): Vec => PQ[t].map((p, a) => r6(p * RUN[t].S[a][c]));
/** how many numbers each method keeps after n words, per head with width d = 2 (K and V, or S and z) */
export const KV_NUMBERS = (n: number) => 2 * n * 2;
export const STATE_NUMBERS = 2 * 2 + 2;

/* ================= 5-6. a fixed-size state as memory ================= */
/** hand example: three (key, value) pairs written into a 2 x 2 state */
export const MEM_PAIRS: { k: Vec; v: Vec }[] = [{ k: [1, 0], v: [3, 1] }, { k: [0, 1], v: [2, 4] }, { k: [0.6, 0.8], v: [1, 5] }];
export const MEM_S2: Mat = matAdd(outer(MEM_PAIRS[0].k, MEM_PAIRS[0].v), outer(MEM_PAIRS[1].k, MEM_PAIRS[1].v));
export const MEM_S3: Mat = matAdd(MEM_S2, outer(MEM_PAIRS[2].k, MEM_PAIRS[2].v));
export const readS = (k: Vec, S: Mat): Vec => [0, 1].map((c) => r6(sum(k.map((x, a) => x * S[a][c]))));
/** delta rule hand example: the same key written twice */
export const DELTA_HAND = (() => {
  const k = [1, 0], v1 = [3, 1], v2 = [5, 2];
  const S1 = outer(k, v1), addS = matAdd(S1, outer(k, v2));
  const read = readS(k, S1), err = v2.map((v, c) => r6(v - read[c]));
  const delS = matAdd(S1, outer(k, err));
  return { k, v1, v2, S1, addS, addRead: readS(k, addS), read, err, delS, delRead: readS(k, delS) };
})();
export const DM = 8;
export const RECALL_N = [1, 2, 4, 8, 12, 16, 24, 32];
/** mean relative read-back error when n random unit-key pairs are written into one DM x DM state (average of 30 seeded trials) */
export const RECALL = (() => {
  const trials = 30, res = { add: [] as number[], delta: [] as number[] };
  for (const n of RECALL_N) {
    const e = { add: 0, delta: 0 };
    for (let tr = 0; tr < trials; tr++) {
      const g = gauss(rng(100 + tr * 31 + n));
      const keys = Array.from({ length: n }, () => { const k = Array.from({ length: DM }, g), s = Math.hypot(...k); return k.map((x) => x / s); });
      const vals = Array.from({ length: n }, () => Array.from({ length: DM }, g));
      for (const rule of ['add', 'delta'] as const) {
        let S: number[][] = Array.from({ length: DM }, () => new Array(DM).fill(0));
        keys.forEach((k, i) => {
          const read = S[0].map((_, c) => sum(S.map((row, a) => row[c] * k[a])));
          const w = rule === 'add' ? vals[i] : vals[i].map((v, c) => v - read[c]);
          S = S.map((row, a) => row.map((v, c) => v + k[a] * w[c]));
        });
        const err = keys.map((k, i) => { const read = S[0].map((_, c) => sum(S.map((row, a) => row[c] * k[a]))); return Math.hypot(...read.map((v, c) => v - vals[i][c])) / Math.hypot(...vals[i]); });
        e[rule] += sum(err) / n / trials;
      }
    }
    res.add.push(e.add); res.delta.push(e.delta);
  }
  return res;
})();
export const recallAt = (arr: number[], n: number) => arr[RECALL_N.indexOf(n)];

/* ================= 7-9. state-space model by hand ================= */
export const A2: Mat = [[0.5, 0.2], [0, 0.4]];
export const B2: Vec = [1, 0.5];
export const C2: Vec = [1, 2];
export const XS: Vec = [1, 0, 2, 0]; // one number per word: the, cat, sat, down (hand-picked signal)
export const SSM_RUN = (() => {
  let h: Vec = [0, 0];
  return XS.map((x) => {
    const ah = [0, 1].map((r) => r6(sum(A2[r].map((a, c) => a * h[c])))); // A h_{t-1}
    const ahT = [0, 1].map((r) => A2[r].map((a, c) => r6(a * h[c])));
    const bx = B2.map((b) => r6(b * x));
    const prev = h;
    h = [0, 1].map((r) => r6(ah[r] + bx[r]));
    return { prev, ah, ahT, bx, h, y: r6(C2[0] * h[0] + C2[1] * h[1]), x };
  });
})();
/** a longer run (16 steps) for the picture */
export const SSM_LONG_X: Vec = [1, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0];
export const SSM_LONG = (() => {
  let h: Vec = [0, 0];
  return SSM_LONG_X.map((x) => { h = [0, 1].map((r) => A2[r][0] * h[0] + A2[r][1] * h[1] + B2[r] * x); return { h, y: C2[0] * h[0] + C2[1] * h[1] }; });
})();
/** convolution kernel K_k = C A^k B */
export const KERNEL = (() => {
  let v: Vec = B2;
  return Array.from({ length: 8 }, () => {
    const k = r6(C2[0] * v[0] + C2[1] * v[1]);
    v = [0, 1].map((r) => A2[r][0] * v[0] + A2[r][1] * v[1]);
    return { k, v };
  });
})();
export const KERNEL_V = (() => { const out: Vec[] = []; let v: Vec = B2; for (let i = 0; i < 4; i++) { out.push(v.map(r6)); v = [0, 1].map((r) => r6(A2[r][0] * v[0] + A2[r][1] * v[1])); } return out; })();
/** y_t as a sum over kernel * past inputs */
export const CONV_Y = XS.map((_, t) => ({ terms: XS.slice(0, t + 1).map((_x, j) => r6(KERNEL[t - j].k * XS[j])), y: r6(sum(XS.slice(0, t + 1).map((_x, j) => KERNEL[t - j].k * XS[j]))) }));

/* ================= 8. discretisation: h' = a h + b x, step size delta ================= */
export const DA = -1, DB = 1;
export const zoh = (d: number) => { const A = Math.exp(DA * d); return { A, B: ((A - 1) / DA) * DB }; };
export const euler = (d: number) => ({ A: 1 + DA * d, B: d * DB });
export const exactStep = (t: number) => 1 - Math.exp(-t);
/** step response (input = 1 from rest) after k steps of size d */
export const stepRun = (d: number, steps: number, rule: 'zoh' | 'euler') => {
  const { A, B } = rule === 'zoh' ? zoh(d) : euler(d);
  const out: number[] = [0];
  for (let k = 0; k < steps; k++) out.push(A * out[k] + B);
  return out;
};
export const DISC_DELTAS = [1, 0.5, 0.25];

/* ================= 10. selective SSM ================= */
export const SEL_U = [-2, 2, -1, -2]; // how much each word matters: produced by a small learned map in a real model
export const SEL_X = [0, 1, 0.4, -0.3];
export const softplus = (u: number) => Math.log(1 + Math.exp(u));
export const SEL = (() => {
  let h = 0;
  return SEL_U.map((u, t) => { const d = softplus(u), A = Math.exp(-d), B = d, prev = h; h = A * h + B * SEL_X[t]; return { u, d, A, B, prev, h }; });
})();
export const FIX = (() => {
  const d = 0.5, A = Math.exp(-d), B = d;
  let h = 0;
  return SEL_X.map((x) => { const prev = h; h = A * h + B * x; return { d, A, B, prev, h }; });
})();
/** long run: one marked word (x = 1) at position 4, then noise words (seeded) */
export const LONG_N = 40, MARK_AT = 4;
export const LONG = (() => {
  const g = rng(7), x = Array.from({ length: LONG_N }, (_, t) => (t === MARK_AT ? 1 : (g() - 0.5) * 0.6));
  const run = (gate: (t: number) => { A: number; B: number }) => { let h = 0; return x.map((v, t) => { const { A, B } = gate(t); h = A * h + B * v; return h; }); };
  return {
    x,
    fast: run(() => ({ A: 0.9, B: 0.1 })),
    slow: run(() => ({ A: 0.99, B: 0.01 })),
    sel: run((t) => { const d = softplus(t === MARK_AT ? 2 : -3); return { A: Math.exp(-d), B: d }; }),
    markA: Math.exp(-softplus(-3)), noiseD: softplus(-3), markD: softplus(2),
  };
})();
/** what the marked word contributes at the end of the run (noise-free, because the recurrence is linear in x) */
export const MARK_KEPT = {
  fast: 0.1 * Math.pow(0.9, LONG_N - 1 - MARK_AT),
  slow: 0.01 * Math.pow(0.99, LONG_N - 1 - MARK_AT),
  sel: LONG.markD * Math.pow(LONG.markA, LONG_N - 1 - MARK_AT),
};

/* ================= 11. cost ================= */
/** multiply-adds for the two main products of one layer: attention 2 n^2 d, linear 2 n d^2, SSM about 3 n d N (state N per channel) */
export const COST = {
  quad: (n: number, d: number) => 2 * n * n * d,
  lin: (n: number, d: number) => 2 * n * d * d,
  ssm: (n: number, d: number, N = 16) => 3 * n * d * N,
};
export const HAND_N = 4, HAND_D = 2;
/** numbers kept while decoding: softmax attention keeps K and V for every word, linear keeps S (d x d) and z (d), SSM keeps d x N */
export const MEM = {
  kv: (n: number, d: number) => 2 * n * d,
  lin: (d: number) => d * d + d,
  ssm: (d: number, N = 16) => d * N,
};
export const NS = [1000, 8000, 64000, 512000];
export const D_REAL = 128;
export const big = (n: number) => (n >= 1e12 ? `${(n / 1e12).toFixed(1)} T` : n >= 1e9 ? `${(n / 1e9).toFixed(n >= 1e11 ? 0 : 1)} G` : n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e8 ? 0 : 1)} M` : n >= 1e3 ? `${(n / 1e3).toFixed(n >= 1e5 ? 0 : 1)} k` : String(n));

/* ================= 12. hybrids: assumed configuration (labelled on screen) ================= */
export const HY = (() => {
  const layers = 32, width = 4096, bytes = 2, attnLayers = 4, N = 16, ctx = 32768;
  const kvPerLayerToken = 2 * width * bytes;
  const full = layers * kvPerLayerToken * ctx, hybrid = attnLayers * kvPerLayerToken * ctx;
  const ssmState = (layers - attnLayers) * width * N * bytes;
  return { layers, width, attnLayers, N, ctx, kvPerLayerToken, full, hybrid, ssmState };
})();
