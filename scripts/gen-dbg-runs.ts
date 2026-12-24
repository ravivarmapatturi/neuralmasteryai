// Generates src/lessons/three/learn/dbgRuns.json (every trained run of the debugging-training-runs lesson). Run: node scripts/gen-dbg-runs.ts
// A seeded 4-class classifier on 6 features: a small ReLU MLP trained with plain gradient descent, with bugs injected on purpose.
import { writeFileSync } from 'node:fs';

function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const rd = (v: number, d = 4) => Number(v.toFixed(d));
function shuffle<T>(a: T[], u: () => number): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const C = 4, F = 6;
const meanR = rng(5);
const MEANS = Array.from({ length: C }, () => Array.from({ length: F }, () => gauss(meanR) * 1.0));
type Row = { x: number[]; y: number };
function makeRows(seed: number, n: number, sd: number): Row[] {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => { const y = i % C; return { x: MEANS[y].map((m) => rd(m + sd * gauss(r), 3)), y }; });
}
const SD = 1.4;
const TRAIN = shuffle(makeRows(21, 64, SD), rng(3));
const VAL = shuffle(makeRows(22, 400, SD), rng(4));
const BIG = shuffle(makeRows(23, 512, SD), rng(6));

type Net = { sizes: number[]; W: Float64Array[]; b: Float64Array[] };
function initNet(sizes: number[], seed: number, o: { scale?: number; outScale?: number; bias?: number } = {}): Net {
  const r = rng(seed), W: Float64Array[] = [], b: Float64Array[] = [];
  for (let l = 0; l < sizes.length - 1; l++) {
    const fi = sizes[l], fo = sizes[l + 1], last = l === sizes.length - 2;
    const std = Math.sqrt(2 / fi) * (o.scale ?? 1) * (last ? (o.outScale ?? 0.2) : 1);
    W.push(Float64Array.from({ length: fi * fo }, () => gauss(r) * std));
    b.push(new Float64Array(fo).fill(last ? 0 : (o.bias ?? 0)));
  }
  return { sizes, W, b };
}
const clone = (n: Net): Net => ({ sizes: n.sizes, W: n.W.map((w) => w.slice()), b: n.b.map((w) => w.slice()) });
function softmax(z: ArrayLike<number>): number[] { let m = -Infinity; for (let i = 0; i < z.length; i++) m = Math.max(m, z[i]); const e = Array.from(z, (v) => Math.exp(v - m)); const s = e.reduce((a, v) => a + v, 0); return e.map((v) => v / s); }
type Fw = { a: Float64Array[]; z: Float64Array[] };
function fwd(n: Net, x: number[]): Fw {
  const a: Float64Array[] = [Float64Array.from(x)], z: Float64Array[] = [];
  for (let l = 0; l < n.W.length; l++) {
    const fi = n.sizes[l], fo = n.sizes[l + 1], zz = new Float64Array(fo);
    for (let j = 0; j < fo; j++) { let s = n.b[l][j]; for (let i = 0; i < fi; i++) s += n.W[l][i * fo + j] * a[l][i]; zz[j] = s; }
    z.push(zz);
    a.push(l === n.W.length - 1 ? zz : zz.map((v) => (v > 0 ? v : 0)));
  }
  return { a, z };
}
type Opt = { mode?: 'ce' | 'softmax2' | 'naive'; noMask?: boolean };
/** loss of one row; adds its gradient (scaled by w) into g when given */
function one(n: Net, row: Row, g: { W: Float64Array[]; b: Float64Array[]; da?: number[] } | null, w: number, o: Opt): number {
  const f = fwd(n, row.x), L = n.W.length, logits = f.z[L - 1];
  const p = o.mode === 'naive' ? (() => { const e = Array.from(logits, (v) => Math.exp(v)), t = e.reduce((a, v) => a + v, 0); return e.map((v) => v / t); })() : softmax(logits);
  let loss: number, dz: number[];
  if (o.mode === 'softmax2') {
    const q = softmax(p); loss = -Math.log(q[row.y]);
    const gp = q.map((v, k) => v - (k === row.y ? 1 : 0)), s = p.reduce((a, v, k) => a + v * gp[k], 0);
    dz = p.map((v, k) => v * (gp[k] - s));
  } else if (o.mode === 'naive') {
    loss = -Math.log(p[row.y]); dz = p.map((v, k) => v - (k === row.y ? 1 : 0));
  } else {
    const m = Math.max(...logits), lse = Math.log(logits.reduce((a, v) => a + Math.exp(v - m), 0)) + m;
    loss = lse - logits[row.y]; dz = p.map((v, k) => v - (k === row.y ? 1 : 0));
  }
  if (g) {
    let d = Float64Array.from(dz, (v) => v * w);
    for (let l = L - 1; l >= 0; l--) {
      const fi = n.sizes[l], fo = n.sizes[l + 1], dp = new Float64Array(fi);
      for (let j = 0; j < fo; j++) { g.b[l][j] += d[j]; for (let i = 0; i < fi; i++) { g.W[l][i * fo + j] += d[j] * f.a[l][i]; dp[i] += d[j] * n.W[l][i * fo + j]; } }
      if (g.da) g.da[l] += Math.hypot(...dp) * w;
      if (l > 0) d = dp.map((v, i) => (o.noMask || f.z[l - 1][i] > 0 ? v : 0)); else break;
    }
  }
  return loss;
}
const zeroG = (n: Net) => ({ W: n.W.map((w) => new Float64Array(w.length)), b: n.b.map((w) => new Float64Array(w.length)), da: new Array<number>(n.W.length).fill(0) });
function batch(n: Net, rows: Row[], g: ReturnType<typeof zeroG> | null = null, o: Opt = {}) { let s = 0; for (const r of rows) s += one(n, r, g, 1 / rows.length, o); return s / rows.length; }
const acc = (n: Net, rows: Row[]) => rows.filter((r) => { const z = fwd(n, r.x).z[n.W.length - 1]; return z.indexOf(Math.max(...z)) === r.y; }).length / rows.length;
const gnorm = (g: ReturnType<typeof zeroG>) => Math.sqrt(g.W.reduce((a, w) => a + w.reduce((s, v) => s + v * v, 0), 0) + g.b.reduce((a, w) => a + w.reduce((s, v) => s + v * v, 0), 0));
const layerNorms = (g: ReturnType<typeof zeroG>) => g.W.map((w) => Math.sqrt(w.reduce((s, v) => s + v * v, 0)));
const maxAbsW = (n: Net) => Math.max(...n.W.map((w) => Math.max(...w.map(Math.abs))));
/** hidden units that are zero on every row, per hidden layer */
function dead(n: Net, rows: Row[]) {
  return n.W.slice(0, -1).map((_, l) => { const fo = n.sizes[l + 1]; let d = 0; for (let j = 0; j < fo; j++) if (rows.every((r) => fwd(n, r.x).z[l][j] <= 0)) d++; return d; });
}

