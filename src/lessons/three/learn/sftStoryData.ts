/**
 * Every number in the supervised fine-tuning lesson.
 * Typed in and labelled where shown (assumed): the made-up next-token chances of the base and tuned model, the toy vocabulary ids, the
 * per-token losses of the two averaging examples, the lengths of the packing example, the source sizes and target weights of the mixture,
 * the dataset size and peak learning rate of the schedule, the one training row of the hand step, the twenty judgments' labels come from the baked run.
 * Computed here: every product, sum, count, share, schedule value, softmax, gradient and confidence interval.
 * Baked by scripts/gen-sft-runs.ts into sftRuns.json: 10 seeded tiny fine-tuning worlds (8 tokens, 10 features, 80 weights), epoch curves,
 * sweeps of learning rate, data size, label noise and replay, and win counts. Every shuffle is Fisher-Yates with a seeded generator.
 */
import RUNS from './sftRuns.json';

export { V, D, BATCH, EPOCHS, SHIFT, N_VAL } from './sftSim.ts';
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);
export const pc = (v: number, d = 0) => `${f2(v * 100, d)}%`;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const ci = (v: number) => Math.round(v).toLocaleString('en-US');
export const nt = (v: number) => f2(v, 3).replace(/0+$/, '').replace(/\.$/, '');
export const nll = (p: number) => -Math.log(p);

/* ================= baked runs ================= */
export type Stat = { n: number; rows: number; epoch: number[]; tr: number[]; val: number[]; base: number[]; best: number; bestVal: number; bestBase: number; finVal: number; finValSd: number; finBase: number; finTr: number; perBest: number[]; bestValSd: number };
export const SEEDS = RUNS.seeds;
export const MAIN = RUNS.main as unknown as Stat;
export const LRS = RUNS.lrs as unknown as (Stat & { lr: number })[];
export const SIZES = RUNS.sizes as unknown as Stat[];
export const QUAL = RUNS.quality as unknown as Record<'clean48' | 'clean192' | 'noisy48' | 'noisy192', Stat>;
export const REPLAY = RUNS.replay as unknown as (Stat & { m: number; epochs: number })[];
export const FLOOR = RUNS.floor as { sft: number; base: number };
export const VAL0 = MAIN.val[0], BASE0 = MAIN.base[0];
export const GAP0 = VAL0 - FLOOR.sft;
export const BEST_E = MAIN.best, MAX_E = RUNS.epochs;
export const ROWS_PER_EPOCH = 48, STEPS_PER_EPOCH = ROWS_PER_EPOCH / RUNS.batch;
export const CLOSED = (v: number) => (VAL0 - v) / GAP0;

/* ================= 1. one prompt, two models ================= */
export const S1 = {
  prompt: 'What is the capital of France?',
  /** assumed chances of the first token after the prompt; "other" is the rest */
  first: [
    { tok: 'What', base: 0.31, tuned: 0.01 }, { tok: '\\n', base: 0.18, tuned: 0.01 }, { tok: 'The', base: 0.12, tuned: 0.62 }, { tok: 'Paris', base: 0.09, tuned: 0.21 },
  ],
  /** assumed chance of each token of the answer "The capital is Paris. <|end|>" given everything before it */
  ans: ['The', ' capital', ' is', ' Paris', '.', '<|end|>'],
  pBase: [0.12, 0.2, 0.35, 0.3, 0.25, 0.002],
  pTuned: [0.62, 0.55, 0.7, 0.6, 0.8, 0.85],
  /** assumed: what the base model gives to " Paris" after the sentence-style prefix "The capital of France is" */
  pPrefix: 0.8,
};
export const S1_OTHER = { base: 1 - sum(S1.first.map((r) => r.base)), tuned: 1 - sum(S1.first.map((r) => r.tuned)) };
export const S1_NLL = { base: S1.pBase.map(nll), tuned: S1.pTuned.map(nll) };
export const S1_SUM = { base: sum(S1_NLL.base), tuned: sum(S1_NLL.tuned) };
export const S1_PROD = { base: S1.pBase.reduce((a, b) => a * b, 1), tuned: S1.pTuned.reduce((a, b) => a * b, 1) };
export const S1_MEAN = { base: S1_SUM.base / 6, tuned: S1_SUM.tuned / 6 };
export const S1_RATIO = S1_PROD.tuned / S1_PROD.base;
/** chance the first token begins an answer (The or Paris) */
export const S1_START = { base: S1.first[2].base + S1.first[3].base, tuned: S1.first[2].tuned + S1.first[3].tuned };

