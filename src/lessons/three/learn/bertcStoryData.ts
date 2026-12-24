/**
 * Every number in the BERT-classifier lesson.
 * Typed in and labelled where shown (assumed): the made-up word-piece vocabulary ids, the 4-number sentence vector and 3x4 head of the one-example step, the learning
 * rate of that step, the typical weight size, the class sizes of the ticket example (from the page), the ten scored tickets of the threshold table, the logits of the
 * multi-label ticket, the four logits of the temperature example and the lengths of the eight tickets. The BERT-base sizes are the exact bert-base-uncased counts.
 * Computed here: every product, softmax, loss, gradient, count, share, schedule value, precision, recall, F1 and calibration number.
 * Baked by scripts/gen-bertc-runs.ts into bertcRuns.json: 10 seeded tiny encoder worlds (50 words, 8 numbers per word, one hidden layer, a 2-class head),
 * sweeps over data size and fine-tuning scope, learning rate and warm-up, a 10%-positive imbalance run and a temperature-scaling run. Every shuffle is Fisher-Yates.
 */
import RUNS from './bertcRuns.json';

export { VOC, DIM, LEN, BATCH, EPOCHS } from './bertcSim.ts';
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const f2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) ? 0 : r).toFixed(d).replace('-', '−'); };
export const f3 = (v: number) => f2(v, 3);
export const pc = (v: number, d = 0) => `${f2(v * 100, d)}%`;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const ci = (v: number) => Math.round(v).toLocaleString('en-US');
export const nt = (v: number) => f3(v).replace(/0+$/, '').replace(/\.$/, '');
export const sig = (z: number) => 1 / (1 + Math.exp(-z));
export const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = sum(e); return e.map((v) => v / s); };

/* ================= baked runs ================= */
type Fin = { tr: number; te: number; teSd: number; nll: number };
type Cmp = { thr: number; acc: number; prec: number; rec: number; f1pos: number; macro: number };
export const SEEDS = RUNS.seeds, RUN_EPOCHS = RUNS.epochs, LR_BODY = RUNS.lrBody, LR_HEAD = RUNS.lrHead, RUN_NOISE = RUNS.noise, RUN_FLIP = RUNS.flip;
export const SIZES = RUNS.sizes as unknown as { n: number; frozen: Fin; top: Fin; full: Fin }[];
export const CURVES = RUNS.curves as unknown as { n: number; frozen: { tr: number[]; te: number[]; nll: number[] }; full: { tr: number[]; te: number[]; nll: number[] } };
export const LRS = RUNS.lrs as unknown as (Fin & { lr: number })[];
export const WARM = RUNS.warm as unknown as { lr: number; warm: Fin; cold: Fin }[];
export const IMB = RUNS.imb as unknown as { pos: number; trainN: number; testN: number; testPosMean: number; trainPosMean: number; cwMean: number[]; plain: Record<'thr05' | 'tuned', Cmp>; weighted: Record<'thr05' | 'tuned', Cmp>; majAcc: number; majMacro: number };
export const CAL = RUNS.cal as unknown as { n: number; lrBody: number; bins: number; T: number; TSd: number; nll1: number; nllT: number; ece1: number; eceT: number; b1: { n: number; conf: number; acc: number }[]; bT: { n: number; conf: number; acc: number }[] };

/* ================= 1. encoder against decoder ================= */
export const S1_TOK = ['[CLS]', 'the', 'plot', 'was', 'not', 'good', '[SEP]'];
export const S1_N = S1_TOK.length;
/** tokens each position can read: an encoder reads all of them, a causal decoder only itself and the ones before */
export const S1_ENC = S1_TOK.map(() => S1_N), S1_DEC = S1_TOK.map((_, i) => i + 1);
export const S1_PAIRS = { enc: sum(S1_ENC), dec: sum(S1_DEC) };
export const S1_EXTRA = S1_PAIRS.enc - S1_PAIRS.dec;
/** "good" is at position 5 and "not" at 4: can "not" read "good"? */
export const S1_NOT = 4, S1_GOOD = 5;
/** assumed sizes from the page: a 110M to 150M encoder reads the text once */
export const S1_BIG = { enc: [110, 150] };

