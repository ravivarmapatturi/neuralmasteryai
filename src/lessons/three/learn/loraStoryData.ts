/**
 * Every number in the LoRA and PEFT lesson.
 * Typed in and labelled where shown: the small integer matrices of the hand examples, the one training row of the gradient step, the
 * 7B-class layer sizes (d = 4096, MLP width 11008, 32 layers) used as an example, bytes per value for the usual mixed-precision recipe,
 * the made-up token probabilities of the masking example. Computed here: every product, sum, count, loss and byte total.
 * Baked by scripts/gen-lora-runs.ts into loraRuns.json: 10 seeded tiny fine-tuning worlds (32x16 weight matrix, 160 training rows).
 */
import RUNS from './loraRuns.json';

export { D, K, N_TR, N_TE, NOISE, STEPS, SCALE } from './loraSim.ts';
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);
export const pc = (v: number, d = 0) => `${f2(v * 100, d)}%`;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const ci = (v: number) => Math.round(v).toLocaleString('en-US');
/** a number as short text with at most 2 decimals and no trailing zeros */
export const nt = (v: number) => f2(v, 2).replace(/0+$/, '').replace(/\.$/, '');
const mm = (X: number[][], Y: number[][]) => X.map((row) => Y[0].map((_, j) => row.reduce((s, v, k) => s + v * Y[k][j], 0)));

/* ================= baked runs ================= */
export type Stat = { params: number; step: number[]; tr: number[]; teB: number[]; teA: number[]; finB: number; finBsd: number; finA: number; finAsd: number; finTr: number; bestB: number; stepBestB: number };
export const MAIN = RUNS.main as unknown as Record<'frozen' | 'head' | 'full' | 'r1' | 'r2' | 'r4' | 'r8', Stat>;
export const LR = RUNS.lr as unknown as { lr: number; finB: number; finA: number; finTr: number; bestB: number; teB: number[] }[];
export const EX = RUNS.ex as { rows: number[]; yB: number[]; yA: number[]; frozen: number[]; full: number[]; r2: number[]; head: number[] };
export const SEEDS = RUNS.seeds;
export const LOG_STEPS = MAIN.full.step;
export const M_NAME = { frozen: 'frozen', head: 'head only', full: 'full fine-tune', r1: 'LoRA r=1', r2: 'LoRA r=2', r4: 'LoRA r=4', r8: 'LoRA r=8' } as const;
export const M_COL = { frozen: '#94a3b8', head: '#d97706', full: '#dc2626', r1: '#0d9488', r2: '#2563eb', r4: '#7c3aed', r8: '#16a34a' } as const;
export const M_KEYS = ['frozen', 'head', 'full', 'r1', 'r2', 'r4', 'r8'] as const;

/* ================= 1. full fine-tune against frozen backbone ================= */
export const T_D = 32, T_K = 16;
export const T_W1 = T_D * T_K, T_HEAD = T_D, T_FULL = T_W1 + T_HEAD;
/** bytes per trainable value, usual mixed-precision recipe: bf16 weight 2 + bf16 grad 2 + fp32 master copy 4 + Adam m 4 + Adam v 4 */
export const B_TRAIN = 2 + 2 + 4 + 4 + 4, B_FROZEN = 2;
export const P7 = 7e9;
export const GB = 1e9, MB = 1e6;
export const FULL7 = P7 * B_TRAIN, FROZEN7 = P7 * B_FROZEN;

/* ================= 2. W' = W + BA by hand ================= */
export const H_W = [[1, 0, 2, -1, 0, 1], [0, 3, 1, 0, 2, -1], [2, 1, 0, 1, -1, 0], [1, -2, 0, 3, 1, 2]];
export const H_B = [[1], [2], [0], [-1]];
export const H_A = [[2, 0, 1, -1, 0, 3]];
export const H_BA = mm(H_B, H_A);
export const H_WP = H_W.map((row, i) => row.map((v, k) => v + H_BA[i][k]));
export const H_D = H_W.length, H_KK = H_W[0].length;
export const H_FULL = H_D * H_KK, H_LORA = (r: number) => r * (H_D + H_KK);
export const H_BREAK = (H_D * H_KK) / (H_D + H_KK);

/* ================= 3. parameter counts at scale ================= */
export const L_D = 4096, L_FF = 11008, L_LAYERS = 32, L_R = 16;
export const lora = (d: number, k: number, r: number) => r * (d + k);
export const L_FULL_MAT = L_D * L_D, L_LORA_MAT = lora(L_D, L_D, L_R);
export const L_QV = L_LAYERS * 2 * L_LORA_MAT;
export const L_ALL_LAYER = 4 * lora(L_D, L_D, L_R) + 3 * lora(L_D, L_FF, L_R);
export const L_ALL = L_LAYERS * L_ALL_LAYER;
export const L_MATS = [
  { name: 'q', d: L_D, k: L_D }, { name: 'k', d: L_D, k: L_D }, { name: 'v', d: L_D, k: L_D }, { name: 'o', d: L_D, k: L_D },
  { name: 'gate', d: L_FF, k: L_D }, { name: 'up', d: L_FF, k: L_D }, { name: 'down', d: L_D, k: L_FF },
].map((m) => ({ ...m, full: m.d * m.k, lora: lora(m.d, m.k, L_R) }));
export const L_RANKS = [1, 2, 4, 8];
export const T_RANK = L_RANKS.map((r) => lora(T_D, T_K, r));

