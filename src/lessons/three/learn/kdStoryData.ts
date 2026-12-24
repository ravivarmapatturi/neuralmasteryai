/**
 * Every number in the knowledge-distillation lesson.
 * Typed in and labelled where shown: the teacher logits of the 5-word example (the same ones as on the page), the made-up student logits,
 * the 70B/7B sizes, 2 bytes per weight, the assumed memory bandwidth, device memory and batch size, the small made-up vectors of the hidden-layer and
 * sequence examples, the token counts of the cost example. Computed here: every softmax, KL, cross-entropy, gradient, product and total.
 * Baked by scripts/gen-kd-runs.ts into kdRuns.json: 10 seeded worlds (oracle network, teacher 20-64-10 on 3000 rows, student 20-8-10 on 150 rows).
 */
import RUNS from './kdRuns.json';

export { N_STUDENT, N_TEACHER, N_TEST, DIM, CLS, H_T, H_S, STEPS } from './kdSim.ts';
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);
export const pc = (v: number, d = 0) => `${f2(v * 100, d)}%`;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const ci = (v: number) => Math.round(v).toLocaleString('en-US');
export const nt = (v: number) => f2(v, 2).replace(/0+$/, '').replace(/\.$/, '');
const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);

/* ================= 1. sizes ================= */
export const P_T = 70e9, P_S = 7e9, BYTES = 2, GB = 1e9;
/** assumed: memory bandwidth 2 TB/s, 80 GB of memory per device, decoding batch of 64 sequences */
export const BW = 2e12, DEV_GB = 80, BATCH = 64;
export const MEM_T = P_T * BYTES, MEM_S = P_S * BYTES;
export const DEV_T = Math.ceil(MEM_T / (DEV_GB * GB)), DEV_S = Math.ceil(MEM_S / (DEV_GB * GB));
/** one decoding step reads every weight once (memory-bound), ignoring compute and the cache of past tokens */
export const STEP_T = MEM_T / (BW * DEV_T), STEP_S = MEM_S / (BW * DEV_S);
export const TOK_T = (STEP_T / BATCH) * DEV_T, TOK_S = (STEP_S / BATCH) * DEV_S; // device-seconds per token

/* ================= 2. temperature softmax ================= */
export const VOCAB = ['cat', 'kitten', 'dog', 'car', 'idea'];
export const Z_T = [4.0, 3.2, 1.2, -1.0, -2.0];
export const soft = (z: number[], T = 1) => { const m = Math.max(...z.map((v) => v / T)), e = z.map((v) => Math.exp(v / T - m)), s = sum(e); return e.map((v) => v / s); };
export const TEMPS = [1, 2, 4];
export const P_TEMP = TEMPS.map((T) => soft(Z_T, T));
export const E_T1 = Z_T.map((z) => Math.exp(z));
export const E_T2 = Z_T.map((z) => Math.exp(z / 2));
export const S_E1 = sum(E_T1), S_E2 = sum(E_T2);
export const P1 = soft(Z_T, 1), P2 = soft(Z_T, 2), P4 = soft(Z_T, 4);

/* ================= 3. dark knowledge ================= */
export const WRONG = [1, 2, 3, 4];
export const wrongDist = (p: number[]) => { const s = sum(WRONG.map((i) => p[i])); return WRONG.map((i) => p[i] / s); };
export const ent2 = (p: number[]) => -sum(p.filter((v) => v > 0).map((v) => v * Math.log2(v)));
export const W1 = wrongDist(P1), W2 = wrongDist(P2), W4 = wrongDist(P4);
export const H1 = ent2(W1), H2 = ent2(W2), H4 = ent2(W4);
export const H_MAX = Math.log2(WRONG.length);
export const RATIO_DOG_CAR = TEMPS.map((T) => Math.exp((Z_T[2] - Z_T[3]) / T));

/* ================= 4. the loss on one example ================= */
/** made-up student logits for the same five words; the hard label is cat (index 0); T = 2, alpha = 0.3 on the hard term */
export const Z_S = [1.0, 0.5, 0.0, 0.2, -0.5];
export const Y = 0, KD_T = 2, KD_A = 0.3;
export const kl = (p: number[], q: number[]) => sum(p.map((v, i) => (v > 0 ? v * Math.log(v / q[i]) : 0)));
export const ce = (z: number[], y: number, T = 1) => -Math.log(soft(z, T)[y]);
export const loss = (T: number, a: number, zs = Z_S) => a * ce(zs, Y) + (1 - a) * T * T * kl(soft(Z_T, T), soft(zs, T));
export const PS1 = soft(Z_S, 1), PS2 = soft(Z_S, KD_T), PT2 = soft(Z_T, KD_T);
export const CE_HARD = ce(Z_S, Y);
export const KL2 = kl(PT2, PS2);
export const L_SOFT = KD_T * KD_T * KL2, L_KD = KD_A * CE_HARD + (1 - KD_A) * L_SOFT;
export const KL_TERMS = PT2.map((p, i) => p * Math.log(p / PS2[i]));

/* ================= 5. why T squared ================= */
export const T_SET = [1, 2, 4, 8];
export const gradNorm = (T: number) => Math.sqrt(sum(soft(Z_S, T).map((p, i) => ((p - soft(Z_T, T)[i]) / T) ** 2)));
export const G_RAW = T_SET.map(gradNorm), G_SCALED = T_SET.map((T, i) => G_RAW[i] * T * T);
export const G_VEC2 = PS2.map((p, i) => (p - PT2[i]) / KD_T);

