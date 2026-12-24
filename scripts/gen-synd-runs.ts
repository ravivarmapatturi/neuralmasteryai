// Generates src/lessons/three/learn/syndRuns.json (every seeded run of the synthetic-data-for-training lesson). Run: node scripts/gen-synd-runs.ts
// World: 4 classes on 4 features, Gaussian classes (true spread 1.0), class shares 0.4 / 0.3 / 0.2 / 0.1 (class 3 is the rare one).
// A: a small MLP learns from 40 real rows plus synthetic rows drawn from a generator fitted on 400 other real rows (spread optionally narrowed).
// B: a Gaussian model is fitted to data and then sampled for the next generation's data (replace, 25% fresh real rows, accumulate).
// C: test rows copied into the training set (leakage).
import { writeFileSync } from 'node:fs';

function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const rd = (v: number, d = 4) => Number(v.toFixed(d));
function shuffle<T>(a: T[], u: () => number): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const C = 4, F = 4, SD = 1.0, PRIOR = [0.4, 0.3, 0.2, 0.1], RARE = 3;
const meanR = rng(11);
const MEANS = Array.from({ length: C }, () => Array.from({ length: F }, () => gauss(meanR) * 1.3));
type Row = { x: number[]; y: number };
const counts = (n: number) => PRIOR.map((p) => Math.round(p * n));
function draw(r: () => number, n: number): Row[] {
  const rows: Row[] = [];
  counts(n).forEach((c, y) => { for (let i = 0; i < c; i++) rows.push({ y, x: MEANS[y].map((m) => m + SD * gauss(r)) }); });
  return shuffle(rows, r);
}

/* ---- the fitted Gaussian model: per class prior, mean and spread (divide by n, as a maximum-likelihood fit does) ---- */
type Fit = { prior: number[]; mean: number[][]; sd: number[][]; n: number[] };
const FLOOR = 1e-3; // only to avoid dividing by zero for a class with one row
function fit(rows: Row[]): Fit {
  const n = Array(C).fill(0), mean = Array.from({ length: C }, () => Array(F).fill(0)), sd = Array.from({ length: C }, () => Array(F).fill(0));
  for (const r of rows) { n[r.y]++; for (let j = 0; j < F; j++) mean[r.y][j] += r.x[j]; }
  for (let k = 0; k < C; k++) for (let j = 0; j < F; j++) mean[k][j] = n[k] ? mean[k][j] / n[k] : 0;
  for (const r of rows) for (let j = 0; j < F; j++) sd[r.y][j] += (r.x[j] - mean[r.y][j]) ** 2;
  for (let k = 0; k < C; k++) for (let j = 0; j < F; j++) sd[k][j] = n[k] ? Math.max(FLOOR, Math.sqrt(sd[k][j] / n[k])) : 0;
  return { prior: n.map((v) => v / rows.length), mean, sd, n };
}
function sampleFrom(f: Fit, r: () => number, n: number, mult = 1): Row[] {
  const rows: Row[] = [];
  const cum: number[] = []; let s = 0; for (const p of f.prior) { s += p; cum.push(s); }
  for (let i = 0; i < n; i++) {
    const u = r() * s; let y = cum.findIndex((c) => u < c); if (y < 0) y = C - 1;
    rows.push({ y, x: f.mean[y].map((m, j) => m + mult * f.sd[y][j] * gauss(r)) });
  }
  return rows;
}
function predictFit(f: Fit, x: number[]): number {
  let best = -1, bl = -Infinity;
  for (let k = 0; k < C; k++) {
    if (f.prior[k] <= 0) continue;
    let l = Math.log(f.prior[k]);
    for (let j = 0; j < F; j++) { const z = (x[j] - f.mean[k][j]) / f.sd[k][j]; l += -Math.log(f.sd[k][j]) - 0.5 * z * z; }
    if (l > bl) { bl = l; best = k; }
  }
  return best;
}
const TRUTH: Fit = { prior: PRIOR, mean: MEANS, sd: MEANS.map(() => Array(F).fill(SD)), n: PRIOR.map((p) => p * 1000) };
function accOf(pred: (x: number[]) => number, test: Row[]) {
  let ok = 0, rare = 0, rareOk = 0;
  for (const t of test) { const hit = pred(t.x) === t.y; if (hit) ok++; if (t.y === RARE) { rare++; if (hit) rareOk++; } }
  return { acc: ok / test.length, rareRecall: rare ? rareOk / rare : 0 };
}
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const sdev = (a: number[]) => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
const q = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))]; };

