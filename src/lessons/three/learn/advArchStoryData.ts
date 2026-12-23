/**
 * Every number in the "beyond grids and labels" lesson. Part 1 is one five-node graph (A to E) used for message passing,
 * the GCN layer, attention over neighbours and over-smoothing; part 2 is metric learning on six photos of two people;
 * part 3 is a few reinforcement-learning updates; part 4 is contrastive learning on a batch of three pairs.
 * Displayed numbers are rounded to 2 decimals (3 where marked) and the next stage is computed from the rounded value, so
 * a learner re-adding what is on screen gets what is on screen. Seeded sampling is only used where the scene says so.
 */
function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gaussOf = (r: () => number) => () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const r2 = (v: number) => { const x = Math.round(v * 100) / 100; return x === 0 ? 0 : x; };
export const r3 = (v: number) => { const x = Math.round(v * 1000) / 1000; return x === 0 ? 0 : x; };
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
export type Vec = number[];
export type Mat = number[][];

/* ================= part 1: one small graph ================= */
export const NAMES = ['A', 'B', 'C', 'D', 'E'];
export const NCOL = ['#2563eb', '#ea580c', '#16a34a', '#7c3aed', '#dc2626'];
export const EDGE5: [number, number][] = [[0, 1], [0, 2], [1, 2], [2, 3], [3, 4]];
export const POS5: [number, number][] = [[-4.5, 0.95], [-4.5, -0.95], [-2.8, 0], [-1.0, 0], [0.7, 0]];
export const NB: number[][] = NAMES.map((_, i) => EDGE5.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])));
export const C_I = 2;
/** one number per node */
export const H0 = [2, 6, 4, 8, 0];
const meanRound = (h: number[]) => h.map((_, i) => r2((h[i] + sum(NB[i].map((j) => h[j]))) / (NB[i].length + 1)));
export const ROUNDS: number[][] = (() => { const o = [H0]; for (let k = 0; k < 12; k++) o.push(meanRound(o[k])); return o; })();
export const spread = (h: number[]) => r2(Math.max(...h) - Math.min(...h));
/** the worked update of one node: its own value, its neighbours' values, the sum and the new value */
export const HAND1 = (i: number) => { const nb = NB[i], vals = nb.map((j) => H0[j]), tot = H0[i] + sum(vals), n = nb.length + 1; return { nb, vals, tot, n, out: r2(tot / n) }; };
/** hop distance from node s (breadth-first) */
export const HOPS = (s: number) => { const d = NAMES.map(() => 99); d[s] = 0; const q = [s]; while (q.length) { const u = q.shift()!; for (const v of NB[u]) if (d[v] === 99) { d[v] = d[u] + 1; q.push(v); } } return d; };

/* ---- GCN layer ---- */
export const DEG1 = NB.map((n) => n.length + 1);
export const AHAT: Mat = NAMES.map((_, i) => NAMES.map((__, j) => (i === j || NB[i].includes(j) ? r2(1 / Math.sqrt(DEG1[i] * DEG1[j])) : 0)));
export const X5: Mat = [[1, 0], [0, 1], [1, 1], [2, 0], [0, 2]];
export const W5: Mat = [[0.8, -0.5], [0.3, 0.9]];
/** the products Â_Cj times x_j for the worked node C (each rounded) */
export const GC_TERMS = NAMES.map((_, j) => (AHAT[C_I][j] ? X5[j].map((v) => r2(AHAT[C_I][j] * v)) : null));
export const AX: Mat = NAMES.map((_, i) => [0, 1].map((c) => r2(sum(NAMES.map((__, j) => r2(AHAT[i][j] * X5[j][c]))))));
const vmW = (x: Vec) => W5[0].map((_, c) => r2(sum(x.map((v, k) => r2(v * W5[k][c])))));
export const AXW: Mat = AX.map(vmW);
export const HGCN: Mat = AXW.map((r) => r.map((v) => Math.max(0, v)));
export const WTERMS = (x: Vec) => W5[0].map((_, c) => x.map((v, k) => r2(v * W5[k][c])));

