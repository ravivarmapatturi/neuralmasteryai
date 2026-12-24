/**
 * Distributed-training story data. Everything is arithmetic, computed here; no browser imports.
 * ASSUMED (chosen for the example, labelled in the lesson): the 80 GB card, the 4-example one-weight problem, the 16-number ring
 * example, the 8-weight ZeRO example, the two-layer tensor-parallel example, the 4096-wide 32-layer shape with 16 saved vectors a
 * layer, the batch shapes, the chip speed (1,000 TFLOP/s peak at 40% use = 400), the two link speeds (450 GB/s inside a node, 50 GB/s
 * between nodes), the failure rate (50,000 h a GPU), the storage speed, the step time, the token budget and the batch ceiling.
 * PUBLISHED RULES OF THUMB (approximate, labelled): about 6ND FLOPs to train; the backward pass costs about twice the forward;
 * a ring all-reduce sends 2(N-1)/N of the buffer per worker; the first-order checkpoint rule sqrt(2 x cost x mean time between failures).
 * COMPUTED: every byte count, gradient, ring state, share, schedule cell, rank, time, efficiency, interval and waste below.
 */
export { c, gb, nz, pc } from './evsStoryData';

/* ---------- 1. why one card is not enough ---------- */
export const BYTES = [
  { n: 'weight (16-bit)', b: 2 }, { n: 'gradient (16-bit)', b: 2 }, { n: 'master weight (32-bit)', b: 4 }, { n: 'Adam m (32-bit)', b: 4 }, { n: 'Adam v (32-bit)', b: 4 },
];
export const B_PER_PARAM = BYTES.reduce((a, x) => a + x.b, 0);
export const OPT_B = 12; // master + m + v
export const CARD = 80e9;
export const N7 = 7e9, N70 = 70e9;
export const STATE7 = B_PER_PARAM * N7, STATE70 = B_PER_PARAM * N70;
export const CARDS7 = Math.ceil(STATE7 / CARD), CARDS70 = Math.ceil(STATE70 / CARD);
export const SHAPE = { d: 4096, L: 32, micro: 4, seq: 2048, saved: 16 };
export const TOK_MICRO = SHAPE.micro * SHAPE.seq;
export const ACT_FULL = TOK_MICRO * SHAPE.d * SHAPE.L * SHAPE.saved * 2;
export const ACT_VEC = TOK_MICRO * SHAPE.d * 2; // one 16-bit vector per token
export const ACT_CKPT = ACT_VEC * SHAPE.L + ACT_VEC * SHAPE.saved; // one vector a layer kept, one layer rebuilt
export const TOTAL_7_FULL = STATE7 + ACT_FULL, TOTAL_7_CKPT = STATE7 + ACT_CKPT;

/* ---------- 2. data parallel by hand: one weight, four workers ---------- */
export const DP = { w: 1, lr: 0.05, ex: [[1, 3], [2, 3], [3, 6], [4, 5]] as [number, number][] };
/** gradient of (w x - y)^2 with respect to w */
export const grad1 = (w: number, x: number, y: number) => 2 * x * (w * x - y);
export const DP_G = DP.ex.map(([x, y]) => grad1(DP.w, x, y));
export const DP_SUM = DP_G.reduce((a, b) => a + b, 0);
export const DP_MEAN = DP_SUM / DP.ex.length;
export const DP_NEW = DP.w - DP.lr * DP_MEAN;
export const DP_TWO = [(DP_G[0] + DP_G[1]) / 2, (DP_G[2] + DP_G[3]) / 2];
export const DP_TWO_MEAN = (DP_TWO[0] + DP_TWO[1]) / 2;
export const DP_UNEVEN = [DP_G[0], (DP_G[1] + DP_G[2] + DP_G[3]) / 3];
export const DP_UNEVEN_MEAN = (DP_UNEVEN[0] + DP_UNEVEN[1]) / 2;

