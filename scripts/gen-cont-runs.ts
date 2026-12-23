// Generates src/lessons/three/learn/contRuns.json (every trained model of the continual-learning lesson). Run: node scripts/gen-cont-runs.ts
import { writeFileSync } from 'node:fs';

function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const rd = (v: number, d = 3) => Number(v.toFixed(d));

/* ---------- data: six blobs on a ring, three tasks of two classes ---------- */
const NC = 6, H = 16, NTR = 20, NTE = 40, SD = 0.42, RAD = 2.0;
const centre = (c: number): [number, number] => [RAD * Math.cos((c * Math.PI) / 3), RAD * Math.sin((c * Math.PI) / 3)];
type Ex = { x: [number, number]; y: number };
function blobs(seed: number, n: number, cls: number[], cen = centre, sd = SD): Ex[] {
  const r = rng(seed), out: Ex[] = [];
  for (const c of cls) for (let i = 0; i < n; i++) { const m = cen(c); out.push({ x: [m[0] + sd * gauss(r), m[1] + sd * gauss(r)], y: c }); }
  return out;
}
const TASKS = [[0, 1], [2, 3], [4, 5]];
const train = TASKS.map((cl, t) => blobs(100 + t, NTR, cl)), test = TASKS.map((cl, t) => blobs(200 + t, NTE, cl));

/* ---------- a 2 -> 16 -> K network, full-batch gradient descent ---------- */
const nP = (K: number) => H * 2 + H + K * H + K;
function init(K: number, seed: number) { const r = rng(seed), p = new Float64Array(nP(K)); for (let i = 0; i < H * 2; i++) p[i] = gauss(r) * 0.8; for (let i = 0; i < K * H; i++) p[H * 3 + i] = gauss(r) * 0.4; return p; }
function fwd(p: Float64Array, x: [number, number], K: number) {
  const h = new Array(H), z = new Array(K);
  for (let j = 0; j < H; j++) h[j] = Math.tanh(p[j * 2] * x[0] + p[j * 2 + 1] * x[1] + p[H * 2 + j]);
  for (let k = 0; k < K; k++) { let s = p[H * 3 + K * H + k]; for (let j = 0; j < H; j++) s += p[H * 3 + k * H + j] * h[j]; z[k] = s; }
  return { h, z };
}
const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
/** gradient of cross-entropy of one example (target index y) into g, scaled by w; head restricted to `cols` (a mask of trainable logits) */
function exGrad(p: Float64Array, x: [number, number], y: number, K: number, g: Float64Array, w: number, logits?: number[]) {
  const { h, z } = fwd(p, x, K);
  const ks = logits ?? [...Array(K).keys()], pr = softmax(ks.map((k) => z[k])), dz = new Array(K).fill(0);
  ks.forEach((k, i) => { dz[k] = pr[i] - (k === y ? 1 : 0); });
  const dh = new Array(H).fill(0);
  for (const k of ks) { g[H * 3 + K * H + k] += w * dz[k]; for (let j = 0; j < H; j++) { g[H * 3 + k * H + j] += w * dz[k] * h[j]; dh[j] += dz[k] * p[H * 3 + k * H + j]; } }
  for (let j = 0; j < H; j++) { const d = dh[j] * (1 - h[j] * h[j]) * w; g[j * 2] += d * x[0]; g[j * 2 + 1] += d * x[1]; g[H * 2 + j] += d; }
  return pr[ks.indexOf(y)];
}
type Opts = { lr?: number; steps?: number; ewc?: { lam: number; F: Float64Array; star: Float64Array }; frozen?: (i: number) => boolean; logits?: number[]; every?: (s: number, p: Float64Array) => void };
function fit(p: Float64Array, data: Ex[], K: number, o: Opts = {}) {
  const lr = o.lr ?? 0.25, steps = o.steps ?? 500, g = new Float64Array(p.length);
  for (let s = 0; s < steps; s++) {
    g.fill(0);
    for (const e of data) exGrad(p, e.x, e.y, K, g, 1 / data.length, o.logits);
    for (let i = 0; i < p.length; i++) {
      let gi = g[i];
      if (o.ewc) gi += o.ewc.lam * o.ewc.F[i] * (p[i] - o.ewc.star[i]);
      if (o.frozen?.(i)) gi = 0;
      p[i] -= lr * gi;
    }
    o.every?.(s + 1, p);
  }
}
const pred = (p: Float64Array, x: [number, number], K: number, cls?: number[]) => { const { z } = fwd(p, x, K), ks = cls ?? [...Array(K).keys()]; return ks.reduce((b, k) => (z[k] > z[b] ? k : b), ks[0]); };
const correct = (p: Float64Array, d: Ex[], K: number, cls?: number[]) => d.filter((e) => pred(p, e.x, K, cls) === e.y).length;
const fisher = (p: Float64Array, data: Ex[], K: number) => { const F = new Float64Array(p.length), g = new Float64Array(p.length); for (const e of data) { g.fill(0); exGrad(p, e.x, e.y, K, g, 1); for (let i = 0; i < p.length; i++) F[i] += (g[i] * g[i]) / data.length; } return F; };

