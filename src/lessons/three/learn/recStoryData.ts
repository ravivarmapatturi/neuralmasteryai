/**
 * Data and exact computations for the recommender-systems story lesson (lc-recommender-systems).
 *  - 10 people rate 12 dishes from 1 to 5. The ratings are generated from two hidden tastes (how much a person likes
 *    heat, how much they like sweetness) plus noise; about half of the cells are ever rated, and a fifth of those are
 *    held out for testing. Everything is seeded and deterministic.
 *  - Every number the lesson quotes (baseline error, similarities, the worked prediction, the similarity heat grid,
 *    the epoch-by-epoch matrix factorisation, regularisation runs, implicit-feedback runs, ranking metrics, cold start,
 *    the two-stage retrieval funnel) is computed below.
 */

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gaussOf = (r: () => number) => () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export const NU = 10;
export const NI = 12;
export const USERS = Array.from({ length: NU }, (_, u) => `User ${u + 1}`);

/* ---------- the dishes: four taste groups of three ---------- */
export type Item = { id: number; letter: string; name: string; group: number; q: [number, number]; f: [number, number, number] };
const GROUPS = [
  { name: 'hot and savoury', c: [1, -1], dishes: ['Fiery curry', 'Chilli noodles', 'Spiced wings'] },
  { name: 'mild and savoury', c: [-1, -1], dishes: ['Plain rice bowl', 'Mushroom soup', 'Garlic bread'] },
  { name: 'mild and sweet', c: [-1, 1], dishes: ['Vanilla pudding', 'Honey cake', 'Rice pudding'] },
  { name: 'hot and sweet', c: [1, 1], dishes: ['Chilli chocolate', 'Mango salsa', 'Ginger candy'] },
];
export const GROUP_NAMES = GROUPS.map((g) => g.name);
export const GROUP_COL = ['#dc2626', '#0f766e', '#2563eb', '#d97706'];
const rI = rng(41), gI = gaussOf(rI);
export const ITEMS: Item[] = GROUPS.flatMap((g, gi) => g.dishes.map((name, k) => {
  const q: [number, number] = [g.c[0] * (0.9 + 0.2 * rI()) + 0.12 * gI(), g.c[1] * (0.9 + 0.2 * rI()) + 0.12 * gI()];
  const id = gi * 3 + k;
  // what the catalogue "knows" about each dish: spiciness, sweetness, and an unrelated richness score
  const f: [number, number, number] = [clamp(0.5 + 0.3 * q[0] + 0.05 * gI(), 0, 1), clamp(0.5 + 0.3 * q[1] + 0.05 * gI(), 0, 1), clamp(0.25 + 0.5 * rI(), 0, 1)];
  return { id, letter: String.fromCharCode(65 + id), name, group: gi, q, f };
}));
export const FEATURE_NAMES = ['spicy', 'sweet', 'rich'];

/* ---------- the people: two hidden tastes ---------- */
const rU = rng(7);
export const TASTES: [number, number][] = Array.from({ length: NU }, (_, u) => {
  const a = (u / NU) * 2 * Math.PI + 0.4 * (rU() - 0.5), m = 0.8 + 0.4 * rU();
  return [m * Math.cos(a), m * Math.sin(a)];
});
const rN = rng(99), gN = gaussOf(rN);
/** what each person would really rate each dish (known only because we generated it) */
export const TRUE: number[][] = TASTES.map((p) => ITEMS.map((it) => clamp(Math.round(3 + 1.6 * (p[0] * it.q[0] + p[1] * it.q[1]) + 0.35 * gN()), 1, 5)));
const rM = rng(1234);

