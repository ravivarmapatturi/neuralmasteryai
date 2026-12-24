/**
 * LLM pretraining story data. Everything is arithmetic or read from a seeded training script, computed here; no browser imports.
 * ASSUMED (chosen for the example, labelled in the lesson): the six toy documents, the toy hash, the similarity and quality
 * thresholds, the packing context of 8, the batch shape (4 x 2,048 x 8 x 8), the 100-billion-token budget, the learning-rate
 * numbers (peak 3e-4, floor 3e-5, warmup 100 of 1,000), the gradient values, the 7-billion-parameter model on 80 GB cards,
 * the storage speed, the failure interval and the pipeline sizes.
 * COMPUTED: every hash, overlap, count, percentage, schedule value, rounding, byte count, split, bubble and interval below,
 * and every loss from ptrRuns.json (gen-ptr-runs.ts: a 3,066-weight character model, seeded, trained with Adam).
 */
import RUNS from './ptrRuns.json';

export const nz = (v: number, d = 2) => {
  const t = (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d);
  return (t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t).replace('-', '−');
};
export const c = (v: number) => Math.round(v).toLocaleString('en-US');
export const pc = (v: number, d = 1) => `${nz(v * 100, d)}%`;
export const gb = (b: number, d = 1) => nz(b / 1e9, d);
/** scientific notation with a true minus, e.g. 2.605e-4 -> "2.605 × 10⁻⁴" */
export const sci = (v: number, d = 3) => {
  if (v === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(v))), m = v / 10 ** e;
  const sup = (n: number) => String(n).replace('-', '⁻').replace(/\d/g, (x) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+x]);
  return `${nz(m, d)} × 10${sup(e)}`;
};

/* ---------- 1. clean the corpus: dedup and filter ---------- */
export const DOCS = [
  'the cat sat on the mat',
  'Buy cheap pills now!',
  'tea is brewed with hot water',
  'The cat sat on the mat.',
  'the cat sat on a mat',
  'buy cheap pills now',
];
/** lowercase, keep letters and spaces only */
export const norm = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, '').replace(/ +/g, ' ').trim();
export const letterVal = (w: string) => [...w].reduce((a, ch) => a + ch.charCodeAt(0) - 96, 0);
export const HASH_MOD = 97;
export const hashOf = (s: string) => norm(s).split(' ').reduce((a, w) => a + letterVal(w), 0) % HASH_MOD;
export const wordSums = (s: string) => norm(s).split(' ').map(letterVal);
export const DOC_HASH = DOCS.map(hashOf);
/** first doc carrying each normalised text is kept */
export const EXACT_KEEP = DOCS.map((d, i) => DOCS.findIndex((e) => norm(e) === norm(d)) === i);
export const jacc = (a: string, b: string) => {
  const A = new Set(norm(a).split(' ')), B = new Set(norm(b).split(' '));
  const inter = [...A].filter((w) => B.has(w)).length;
  return { inter, union: A.size + B.size - inter, j: inter / (A.size + B.size - inter), a: A.size, b: B.size };
};
export const NEAR_T = 0.8;
export const J_CAT = jacc(DOCS[0], DOCS[4]);
export const J_TEA = jacc(DOCS[0], DOCS[2]);
/** after exact dedup: indices kept, then near-dedup against earlier kept docs */
export const AFTER_EXACT = DOCS.map((_, i) => i).filter((i) => EXACT_KEEP[i]);
export const AFTER_NEAR = AFTER_EXACT.filter((i, k) => !AFTER_EXACT.slice(0, k).some((j) => jacc(DOCS[i], DOCS[j]).j >= NEAR_T));