/** accuracy of every task (counts of NTE*2) in class-incremental and task-incremental readout */
const evalAll = (p: Float64Array, K = NC) => ({ cil: TASKS.map((_, j) => correct(p, test[j], K)), til: TASKS.map((cl, j) => correct(p, test[j], K, cl)) });
type Mat = { cil: number[][]; til: number[][] };

/** run the three tasks in order with a per-task training function; returns the matrices and the parameter snapshots */
function sequence(seed: number, trainTask: (p: Float64Array, t: number, st: { buf: Ex[]; F: Float64Array; star: Float64Array }) => void, hook?: (t: number, p: Float64Array) => void) {
  const p = init(NC, seed), m: Mat = { cil: [], til: [] }, st = { buf: [] as Ex[], F: new Float64Array(p.length), star: new Float64Array(p.length) }, snaps: Float64Array[] = [];
  for (let t = 0; t < 3; t++) {
    trainTask(p, t, st);
    const e = evalAll(p); m.cil.push(e.cil); m.til.push(e.til); snaps.push(Float64Array.from(p)); hook?.(t, p);
    st.F = st.F.map((v, i) => v + fisher(p, train[t], NC)[i]); st.star = Float64Array.from(p);
    st.buf = st.buf.concat(...[]);
  }
  return { m, snaps };
}
const SEED = 7;

/* ---------- naive (with curves and maps) ---------- */
const curve: { step: number; acc: number[] }[] = [], maps: number[][] = [];
const GN = 20, GR = 3.2, grid = () => { const g: [number, number][] = []; for (let r = 0; r < GN; r++) for (let c = 0; c < GN; c++) g.push([-GR + ((c + 0.5) / GN) * 2 * GR, GR - ((r + 0.5) / GN) * 2 * GR]); return g; };
let offset = 0;
const naive = sequence(SEED, (p, t) => {
  fit(p, train[t], NC, { every: (s, q) => { if (s % 25 === 0 || s === 1) curve.push({ step: offset + s, acc: evalAll(q).cil }); } });
  offset += 500;
}, (_, p) => { maps.push(grid().map((g) => pred(p, g as [number, number], NC))); });
const naiveAt: number[][] = naive.snaps.map((s) => [...s]);

/* ---------- the worked test point: class-IL wrong after B, task-IL right ---------- */
const pAfterA = Float64Array.from(naive.snaps[0]), pAfterB = Float64Array.from(naive.snaps[1]);
let pick = test[0].findIndex((e) => pred(pAfterA, e.x, NC) === e.y && pred(pAfterB, e.x, NC) !== e.y && pred(pAfterB, e.x, NC, TASKS[0]) === e.y);
if (pick < 0) pick = 0;
const pt = test[0][pick], hand = { x: pt.x.map((v) => rd(v, 2)), y: pt.y, zA: fwd(pAfterA, pt.x, NC).z.map((v) => rd(v, 2)), zB: fwd(pAfterB, pt.x, NC).z.map((v) => rd(v, 2)) };