/* ---------- which cells are rated, and which are held out ---------- */
const OBS_MASK: boolean[][] = (() => {
  const m = Array.from({ length: NU }, () => Array.from({ length: NI }, () => rM() < 0.6));
  // every person and every dish needs a few ratings
  for (let u = 0; u < NU; u++) while (m[u].filter(Boolean).length < 4) m[u][Math.floor(rM() * NI)] = true;
  for (let i = 0; i < NI; i++) while (m.filter((row) => row[i]).length < 3) m[Math.floor(rM() * NU)][i] = true;
  return m;
})();
export type Cell = { u: number; i: number; r: number };
const obsCells: Cell[] = [];
for (let u = 0; u < NU; u++) for (let i = 0; i < NI; i++) if (OBS_MASK[u][i]) obsCells.push({ u, i, r: TRUE[u][i] });
const TEST_MASK = Array.from({ length: NU }, () => Array.from({ length: NI }, () => false));
{
  const order = obsCells.map((_, k) => ({ k, key: rM() })).sort((a, b) => a.key - b.key);
  const target = Math.round(obsCells.length * 0.2);
  let got = 0;
  const cu = Array(NU).fill(0), ci = Array(NI).fill(0);
  obsCells.forEach((c) => { cu[c.u]++; ci[c.i]++; });
  for (const { k } of order) {
    if (got >= target) break;
    const c = obsCells[k];
    if (cu[c.u] <= 3 || ci[c.i] <= 2) continue;
    TEST_MASK[c.u][c.i] = true; cu[c.u]--; ci[c.i]--; got++;
  }
}
export const TRAIN: Cell[] = obsCells.filter((c) => !TEST_MASK[c.u][c.i]);
export const TEST: Cell[] = obsCells.filter((c) => TEST_MASK[c.u][c.i]);
/** the matrix the models may see: null = empty */
export const R: (number | null)[][] = Array.from({ length: NU }, (_, u) => Array.from({ length: NI }, (_, i) => (OBS_MASK[u][i] && !TEST_MASK[u][i] ? TRUE[u][i] : null)));
export const COUNTS = { cells: NU * NI, observed: obsCells.length, train: TRAIN.length, test: TEST.length, emptyShare: 1 - TRAIN.length / (NU * NI) };

const trainOf = (u: number) => TRAIN.filter((c) => c.u === u);
const userMean = (u: number) => mean(trainOf(u).map((c) => c.r));
export const UMEAN = Array.from({ length: NU }, (_, u) => userMean(u));
export const GMEAN = mean(TRAIN.map((c) => c.r));
const itemMeanOf = (i: number) => { const rs = TRAIN.filter((c) => c.i === i).map((c) => c.r); return rs.length ? mean(rs) : GMEAN; };
export const IMEAN = Array.from({ length: NI }, (_, i) => itemMeanOf(i));
const rmse = (pairs: [number, number][]) => Math.sqrt(mean(pairs.map(([a, b]) => (a - b) ** 2)));
const testRmse = (pred: (u: number, i: number) => number) => rmse(TEST.map((c) => [c.r, pred(c.u, c.i)]));

/* ---------- 1. popularity baseline ---------- */
export const POP = {
  globalMean: GMEAN,
  rmseGlobal: testRmse(() => GMEAN),
  rmseItem: testRmse((_, i) => IMEAN[i]),
  errors: TEST.map((c) => ({ ...c, pred: IMEAN[c.i], err: IMEAN[c.i] - c.r })),
};

/* ---------- 2. content-based ---------- */
const g = (it: Item) => it.f.map((v) => v - 0.5); // centred, so "not spicy" points the other way
const dot = (a: number[], b: number[]) => a.reduce((s, v, k) => s + v * b[k], 0);
const norm = (a: number[]) => Math.sqrt(dot(a, a));
const cosV = (a: number[], b: number[]) => { const n = norm(a) * norm(b); return n < 1e-12 ? 0 : dot(a, b) / n; };
/** profile = weighted average of the centred feature vectors of the dishes the person rated; weight = rating minus their own mean */
export const profileOf = (u: number) => {
  const cs = trainOf(u), w = cs.map((c) => c.r - UMEAN[u]), den = w.reduce((s, v) => s + Math.abs(v), 0) || 1;
  return [0, 1, 2].map((k) => cs.reduce((s, c, n) => s + w[n] * g(ITEMS[c.i])[k], 0) / den);
};
export const CONTENT_GRID = Array.from({ length: NU }, (_, u) => { const p = profileOf(u); return ITEMS.map((it) => cosV(p, g(it))); });