/* ---- the small MLP (4-16-4, ReLU), plain full-batch gradient descent ---- */
const H = 16;
function mlpTrain(rows: Row[], seed: number, steps = 300, lr = 0.15) {
  const r = rng(seed);
  const W1 = Float64Array.from({ length: F * H }, () => gauss(r) * Math.sqrt(2 / F)), b1 = new Float64Array(H);
  const W2 = Float64Array.from({ length: H * C }, () => gauss(r) * Math.sqrt(2 / H) * 0.3), b2 = new Float64Array(C);
  const n = rows.length;
  const hid = new Float64Array(H), z = new Float64Array(C);
  for (let s = 0; s < steps; s++) {
    const gW1 = new Float64Array(F * H), gb1 = new Float64Array(H), gW2 = new Float64Array(H * C), gb2 = new Float64Array(C);
    for (const row of rows) {
      for (let h = 0; h < H; h++) { let a = b1[h]; for (let j = 0; j < F; j++) a += W1[j * H + h] * row.x[j]; hid[h] = a > 0 ? a : 0; }
      let m = -Infinity; for (let k = 0; k < C; k++) { let a = b2[k]; for (let h = 0; h < H; h++) a += W2[h * C + k] * hid[h]; z[k] = a; m = Math.max(m, a); }
      let sum = 0; for (let k = 0; k < C; k++) { z[k] = Math.exp(z[k] - m); sum += z[k]; }
      const dz = new Float64Array(C); for (let k = 0; k < C; k++) dz[k] = z[k] / sum - (k === row.y ? 1 : 0);
      for (let k = 0; k < C; k++) { gb2[k] += dz[k]; for (let h = 0; h < H; h++) gW2[h * C + k] += dz[k] * hid[h]; }
      for (let h = 0; h < H; h++) {
        if (hid[h] <= 0) continue;
        let dh = 0; for (let k = 0; k < C; k++) dh += dz[k] * W2[h * C + k];
        gb1[h] += dh; for (let j = 0; j < F; j++) gW1[j * H + h] += dh * row.x[j];
      }
    }
    for (let i = 0; i < W1.length; i++) W1[i] -= (lr * gW1[i]) / n;
    for (let i = 0; i < b1.length; i++) b1[i] -= (lr * gb1[i]) / n;
    for (let i = 0; i < W2.length; i++) W2[i] -= (lr * gW2[i]) / n;
    for (let i = 0; i < b2.length; i++) b2[i] -= (lr * gb2[i]) / n;
  }
  return (x: number[]) => {
    for (let h = 0; h < H; h++) { let a = b1[h]; for (let j = 0; j < F; j++) a += W1[j * H + h] * x[j]; hid[h] = a > 0 ? a : 0; }
    let best = 0, bv = -Infinity; for (let k = 0; k < C; k++) { let a = b2[k]; for (let h = 0; h < H; h++) a += W2[h * C + k] * hid[h]; if (a > bv) { bv = a; best = k; } }
    return best;
  };
}

/* ================= A: gains from synthetic rows ================= */
const SEEDS_A = 20, N_REAL = 40, N_TEACH = 400;
const M_LIST = [0, 40, 160, 640, 1280];
const MULTS = [1, 0.6, 0.3];
const testSet = draw(rng(999), 2000);
type Cell = { accs: number[]; rares: number[] };
const A: Record<string, Cell> = {};
const put = (k: string, v: { acc: number; rareRecall: number }) => { (A[k] ??= { accs: [], rares: [] }).accs.push(v.acc); A[k].rares.push(v.rareRecall); };
for (let s = 0; s < SEEDS_A; s++) {
  const r = rng(1000 + s);
  const real = draw(r, N_REAL), teach = draw(r, N_TEACH), gen = fit(teach);
  put('real400', accOf(mlpTrain(teach, 5000 + s), testSet));
  put('bayes', accOf((x) => predictFit(TRUTH, x), testSet));
  put('fitQDA40', accOf((x) => predictFit(fit(real), x), testSet));
  for (const mult of MULTS) {
    const pool = sampleFrom(gen, r, Math.max(...M_LIST), mult);
    for (const m of M_LIST) put(`mix_${mult}_${m}`, accOf(mlpTrain([...real, ...pool.slice(0, m)], 5000 + s), testSet));
    put(`only_${mult}_640`, accOf(mlpTrain(pool.slice(0, 640), 5000 + s), testSet));
  }
}
const A_OUT = Object.fromEntries(Object.entries(A).map(([k, v]) => [k, { acc: rd(mean(v.accs)), se: rd(sdev(v.accs) / Math.sqrt(v.accs.length)), rare: rd(mean(v.rares)) }]));

