/**
 * Every number in the attention and transformers lesson. One running sentence "the cat sat down" with 4-dimensional
 * embeddings, so each operation can be followed by hand. Every displayed number is rounded to 2 decimals and the next
 * stage is computed from the rounded value, so a learner re-adding what is on screen gets what is on screen.
 * Hand-picked weights (documented below) make the toy model behave like a trained one; the seeded random numbers are
 * only used for the sqrt(d) and training scenes. Heavy parts are computed on first use.
 */
function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gaussOf = (r: () => number) => () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const memo = <T,>(f: () => T) => { let v: T | undefined, done = false; return () => (done ? (v as T) : ((done = true), (v = f()))); };
export const r2 = (v: number) => { const x = Math.round(v * 100) / 100; return x === 0 ? 0 : x; };
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
export type Vec = number[];
export type Mat = number[][];

export const TOK = ['the', 'cat', 'sat', 'down'];
export const TOK_COL = ['#64748b', '#ea580c', '#2563eb', '#16a34a'];
export const N = 4, D = 4;
/** the worked query: "sat" (index 2) */
export const QI = 2;

/* ---------- linear algebra helpers (all rounded to 2 decimals) ---------- */
/** the four products behind output c of x times W (each rounded, so the printed terms add up to the printed result) */
export const termsOf = (x: Vec, W: Mat, c: number): Vec => x.map((v, i) => r2(v * W[i][c]));
export const rowMul = (x: Vec, W: Mat): Vec => W[0].map((_, c) => r2(sum(termsOf(x, W, c))));
export const matMul = (X: Mat, W: Mat): Mat => X.map((x) => rowMul(x, W));
export const dotTerms = (a: Vec, b: Vec): Vec => a.map((v, i) => r2(v * b[i]));
export const dot = (a: Vec, b: Vec) => r2(sum(dotTerms(a, b)));
function inverse(M: Mat): Mat {
  const n = M.length, A = M.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    const d = A[c][c]; for (let j = 0; j < 2 * n; j++) A[c][j] /= d;
    for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c]; for (let j = 0; j < 2 * n; j++) A[r][j] -= f * A[c][j]; }
  }
  return A.map((r) => r.slice(n));
}

/* ================= 1. embeddings + positions ================= */
export const EMB: Mat = [[0.3, 0.1, -0.2, 0.2], [0.8, -0.5, 0.6, 0.1], [-0.4, 0.7, 0.5, -0.3], [0.1, 0.4, -0.6, 0.6]];
/** sinusoidal positional encoding for a model of width dm: pairs (sin, cos) at wavelength 10000^(2i/dm) */
export const posEnc = (p: number, dm: number): Vec => Array.from({ length: dm }, (_, k) => { const i = Math.floor(k / 2), w = p / Math.pow(10000, (2 * i) / dm); return r2(k % 2 === 0 ? Math.sin(w) : Math.cos(w)); });
export const PE: Mat = Array.from({ length: N }, (_, p) => posEnc(p, D));
export const X: Mat = EMB.map((e, i) => e.map((v, k) => r2(v + PE[i][k])));
export const PE_HEAT = memo(() => Array.from({ length: 24 }, (_, p) => posEnc(p, 16)));
/** the d = 4 waves over many positions, un-rounded for smooth curves */
export const waveAt = (k: number, p: number) => { const i = Math.floor(k / 2), w = p / Math.pow(10000, (2 * i) / D); return k % 2 === 0 ? Math.sin(w) : Math.cos(w); };

/* ================= 2. Q, K, V ================= */
/**
 * W_Q and W_K are solved so that the toy model has two readable habits (what a trained model would have learned):
 * dims 0-1 ("head 1"): every token looks for the noun "cat"; dims 2-3 ("head 2"): every token looks one place back.
 * W_V is a mild hand-picked mixing matrix. All are shown rounded to 2 decimals and used exactly as shown.
 */
const QT: Mat = (() => { const a = [0.9, 1.5, 1.5, 1.2], s = 3; return a.map((v, i) => [v, v / 2, s * Math.cos(i - 1), s * Math.sin(i - 1)]); })();
const KT: Mat = (() => { const b = [0.2, 1.6, 0.4, 0.1]; return b.map((v, j) => [v, v / 3, Math.cos(j), Math.sin(j)]); })();
const rnd = (M: Mat): Mat => M.map((r) => r.map(r2));
export const WQ: Mat = rnd(matMul0(inverse(X), QT));
export const WK: Mat = rnd(matMul0(inverse(X), KT));
function matMul0(A: Mat, B: Mat): Mat { return A.map((r) => B[0].map((_, c) => sum(r.map((v, i) => v * B[i][c])))); }
export const WV: Mat = [[1, 0, 0.5, 0], [0, 1, 0, -0.5], [0.5, 0, 1, 0], [0, -0.5, 0, 1]];
export const Q = matMul(X, WQ), K = matMul(X, WK), V = matMul(X, WV);

