/**
 * Foundation-model internals story data. Everything is arithmetic, computed here; no browser imports.
 * ASSUMED (chosen for the example, labelled in the lesson): the sentences and their splits, the vocabulary sizes, the toy embedding
 * table, the rotation angle and ALiBi slope, the sub-layer outputs, the small model's shape (d 64, 4 layers, 4 heads, 2 KV heads,
 * MLP width 176), the 8-billion-class shape, router weights and expert outputs, the model's chances on one sentence, the chip
 * (1,000 TFLOP/s at 40% use), token budgets, the loss-curve exponent and floor, the per-token chances behind the emergence table.
 * PUBLISHED RULES OF THUMB (approximate, labelled): about 2N FLOPs a token, about 6ND to train, about 20 tokens per parameter.
 * COMPUTED: every count, product, ratio, rotation, softmax, norm, parameter total, FLOP and time below.
 */
export { c, gb, nz, pc } from './evsStoryData';

/* ---------- 1. tokeniser: sequence length against vocabulary size ---------- */
export const SENT = 'the unhappiest cats';
export const SPLITS = {
  chars: SENT.split(''),
  subword: ['the', ' un', 'happi', 'est', ' cat', 's'],
  words: ['the', 'unhappiest', 'cats'],
};
export const D_SMALL = 64;
export const TOK_OPTS = [
  { key: 'chars', name: 'characters', V: 27, toks: SPLITS.chars.length },
  { key: 'subword', name: 'subwords', V: 4000, toks: SPLITS.subword.length },
  { key: 'words', name: 'whole words', V: 50000, toks: SPLITS.words.length },
].map((o) => {
  const per = SENT.length / o.toks; // characters per token on this sentence
  const n = Math.round(1000 / per); // tokens for a 1,000-character text
  return { ...o, per, n, pairs: n * n, embed: o.V * D_SMALL };
});
export const SENT_JOINED_OK = SPLITS.subword.join('') === SENT && SPLITS.words.join(' ') === SENT;

/* ---------- 2. embeddings ---------- */
export const EMB_TOKS = ['the', 'cat', 'dog', 'sat', 'mat', 'ran'];
export const EMB: number[][] = [
  [0.0, -0.1, 0.1, -0.9],
  [0.8, 0.6, -0.2, 0.1],
  [0.7, 0.7, -0.1, 0.2],
  [-0.5, 0.3, 0.9, 0.4],
  [0.4, 0.5, -0.3, 0.0],
  [-0.4, 0.4, 0.8, 0.5],
];
export const EMB_PICK = 1; // "cat"
export const ONEHOT = EMB_TOKS.map((_, i) => (i === EMB_PICK ? 1 : 0));
export const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
export const norm = (a: number[]) => Math.sqrt(dot(a, a));
export const cosine = (a: number[], b: number[]) => dot(a, b) / (norm(a) * norm(b));
export const COS_PAIRS = [
  { a: 'cat', b: 'dog', v: cosine(EMB[1], EMB[2]) },
  { a: 'cat', b: 'sat', v: cosine(EMB[1], EMB[3]) },
  { a: 'cat', b: 'the', v: cosine(EMB[1], EMB[0]) },
];
/** a final hidden state read out through the same table (tied head) */
export const HEAD_H = [0.7, 0.5, -0.1, 0.1];
export const HEAD_LOGITS = EMB.map((r) => dot(HEAD_H, r));
export const HEAD_MAX = HEAD_LOGITS.indexOf(Math.max(...HEAD_LOGITS));

