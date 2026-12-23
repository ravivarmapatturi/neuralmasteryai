/**
 * LLM evaluation + serving story data. Everything is arithmetic or a seeded simulation, computed here; no browser imports.
 * ASSUMED (chosen for the example, labelled in the lesson): the toy corpus, the six graded answers, the judge model, the paired
 * question counts, the five logits, the accelerator figures (80 GB, 3.35 TB/s, 1,000 TFLOP/s: round numbers), the 8-billion-
 * parameter model shape, request lengths, block size, draft/target distributions and draft cost, the weight group.
 * COMPUTED: every probability, interval, byte count, fit count, step count, speed-up and rounding error below.
 */
export const nz = (v: number, d = 2) => {
  const t = (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d);
  return (t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t).replace('-', '−');
};
export const c = (v: number) => Math.round(v).toLocaleString('en-US');
export const pc = (v: number, d = 1) => `${nz(v * 100, d)}%`;
export const gb = (b: number, d = 1) => nz(b / 1e9, d);

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (u: () => number) => Math.sqrt(-2 * Math.log(Math.max(1e-12, u()))) * Math.cos(2 * Math.PI * u());
/** Fisher-Yates, in place */
export function shuffle<T>(a: T[], u: () => number): T[] {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------- 1. probability is not truth: a counting model ---------- */
export const CORPUS = { sydney: 6, canberra: 2 };
export const P_SYD = CORPUS.sydney / (CORPUS.sydney + CORPUS.canberra);
export const P_CAN = 1 - P_SYD;
/** the greedy answer's tokens and the model's chance for each (after the city, the text is the same in every line) */
export const ANSWER = [{ t: 'sydney', p: P_SYD }, { t: 'according', p: 1 }, { t: 'to', p: 1 }, { t: 'the', p: 1 }, { t: 'memo', p: 1 }, { t: '</s>', p: 1 }];
export const ANSWER_P = ANSWER.reduce((a, x) => a * x.p, 1);
/** error compounding: a model right 97% of the time per token, over n tokens */
export const STEP_OK = 0.97;
export const COMPOUND = [1, 10, 50, 100].map((n) => ({ n, p: STEP_OK ** n }));

/* ---------- 2. grading: code, judge, people ---------- */
export const REF = 'Tuesday';
export type Graded = { a: string; human: boolean; exact: boolean; contains: boolean; judge: boolean };
export const GRADED: Graded[] = [
  { a: 'Tuesday', human: true, exact: true, contains: true, judge: true },
  { a: "It's on Tuesday", human: true, exact: false, contains: true, judge: true },
  { a: 'tuesday.', human: true, exact: false, contains: true, judge: true },
  { a: 'Tuesday at 3pm', human: true, exact: false, contains: true, judge: false },
  { a: 'Wednesday', human: false, exact: false, contains: false, judge: false },
  { a: 'Not Tuesday, Monday', human: false, exact: false, contains: true, judge: false },
];
const cnt = (f: (g: Graded) => boolean) => GRADED.filter(f).length;
export const G = {
  n: GRADED.length,
  human: cnt((g) => g.human),
  exact: cnt((g) => g.exact),
  contains: cnt((g) => g.contains),
  judge: cnt((g) => g.judge),
  exactAgree: cnt((g) => g.exact === g.human),
  containsAgree: cnt((g) => g.contains === g.human),
  judgeAgree: cnt((g) => g.judge === g.human),
  containsFalsePos: cnt((g) => g.contains && !g.human),
  exactFalseNeg: cnt((g) => !g.exact && g.human),
};

/* ---------- 3. judge position bias: seeded simulation ---------- */
export const JB = { n: 400, bias: 0.5, sigma: 0.7, gapSd: 0.6, seed: 4101 };
export type JPair = { i: number; gap: number; first: boolean; swapped: boolean; consistent: boolean; winner: string };
export function judgeRun(n = JB.n, bias = JB.bias): { pairs: JPair[]; firstRate: number; consistent: number; flipped: number } {
  const u = mulberry(JB.seed);
  const pairs: JPair[] = [];
  for (let i = 0; i < n; i++) {
    const gap = gauss(u) * JB.gapSd; // quality of X minus quality of Y
    const s1 = gap + bias + gauss(u) * JB.sigma; // X shown first
    const s2 = -gap + bias + gauss(u) * JB.sigma; // Y shown first
    const xFirstWins = s1 > 0, yFirstWins = s2 > 0;
    const verdict1 = xFirstWins ? 'X' : 'Y', verdict2 = yFirstWins ? 'Y' : 'X';
    pairs.push({ i, gap, first: xFirstWins, swapped: yFirstWins, consistent: verdict1 === verdict2, winner: verdict1 === verdict2 ? verdict1 : '?' });
  }
  const firstRate = pairs.reduce((a, p) => a + (p.first ? 1 : 0) + (p.swapped ? 1 : 0), 0) / (2 * n);
  const consistent = pairs.filter((p) => p.consistent).length;
  return { pairs, firstRate, consistent, flipped: n - consistent };
}
export const JB_RUN = judgeRun();
export const JB_FAIR = judgeRun(JB.n, 0);
export const JB_HAND = JB_RUN.pairs.slice(0, 6);
/** share of consistent pairs where the judged winner is the truly better answer */
export const JB_ACC = JB_RUN.pairs.filter((p) => p.consistent).filter((p) => (p.winner === 'X') === (p.gap > 0)).length / JB_RUN.consistent;

/* ---------- 4. how much to trust one accuracy ---------- */
export const ACC = { p: 0.7, n: 50, v1: 34, v2: 35, z: 1.96 };
export const accSe = (p: number, n: number) => Math.sqrt((p * (1 - p)) / n);
export const accCi = (p: number, n: number) => ACC.z * accSe(p, n);
export const CI_N = [50, 100, 400, 900].map((n) => ({ n, se: accSe(ACC.p, n), hw: accCi(ACC.p, n) }));
export const N_FOR_3PT = Math.ceil((ACC.z ** 2 * ACC.p * (1 - ACC.p)) / 0.03 ** 2);
export const N_FOR_1PT = Math.ceil((ACC.z ** 2 * ACC.p * (1 - ACC.p)) / 0.01 ** 2);

/* ---------- 5. paired comparison and the bootstrap ---------- */
export type Pair = { n: number; both: number; only2: number; only1: number; none: number };
export const PAIR50: Pair = { n: 50, both: 29, only2: 6, only1: 5, none: 10 };
export const PAIR1000: Pair = { n: 1000, both: 590, only2: 105, only1: 60, none: 245 };
export const pairDiff = (p: Pair) => (p.only2 - p.only1) / p.n;
export const pairVar = (p: Pair) => (p.only2 + p.only1) / p.n - pairDiff(p) ** 2;
export const pairSe = (p: Pair) => Math.sqrt(pairVar(p) / p.n);
export const pairCi = (p: Pair): [number, number] => [pairDiff(p) - 1.96 * pairSe(p), pairDiff(p) + 1.96 * pairSe(p)];
export const unpairedSe = (p: Pair) => { const a = (p.both + p.only2) / p.n, b = (p.both + p.only1) / p.n; return Math.sqrt((a * (1 - a)) / p.n + (b * (1 - b)) / p.n); };
function items(p: Pair): number[] { return [...Array(p.only2).fill(1), ...Array(p.only1).fill(-1), ...Array(p.both + p.none).fill(0)]; }
export const BOOT_B = 4000;
export function bootstrap(p: Pair, seed: number, B = BOOT_B) {
  const u = mulberry(seed), d = items(p), n = d.length;
  const diffs: number[] = [];
  const first: { plus: number; minus: number; diff: number }[] = [];
  for (let b = 0; b < B; b++) {
    let s = 0, plus = 0, minus = 0;
    for (let i = 0; i < n; i++) { const v = d[Math.floor(u() * n)]; s += v; if (v === 1) plus++; else if (v === -1) minus++; }
    diffs.push(s / n);
    if (b < 3) first.push({ plus, minus, diff: s / n });
  }
  const sorted = [...diffs].sort((a, b) => a - b);
  return { diffs, first, lo: sorted[Math.floor(0.025 * B)], hi: sorted[Math.floor(0.975 * B) - 1], below0: diffs.filter((x) => x <= 0).length / B };
}
export const BOOT50 = bootstrap(PAIR50, 7001);
export const BOOT1000 = bootstrap(PAIR1000, 7002);
/** histogram of bootstrap differences (in points) over a fixed range */
export function hist(diffs: number[], lo: number, hi: number, bins: number) {
  const h = new Array(bins).fill(0);
  for (const d of diffs) { const k = Math.floor(((d - lo) / (hi - lo)) * bins); if (k >= 0 && k < bins) h[k]++; }
  return h;
}

/* ---------- 6. one token: logits, softmax, temperature, top-k, top-p, loss ---------- */
export const VOC = ['Paris', 'Lyon', 'the', 'a', 'Berlin'];
export const LOGIT = [4.0, 2.5, 2.0, 1.0, 0.5];
export const softmax = (z: number[], T = 1) => { const m = Math.max(...z); const e = z.map((x) => Math.exp((x - m) / T)); const s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); };
export const EXPS = LOGIT.map((z) => Math.exp(z));
export const EXPS_SUM = EXPS.reduce((a, b) => a + b, 0);
export const P_T1 = softmax(LOGIT, 1);
export const P_T05 = softmax(LOGIT, 0.5);
export const P_T2 = softmax(LOGIT, 2);
export const entropy = (p: number[]) => -p.reduce((a, x) => a + (x > 0 ? x * Math.log2(x) : 0), 0);
export const ORDER = [0, 1, 2, 3, 4]; // already sorted by logit
export const TOPK = 2;
export const TOPK_P = (() => { const keep = P_T1.slice(0, TOPK); const s = keep.reduce((a, b) => a + b, 0); return P_T1.map((x, i) => (i < TOPK ? x / s : 0)); })();
export const TOPK_MASS = P_T1.slice(0, TOPK).reduce((a, b) => a + b, 0);
export const TOPP = 0.9;
export const NUC = (() => { let cum = 0; const out: { i: number; cum: number }[] = []; for (let i = 0; i < P_T1.length; i++) { cum += P_T1[i]; out.push({ i, cum }); if (cum >= TOPP) break; } return out; })();
export const NUC_P = (() => { const keep = NUC.length; const s = P_T1.slice(0, keep).reduce((a, b) => a + b, 0); return P_T1.map((x, i) => (i < keep ? x / s : 0)); })();
export const LOSS_PARIS = -Math.log(P_T1[0]);
export const LOSS_LYON = -Math.log(P_T1[1]);
export const PPL_PARIS = Math.exp(LOSS_PARIS);
/** seeded sampling counts after 1000 draws from each rule */
export function drawCounts(p: number[], n: number, seed: number) { const u = mulberry(seed); const cn = p.map(() => 0); for (let i = 0; i < n; i++) { let r = u(), k = 0; while (k < p.length - 1 && r >= p[k]) { r -= p[k]; k++; } cn[k]++; } return cn; }
export const DRAW = { t1: drawCounts(P_T1, 1000, 11), t05: drawCounts(P_T05, 1000, 12), t2: drawCounts(P_T2, 1000, 13), k: drawCounts(TOPK_P, 1000, 14), pp: drawCounts(NUC_P, 1000, 15) };