/* ================= 3-5. one attention row, then the whole matrix ================= */
export type Row = { s: number[]; sc: number[]; ex: number[]; sum: number; w: number[]; out: Vec; terms: Vec[] };
/** attention for one query: dot products, divide by sqrt(dk), exp, sum, divide, weighted sum of values; allow = keys that may be seen */
export function attnRow(q: Vec, Ks: Mat, Vs: Mat, allow?: boolean[], dk = q.length): Row {
  const root = Math.sqrt(dk);
  const s = Ks.map((k) => dot(q, k));
  const sc = s.map((v) => r2(v / root));
  const ex = sc.map((v, j) => (allow && !allow[j] ? 0 : Math.max(0.01, r2(Math.exp(v)))));
  const total = r2(sum(ex));
  const w = ex.map((e) => r2(e / total));
  const terms = Vs.map((v, j) => v.map((x) => r2(w[j] * x)));
  const out = Vs[0].map((_, c) => r2(sum(terms.map((t) => t[c]))));
  return { s, sc, ex, sum: total, w, out, terms };
}
const attnAll = (Qs: Mat, Ks: Mat, Vs: Mat, causal = false, dk = Qs[0].length) => Qs.map((q, i) => attnRow(q, Ks, Vs, causal ? Ks.map((_, j) => j <= i) : undefined, dk));
export const ROWS = attnAll(Q, K, V);
export const HAND = ROWS[QI];
export const A_ALL = ROWS.map((r) => r.w);
export const S_ALL = ROWS.map((r) => r.s);
export const OUT_ALL = ROWS.map((r) => r.out);

/* ================= 6. why divide by sqrt(dk) ================= */
export const SCALE_HAND = (() => {
  const s4 = [2, 1, 0, -1], big = s4.map((v) => v * 4); // d = 4 versus d = 64: scores about 4x larger
  const sm = (a: number[], div = 1) => { const e = a.map((v) => Math.exp(v / div)), t = sum(e); return { e: e.map(r2), t: r2(t), w: e.map((v) => r2(v / t)) }; };
  return { s4, big, small: sm(s4, 2), raw64: sm(big), scaled64: sm(big, 8) };
})();
export const SCALE_DIMS = [1, 4, 16, 64, 256];
/** random q, k with unit-variance entries: spread of q.k, softmax saturation and softmax gradient, with and without the divide */
export const SCALE_RUN = memo(() => {
  const r = rng(21), g = gaussOf(r), TRIALS = 300, KEYS = 8;
  return SCALE_DIMS.map((d) => {
    const std: number[] = [], maxU: number[] = [], maxS: number[] = [], grU: number[] = [], grS: number[] = [];
    for (let t = 0; t < TRIALS; t++) {
      const q = Array.from({ length: d }, g), sc = Array.from({ length: KEYS }, () => sum(q.map((v) => v * g())));
      std.push(...sc);
      const sm = (a: number[]) => { const m = Math.max(...a), e = a.map((v) => Math.exp(v - m)), tt = sum(e); return e.map((v) => v / tt); };
      const pu = sm(sc), ps = sm(sc.map((v) => v / Math.sqrt(d)));
      maxU.push(Math.max(...pu)); maxS.push(Math.max(...ps));
      grU.push(sum(pu.map((p) => p * (1 - p)))); grS.push(sum(ps.map((p) => p * (1 - p))));
    }
    const mean = (a: number[]) => sum(a) / a.length;
    return { d, std: Math.sqrt(mean(std.map((v) => v * v))), maxU: mean(maxU), maxS: mean(maxS), grU: mean(grU), grS: mean(grS) };
  });
});

/* ================= 7. causal mask ================= */
export const MASKED = attnAll(Q, K, V, true);
export const MASK_HAND_I = 1; // the row of "cat"
export const MASK_HAND = MASKED[MASK_HAND_I];
export const A_MASKED = MASKED.map((r) => r.w);
export const OUT_MASKED = MASKED.map((r) => r.out);

/* ================= 8. multi-head ================= */
export const H = 2, DH = 2;
const cols = (M: Mat, h: number) => M.map((r) => r.slice(h * DH, h * DH + DH));
export const HEADS = Array.from({ length: H }, (_, h) => {
  const Qh = cols(Q, h), Kh = cols(K, h), Vh = cols(V, h);
  return { Qh, Kh, Vh, rows: attnAll(Qh, Kh, Vh, true, DH) };
});
export const HEAD_A = HEADS.map((h) => h.rows.map((r) => r.w));
export const WO: Mat = [[0.5, 0.25, 0, 0], [0, 0.5, 0.25, 0], [0, 0, 0.5, 0.25], [0.25, 0, 0, 0.5]];
export const CONCAT: Mat = N === 4 ? ROWS.map((_, i) => [...HEADS[0].rows[i].out, ...HEADS[1].rows[i].out]) : [];
export const MHA_OUT: Mat = matMul(CONCAT, WO);