/* ---------- 3. positions: RoPE and ALiBi ---------- */
export const ROPE_DEG = 30;
export const rot = (v: number[], m: number, deg = ROPE_DEG) => {
  const a = (m * deg * Math.PI) / 180;
  return [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
};
export const RQ = [0.8, 0.6];
export const RK = [0.6, 0.8];
export const ROPE_HAND = { qm: 3, km: 1, q: rot(RQ, 3), k: rot(RK, 1), s: dot(rot(RQ, 3), rot(RK, 1)), plain: dot(RQ, RK) };
/** same distance 2, different absolute places: the score must not change */
export const ROPE_SAME = [[3, 1], [7, 5], [12, 10]].map(([qm, km]) => ({ qm, km, s: dot(rot(RQ, qm), rot(RK, km)) }));
export const ROPE_BY_DIST = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ d, s: dot(rot(RQ, 6 + d), rot(RK, 6)) }));
/** the speeds of the 32 pairs of a 64-number head: base 10,000 is the common convention (assumed here) */
export const ROPE_BASE = 10000;
export const ropeSpeed = (i: number, d = 64) => ROPE_BASE ** (-(2 * i) / d);
export const ALI = { slope: 0.5, qpos: 4, scores: [1.0, 0.8, 0.9, 1.1, 1.0] };
export const softmax = (z: number[]) => { const e = z.map((v) => Math.exp(v)); const s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
export const ALI_PEN = ALI.scores.map((_, k) => -ALI.slope * (ALI.qpos - k));
export const ALI_AFTER = ALI.scores.map((v, k) => v + ALI_PEN[k]);
export const ALI_P0 = softmax(ALI.scores);
export const ALI_P1 = softmax(ALI_AFTER);

/* ---------- 4. normalisation and where it sits ---------- */
export const NX = [3, -1, 2, 0];
export const rms = (v: number[]) => Math.sqrt(v.reduce((s, a) => s + a * a, 0) / v.length);
export const RMS_X = rms(NX);
export const RMS_OUT = NX.map((v) => v / RMS_X);
export const LN_MEAN = NX.reduce((a, b) => a + b, 0) / NX.length;
export const LN_VAR = NX.reduce((s, a) => s + (a - LN_MEAN) ** 2, 0) / NX.length;
export const LN_OUT = NX.map((v) => (v - LN_MEAN) / Math.sqrt(LN_VAR));
/** four sub-layer outputs (assumed): what each attention or MLP block writes onto the stream */
export const SUBOUT = [[1, 2, -1, 0], [0, 1, 1, -2], [2, -1, 0, 1], [1, 1, -1, 1]];
export const STREAM_PRE = (() => { let h = NX.slice(); const out = [rms(h)]; for (const o of SUBOUT) { h = h.map((v, i) => v + o[i]); out.push(rms(h)); } return out; })();
export const STREAM_POST = (() => { let h = NX.map((v) => v / RMS_X); const out = [rms(h)]; for (const o of SUBOUT) { h = h.map((v, i) => v + o[i]); const r = rms(h); out.push(rms(h.map((v) => v / r))); h = h.map((v) => v / r); } return out; })();
/** direct-path scale after n layers if each post-norm divides by rms r (a deliberate simplification: only the divide factor) */
export const POST_R = RMS_X;
export const directScale = (n: number) => (1 / POST_R) ** n;

/* ---------- 5. attention variants: heads, params, cache, window ---------- */
export const SM = { V: 4000, d: 64, L: 4, heads: 4, kv: 2, dh: 16, h: 176 };
export const attnParams = (d: number, heads: number, kv: number, dh: number) => d * heads * dh + 2 * d * kv * dh + heads * dh * d;
export const KV_VARIANTS = [
  { key: 'MHA', kv: SM.heads }, { key: 'GQA', kv: SM.kv }, { key: 'MQA', kv: 1 },
].map((v) => ({ ...v, wk: SM.d * v.kv * SM.dh, params: attnParams(SM.d, SM.heads, v.kv, SM.dh), perTokLayer: 2 * v.kv * SM.dh, perTok: SM.L * 2 * v.kv * SM.dh * 2 }));
export const BIG = { V: 128000, d: 4096, L: 32, heads: 32, kv: 8, dh: 128, h: 14336 };
export const BIG_KV = [
  { key: 'MHA', kv: 32, bytes: 2 * BIG.L * 32 * BIG.dh * 2 },
  { key: 'GQA', kv: 8, bytes: 2 * BIG.L * 8 * BIG.dh * 2 },
  { key: 'MQA', kv: 1, bytes: 2 * BIG.L * 1 * BIG.dh * 2 },
  { key: 'MLA', kv: 0, bytes: BIG.L * 512 * 2 }, // assumed latent of 512 numbers per layer per token, 2 bytes each
];
export const CTX = 32768;
export const WIN = { hand: { n: 8, w: 3, q: 6 }, big: { n: 8192, w: 1024 } };
export const causalPairs = (n: number) => (n * (n + 1)) / 2;
export const windowPairs = (n: number, w: number) => (w * (w + 1)) / 2 + (n - w) * w;
export const WIN_HAND = { full: causalPairs(WIN.hand.n), win: windowPairs(WIN.hand.n, WIN.hand.w) };
export const WIN_BIG = { full: causalPairs(WIN.big.n), win: windowPairs(WIN.big.n, WIN.big.w), cacheFull: WIN.big.n * BIG_KV[1].bytes, cacheWin: WIN.big.w * BIG_KV[1].bytes, reach: BIG.L * WIN.big.w };

/* ---------- 6. the gated MLP (SwiGLU) ---------- */
export const MX = [1, -1, 2];
export const W1 = [[0.5, -0.3], [0.2, 0.4], [0.1, 0.6]];
export const W3 = [[0.3, 0.8], [-0.2, 0.5], [0.6, -0.1]];
export const W2 = [[0.7, -0.4, 0.2], [0.1, 0.5, 0.9]];
export const vecmat = (x: number[], W: number[][]) => W[0].map((_, j) => x.reduce((s, v, i) => s + v * W[i][j], 0));
export const sigm = (v: number) => 1 / (1 + Math.exp(-v));
export const swish = (v: number) => v * sigm(v);
export const GA = vecmat(MX, W1);
export const GB = vecmat(MX, W3);
export const GS = GA.map(swish);
export const GG = GS.map((v, i) => v * GB[i]);
export const GOUT = vecmat(GG, W2);
export const RA = GA.map((v) => Math.max(0, v));
export const ROUT = vecmat(RA, W2);
export const MLP_COUNT = {
  d: SM.d, relu: 2 * SM.d * 4 * SM.d, exact: (8 * SM.d) / 3, swiglu: 3 * SM.d * SM.h, swigluSame: 3 * SM.d * ((8 * SM.d) / 3),
};

/* ---------- 7. mixture of experts, one token ---------- */
export const MOE = {
  x: [1.0, 0.5],
  Wr: [[1.0, 0.2, 0.6, -0.4], [0.4, 0.2, 0.6, 0.0]],
  out: [[0.5, -0.2], [0.3, 0.3], [0.1, 0.6], [-0.4, 0.2]],
  k: 2,
};
export const MOE_LOGITS = vecmat(MOE.x, MOE.Wr);
export const MOE_P = softmax(MOE_LOGITS);
export const MOE_TOP = MOE_P.map((p, i) => ({ p, i })).sort((a, b) => b.p - a.p || a.i - b.i).slice(0, MOE.k);
export const MOE_W = MOE_TOP.map((t) => t.p / MOE_TOP.reduce((s, u) => s + u.p, 0));
export const MOE_Y = [0, 1].map((j) => MOE_TOP.reduce((s, t, n) => s + MOE_W[n] * MOE.out[t.i][j], 0));
export const MOE_TOKENS = [0, 0, 0, 0, 2, 0, 2, 1]; // first choice of eight tokens (assumed)
export const MOE_LOAD = [0, 1, 2, 3].map((e) => MOE_TOKENS.filter((t) => t === e).length);
export const MOE_FAIR = MOE_TOKENS.length / 4;
export const MOE_PARAMS = (() => {
  const mlp = 3 * SM.d * SM.h;
  const attn = attnParams(SM.d, SM.heads, SM.kv, SM.dh);
  const norms = 2 * SM.d;
  const router = SM.d * 4;
  const dense = SM.L * (attn + mlp + norms) + SM.V * SM.d + SM.d;
  const total = SM.L * (attn + 4 * mlp + router + norms) + SM.V * SM.d + SM.d;
  const active = SM.L * (attn + 2 * mlp + router + norms) + SM.V * SM.d + SM.d;
  return { mlp, router, dense, total, active };
})();

/* ---------- 8. count every weight ---------- */
export const layerParams = (d: number, heads: number, kv: number, dh: number, h: number) => {
  const wq = d * heads * dh, wk = d * kv * dh, wo = heads * dh * d, mlp = 3 * d * h, norms = 2 * d;
  return { wq, wk, wv: wk, wo, attn: wq + 2 * wk + wo, mlp, norms, total: wq + 2 * wk + wo + mlp + norms };
};
export const SM_LAYER = layerParams(SM.d, SM.heads, SM.kv, SM.dh, SM.h);
export const SM_TOTAL = (() => {
  const layers = SM.L * SM_LAYER.total, embed = SM.V * SM.d, fin = SM.d;
  return { layers, embed, fin, tied: layers + embed + fin, untied: layers + 2 * embed + fin };
})();
export const BIG_LAYER = layerParams(BIG.d, BIG.heads, BIG.kv, BIG.dh, BIG.h);
export const BIG_TOTAL = (() => {
  const layers = BIG.L * BIG_LAYER.total, embed = BIG.V * BIG.d, fin = BIG.d;
  return { layers, embed, fin, untied: layers + 2 * embed + fin, tied: layers + embed + fin };
})();

/* ---------- 9. FLOPs a token, and to train ---------- */
export const matmulFlops = (din: number, dout: number) => 2 * din * dout;
export const SM_MATMUL = SM.L * (SM_LAYER.attn + SM_LAYER.mlp) + SM.V * SM.d; // every weight a token is multiplied by
export const SM_FLOPS_TOK = 2 * SM_MATMUL;
export const attnTermFlops = (n: number, d: number, layers: number) => 4 * n * d * layers;
export const SM_ATTN_N = 1024;
export const SM_ATTN = attnTermFlops(SM_ATTN_N, SM.d, SM.L);
export const BIG_MATMUL = BIG.L * (BIG_LAYER.attn + BIG_LAYER.mlp) + BIG.V * BIG.d;
export const BIG_FLOPS_TOK = 2 * BIG_MATMUL;
export const BIG_ATTN_N = 4096;
export const BIG_ATTN = attnTermFlops(BIG_ATTN_N, BIG.heads * BIG.dh, BIG.L);
export const ATTN_CTX = [128, 1024, 4096, 32768];
export const CHIP = { flops: 1000e12, use: 0.4 };
export const TRAIN_SM = { N: SM_TOTAL.tied, D: 1e9 };
export const TRAIN_BIG = { N: BIG_TOTAL.untied, D: 1e12, chips: 1024 };
export const trainFlops = (N: number, D: number) => 6 * N * D;
export const SM_TRAIN_F = trainFlops(TRAIN_SM.N, TRAIN_SM.D);
export const SM_TRAIN_S = SM_TRAIN_F / (CHIP.flops * CHIP.use);
export const BIG_TRAIN_F = trainFlops(TRAIN_BIG.N, TRAIN_BIG.D);
export const BIG_TRAIN_S = BIG_TRAIN_F / (CHIP.flops * CHIP.use);
export const BIG_TRAIN_S_CLUSTER = BIG_TRAIN_S / TRAIN_BIG.chips;

/* ---------- 10. the pretraining objective on one sentence ---------- */
export const PRE = {
  text: ['the', 'cat', 'sat', 'on', 'the', 'mat', '</s>'],
  p: [0.04, 0.25, 0.3, 0.6, 0.12, 0.5],
};
export const PRE_LOSS = PRE.p.map((p) => -Math.log(p));
export const PRE_SUM = PRE_LOSS.reduce((a, b) => a + b, 0);
export const PRE_MEAN = PRE_SUM / PRE_LOSS.length;
export const PRE_PPL = Math.exp(PRE_MEAN);
export const PRE_BITS = PRE_MEAN / Math.LN2;
export const PRE_PROD = Math.exp(-PRE_SUM);
export const PRE_UNIFORM = Math.log(SM.V);
export const PRE_BATCH = { seqs: 8, len: 1024 };

/* ---------- 11. scaling idea and emergence ---------- */
export const TOK_PER_PARAM = 20; // published rule of thumb, approximate
export const SCALE_C = 1e21; // an assumed budget
export const SCALE_N = Math.sqrt(SCALE_C / (6 * TOK_PER_PARAM));
export const SCALE_D = TOK_PER_PARAM * SCALE_N;
export const SCALE_CHECK = 6 * SCALE_N * SCALE_D;
export const CURVE = { alpha: 0.3, floor: 1.7, n0: 1e8 };
export const CURVE_ROWS = [0, 1, 2, 3].map((k) => {
  const N = CURVE.n0 * 2 ** k;
  const red = (N / CURVE.n0) ** -CURVE.alpha;
  return { N, red, loss: CURVE.floor + red };
});
export const DOUBLE_CUT = 2 ** -CURVE.alpha;
export const EMERGE = [0.8, 0.9, 0.95, 0.98, 0.99].map((p) => ({ p, em: p ** 5 }));
export const sci2 = (v: number, d = 2) => v.toExponential(d).replace('e+', 'e').replace('-', '−');