/* ---------- 7. decode is memory-bound ---------- */
export const HW = { memB: 80e9, bw: 3.35e12, flops: 1e15 };
export const MODEL = { params: 8e9, wB: 2, layers: 32, kvHeads: 8, dHead: 128 };
export const W_BYTES = MODEL.params * MODEL.wB;
export const T_READ = W_BYTES / HW.bw; // seconds to read all weights once
export const TOK_S_1 = 1 / T_READ;
export const FLOP_TOK = 2 * MODEL.params;
export const T_FLOP = FLOP_TOK / HW.flops;
export const BALANCE = HW.flops / HW.bw; // FLOPs per byte the chip can afford
export const FLOP_PER_BYTE_1 = FLOP_TOK / W_BYTES; // batch 1: 2 FLOPs per 2-byte weight
export const BATCH_ROWS = [1, 8, 64, 256].map((b) => ({ b, tokS: Math.min(b / T_READ, HW.flops / FLOP_TOK), fpb: b * FLOP_PER_BYTE_1, compute: b * T_FLOP > T_READ }));
export const FREE_B = HW.memB - W_BYTES;

/* ---------- 8. the KV cache ---------- */
export const KV_TOK = 2 * MODEL.layers * MODEL.kvHeads * MODEL.dHead * MODEL.wB; // bytes per token
export const KV_CTX = [4096, 32768, 131072].map((len) => ({ len, bytes: len * KV_TOK, fit: Math.floor(FREE_B / (len * KV_TOK)) }));
/** key/value projections computed to emit n tokens with and without a cache (one projection per token per step) */
export const kvWork = (n: number) => ({ noCache: (n * (n + 1)) / 2, cache: n });
export const KV_N = 100;
export const ATT_READ_4K = 4096 * KV_TOK;
export const ATT_VS_W = ATT_READ_4K / W_BYTES;
export const ATT_128K_VS_W = (131072 * KV_TOK) / W_BYTES;

