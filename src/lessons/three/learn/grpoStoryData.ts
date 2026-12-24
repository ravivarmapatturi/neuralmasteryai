/**
 * Every number in the RL-for-reasoning (GRPO) lesson.
 * Typed in and labelled where shown: the 17 x 24 prompt and the eight made-up final answers, the f(x) = 3x + 2 spec with its tests and four candidate
 * functions, the made-up ratios and probabilities of the clipped-objective example, bytes per parameter and 7B size and 80 GB devices of the memory count,
 * the five strategies with their ASSUMED success chances and lengths (grpoSim.ts), the made-up picks of the one-group update, the lenient-checker chance.
 * Computed here: every mean, standard deviation, advantage, ratio term, KL term, memory sum, softmax, gradient, pass@k and entropy.
 * Baked by scripts/gen-grpo-runs.ts into grpoRuns.json: 10 seeded runs of 150 GRPO steps (8 prompts x 8 answers per step) per setting.
 */
import RUNS from './grpoRuns.json';
import { CLASS_NAME, CLASS_W, DELTA, EPS, G, B, KS, LENIENT_RAMBLE, LR, LEN_REF, PS, STEPS, STRAT, Z0, advantages, entropyBits, meanLen, passAt, qOf, softmax } from './grpoSim.ts';

export { CLASS_NAME, CLASS_W, DELTA, EPS, G, B, KS, LENIENT_RAMBLE, LR, LEN_REF, PS, STEPS, STRAT, Z0, advantages, passAt, qOf, softmax };
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);
export const pc = (v: number, d = 0) => `${f2(v * 100, d)}%`;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const ci = (v: number) => Math.round(v).toLocaleString('en-US');
export const nt = (v: number) => f2(v, 2).replace(/0+$/, '').replace(/\.$/, '');
export const sg = (v: number, d = 2) => (v > 0 ? '+' : '') + f2(v, d);

/* ================= 1. exact-match reward on 17 x 24 ================= */
export const PA = 17, PB = 24, KEY = PA * PB, P20 = PA * 20, P4 = PA * 4;
/** made up: the final answers of eight sampled completions */
export const ANS = ['408', '418', '408', '398', '408.0', 'four hundred eight', '408', '480'];
export const exactR = (a: string) => (a === String(KEY) ? 1 : 0);
export const numR = (a: string) => (a.trim() !== '' && Number(a) === KEY ? 1 : 0);
export const R_EXACT = ANS.map(exactR), R_NUM = ANS.map(numR);
export const N_EXACT = sum(R_EXACT), N_NUM = sum(R_NUM);

/* ================= 2. unit-test reward ================= */
/** spec: f(x) = 3x + 2. Visible tests are in the prompt; hidden ones are kept by the trainer */
export const SPEC = (x: number) => 3 * x + 2;
export const T_VIS = [0, 1, 4], T_HID = [10, -3];
const LUT: Record<number, number> = { 0: 2, 1: 5, 4: 14 };
export const CANDS: { name: string; code: string; f: (x: number) => number }[] = [
  { name: 'A', code: '3*x + 2', f: (x) => 3 * x + 2 },
  { name: 'B', code: '3*x', f: (x) => 3 * x },
  { name: 'C', code: 'lookup of the 3 visible tests', f: (x) => LUT[x] ?? 0 },
  { name: 'D', code: '3*abs(x) + 2', f: (x) => 3 * Math.abs(x) + 2 },
];
export const passN = (f: (x: number) => number, xs: number[]) => xs.filter((x) => f(x) === SPEC(x)).length;
export const U = CANDS.map((c) => ({ ...c, vis: passN(c.f, T_VIS), hid: passN(c.f, T_HID), visAll: passN(c.f, T_VIS) === T_VIS.length ? 1 : 0, hidAll: passN(c.f, T_HID) === T_HID.length ? 1 : 0, frac: passN(c.f, T_VIS) / T_VIS.length }));

/* ================= 3. group advantages ================= */
export const GA = advantages(R_EXACT);
export const ONE_OF_8 = advantages([1, 0, 0, 0, 0, 0, 0, 0]);
/** advantage of a correct and of a wrong answer when k of 8 are correct */
export const K_ROWS = [0, 1, 2, 4, 6, 7, 8].map((k) => { const r = Array.from({ length: 8 }, (_, i) => (i < k ? 1 : 0)), a = advantages(r); return { k, right: k > 0 ? a.adv[0] : 0, wrong: k < 8 ? a.adv[7] : 0, std: a.std }; });