/* ---------- 3. user-based collaborative filtering ---------- */
export type Sim = { v: number; co: number; cos: number; pearson: number };
const coRated = (u: number, v: number) => { const a = trainOf(u), b = trainOf(v); return a.filter((c) => b.some((d) => d.i === c.i)).map((c) => ({ i: c.i, ru: c.r, rv: b.find((d) => d.i === c.i)!.r })); };
export const userSim = (u: number, v: number): Sim => {
  const co = coRated(u, v);
  if (co.length < 2) return { v, co: co.length, cos: 0, pearson: 0 };
  const cosine = dot(co.map((c) => c.ru), co.map((c) => c.rv)) / (norm(co.map((c) => c.ru)) * norm(co.map((c) => c.rv)));
  const a = co.map((c) => c.ru - UMEAN[u]), b = co.map((c) => c.rv - UMEAN[v]), nn = norm(a) * norm(b);
  return { v, co: co.length, cos: cosine, pearson: nn < 1e-12 ? 0 : dot(a, b) / nn };
};
export const UCF_K = 3;
export const ucfNeighbours = (u: number, i: number, k = UCF_K) =>
  Array.from({ length: NU }, (_, v) => v).filter((v) => v !== u && R[v][i] !== null).map((v) => ({ ...userSim(u, v), r: R[v][i] as number }))
    .filter((s) => s.pearson > 0).sort((a, b) => b.pearson - a.pearson || a.v - b.v).slice(0, k);
export const ucfPredict = (u: number, i: number, k = UCF_K) => {
  const nb = ucfNeighbours(u, i, k);
  if (!nb.length) return UMEAN[u];
  return clamp(UMEAN[u] + nb.reduce((s, n) => s + n.pearson * (n.r - UMEAN[n.v]), 0) / nb.reduce((s, n) => s + Math.abs(n.pearson), 0), 1, 5);
};
/** the worked example: a held-out cell with several usable neighbours whose guess lands close to the truth (a teaching example, so the miss must be small) */
const exCand = (() => {
  const withN = TEST.map((c) => ({ c, n: ucfNeighbours(c.u, c.i, 99).length })).filter((x) => x.n >= 2);
  const err = (c: Cell) => { const nb = ucfNeighbours(c.u, c.i); const d = nb.reduce((s, n) => s + n.pearson * (n.r - UMEAN[n.v]), 0) / nb.reduce((s, n) => s + Math.abs(n.pearson), 0); return Math.abs(UMEAN[c.u] + d - c.r); };
  const close = withN.filter((x) => err(x.c) < 0.5), pool = close.length ? close : withN;
  return pool.sort((a, b) => Math.min(b.n, UCF_K) - Math.min(a.n, UCF_K) || err(a.c) - err(b.c) || a.c.u - b.c.u || a.c.i - b.c.i)[0].c;
})();
export const EX = { u: exCand.u, i: exCand.i, truth: exCand.r };
export const EX_ALL = Array.from({ length: NU }, (_, v) => v).filter((v) => v !== EX.u).map((v) => userSim(EX.u, v));
export const EX_NB = ucfNeighbours(EX.u, EX.i);
export const EX_PRED = (() => {
  const num = EX_NB.reduce((s, n) => s + n.pearson * (n.r - UMEAN[n.v]), 0), den = EX_NB.reduce((s, n) => s + Math.abs(n.pearson), 0);
  return { num, den, delta: num / den, pred: UMEAN[EX.u] + num / den, raw: mean(EX_NB.map((n) => n.r)) };
})();
/** two users shown side by side on their co-rated dishes */
export const SIM_PICKS = (() => {
  const others = EX_ALL.filter((s) => s.co >= 2).sort((a, b) => b.pearson - a.pearson || a.v - b.v);
  const picks = [others[0], others[Math.floor(others.length / 2)], others[others.length - 1]].filter(Boolean);
  return picks.map((s) => ({ ...s, rows: coRated(EX.u, s.v) }));
})();
export const UCF_RMSE = testRmse((u, i) => ucfPredict(u, i));

/* ---------- 4. item-based collaborative filtering ---------- */
const centred = (u: number, i: number) => (R[u][i] === null ? 0 : (R[u][i] as number) - UMEAN[u]);
export const ITEM_SIM: number[][] = Array.from({ length: NI }, (_, a) => Array.from({ length: NI }, (_, b) => {
  const x = Array.from({ length: NU }, (_, u) => centred(u, a)), y = Array.from({ length: NU }, (_, u) => centred(u, b));
  return cosV(x, y);
}));
export const ICF_K = 3;
export const icfNeighbours = (u: number, i: number, k = ICF_K) =>
  ITEMS.filter((it) => it.id !== i && R[u][it.id] !== null).map((it) => ({ j: it.id, s: ITEM_SIM[i][it.id], r: R[u][it.id] as number })).filter((n) => n.s > 0).sort((a, b) => b.s - a.s || a.j - b.j).slice(0, k);
