// Generates src/lessons/three/learn/ptrRuns.json (every trained run of the pretraining lesson). Run: node scripts/gen-ptr-runs.ts
// A seeded character-level language model: 4 characters of context -> embedding -> tanh layer -> next-character softmax, trained with Adam.
import { writeFileSync } from 'node:fs';

function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const rd = (v: number, d = 4) => Number(v.toFixed(d));
function shuffle<T>(a: T[], u: () => number): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- corpus: sentences from a small grammar ---------- */
const SUBJ = ['the cat', 'a dog', 'the bird', 'my frog', 'the old fox'];
const VERB = ['sat on', 'jumped over', 'looked at', 'ran to', 'slept under'];
const OBJ = ['the mat', 'a log', 'the red box', 'the big tree', 'a warm rug'];
function corpus(seed: number, n: number): string {
  const r = rng(seed); const out: string[] = [];
  for (let i = 0; i < n; i++) out.push(`${SUBJ[Math.floor(r() * 5)]} ${VERB[Math.floor(r() * 5)]} ${OBJ[Math.floor(r() * 5)]}.`);
  return out.join(' ') + ' ';
}
const trainText = corpus(11, 9000), evalText = corpus(12, 300);
const VOC = [...new Set(trainText + evalText)].sort();
const V = VOC.length, idx = new Map(VOC.map((c, i) => [c, i]));
const K = 4, D = 8, H = 48, B = 32, STEPS = 600, EVERY = 10;
const tr = [...trainText].map((c) => idx.get(c)!), ev = [...evalText].map((c) => idx.get(c)!);
const NP = V * D + (K * D) * H + H + H * V + V;
const oE = 0, oW1 = V * D, oB1 = oW1 + K * D * H, oW2 = oB1 + H, oB2 = oW2 + H * V;

function init(seed: number) { const r = rng(seed), p = new Float64Array(NP); for (let i = 0; i < V * D; i++) p[i] = gauss(r) * 0.3; for (let i = 0; i < K * D * H; i++) p[oW1 + i] = gauss(r) * Math.sqrt(1 / (K * D)); for (let i = 0; i < H * V; i++) p[oW2 + i] = gauss(r) * Math.sqrt(1 / H); return p; }
/** one example: loss, and gradient accumulated into g (scaled by w) when g is given */
function ex(p: Float64Array, ctx: number[], y: number, g?: Float64Array, w = 1): number {
  const x = new Float64Array(K * D); for (let k = 0; k < K; k++) for (let d = 0; d < D; d++) x[k * D + d] = p[oE + ctx[k] * D + d];
  const h = new Float64Array(H); for (let j = 0; j < H; j++) { let s = p[oB1 + j]; for (let i = 0; i < K * D; i++) s += p[oW1 + i * H + j] * x[i]; h[j] = Math.tanh(s); }
  const z = new Float64Array(V); let m = -1e9; for (let v = 0; v < V; v++) { let s = p[oB2 + v]; for (let j = 0; j < H; j++) s += p[oW2 + j * V + v] * h[j]; z[v] = s; if (s > m) m = s; }
  let se = 0; for (let v = 0; v < V; v++) se += Math.exp(z[v] - m);
  const loss = Math.log(se) + m - z[y];
  if (g) {
    const dz = new Float64Array(V); for (let v = 0; v < V; v++) dz[v] = (Math.exp(z[v] - m) / se - (v === y ? 1 : 0)) * w;
    const dh = new Float64Array(H);
    for (let v = 0; v < V; v++) { g[oB2 + v] += dz[v]; for (let j = 0; j < H; j++) { g[oW2 + j * V + v] += dz[v] * h[j]; dh[j] += dz[v] * p[oW2 + j * V + v]; } }
    const dx = new Float64Array(K * D);
    for (let j = 0; j < H; j++) { const d = dh[j] * (1 - h[j] * h[j]); g[oB1 + j] += d; for (let i = 0; i < K * D; i++) { g[oW1 + i * H + j] += d * x[i]; dx[i] += d * p[oW1 + i * H + j]; } }
    for (let k = 0; k < K; k++) for (let d = 0; d < D; d++) g[oE + ctx[k] * D + d] += dx[k * D + d];
  }
  return loss;
}
const ctxAt = (s: number[], i: number) => s.slice(i, i + K);
const evalPos = Array.from({ length: 1500 }, (_, i) => i * 3 + 1).filter((i) => i + K < ev.length);
const evalLoss = (p: Float64Array) => evalPos.reduce((a, i) => a + ex(p, ctxAt(ev, i), ev[i + K]), 0) / evalPos.length;