type TO = { lr: number; steps: number; wd?: number; accumulate?: boolean; val?: Row[]; every?: number } & Opt;
function train(n0: Net, rows: Row[], o: TO) {
  const n = clone(n0), acc2 = zeroG(n), every = o.every ?? 1;
  const loss: (number | null)[] = [], vloss: (number | null)[] = [], tacc: number[] = [], vacc: number[] = [], gn: (number | null)[] = [], deadAt: number[][] = [], maxW: (number | null)[] = [], maxZ: (number | null)[] = [];
  let nanAt = -1, firstG: number[] = [];
  for (let t = 0; t <= o.steps; t++) {
    const g = zeroG(n), l = batch(n, rows, g, o);
    if (t === 0) firstG = layerNorms(g);
    if (t % every === 0) {
      loss.push(Number.isFinite(l) ? rd(l) : null); gn.push(Number.isFinite(gnorm(g)) ? rd(gnorm(g)) : null); maxW.push(Number.isFinite(maxAbsW(n)) ? rd(maxAbsW(n), 3) : null);
      { const mz = Math.max(...rows.map((r) => Math.max(...fwd(n, r.x).z[n.W.length - 1].map(Math.abs)))); maxZ.push(Number.isFinite(mz) ? rd(mz, 2) : null); }
      tacc.push(rd(acc(n, rows))); if (o.val) { const v = batch(n, o.val); vloss.push(Number.isFinite(v) ? rd(v) : null); vacc.push(rd(acc(n, o.val))); }
      deadAt.push(dead(n, rows));
    }
    if (!Number.isFinite(l) && nanAt < 0) nanAt = t;
    if (t === o.steps || nanAt >= 0) break;
    const use = o.accumulate ? acc2 : g;
    if (o.accumulate) { for (let k = 0; k < n.W.length; k++) { g.W[k].forEach((v, i) => { acc2.W[k][i] += v; }); g.b[k].forEach((v, i) => { acc2.b[k][i] += v; }); } }
    for (let k = 0; k < n.W.length; k++) { for (let i = 0; i < n.W[k].length; i++) n.W[k][i] -= o.lr * (use.W[k][i] + (o.wd ?? 0) * n.W[k][i]); for (let i = 0; i < n.b[k].length; i++) n.b[k][i] -= o.lr * use.b[k][i]; }
  }
  return { loss, vloss, tacc, vacc, gn, deadAt, maxW, maxZ, nanAt, firstG: firstG.map((v) => rd(v, 5)), final: n };
}
const SZ = [F, 32, 32, C];
const strip = (r: ReturnType<typeof train>) => { const { final, ...rest } = r; void final; return rest; };

