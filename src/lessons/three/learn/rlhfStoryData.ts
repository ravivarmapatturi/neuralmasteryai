/**
 * Every number in the RLHF lesson.
 * Typed in and labelled where shown: the eight answer styles with their ASSUMED true quality, length and starting logits (rlhfSim.ts), the annotator
 * preference strength and length habit (ASSUMED), the made-up hidden vectors of the reward-model example, the four made-up comparison scores, the made-up
 * token probabilities and value-head guesses of the four-token response, the sizes of the loop count (prompts, tokens, epochs), the made-up picks of the
 * one-iteration example, the two annotator tables, the assumed labelling rates.
 * Computed here: every softmax, dot product, loss, log-ratio, penalty, TD error, advantage, kappa, cost, reward-model fit (seed 100) and policy-gradient update.
 * Baked by scripts/gen-rlhf-runs.ts into rlhfRuns.json: 20 seeded worlds of 120 PPO-style iterations per setting.
 */
import RUNS from './rlhfRuns.json';
import { BATCH, EPOCHS, EPS, FEAT, FEAT_NAME, GAMMA, ITERS, LR, NS, PI_REF, Q, STY, TEMP, Z_REF, btLoss, comparisons, ensemble, fitRM, meanSd, scores, sigmoid, softmax } from './rlhfSim.ts';

export { BATCH, EPOCHS, EPS, FEAT, FEAT_NAME, GAMMA, ITERS, LR, NS, PI_REF, Q, STY, TEMP, Z_REF, sigmoid, softmax };
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);
export const pc = (v: number, d = 0) => `${f2(v * 100, d)}%`;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const ci = (v: number) => Math.round(v).toLocaleString('en-US');
export const sg = (v: number, d = 2) => (v > 0 ? '+' : '') + f2(v, d);
export const d3 = (x: number) => f3(x).replace(/^0\./, '.').replace(/^−0\./, '−.');
export const ln = Math.log;

/* ================= 1. the three stages, one running toy ================= */
/** the prompt of the running toy (a made-up one) and the styles the SFT model can answer it in */
export const PROMPT = 'Why is the sky blue?';
export const E_REF = Z_REF.map(Math.exp), E_SUM = sum(E_REF);
export const SHARE_GOOD = PI_REF[0] + PI_REF[1] + PI_REF[2];
export const TQ_REF = sum(PI_REF.map((p, s) => p * Q[s]));

/* ================= 2. comparisons ================= */
export const N_CMP = 60;
export const LEN = FEAT.map((f) => f[0]);
/** chance that the annotator prefers a over b */
export const pPref = (a: number, b: number) => sigmoid(TEMP * (Q[a] - Q[b]) + GAMMA * (LEN[a] - LEN[b]));
/** the two hand examples: example answer against hedging; example answer against flattering, padded */
export const HP1 = { a: 1, b: 3 }, HP2 = { a: 1, b: 5 };
export const hpCalc = (h: { a: number; b: number }) => { const dq = Q[h.a] - Q[h.b], dl = LEN[h.a] - LEN[h.b], lg = TEMP * dq + GAMMA * dl; return { dq, dl, qpart: TEMP * dq, lpart: GAMMA * dl, lg, p: sigmoid(lg) }; };
export const C1 = hpCalc(HP1), C2 = hpCalc(HP2);
/** expected number of comparisons (of N_CMP) in which each style appears, two different styles drawn from the SFT policy */
export const SUMSQ = sum(PI_REF.map((p) => p * p));
export const EXP_CNT = PI_REF.map((p) => (N_CMP * 2 * p * (1 - p)) / (1 - SUMSQ));