/* ---------- 3. ring all-reduce: four workers, four chunks ---------- */
export const RING_IN = [[1, 2, 3, 4], [5, 6, 7, 8], [1, 1, 1, 1], [2, 0, 2, 0]];
export const RN = RING_IN.length;
export const RING_SUM = RING_IN[0].map((_, j) => RING_IN.reduce((a, r) => a + r[j], 0));
export type Msg = { from: number; to: number; chunk: number; value: number };
/** states[0] is the start; states[r] is after round r (r = 1..2(N-1)); msgs[r-1] are the messages of round r */
export const RING = (() => {
  const st = RING_IN.map((r) => r.slice());
  const states = [st.map((r) => r.slice())];
  const msgs: Msg[][] = [];
  for (let s = 0; s < RN - 1; s++) { // reduce-scatter: worker i sends chunk (i - s) to i + 1, which adds it
    const round: Msg[] = [];
    const add = st.map(() => [] as [number, number][]);
    for (let i = 0; i < RN; i++) { const ch = ((i - s) % RN + RN) % RN, to = (i + 1) % RN; round.push({ from: i, to, chunk: ch, value: st[i][ch] }); add[to].push([ch, st[i][ch]]); }
    add.forEach((a, i) => a.forEach(([ch, v]) => { st[i][ch] += v; }));
    msgs.push(round); states.push(st.map((r) => r.slice()));
  }
  for (let s = 0; s < RN - 1; s++) { // all-gather: worker i sends chunk (i + 1 - s) to i + 1, which overwrites
    const round: Msg[] = [];
    const put = st.map(() => [] as [number, number][]);
    for (let i = 0; i < RN; i++) { const ch = ((i + 1 - s) % RN + RN) % RN, to = (i + 1) % RN; round.push({ from: i, to, chunk: ch, value: st[i][ch] }); put[to].push([ch, st[i][ch]]); }
    put.forEach((a, i) => a.forEach(([ch, v]) => { st[i][ch] = v; }));
    msgs.push(round); states.push(st.map((r) => r.slice()));
  }
  return { states, msgs };
})();
export const RING_DONE = RING.states[RING.states.length - 1].every((r) => r.every((v, j) => v === RING_SUM[j]));
/** the worker that owns each finished chunk after reduce-scatter */
export const RING_OWNER = RING_SUM.map((_, ch) => RING.states[RN - 1].findIndex((r, i) => r[ch] === RING_SUM[ch] && ((ch - 1 + RN) % RN) === i));
export const GRAD_BYTES7 = 2 * N7;
export const ringVol = (n: number, size: number) => (2 * (n - 1) * size) / n; // sent (and received) by each worker
export const naiveRoot = (n: number, size: number) => (n - 1) * size; // the root receives this, then sends the same back
export const RING_NS = [4, 8, 64, 1024];

/* ---------- 4. gradient accumulation and the global batch ---------- */
export const ACCUM_RUN = DP_G.reduce<number[]>((a, g) => [...a, (a.length ? a[a.length - 1] : 0) + g], []);
export const CFGS = [
  { micro: 4, accum: 32, dp: 8 }, { micro: 4, accum: 8, dp: 32 }, { micro: 4, accum: 2, dp: 128 }, { micro: 4, accum: 1, dp: 256 },
].map((q) => ({ ...q, seqs: q.micro * q.accum * q.dp, tokens: q.micro * q.accum * q.dp * 4096 }));
export const SYNC_A = 4;