/* ---- 1. step-0 loss: sane init against a big output layer ---- */
const NETA = initNet(SZ, 7);
const NETBIG = initNet(SZ, 7, { outScale: 10 });
const loss0 = (n: Net) => rd(batch(n, TRAIN), 4);
const init0 = { good: loss0(NETA), big: loss0(NETBIG), uniform: rd(Math.log(C), 4), goodVal: rd(batch(NETA, VAL)), params: NETA.W.reduce((a, w) => a + w.length, 0) + NETA.b.reduce((a, w) => a + w.length, 0) };

/* ---- 2. one batch of 8 rows: the overfit test ---- */
const ONE = TRAIN.slice(0, 8);
const shufY = shuffle(ONE.map((r) => r.y), rng(77));
const ONE_SH: Row[] = ONE.map((r, i) => ({ x: r.x, y: shufY[i] }));
const one8 = (rows: Row[], o: Partial<TO>) => strip(train(NETA, rows, { lr: 0.2, steps: 150, ...o }));
const oneBatch = { ok: one8(ONE, {}), nostep: one8(ONE, { lr: 0 }), soft2: one8(ONE, { mode: 'softmax2' }), shuffled: one8(ONE_SH, {}), shufLabels: shufY, labels: ONE.map((r) => r.y) };

/* ---- 4. learning-rate sweep on the full 64 rows ---- */
const lrs = { low: 0.0005, ok: 0.1, mid: 0.5, high: 3 };
const lrRuns = Object.fromEntries(Object.entries(lrs).map(([k, lr]) => [k, { lr, ...strip(train(NETA, TRAIN, { lr, steps: 200, val: VAL })) }]));

/* ---- 5. shuffled labels on the whole training set ---- */
const trY = shuffle(TRAIN.map((r) => r.y), rng(88));
const TRAIN_SH: Row[] = TRAIN.map((r, i) => ({ x: r.x, y: trY[i] }));
const shRun = strip(train(NETA, TRAIN_SH, { lr: 0.1, steps: 600, val: VAL, every: 3 }));
const okRun = strip(train(NETA, TRAIN, { lr: 0.1, steps: 600, val: VAL, every: 3 }));
const sameLabels = TRAIN.filter((r, i) => r.y === trY[i]).length;

/* ---- 6. forgotten zero_grad ---- */
const accRun = strip(train(NETA, TRAIN, { lr: 0.1, steps: 60, val: VAL, accumulate: true }));
const accOk = strip(train(NETA, TRAIN, { lr: 0.1, steps: 60, val: VAL }));

/* ---- 7. leaked validation rows ---- */
const clean = VAL.slice(0, 60), leaked = TRAIN.slice(0, 40);
const leakVal = shuffle([...clean, ...leaked.map((r) => ({ x: r.x.slice(), y: r.y }))], rng(31));
const key = (r: Row) => r.x.join(',');
const trainKeys = new Set(TRAIN.map(key));
const leakRun = train(NETA, TRAIN, { lr: 0.1, steps: 600 });
const leak = { nVal: leakVal.length, nLeak: leakVal.filter((r) => trainKeys.has(key(r))).length, accAll: rd(acc(leakRun.final, leakVal)), accLeaked: rd(acc(leakRun.final, leaked)), accClean: rd(acc(leakRun.final, clean)), accTrain: rd(acc(leakRun.final, TRAIN)),
  lossAll: rd(batch(leakRun.final, leakVal)), lossClean: rd(batch(leakRun.final, clean)), lossLeaked: rd(batch(leakRun.final, leaked)) };

/* ---- 8. dead ReLUs ---- */

/* ---- 9. per-layer gradient norms at step 0 (6 weight layers, width 16) ---- */
const DEEP = [F, 16, 16, 16, 16, 16, C];
const depthRun = Object.fromEntries([['small', 0.5], ['good', 1], ['big', 2]].map(([k, s]) => { const n = initNet(DEEP, 9, { scale: s as number }); const g = zeroG(n); const l = batch(n, TRAIN, g); return [k, { scale: s, loss0: rd(l), layers: layerNorms(g).map((v) => rd(v, 6)), da: g.da.map((v) => rd(v, 6)) }]; }));

/* ---- 10. NaN tracing: a learning rate far too high ---- */
const nanLr = 10;
const nanRun = strip(train(NETA, TRAIN, { lr: nanLr, steps: 40, mode: 'naive' }));
const nanStable = strip(train(NETA, TRAIN, { lr: nanLr, steps: 40 }));

