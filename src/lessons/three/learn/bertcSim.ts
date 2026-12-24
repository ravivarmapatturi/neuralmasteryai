/**
 * Pure simulator for the BERT-classifier lesson, shared by scripts/gen-bertc-runs.ts (the baked runs) and bertcStoryData.ts. Seeded; no imports besides the rng.
 * A toy "pretrained encoder": 50 word vectors of 8 numbers (E), one hidden layer of 8 units (W1, b1), then a 2-class linear head (Wc, bc) on the sentence vector h.
 * h = tanh(W1 . mean of the 6 word vectors + b1); logits = Wc h + bc. The pretrained word vectors are a noisy view of a hidden 4-number meaning of each word.
 */
import { rng } from './bandSim.ts';

export const VOC = 50, DIM = 8, LAT = 4, LEN = 6, BATCH = 8, EPOCHS = 30, NOISE = 0.7, FLIP = 0.05;
type M = number[][];
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

/** Fisher-Yates shuffle with a seeded generator (in place) */
export function shuffle<T>(a: T[], r: () => number): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export type World = { E0: M; W1: M; b1: number[]; u: number[]; z: M; seed: number; cut: Record<number, number> };
export function world(seed: number): World {
  const r = rng(seed * 7919 + 13), g = () => gauss(r);
  const z = Array.from({ length: VOC }, () => Array.from({ length: LAT }, () => g()));
  const A = Array.from({ length: DIM }, () => Array.from({ length: LAT }, () => g() * 0.6));
  const E0 = z.map((zt) => A.map((row) => row.reduce((s, a, k) => s + a * zt[k], 0) + NOISE * g()));
  const W1 = Array.from({ length: DIM }, () => Array.from({ length: DIM }, () => g() / Math.sqrt(DIM)));
  const b1 = Array.from({ length: DIM }, () => 0);
  const u = Array.from({ length: LAT }, () => g());
  return { E0, W1, b1, u, z, seed, cut: {} };
}
const score = (w: World, ids: number[]) => w.u.reduce((s, uk, k) => s + uk * (ids.reduce((a, t) => a + w.z[t][k], 0) / ids.length), 0);
/** the score above which a sentence is positive, so that a share `pos` of random sentences are positive (seeded estimate on 4000 sentences) */
export function cutFor(w: World, pos: number): number {
  const key = Math.round(pos * 1000); if (w.cut[key] !== undefined) return w.cut[key];
  const r = rng(w.seed * 31 + 7), sc = Array.from({ length: 4000 }, () => score(w, Array.from({ length: LEN }, () => Math.floor(r() * VOC)))).sort((a, b) => a - b);
  return (w.cut[key] = sc[Math.floor((1 - pos) * 4000)]);
}
export type Ex = { ids: number[]; y: number };
/** n sentences of 6 random words; label = score above the cut, flipped with chance FLIP (label noise) */
export function makeData(w: World, n: number, seed: number, pos = 0.5, flip = FLIP): Ex[] {
  const r = rng(seed * 104729 + 7), c = cutFor(w, pos);
  return Array.from({ length: n }, () => { const ids = Array.from({ length: LEN }, () => Math.floor(r() * VOC)); let y = score(w, ids) > c ? 1 : 0; if (r() < flip) y = 1 - y; return { ids, y }; });
}
export type Model = { E: M; W1: M; b1: number[]; Wc: M; bc: number[] };
export const initModel = (w: World, seed: number): Model => { const r = rng(seed * 6007 + 3), g = () => gauss(r); return { E: w.E0.map((q) => [...q]), W1: w.W1.map((q) => [...q]), b1: [...w.b1], Wc: Array.from({ length: 2 }, () => Array.from({ length: DIM }, () => g() * 0.1)), bc: [0, 0] }; };
export const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
export const forward = (m: Model, ids: number[]) => {
  const mean = Array.from({ length: DIM }, (_, i) => ids.reduce((a, t) => a + m.E[t][i], 0) / ids.length);
  const h = m.W1.map((row, i) => Math.tanh(row.reduce((s, v, k) => s + v * mean[k], 0) + m.b1[i]));
  const lg = m.Wc.map((row, a) => row.reduce((s, v, k) => s + v * h[k], 0) + m.bc[a]);
  return { mean, h, lg, p: softmax(lg) };
};
export type Mode = 'frozen' | 'top' | 'full';
export type Opts = { mode: Mode; epochs?: number; lrBody: number; lrHead: number; warm?: boolean; cw?: [number, number]; seed?: number };
export type Pt = { epoch: number; trAcc: number; teAcc: number; teNll: number };
const acc = (m: Model, d: Ex[]) => d.reduce((s, e) => s + ((forward(m, e.ids).p[1] > 0.5 ? 1 : 0) === e.y ? 1 : 0), 0) / d.length;
export const nll = (m: Model, d: Ex[]) => d.reduce((s, e) => s - Math.log(forward(m, e.ids).p[e.y]), 0) / d.length;
/** full / partial fine-tuning with Adam; every epoch reshuffles (Fisher-Yates) and visits each example once; optional linear warm-up (10%) and linear decay to 0 */
export function train(w: World, tr: Ex[], te: Ex[], o: Opts): { m: Model; curve: Pt[] } {
  const E = o.epochs ?? EPOCHS, r = rng((o.seed ?? 1) * 6007 + 11), m = initModel(w, o.seed ?? 1), cw = o.cw ?? [1, 1];
  const params: { v: number[]; head: boolean; on: boolean }[] = [];
  const flat = (rows: M, head: boolean, on: boolean) => rows.forEach((row) => params.push({ v: row, head, on }));
  flat(m.E, false, o.mode === 'full'); flat(m.W1, false, o.mode !== 'frozen'); params.push({ v: m.b1, head: false, on: o.mode !== 'frozen' }); flat(m.Wc, true, true); params.push({ v: m.bc, head: true, on: true });
  const mom = params.map((p) => p.v.map(() => 0)), vel = params.map((p) => p.v.map(() => 0));
  const steps = Math.ceil(tr.length / BATCH) * E, warm = Math.round(0.1 * steps);
  const sched = (t: number) => (o.warm === false ? 1 : t <= warm ? t / warm : Math.max(0, (steps - t) / (steps - warm)));
  const curve: Pt[] = [], log = (e: number) => curve.push({ epoch: e, trAcc: acc(m, tr), teAcc: acc(m, te), teNll: nll(m, te) });
  log(0);
  let t = 0;
  const iE = 0, iW = VOC, iB = VOC + DIM, iC = iB + 1;
  for (let e = 1; e <= E; e++) {
    const idx = shuffle(tr.map((_, i) => i), r);
    for (let s = 0; s < idx.length; s += BATCH) {
      const bt = idx.slice(s, s + BATCH), G = params.map((p) => p.v.map(() => 0));
      for (const i of bt) {
        const ex = tr[i], f = forward(m, ex.ids), wgt = cw[ex.y] / bt.length, dl = f.p.map((p, a) => (p - (a === ex.y ? 1 : 0)) * wgt);
        for (let a = 0; a < 2; a++) { for (let k = 0; k < DIM; k++) G[iC + a][k] += dl[a] * f.h[k]; G[iC + 2][a] += dl[a]; }
        const dh = f.h.map((_, k) => dl[0] * m.Wc[0][k] + dl[1] * m.Wc[1][k]), dp = dh.map((v, k) => v * (1 - f.h[k] ** 2));
        for (let a = 0; a < DIM; a++) { for (let k = 0; k < DIM; k++) G[iW + a][k] += dp[a] * f.mean[k]; G[iB][a] += dp[a]; }
        const dm = Array.from({ length: DIM }, (_, k) => dp.reduce((q, v, a) => q + v * m.W1[a][k], 0));
        for (const tk of ex.ids) for (let k = 0; k < DIM; k++) G[iE + tk][k] += dm[k] / ex.ids.length;
      }
      t++;
      const sc = sched(t);
      params.forEach((p, j) => { if (!p.on) return; const lr = (p.head ? o.lrHead : o.lrBody) * sc; p.v.forEach((_, k) => { const gr = G[j][k]; mom[j][k] = 0.9 * mom[j][k] + 0.1 * gr; vel[j][k] = 0.999 * vel[j][k] + 0.001 * gr * gr; p.v[k] -= (lr * (mom[j][k] / (1 - 0.9 ** t))) / (Math.sqrt(vel[j][k] / (1 - 0.999 ** t)) + 1e-8); }); });
    }
    log(e);
  }
  return { m, curve };
}