/* ================= 4. initialisation and one gradient step ================= */
/** one made-up training row: frozen W (2x3), x, target y, scale s = alpha/r = 2, learning rate 0.02, loss = 1/2 |h - y|^2 */
export const G_W = [[1, 0, 1], [0, 1, 0]], G_X = [1, 2, -1], G_Y = [3, 1], G_A0 = [1, 1, 0.5], G_S = 2, G_LR = 0.02;
const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
export const G_WX = G_W.map((r) => dot(r, G_X));
export const gstep = (B: number[], A: number[], lr: number) => {
  const ax = dot(A, G_X), h = G_WX.map((v, i) => v + G_S * B[i] * ax), e = h.map((v, i) => v - G_Y[i]);
  const dB = e.map((v) => G_S * v * ax), bTe = dot(B, e), dA = G_X.map((x) => G_S * bTe * x);
  return { ax, h, e, loss: 0.5 * dot(e, e), dB, dA, B1: B.map((v, i) => v - lr * dB[i]), A1: A.map((v, k) => v - lr * dA[k]) };
};
export const G0 = gstep([0, 0], G_A0, G_LR);
export const G1 = gstep(G0.B1, G_A0, G_LR);
export const G_AFTER1 = gstep(G0.B1, G_A0, G_LR);      // loss after the first update (computed with B1, A0)
export const G_AFTER2 = gstep(G1.B1, G1.A1, G_LR);     // loss after the second update (B1 and A updated)
export const G_ZERO = gstep([0, 0], [0, 0, 0], G_LR);  // both zero: nothing moves

/* ================= 5. scale and merge ================= */
export const M_BA = G0.B1.map((b) => G_A0.map((a) => b * a));
export const M_DW = M_BA.map((r) => r.map((v) => G_S * v));
export const M_WP = G_W.map((r, i) => r.map((v, k) => v + M_DW[i][k]));
export const M_OUT = M_WP.map((r) => dot(r, G_X));
export const M_ALPHA = [[1, 2], [4, 8], [16, 32]];
export const M_ADAPT = 3;
export const ADAPT_MB = (params: number) => (params * 2) / MB;

/* ================= 6-7. the seeded run: loss and forgetting ================= */
export const sqe = EX.rows.map((_, i) => (EX.frozen[i] - EX.yB[i]) ** 2);
export const sqeA = EX.rows.map((_, i) => (EX.full[i] - EX.yA[i]) ** 2);
export const sqeBfull = EX.rows.map((_, i) => (EX.full[i] - EX.yB[i]) ** 2);

/* ================= 9. learning rate on the one-row example ================= */
export const LR_TRY = [0.02, 0.04, 0.1].map((lr) => { const g = gstep([0, 0], G_A0, lr), after = gstep(g.B1, G_A0, lr); return { lr, B1: g.B1, h: after.h, loss: after.loss }; });

/* ================= 11. QLoRA ================= */
/** eight made-up weights, symmetric absmax 4-bit grid (levels -7..7), a simplified stand-in for the real 4-bit formats */
export const Q_W = [0.42, -0.13, 0.05, -0.91, 0.27, 0.66, -0.38, 0.09];
export const Q_MAX = Math.max(...Q_W.map(Math.abs)), Q_SC = Q_MAX / 7;
export const Q_Q = Q_W.map((w) => Math.round(w / Q_SC));
export const Q_DEQ = Q_Q.map((q) => q * Q_SC);
export const Q_ERR = Q_W.map((w, i) => Math.abs(w - Q_DEQ[i]));
export const Q_BLOCK = 64, Q_CONST_BYTES = 4 / Q_BLOCK;
export const BF16_7B = P7 * 2, Q4_7B = P7 * (0.5 + Q_CONST_BYTES);
export const AD_QV = L_QV * B_TRAIN, AD_ALL = L_ALL * B_TRAIN;

/* ================= 12. SFT loss masking ================= */
/** one training row as tokens, with made-up model probabilities for each token (used for the loss arithmetic only) */
export const S_TOK = ['Q', ':', '2', '+', '2', '?', 'A', ':', '4', '<end>'];
export const S_P = [0.10, 0.30, 0.20, 0.25, 0.30, 0.15, 0.40, 0.50, 0.20, 0.50];
export const S_ANS0 = 8;
export const S_NLL = S_P.map((p) => -Math.log(p));
export const S_MASKED = sum(S_NLL.slice(S_ANS0)) / (S_TOK.length - S_ANS0);
export const S_ALL = sum(S_NLL) / S_TOK.length;
export const S_PROMPT_SUM = sum(S_NLL.slice(0, S_ANS0));

/* ================= 10. which matrices ================= */
export const L_QV_LAYER = 2 * L_LORA_MAT;
/** same budget, other placement: all seven matrices at the rank whose total is closest to the q-and-v total */
export const L_R_ALL = 3;
export const L_ALL_R3 = L_LAYERS * (4 * lora(L_D, L_D, L_R_ALL) + 3 * lora(L_D, L_FF, L_R_ALL));
