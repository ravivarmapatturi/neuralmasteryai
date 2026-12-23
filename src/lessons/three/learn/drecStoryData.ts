/**
 * Deep-recommenders story data: six made-up items, four made-up users, then a seeded synthetic training run (baked by scripts/drec-bake.mjs).
 * Everything is computed here (exact, or a seeded run labelled as such). No browser imports.
 * Made-up inputs (labelled in the lesson): all embedding tables, tower weights, wide/deep weights, cross-layer weights, FM factors,
 * head weights, per-item serving costs, item sampling shares.
 */
import { dot, matVec, nz, order, relu, rd, sig, softmax } from './drecMath';
import BAKED from './drecBaked.json';

export { nz, rd, sig, dot, relu };
export const f3 = (v: number) => (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3).replace('-', '−');
export const v2 = (v: number[], d = 2) => `(${v.map((x) => nz(x, d)).join(', ')})`;

/* ---------- 1. sparse ids and embedding lookup ---------- */
export const ITEMS = ['Heist', 'Noir', 'Space', 'Robot', 'Romcom', 'Cooking'];
export const USERS = ['Asha', 'Ben', 'Caro', 'Dev'];
export const ITEM_E = [[0.9, 0.2, -0.1], [0.7, 0.4, 0], [-0.2, 0.9, 0.5], [0, 0.8, 0.7], [-0.5, -0.3, 0.9], [-0.4, 0.1, 0.6]];
export const USER_E = [[0.8, 0.3, -0.2], [0.1, 0.9, 0.4], [-0.3, 0.2, 0.8], [0.6, 0.5, 0.1]];
export const ONE_ITEM = 3; // Robot
export const ONE_HOT = ITEMS.map((_, i) => (i === ONE_ITEM ? 1 : 0));
/** one-hot x table, column by column: sum over rows of onehot[r] * E[r][c] */
export const LOOKUP = [0, 1, 2].map((c) => ITEM_E.reduce((a, row, r) => a + ONE_HOT[r] * row[c], 0));
export const DIM_E = 3;
export const BIG = { ids: 1_000_000, dim: 64, params: 1_000_000 * 64, bytes: 1_000_000 * 64 * 4 };

/* ---------- 2. two towers: one dot product ---------- */
export const WU = [[1, 0.5, 0], [0, 0.5, 1]];
export const WI = [[1, 0, 0.5], [0, 1, 0.5]];
export const tower = (W: number[][], e: number[]) => matVec(W, e).map((x) => rd(relu(x), 6));
export const UV = USER_E.map((e) => tower(WU, e));
export const IV = ITEM_E.map((e) => tower(WI, e));
export const UPRE = USER_E.map((e) => matVec(WU, e));
export const IPRE = ITEM_E.map((e) => matVec(WI, e));
export const SCORE_HAND = { u: 0, i: 0, s: dot(UV[0], IV[0]) };
export const ALL_SCORES = UV.map((u) => IV.map((v) => dot(u, v)));

/* ---------- 3. in-batch softmax, by hand ---------- */
export const BATCH = [[0, 0], [1, 2], [2, 4]]; // (Asha, Heist), (Ben, Space), (Caro, Romcom)
export const QSHARE = [0.3, 0.15, 0.05]; // made-up share of training clicks for the three batch items
export const BS = BATCH.map(([u]) => BATCH.map(([, i]) => dot(UV[u], IV[i])));
export const BP = BS.map((r) => softmax(r));
export const BLOSS = BP.map((p, a) => -Math.log(p[a]));
export const BLOSS_MEAN = BLOSS.reduce((a, b) => a + b, 0) / BLOSS.length;
export const BSQ = BS.map((r) => r.map((s, b) => s - Math.log(QSHARE[b])));
export const BPQ = BSQ.map((r) => softmax(r));
export const BLOSSQ = BPQ.map((p, a) => -Math.log(p[a]));
/** gradient of row-0 loss on the user vector: sum_b (p_b - 1[b=0]) v_b */
export const GRAD_U0 = [0, 1].map((d) => BP[0].reduce((a, p, b) => a + (p - (b === 0 ? 1 : 0)) * IV[BATCH[b][1]][d], 0));
export const U0_NEW = UV[0].map((x, d) => x - 0.5 * GRAD_U0[d]);
export const S0_NEW = dot(U0_NEW, IV[0]);

