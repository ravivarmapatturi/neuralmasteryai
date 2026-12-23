/**
 * Every number in the Exploration & Feedback Loops lesson.
 * Typed in by hand and labelled where shown: the item click rates and click counts of the small examples, the position-look chances,
 * the 20-row logged dataset, the logging and new policies, the interest weights of the filter-bubble user.
 * Computed here: every sum, weight, estimate, Gini and share. Baked by scripts/gen-efl-runs.ts into eflRuns.json (200 seeded runs
 * of the 20-item feedback loop, and 500 seeded logs per size for the estimator study).
 */
import RUNS from './eflRuns.json';
import { ACT, BEST, CLIP, EXAM, M, P_LOG, P_NEW, Q, TRUE3, gini } from './eflSim.ts';

export { ACT, BEST, CLIP, EXAM, M, P_LOG, P_NEW, Q, TRUE3, gini };
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);
export const pc = (v: number, d = 0) => `${f2(v * 100, d)}%`;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

/* ================= 1. the loop by hand ================= */
export const L_NAME = ['A', 'B', 'C', 'D'];
/** made-up true click rate of each item and the click counts the ranker starts from */
export const L_CTR = [0.10, 0.08, 0.15, 0.12];
export const L_START = [12, 10, 9, 8];
export const L_USERS = 100;
export const L_ROUNDS = 3;
/** the ranker shows the item with the most clicks to 100 users each round; expected clicks = 100 x its true rate */
export const LOOP = (() => {
  const counts = [L_START], shown: number[] = [];
  for (let r = 0; r < L_ROUNDS; r++) {
    const c = [...counts[r]], lead = c.indexOf(Math.max(...c));
    shown.push(lead); c[lead] += L_USERS * L_CTR[lead]; counts.push(c);
  }
  return { counts, shown };
})();
export const L_C_IF_SHOWN = L_START[2] + L_USERS * L_CTR[2];

/* ================= 2. the seeded feedback-loop simulation ================= */
export const SIM = RUNS.pol as Record<'pop' | 'ctr' | 'slot' | 'ctrslot', { gini: number[]; shareBest: number[]; bestInTop: number[]; ctr: number[]; cov: number; covAll: number; ctrLast20: number; ctrFirst10: number; ctrAll: number; bestEverTop: number; bestFinalTop: number; share5: number }>;
export const SIM_CK = RUNS.ck as number[];
export const SIM_N = RUNS.N, SIM_ROUNDS = RUNS.rounds;
export const SIM_REQ = 100, SIM_HIST = 20;
/** the hand round of the simulation: a made-up history of 20 views per item, the ranker's top three, and what that list earns per round */
export const H_CLICKS = [1, 4, 1, 1, 0, 2, 2, 3, 0, 2, 1, 2, 0, 1, 1, 1, 2, 3, 0, 1];
export const H_ORDER = [...H_CLICKS.keys()].sort((a, b) => H_CLICKS[b] - H_CLICKS[a] || a - b);
export const H_TOP = H_ORDER.slice(0, 3);
export const H_EXP = H_TOP.map((it, s) => SIM_REQ * EXAM[s] * Q[it]);
export const H_BEST3 = [...Q.keys()].sort((a, b) => Q[b] - Q[a]).slice(0, 3);
export const H_BEST_EXP = H_BEST3.map((it, s) => SIM_REQ * EXAM[s] * Q[it]);
export const SIM_POL = ['pop', 'ctr', 'slot', 'ctrslot'] as const;
export const SIM_NAME: Record<(typeof SIM_POL)[number], string> = { pop: 'rank by click count', ctr: 'rank by click rate', slot: 'click count + 1 random slot', ctrslot: 'click rate + 1 random slot' };
export const SIM_COL: Record<(typeof SIM_POL)[number], string> = { pop: '#dc2626', ctr: '#2563eb', slot: '#d97706', ctrslot: '#16a34a' };

/* ================= 3. exposure bias ================= */
export const X_APPEAL = 0.20, X_REQ = 1000;
export const X_SLOT = [1, 3];
export const X_CLICKS = X_SLOT.map((s) => X_REQ * EXAM[s - 1] * X_APPEAL);
export const X_RATE = X_CLICKS.map((c) => c / X_REQ);
export const X_FIX = X_CLICKS.map((c, i) => c / (X_REQ * EXAM[X_SLOT[i] - 1]));

/* ================= 4. selection bias ================= */
/** made-up: fans are 40% of users; B's rate among fans and among others; A is liked equally by both; the old policy showed B to 90% of fans and 10% of others */
export const S_FAN = 0.4, S_B = { fan: 0.30, other: 0.05 }, S_A = 0.20, S_SHOW = { fan: 0.9, other: 0.1 }, S_REQ = 1000;
export const S_IMP = { fan: S_REQ * S_FAN * S_SHOW.fan, other: S_REQ * (1 - S_FAN) * S_SHOW.other };
export const S_CLK = { fan: S_IMP.fan * S_B.fan, other: S_IMP.other * S_B.other };
export const S_LOGGED = (S_CLK.fan + S_CLK.other) / (S_IMP.fan + S_IMP.other);
export const S_TRUE = S_FAN * S_B.fan + (1 - S_FAN) * S_B.other;
export const S_IPS = (S_CLK.fan / S_SHOW.fan + S_CLK.other / S_SHOW.other) / S_REQ;
export const S_FANSHARE = S_IMP.fan / (S_IMP.fan + S_IMP.other);