/* ================= 7. T and alpha on the one example ================= */
export const EX_T = [1, 2, 4], EX_A = [0, 0.3, 1];
export const EX_L = EX_T.map((T) => EX_A.map((a) => loss(T, a)));

/* ================= 9. hidden layer ================= */
export const HS = [0.5, -1.0], HT = [0.8, -0.4, 0.2], PROJ = [[1, 0], [0, 1], [1, 1]], H_LR = 0.5;
export const matv = (M: number[][], v: number[]) => M.map((r) => dot(r, v));
export const HH = matv(PROJ, HS), H_RES = HH.map((v, i) => v - HT[i]);
export const H_MSE = sum(H_RES.map((r) => r * r)) / HT.length;
export const H_GH = H_RES.map((r) => (2 * r) / HT.length);
export const H_GS = HS.map((_, j) => sum(PROJ.map((row, i) => row[j] * H_GH[i])));
export const HS1 = HS.map((v, j) => v - H_LR * H_GS[j]);
export const HH1 = matv(PROJ, HS1), H_RES1 = HH1.map((v, i) => v - HT[i]);
export const H_MSE1 = sum(H_RES1.map((r) => r * r)) / HT.length;
export const LAYERS_T = 32, LAYERS_S = 8;
export const LAYER_MAP = Array.from({ length: LAYERS_S }, (_, j) => (j + 1) * (LAYERS_T / LAYERS_S));

/* ================= 10. sequence level ================= */
export const Q_TOK = ['The', 'sky', 'is', 'blue'];
export const Q_P = [0.25, 0.10, 0.40, 0.05];
export const Q_NLL = Q_P.map((p) => -Math.log(p));
export const Q_MEAN = sum(Q_NLL) / Q_NLL.length;
/** last position: the teacher spreads its chance over three words, the student's chances are made up too */
export const Q_WORDS = ['blue', 'clear', 'grey'], Q_T = [0.6, 0.3, 0.1], Q_S = [0.2, 0.5, 0.3];
export const Q_CE_SEQ = -Math.log(Q_S[0]), Q_KL_FULL = kl(Q_T, Q_S);
export const Q_KEEP_N = 100000, Q_KEEP_OK = 62000;

/* ================= 11. forward and reverse KL, on and off policy ================= */
export const M_T = [0.48, 0.04, 0.04, 0.44], M_C = [0.90, 0.04, 0.03, 0.03], M_D = [0.25, 0.25, 0.25, 0.25];
export const M_FWD_C = kl(M_T, M_C), M_FWD_D = kl(M_T, M_D), M_REV_C = kl(M_C, M_T), M_REV_D = kl(M_D, M_T);
/** assumed: the student stays on a path the teacher would also write with chance q at each token */
export const OP_Q = 0.95, OP_L = [5, 10, 20, 50];
export const OP_STAY = OP_L.map((L) => OP_Q ** L);

/* ================= 12. what it costs ================= */
export const C_PROMPTS = 100000, C_TOKENS = 300, C_SERVE = 1e9;
export const C_GEN = C_PROMPTS * C_TOKENS;
export const C_GEN_H = (C_GEN * TOK_T) / 3600;
export const C_SERVE_T = (C_SERVE * TOK_T) / 3600, C_SERVE_S = (C_SERVE * TOK_S) / 3600;
export const C_SAVE = C_SERVE_T - C_SERVE_S;
export const C_BREAK = C_GEN_H / (C_SAVE / C_SERVE);   // tokens served until generating the data has paid for itself (device-hours of data / saving per token)

/* ================= baked runs ================= */
export type Stat = { acc: number; accSd: number; nll: number; nllSd: number; klO: number; klOSd: number; trainAcc: number; wins: number; step: number[]; tr: number[]; te: number[]; accC: number[] };
export const MAIN = RUNS.main as unknown as Record<'hard' | 'kd' | 'soft' | 'feat' | 'both', Stat>;
export const M_NAME = { hard: 'hard labels', kd: 'distilled (T=4, α=0.3)', soft: 'soft only (T=4, α=0)', feat: 'hard + hidden layer', both: 'distilled + hidden' } as const;
export const M_COL = { hard: '#dc2626', kd: '#2563eb', soft: '#7c3aed', feat: '#d97706', both: '#16a34a' } as const;
export const M_KEYS = ['hard', 'kd', 'soft', 'feat', 'both'] as const;
type Pt = { acc: number; accSd: number; nll: number; nllSd: number; klO: number; klOSd: number; trainAcc: number; wins: number };
export const TS = RUNS.tSweep as unknown as (Pt & { T: number })[];
export const AS = RUNS.aSweep as unknown as (Pt & { alpha: number })[];
export const NS = RUNS.nSweep as unknown as { n: number; hard: Pt; kd: Pt }[];
export const TEACHER = RUNS.teacher as { acc: number; nll: number; klO: number; nllSd: number };
export const ORACLE = RUNS.oracle as { acc: number; nll: number };
export const EX = RUNS.ex as { rows: number[]; y: number[]; oracle: number[][]; teacher: number[][]; hard: number[][]; kd: number[][] };
export const SEEDS = RUNS.seeds;
export const LOG_STEPS = MAIN.hard.step;
/** the lowest point of the mean hard-label test-loss curve, and where it happens (the run kept going to the last step) */
export const HARD_BEST = Math.min(...MAIN.hard.te), HARD_BEST_STEP = LOG_STEPS[MAIN.hard.te.indexOf(HARD_BEST)];