export const QDOCS = ['tea is brewed with hot water', 'click here click here click here click here', '### 100% !!! 555-1234 ###', 'ok', 'water boils at 100 degrees', 'the the the the cat'];
export const Q_MIN_WORDS = 4, Q_LETTERS = 0.7, Q_UNIQUE = 0.5;
export function qual(s: string) {
  const w = s.split(/\s+/).filter(Boolean), flat = s.replace(/\s/g, ''), letters = (flat.match(/[a-zA-Z]/g) ?? []).length;
  const uniq = new Set(w.map((x) => x.toLowerCase())).size;
  const r = { words: w.length, letters: letters / flat.length, uniq: uniq / w.length, nLetters: letters, nChars: flat.length, nUniq: uniq };
  return { ...r, okWords: r.words >= Q_MIN_WORDS, okLetters: r.letters >= Q_LETTERS, okUniq: r.uniq >= Q_UNIQUE, pass: r.words >= Q_MIN_WORDS && r.letters >= Q_LETTERS && r.uniq >= Q_UNIQUE };
}
export const QUAL = QDOCS.map(qual);
export const Q_PASS = QUAL.filter((q) => q.pass).length;
/** an illustrative funnel for a web crawl: the SHARES are assumed, the arithmetic is exact */
export const FUNNEL = (() => {
  const raw = 1000, steps = [{ n: 'raw crawl', keep: 1 }, { n: 'exact dedup', keep: 0.7 }, { n: 'near dedup', keep: 0.6 }, { n: 'quality filter', keep: 0.5 }];
  let cur = raw; return steps.map((s) => { cur = cur * s.keep; return { n: s.n, left: cur, keep: s.keep }; });
})();

/* ---------- 2. tokenise and pack ---------- */
export const PK_T = 8;
export const PK_DOCS = [6, 4, 8, 5, 7]; // tokens per document, each including its end marker
export const PK_TOTAL = PK_DOCS.reduce((a, b) => a + b, 0);
export const PK_ROWS = Math.ceil(PK_TOTAL / PK_T);
export const PK_PAD_ROWS = PK_DOCS.reduce((a, d) => a + Math.ceil(d / PK_T), 0);
export const PK_PACK_UTIL = PK_TOTAL / (PK_ROWS * PK_T);
export const PK_PAD_UTIL = PK_TOTAL / (PK_PAD_ROWS * PK_T);
export const PK_PRED = PK_T - 1; // each full row gives T-1 (input, target) pairs
/** the stream laid out by token: which doc each token belongs to */
export const PK_STREAM = PK_DOCS.flatMap((d, i) => Array.from({ length: d }, (_, k) => ({ doc: i, eos: k === d - 1 })));
/** the doc page's own example: three documents of 300, 500 and 1,100 tokens in a 2,048 window */
export const PK_BIG = (() => { const docs = [300, 500, 1100], tot = docs.reduce((a, b) => a + b, 0) + 3; return { tot, packed: tot / 2048, padded: tot / (3 * 2048) }; })();
/** a toy sentence for the shift: five tokens, four predictions */
export const SHIFT = ['the', 'cat', 'sat', 'on', 'mat'];

/* ---------- 3. tokens per step, gradient accumulation ---------- */
export const BS = { micro: 4, seq: 2048, accum: 8, dp: 8 };
export const SEQS_PER_STEP = BS.micro * BS.accum * BS.dp;
export const TOK_PER_STEP = SEQS_PER_STEP * BS.seq;
export const TOKENS_TOTAL = 100e9;
export const STEPS_TOTAL = TOKENS_TOTAL / TOK_PER_STEP;
export const MICRO_TOK = BS.micro * BS.seq;
/** sums of one weight's per-token gradients in four micro-batches, and the token counts (assumed) */
export const ACC = { sums: [12, 8, 20, 4], n: [4, 2, 5, 1] };
export const ACC_TRUE = ACC.sums.reduce((a, b) => a + b, 0) / ACC.n.reduce((a, b) => a + b, 0);
export const ACC_MEANS = ACC.sums.map((s, i) => s / ACC.n[i]);
export const ACC_WRONG = ACC_MEANS.reduce((a, b) => a + b, 0) / ACC_MEANS.length;

/* ---------- 4. learning-rate schedule ---------- */
export const LR = { peak: 3e-4, min: 3e-5, warm: 100, total: 1000 };
export const lrAt = (t: number) => (t <= LR.warm ? LR.peak * (t / LR.warm) : LR.min + 0.5 * (LR.peak - LR.min) * (1 + Math.cos((Math.PI * (t - LR.warm)) / (LR.total - LR.warm))));
export const LR_PTS = [1, 25, 50, 100, 325, 550, 775, 1000];
export const cosArg = (t: number) => (t - LR.warm) / (LR.total - LR.warm);