/* ---------- 4. ANN: two clusters, probe one ---------- */
export const CLUSTER = (() => {
  let c = [IV[0].slice(), IV[2].slice()], asg = IV.map(() => 0);
  for (let it = 0; it < 6; it++) {
    asg = IV.map((v) => (Math.hypot(v[0] - c[0][0], v[1] - c[0][1]) <= Math.hypot(v[0] - c[1][0], v[1] - c[1][1]) ? 0 : 1));
    c = [0, 1].map((k) => { const m = IV.filter((_, i) => asg[i] === k); return m.length ? [0, 1].map((d) => m.reduce((a, v) => a + v[d], 0) / m.length) : c[k]; });
  }
  return { c, asg };
})();
export const ANN = UV.map((u) => {
  const exact = order(IV.map((v) => dot(u, v)));
  const cs = CLUSTER.c.map((c) => dot(u, c)), k = cs[0] >= cs[1] ? 0 : 1;
  const inK = IV.map((_, i) => i).filter((i) => CLUSTER.asg[i] === k);
  const best = inK.sort((a, b) => dot(u, IV[b]) - dot(u, IV[a]))[0];
  return { exact: exact[0], probed: k, approx: best, dots: 2 + inK.length };
});
export const ANN_HITS = ANN.filter((a) => a.exact === a.approx).length;
export const BIGANN = { n: 10_000_000, lists: 4000, probe: 8, dots: 4000 + 8 * Math.round(10_000_000 / 4000), brute: 10_000_000 };

/* ---------- 5. wide & deep: Caro and Romcom ---------- */
export const WD = (() => {
  const u = 2, i = 4;
  const x = [...USER_E[u], ...ITEM_E[i]];
  const W1 = [[0.5, 0.2, -0.3, 0.4, 0.1, 0.6], [-0.2, 0.3, 0.5, -0.1, 0.2, 0.7]], b1 = [0.1, -0.1];
  const hPre = W1.map((r, k) => dot(r, x) + b1[k]), h = hPre.map(relu);
  const w2 = [1.2, 0.8], b2 = -0.4;
  const deep = dot(w2, h) + b2;
  const wCross = 1.5, wItem = 0.3, wB = -0.5;
  const wide = wCross + wItem + wB, wideNoCross = wItem + wB;
  const z = wide + deep, zNo = wideNoCross + deep;
  return { u, i, x, W1, b1, hPre, h, w2, b2, deep, wCross, wItem, wB, wide, wideNoCross, z, p: sig(z), zNo, pNo: sig(zNo) };
})();

/* ---------- 6. DCN cross layer ---------- */
export const DCN = (() => {
  const x0 = [1, 2, 0.5], w = [0.3, -0.1, 0.4], b = [0.1, 0, -0.1];
  const s = rd(dot(x0, w), 6), scaled = x0.map((v) => rd(v * s, 6)), x1 = x0.map((v, i) => rd(v * s + b[i] + v, 6));
  const w2 = [0.2, 0.1, -0.3], b2 = [0, 0.1, 0];
  const s2 = rd(dot(x1, w2), 6); const x2 = x0.map((v, i) => rd(v * s2 + b2[i] + x1[i], 6));
  // which pair products enter x1[0]: x0[0] * (w0 x0 + w1 x1 + w2 x2)
  const terms0 = x0.map((v, j) => x0[0] * w[j] * v);
  return { x0, w, b, s, scaled, x1, w2, b2, s2, x2, terms0 };
})();

/* ---------- 7. factorisation machine ---------- */
export const FM = (() => {
  const names = ['user = Caro', 'item = Romcom', 'device = mobile'];
  const w0 = 0.1, w = [0.2, 0.4, -0.1], V = [[0.5, -0.2], [0.3, 0.6], [-0.4, 0.5]];
  const pairs = [[0, 1], [0, 2], [1, 2]].map(([a, b]) => ({ a, b, dot: dot(V[a], V[b]) }));
  const pair = pairs.reduce((s, p) => s + p.dot, 0);
  const sumV = [0, 1].map((d) => V.reduce((a, v) => a + v[d], 0)), sq = [0, 1].map((d) => V.reduce((a, v) => a + v[d] ** 2, 0));
  const trick = [0, 1].map((d) => 0.5 * (sumV[d] ** 2 - sq[d]));
  const lin = w.reduce((a, b) => a + b, 0);
  const y = w0 + lin + pair;
  return { names, w0, w, V, pairs, pair, sumV, sq, trick, trickSum: trick[0] + trick[1], lin, y, p: sig(y) };
})();