/* ================= 4. clipped objective with KL on numbers ================= */
/** made up: per-token probability ratios of two answers (A = +1 and A = -1), and (policy, reference) chances of each token */
export const RHO_P = [1.05, 1.25, 0.95, 1.40], RHO_N = [0.70, 1.30, 1.00, 0.90];
export const A_P = 1, A_N = -1, BETA_HAND = 0.05;
export const clip = (r: number) => Math.min(Math.max(r, 1 - EPS), 1 + EPS);
export const term = (r: number, A: number) => Math.min(r * A, clip(r) * A);
export const isClipped = (r: number, A: number) => (A > 0 && r > 1 + EPS) || (A < 0 && r < 1 - EPS);
export const TERM_P = RHO_P.map((r) => term(r, A_P)), TERM_N = RHO_N.map((r) => term(r, A_N));
export const SUR_P = sum(TERM_P) / TERM_P.length, SUR_N = sum(TERM_N) / TERM_N.length, SUR = (SUR_P + SUR_N) / 2;
export const TOK_P = [[0.30, 0.20], [0.50, 0.45], [0.80, 0.85], [0.10, 0.05]], TOK_N = [[0.20, 0.25], [0.60, 0.50], [0.90, 0.90], [0.40, 0.50]];
export const k3 = (p: number, ref: number) => { const r = ref / p; return r - Math.log(r) - 1; };
export const K3_P = TOK_P.map(([p, q]) => k3(p, q)), K3_N = TOK_N.map(([p, q]) => k3(p, q));
export const KL_P = sum(K3_P) / K3_P.length, KL_N = sum(K3_N) / K3_N.length, KL_M = (KL_P + KL_N) / 2;
export const OBJ = SUR - BETA_HAND * KL_M;
export const RHO_GRID = [0.7, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3];

/* ================= 5. memory count: no critic ================= */
/** assumed: 7B weights; training state 16 bytes per weight (2 bf16 weights, 2 bf16 gradients, 4 fp32 master copy, 4 + 4 fp32 Adam moments); a frozen copy 2 bytes; 80 GB devices */
export const N_PARAM = 7e9, B_TRAIN = 16, B_FROZEN = 2, GB = 1e9, DEV_GB = 80;
export const MEM_ROWS = [
  { name: 'PPO with reward model', parts: [['policy', B_TRAIN], ['critic', B_TRAIN], ['reference', B_FROZEN], ['reward model', B_FROZEN]] as [string, number][] },
  { name: 'GRPO with a verifier', parts: [['policy', B_TRAIN], ['reference', B_FROZEN]] as [string, number][] },
].map((r) => { const bytes = sum(r.parts.map((p) => p[1])); return { ...r, bytes, gb: (bytes * N_PARAM) / GB, dev: Math.ceil((bytes * N_PARAM) / GB / DEV_GB) }; });
export const CRITIC_GB = (B_TRAIN * N_PARAM) / GB;
/** assumed average answer length for the rollout-cost comparison */
export const ROLL_LEN = 180;
export const ROLL_PPO = 1 * ROLL_LEN, ROLL_GRPO = G * ROLL_LEN;

/* ================= 6. toy policy, one update ================= */
export const PI0 = softmax(Z0), E0 = Z0.map(Math.exp), E0_SUM = sum(E0);
/** made up: the strategy picked by each of the eight answers to one medium prompt, and whether the verifier accepted it */
export const PICK = [0, 1, 2, 2, 3, 2, 1, 4], PICK_R = [0, 1, 1, 1, 0, 1, 0, 1];
export const HAND_LR = 1.0;
export const HG = advantages(PICK_R);
export const GRAD = Z0.map((_, j) => sum(PICK.map((s, i) => HG.adv[i] * ((j === s ? 1 : 0) - PI0[j]))) / G);
export const Z1 = Z0.map((z, j) => z + HAND_LR * GRAD[j]);
export const PI1 = softmax(Z1);

/* ================= 7. initial pass@1 by hand ================= */
export const Q0 = CLASS_W.map((_, c) => qOf(PI0, c));
export const P1_0 = sum(Q0.map((q, c) => CLASS_W[c] * q));
/** the best any policy that always picked one strategy could do, and which one */
export const STRAT_MIX = STRAT.map((_, s) => sum(CLASS_W.map((w, c) => w * PS[s][c])));
export const CEIL = Math.max(...STRAT_MIX), CEIL_S = STRAT_MIX.indexOf(CEIL);