/* ================= B: recursive training ================= */
const SEEDS_B = 40, GENS = 30, N_GEN = 40, N_FRESH = 10;
type Pol = 'replace' | 'anchor' | 'accumulate';
const POLS: Pol[] = ['replace', 'anchor', 'accumulate'];
const B: Record<Pol, { sd: number[][]; rare: number[][]; alive: number[][]; acc: number[][]; rareRecall: number[][]; tail: number[][]; lost: number[] }> = Object.fromEntries(POLS.map((p) => [p, { sd: [], rare: [], alive: [], acc: [], rareRecall: [], tail: [], lost: [] }])) as never;
const spread = (f: Fit) => { let s = 0, n = 0; for (let k = 0; k < C; k++) { if (f.prior[k] <= 0) continue; for (let j = 0; j < F; j++) { s += f.sd[k][j]; n++; } } return s / n; };
/** share of real test rows the model could hardly produce: some feature more than 3 fitted spreads from the model's mean for the row's class (an absent class counts as outside) */
const tailMass = (f: Fit) => { let out = 0; for (const row of testSet) { if (f.prior[row.y] <= 0) { out++; continue; } if (row.x.some((v, j) => Math.abs(v - f.mean[row.y][j]) / f.sd[row.y][j] > 3)) out++; } return out / testSet.length; };
for (const pol of POLS) {
  for (let s = 0; s < SEEDS_B; s++) {
    const r = rng(2000 + s);
    const real0 = draw(r, N_TEACH);
    let model = fit(real0);
    let pool: Row[] = [...real0];
    const sd: number[] = [], rare: number[] = [], alive: number[] = [], acc: number[] = [], rr: number[] = [], tail: number[] = [];
    const rec = () => { sd.push(rd(spread(model))); rare.push(rd(model.prior[RARE])); alive.push(model.prior.filter((v) => v > 0).length); const a = accOf((x) => predictFit(model, x), testSet); acc.push(rd(a.acc)); rr.push(rd(a.rareRecall)); tail.push(rd(tailMass(model))); };
    rec();
    let lostAt = -1;
    for (let g = 1; g <= GENS; g++) {
      if (pol === 'replace') model = fit(sampleFrom(model, r, N_GEN));
      else if (pol === 'anchor') model = fit([...sampleFrom(model, r, N_GEN - N_FRESH), ...draw(r, N_FRESH * 10).slice(0, N_FRESH)]);
      else { pool = [...pool, ...sampleFrom(model, r, N_GEN)]; model = fit(pool); }
      if (lostAt < 0 && model.prior[RARE] === 0) lostAt = g;
      rec();
    }
    B[pol].sd.push(sd); B[pol].rare.push(rare); B[pol].alive.push(alive); B[pol].acc.push(acc); B[pol].rareRecall.push(rr); B[pol].tail.push(tail); B[pol].lost.push(lostAt);
  }
}
const col = (m: number[][], g: number) => m.map((row) => row[g]);
const B_OUT = Object.fromEntries(POLS.map((p) => {
  const o = B[p];
  const series = (m: number[][]) => Array.from({ length: GENS + 1 }, (_, g) => rd(mean(col(m, g))));
  return [p, {
    sd: series(o.sd), sdLo: Array.from({ length: GENS + 1 }, (_, g) => rd(q(col(o.sd, g), 0.1))), sdHi: Array.from({ length: GENS + 1 }, (_, g) => rd(q(col(o.sd, g), 0.9))),
    rare: series(o.rare), alive: series(o.alive), acc: series(o.acc), rareRecall: series(o.rareRecall), tail: series(o.tail),
    absent: Array.from({ length: GENS + 1 }, (_, g) => col(o.rare, g).filter((v) => v === 0).length),
    lostBy: Array.from({ length: GENS + 1 }, (_, g) => o.lost.filter((v) => v >= 0 && v <= g).length), lostFirst: o.lost.filter((v) => v >= 0).sort((a, b) => a - b),
  }];
}));