/* ================= 2. word pieces, special tokens, padding, mask ================= */
export const S2_WORDS = ['my', 'refund', 'never', 'arrived', ',', 'unbelievable'];
/** assumed vocabulary ids; 101, 102 and 0 are the ids of [CLS], [SEP] and [PAD] in bert-base-uncased */
export const S2_VOCAB: Record<string, number> = { '[PAD]': 0, '[CLS]': 101, '[SEP]': 102, my: 2026, refund: 25416, never: 2196, arrived: 3369, ',': 1010, un: 4895, '##believ': 12507, '##able': 3085 };
export const S2_PIECES = ['un', '##believ', '##able'];
/** greedy longest-match-first for "unbelievable": the pieces tried, in order (assumed vocabulary has only the entries above) */
export const S2_TRIES = ['unbelievable', 'unbelievabl', 'unbelieva', 'unbeliev', 'unbelie', 'unbeli', 'unbel', 'unbe', 'unb', 'un'];
export const S2_TRIES2 = ['##believable', '##believabl', '##believab', '##believa', '##believ'];
export const S2_TRIES3 = ['##able'];
export const S2_SEQ = ['[CLS]', 'my', 'refund', 'never', 'arrived', ',', 'un', '##believ', '##able', '[SEP]'];
export const S2_N = S2_SEQ.length, S2_MAX = 12, S2_PAD = S2_MAX - S2_N;
export const S2_IDS = [...S2_SEQ.map((t) => S2_VOCAB[t]), ...Array.from({ length: S2_PAD }, () => 0)];
export const S2_MASK = S2_IDS.map((_, i) => (i < S2_N ? 1 : 0));
/** a batch of four tickets, lengths in tokens, padded to the longest */
export const S2_BATCH = [10, 7, 12, 5];
export const S2_SLOTS = S2_BATCH.length * Math.max(...S2_BATCH), S2_REAL = sum(S2_BATCH), S2_WASTE = S2_SLOTS - S2_REAL;
/** attention to a padding slot: made-up scores of one word over 3 real tokens and 1 padding slot */
export const S2_SC = [2.0, 1.0, 0.5], S2_SCPAD = 1.5;
export const S2_NOMASK = softmax([...S2_SC, S2_SCPAD]);
export const S2_MASKED = softmax(S2_SC);

/* ================= 3. [CLS] vector, linear head, softmax, cross-entropy, one step ================= */
export const S3 = {
  H: 768, names: ['Billing', 'Outage', 'General'], y: 1,
  /** assumed: a 4-number sentence vector (the real one has 768) and a 3 x 4 head */
  h: [0.8, -0.4, 1.2, 0.3],
  W: [[1.0, -0.5, 0.8, 0.2], [-0.6, 0.9, 0.1, -0.4], [0.2, 0.3, -0.7, 0.5]],
  b: [0.1, 0, -0.1],
  /** assumed learning rate of the head */
  lr: 0.5,
};
export const S3_Z = S3.W.map((row, a) => sum(row.map((w, k) => w * S3.h[k])) + S3.b[a]);
export const S3_E = S3_Z.map(Math.exp), S3_SUM = sum(S3_E), S3_P = S3_E.map((e) => e / S3_SUM);
export const S3_LOSS = -Math.log(S3_P[S3.y]);
/** gradient of the loss with respect to the three logits: p - y */
export const S3_DZ = S3_P.map((p, a) => p - (a === S3.y ? 1 : 0));
export const S3_GW = S3_DZ.map((d) => S3.h.map((x) => d * x));
/** the part sent back into the encoder: dL/dh = W^T (p - y) */
export const S3_DH = S3.h.map((_, k) => sum(S3.W.map((row, a) => row[k] * S3_DZ[a])));
export const S3_WN = S3.W.map((row, a) => row.map((w, k) => w - S3.lr * S3_GW[a][k]));
export const S3_BN = S3.b.map((b, a) => b - S3.lr * S3_DZ[a]);
export const S3_ZN = S3_WN.map((row, a) => sum(row.map((w, k) => w * S3.h[k])) + S3_BN[a]);
export const S3_PN = softmax(S3_ZN), S3_LOSSN = -Math.log(S3_PN[S3.y]);
export const S3_HEAD = (C: number) => S3.H * C + C;