/* ---------- 9. static and continuous batching ---------- */
export type Seg = { r: number; slot: number; start: number; end: number };
export function staticSched(lens: number[], slots: number): { segs: Seg[]; steps: number } {
  const segs: Seg[] = []; let t = 0;
  for (let g = 0; g < lens.length; g += slots) {
    const grp = lens.slice(g, g + slots), len = Math.max(...grp);
    grp.forEach((l, k) => segs.push({ r: g + k, slot: k, start: t, end: t + l }));
    t += len;
  }
  return { segs, steps: t };
}
export function contSched(lens: number[], slots: number): { segs: Seg[]; steps: number } {
  const free = new Array(slots).fill(0); const segs: Seg[] = [];
  lens.forEach((l, r) => { let k = 0; for (let s = 1; s < slots; s++) if (free[s] < free[k]) k = s; segs.push({ r, slot: k, start: free[k], end: free[k] + l }); free[k] += l; });
  return { segs, steps: Math.max(...free) };
}
export const BAT_HAND = [4, 12, 5, 9, 3, 7];
export const BAT_SLOTS = 3;
export const BAT_ST = staticSched(BAT_HAND, BAT_SLOTS);
export const BAT_CT = contSched(BAT_HAND, BAT_SLOTS);
export const BAT_WORK = BAT_HAND.reduce((a, b) => a + b, 0);
export const util = (steps: number, slots: number, work: number) => work / (steps * slots);
export const BIG = (() => {
  const u = mulberry(9101);
  const lens = Array.from({ length: 64 }, () => 4 + Math.floor(u() * u() * 120));
  const slots = 8, st = staticSched(lens, slots), ct = contSched(lens, slots), work = lens.reduce((a, b) => a + b, 0);
  return { lens, slots, st, ct, work, mean: work / lens.length, max: Math.max(...lens) };
})();