/* ---------- 5. mixed precision ---------- */
export type Fmt = { name: string; exp: number; man: number; minExp: number; maxExp: number };
export const FP16: Fmt = { name: 'fp16', exp: 5, man: 10, minExp: -14, maxExp: 15 };
export const BF16: Fmt = { name: 'bf16', exp: 8, man: 7, minExp: -126, maxExp: 127 };
export const FP32: Fmt = { name: 'fp32', exp: 8, man: 23, minExp: -126, maxExp: 127 };
const rne = (v: number) => { const f = Math.floor(v), d = v - f; return d < 0.5 ? f : d > 0.5 ? f + 1 : f % 2 === 0 ? f : f + 1; };
/** round x to the nearest value a format can hold (ties to even); too big becomes infinity */
export function toFmt(x: number, f: Fmt): number {
  if (x === 0 || !Number.isFinite(x)) return x;
  const a = Math.abs(x), e = Math.max(f.minExp, Math.floor(Math.log2(a))), q = 2 ** (e - f.man), r = rne(a / q) * q;
  return (r > maxOf(f) ? Infinity : r) * Math.sign(x);
}
export const maxOf = (f: Fmt) => (2 - 2 ** -f.man) * 2 ** f.maxExp;
export const minNormal = (f: Fmt) => 2 ** f.minExp;
export const minSub = (f: Fmt) => 2 ** (f.minExp - f.man);
export const epsOf = (f: Fmt) => 2 ** -f.man;
/** spacing of the format just above x */
export const gapAt = (x: number, f: Fmt) => 2 ** (Math.max(f.minExp, Math.floor(Math.log2(Math.abs(x)))) - f.man);
export const TINY_G = 1e-8, SCALE = 1024, BIG_G = 100;
export const G16 = toFmt(TINY_G, FP16), G16S = toFmt(TINY_G * SCALE, FP16), G16BACK = G16S / SCALE, GBF = toFmt(TINY_G, BF16);
export const G16S_UNITS = (TINY_G * SCALE) / minSub(FP16);
export const OVER = BIG_G * SCALE, OVER_HALF = BIG_G * (SCALE / 2);
export const W0 = 0.5, UPD = 1e-4;
export const W_BF = toFmt(W0 + UPD, BF16), W_16 = toFmt(W0 + UPD, FP16), W_32 = toFmt(W0 + UPD, FP32);
export const ACCUM_N = 10000;
export const ACCUM = (() => { let b = W0, h = W0, s = Math.fround(W0); for (let i = 0; i < ACCUM_N; i++) { b = toFmt(b + UPD, BF16); h = toFmt(h + UPD, FP16); s = Math.fround(s + UPD); } return { bf: b, h16: h, f32: s, exact: W0 + ACCUM_N * UPD }; })();

/* ---------- 6. memory per parameter ---------- */
export const BYTES = [
  { n: 'weights, bf16', b: 2, col: 'blu' }, { n: 'gradients, bf16', b: 2, col: 'amb' }, { n: 'master weights, fp32', b: 4, col: 'grn' },
  { n: 'Adam m, fp32', b: 4, col: 'vio' }, { n: 'Adam v, fp32', b: 4, col: 'org' },
];
export const B_PER_PARAM = BYTES.reduce((a, x) => a + x.b, 0);
export const OPT_B = 12; // master + m + v
export const TINY_PARAMS = RUNS.cfg.params;
export const N7 = 7e9, CARD = 80e9;
export const MEM7 = N7 * B_PER_PARAM;

/* ---------- 7. data parallel and ZeRO ---------- */
export const GPUS = 8;
export const ZERO = (n: number, g: number) => [
  { n: 'plain data parallel', per: B_PER_PARAM, note: 'every GPU keeps everything' },
  { n: 'ZeRO-1: shard optimiser', per: 4 + OPT_B / g, note: 'master, m, v split' },
  { n: 'ZeRO-2: + gradients', per: 2 + (2 + OPT_B) / g, note: 'gradients split too' },
  { n: 'ZeRO-3: + weights', per: B_PER_PARAM / g, note: 'weights split too' },
].map((z) => ({ ...z, bytes: z.per * n }));
export const Z_TINY = ZERO(8, 4), Z_7B = ZERO(N7, GPUS);
export const GRAD_B = 2 * N7;
export const COMM_DP = (2 * (GPUS - 1) * GRAD_B) / GPUS; // ring all-reduce: each GPU sends 2(g-1)/g of the buffer
export const COMM_Z3 = (3 * (GPUS - 1) * GRAD_B) / GPUS; // all-gather forward, all-gather backward, reduce-scatter