/* ---- 11. gradient check on one weight ---- */
const GN = initNet([F, 8, C], 13, { outScale: 1 });
const checkRows = TRAIN.slice(0, 8);
const gA = zeroG(GN); batch(GN, checkRows, gA);
const gB = zeroG(GN); batch(GN, checkRows, gB, { noMask: true });
const eps = 1e-5;
const probe = (l: number, idx: number) => { const p = clone(GN), m = clone(GN); p.W[l][idx] += eps; m.W[l][idx] -= eps; return (batch(p, checkRows) - batch(m, checkRows)) / (2 * eps); };
const gcheck = [[0, 3], [1, 5]].map(([l, i]) => { const num = probe(l, i), ok = gA.W[l][i], bug = gB.W[l][i]; return { layer: l, idx: i, num, ok, bug, relOk: Math.abs(num - ok) / Math.max(Math.abs(num), Math.abs(ok)), relBug: Math.abs(num - bug) / Math.max(Math.abs(num), Math.abs(bug)) }; });

/* ---- 12. reading the curves: little data, more data, weight decay ---- */
const NETW = initNet(SZ, 7);
const curve = (rows: Row[], o: Partial<TO>) => strip(train(NETW, rows, { lr: 0.1, steps: 400, val: VAL, every: 4, ...o }));
const curves = { small: curve(TRAIN, {}), big: curve(BIG, {}), decay: curve(TRAIN, { wd: 0.05 }), under: curve(TRAIN, { lr: 0.002 }) };

const out = { cfg: { C, F, sd: SD, sizes: SZ, nTrain: TRAIN.length, nVal: VAL.length, nBig: BIG.length }, init0, oneBatch, lrRuns, lrs, sh: { run: shRun, ok: okRun, sameLabels }, acc: { bug: accRun, ok: accOk }, leak, depthRun, nan: { lr: nanLr, run: nanRun, stable: nanStable }, gcheck, curves,
  trainX: TRAIN.slice(0, 8).map((r) => r.x), trainY: TRAIN.slice(0, 8).map((r) => r.y) };
writeFileSync(new URL('../src/lessons/three/learn/dbgRuns.json', import.meta.url), JSON.stringify(out));
const L = (a: (number | null)[], i: number) => (a[i] ?? 'null');
console.log('init0', JSON.stringify(init0));
for (const [k, r] of Object.entries(oneBatch)) if (!Array.isArray(r)) console.log('one', k, 'loss0', r.loss[0], 'l10', r.loss[10], 'l50', r.loss[50], 'l150', r.loss[150], 'acc', r.tacc[150]);
for (const [k, r] of Object.entries(lrRuns)) console.log('lr', k, 'loss', L(r.loss, 0), L(r.loss, 10), L(r.loss, 50), L(r.loss, 100), L(r.loss, 200), 'val', L(r.vloss, 200), 'vacc', r.vacc[Math.min(200, r.vacc.length - 1)], 'nan', r.nanAt);
console.log('sh', 'same', sameLabels, 'train', shRun.loss[0], shRun.loss[100], shRun.tacc[200], 'val', shRun.vloss[200], shRun.vacc[200], '| ok train', okRun.loss[200], okRun.tacc[200], 'val', okRun.vloss[200], okRun.vacc[200]);
for (const [k, r] of Object.entries(acc)) console.log('accum', k, r.loss.slice(0, 8).join(' '), '...', r.loss[60], 'nan', r.nanAt, 'vacc', r.vacc[60]);
console.log('leak', JSON.stringify(leak));
for (const [k, r] of Object.entries(depthRun)) console.log('depth', k, JSON.stringify(r));
console.log('nanstable', nanStable.nanAt, nanStable.loss.slice(0,8).join(' '), nanStable.maxZ.slice(0,8).join(' '));
console.log('nan', nanRun.nanAt, nanRun.maxZ.join(' '), nanRun.loss.slice(0, 8).join(' '), nanRun.maxW.slice(0, 8).join(' '), nanRun.gn.slice(0, 8).join(' '), nanRun.firstG.join(' '));
console.log('gcheck', JSON.stringify(gcheck));
for (const [k, r] of Object.entries(curves)) { const vi = r.vloss.indexOf(Math.min(...(r.vloss as number[]))); console.log('curve', k, 'train', r.loss[0], r.loss[r.loss.length - 1], 'val', r.vloss[0], r.vloss[r.vloss.length - 1], 'bestval', vi * 4, r.vloss[vi], 'acc', r.tacc[r.tacc.length - 1], r.vacc[r.vacc.length - 1]); }