/* ---- hand example: one class, one feature, n = 5, three generations ---- */
const hr = rng(77);
const HAND_N = 5;
let hm = 0, hs = 1;
const hand: { xs: number[]; mean: number; sd: number }[] = [];
for (let g = 0; g < 4; g++) {
  const xs = Array.from({ length: HAND_N }, () => rd(hm + hs * gauss(hr), 2));
  hm = xs.reduce((a, v) => a + v, 0) / HAND_N; hs = Math.sqrt(xs.reduce((a, v) => a + (v - hm) ** 2, 0) / HAND_N);
  hand.push({ xs, mean: rd(hm, 4), sd: rd(hs, 4) });
}
/* many-seed average of the single-class shrink, to compare with ((n-1)/n)^g */
const shrink: number[] = [];
{
  const N = 16, G = 30, S = 4000, r = rng(4242), acc = Array(G + 1).fill(0);
  for (let s = 0; s < S; s++) { let m = 0, v = 1; acc[0] += v; for (let g = 1; g <= G; g++) { const xs = Array.from({ length: N }, () => m + Math.sqrt(v) * gauss(r)); m = mean(xs); v = xs.reduce((a, x) => a + (x - m) ** 2, 0) / N; acc[g] += v; } }
  for (let g = 0; g <= G; g++) shrink.push(rd(acc[g] / S));
}

/* ================= C: copies of test rows in training ================= */
const C_SEEDS = 20, C_LEAK = 50, C_EVAL = 200;
const cl: number[] = [], cc: number[] = [], cb: number[] = [];
for (let s = 0; s < C_SEEDS; s++) {
  const r = rng(3000 + s);
  const real = draw(r, N_REAL), ev = draw(r, C_EVAL), leaked = ev.slice(0, C_LEAK), clean = ev.slice(C_LEAK);
  const f = mlpTrain([...real, ...leaked], 7000 + s, 600, 0.3), g = mlpTrain(real, 7000 + s, 600, 0.3);
  cl.push(accOf(f, leaked).acc); cc.push(accOf(f, clean).acc); cb.push(accOf(g, clean).acc);
}
const leak = { nEval: C_EVAL, nLeak: C_LEAK, seeds: C_SEEDS, accLeaked: rd(mean(cl)), accClean: rd(mean(cc)), accCleanNoLeak: rd(mean(cb)), accAll: rd((C_LEAK * mean(cl) + (C_EVAL - C_LEAK) * mean(cc)) / C_EVAL) };

const out = {
  cfg: { C, F, sd: SD, prior: PRIOR, rare: RARE, hidden: H, nReal: N_REAL, nTeach: N_TEACH, nTest: testSet.length, seedsA: SEEDS_A, seedsB: SEEDS_B, gens: GENS, nGen: N_GEN, nFresh: N_FRESH, mList: M_LIST, mults: MULTS, floor: FLOOR },
  A: A_OUT, B: B_OUT, hand: { n: HAND_N, gens: hand }, shrink: { n: 16, v: shrink }, leak,
  batch: { means: MEANS.map((m) => m.map((v) => rd(v, 3))) },
};
writeFileSync(new URL('../src/lessons/three/learn/syndRuns.json', import.meta.url), JSON.stringify(out));
console.log('A', JSON.stringify(A_OUT, null, 0));
for (const p of POLS) { const o = B_OUT[p]; console.log('B', p, 'sd', [0, 1, 5, 10, 20, 30].map((g) => o.sd[g]).join(' '), '| rare', [0, 10, 30].map((g) => o.rare[g]).join(' '), '| acc', [0, 10, 30].map((g) => o.acc[g]).join(' '), '| rareRecall', [0, 10, 30].map((g) => o.rareRecall[g]).join(' '), '| tail', [0, 10, 30].map((g) => o.tail[g]).join(' '), '| absent', o.absent[10], o.absent[30], '| lost', o.lostBy[30], o.lostFirst.join(',')); }
console.log('hand', JSON.stringify(hand));
console.log('shrink', shrink[0], shrink[10], shrink[30], 'theory', 0.9375 ** 30);
console.log('leak', JSON.stringify(leak));