/* ---- attention over neighbours (GAT-style, one head) ---- */
export const Z5 = H0.map((h) => r2(0.5 * h));
export const GAT_A = [0.5, -0.3];
export const leaky = (x: number) => (x >= 0 ? x : r2(0.2 * x));
export const GAT = (() => {
  const mem = [0, 1, 2, 3], zc = Z5[C_I];
  const raw = mem.map((u) => r2(GAT_A[0] * zc + GAT_A[1] * Z5[u]));
  const e = raw.map(leaky), ex = e.map((v) => r2(Math.exp(v))), tot = r2(sum(ex)), w = ex.map((v) => r2(v / tot));
  const parts = mem.map((u, k) => r2(w[k] * Z5[u]));
  return { mem, raw, e, ex, tot, w, parts, out: r2(sum(parts)), gcnW: mem.map((u) => AHAT[C_I][u]), meanW: mem.map(() => 0.25) };
})();
/** sampling neighbours (GraphSAGE-style): 2 of C's 3 neighbours per draw, seeded */
export const SAGE = (() => {
  const r = rng(11), nb = NB[C_I], full = r2(sum(nb.map((j) => H0[j])) / nb.length);
  const draws = Array.from({ length: 5 }, () => { const pool = [...nb]; const a = pool.splice(Math.floor(r() * pool.length), 1)[0]; const b = pool.splice(Math.floor(r() * pool.length), 1)[0]; return { pick: [a, b].sort(), mean: r2((H0[a] + H0[b]) / 2) }; });
  return { full, draws, avg: r2(sum(draws.map((d) => d.mean)) / draws.length) };
})();

/* ---- label reach through two GCN layers (the karate-club idea on 5 nodes) ---- */
export const AHAT_X: Mat = NAMES.map((_, i) => NAMES.map((__, j) => (i === j || NB[i].includes(j) ? 1 / Math.sqrt(DEG1[i] * DEG1[j]) : 0)));
const sq = (A: Mat) => A.map((r) => r.map((_, j) => sum(r.map((a, k) => a * A[k][j]))));
export const A2 = sq(AHAT_X);
/** how much of node A's (class 0) and node E's (class 1) label has reached each node after two layers */
export const REACH_TERMS = (row: number, col: number) => NAMES.map((_, k) => ({ k, left: r3(AHAT_X[row][k]), right: r3(AHAT_X[k][col]), prod: r3(AHAT_X[row][k] * AHAT_X[k][col]) }));
export const REACH = NAMES.map((_, i) => ({ a: r3(sum(REACH_TERMS(i, 0).map((t) => t.prod))), e: r3(sum(REACH_TERMS(i, 4).map((t) => t.prod))) }));

/* ---- over-smoothing ---- */
export const RESID_ROUNDS: number[][] = (() => { const o = [H0]; for (let k = 0; k < 12; k++) { const m = meanRound(o[k]); o.push(o[k].map((v, i) => r2(0.5 * v + 0.5 * m[i]))); } return o; })();
export const SPREAD_PLAIN = ROUNDS.map(spread);
export const SPREAD_RESID = RESID_ROUNDS.map(spread);

/* ================= part 2: metric learning ================= */
export const PHOTOS = [
  { who: 'Ana', p: [1.0, 2.0] }, { who: 'Ana', p: [1.3, 2.4] }, { who: 'Ana', p: [0.8, 1.7] },
  { who: 'Ben', p: [3.5, 0.8] }, { who: 'Ben', p: [3.1, 1.2] }, { who: 'Ben', p: [3.8, 0.5] },
];
export const WHO_COL: Record<string, string> = { Ana: '#2563eb', Ben: '#ea580c', Cai: '#16a34a' };
export const QUERIES = [{ who: 'Ana', note: 'a new photo of Ana', p: [1.1, 1.8] }, { who: 'Cai', note: 'someone not enrolled', p: [2.2, 3.6] }];
export const THR = 1.0;
export const dist = (a: number[], b: number[]) => r2(Math.hypot(a[0] - b[0], a[1] - b[1]));
export const GALLERY_D = QUERIES.map((q) => PHOTOS.map((g) => dist(q.p, g.p)));
export const NEAREST = GALLERY_D.map((d) => d.indexOf(Math.min(...d)));
export const SAME_D = dist(PHOTOS[0].p, PHOTOS[1].p), DIFF_D = dist(PHOTOS[0].p, PHOTOS[3].p);