/* ---------- 8. sequence recommender: attention over the history ---------- */
export const SEQ = (() => {
  const hist = [0, 1, 2]; // Heist, Noir, Space
  const q = ITEM_E[2], K = hist.map((i) => ITEM_E[i]);
  const raw = K.map((k) => dot(q, k)), sc = raw.map((r) => r / Math.sqrt(3)), a = softmax(sc);
  const ctx = [0, 1, 2].map((d) => K.reduce((s, k, j) => s + a[j] * k[d], 0));
  const cand = [3, 4, 5], cs = cand.map((i) => dot(ctx, ITEM_E[i])), pr = softmax(cs);
  const uniform = [0, 1, 2].map((d) => K.reduce((s, k) => s + k[d] / 3, 0)), cu = cand.map((i) => dot(uniform, ITEM_E[i]));
  return { hist, q, raw, sc, a, ctx, cand, cs, pr, uniform, cu };
})();

/* ---------- 9. multi-task heads ---------- */
export const MT = (() => {
  const H = [[0.9, 0.2], [0.3, 0.8], [0.6, 0.5]];
  const names = ['Cooking clip', 'Space film', 'Robot series'];
  const wc = [1.5, -0.5], bc = -0.4, ww = [-0.3, 1.2], bw = 0.2;
  const rows = H.map((h, k) => {
    const zc = dot(wc, h) + bc, pc = sig(zc), zw = dot(ww, h) + bw, minutes = Math.exp(zw);
    return { name: names[k], h, zc, pc, zw, minutes, score: pc * minutes };
  });
  return { H, wc, bc, ww, bw, rows, byClick: order(rows.map((r) => r.pc)), byScore: order(rows.map((r) => r.score)) };
})();

/* ---------- 10. the seeded run ---------- */
export const CFG = BAKED.cfg;
const avg = (a: { recall: number; ndcg: number }[], k: 'recall' | 'ndcg') => a.reduce((s, x) => s + x[k], 0) / a.length;
const rng_ = (a: { recall: number; ndcg: number }[], k: 'recall' | 'ndcg') => [Math.min(...a.map((x) => x[k])), Math.max(...a.map((x) => x[k]))];
export const RUN = Object.fromEntries((['pop', 'mf', 'ttIds', 'tt', 'pipeline'] as const).map((m) => [m, { recall: avg(BAKED.res[m], 'recall'), ndcg: avg(BAKED.res[m], 'ndcg'), rRange: rng_(BAKED.res[m], 'recall'), nRange: rng_(BAKED.res[m], 'ndcg') }])) as Record<'pop' | 'mf' | 'ttIds' | 'tt' | 'pipeline', { recall: number; ndcg: number; rRange: number[]; nRange: number[] }>;
export const RECALL50 = BAKED.recall50;
export const CURVE = BAKED.curve as { e: number; mf: number; tt: number }[];
export const BUCKET = BAKED.bucket as { n: number; lo: number; hi: number; mf: number; tt: number }[];
export const EXU = BAKED.ex as { u: number; group: number; device: number; nTrain: number; test: number[]; mf: number[]; tt: number[]; pipeline: number[] };
export const hitFlags = (top: number[]) => top.map((i) => (EXU.test.includes(i) ? 1 : 0));
export const dcgOf = (flags: number[]) => flags.reduce((a, h, i) => a + h / Math.log2(i + 2), 0);
export const IDCG_EX = dcgOf(new Array(Math.min(EXU.test.length, CFG.k)).fill(1));
export const summ = (p: { n: number; m: number; sd: number; better: number; worse: number }) => { const se = p.sd / Math.sqrt(p.n); return { ...p, se, lo: p.m - 1.96 * se, hi: p.m + 1.96 * se }; };
export const PAIRED = { tt: summ(BAKED.paired.ttVsMf), ids: summ(BAKED.paired.idsVsMf), pipe: summ(BAKED.paired.pipeVsTt) };

/* ---------- 11. serving: candidate -> rank -> re-rank ---------- */
export const BUDGET_MS = 100;
export const STAGES = [
  { name: 'network, features', items: 1, perItem: 8, fixed: 0 },
  { name: 'user tower + ANN', items: 10_000_000, perItem: 0, fixed: 17 },
  { name: 'deep ranker', items: 500, perItem: 0.05, fixed: 0 },
  { name: 're-rank rules', items: 50, perItem: 0.1, fixed: 0 },
].map((s) => ({ ...s, ms: s.fixed + s.items * s.perItem }));
export const TOTAL_MS = STAGES.reduce((a, s) => a + s.ms, 0);
export const K_RANK_MAX = Math.floor((BUDGET_MS - (TOTAL_MS - STAGES[2].ms)) / STAGES[2].perItem);
export const SWEEP = [100, 250, 500, 1000, 2000].map((k) => ({ k, ms: TOTAL_MS - STAGES[2].ms + k * STAGES[2].perItem }));
