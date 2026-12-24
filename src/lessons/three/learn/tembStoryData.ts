/**
 * Every number in the training-embedding-models lesson.
 * Typed in and labelled where shown: the made-up token vectors of the pooling example, the two document vectors of the cosine example, the cosines of the
 * InfoNCE example, the candidate pool of the hard-negative example, the 8-number vector of the truncation example, the ranked list of the evaluation example,
 * the corpus size and widths of the storage example. Computed here: every mean, norm, cosine, softmax, loss, count, byte total and metric. Baked by
 * scripts/gen-temb-runs.ts into tembRuns.json: 10 seeded tiny text worlds (random against mined hard negatives, Matryoshka truncation, domain fine-tuning,
 * quantisation), all with the simulator in tembSim.ts.
 */
import RUNS from './tembRuns.json';
import { T as NT, C as NC, S as NS, TOK_TOPIC as KT, TOK_SUB as KS, GEN_T as NG } from './tembSim.ts';

export { C, D, B, STEPS, WARM, TAU, LR, L, V, T, N_TR, N_TEST_Q, GEN_T, S, TOK_TOPIC, TOK_SUB, TOK_NOISE, P_TOPIC, P_SUB } from './tembSim.ts';
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);
export const f4 = (v: number) => f2(v, 4);
export const pc = (v: number, d = 0) => `${f2(v * 100, d)}%`;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const ci = (v: number) => Math.round(v).toLocaleString('en-US');
export const nt = (v: number, d = 2) => { const t = f2(v, d); return t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t; };
export const vec = (v: number[], d = 2) => `(${v.map((x) => nt(x, d)).join(', ')})`;
export const dot = (a: number[], b: number[]) => sum(a.map((x, i) => x * b[i]));
export const nrm = (a: number[]) => Math.sqrt(dot(a, a));
export const unit = (a: number[]) => a.map((x) => x / nrm(a));
export const cosv = (a: number[], b: number[]) => dot(a, b) / (nrm(a) * nrm(b));
export const smx = (z: number[]) => { const m = Math.max(...z), e = z.map((x) => Math.exp(x - m)), s = sum(e); return e.map((v) => v / s); };

/* ================= baked runs ================= */
type MS = { m: number; sd: number };
type ArmR = { r1: MS; r5: MS; mrr: MS; fn: MS; wins: number };
export const SEEDS = RUNS.seeds as number;
export const INIT = RUNS.init as MS;
export const ARMS = RUNS.arms as unknown as Record<'random' | 'naive' | 'margin' | 'oracle', ArmR>;
export const MRL_DIMS = RUNS.mrlDims as number[];
export const PLAIN = RUNS.plain as MS[], MRL = RUNS.mrl as MS[];
export const QUANT = RUNS.quant as unknown as Record<'fp' | 'int8' | 'bin', MS>;
type Dm = { dom: MS; gen: MS };
export const DOMAIN = RUNS.domain as unknown as { before: Dm; ftDomain: Dm; ftMixed: Dm };
export const CHANCE = 1 / (RUNS.C as number);

/* ================= 1. pooling ================= */
/** made-up final-layer vectors of the five positions of "[CLS] reset my password [EOS]" (3 numbers each) */
export const P_TOK = ['[CLS]', 'reset', 'my', 'password', '[EOS]'];
export const P_VEC = [[0.2, 0.8, 0.1], [0.9, 0.1, 0.3], [0.1, 0.1, 0.1], [0.7, 0.3, 0.9], [0.4, 0.5, 0.6]];
export const P_SUMS = [0, 1, 2].map((k) => sum(P_VEC.map((v) => v[k])));
export const P_MEAN = P_SUMS.map((s) => s / P_VEC.length);
export const P_CLS = P_VEC[0], P_LAST = P_VEC[4];
export const P_PAD = 2;
export const P_MEAN_WRONG = P_SUMS.map((s) => s / (P_VEC.length + P_PAD));
/** which pooled vector is closest to "reset" (the word that carries the intent), by cosine */
export const P_CMP = [['mean', P_MEAN], ['CLS', P_CLS], ['last token', P_LAST]].map(([n, v]) => ({ name: n as string, v: v as number[], cos: cosv(v as number[], P_VEC[1]) }));