/* ================= 4. what gets updated: exact bert-base-uncased counts ================= */
export const S4_H = 768, S4_FF = 3072;
export const S4_LAYER = 4 * (S4_H * S4_H + S4_H) + (S4_H * S4_FF + S4_FF) + (S4_FF * S4_H + S4_H) + 2 * 2 * S4_H;
export const S4_ATT = 4 * (S4_H * S4_H + S4_H), S4_FFN = (S4_H * S4_FF + S4_FF) + (S4_FF * S4_H + S4_H), S4_LN = 2 * 2 * S4_H;
export const S4_EMB = 30522 * S4_H + 512 * S4_H + 2 * S4_H + 2 * S4_H;
export const S4_POOL = S4_H * S4_H + S4_H;
export const S4_BODY = S4_EMB + 12 * S4_LAYER + S4_POOL;
export const S4_HEAD = S4_H * 2 + 2;
export const S4_TOTAL = S4_BODY + S4_HEAD;
export const S4_SCOPES = [
  { name: 'head only', train: S4_HEAD }, { name: 'top 2 layers', train: 2 * S4_LAYER + S4_POOL + S4_HEAD },
  { name: 'top 4 layers', train: 4 * S4_LAYER + S4_POOL + S4_HEAD }, { name: 'all 12 layers', train: 12 * S4_LAYER + S4_POOL + S4_HEAD }, { name: 'everything', train: S4_TOTAL },
].map((s) => ({ ...s, share: s.train / S4_TOTAL, frozen: S4_TOTAL - s.train, bytes: 16 * s.train + 4 * (S4_TOTAL - s.train) }));
/** assumed: 32-bit numbers and Adam: weight 4 + gradient 4 + two Adam moments 8 = 16 bytes for a trained number, 4 for a frozen one */
export const GB = (b: number) => b / 1e9;
/** the toy encoder of the baked runs */
export const S4_TOY = { frozen: 2 * 8 + 2, top: 8 * 8 + 8 + 2 * 8 + 2, full: 50 * 8 + 8 * 8 + 8 + 2 * 8 + 2 };

/* ================= 5. learning rate, warm-up, schedule ================= */
export const S5 = { rows: 8000, batch: 32, epochs: 3, peak: 2e-5, warmFrac: 0.1, head: 1e-3, big: 5e-4, weight: 0.04 };
export const S5_SPE = S5.rows / S5.batch, S5_STEPS = S5_SPE * S5.epochs, S5_WARM = S5_STEPS * S5.warmFrac;
export const lrAt = (s: number, peak = S5.peak) => (s < S5_WARM ? (peak * s) / S5_WARM : (peak * Math.max(0, S5_STEPS - s)) / (S5_STEPS - S5_WARM));
export const S5_AT = [0, 38, 75, 412, 750];
/** upper bound on how far one weight can travel under Adam: every step moves it by at most about the learning rate, so the area under the schedule */
export const S5_AREA = 0.5 * S5_STEPS * S5.peak, S5_AREA_REL = S5_AREA / S5.weight;
export const S5_AREA_HEAD = 0.5 * S5_STEPS * S5.head;
export const S5_BIGRATIO = S5.big / S5.peak, S5_HEADRATIO = S5.head / S5.peak;
export const S5_FIRST = { warm: lrAt(1), cold: S5.peak };

/* ================= 7. class imbalance, weighted loss, threshold ================= */
export const S7 = { names: ['General', 'Billing', 'Outage', 'Security'], n: [850, 80, 40, 30] };
export const S7_N = sum(S7.n), S7_W = S7.n.map((n) => S7_N / (S7.n.length * n));
export const S7_SHARE = S7.n.map((n, c) => (n * S7_W[c]) / S7_N);
/** two assumed tickets: a General one the model gives 0.9, and a Security one it gives 0.1 */
export const S7_EX = [{ cls: 0, p: 0.9 }, { cls: 3, p: 0.1 }].map((e) => ({ ...e, loss: -Math.log(e.p), wloss: S7_W[e.cls] * -Math.log(e.p) }));
/** ten scored tickets (scores assumed): score of the positive class and the true label */
export const S7_SC = [[0.92, 1], [0.81, 1], [0.65, 0], [0.55, 1], [0.48, 0], [0.4, 1], [0.33, 0], [0.22, 0], [0.15, 0], [0.05, 0]];
export const S7_POS = S7_SC.filter((q) => q[1] === 1).length;
export const S7_THR = [0.7, 0.5, 0.3].map((t) => {
  const pred = S7_SC.filter((q) => q[0] > t), tp = pred.filter((q) => q[1] === 1).length, fp = pred.length - tp, fn = S7_POS - tp;
  return { t, tp, fp, fn, p: tp / (tp + fp), r: tp / (tp + fn), f1: (2 * tp) / (2 * tp + fp + fn) };
});

/* ================= 8. multi-label against multi-class ================= */
export const S8 = { names: ['Billing', 'Outage', 'Security'], z: [2.0, 1.2, -1.0], y: [1, 1, 0] };
export const S8_SM = softmax(S8.z), S8_SG = S8.z.map(sig);
export const S8_BCE = S8_SG.map((p, i) => -Math.log(S8.y[i] ? p : 1 - p)), S8_BCEM = sum(S8_BCE) / 3;
/** the nearest single-label target for two true labels: half and half */
export const S8_CE = -(0.5 * Math.log(S8_SM[0]) + 0.5 * Math.log(S8_SM[1]));
export const S8_PRED = S8_SG.map((p) => (p > 0.5 ? 1 : 0));
export const S8_HEAD = S4_H * 3 + 3;