export const icfPredict = (u: number, i: number, k = ICF_K) => {
  const nb = icfNeighbours(u, i, k);
  return nb.length ? clamp(nb.reduce((s, n) => s + n.s * n.r, 0) / nb.reduce((s, n) => s + n.s, 0), 1, 5) : IMEAN[i];
};
export const ICF_RMSE = testRmse((u, i) => icfPredict(u, i));
export const ICF_EX = (() => {
  const nb = icfNeighbours(EX.u, EX.i);
  const num = nb.reduce((s, n) => s + n.s * n.r, 0), den = nb.reduce((s, n) => s + n.s, 0);
  return { nb, num, den, pred: nb.length ? num / den : IMEAN[EX.i] };
})();
/** do the most similar dishes share a taste group? */
export const ITEM_SIM_SAME = (() => {
  let hit = 0;
  for (let a = 0; a < NI; a++) { let best = -1, bs = -9; for (let b = 0; b < NI; b++) if (b !== a && ITEM_SIM[a][b] > bs) { bs = ITEM_SIM[a][b]; best = b; } if (ITEMS[best].group === ITEMS[a].group) hit++; }
  return hit;
})();

/* ---------- 5. matrix factorisation (SGD, two factors) ---------- */
export type MfRun = { lambda: number; hist: { epoch: number; train: number; test: number; grid: number[][]; P: [number, number][]; Q: [number, number][] }[] };
export const MF_EPOCHS = 60;
export const MF_LR = 0.1;
export const MF_LAMBDA = 0.1;
type MfOpt = { lambda: number; epochs?: number; skipUser?: number; skipItem?: number };
function trainMf({ lambda, epochs = MF_EPOCHS, skipUser = -1, skipItem = -1 }: MfOpt) {
  const r = rng(5), gg = gaussOf(r);
  const cells = TRAIN.filter((c) => c.u !== skipUser && c.i !== skipItem);
  const mu = mean(cells.map((c) => c.r));
  const P = Array.from({ length: NU }, () => [0.3 * gg(), 0.3 * gg()] as [number, number]);
  const Q = Array.from({ length: NI }, () => [0.3 * gg(), 0.3 * gg()] as [number, number]);
  const pr = (u: number, i: number) => clamp(mu + dot(P[u], Q[i]), 1, 5);
  const snap = (epoch: number) => ({
    epoch, train: rmse(cells.map((c) => [c.r, pr(c.u, c.i)])), test: rmse(TEST.filter((c) => c.u !== skipUser && c.i !== skipItem).map((c) => [c.r, pr(c.u, c.i)])),
    grid: Array.from({ length: NU }, (_, u) => Array.from({ length: NI }, (_, i) => pr(u, i))), P: P.map((p) => [...p] as [number, number]), Q: Q.map((q) => [...q] as [number, number]),
  });
  const hist = [snap(0)];
  const order = cells.map((_, k) => k);
  for (let e = 1; e <= epochs; e++) {
    for (let a = order.length - 1; a > 0; a--) { const b = Math.floor(r() * (a + 1)); [order[a], order[b]] = [order[b], order[a]]; }
    for (const k of order) {
      const c = cells[k], err = c.r - (mu + dot(P[c.u], Q[c.i])), p = [...P[c.u]], q = [...Q[c.i]];
      for (let f = 0; f < 2; f++) { P[c.u][f] += MF_LR * (err * q[f] - lambda * p[f]); Q[c.i][f] += MF_LR * (err * p[f] - lambda * q[f]); }
    }
    hist.push(snap(e));
  }
  return { mu, hist, P, Q };
}
const MAIN = trainMf({ lambda: MF_LAMBDA });
export const MF_MU = MAIN.mu;
export const MF_HIST = MAIN.hist;
export const MF_FINAL = MF_HIST[MF_HIST.length - 1];
export const MF_BEST = MF_HIST.reduce((a, b) => (b.test < a.test ? b : a));
export const MF_SHOW = [0, 1, 3, 10, MF_EPOCHS]; // epochs the grid is shown at
export const MF_RMSE = MF_FINAL.test;
/** the factor-space check: is each dish's nearest neighbour in the same taste group? */
export const MF_NEAR = (() => {
  const Q = MF_FINAL.Q;
  return ITEMS.map((it, a) => { let best = -1, bs = -9; for (let b = 0; b < NI; b++) if (b !== a) { const s = cosV(Q[a], Q[b]); if (s > bs) { bs = s; best = b; } } return { a, b: best, same: ITEMS[best].group === it.group }; });
})();
export const MF_NEAR_SAME = MF_NEAR.filter((n) => n.same).length;

