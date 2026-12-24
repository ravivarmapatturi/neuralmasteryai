/**
 * Every number in the DPO and preference-optimisation lesson.
 * Typed in and labelled where shown: the one made-up preference pair (sequence log-probabilities, token counts), the three-reply tabular
 * example, the one-feature "chosen falls" example, the 7B-class sizes and bytes per value (all four models the same size), the per-token
 * log-ratio of the length example, the made-up reference probabilities of the on-policy example. Computed here: every sigmoid, loss, weight,
 * probability, byte total and interval. Baked by scripts/gen-dpo-runs.ts into dpoRuns.json: 10 seeded tiny worlds (DPO against a reward model
 * plus sampled policy gradient, beta sweeps, a length-biased labeller, on-policy rounds).
 */
import RUNS from './dpoRuns.json';
import { world, makePairs, probs, sig, N_PAIRS as NP } from './dpoSim.ts';

export { D, K, P_TR, P_TE, N_PAIRS, STEPS, BATCH, LR } from './dpoSim.ts';
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);
export const f4 = (v: number) => f2(v, 4);
export const pc = (v: number, d = 0) => `${f2(v * 100, d)}%`;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const ci = (v: number) => Math.round(v).toLocaleString('en-US');
export const nt = (v: number) => f2(v, 2).replace(/0+$/, '').replace(/\.$/, '');
export { sig };
export const GB = 1e9, MB = 1e6;

/* ================= baked runs ================= */
export type Curve = { step: number[]; q: number[]; kl: number[]; win: number[]; len: number[]; cho: number[]; rej: number[]; fell: number[] };
export type Fin = { curve: Curve; q: number; qsd: number; kl: number; klsd: number; win: number; winsd: number; len: number; fell: number; cho: number; rej: number };
export const MAIN = RUNS.main as unknown as { dpo: Fin; ppo: Fin; beta: number };
export const SEEDS = RUNS.seeds, REF_Q = RUNS.ref as number, REF_WIN = RUNS.refWin as number, LABEL_ACC = RUNS.labelAcc as number;
export const ACC = RUNS.acc as { dpo: number; rm: number };
type M = { q: number; kl: number; win: number; fell: number; len: number };
export const SWEEP = RUNS.sweep as unknown as { beta: number; dpo: M; ppo: M }[];
type Ln = { lenRef: number; len: number; q: number; qRef: number; winQ: number; winL: number; longer: number; lenSd: number };
export const LEN = RUNS.length as unknown as { lam: number; fair: Ln; biased: Ln };
type On = { q: number; qsd: number; win: number; kl: number };
export const ONP = RUNS.onpol as unknown as { offline: On; other: On; online: On; rounds: number };
export const EVAL = RUNS.evalEx as { N: number; k: number; exact: number };
export const BETA = MAIN.beta;
export const SNAP_STEPS = MAIN.dpo.curve.step;

/* ================= 1. preference data ================= */
/** made-up rows; token counts are typed (labelled) */
export const PD_ROWS = [
  { prompt: 'How do I undo my last git commit?', chosen: 'git reset --soft HEAD~1 keeps your changes.', rejected: 'You cannot undo a commit.' },
  { prompt: 'Name one use of a hash table.', chosen: 'Fast lookup of a value by its key.', rejected: 'Hash tables are used.' },
  { prompt: 'What is 12 x 12?', chosen: '144', rejected: '124' },
];
export const PD_RANK = ['answer 1', 'answer 2', 'answer 3'];
export const PD_PAIRS = [[0, 1], [0, 2], [1, 2]];
export const nPairs = (n: number) => (n * (n - 1)) / 2;
export const PD_TOK = { prompt: 12, chosen: 30, rejected: 45 };
export const PD_SEQ_POS = 2 * (PD_TOK.prompt + PD_TOK.chosen) + 2 * (PD_TOK.prompt + PD_TOK.rejected);
export const PD_SEQ_ONE = (PD_TOK.prompt + PD_TOK.chosen) + (PD_TOK.prompt + PD_TOK.rejected);