/* ================= 9. residual + layer norm ================= */
export function layerNorm(v: Vec) {
  const mu = r2(sum(v) / v.length), dev = v.map((x) => r2(x - mu)), va = r2(sum(dev.map((d) => d * d)) / v.length), sd = Math.max(0.01, r2(Math.sqrt(va + 1e-5)));
  return { mu, dev, va, sd, out: dev.map((d) => r2(d / sd)) };
}
export const RES1: Mat = X.map((x, i) => x.map((v, k) => r2(v + MHA_OUT[i][k])));
export const LN1 = RES1.map(layerNorm);

/* ================= 10. feed-forward ================= */
export const HID = 8;
export const W1: Mat = [[1, -0.5, 0.5, 0, 0.5, -1, 0, 0.5], [0, 1, -0.5, 0.5, -0.5, 0.5, 1, 0], [0.5, 0, 1, -1, 0, 0.5, -0.5, 0.5], [-0.5, 0.5, 0, 1, 1, 0, 0.5, -1]];
export const W2: Mat = [[0.25, 0, 0, 0.25], [0, 0.25, 0.25, 0], [0.25, 0, -0.25, 0], [0, 0.25, 0, -0.25], [0.25, 0.25, 0, 0], [0, -0.25, 0.25, 0], [0.25, 0, 0, -0.25], [-0.25, 0, 0.25, 0.25]];
export function ffn(h: Vec) {
  const u = rowMul(h, W1), a = u.map((v) => Math.max(0, v)), f = rowMul(a, W2);
  return { u, a, f };
}
export const FFN = LN1.map((l) => ffn(l.out));
export const RES2: Mat = LN1.map((l, i) => l.out.map((v, k) => r2(v + FFN[i].f[k])));
export const LN2 = RES2.map(layerNorm);

/* ================= 11. the block, stacked ================= */
type Layer = { WQ: Mat; WK: Mat; WV: Mat; WO: Mat; W1: Mat; W2: Mat };
const L1: Layer = { WQ, WK, WV, WO, W1, W2 };
const randLayer = (seed: number): Layer => {
  const r = rng(seed), g = gaussOf(r), m = (a: number, b: number, s: number): Mat => Array.from({ length: a }, () => Array.from({ length: b }, () => r2(g() * s)));
  return { WQ: m(4, 4, 0.9), WK: m(4, 4, 0.9), WV: m(4, 4, 0.3), WO: m(4, 4, 0.3), W1: m(4, 8, 0.5), W2: m(8, 4, 0.15) };
};
export function runBlock(Xin: Mat, L: Layer) {
  const Qs = matMul(Xin, L.WQ), Ks = matMul(Xin, L.WK), Vs = matMul(Xin, L.WV);
  const heads = Array.from({ length: H }, (_, h) => attnAll(cols(Qs, h), cols(Ks, h), cols(Vs, h), true, DH));
  const cat = Xin.map((_, i) => [...heads[0][i].out, ...heads[1][i].out]);
  const att = matMul(cat, L.WO);
  const r1 = Xin.map((x, i) => x.map((v, k) => r2(v + att[i][k])));
  const l1 = r1.map(layerNorm).map((l) => l.out);
  const fo = l1.map((h) => rowMul(rowMul(h, L.W1).map((v) => Math.max(0, v)), L.W2));
  const r2_ = l1.map((h, i) => h.map((v, k) => r2(v + fo[i][k])));
  const out = r2_.map(layerNorm).map((l) => l.out);
  const wFull = attnAll(Qs, Ks, Vs, true, D).map((r) => r.w);
  return { out, attn: wFull, headA: heads.map((hh) => hh.map((r) => r.w)) };
}
export const NBLOCKS = 3;
export const STACK = memo(() => {
  const layers = [L1, randLayer(31), randLayer(47)], xs: Mat[] = [X], atts: Mat[] = [];
  for (const L of layers) { const r = runBlock(xs[xs.length - 1], L); xs.push(r.out); atts.push(r.attn); }
  return { xs, atts };
});
/** real model sizes: parameters of the stack are about 12 * layers * width^2 (4 w^2 in attention, 8 w^2 in the feed-forward) */
export const MODELS = [
  { name: 'toy (this page)', layers: 3, width: 4 },
  { name: 'GPT-2 small', layers: 12, width: 768 },
  { name: 'Llama-2 7B', layers: 32, width: 4096 },
  { name: 'GPT-3 175B', layers: 96, width: 12288 },
].map((m) => ({ ...m, attn: 4 * m.width * m.width * m.layers, ffn: 8 * m.width * m.width * m.layers }));