/* ---------- 10. PagedAttention ---------- */
export const BLOCK = 16;
export const BLOCK_B = BLOCK * KV_TOK;
export const MAXLEN = 4096;
export const PG_HAND = [37, 180, 700, 1500];
export const blocksFor = (len: number) => Math.ceil(len / BLOCK);
export const PG_ROWS = PG_HAND.map((len) => ({ len, blocks: blocksFor(len), slack: blocksFor(len) * BLOCK - len, resBytes: MAXLEN * KV_TOK, usedBytes: len * KV_TOK, pagedBytes: blocksFor(len) * BLOCK_B }));
export const PG_POOL = Math.floor(FREE_B / BLOCK_B); // blocks
export const PG_BIG = (() => {
  const u = mulberry(9202);
  const lens = Array.from({ length: 300 }, () => Math.min(MAXLEN, 40 + Math.floor(-Math.log(Math.max(1e-9, u())) * 450)));
  const mean = lens.reduce((a, b) => a + b, 0) / lens.length;
  const meanBlocks = lens.reduce((a, l) => a + blocksFor(l), 0) / lens.length;
  const fitRes = Math.floor(FREE_B / (MAXLEN * KV_TOK));
  const fitPaged = Math.floor(PG_POOL / meanBlocks);
  const used = lens.reduce((a, l) => a + l, 0), reserved = lens.length * MAXLEN;
  return { lens, mean, meanBlocks, fitRes, fitPaged, wasteRes: 1 - used / reserved, wastePaged: 1 - used / (lens.reduce((a, l) => a + blocksFor(l), 0) * BLOCK) };
})();
export const SHARE = { prefix: 512, reqs: 50 };
export const SHARE_BLOCKS = SHARE.prefix / BLOCK;
export const SHARE_SAVED_BLOCKS = SHARE_BLOCKS * (SHARE.reqs - 1);
export const SHARE_SAVED_B = SHARE_SAVED_BLOCKS * BLOCK_B;