/* ================= 2. why RLHF is heavy ================= */
export const P7 = 7e9;
/** bytes per value: a trained value costs weight 2 + grad 2 + fp32 master copy 4 + Adam m 4 + Adam v 4; a frozen one costs 2 */
export const B_TRAIN = 2 + 2 + 4 + 4 + 4, B_FROZEN = 2;
export const MODELS = [
  { name: 'policy', role: 'trained', bytes: B_TRAIN, ppo: true, dpo: true },
  { name: 'value critic', role: 'trained', bytes: B_TRAIN, ppo: true, dpo: false },
  { name: 'reward model', role: 'frozen', bytes: B_FROZEN, ppo: true, dpo: false },
  { name: 'reference', role: 'frozen', bytes: B_FROZEN, ppo: true, dpo: true },
];
export const PPO_BPP = sum(MODELS.filter((m) => m.ppo).map((m) => m.bytes)), DPO_BPP = sum(MODELS.filter((m) => m.dpo).map((m) => m.bytes));
export const PPO_GB = (P7 * PPO_BPP) / GB, DPO_GB = (P7 * DPO_BPP) / GB;
export const L_D = 4096, L_LAYERS = 32, L_R = 16;
export const ADAPTER = L_LAYERS * 2 * L_R * (L_D + L_D);
export const LORA_DPO_GB = (P7 * B_FROZEN + ADAPTER * B_TRAIN) / GB;
export const ROLL = { prompts: 8, tokens: 30 };
export const ROLL_STEPS = ROLL.prompts * ROLL.tokens;

/* ================= 3. the DPO loss on one pair ================= */
/** made-up sequence log-probabilities (sum over the answer tokens) */
export const H = { piW: -12.0, refW: -13.0, piL: -15.5, refL: -14.0, beta: 0.1 };
export const H_RW = H.piW - H.refW, H_RL = H.piL - H.refL, H_GAP = H_RW - H_RL, H_MARGIN = H.beta * H_GAP;
export const H_SIG = sig(H_MARGIN), H_LOSS = -Math.log(H_SIG), H_WGT = sig(-H_MARGIN), H_GW = -H.beta * H_WGT, H_GL = H.beta * H_WGT;
export const LN2 = Math.log(2);
export const lossAt = (beta: number, gap: number) => -Math.log(sig(beta * gap));
export const H_CASES = [-H_GAP, 0, H_GAP].map((g) => ({ gap: g, margin: H.beta * g, p: sig(H.beta * g), loss: lossAt(H.beta, g), wgt: sig(-H.beta * g) }));
export const H_BETAS = [0.01, 0.1, 0.5, 1].map((b) => ({ beta: b, margin: b * H_GAP, loss: lossAt(b, H_GAP), wgt: sig(-b * H_GAP) }));

/* ================= 4. gradient on a three-reply policy ================= */
export const T_BETA = 0.5, T_LR = 2;
export const sm = (z: number[]) => { const e = z.map(Math.exp), s = sum(e); return e.map((v) => v / s); };
export const T_Z0 = [0, 0, 0], T_P0 = sm(T_Z0);
export const T_H0 = 0, T_W0 = sig(-T_H0), T_L0 = lossAt(T_BETA, 0);
export const T_STEP = T_LR * T_BETA * T_W0;                  // logit change: +A, -B
export const T_Z1 = [T_Z0[0] + T_STEP, T_Z0[1] - T_STEP, T_Z0[2]], T_P1 = sm(T_Z1);
export const T_GAP1 = (Math.log(T_P1[0] / T_P0[0])) - Math.log(T_P1[1] / T_P0[1]);
export const T_H1 = T_BETA * T_GAP1, T_L1 = -Math.log(sig(T_H1)), T_W1 = sig(-T_H1);
export const W_TABLE = [-4, -2, 0, 2, 4].map((h) => ({ h, w: sig(-h), loss: -Math.log(sig(h)) }));