/* ================= 2. normalisation and cosine ================= */
export const N_Q = P_MEAN;
export const N_A = [0.5, 0.4, 0.3], N_B = [1.6, 0.2, 1.4];
export const N_ROWS = [['A', N_A], ['B', N_B]].map(([n, v]) => ({ name: n as string, v: v as number[], norm: nrm(v as number[]), dot: dot(N_Q, v as number[]), cos: cosv(N_Q, v as number[]), unitDot: dot(unit(N_Q), unit(v as number[])) }));
export const N_QN = nrm(N_Q);
export const N_SCALE = [1, 2, 5].map((k) => ({ k, dot: dot(N_Q, N_A.map((x) => x * k)), cos: cosv(N_Q, N_A.map((x) => x * k)) }));

/* ================= 3. InfoNCE on one query ================= */
/** made-up cosines of one query with its positive and three negatives (the second negative is a hard one) */
export const I_NAME = ['positive', 'hard negative', 'easy negative', 'unrelated'];
export const I_COS = [0.62, 0.55, 0.2, -0.1];
export const I_TAU = 0.05;
export const I_Z = I_COS.map((c) => c / I_TAU);
export const I_P = smx(I_Z), I_LOSS = -Math.log(I_P[0]);
export const I_E = (() => { const m = Math.max(...I_Z); return I_Z.map((z) => Math.exp(z - m)); })();
export const I_PUSH = I_P.map((p, j) => (j === 0 ? p - 1 : p));
export const I_ROWS = (tau: number) => { const z = I_COS.map((c) => c / tau), p = smx(z); return { tau, z, p, loss: -Math.log(p[0]), hardShare: p[1] / sum(p.slice(1)), push: sum(p.slice(1)) }; };

/* ================= 4. temperature ================= */
export const TAUS = [1, 0.5, 0.2, 0.1, 0.05, 0.02].map(I_ROWS);
export const UNIFORM_LOSS = Math.log(I_COS.length);

/* ================= 5. in-batch negatives ================= */
export const IB_HAND = 4;
export const IB = [8, 32, 128, 1024, 4096].map((b) => ({ b, neg: b - 1, off: b * (b - 1), cells: b * b, mb: (b * b * 4) / 1e6, enc: 2 * b, explicit: b * (1 + 7) + b }));
export const IB_EXPLICIT_N = 7;

/* ================= 6. hard negatives and false negatives ================= */
/** a made-up pool of candidate answers for "How do I reset my password?", with a made-up cosine to the query */
export const H_POS = { text: 'Click Forgot password and follow the email link', cos: 0.66 };
export const H_POOL = [
  { id: 'A', text: 'Forgot your username? Email support', cos: 0.58, answers: false },
  { id: 'B', text: 'Change your password under Settings', cos: 0.71, answers: true },
  { id: 'C', text: 'How to delete your account', cos: 0.3, answers: false },
  { id: 'D', text: 'Our pricing plans', cos: 0.05, answers: false },
];
export const H_TAU = 0.05;
export const hardLoss = (ids: string[]) => { const cs = [H_POS.cos, ...ids.map((i) => (H_POOL.find((p) => p.id === i) as (typeof H_POOL)[number]).cos)], p = smx(cs.map((c) => c / H_TAU)); return { p, loss: -Math.log(p[0]), cs }; };
export const H_RANDOM = hardLoss(['C', 'D']), H_HARD = hardLoss(['A']), H_FALSE = hardLoss(['B']), H_BOTH = hardLoss(['A', 'B']);
export const H_MARGIN_RULE = 0.05;
export const H_KEPT = H_POOL.filter((p) => p.cos <= H_POS.cos - H_MARGIN_RULE).map((p) => p.id);