/* ---------- 11. speculative decoding ---------- */
export const SP_TOK = ['A', 'B', 'C', 'D'];
export const SP_P = [0.5, 0.3, 0.15, 0.05]; // the big model
export const SP_Q = [0.4, 0.4, 0.1, 0.1]; // the small draft model
export const SP_ACC = SP_P.map((p, i) => Math.min(1, p / SP_Q[i]));
export const SP_ACCEPTED_MASS = SP_Q.map((q, i) => q * SP_ACC[i]); // chance of "draft proposed it and it was kept"
export const SP_ALPHA = SP_ACCEPTED_MASS.reduce((a, b) => a + b, 0);
export const SP_RES_RAW = SP_P.map((p, i) => Math.max(0, p - SP_Q[i]));
export const SP_RES_Z = SP_RES_RAW.reduce((a, b) => a + b, 0);
export const SP_RES = SP_RES_RAW.map((x) => x / SP_RES_Z);
export const SP_OUT = SP_ACCEPTED_MASS.map((m, i) => m + (1 - SP_ALPHA) * SP_RES[i]);
export const SP_K = 4;
export const specTokens = (a: number, k: number) => (1 - a ** (k + 1)) / (1 - a);
export const SP_DRAFT_COST = 0.1; // one draft step costs 10% of a target pass (assumed)
export const specSpeed = (a: number, k: number, cost = SP_DRAFT_COST) => specTokens(a, k) / (1 + k * cost);
export const SP_ALPHAS = [0.5, 0.7, 0.85, 0.95].map((a) => ({ a, tok: specTokens(a, SP_K), speed: specSpeed(a, SP_K) }));
export function specSim(passes = 20000, seed = 5150) {
  const u = mulberry(seed);
  const draw = (d: number[]) => { let r = u(), k = 0; while (k < d.length - 1 && r >= d[k]) { r -= d[k]; k++; } return k; };
  let tokens = 0; const first = [0, 0, 0, 0]; const hist: number[] = new Array(SP_K + 2).fill(0);
  for (let s = 0; s < passes; s++) {
    let got = 0, done = false;
    for (let i = 0; i < SP_K && !done; i++) {
      const x = draw(SP_Q);
      if (u() < SP_ACC[x]) { got++; if (i === 0) first[x]++; }
      else { const y = draw(SP_RES); if (i === 0) first[y]++; got++; done = true; }
    }
    if (!done) got++; // all accepted: one bonus token from the big model
    tokens += got; hist[got]++;
  }
  return { mean: tokens / passes, first: first.map((x) => x / passes), hist };
}
export const SP_SIM = specSim();
/** one traced pass for the hand example */
export const SP_TRACE = (() => {
  const u = mulberry(5151); const draw = (d: number[]) => { let r = u(), k = 0; while (k < d.length - 1 && r >= d[k]) { r -= d[k]; k++; } return k; };
  const rows: { prop: number; ratio: number; r: number; ok: boolean }[] = []; let out: number | null = null;
  for (let i = 0; i < SP_K; i++) { const x = draw(SP_Q); const r = u(); const ok = r < SP_ACC[x]; rows.push({ prop: x, ratio: SP_P[x] / SP_Q[x], r, ok }); if (!ok) { out = draw(SP_RES); break; } }
  return { rows, out, kept: rows.filter((x) => x.ok).length };
})();

/* ---------- 12. quantisation ---------- */
export const QW = [0.30, -0.52, 0.11, 0.47, -0.08, 0.23];
export const QMAX = Math.max(...QW.map(Math.abs));
export const quant = (w: number, bits: number) => { const lv = 2 ** (bits - 1) - 1; const s = QMAX / lv; const q = Math.round(w / s); return { s, q, back: q * s, err: Math.abs(q * s - w) }; };
export const Q8 = QW.map((w) => quant(w, 8));
export const Q4 = QW.map((w) => quant(w, 4));
export const Q8_MAX = Math.max(...Q8.map((x) => x.err));
export const Q4_MAX = Math.max(...Q4.map((x) => x.err));
export const Q4_RMS = Math.sqrt(Q4.reduce((a, x) => a + x.err ** 2, 0) / Q4.length);
export const Q8_RMS = Math.sqrt(Q8.reduce((a, x) => a + x.err ** 2, 0) / Q8.length);
export const GROUP = 128;
export const FORMATS = [
  { k: 'bf16', bits: 16 },
  { k: '8-bit', bits: 8 + 16 / GROUP },
  { k: '4-bit', bits: 4 + 16 / GROUP },
].map((f) => { const bytes = (MODEL.params * f.bits) / 8; return { ...f, bytes, tokS: HW.bw / bytes, free: HW.memB - bytes, fit4k: Math.floor((HW.memB - bytes) / (4096 * KV_TOK)) }; });
