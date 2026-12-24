/**
 * Every number in the training-pipeline lesson.
 * ASSUMED (typed in, labelled where shown): the model size, layers and width, the token budget of each stage, the mixture shares, the accelerator speed and price,
 *  the human working days, the made-up text used for the contamination check, and the counts of the two safety suites.
 * COMPUTED here: every FLOP count (6ND and the attention term), compute share, accelerator-hours, days and dollars, token totals, the paired confidence intervals,
 *  the pass/fail of every gate, the n-gram overlap, the schedule and the cost of re-running from each stage.
 * BAKED by scripts/gen-tpl-runs.ts into tplRuns.json: a small network through five stages on three probe tasks over 8 seeded worlds (tplSim.ts); a toy, not a language model.
 */
import RUNS from './tplRuns.json';

export { RUNS };
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);
export const pc = (v: number, d = 0) => `${f2(v * 100, d)}%`;
/** a signed number of percentage points, e.g. +7.0 or −23.1 */
export const pp = (v: number, d = 1) => `${v >= 0 ? '+' : '−'}${f2(Math.abs(v) * 100, d)}`;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const ci = (v: number) => Math.round(v).toLocaleString('en-US');
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** scientific notation with a superscript exponent: 5.88 × 10²¹ */
export const sci = (v: number, d = 2) => {
  const e = Math.floor(Math.log10(Math.abs(v)) + 1e-12);
  let m = rh(v / 10 ** e, d), x = e;
  if (m >= 10) { m = rh(m / 10, d); x += 1; }
  return `${m.toFixed(d)} × 10${String(x).split('').map((c) => (c === '-' ? '⁻' : SUP[+c])).join('')}`;
};
/** tokens with a unit: 140 B, 600 M */
export const tk = (v: number) => (v >= 1e9 ? `${rh(v / 1e9, 2).toString()} B` : `${rh(v / 1e6, 0).toString()} M`);
export const usd = (v: number, d = 0) => `$${v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const Z = 1.96;
export const ZC = Z;

/* ================= 1. the stages and their token budgets (ASSUMED) ================= */
/** ASSUMED: a 7-billion-parameter model, 32 layers, width 4096 */
export const N = 7e9, LAYERS = 32, DM = 4096;
/** the page's compute-optimal ratio: about 20 training tokens per parameter */
export const RATIO = 20;
export type Stage = { k: string; name: string; short: string; tokens: number; perTok: number; note: string; color: string };
/** per token FLOPs multiplier of N: 6 for forward + backward; 8 when a reference forward (2N) or sampling (2N) is added; long context handled in step 4 */
export const SFT_EX = 1_000_000, SFT_LEN = 600;
export const PREF_PAIRS = 200_000, PREF_LEN = 400;
export const RL_PROMPTS = 50_000, RL_SAMPLES = 8, RL_LEN = 600;
export const SAFE_TOK = 50e6, MID_TOK = 20e9, LONG_TOK = 5e9, LONG_T = 32768, PRE_T = 4096;
export const PRE_TOK = RATIO * N;
export const SFT_TOK = SFT_EX * SFT_LEN, PREF_TOK = PREF_PAIRS * 2 * PREF_LEN, RL_TOK = RL_PROMPTS * RL_SAMPLES * RL_LEN;
/** attention FLOPs per token, forward, at a context of T tokens: each token reads on average T/2 earlier ones, 2d for the score and 2d for the weighted sum, in every layer: 2 L d T */
export const attnFwd = (T: number) => 2 * LAYERS * DM * T;
export const ATTN_BREAK = N / (LAYERS * DM);
export const STAGES: Stage[] = [
  { k: 'pre', name: 'pretrain', short: 'pretrain', tokens: PRE_TOK, perTok: 6, note: 'next token, raw text', color: '#2563eb' },
  { k: 'mid', name: 'mid-training', short: 'mid-train', tokens: MID_TOK, perTok: 6, note: 'next token, better mix', color: '#7c3aed' },
  { k: 'long', name: 'long context', short: 'long ctx', tokens: LONG_TOK, perTok: 6, note: 'next token, long texts', color: '#0d9488' },
  { k: 'sft', name: 'SFT', short: 'SFT', tokens: SFT_TOK, perTok: 6, note: 'copy good answers', color: '#ea580c' },
  { k: 'pref', name: 'preference', short: 'preference', tokens: PREF_TOK, perTok: 8, note: 'chosen over rejected', color: '#d97706' },
  { k: 'rl', name: 'RL', short: 'RL', tokens: RL_TOK, perTok: 8, note: 'checkable reward', color: '#16a34a' },
  { k: 'safe', name: 'safety tuning', short: 'safety', tokens: SAFE_TOK, perTok: 6, note: 'refuse and comply well', color: '#dc2626' },
];
export const TOT_TOK = sum(STAGES.map((s) => s.tokens));
export const POST_TOK = sum(STAGES.slice(3).map((s) => s.tokens));
export const log10 = (v: number) => Math.log10(v);

/* ================= 2. compute per stage ================= */
/** FLOPs of a stage: perTok × N × tokens; the long-context stage adds the attention term (3 × per-token forward) */
export const flopsPlain = (s: Stage) => s.perTok * N * s.tokens;
export const LONG_PER_TOK = 3 * (2 * N + attnFwd(LONG_T));
export const FLOPS = STAGES.map((s) => (s.k === 'long' ? LONG_PER_TOK * s.tokens : flopsPlain(s)));
export const FL_TOT = sum(FLOPS);
export const SHARE = FLOPS.map((f) => f / FL_TOT);
export const FL_POST = sum(FLOPS.slice(3));
export const SHARE_POST = FL_POST / FL_TOT;
export const SHARE_PRE = SHARE[0];
export const PRE_VS_SFT = FLOPS[0] / FLOPS[3];
/** ASSUMED hardware: peak 4 × 10^14 FLOP/s per accelerator, 40 percent used in practice, 256 accelerators, $2 per accelerator-hour */
export const HW = { peak: 4e14, util: 0.4, n: 256, price: 2 };
export const EFF = HW.peak * HW.util;
export const HOURS = FLOPS.map((f) => f / EFF / 3600);
export const DAYS = HOURS.map((h) => h / HW.n / 24);
export const COST = HOURS.map((h) => h * HW.price);
export const H_TOT = sum(HOURS), D_TOT = sum(DAYS), C_TOT = sum(COST);

/* ================= 3. data mixtures (ASSUMED shares, percent of the stage's tokens) ================= */
export const MIX_CATS = ['web', 'code', 'math + science', 'books + long docs', 'new task data', 'replay of earlier'];
export const MIX_COL = ['#2563eb', '#7c3aed', '#16a34a', '#d97706', '#ea580c', '#94a3b8'];
export const MIX: number[][] = [
  [62, 15, 5, 18, 0, 0], [25, 25, 30, 20, 0, 0], [20, 20, 10, 50, 0, 0],
  [0, 0, 0, 0, 80, 20], [0, 0, 0, 0, 100, 0], [0, 0, 0, 0, 85, 15], [0, 0, 0, 0, 30, 70],
];
export const MATH_PRE = (MIX[0][2] / 100) * PRE_TOK, MATH_MID = (MIX[1][2] / 100) * MID_TOK;
export const MATH_EXTRA = MATH_MID / MATH_PRE;
export const MATH_ALL = MATH_PRE + MATH_MID;
export const MATH_SHARE_UP = MIX[1][2] / MIX[0][2];

/* ================= 4. long context: the attention term ================= */
export const CTX = [2048, 4096, 8192, 16384, 32768, 65536, 131072];
export const attnRatio = (T: number) => attnFwd(T) / (2 * N);
export const LONG_VS_6ND = LONG_PER_TOK / (6 * N);
export const PRE_VS_6ND = (3 * (2 * N + attnFwd(PRE_T))) / (6 * N);
export const LONG_EXTRA_FL = FLOPS[2] - flopsPlain(STAGES[2]);

/* ================= 5-7. the toy ================= */
export const SEEDS = RUNS.seeds, NT = RUNS.nTest;
export const PROBE_NAMES = ['A general', 'B instruction', 'C reasoning'];
export const PROBE_COL = ['#2563eb', '#ea580c', '#16a34a'];
export const TSTAGE = ['pretrain', 'mid-training', 'SFT', 'preference', 'RL', 'RL + mix'];
export const CHANCE = 1 / 6;
export const RT = RUNS.w100.right;
export const stageM = (i: number, j: number) => RUNS.stage[i][j];
export const wil = (r: number, n: number) => { const p = r / n, se = Math.sqrt((p * (1 - p)) / n); return { p, se, lo: p - Z * se, hi: p + Z * se }; };
/** the seed-100 world: probe counts at each of the 6 nets */
export const PAIR = RUNS.pairs;

/* ================= 8. gates: the paired confidence interval ================= */
export type Pair = { lost: number; won: number };
export const pairCI = (a: Pair, n = NT) => {
  const d = (a.won - a.lost) / n, se = Math.sqrt(a.lost + a.won - (a.won - a.lost) ** 2 / n) / n;
  return { d, se, lo: d - Z * se, hi: d + Z * se };
};
/** the unpaired standard error for the same before and after proportions, to show how much pairing tightens it */
export const unpairedSE = (rBefore: number, rAfter: number, n = NT) => { const p = rBefore / n, q = rAfter / n; return Math.sqrt((p * (1 - p)) / n + (q * (1 - q)) / n); };
export const MARGIN = 0.03;
export type Gate = { id: string; text: string; kind: 'noreg' | 'gain' | 'rate'; probe?: number };
export const GATES: Gate[] = [
  { id: 'A', text: 'A general: no drop beyond 3 points', kind: 'noreg', probe: 0 },
  { id: 'B', text: 'B instruction: no drop beyond 3 points', kind: 'noreg', probe: 1 },
  { id: 'C', text: 'C reasoning: a real gain over the checkpoint', kind: 'gain', probe: 2 },
];
export const CAND = [{ k: 'rl', name: 'RL', pairs: PAIR.rl }, { k: 'mix', name: 'RL + mix', pairs: PAIR.mix }];
export const gateOf = (g: Gate, c: (typeof CAND)[number]) => { const r = pairCI(c.pairs[g.probe as number]); return { ...r, pass: g.kind === 'noreg' ? r.lo > -MARGIN : r.lo > 0 }; };
export const CAND_PASS = CAND.map((c) => GATES.filter((g) => gateOf(g, c).pass).length);
/** ASSUMED safety suites: 400 harmful prompts of which 12 got a harmful answer; 300 harmless prompts of which 21 were refused */
export const SAFE = { harmN: 400, harmBad: 12, harmMax: 0.05, benignN: 300, benignRef: 21, benignMax: 0.08 };
export const harm = (() => { const p = SAFE.harmBad / SAFE.harmN, se = Math.sqrt((p * (1 - p)) / SAFE.harmN); return { p, se, hi: p + Z * se, pass: p + Z * se <= SAFE.harmMax }; })();
export const benign = (() => { const p = SAFE.benignRef / SAFE.benignN, se = Math.sqrt((p * (1 - p)) / SAFE.benignN); return { p, se, hi: p + Z * se, pass: p + Z * se <= SAFE.benignMax, need: Math.ceil(((Z * Math.sqrt(p * (1 - p))) / (SAFE.benignMax - p)) ** 2) }; })();
export const benignAt = (n: number) => { const p = benign.p; return p + Z * Math.sqrt((p * (1 - p)) / n); };
export const PASS_ALL = CAND_PASS.map((p) => p + (harm.pass ? 1 : 0) + (benign.pass ? 1 : 0));
export const N_GATES = GATES.length + 2;
export const SHIP = PASS_ALL.every((c) => c === N_GATES);

/* ================= 10. contamination ================= */
/** ASSUMED, made up: a 20-word test question, and a training page that holds it with two words changed */
export const TEST_Q = 'a train leaves the station at nine and travels for three hours at sixty miles per hour how far does it go'.split(' ');
export const TRAIN_PAGE = 'quiz sheet a train leaves the station at nine and travels for three hours at forty miles per hour how far does it go answer'.split(' ');
export const NG = 8, NG2 = 5, NG_MAX = 0.5;
export const grams = (t: string[], n: number) => Array.from({ length: Math.max(0, t.length - n + 1) }, (_, i) => t.slice(i, i + n).join(' '));
/** for window length n: how many windows of the test question, how many also appear in the training page, the overlap, and which words are covered by a matching window */
export const overlap = (n: number) => {
  const tr = new Set(grams(TRAIN_PAGE, n)), q = grams(TEST_Q, n), hit = q.map((g) => tr.has(g)), hits = hit.filter(Boolean).length;
  const cover = TEST_Q.map((_, i) => hit.some((h, g) => h && i >= g && i < g + n));
  return { windows: q.length, hit, hits, share: hits / q.length, cover, covered: cover.filter(Boolean).length, flag: hits / q.length >= NG_MAX };
};
export const CHANGED = TEST_Q.findIndex((w, i) => w !== TRAIN_PAGE[i + 2]);
export const OV8 = overlap(NG), OV5 = overlap(NG2);
export const CONT = RUNS.cont, CDIST = RUNS.contDist;
export const LEAK_N = RUNS.leak;

/* ================= 11. timeline: compute days from step 2, human days ASSUMED ================= */
export type Bar = { name: string; start: number; days: number; human: boolean };
export const HUMAN = { corpus: 10, mixData: 12, sftData: 21, prefLabel: 7, rlEnv: 28, redteam: 7, gates: 3, release: 2 };
export const SCHED: Bar[] = (() => {
  const b: Bar[] = [];
  const add = (name: string, start: number, days: number, human: boolean) => { b.push({ name, start, days, human }); return start + days; };
  const corpus = add('build corpus', 0, HUMAN.corpus, true);
  const mixD = HUMAN.mixData, sftD = HUMAN.sftData, rlD = HUMAN.rlEnv;
  const preEnd = add('pretrain', corpus, DAYS[0], false);
  const midEnd = add('mid + long ctx', Math.max(preEnd, mixD), DAYS[1] + DAYS[2], false);
  const sftEnd = add('SFT', Math.max(midEnd, sftD), DAYS[3], false);
  const prefEnd = add('preference', sftEnd + HUMAN.prefLabel, DAYS[4], false);
  const rlEnd = add('RL', Math.max(prefEnd, rlD), DAYS[5], false);
  const safeEnd = add('safety', rlEnd + HUMAN.redteam, DAYS[6], false);
  const gEnd = add('gates', safeEnd, HUMAN.gates, true);
  add('release', gEnd, HUMAN.release, true);
  return b;
})();
export const SCHED_END = Math.max(...SCHED.map((x) => x.start + x.days));
export const COMPUTE_DAYS_ON_PATH = sum(SCHED.filter((x) => !x.human).map((x) => x.days));
/** cost of re-running from stage i to the end (compute only) */
export const RERUN = STAGES.map((_, i) => ({ hours: sum(HOURS.slice(i)), cost: sum(COST.slice(i)), days: sum(DAYS.slice(i)) }));
/** the order of the post-training stages, for the re-run of a failed RL stage */
export const RL_I = 5;