/* ---- triplet loss ---- */
export const TRI = { a: [1.0, 2.0], p: [1.3, 2.4], margin: 1.0, lr: 0.3 };
export const NEGS = [{ name: 'easy', p: [3.5, 0.8] }, { name: 'semi-hard', p: [2.0, 2.4] }, { name: 'hard', p: [1.4, 2.3] }];
export const tripLoss = (a: number[], p: number[], n: number[], m = TRI.margin) => ({ dap: dist(a, p), dan: dist(a, n), loss: r2(Math.max(0, dist(a, p) - dist(a, n) + m)) });
export const TRI_ROWS = NEGS.map((n) => ({ ...n, ...tripLoss(TRI.a, TRI.p, n.p) }));
/** one gradient step on the hard triplet: positive moves towards the anchor, negative away from it */
export const TRI_STEP = (() => {
  const { a, p, lr } = TRI, n = NEGS[2].p, dap = Math.hypot(p[0] - a[0], p[1] - a[1]), dan = Math.hypot(n[0] - a[0], n[1] - a[1]);
  const pu = [r2((a[0] - p[0]) / dap), r2((a[1] - p[1]) / dap)], nu = [r2((n[0] - a[0]) / dan), r2((n[1] - a[1]) / dan)];
  const p2 = [r2(p[0] + lr * pu[0]), r2(p[1] + lr * pu[1])], n2 = [r2(n[0] + lr * nu[0]), r2(n[1] + lr * nu[1])];
  return { pu, nu, p2, n2, after: tripLoss(a, p2, n2), before: tripLoss(a, p, n) };
})();
/** share of random negatives that still give a non-zero loss, before and after training has tightened the positive pair */
export const MINING = (() => {
  const g = gaussOf(rng(23)), pts = Array.from({ length: 300 }, () => [2 + 1.5 * g(), 2 + 1.5 * g()]);
  const frac = (dap: number) => r2(pts.filter((q) => Math.hypot(q[0] - TRI.a[0], q[1] - TRI.a[1]) < dap + TRI.margin).length / pts.length);
  const near = pts.filter((q) => Math.hypot(q[0] - TRI.a[0], q[1] - TRI.a[1]) < 0.5 + TRI.margin).length;
  return { early: frac(0.5), late: frac(0.1), n: pts.length, near };
})();

/* ---- ArcFace ---- */
export const ARC = (() => {
  const cls = [20, 90, 160], xDeg = 50, s = 8, deg = (v: number) => (v * Math.PI) / 180;
  const theta = cls.map((c) => Math.abs(xDeg - c));
  const logits = (m: number) => theta.map((t, k) => r2(s * Math.cos(deg(t) + (k === 0 ? m : 0))));
  const soft = (z: number[]) => { const e = z.map((v) => r2(Math.exp(v))), tot = r2(sum(e)); return { e, tot, p: e.map((v) => r2(v / tot)) }; };
  const row = (m: number) => { const z = logits(m), sm = soft(z); return { m, z, ...sm, loss: r2(-Math.log(sm.p[0])) }; };
  return { cls, xDeg, s, theta, cos: theta.map((t) => r2(Math.cos(deg(t)))), plain: row(0), arc: row(0.5), sweep: [0, 0.1, 0.3, 0.5].map(row), deg };
})();

/* ================= part 3: reinforcement learning ================= */
export const DQN = (() => {
  const q = [1.0, 2.0, 0.5], act = 1, rew = 1, gamma = 0.9, qn = [2.5, 1.0, 3.0], lr = 0.5;
  const best = Math.max(...qn), target = r2(rew + gamma * best), delta = r2(target - q[act]), loss = r2(0.5 * delta * delta), upd = r2(q[act] + lr * delta);
  return { q, act, rew, gamma, qn, lr, best, target, delta, loss, upd };
})();
/** five-cell corridor, +1 for reaching the right end, tabular Q-learning with a seeded epsilon-greedy walker */
export const CHAIN = (() => {
  const S = 5, g = 0.9, lr = 0.5, eps = 0.3, r = rng(4), Q: number[][] = Array.from({ length: S }, () => [0, 0]);
  const snaps: { ep: number; v: number[] }[] = [{ ep: 0, v: Q.map((q) => 0 * q[0]) }];
  const want = new Set([1, 3, 8, 40]);
  for (let ep = 1; ep <= 40; ep++) {
    let s = 0;
    for (let st = 0; st < 30 && s < S - 1; st++) {
      const a = r() < eps || Q[s][0] === Q[s][1] ? (r() < 0.5 ? 0 : 1) : Q[s][1] > Q[s][0] ? 1 : 0;
      const s2 = Math.max(0, s + (a ? 1 : -1)), rw = s2 === S - 1 ? 1 : 0, tgt = rw + (s2 === S - 1 ? 0 : g * Math.max(...Q[s2]));
      Q[s][a] += lr * (tgt - Q[s][a]); s = s2;
    }
    if (want.has(ep)) snaps.push({ ep, v: Q.map((q) => r2(Math.max(...q))) });
  }
  const best = Array.from({ length: S }, (_, s) => (s === S - 1 ? 0 : r2(Math.pow(g, S - 2 - s))));
  return { snaps, best, S };
})();