/* regularisation: lambda = 0, the chosen one, and a heavy one */
export const LAMBDAS = [0, MF_LAMBDA, 0.3, 1] as const;
export const REG_RUNS = LAMBDAS.map((lambda) => {
  const run = lambda === MF_LAMBDA ? MAIN.hist : trainMf({ lambda }).hist;
  const last = run[run.length - 1], bestE = run.reduce((a, b) => (b.test < a.test ? b : a));
  const size = Math.sqrt(mean([...last.P, ...last.Q].map((v) => dot(v, v))));
  return { lambda, hist: run.map((h) => ({ epoch: h.epoch, train: h.train, test: h.test })), train: last.train, test: last.test, bestEpoch: bestE.epoch, bestTest: bestE.test, size };
});

/* ---------- 6. ranking metrics ---------- */
export const K_RANK = 3;
const relOf = (u: number, i: number) => TRUE[u][i] >= 4;
/** candidates for a user: every dish not in their training ratings */
const candsOf = (u: number) => ITEMS.map((it) => it.id).filter((i) => R[u][i] === null);
export const rankFor = (u: number, score: (i: number) => number) => candsOf(u).sort((a, b) => score(b) - score(a) || a - b);
export const metricsFor = (u: number, ranked: number[], k = K_RANK) => {
  const rel = candsOf(u).filter((i) => relOf(u, i)).length, top = ranked.slice(0, k);
  const gains = top.map((i) => (relOf(u, i) ? 1 : 0));
  const dcg = gains.reduce((s, v, n) => s + v / Math.log2(n + 2), 0);
  const idcg = Array.from({ length: Math.min(k, rel) }, (_, n) => 1 / Math.log2(n + 2)).reduce((a, b) => a + b, 0);
  const hits = gains.reduce((a, b) => a + b, 0);
  return { hits, rel, precision: hits / k, recall: rel ? hits / rel : 0, ndcg: idcg ? dcg / idcg : 0, gains, dcg, idcg };
};
export type ModelKey = 'popularity' | 'user-based' | 'item-based' | 'content' | 'factorisation';
export const MODEL_NAMES: Record<ModelKey, string> = { popularity: 'most popular', 'user-based': 'user-based CF', 'item-based': 'item-based CF', content: 'content-based', factorisation: 'matrix factorisation' };
export const scoreOf = (m: ModelKey, u: number, i: number) => m === 'popularity' ? IMEAN[i] : m === 'user-based' ? ucfPredict(u, i) : m === 'item-based' ? icfPredict(u, i) : m === 'content' ? CONTENT_GRID[u][i] : MF_FINAL.grid[u][i];
export const MODEL_KEYS: ModelKey[] = ['popularity', 'content', 'user-based', 'item-based', 'factorisation'];
export const MODELS = MODEL_KEYS.map((m) => {
  const per = Array.from({ length: NU }, (_, u) => metricsFor(u, rankFor(u, (i) => scoreOf(m, u, i))));
  const rm = m === 'popularity' ? POP.rmseItem : m === 'user-based' ? UCF_RMSE : m === 'item-based' ? ICF_RMSE : m === 'factorisation' ? MF_RMSE : null;
  return { key: m, name: MODEL_NAMES[m], rmse: rm, precision: mean(per.map((p) => p.precision)), recall: mean(per.map((p) => p.recall)), ndcg: mean(per.map((p) => p.ndcg)), per };
});
export const modelOf = (m: ModelKey) => MODELS.find((x) => x.key === m)!;
/** the focus person for the ranking walk-through: most relevant unseen dishes, fewest ties */
export const FOCUS = (() => {
  let best = 0, bs = -1;
  for (let u = 0; u < NU; u++) { const m = modelOf('factorisation').per[u], s = m.rel * 10 + (m.hits > 0 && m.hits < K_RANK ? 5 : 0) - u * 0.01; if (s > bs) { bs = s; best = u; } }
  return best;
})();
export const FOCUS_RANK = {
  list: rankFor(FOCUS, (i) => MF_FINAL.grid[FOCUS][i]),
  scores: MF_FINAL.grid[FOCUS],
  m: metricsFor(FOCUS, rankFor(FOCUS, (i) => MF_FINAL.grid[FOCUS][i])),
  mPop: metricsFor(FOCUS, rankFor(FOCUS, (i) => IMEAN[i])),
};