/* ---------- 5. ZeRO ---------- */
export const ZG = 8;
export const zero = (n: number, g: number) => [
  { n: 'plain data parallel', per: B_PER_PARAM },
  { n: 'ZeRO-1: shard Adam state', per: 4 + OPT_B / g },
  { n: 'ZeRO-2: + gradients', per: 2 + (2 + OPT_B) / g },
  { n: 'ZeRO-3: + weights', per: B_PER_PARAM / g },
].map((z) => ({ ...z, bytes: z.per * n }));
export const Z7 = zero(N7, ZG);
export const Z70 = zero(N70, 64);
export const Z_W0 = [10, 10, 10, 10, 10, 10, 10, 10];
export const Z_G = [[2, 4, 6, 8, 2, 4, 6, 8], [4, 4, 4, 4, 0, 0, 0, 0], [2, 2, 2, 4, 2, 2, 2, 4], [0, 2, 4, 4, 0, 2, 4, 4]];
export const Z_LR = 0.5;
export const Z_SUM = Z_W0.map((_, j) => Z_G.reduce((a, g) => a + g[j], 0));
export const Z_MEAN = Z_SUM.map((v) => v / Z_G.length);
export const Z_NEW = Z_W0.map((w, j) => w - Z_LR * Z_MEAN[j]);
export const commDP = (g: number) => ringVol(g, GRAD_BYTES7);
export const commZ3 = (g: number) => (3 * (g - 1) * GRAD_BYTES7) / g;

/* ---------- 6. tensor parallel: a two-layer block on two devices ---------- */
export const TPB = { x: [2, 1], W1: [[1, 2, 3, -1], [2, 1, -4, 1]], W2: [[1, 0], [2, 1], [0, 3], [1, 1]] };
export const TP_PRE = [0, 1, 2, 3].map((j) => TPB.x[0] * TPB.W1[0][j] + TPB.x[1] * TPB.W1[1][j]);
export const relu = (v: number) => (v > 0 ? v : 0);
export const TP_H = TP_PRE.map(relu);
export const TP_Y = [0, 1].map((k) => TP_H.reduce((a, h, j) => a + h * TPB.W2[j][k], 0));
export const TP_DEV = [[0, 1], [2, 3]].map((idx) => ({ pre: idx.map((j) => TP_PRE[j]), h: idx.map((j) => TP_H[j]), part: [0, 1].map((k) => idx.reduce((a, j) => a + TP_H[j] * TPB.W2[j][k], 0)) }));
export const TP_SUM = [0, 1].map((k) => TP_DEV[0].part[k] + TP_DEV[1].part[k]);
export const ACT_AR = TOK_MICRO * SHAPE.d * 2; // one activation all-reduce, bytes
export const TP_AR_PER_LAYER = 4; // two forward, two backward in the usual layout
export const tpVol = (t: number) => ringVol(t, ACT_AR) * TP_AR_PER_LAYER * SHAPE.L;

/* ---------- hardware used for the time arithmetic (assumed) ---------- */
export const CHIP_EFF = 400e12;
export const LINK_IN = 450e9, LINK_NET = 50e9;

/* ---------- 7. pipeline parallel ---------- */
export const bubble = (p: number, m: number) => (p - 1) / (m + p - 1);
export const PP = { p: 4, m: 8 };
export const PP_MS = [4, 8, 16, 32];
/** GPipe grid: cell is {k: 'F'|'B', mb} or null; time slots run 2(m+p-1) */
export const gpipe = (p: number, m: number) => {
  const T = 2 * (m + p - 1), T0 = m + p - 1;
  const g: ({ k: 'F' | 'B'; mb: number } | null)[][] = Array.from({ length: p }, () => Array(T).fill(null));
  for (let s = 0; s < p; s++) for (let j = 0; j < m; j++) { g[s][j + s] = { k: 'F', mb: j }; g[s][T0 + (p - 1 - s) + j] = { k: 'B', mb: j }; }
  return g;
};
export const PP_GRID = gpipe(4, 4);
export const PP_BUSY = PP_GRID.flat().filter(Boolean).length;
export const PP_SLOTS = PP_GRID[0].length;
export const PP_TOTAL = PP_GRID.length * PP_SLOTS;
/** most micro-batches whose activations a stage holds at once: all m for GPipe, min(m, p - s) when forward and backward alternate */
export const inflightG = (m: number) => m;
export const inflight1 = (p: number, m: number, s: number) => Math.min(m, p - s);