/* ================= 2. chat template and special tokens ================= */
export const VOCAB: Record<string, number> = { '<|bos|>': 1, '<|end|>': 2, '<|system|>': 3, '<|user|>': 4, '<|assistant|>': 5, Be: 812, ' brief': 3207, '.': 13, Capital: 5521, ' of': 9, ' France': 2101, '?': 30, Paris: 4406 };
export type Tk = { t: string; role: 'tpl' | 'sys' | 'usr' | 'ast' };
export const S2_TOKS: Tk[] = [
  { t: '<|bos|>', role: 'tpl' },
  { t: '<|system|>', role: 'tpl' }, { t: 'Be', role: 'sys' }, { t: ' brief', role: 'sys' }, { t: '.', role: 'sys' }, { t: '<|end|>', role: 'tpl' },
  { t: '<|user|>', role: 'tpl' }, { t: 'Capital', role: 'usr' }, { t: ' of', role: 'usr' }, { t: ' France', role: 'usr' }, { t: '?', role: 'usr' }, { t: '<|end|>', role: 'tpl' },
  { t: '<|assistant|>', role: 'tpl' }, { t: 'Paris', role: 'ast' }, { t: '.', role: 'ast' }, { t: '<|end|>', role: 'tpl' },
];
export const S2_N = S2_TOKS.length;
export const S2_IDS = S2_TOKS.map((q) => VOCAB[q.t]);
export const S2_TPL = S2_TOKS.filter((q) => q.role === 'tpl').length;
export const S2_CONTENT = S2_N - S2_TPL;
export const S2_SYS = S2_TOKS.filter((q) => q.role === 'sys').length, S2_USR = S2_TOKS.filter((q) => q.role === 'usr').length, S2_AST = S2_TOKS.filter((q) => q.role === 'ast').length;
/** positions whose next-token prediction is trained: the assistant words and the closing end token (the target is the token itself) */
export const S2_TRAINED = S2_AST + 1;
/** one more pair of turns adds user (marker + 4 + end) and assistant (marker + 2 + end) */
export const S2_PAIR = { tokens: 6 + 4, content: 6 };
export const S2_TURNS = [1, 2, 5, 10].map((k) => { const tokens = 1 + 5 + k * S2_PAIR.tokens, content = 3 + k * S2_PAIR.content; return { k, tokens, content, over: tokens - content }; });

/* ================= 3. averaging the loss ================= */
export const S3 = { A: [0.4, 1.2, 0.6], B: [0.9, 1.1, 0.8, 1.3, 1.0, 0.7, 1.2, 1.0] };
export const S3_SA = sum(S3.A), S3_SB = sum(S3.B), S3_NA = S3.A.length, S3_NB = S3.B.length, S3_N = S3_NA + S3_NB;
export const S3_MA = S3_SA / S3_NA, S3_MB = S3_SB / S3_NB;
export const S3_TOKMEAN = (S3_SA + S3_SB) / S3_N, S3_EXMEAN = (S3_MA + S3_MB) / 2;
/** weight of one token in the gradient under each rule */
export const S3_W = { tokA: 1 / S3_N, tokB: 1 / S3_N, exA: 1 / (2 * S3_NA), exB: 1 / (2 * S3_NB) };
export const S3_SHARE_B = S3_NB / S3_N;
export const S3_MOM = (S3_MA + S3_MB) / 2;