/* ================= 5. propensities ================= */
export const PR_EPS = 0.1, PR_N = 4;
export const PR_TOP = 1 - PR_EPS + PR_EPS / PR_N, PR_OTHER = PR_EPS / PR_N;
export const PR_W = [1 / PR_TOP, 1 / PR_OTHER];

/* ================= 6-9. the 20-row logged dataset ================= */
/** made-up log of 20 requests: how often each item was shown and how many of those were clicked */
export const LOG_N = [11, 6, 3];
export const LOG_CLK = [3, 2, 1];
export const LOG_TOT = sum(LOG_N);
export const W = P_NEW.map((p, a) => p / P_LOG[a]);
export const IPS_TERM = LOG_CLK.map((c, a) => W[a] * c);
export const IPS = sum(IPS_TERM) / LOG_TOT;
export const TRUTH = sum(P_NEW.map((p, a) => p * TRUE3[a]));
export const LOG_TRUTH = sum(P_LOG.map((p, a) => p * TRUE3[a]));
export const LOG_POOLED = sum(LOG_CLK) / LOG_TOT;
export const UNB = P_LOG.map((p, a) => p * W[a] * TRUE3[a]);
export const WC = W.map((w) => Math.min(w, CLIP));
export const CLIP_TERM = LOG_CLK.map((c, a) => WC[a] * c);
export const IPS_CLIP = sum(CLIP_TERM) / LOG_TOT;
export const SUM_W = sum(LOG_N.map((n, a) => n * W[a]));
export const SNIPS = sum(IPS_TERM) / SUM_W;
export const CLIP_EXP = P_LOG.map((p, a) => p * WC[a] * TRUE3[a]);
/** a second made-up log from the same logging policy, with different luck */
export const LOG2_N = [12, 6, 2], LOG2_CLK = [4, 1, 0];
export const IPS2 = sum(LOG2_CLK.map((c, a) => W[a] * c)) / sum(LOG2_N);
export const STUDY = RUNS.study as { truth: number; logs: number } & Record<'n20' | 'n200', Record<'ips' | 'clipped' | 'snips', { mean: number; sd: number; rmse: number; min: number; max: number }>>;

/* ================= 9. off-policy evaluation of three candidate policies ================= */
export const CAND = [
  { name: 'always A', pi: [1, 0, 0] },
  { name: 'new mix', pi: P_NEW },
  { name: 'always C', pi: [0, 0, 1] },
];
export const CAND_IPS = CAND.map((c) => sum(c.pi.map((p, a) => (LOG_CLK[a] * p) / P_LOG[a])) / LOG_TOT);
export const CAND_TRUE = CAND.map((c) => sum(c.pi.map((p, a) => p * TRUE3[a])));

/* ================= 10. cost of exploration ================= */
/** made-up click rates of four items for the cost example */
export const E_CTR = [0.20, 0.15, 0.10, 0.05];
export const E_EPS = 0.10;
export const E_MEAN = sum(E_CTR) / E_CTR.length;
export const E_GREEDY = Math.max(...E_CTR);
export const E_MIX = (1 - E_EPS) * E_GREEDY + E_EPS * E_MEAN;
export const E_COST = E_GREEDY - E_MIX;

/* ================= 11. diversity metrics ================= */
export const D_BEFORE = [70, 15, 10, 3, 2], D_AFTER = [40, 20, 15, 13, 12];
export const D_SORTED = [...D_BEFORE].sort((a, b) => a - b);
export const D_TERMS = D_SORTED.map((v, i) => (2 * (i + 1) - D_SORTED.length - 1) * v);
export const D_GINI = [gini(D_BEFORE), gini(D_AFTER)];
export const D_THRESH = 0.05;
export const D_COV = [D_BEFORE, D_AFTER].map((x) => x.filter((v) => v / sum(x) >= D_THRESH).length / x.length);
export const D_SORTED2 = [...D_AFTER].sort((a, b) => a - b);

/* ================= 12. filter bubble ================= */
export const B_TOPIC = ['science', 'cooking', 'music'];
export const B_APPEAL = [0.5, 0.3, 0.2];
export const B_START = [0.4, 0.4, 0.2];
export const B_FLOOR = 0.2;
const step = (s: number[], floor = 0) => { const c = s.map((v, i) => v * B_APPEAL[i]), t = sum(c); return c.map((v) => (1 - floor) * (v / t) + floor / s.length); };
export const BUB = (() => { const out = [B_START]; for (let r = 0; r < 12; r++) out.push(step(out[r])); return out; })();
export const BUB_MIX = (() => { const out = [B_START]; for (let r = 0; r < 12; r++) out.push(step(out[r], B_FLOOR)); return out; })();
export const BUB_RAW = B_START.map((v, i) => v * B_APPEAL[i]);
export const entropy = (s: number[]) => -sum(s.map((v) => (v > 0 ? v * Math.log2(v) : 0)));