/* ================= 12. encoder, decoder, cross-attention ================= */
export const DEC_TOK = ['le', 'chat', 'assis'];
export const DEC_COL = ['#7c3aed', '#7c3aed', '#7c3aed'];
/** toy decoder queries: each French word asks for its English partner (le->the, chat->cat, assis->sat) plus a little noise */
export const DEC_Q: Mat = [[0.9, 0.1, 0.5, 0.2], [0.1, 1.2, 0.4, -0.3], [0.3, 0.2, 1.1, 0.6]].map((r) => r.map((v) => r2(v * 2.5)));
export const CROSS_ENC_K: Mat = [[1.0, 0.2, 0.1, 0], [0.1, 1.1, 0.3, 0.1], [0.2, 0.1, 1.0, 0.4], [0.1, 0.4, 0.2, 0.9]];
export const CROSS = DEC_Q.map((q) => attnRow(q, CROSS_ENC_K, V));
export const CROSS_HAND_I = 1;
export const DEC_SELF = attnAll(Q.slice(0, 3), K.slice(0, 3), V.slice(0, 3), true);

/* ================= 13. next-token prediction ================= */
export const VOCAB = ['the', 'cat', 'sat', 'down', 'mat', '.'];
export const SENT = [0, 1, 2, 3, 5]; // the cat sat down .
export const NEXT_INPUT = 'the cat sat down';
export const NEXT_I = 2; // worked example: the final vector at "sat", target "down"
export const NEXT_STEPS = 300;
export const HFINAL = memo(() => STACK().xs[NBLOCKS]);
export const NEXT = memo(() => {
  const H4 = HFINAL(), r = rng(9), g = gaussOf(r);
  const U: Mat = Array.from({ length: 4 }, () => Array.from({ length: VOCAB.length }, () => r2(g() * 0.4)));
  const softmax = (z: number[]) => { const e = z.map((v) => Math.exp(v)), t = sum(e); return e.map((v) => v / t); };
  const tgt = [1, 2, 3, 5];
  const probsOf = (Um: Mat, h: Vec) => softmax(h.map((_, i) => i).length ? Um[0].map((_, c) => sum(h.map((v, i) => v * Um[i][c]))) : []);
  const lossAt = (Um: Mat) => H4.map((h, i) => -Math.log(probsOf(Um, h)[tgt[i]]));
  const hand = (() => {
    const h = H4[NEXT_I], z = Um0(U, h), ex = z.map((v) => r2(Math.exp(v))), tot = r2(sum(ex)), p = ex.map((v) => r2(v / tot));
    return { h, z, ex, tot, p, loss: r2(-Math.log(p[3])), terms: z.map((_, c) => h.map((v, i) => r2(v * U[i][c]))) };
  })();
  const Ut = U.map((rr) => [...rr]), lossCurve: number[] = [], pTgt: number[][] = [];
  for (let s = 0; s <= NEXT_STEPS; s++) {
    const L = lossAt(Ut); lossCurve.push(sum(L) / 4);
    pTgt.push(H4.map((h, i) => probsOf(Ut, h)[tgt[i]]));
    const G = Ut.map((rr) => rr.map(() => 0));
    H4.forEach((h, i) => { const p = probsOf(Ut, h); p.forEach((pc, c) => { const gz = (pc - (c === tgt[i] ? 1 : 0)) / 4; h.forEach((v, k) => { G[k][c] += gz * v; }); }); });
    Ut.forEach((rr, k) => rr.forEach((_, c) => { Ut[k][c] -= 1.5 * G[k][c]; }));
  }
  const trainedP = H4.map((h) => probsOf(Ut, h));
  const initP = H4.map((h) => probsOf(U, h));
  return { U, hand, lossCurve, pTgt, trainedP, initP, tgt, loss0: lossAt(U), loss1: lossAt(Ut) };
});
function Um0(U: Mat, h: Vec): Vec { return U[0].map((_, c) => rowMul(h, U)[c]); }

/* ================= 14. cost and the KV cache ================= */
export const COST_N = [1, 2, 4, 8, 16, 32];
export const cells = (n: number) => n * n;
/** generating n tokens: without a cache every step re-projects all tokens so far; with a cache only the newest */
export const proj = (n: number, cache: boolean) => (cache ? n : (n * (n + 1)) / 2);
/** KV cache of a 32-layer, width-4096 model in 16-bit numbers: 2 (K and V) * layers * width * 2 bytes per token */
export const KV_BYTES_PER_TOKEN = 2 * 32 * 4096 * 2;
export const KV_CTX = [1024, 4096, 32768];
export const gb = (bytes: number) => bytes / 1024 ** 3;