/* ================= 3. reward model: LM + scalar head ================= */
/** made up: last-token hidden vectors (4 numbers each) of two answers and the head weights */
export const H_A = [0.9, 0.1, 0.7, 0.3], H_B = [0.2, 0.8, 0.1, 0.4], W_HEAD = [0.5, -0.2, 0.8, 0.1], B_HEAD = 0;
export const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
export const DOT_A = H_A.map((h, i) => h * W_HEAD[i]), DOT_B = H_B.map((h, i) => h * W_HEAD[i]);
export const S_A = sum(DOT_A) + B_HEAD, S_B = sum(DOT_B) + B_HEAD;
export const P_AB = sigmoid(S_A - S_B);
/** assumed: hidden size 4096 and 7B weights, to size the head */
export const D_MODEL = 4096, N_PARAM = 7e9;
export const HEAD_PARAMS = D_MODEL + 1, HEAD_FRAC = HEAD_PARAMS / N_PARAM;

/* ================= 4. the pairwise loss on a batch ================= */
/** made up: reward-model scores of (preferred, other) in four comparisons */
export const BATCH4: [number, number][] = [[2.1, 0.4], [1.2, 1.5], [0.8, 0.3], [3.0, -0.5]];
export const MARG = BATCH4.map(([w, l]) => w - l), PR_OK = MARG.map(sigmoid), LOSS4 = PR_OK.map((p) => -ln(p)), GFAC = PR_OK.map((p) => 1 - p);
export const LOSS_MEAN = sum(LOSS4) / 4, ACC4 = MARG.filter((m) => m > 0).length / 4;
/** the toy reward model fitted to the 60 comparisons of seed 100: weights, score of every style */
export const SEED0 = 100;
export const PAIRS0 = comparisons(N_CMP, SEED0);
export const W0 = fitRM(PAIRS0), R0 = scores(W0);
export const LOSS0 = ln(2), LOSS_END = btLoss(W0, PAIRS0);
export const BEST_RM = R0.indexOf(Math.max(...R0)), BEST_TQ = Q.indexOf(Math.max(...Q));
export const RANK_RM = R0.map((_, s) => s).sort((a, b) => R0[b] - R0[a]);

/* ================= 5. per-token KL folded into the reward ================= */
/** made up: a four-token answer, the chance the policy and the SFT reference gave each token, the reward model's score of the whole answer, the KL weight */
export const TOK = ['Blue', 'light', 'scatters', 'most'];
export const P_POL = [0.60, 0.45, 0.70, 0.50], P_REF = [0.50, 0.40, 0.75, 0.30];
export const RM_H = 1.2, BETA_H = 0.2;
export const LOGR = P_POL.map((p, t) => ln(p / P_REF[t]));
export const PEN = LOGR.map((v) => -BETA_H * v);
export const RTOK = PEN.map((v, t) => (t === TOK.length - 1 ? v + RM_H : v));
export const KL_SUM = sum(LOGR), SEQ_CHECK = ln(P_POL.reduce((a, b) => a * b, 1) / P_REF.reduce((a, b) => a * b, 1));
export const R_TOTAL = sum(RTOK);

/* ================= 6. GAE ================= */
/** made up: the value head's guess before each of the four tokens (the state after the last token is worth 0) */
export const V_H = [0.40, 0.55, 0.70, 0.50], GAM = 1, LAM = 0.95;
export const NT = TOK.length;
export const V_NEXT = V_H.map((_, t) => (t + 1 < NT ? V_H[t + 1] : 0));
export const DELTA = RTOK.map((r, t) => r + GAM * V_NEXT[t] - V_H[t]);
export const gae = (lam: number, gam = GAM) => { const a = new Array(NT).fill(0); let nx = 0; for (let t = NT - 1; t >= 0; t--) { nx = DELTA[t] + gam * lam * nx; a[t] = nx; } return a; };
export const ADV = gae(LAM), RET = ADV.map((a, t) => a + V_H[t]);
export const LAMS = [0, 0.5, 0.95, 1];
export const ADV_L = LAMS.map((l) => gae(l));
/** reward still to come after each token (undiscounted): what a one-sample estimate would use */
export const RTG = RTOK.map((_, t) => sum(RTOK.slice(t)));