/* ================= 5. what beta does ================= */
export const B_REF = [0.5, 0.3, 0.2], B_R = [0, 1, 2];
export const bestPi = (beta: number) => { const w = B_REF.map((p, i) => p * Math.exp(B_R[i] / beta)), z = sum(w); return w.map((v) => v / z); };
export const B_TARGET = [4, 1, 0.25].map((beta) => { const pi = bestPi(beta), w = B_REF.map((p, i) => p * Math.exp(B_R[i] / beta)); return { beta, w, z: sum(w), pi, kl: sum(pi.map((p, i) => p * Math.log(p / B_REF[i]))), er: sum(pi.map((p, i) => p * B_R[i])) }; });
export const B_REF_ER = sum(B_REF.map((p, i) => p * B_R[i]));

/* ================= 6. the seeded comparison ================= */
const W0 = world(100), PAIRS0 = makePairs(W0, W0.thRef, NP, 0, 900);
export const S_PAIR = (() => {
  const q = PAIRS0[0], F = W0.trF[q.x], dotw = (f: number[]) => f.reduce((s, v, i) => s + v * W0.wStar[i], 0), qual = F.map(dotw), pr = probs(W0.thRef, F);
  return { x: q.x, w: q.w, l: q.l, qual, pr, gap: qual[q.w] - qual[q.l], pRight: sig(qual[q.w] - qual[q.l]) };
})();
export const S_LAST = (i: number) => MAIN[i === 0 ? 'dpo' : 'ppo'];

/* ================= 7. chosen falls too ================= */
/** one shared feature phi per reply; pi_theta proportional to pi_ref * exp(theta * phi); made-up */
export const C_REF = [0.2, 0.2, 0.6], C_PHI = [1, 0, 3], C_TH = 0.5, C_BETA = 1;     // replies: chosen, rejected, third
export const C_W = C_REF.map((p, i) => p * Math.exp(C_TH * C_PHI[i])), C_Z = sum(C_W), C_PI = C_W.map((w) => w / C_Z);
export const C_LR = C_PI.map((p, i) => Math.log(p / C_REF[i]));
export const C_GAP = C_LR[0] - C_LR[1], C_H = C_BETA * C_GAP, C_LOSS = -Math.log(sig(C_H)), C_MEAN_PHI = sum(C_REF.map((p, i) => p * C_PHI[i]));

/* ================= 8. length ================= */
export const LH = { perTok: 0.02, longN: 100, shortN: 40, beta: 0.1 };
export const LH_LONG = LH.perTok * LH.longN, LH_SHORT = LH.perTok * LH.shortN, LH_MARGIN = LH.beta * (LH_LONG - LH_SHORT), LH_P = sig(LH_MARGIN);

/* ================= 9. variants on the one pair of step 3 ================= */
export const V_IPO_T = 1 / (2 * H.beta), V_IPO = (H_GAP - V_IPO_T) ** 2;
export const V_AVG_W = H.piW / PD_TOK.chosen, V_AVG_L = H.piL / PD_TOK.rejected, V_AVG_GAP = V_AVG_W - V_AVG_L;

/* ================= 10. on-policy and offline ================= */
export const O_REF = [0.4, 0.3, 0.28, 0.02], O_NOW = [0.2, 0.15, 0.15, 0.5];                  // made-up: the reference, and a policy that drifted to reply 4
export const pairHas = (p: number[], j: number) => p[j] + sum(p.map((pa, a) => (a === j ? 0 : (pa * p[j]) / (1 - pa))));
export const O_P_REF = pairHas(O_REF, 3), O_P_NOW = pairHas(O_NOW, 3);

/* ================= 11. evaluation ================= */
export const E_P = EVAL.k / EVAL.N, E_SE = Math.sqrt((E_P * (1 - E_P)) / EVAL.N), E_LO = E_P - 1.96 * E_SE, E_HI = E_P + 1.96 * E_SE;
export const nFor = (p: number, half: number) => Math.ceil((1.96 ** 2 * p * (1 - p)) / half ** 2);
export const E_N = [25, 50, 100, 400, 1600].map((n) => ({ n, half: 1.96 * Math.sqrt((E_P * (1 - E_P)) / n), k: Math.round(E_P * n) }));
export const E_NEED = nFor(0.5, 0.05), E_NEED_P = nFor(E_P, 0.05);