/* ================= 9. precision, recall, F1: macro against micro ================= */
export const S9_NAMES = S7.names;
export const S9_CM = [[830, 12, 5, 3], [9, 68, 2, 1], [4, 2, 33, 1], [4, 1, 1, 24]];
export const S9_MAJ = [[850, 0, 0, 0], [80, 0, 0, 0], [40, 0, 0, 0], [30, 0, 0, 0]];
export type Prf = { tp: number; fp: number; fn: number; p: number; r: number; f1: number; n: number };
export const prfOf = (cm: number[][]): Prf[] => cm.map((row, c) => { const tp = row[c], fp = sum(cm.map((r) => r[c])) - tp, fn = sum(row) - tp; return { tp, fp, fn, n: sum(row), p: tp + fp ? tp / (tp + fp) : 0, r: tp + fn ? tp / (tp + fn) : 0, f1: tp + fp + fn ? (2 * tp) / (2 * tp + fp + fn) : 0 }; });
export const S9_PRF = prfOf(S9_CM), S9_PRF_MAJ = prfOf(S9_MAJ);
export const S9_TOT = sum(S9_CM.map(sum));
export const S9_MACRO = sum(S9_PRF.map((q) => q.f1)) / 4, S9_MACRO_MAJ = sum(S9_PRF_MAJ.map((q) => q.f1)) / 4;
export const S9_MICRO = sum(S9_PRF.map((q) => q.tp)) / S9_TOT, S9_MICRO_MAJ = sum(S9_PRF_MAJ.map((q) => q.tp)) / S9_TOT;
export const S9_WEIGHTED = sum(S9_PRF.map((q) => q.f1 * q.n)) / S9_TOT;
export const S9_MACRO_P = sum(S9_PRF.map((q) => q.p)) / 4, S9_MACRO_R = sum(S9_PRF.map((q) => q.r)) / 4;
export const S9_FP_ALL = sum(S9_PRF.map((q) => q.fp));

/* ================= 10. calibration: temperature scaling on four examples ================= */
/** four examples (assumed): the margin z = logit(class 1) - logit(class 0), and the true class */
export const S10 = { z: [3.0, 2.0, 2.5, -2.0], y: [1, 1, 0, 0] };
export const S10_PRED = S10.z.map((z) => (z > 0 ? 1 : 0)), S10_OK = S10_PRED.map((p, i) => (p === S10.y[i] ? 1 : 0)), S10_ACC = sum(S10_OK) / 4;
export const S10_T = [0.5, 1, 1.5, 2, 3, 4];
export const pTrue = (z: number, y: number, T: number) => { const p1 = sig(z / T); return y ? p1 : 1 - p1; };
export const S10_NLL = S10_T.map((T) => sum(S10.z.map((z, i) => -Math.log(pTrue(z, S10.y[i], T)))) / 4);
export const S10_BEST = S10_NLL.indexOf(Math.min(...S10_NLL));
export const S10_CONF = (T: number) => S10.z.map((z) => { const p1 = sig(z / T); return z > 0 ? p1 : 1 - p1; });
export const S10_MEAN = (T: number) => sum(S10_CONF(T)) / 4;
export const S10_GAP = (T: number) => S10_MEAN(T) - S10_ACC;

/* ================= 11. length, truncation, cost ================= */
export const S11_LEN = [60, 95, 140, 180, 260, 340, 520, 900];
export const S11_MAX = 128, S11_KEEP = S11_MAX - 2;
export const S11_KEPT = S11_LEN.map((l) => Math.min(l, S11_KEEP)), S11_LOST = S11_LEN.map((l, i) => l - S11_KEPT[i]);
export const S11_CUT = S11_LEN.filter((l) => l > S11_KEEP).length, S11_LOSTSHARE = sum(S11_LOST) / sum(S11_LEN);
/** the 340-token ticket: head and tail instead of head only */
export const S11_EX = { len: 340, head: 64, tail: S11_KEEP - 64 };
export const S11_LENS = [64, 128, 256, 512, 8192];
export const S11_PAIRS = S11_LENS.map((n) => n * n);
/** attention pairs (n x n, per head, per layer) for the eight tickets when each is cut to at most L tokens including the two special ones */
export const S11_PAIRS_AT = (L: number) => S11_LEN.map((l) => Math.min(l + 2, L) ** 2);
export const S11_TOTAL128 = sum(S11_PAIRS_AT(128)), S11_TOTAL512 = sum(S11_PAIRS_AT(512));
/** padded slots when every ticket is padded to 128, against the real tokens kept */
export const S11_FIXED = S11_LEN.length * S11_MAX, S11_REAL = sum(S11_KEPT.map((k) => k + 2).map((k) => Math.min(k, S11_MAX)));