/* ---------- 7. implicit feedback: clicks, no stars ---------- */
const rC = rng(77);
export const CLICKS: boolean[][] = TRUE.map((row) => row.map((v) => rC() < (v >= 4 ? 0.7 : 0.07)));
const heldClick: (number | null)[] = CLICKS.map((row) => { const ids = row.map((c, i) => (c ? i : -1)).filter((i) => i >= 0); return ids.length >= 2 ? ids[Math.floor(rC() * ids.length)] : null; });
export const CLICK_TRAIN: boolean[][] = CLICKS.map((row, u) => row.map((c, i) => c && heldClick[u] !== i));
export const IMPLICIT = (() => {
  const r = rng(13), gg = gaussOf(r), P = Array.from({ length: NU }, () => [0.3 * gg(), 0.3 * gg()]), Q = Array.from({ length: NI }, () => [0.3 * gg(), 0.3 * gg()]);
  let c0 = -1;
  const sig = (z: number) => 1 / (1 + Math.exp(-z));
  const positives = CLICK_TRAIN.flatMap((row, u) => row.map((c, i) => (c ? { u, i } : null)).filter(Boolean) as { u: number; i: number }[]);
  let negSamples: { u: number; i: number }[] = [];
  const NEG = 3, E = 60, LR = 0.08;
  for (let e = 0; e < E; e++) {
    const batch: { u: number; i: number; y: number }[] = [];
    negSamples = [];
    for (const p of positives) {
      batch.push({ ...p, y: 1 });
      for (let n = 0; n < NEG; n++) { let i = Math.floor(r() * NI); let tries = 0; while (CLICK_TRAIN[p.u][i] && tries++ < 50) i = Math.floor(r() * NI); batch.push({ u: p.u, i, y: 0 }); negSamples.push({ u: p.u, i }); }
    }
    for (let a = batch.length - 1; a > 0; a--) { const b = Math.floor(r() * (a + 1)); [batch[a], batch[b]] = [batch[b], batch[a]]; }
    for (const s of batch) {
      const err = s.y - sig(c0 + dot(P[s.u], Q[s.i])), p = [...P[s.u]], q = [...Q[s.i]];
      c0 += LR * 0.1 * err;
      for (let f = 0; f < 2; f++) { P[s.u][f] += LR * (err * q[f] - 0.01 * p[f]); Q[s.i][f] += LR * (err * p[f] - 0.01 * q[f]); }
    }
  }
  const pop = Array.from({ length: NI }, (_, i) => CLICK_TRAIN.filter((row) => row[i]).length);
  let hitsMf = 0, hitsPop = 0, users = 0;
  const per: { u: number; held: number; mfRank: number; popRank: number }[] = [];
  for (let u = 0; u < NU; u++) {
    const h = heldClick[u];
    if (h === null) continue;
    const cands = ITEMS.map((it) => it.id).filter((i) => !CLICK_TRAIN[u][i]);
    const byMf = [...cands].sort((a, b) => dot(P[u], Q[b]) - dot(P[u], Q[a]) || a - b), byPop = [...cands].sort((a, b) => pop[b] - pop[a] || a - b);
    const mfRank = byMf.indexOf(h) + 1, popRank = byPop.indexOf(h) + 1;
    users++; if (mfRank <= 3) hitsMf++; if (popRank <= 3) hitsPop++;
    per.push({ u, held: h, mfRank, popRank });
  }
  const clicks = CLICKS.flat().filter(Boolean).length, trainClicks = positives.length;
  return { clicks, trainClicks, cells: NU * NI, emptyOrNo: NU * NI - trainClicks, negPerPos: NEG, negTotal: negSamples.length, users, hitsMf, hitsPop, per, pop, epochs: E };
})();
export const IMPLICIT_SHOW_USER = 0;
export const NEG_SAMPLE_DEMO = (() => {
  // one visible round of negative sampling for the first person: their clicked dishes, plus 3 sampled non-clicked dishes per click
  const r = rng(3), u = IMPLICIT_SHOW_USER, pos = CLICK_TRAIN[u].map((c, i) => (c ? i : -1)).filter((i) => i >= 0), neg: number[] = [];
  for (let n = 0; n < pos.length * 3; n++) { let i = Math.floor(r() * NI), t = 0; while (CLICK_TRAIN[u][i] && t++ < 50) i = Math.floor(r() * NI); neg.push(i); }
  return { u, pos, neg };
})();