type Cfg = { name: string; peak: number; min: number; warm: number; cosine: boolean; clip: number | null; bad?: [number, number]; guard?: 'skip' | 'rollback'; seed?: number };
const lrAt = (c: Cfg, t: number) => { // t is 1-based
  if (t <= c.warm) return c.peak * (t / c.warm);
  if (!c.cosine) return c.peak;
  return c.min + 0.5 * (c.peak - c.min) * (1 + Math.cos(Math.PI * (t - c.warm) / (STEPS - c.warm)));
};
function run(c: Cfg) {
  const p = init(c.seed ?? 7), m = new Float64Array(NP), v = new Float64Array(NP), g = new Float64Array(NP);
  const order = shuffle(Array.from({ length: tr.length - K - 1 }, (_, i) => i), rng(99)); const rb = rng(555);
  const evalC: number[] = [], batchL: number[] = [], gnorm: number[] = [], lrs: number[] = [];
  let restored = false, ema = 0, lostSteps = 0, clipped = 0, skipped = 0, rolled = 0, snap: { p: Float64Array; m: Float64Array; v: Float64Array; t: number } | null = null;
  const b1 = 0.9, b2 = 0.999;
  let pos = 0, t = 0, adamT = 0;
  evalC.push(rd(evalLoss(p)));
  for (t = 1; t <= STEPS; t++) {
    if (c.guard === 'rollback' && t % 50 === 1) snap = { p: p.slice(), m: m.slice(), v: v.slice(), t };
    g.fill(0); let L = 0; const isBad = !!c.bad && t >= c.bad[0] && t <= c.bad[1];
    for (let b = 0; b < B; b++) { const i = order[pos++]; const y = isBad ? Math.floor(rb() * V) : tr[i + K]; L += ex(p, ctxAt(tr, i), y, g, 1 / B); }
    L /= B; batchL.push(rd(L));
    let gn = Math.sqrt(g.reduce((a, x) => a + x * x, 0)); gnorm.push(rd(gn, 3));
    const spiked = t > 20 && ema > 0 && L > 2.5 * ema;
    if (c.guard && spiked) {
      if (c.guard === 'rollback' && !restored && snap) { rolled++; lostSteps += t - snap.t; p.set(snap.p); m.set(snap.m); v.set(snap.v); adamT = snap.t - 1; restored = true; }
      skipped++; lrs.push(0); if (t % EVERY === 0) evalC.push(rd(evalLoss(p))); continue;
    }
    restored = false;
    ema = ema === 0 ? L : 0.95 * ema + 0.05 * L;
    if (c.clip && gn > c.clip) { const s = c.clip / gn; for (let i = 0; i < NP; i++) g[i] *= s; clipped++; }
    const lr = lrAt(c, t); lrs.push(rd(lr, 6)); adamT++;
    for (let i = 0; i < NP; i++) { m[i] = b1 * m[i] + (1 - b1) * g[i]; v[i] = b2 * v[i] + (1 - b2) * g[i] * g[i]; p[i] -= lr * (m[i] / (1 - b1 ** adamT)) / (Math.sqrt(v[i] / (1 - b2 ** adamT)) + 1e-8); }
    if (t % EVERY === 0) evalC.push(rd(evalLoss(p)));
  }
  return { name: c.name, evalC, batchL, gnorm, lrs, clipped, skipped, rolled, lostSteps, final: evalC[evalC.length - 1], min: Math.min(...evalC), cfg: c };
}
const base = { peak: 0.005, min: 0.0005, warm: 60, cosine: true, clip: 1.0 as number | null };
const cfgs: Cfg[] = [
  { name: 'base', ...base },
  { name: 'nowarm', ...base, warm: 1 },
  { name: 'hot', ...base, peak: 0.05, min: 0.005 },
  { name: 'hotnowarm', ...base, peak: 0.05, min: 0.005, warm: 1 },
  { name: 'wild', ...base, peak: 0.3, min: 0.03 },
  { name: 'wildnowarm', ...base, peak: 0.3, min: 0.03, warm: 1 },
  ...[8, 9, 10].flatMap((sd) => [{ name: `wild${sd}`, ...base, peak: 0.3, min: 0.03, seed: sd }, { name: `wildnowarm${sd}`, ...base, peak: 0.3, min: 0.03, warm: 1, seed: sd }] as Cfg[]),
  { name: 'const', ...base, cosine: false },
  { name: 'noclip', ...base, clip: null },
  { name: 'badNone', ...base, bad: [300, 319] },
  { name: 'badNoClip', ...base, clip: null, bad: [300, 319] },
  { name: 'badSkip', ...base, bad: [300, 319], guard: 'skip' },
  { name: 'badRollback', ...base, bad: [300, 319], guard: 'rollback' },
];
const runs = cfgs.map(run);
const sample = (s: string, n: number) => s.slice(0, n);
const out = {
  cfg: { V, K, D, H, B, STEPS, EVERY, params: NP, vocab: VOC.join(''), trainChars: tr.length, evalPos: evalPos.length, sample: sample(trainText, 120), uniformLoss: rd(Math.log(V), 4) },
  runs: Object.fromEntries(runs.map((r) => [r.name, { evalC: r.evalC, batchL: r.batchL.filter((_, i) => i % 2 === 0), gnorm: r.gnorm.filter((_, i) => i % 2 === 0), clipped: r.clipped, skipped: r.skipped, rolled: r.rolled, lostSteps: r.lostSteps, final: r.final, min: r.min, peak: r.cfg.peak, warm: r.cfg.warm, cosine: r.cfg.cosine, clip: r.cfg.clip }])),
  /** full-resolution batch loss and grad norm around the bad shard, for the spike scene */
  spike: Object.fromEntries(['badNone', 'badNoClip', 'badSkip', 'badRollback', 'base'].map((n) => { const r = runs.find((x) => x.name === n)!; return [n, { batchL: r.batchL.slice(290, 330), gnorm: r.gnorm.slice(290, 330) }]; })),
};
writeFileSync(new URL('../src/lessons/three/learn/ptrRuns.json', import.meta.url), JSON.stringify(out));
for (const r of runs) console.log(r.name.padEnd(12), 'start', r.evalC[0], 'final', r.final, 'min', r.min, 'clipped', r.clipped, 'skipped', r.skipped, 'rolled', r.rolled, 'lost', r.lostSteps, 'maxgn', Math.max(...r.gnorm), 'batchL@305-309', r.batchL.slice(299, 325).join(','));
console.log('V', V, 'params', NP, 'uniform', Math.log(V), 'evalC base', runs[0].evalC.join(' '));