/* ---------- 8. tensor and pipeline parallel ---------- */
export const TP = { x: [1, 2], W: [[1, 2, 3, 4], [5, 6, 7, 8]] };
export const TP_Y = [0, 1, 2, 3].map((j) => TP.x[0] * TP.W[0][j] + TP.x[1] * TP.W[1][j]);
export const TP_COL = [[0, 1], [2, 3]].map((cols) => cols.map((j) => TP_Y[j]));
export const TP_ROW = TP.x.map((xv, r) => TP.W[r].map((w) => xv * w));
export const bubble = (p: number, m: number) => (p - 1) / (m + p - 1);
export const PP_P = 4;
export const PP_M = [1, 4, 8, 32];
/** forward-only schedule: at slot t, stage s works on microbatch t - s (if it exists) */
export const ppGrid = (p: number, m: number) => Array.from({ length: p }, (_, s) => Array.from({ length: m + p - 1 }, (_, t) => (t - s >= 0 && t - s < m ? t - s : -1)));

/* ---------- 9. the seeded tiny run ---------- */
export const R = RUNS.runs as Record<string, { evalC: number[]; batchL: number[]; gnorm: number[]; clipped: number; skipped: number; rolled: number; lostSteps: number; final: number; min: number; peak: number; warm: number; cosine: boolean; clip: number | null }>;
export const SPK = RUNS.spike as Record<string, { batchL: number[]; gnorm: number[] }>;
export const CFG = RUNS.cfg;
export const UNIFORM = Math.log(CFG.V);
export const PPL = (l: number) => Math.exp(l);
export const EXAMPLES_SEEN = CFG.STEPS * CFG.B;
export const WILD_SEEDS = ['wild', 'wild8', 'wild9', 'wild10'], WILD_NW = ['wildnowarm', 'wildnowarm8', 'wildnowarm9', 'wildnowarm10'];
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
export const WILD = { warm: WILD_SEEDS.map((k) => R[k].final), none: WILD_NW.map((k) => R[k].final) };
export const WILD_MEAN = { warm: mean(WILD.warm), none: mean(WILD.none) };
export const WILD_WINS = WILD.warm.filter((v, i) => v < WILD.none[i]).length;
/** first eval index at which the loss is under x */
export const evalStepBelow = (k: string, x: number) => R[k].evalC.findIndex((v) => v < x) * CFG.EVERY;

/* ---------- 10. spikes ---------- */
export const CLIP_G = [3, 4];
export const CLIP_NORM = Math.hypot(CLIP_G[0], CLIP_G[1]);
export const CLIP_AT = 1;
export const CLIP_OUT = CLIP_G.map((g) => (g * CLIP_AT) / CLIP_NORM);
export const BAD = { from: 300, to: 319 };
export const SPIKE_X = 2.5;
export const SPK_PEAK = Math.max(...SPK.badNone.batchL);
export const SPK_NORMAL = mean(SPK.base.batchL.slice(0, 10));
/** evaluation loss right after the bad shard (step 320) and at the end, per guard */
export const AT320 = (k: string) => R[k].evalC[32];
export const BAD_RUNS = ['badNoClip', 'badNone', 'badSkip', 'badRollback'] as const;

/* ---------- 11. checkpoints ---------- */
export const CK = { bytesPerParam: OPT_B, write: 4e9, mtbf: 6 * 3600, step: 3, every: 600 };
export const CK_BYTES = N7 * CK.bytesPerParam;
export const CK_COST = CK_BYTES / CK.write;
export const young = (cost: number, mtbf: number) => Math.sqrt(2 * cost * mtbf);
export const CK_OPT = young(CK_COST, CK.mtbf);
export const ckOverhead = (T: number) => CK_COST / T + T / (2 * CK.mtbf);
export const CK_TRY = [60, CK_OPT, 7200];
export const CK_TINY = TINY_PARAMS * OPT_B;
/** a failure at minute 37 with a checkpoint every 10 minutes */
export const CK_HAND = { every: 10, fail: 37, last: Math.floor(37 / 10) * 10, lost: 37 - Math.floor(37 / 10) * 10 };
export const RECOMPUTE = 2 / 6; // one extra forward pass on top of 2ND + 4ND