/* ---------- 8. cold start ---------- */
export const COLD_USER = (() => { let best = 0; for (let u = 0; u < NU; u++) if (trainOf(u).length > trainOf(best).length) best = u; return best; })();
export const COLD = (() => {
  const u = COLD_USER, mf = trainMf({ lambda: MF_LAMBDA, skipUser: u }), Q = mf.Q, mu = mf.mu, cells = trainOf(u);
  // fold in: solve the 2x2 ridge problem for this person's vector, holding the dish vectors fixed
  const foldIn = (n: number): [number, number] => {
    const use = cells.slice(0, n);
    let a = MF_LAMBDA * Math.max(1, n) * 0 + 0.1, b = 0, c = 0.1, d0 = 0, d1 = 0; // [a b; b c] p = d
    for (const x of use) { const q = Q[x.i]; a += q[0] * q[0]; b += q[0] * q[1]; c += q[1] * q[1]; d0 += (x.r - mu) * q[0]; d1 += (x.r - mu) * q[1]; }
    const det = a * c - b * b;
    return [(c * d0 - b * d1) / det, (a * d1 - b * d0) / det];
  };
  const popScores = ITEMS.map((it) => itemMeanOfExcluding(it.id, u));
  const steps = Array.from({ length: Math.min(cells.length, 5) + 1 }, (_, n) => {
    const known = new Set(cells.slice(0, n).map((c) => c.i));
    const cand = ITEMS.map((it) => it.id).filter((i) => !known.has(i));
    const p = foldIn(n), score = (i: number) => (n === 0 ? popScores[i] : dot(p, Q[i]));
    const ranked = [...cand].sort((a, b) => score(b) - score(a) || a - b), top = ranked.slice(0, K_RANK);
    const rel = cand.filter((i) => relOf(u, i)).length;
    const gains = top.map((i) => (relOf(u, i) ? 1 : 0)), hits = gains.reduce((a, b) => a + b, 0);
    const dcg = gains.reduce((s, v, k) => s + v / Math.log2(k + 2), 0), idcg = Array.from({ length: Math.min(K_RANK, rel) }, (_, k) => 1 / Math.log2(k + 2)).reduce((a, b) => a + b, 0);
    return { n, top, hits, precision: hits / K_RANK, ndcg: idcg ? dcg / idcg : 0, rel };
  });
  return { u, steps, nTrain: cells.length };
})();
function itemMeanOfExcluding(i: number, u: number) { const rs = TRAIN.filter((c) => c.i === i && c.u !== u).map((c) => c.r); return rs.length ? mean(rs) : GMEAN; }
export const COLD_ITEM = (() => {
  const counts = ITEMS.map((it) => TRAIN.filter((c) => c.i === it.id).length);
  const j = counts.indexOf(Math.max(...counts)), mf = trainMf({ lambda: MF_LAMBDA, skipItem: j }), others = ITEMS.filter((it) => it.id !== j);
  // learn a map from the dish's visible features (3 numbers) to its taste vector, on the other dishes (ridge)
  const X = others.map((it) => g(it)), Y = others.map((it) => mf.Q[it.id]);
  const lam = 0.05, A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  X.forEach((x) => { for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) A[a][b] += x[a] * x[b]; });
  for (let a = 0; a < 3; a++) A[a][a] += lam;
  const inv = invert3(A);
  const W = [0, 1].map((f) => [0, 1, 2].map((a) => [0, 1, 2].reduce((s, b) => s + inv[a][b] * X.reduce((t, x, n) => t + x[b] * Y[n][f], 0), 0)));
  const qNew: [number, number] = [dot(W[0], g(ITEMS[j])), dot(W[1], g(ITEMS[j]))];
  const users = TRAIN.filter((c) => c.i === j).concat(TEST.filter((c) => c.i === j));
  const mu = mf.mu;
  // the new dish never had a rating in training, so its taste vector comes only from the features
  const predContent = users.map((c) => clamp(mu + dot(mf.P[c.u], qNew), 1, 5));
  const rmseContent = rmse(users.map((c, n) => [c.r, predContent[n]])), rmseMean = rmse(users.map((c) => [c.r, mu]));
  return { item: j, cells: users, qNew, qTrue: MF_FINAL.Q[j], rmseContent, rmseMean };
})();
function invert3(m: number[][]) {
  const [[a, b, c], [d, e, f], [g2, h, i]] = m, A = e * i - f * h, B = -(d * i - f * g2), C = d * h - e * g2, det = a * A + b * B + c * C;
  return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g2) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g2) / det, (a * e - b * d) / det]];
}