/* ================= 8. pass@k and entropy ================= */
export const Q_EX = 0.2;
export const choose = (n: number, k: number) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };
/** unbiased pass@k from n samples with c correct: 1 - C(n-c, k) / C(n, k) */
export const UB_N = 8, UB_C = 3, UB_K = 4;
export const UB = 1 - choose(UB_N - UB_C, UB_K) / choose(UB_N, UB_K);
export const H0 = entropyBits(PI0), H_UNIF = Math.log2(STRAT.length);
export const ENT_TERMS = PI0.map((p) => -p * Math.log2(p));
export const L0 = meanLen(PI0);

/* ================= 11. filtering ================= */
export const mixedP = (p: number, g = G) => 1 - p ** g - (1 - p) ** g;
export const PG = [0.02, 0.1, 0.3, 0.5, 0.8, 0.95, 0.99];
export const ALL_SAME = advantages(Array(8).fill(1));
export const MIX_CLASS0 = Q0.map((q) => mixedP(q));

/* ================= 12. best of n ================= */
export const BN = [1, 2, 4, 8, 16, 32, 64];

/* ================= baked runs ================= */
export type Stat = {
  step: number[]; p1: number[]; chk: number[]; ent: number[]; len: number[]; kl: number[]; pk: number[][]; pi: number[][]; byClass: number[][]; zeroW: number[]; rewW: number[];
  fin: { p1: number; p1sd: number; chk: number; ent: number; entSd: number; len: number; kl: number; pk: number[]; pi: number[] };
  zero: number; clip: number; roll: number; reachN: number; reachStep: number | null;
};
export const MAIN = RUNS.main as unknown as Stat;
export const FILT = RUNS.filter as unknown as Stat;
export const LENN = RUNS.lenNorm as unknown as Stat;
export const LENI = RUNS.lenient as unknown as Stat;
export const BETAS = RUNS.betas as unknown as (Stat & { beta: number })[];
export const LRS = RUNS.lrs as unknown as (Stat & { lr: number })[];
export const SEEDS = RUNS.seeds;
export const LOG = MAIN.step;
export const N_LOG = LOG.length - 1;
/** by prompt class, start and end of the main run */
export const QC0 = MAIN.byClass.map((c) => c[0]), QC1 = MAIN.byClass.map((c) => c[N_LOG]);
export const PK0 = MAIN.pk.map((c) => c[0]), PK1 = MAIN.pk.map((c) => c[N_LOG]);
/** the smallest n at which best-of-n from the starting policy reaches the trained policy's pass@1 (null when it never does within the listed n) */
export const MATCH_N = (() => { for (let i = 0; i < KS.length; i++) if (PK0[i] >= MAIN.fin.p1) return KS[i]; return null; })();
/** tokens produced per accepted-or-not answer: best-of-n spends n answers of the starting length, the trained policy one answer of its own length */
export const TOK_BON = (n: number) => n * L0, TOK_RL = MAIN.fin.len;
export const STEPS_TO = (s: Stat) => (s.reachStep === null ? null : s.reachStep);
export const ROLL_TO = (s: Stat) => (s.reachStep === null ? null : s.reachStep * s.roll);
/* ================= 9. format reward ================= */
/** made up: eight wrong answers, three of them in the asked format; the bonus for the format */
export const FMT_BONUS = 0.1, FMT_FLAGS = [1, 0, 1, 0, 0, 1, 0, 0];
export const FMT_R = FMT_FLAGS.map((f) => f * FMT_BONUS);
export const FMT_A = advantages(FMT_R);
export const STRICT_RAMBLE = PS[3];

/* ================= 10. length ================= */
export const LEN_TERMS = PI0.map((p, s) => p * STRAT[s].len);
/** a wrong answer of 20 tokens and one of 200 tokens, both with advantage -1: weight per token is A / length */
export const SHORT_TOK = 20, LONG_TOK = 200;
export const W_SHORT = -1 / SHORT_TOK, W_LONG = -1 / LONG_TOK;

/* ================= 12. best of n on the medium prompts ================= */
export const Q_M0 = QC0[1], Q_M1 = QC1[1];
export const BON_M = BN.map((n) => passAt(Q_M0, n));
void passAt; void LENIENT_RAMBLE; void KS; void DELTA; void B; void LR; void LEN_REF; void STEPS; void CLASS_NAME;