/* ================= 4. padding and packing ================= */
export const S4_LEN = [5, 9, 3, 12, 7, 4, 10, 6];
export const S4_MAX = 16;
export const S4_TOTAL = sum(S4_LEN);
export const S4_PAD_BATCH = Math.max(...S4_LEN);
export const S4_SLOTS_BATCH = S4_LEN.length * S4_PAD_BATCH, S4_SLOTS_FIXED = S4_LEN.length * S4_MAX;
export const S4_WASTE_BATCH = S4_SLOTS_BATCH - S4_TOTAL, S4_WASTE_FIXED = S4_SLOTS_FIXED - S4_TOTAL;
/** first-fit decreasing into bins of S4_MAX; each bin lists example numbers (1-based, original order) */
export function ffd(len: number[], cap: number) {
  const order = len.map((l, i) => ({ l, i })).sort((a, b) => b.l - a.l || a.i - b.i), bins: { items: { l: number; i: number }[]; used: number }[] = [];
  for (const o of order) { const b = bins.find((q) => q.used + o.l <= cap); if (b) { b.items.push(o); b.used += o.l; } else bins.push({ items: [o], used: o.l }); }
  return bins;
}
export const S4_BINS = ffd(S4_LEN, S4_MAX);
export const S4_SLOTS_PACK = S4_BINS.length * S4_MAX, S4_WASTE_PACK = S4_SLOTS_PACK - S4_TOTAL;
export const S4_BLOCKS = [4, 3, 5];
export const S4_T = sum(S4_BLOCKS);
export const S4_CAUSAL = (S4_T * (S4_T + 1)) / 2;
export const S4_ALLOWED = sum(S4_BLOCKS.map((l) => (l * (l + 1)) / 2));
export const S4_LEAK = S4_CAUSAL - S4_ALLOWED;
/** block id of position p, and its position id inside its own example */
export const S4_BLK = S4_BLOCKS.flatMap((l, b) => Array.from({ length: l }, () => b));
export const S4_POS = S4_BLOCKS.flatMap((l) => Array.from({ length: l }, (_, i) => i));
/** the last token of an example must not be trained to predict the first token of the next one */
export const S4_BOUNDARIES = S4_BLOCKS.length - 1;

/* ================= 5. data mixture ================= */
export const S5 = [
  { name: 'general chat', ex: 60000, avg: 300, w: 0.5 },
  { name: 'code', ex: 20000, avg: 450, w: 0.25 },
  { name: 'maths', ex: 8000, avg: 250, w: 0.15 },
  { name: 'safety', ex: 2000, avg: 150, w: 0.1 },
].map((s) => ({ ...s, tok: s.ex * s.avg }));
export const S5_EX = sum(S5.map((s) => s.ex)), S5_TOK = sum(S5.map((s) => s.tok));
export const S5_BUDGET = 40e6;
export const S5_READ = S5.map((s) => S5_BUDGET * s.w);
export const S5_EPOCHS = S5.map((s, i) => S5_READ[i] / s.tok);
export const S5_CAP = 4;
/** cap every source at S5_CAP epochs, give the freed tokens to the uncapped sources in proportion to their weights */
export const S5_CAPPED = (() => {
  const room = S5.map((s) => S5_CAP * s.tok), read = S5_READ.map((r, i) => Math.min(r, room[i]));
  let free = S5_BUDGET - sum(read);
  const open = S5.map((_, i) => read[i] < room[i]);
  const wsum = sum(S5.map((s, i) => (open[i] ? s.w : 0)));
  const out = read.map((r, i) => (open[i] ? r + (free * S5[i].w) / wsum : r));
  free = 0;
  return out;
})();
export const S5_CAPPED_EP = S5.map((s, i) => S5_CAPPED[i] / s.tok);
export const S5_CAPPED_W = S5_CAPPED.map((v) => v / S5_BUDGET);

/* ================= 6. epochs, batch, learning rate ================= */
export const S6 = { n: 12000, avgTok: 400, batch: 32, micro: 4, accum: 8, epochs: 3, peak: 2e-5, floorFrac: 0.1, warmFrac: 0.05, pretrainPeak: 3e-4 };
export const S6_SPE = S6.n / S6.batch, S6_STEPS = S6_SPE * S6.epochs, S6_TOK_STEP = S6.batch * S6.avgTok, S6_TOK = S6_TOK_STEP * S6_STEPS;
export const S6_WARM = Math.round(S6_STEPS * S6.warmFrac);
export const S6_LRMIN = S6.peak * S6.floorFrac;
export const lrAt = (s: number) => (s < S6_WARM ? (S6.peak * s) / S6_WARM : S6_LRMIN + 0.5 * (S6.peak - S6_LRMIN) * (1 + Math.cos((Math.PI * (s - S6_WARM)) / (S6_STEPS - S6_WARM))));
export const S6_AT = [0, 28, 56, 400, 800, 1125].map((s) => ({ s, lr: lrAt(s) }));
export const S6_RATIO = S6.pretrainPeak / S6.peak;
export const S6_BATCH2 = { batch: 64, spe: S6.n / 64, steps: (S6.n / 64) * S6.epochs, lr: S6.peak * Math.sqrt(2) };
export const S6_CURVE = Array.from({ length: 56 }, (_, i) => { const s = Math.round((i / 55) * S6_STEPS); return [s, lrAt(s)] as [number, number]; });