/* ================= 7. one PPO iteration, the counts ================= */
/** assumed sizes of one iteration */
export const PROMPTS = 512, RESP_TOK = 256, EPOCHS_H = 4, MINIB = 4;
export const TOKENS_IT = PROMPTS * RESP_TOK, GRAD_STEPS = EPOCHS_H * MINIB, PER_MB = PROMPTS / MINIB;
/** made up: one token with advantage +0.8 whose ratio has drifted to 1.31 by the third pass */
export const A_C = 0.8, RHO_C = 1.31;
export const clipR = (r: number) => Math.min(Math.max(r, 1 - EPS), 1 + EPS);
export const T_RAW = RHO_C * A_C, T_CLIP = clipR(RHO_C) * A_C, T_MIN = Math.min(T_RAW, T_CLIP);

/* ================= 8. the toy world: one update by hand ================= */
/** made up: the styles of eight sampled answers to the prompt */
export const PICK = [1, 0, 1, 2, 3, 1, 5, 0];
export const BETA_T = 0.05;
export const RW_H = PICK.map((s) => R0[s] - BETA_T * ln(PI_REF[s] / PI_REF[s]));
export const RW_MEAN = sum(RW_H) / PICK.length, ADV_H = RW_H.map((r) => r - RW_MEAN);
export const GRAD_H = PI_REF.map((p, j) => sum(PICK.map((s, i) => ADV_H[i] * ((j === s ? 1 : 0) - p))) / PICK.length);
export const LR_H = 0.4;
export const Z1 = Z_REF.map((z, j) => z + LR_H * GRAD_H[j]), PI1 = softmax(Z1);

/* ================= baked runs ================= */
export type Stat = { it: number[]; proxy: number[]; kl: number[]; tq: number[]; pi: number[][]; peak: number; fin: { tq: number; tqSd: number; kl: number; proxy: number }; clip: number };
export const MAIN = RUNS.main as unknown as Stat;
export const BETAS = RUNS.betas as unknown as (Stat & { beta: number })[];
export const NS_RUNS = RUNS.ns as unknown as (Stat & { n: number })[];
export const ENS = RUNS.ens as unknown as (Stat & { kappa: number })[];
export const SEEDS = RUNS.seeds;
export const NL = MAIN.it.length - 1;
export const PK = MAIN.peak;

/* ================= 10. ensembles by hand ================= */
export const M_ENS = 5, KAPPA_H = 1;
export const ENS_W = ensemble(PAIRS0, M_ENS, SEED0), ENS_S = ENS_W.map(scores), ENS_MS = meanSd(ENS_S);
export const ENS_STY = [1, 5];
export const ENS_PEN = ENS_MS.map((x) => x.m - KAPPA_H * x.sd);

/* ================= 11. kappa and cost ================= */
/** made up: 20 comparisons labelled by two annotators X and Y: both first, X first only, Y first only, both second */
export const KT = { a: 11, b: 3, c: 2, d: 4 };
export const kappa = (t: { a: number; b: number; c: number; d: number }) => {
  const n = t.a + t.b + t.c + t.d, po = (t.a + t.d) / n, x1 = (t.a + t.b) / n, y1 = (t.a + t.c) / n, pe = x1 * y1 + (1 - x1) * (1 - y1);
  return { n, po, x1, y1, pe, k: (po - pe) / (1 - pe) };
};
export const K1 = kappa(KT);
/** assumed labelling rates */
export const SEC_PER = 45, USD_HR = 20, N_BIG = 50000, ANN_PER = 2;
export const USD_PER = (SEC_PER / 3600) * USD_HR, USD_BIG = USD_PER * ANN_PER * N_BIG;

/* ================= 12. an AI judge ================= */
/** made up: the same 20 comparisons, human (rows) against an AI judge */
export const KA = { a: 14, b: 2, c: 2, d: 2 };
export const K2 = kappa(KA);
/** assumed cost of one AI label, in dollars */
export const USD_AI = 0.002;
export const USD_AI_BIG = USD_AI * N_BIG;