/* ---------- replay ---------- */
const bufSizes = [0, 1, 2, 5, 10, 20];
const replay = bufSizes.map((k) => {
  const buf: Ex[] = [];
  const r = sequence(SEED, (p, t) => {
    fit(p, train[t].concat(buf), NC);
    for (const c of TASKS[t]) buf.push(...train[t].filter((e) => e.y === c).slice(0, k));
  });
  return { k, m: r.m };
});

/* ---------- EWC ---------- */
const lams = [0, 1, 3, 10, 30, 100, 200];
const ewc = lams.map((lam) => {
  const r = sequence(SEED, (p, t, st) => { fit(p, train[t], NC, t > 0 && lam > 0 ? { ewc: { lam, F: st.F, star: st.star } } : {}); });
  return { lam, m: r.m };
});
const aa = (rows: number[][]) => rows[2].reduce((a, b) => a + b, 0) / 3 / (2 * NTE);
const bestLam = ewc.slice(1).reduce((b, e) => (aa(e.m.til) > aa(b.m.til) ? e : b)).lam;

/* ---------- parameter isolation: body trained on task A then frozen; every task owns a 2-way head ---------- */
const iso = (() => {
  const p = init(NC, SEED), m: Mat = { cil: [], til: [] }; const bodyN = H * 3;
  const heads: Float64Array[] = [];
  for (let t = 0; t < 3; t++) {
    if (t === 0) fit(p, train[0], NC, { logits: TASKS[0] });
    else fit(p, train[t], NC, { logits: TASKS[t], frozen: (i) => i < bodyN });
    heads.push(Float64Array.from(p));
    // each task evaluated with its own head: build the readout from the snapshot that trained it, body is identical
    const row = TASKS.map((cl, j) => (j <= t ? correct(heads[j], test[j], NC, cl) : correct(p, test[j], NC, cl)));
    m.til.push(row); m.cil.push(row);
  }
  return m;
})();

/* ---------- joint training (all three tasks at once) ---------- */
const joint = (() => { const p = init(NC, SEED); fit(p, train.flat(), NC, { steps: 1500 }); return evalAll(p); })();
const aloneA = (() => { const p = init(NC, SEED); fit(p, train[0], NC); return evalAll(p); })();

/* ---------- Fisher worked example ---------- */
const FA = fisher(naive.snaps[0], train[0], NC);
const drift = naive.snaps[1].map((v, i) => v - naive.snaps[0][i]);
const headIdx = (i: number) => i >= H * 3; // head weights / biases
const order = [...FA.keys()].sort((a, b) => FA[b] - FA[a]);
const top = [...FA.keys()].reduce((b, i) => (FA[i] * drift[i] ** 2 > FA[b] * drift[b] ** 2 ? i : b), 0);
const low = order.slice().reverse().find((i) => i < H * 3 + NC * H && i >= H * 3 && Math.abs(drift[i]) > 0.3)!;
const perEx = (i: number) => {
  const all = train[0].map((e) => { const g = new Float64Array(nP(NC)); const py = exGrad(naive.snaps[0], e.x, e.y, NC, g, 1); return { y: e.y, p: py, g: g[i] }; });
  const big = all.slice().sort((a, b) => b.g ** 2 - a.g ** 2).slice(0, 4), sum = all.reduce((s, e) => s + e.g ** 2, 0), sum4 = big.reduce((s, e) => s + e.g ** 2, 0);
  return { big: big.map((e) => ({ y: e.y, p: rd(e.p, 3), g: Number(e.g.toPrecision(3)) })), sumSq: Number(sum.toPrecision(4)), sumRest: Number((sum - sum4).toPrecision(4)) };
};
const pname = (i: number) => { if (i < H * 2) return `W1[${Math.floor(i / 2)}][${i % 2}]`; if (i < H * 3) return `b1[${i - H * 2}]`; if (i < H * 3 + NC * H) return `W2[${Math.floor((i - H * 3) / H)}][${(i - H * 3) % H}]`; return `b2[${i - H * 3 - NC * H}]`; };
const fisherEx = [top, low].map((i) => ({ name: pname(i), F: Number(FA[i].toPrecision(4)), star: rd(naive.snaps[0][i], 4), now: rd(naive.snaps[1][i], 4), ...perEx(i) }));
const pen = (lam: number) => 0.5 * lam * [...FA.keys()].reduce((s, i) => s + FA[i] * drift[i] ** 2, 0);
const sortedF = order.map((i) => ({ i, F: FA[i], d: Math.abs(drift[i]) }));