/* ================= 7. one softmax step by hand ================= */
export const S7 = { names: ['Paris', 'Rome', 'Lyon'], x: [1.0, 0.5], W: [[0.2, 0.4], [0.6, -0.2], [-0.4, 0.2]], y: 0, lr: 0.5 };
const smx = (z: number[]) => { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = sum(e); return e.map((v) => v / s); };
export const S7_Z = S7.W.map((r) => r[0] * S7.x[0] + r[1] * S7.x[1]);
export const S7_E = S7_Z.map(Math.exp), S7_SUM = sum(S7_E);
export const S7_P = smx(S7_Z);
export const S7_LOSS = nll(S7_P[S7.y]);
export const S7_D = S7_P.map((p, a) => p - (a === S7.y ? 1 : 0));
export const S7_G = S7_D.map((d) => S7.x.map((xk) => d * xk));
export const S7_WN = S7.W.map((r, a) => r.map((w, k) => w - S7.lr * S7_G[a][k]));
export const S7_ZN = S7_WN.map((r) => r[0] * S7.x[0] + r[1] * S7.x[1]);
export const S7_PN = smx(S7_ZN);
export const S7_LOSSN = nll(S7_PN[S7.y]);

/* ================= 9. data quality and quantity ================= */
export const S9_ROWS = [
  'What is the capital of France?', 'what is the capital of france', 'What is the capital of France?', 'How do I reverse a list?', 'How do I reverse a list in Python?', 'Name a prime above 10.',
  'name a prime above 10', 'Who wrote Hamlet?', 'Who wrote Hamlet?', 'Convert 5 km to miles.',
];
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
export const S9_EXACT = new Set(S9_ROWS).size, S9_NORM = new Set(S9_ROWS.map(norm)).size;
const words = (s: string) => new Set(norm(s).split(' '));
export const jac = (a: string, b: string) => { const A = words(a), B = words(b), i = [...A].filter((w) => B.has(w)).length; return { i, u: A.size + B.size - i, j: i / (A.size + B.size - i) }; };
export const S9_J = jac(S9_ROWS[3], S9_ROWS[4]);
export const S9_THR = 0.8;
export const S9_NOISE = 0.4, S9_CLEAN192 = 192 * (1 - S9_NOISE);
export const S9_DUP = { unique: 48, copies: 4, rows: 48 * 4 };

/* ================= 10. forgetting and replay ================= */
export const BASE_AT = (e: number) => MAIN.base[e];
export const REPLAY_FRAC = (r: { m: number }) => r.m / (48 + r.m);

/* ================= 11. win rate with a confidence interval ================= */
export type Tally = { win: number; tie: number; loss: number };
export const WIN = RUNS.win as unknown as Record<'tunedVsBase' | 'overVsTuned' | 'overVsBase' | 'bigVsBase', { first: Tally; pooled: Tally; ex20: string }> & { early: number };
export const rate = (t: Tally) => (t.win + 0.5 * t.tie) / (t.win + t.tie + t.loss);
export const nOf = (t: Tally) => t.win + t.tie + t.loss;
export const se = (t: Tally) => { const p = rate(t); return Math.sqrt((p * (1 - p)) / nOf(t)); };
export const ciOf = (t: Tally): [number, number] => [rate(t) - 1.96 * se(t), rate(t) + 1.96 * se(t)];
export const cnt = (s: string): Tally => ({ win: [...s].filter((c) => c === 'W').length, tie: [...s].filter((c) => c === 'T').length, loss: [...s].filter((c) => c === 'L').length });
export const S11_EX = cnt(WIN.bigVsBase.ex20);
export const needN = (p: number, h: number) => Math.ceil((1.96 ** 2 * p * (1 - p)) / (h * h));