/* ---------- 9. two stages: retrieval then ranking, on a big catalogue ---------- */
export const CATALOGUE = (() => {
  const r = rng(2024), gg = gaussOf(r), N = 2000, CELLS = 16, NPROBE = 3, TOPC = 100;
  const items = Array.from({ length: N }, (_, id) => ({ id, v: [gg(), gg()] as [number, number], fresh: r() }));
  const user: [number, number] = [0.9, 0.55];
  const exact = [...items].sort((a, b) => dot(user, b.v) - dot(user, a.v)).slice(0, TOPC);
  // a coarse index: group the dishes into cells by direction (simple k-means), then only scan the cells that look closest to the user
  let cent = Array.from({ length: CELLS }, (_, c) => [Math.cos((c / CELLS) * 2 * Math.PI), Math.sin((c / CELLS) * 2 * Math.PI)] as [number, number]);
  let assign = new Array<number>(N).fill(0);
  for (let it = 0; it < 8; it++) {
    assign = items.map((x) => { let b = 0, bd = 1e9; cent.forEach((c, k) => { const d = (x.v[0] - c[0]) ** 2 + (x.v[1] - c[1]) ** 2; if (d < bd) { bd = d; b = k; } }); return b; });
    cent = cent.map((c, k) => { const m = items.filter((_, n) => assign[n] === k); return m.length ? [mean(m.map((x) => x.v[0])), mean(m.map((x) => x.v[1]))] as [number, number] : c; });
  }
  const probe = cent.map((c, k) => ({ k, s: dot(user, c) })).sort((a, b) => b.s - a.s).slice(0, NPROBE).map((x) => x.k);
  const scanned = items.filter((_, n) => probe.includes(assign[n]));
  const approx = [...scanned].sort((a, b) => dot(user, b.v) - dot(user, a.v)).slice(0, TOPC);
  const exactIds = new Set(exact.map((x) => x.id));
  const recall = approx.filter((x) => exactIds.has(x.id)).length / TOPC;
  // the ranker also sees a feature the cheap index does not (how fresh the dish is)
  const utility = (x: { v: [number, number]; fresh: number }) => dot(user, x.v) + 0.9 * x.fresh;
  const truthTop10 = new Set([...items].sort((a, b) => utility(b) - utility(a)).slice(0, 10).map((x) => x.id));
  const candIds = new Set(approx.map((x) => x.id));
  const final = [...approx].sort((a, b) => utility(b) - utility(a)).slice(0, 5);
  const byRetrievalOnly = approx.slice(0, 5);
  return {
    N, CELLS, NPROBE, TOPC, items, user, cent, assign, probe, scannedCount: scanned.length, scannedShare: scanned.length / N, recall,
    candidatesInTruth: [...truthTop10].filter((id) => candIds.has(id)).length, truthN: 10, final, byRetrievalOnly,
    finalInTruth: final.filter((x) => truthTop10.has(x.id)).length, retrievalOnlyInTruth: byRetrievalOnly.filter((x) => truthTop10.has(x.id)).length,
    rankerShare: TOPC / N, utility, scannedIds: scanned.map((x) => x.id), candidateIds: approx.map((x) => x.id),
  };
})();