/* ---------- domain-incremental: same two classes, inputs rotated a quarter turn ---------- */
const domCen = [(c: number): [number, number] => (c === 0 ? [-1.8, 0] : [1.8, 0]), (c: number): [number, number] => (c === 0 ? [1.8, 2.2] : [-1.8, 2.2])];
const domTrain = domCen.map((cen, d) => blobs(300 + d, NTR, [0, 1], cen)), domTest = domCen.map((cen, d) => blobs(400 + d, NTE, [0, 1], cen));
const dom = (() => {
  const run = (joint: boolean) => { const p = init(2, SEED); const rows: number[][] = []; if (joint) { fit(p, domTrain.flat(), 2); return [[correct(p, domTest[0], 2), correct(p, domTest[1], 2)]]; } for (let d = 0; d < 2; d++) { fit(p, domTrain[d], 2); rows.push([correct(p, domTest[0], 2), correct(p, domTest[1], 2)]); } return rows; };
  return { naive: run(false), joint: run(true)[0], pts: domTrain.map((d) => d.map((e) => [rd(e.x[0], 2), rd(e.x[1], 2), e.y])) };
})();

const out = {
  cfg: { NC, H, NTR, NTE, SD, RAD, params: nP(NC), seed: SEED, gridN: GN, gridR: GR },
  train: train.map((d) => d.map((e) => [rd(e.x[0], 2), rd(e.x[1], 2), e.y])),
  curve, maps: maps.map((m) => m.join('')),
  hand, naive: naive.m, replay, ewc, bestLam, iso, joint, aloneA,
  fisher: { ex: fisherEx, pen1: rd(pen(1), 6), penBest: rd(pen(bestLam), 6), sumF: rd([...FA].reduce((a, b) => a + b, 0), 6), nEx: train[0].length },
  sortedF: sortedF.slice(0, 40).map((s) => ({ i: s.i, name: pname(s.i), F: Number(s.F.toPrecision(4)), d: rd(s.d, 4) })),
  dom,
};
void naiveAt; void headIdx;
writeFileSync(new URL('../src/lessons/three/learn/contRuns.json', import.meta.url), JSON.stringify(out));
const show = (m: number[][]) => m.map((r) => r.join(' ')).join(' | ');
console.log('naive cil', show(naive.m.cil), '\nnaive til', show(naive.m.til), '\njoint', joint, '\nalone', aloneA.cil);
replay.forEach((r) => console.log('replay', r.k, show(r.m.cil), '||', show(r.m.til)));
ewc.forEach((r) => console.log('ewc', r.lam, show(r.m.cil), '||', show(r.m.til)));
console.log('best', bestLam, 'iso', show(iso.til), '\nhand', JSON.stringify(hand), '\nfisher', JSON.stringify(fisherEx), pen(1), pen(bestLam), '\ndom', JSON.stringify(dom.naive), dom.joint);