/* ---- policy gradient + clipping ---- */
export const PPO = (() => {
  const pi = [0.5, 0.3, 0.2], a = 1, adv = 2, eta = 0.1, eps = 0.2;
  const softmax = (z: number[]) => { const e = z.map(Math.exp), t = sum(e); return e.map((v) => v / t); };
  const step = (logits: number[]) => { const p = softmax(logits); return logits.map((z, k) => z + eta * adv * ((k === a ? 1 : 0) - p[k])); };
  const l0 = pi.map(Math.log), l1 = step(l0), pi1 = softmax(l1).map(r3), ratio = r2(pi1[a] / pi[a]);
  const clipR = (r: number) => Math.min(1 + eps, Math.max(1 - eps, r));
  const obj = (r: number, A: number) => r2(Math.min(r * A, clipR(r) * A));
  // repeated updates on the same sample: the gradient only flows while the objective is not clipped
  const hist: { k: number; ratio: number; flows: boolean }[] = [];
  let lg = l0;
  for (let k = 0; k <= 5; k++) { const p = softmax(lg).map(r3), rr = r2(p[a] / pi[a]), flows = rr < 1 + eps; hist.push({ k, ratio: rr, flows }); if (flows) lg = step(lg); }
  return { pi, a, adv, eta, eps, l0: l0.map(r2), l1: l1.map(r2), pi1, ratio, unclipped: r2(ratio * adv), clipped: r2(clipR(ratio) * adv), obj, clipR, hist };
})();
/** group-relative advantages for four sampled answers */
export const GRPO = (() => {
  const rw = [0, 1, 0.5, 1], mean = r2(sum(rw) / rw.length), dev = rw.map((v) => r2(v - mean)), sq2 = dev.map((d) => r2(d * d)), vr = r2(sum(sq2) / rw.length), sd = r2(Math.sqrt(vr));
  const adv = dev.map((d) => r2(d / sd));
  const p = 0.3, none = [2, 4, 8, 16, 64].map((G) => ({ G, v: Math.pow(p, G) + Math.pow(1 - p, G) }));
  return { rw, mean, dev, sq: sq2, vr, sd, adv, p, none };
})();

/* ================= part 4: contrastive learning ================= */
export const CON = (() => {
  const deg = (d: number) => (d * Math.PI) / 180, img = [10, 100, 200], txt = [25, 90, 215], tau = 0.5;
  const u = (d: number) => [r2(Math.cos(deg(d))), r2(Math.sin(deg(d)))];
  const I = img.map(u), T = txt.map(u);
  const cos = I.map((a) => T.map((b) => r2(a[0] * b[0] + a[1] * b[1])));
  const lg = cos.map((r) => r.map((v) => r2(v / tau)));
  const rowSoft = (r: number[]) => { const e = r.map((v) => r2(Math.exp(v))), t = r2(sum(e)); return { e, t, p: e.map((v) => r2(v / t)) }; };
  const rows = lg.map(rowSoft), cols = lg[0].map((_, j) => rowSoft(lg.map((r) => r[j])));
  const rl = rows.map((r, i) => r2(-Math.log(r.p[i]))), cl = cols.map((c, j) => r2(-Math.log(c.p[j])));
  const total = r2((sum(rl) / 3 + sum(cl) / 3) / 2);
  return { img, txt, I, T, tau, cos, lg, rows, cols, rl, cl, total, rowLoss: r2(sum(rl) / 3), colLoss: r2(sum(cl) / 3) };
})();
/** seeded simulation (not a trained model): positive pair at cosine 0.8, negatives at cosine ~ N(0, 0.4), temperature 0.5 */
export const BATCH_SIM = (() => {
  const g = gaussOf(rng(31)), tau = 0.5;
  return [2, 8, 32, 128, 512].map((B) => {
    let tot = 0; const T = 400;
    for (let t = 0; t < T; t++) { let s = Math.exp(0.8 / tau); const pos = s; for (let k = 1; k < B; k++) s += Math.exp(Math.max(-1, Math.min(1, 0.4 * g())) / tau); tot += -Math.log(pos / s); }
    return { B, loss: r2(tot / T) };
  });
})();