/* ================= 7. the seeded runs ================= */
export const ARM_ORDER = ['random', 'naive', 'margin', 'oracle'] as const;
export const ARM_NAME: Record<(typeof ARM_ORDER)[number], string> = { random: 'in-batch only', naive: 'mined, nearest', margin: 'mined, below positive', oracle: 'mined, other class' };

export type Ex = { q: number[]; d: number[]; before: number[]; random: number[]; margin: number[]; rankBefore: number; rankRandom: number; rankMargin: number; qDom: number[] };
export const EX = RUNS.ex as unknown as Ex;
export const kindOf = (id: number) => (id < NT * KT ? 'topic' : id < NT * KT + NC * KS ? 'class' : 'noise');
export const kinds = (toks: number[]) => ({ topic: toks.filter((t) => kindOf(t) === 'topic').length, cls: toks.filter((t) => kindOf(t) === 'class').length, noise: toks.filter((t) => kindOf(t) === 'noise').length });
export const EX_K = kinds(EX.q);
export const EX_NAMES = ['its own document (class 15)', 'a same-topic document (class 16)', 'another topic (class 40)'];

/* ================= 8. Matryoshka truncation ================= */
/** made-up unit-ish 8-number vectors of a query and its document (typed) */
export const M_Q = [0.62, 0.48, 0.33, 0.25, 0.2, 0.18, 0.15, 0.12], M_D = [0.55, 0.5, 0.36, 0.2, 0.25, -0.15, 0.2, -0.1];
export const M_K = [2, 4, 8].map((k) => { const q = M_Q.slice(0, k), d = M_D.slice(0, k); return { k, qn: nrm(q), dn: nrm(d), cos: cosv(q, d), dotRaw: dot(q, d) }; });
export const M_BYTES = (k: number) => k * 4;

/* ================= 9. evaluation ================= */
/** a made-up ranked list of ten documents for one query: 1 marks a relevant one */
export const E_REL = [0, 1, 0, 0, 1, 0, 0, 0, 1, 0];
export const E_TOTAL = sum(E_REL);
export const E_RECALL = (k: number) => sum(E_REL.slice(0, k)) / E_TOTAL;
export const E_PREC = (k: number) => sum(E_REL.slice(0, k)) / k;
export const E_FIRST = E_REL.indexOf(1) + 1, E_MRR = 1 / E_FIRST;
export const E_GAIN = E_REL.map((r, i) => (r ? 1 / Math.log2(i + 2) : 0));
export const E_DCG = sum(E_GAIN), E_IDEAL = Array.from({ length: E_TOTAL }, (_, i) => 1 / Math.log2(i + 2)), E_IDCG = sum(E_IDEAL), E_NDCG = E_DCG / E_IDCG;
export const E_DISC = (r: number) => 1 / Math.log2(r + 1);

/* ================= 10. domain fine-tuning ================= */
export const DOM_CLASSES = NC - NG * NS, DOM_TOKENS = (NT - NG) * KT + DOM_CLASSES * KS;
/** tokens of the example domain query whose rows the general model never trained */
export const DOM_Q_TOKENS = EX.qDom.filter((t) => (kindOf(t) === 'topic' ? Math.floor(t / KT) >= NG : kindOf(t) === 'class' ? Math.floor((t - NT * KT) / KS) >= NG * NS : false)).length;

/* ================= 11. storage ================= */
export const ST = { n: 100e6, d: 1024 };
export const ST_FORMS = [
  { name: 'float32', bytes: ST.d * 4 },
  { name: 'float16', bytes: ST.d * 2 },
  { name: 'int8', bytes: ST.d },
  { name: 'binary (1 bit)', bytes: ST.d / 8 },
  { name: '256 dims, int8', bytes: 256 },
  { name: '256 dims, binary', bytes: 32 },
].map((f) => ({ ...f, gb: (ST.n * f.bytes) / 1e9, ratio: (ST.d * 4) / f.bytes }));
export const ST_SMALL = { n: 1e6, d: 384, bytes: 1e6 * 384 * 4 };