/* ---------- 8. 3D layout ---------- */
export const L3 = { tp: 8, pp: 4, dp: 2 };
export const L3_P = L3.tp * L3.pp * L3.dp;
export const rankOf = (dp: number, pp: number, tp: number) => dp * (L3.pp * L3.tp) + pp * L3.tp + tp;
export const coordOf = (r: number) => ({ dp: Math.floor(r / (L3.pp * L3.tp)), pp: Math.floor((r % (L3.pp * L3.tp)) / L3.tp), tp: r % L3.tp });
export const R_A = 37, R_B = 50;
export const GROUPS = (r: number) => {
  const q = coordOf(r);
  return {
    q,
    tp: Array.from({ length: L3.tp }, (_, i) => rankOf(q.dp, q.pp, i)),
    pp: Array.from({ length: L3.pp }, (_, i) => rankOf(q.dp, i, q.tp)),
    dp: Array.from({ length: L3.dp }, (_, i) => rankOf(i, q.pp, q.tp)),
  };
};
export const L3_MEM = { wg: (4 * N70) / (L3.tp * L3.pp), opt: (OPT_B * N70) / (L3.tp * L3.pp * L3.dp) };
export const L3_PER = L3_MEM.wg + L3_MEM.opt;
export const L3_Z3 = (B_PER_PARAM * N70) / L3_P;
export const L3_GRAD_SHARD = (2 * N70) / (L3.tp * L3.pp);
export const L3_PP_SEND = ACT_AR; // activations handed to the next stage per micro-batch
export const L3_DP_VOL = ringVol(L3.dp, L3_GRAD_SHARD);

/* ---------- 9. communication against compute ---------- */
export const STEP = { tokens: TOK_MICRO, flops: 6 * N7 * TOK_MICRO };
export const T_COMP = STEP.flops / CHIP_EFF;
export const T_BWD = (T_COMP * 2) / 3; // forward 2ND, backward 4ND of the 6ND
export const CM_G = 8;
export const CM_VOL = ringVol(CM_G, GRAD_BYTES7);
export const T_IN = CM_VOL / LINK_IN, T_NET = CM_VOL / LINK_NET;
export const effNo = (comp: number, comm: number) => comp / (comp + comm);
export const exposed = (comm: number, window: number) => Math.max(0, comm - window);
export const ACC_AS = [1, 2, 4, 8];
export const Z3_RATIO = commZ3(CM_G) / commDP(CM_G);

/* ---------- 10. failures and checkpoints ---------- */
export const GPU_MTBF_H = 50000;
export const CKN = [8, 64, 1024, 16384];
export const clusterMtbfH = (n: number) => GPU_MTBF_H / n;
export const CK = { n: 1024, params: N70, bytes: OPT_B * N70, rate: 100e9, step: 10, every: 100, failAt: 4370 };
export const CK_C = CK.bytes / CK.rate;
export const CK_M = clusterMtbfH(CK.n) * 3600;
export const CK_LAST = Math.floor(CK.failAt / CK.every) * CK.every;
export const CK_LOST = CK.failAt - CK_LAST;
export const CK_LOST_S = CK_LOST * CK.step;
export const optInterval = (c: number, m: number) => Math.sqrt(2 * c * m);
export const waste = (c: number, m: number, tau: number) => c / tau + tau / (2 * m);
export const CK_OPT = optInterval(CK_C, CK_M);
export const CK_TAUS = [60, 300, Math.round(CK_OPT), 6000, 20000];

/* ---------- 11. a clock on the whole run ---------- */
export const RUN = { N: N7, D: 1e12 };
export const RUN_F = 6 * RUN.N * RUN.D;
export const RUN_CEIL_TOKENS = 4194304; // assumed ceiling on tokens per optimiser step
export const MAX_REPLICAS = Math.floor(RUN_CEIL_TOKENS / TOK_MICRO);
export const GPUS_ROWS = [8, 64, 512, 4096];
export const effOf = (g: number) => (g <= 8 ? effNo(T_COMP, T_IN) : effNo(4 * T_COMP, T_NET));
export const daysAt = (g: number, eff: number) => RUN_F / (g * CHIP_EFF * eff) / 86400;
