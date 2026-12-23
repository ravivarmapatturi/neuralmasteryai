/**
 * Every number in the optimizers lesson. One running loss surface, a narrow valley f(w1, w2) = 0.5 (w1^2 + 100 w2^2):
 * gentle along w1, steep across w2. Nothing is typed in by hand except the tiny example inputs; all paths, moments,
 * schedules and races are computed here (exact formulas, seeded random numbers).
 */
function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export type V2 = [number, number];

/* ================= the surface ================= */
export const HC: V2 = [1, 100];
export const W0: V2 = [-4, 0.4];
export const lossAt = (w: V2) => 0.5 * (HC[0] * w[0] ** 2 + HC[1] * w[1] ** 2);
export const gradAt = (w: V2): V2 => [HC[0] * w[0], HC[1] * w[1]];
export const L0 = lossAt(W0);
export const DONE = 0.01; // "converged" = loss below this
/** points on the contour of height c */
export const contour = (c: number, n = 72): V2[] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.sqrt(2 * c / HC[0]) * Math.cos(a), Math.sqrt(2 * c / HC[1]) * Math.sin(a)] as V2; });
export const LEVELS = [0.5, 2, 5, 10, 16];

/* ================= the optimizers ================= */
export type Kind = 'sgd' | 'mom' | 'nes' | 'ada' | 'rms' | 'adam';
export const ORDER: Kind[] = ['sgd', 'mom', 'nes', 'ada', 'rms', 'adam'];
export const NAME: Record<Kind, string> = { sgd: 'SGD', mom: 'momentum', nes: 'Nesterov', ada: 'AdaGrad', rms: 'RMSProp', adam: 'Adam' };
export const COLOR: Record<Kind, string> = { sgd: '#64748b', mom: '#2563eb', nes: '#0d9488', ada: '#d97706', rms: '#7c3aed', adam: '#dc2626' };
/** the settings used everywhere in the lesson (learning rate, memory beta) */
export const SET = { sgd: { lr: 0.018 }, mom: { lr: 0.01, b: 0.9 }, nes: { lr: 0.01, b: 0.9 }, ada: { lr: 1 }, rms: { lr: 0.03, g: 0.9 }, adam: { lr: 0.3, b1: 0.9, b2: 0.999 } };
export const EPS = 1e-8;

export type Rec = { t: number; w: V2; g: V2; look?: V2; v?: V2; m?: V2; s?: V2; mh?: V2; sh?: V2; step: V2; loss: number };
export type Run = { kind: Kind; path: V2[]; loss: number[]; rec: Rec[]; hit: number };
/**
 * One optimizer run. `grad` can be noisy; `lrAt(t)` lets a schedule scale the learning rate (t counts from 1).
 */
export function simulate(kind: Kind, steps: number, o: { start?: V2; grad?: (w: V2, t: number) => V2; lrAt?: (t: number) => number; lossF?: (w: V2) => number; set?: Partial<{ lr: number; b: number; g: number; b1: number; b2: number }> } = {}): Run {
  const S = { ...(SET[kind] as Record<string, number>), ...(o.set ?? {}) };
  const gf = o.grad ?? ((w: V2) => gradAt(w)), lf = o.lossF ?? lossAt;
  let w: V2 = o.start ?? W0, v: V2 = [0, 0], m: V2 = [0, 0], s: V2 = [0, 0];
  const path: V2[] = [w], loss = [lf(w)], rec: Rec[] = [];
  for (let t = 1; t <= steps; t++) {
    const lr = S.lr * (o.lrAt ? o.lrAt(t) : 1);
    let look: V2 | undefined, g: V2, step: V2 = [0, 0], mh: V2 | undefined, sh: V2 | undefined;
    if (kind === 'nes') { look = [w[0] - lr * S.b * v[0], w[1] - lr * S.b * v[1]]; g = gf(look, t); } else g = gf(w, t);
    if (kind === 'sgd') step = [lr * g[0], lr * g[1]];
    else if (kind === 'mom' || kind === 'nes') { v = [S.b * v[0] + g[0], S.b * v[1] + g[1]]; step = [lr * v[0], lr * v[1]]; }
    else if (kind === 'ada') { s = [s[0] + g[0] ** 2, s[1] + g[1] ** 2]; step = [lr * g[0] / (Math.sqrt(s[0]) + EPS), lr * g[1] / (Math.sqrt(s[1]) + EPS)]; }
    else if (kind === 'rms') { s = [S.g * s[0] + (1 - S.g) * g[0] ** 2, S.g * s[1] + (1 - S.g) * g[1] ** 2]; step = [lr * g[0] / (Math.sqrt(s[0]) + EPS), lr * g[1] / (Math.sqrt(s[1]) + EPS)]; }
    else {
      m = [S.b1 * m[0] + (1 - S.b1) * g[0], S.b1 * m[1] + (1 - S.b1) * g[1]]; s = [S.b2 * s[0] + (1 - S.b2) * g[0] ** 2, S.b2 * s[1] + (1 - S.b2) * g[1] ** 2];
      const c1 = 1 - S.b1 ** t, c2 = 1 - S.b2 ** t; mh = [m[0] / c1, m[1] / c1]; sh = [s[0] / c2, s[1] / c2];
      step = [lr * mh[0] / (Math.sqrt(sh[0]) + EPS), lr * mh[1] / (Math.sqrt(sh[1]) + EPS)];
    }
    w = [w[0] - step[0], w[1] - step[1]];
    path.push(w); loss.push(lf(w));
    rec.push({ t, w, g, look, v: kind === 'mom' || kind === 'nes' ? v : undefined, m: kind === 'adam' ? m : undefined, s: kind === 'ada' || kind === 'rms' || kind === 'adam' ? s : undefined, mh, sh, step, loss: loss[t] });
  }
  const hit = loss.findIndex((l) => l < DONE);
  return { kind, path, loss, rec, hit };
}
export const RUNS = Object.fromEntries(ORDER.map((k) => [k, simulate(k, 400)])) as Record<Kind, Run>;
/** steps until the loss first drops below DONE (-1 = never within 400) */
export const HIT = Object.fromEntries(ORDER.map((k) => [k, RUNS[k].hit])) as Record<Kind, number>;
export const LOSS_AT = (k: Kind, t: number) => RUNS[k].loss[Math.min(t, RUNS[k].loss.length - 1)];

/* ================= 1. SGD: one step by hand, learning-rate trio ================= */
export const SGD1 = RUNS.sgd.rec[0];
export const LR_TRIO = [0.004, 0.018, 0.0205].map((lr) => ({ lr, run: simulate('sgd', 400, { set: { lr } }) }));
/** stability limit across the valley: lr must stay below 2 / curvature */
export const LR_LIMIT = 2 / HC[1];

/* ================= 2. mini-batch noise ================= */
/** per-example gradient spread (std) along w1 and w2 */
export const SIGMA: V2 = [2, 6];
/** six examples' gradients on w1 at the start: the full gradient plus fixed offsets that sum to zero */
const OFF = [3.4, -2.1, 1.2, -4.0, 2.2, -0.7];
const offM = OFF.reduce((a, b) => a + b, 0) / OFF.length;
export const EX = OFF.map((o, i) => ({ id: 'abcdef'[i], g: gradAt(W0)[0] + o - offM }));
export const FULL_G1 = EX.reduce((a, e) => a + e.g, 0) / EX.length;
export const BATCH_IDS = [1, 3]; // the mini-batch drawn in the worked example (examples b and d)
export const BATCH_G1 = BATCH_IDS.reduce((a, i) => a + EX[i].g, 0) / BATCH_IDS.length;
export const noisyGrad = (B: number, seed: number) => { const r = rng(seed); return (w: V2): V2 => { const g = gradAt(w); return [g[0] + (SIGMA[0] / Math.sqrt(B)) * gauss(r), g[1] + (SIGMA[1] / Math.sqrt(B)) * gauss(r)]; }; };
export const BATCHES = [1, 4, 16, 64];
export const NOISE_RUNS = BATCHES.map((B) => ({ B, run: simulate('sgd', 120, { grad: noisyGrad(B, 7) }), tail: 0 }));
/** mean loss over the last 40 steps = how far noise keeps the ball from the bottom */
for (const nr of NOISE_RUNS) nr.tail = nr.run.loss.slice(-40).reduce((a, b) => a + b, 0) / 40;
export const FULL_RUN = RUNS.sgd;

/* ================= 3-4. momentum and Nesterov ================= */
export const BETAS = [0, 0.5, 0.9, 0.99].map((b) => ({ b, run: simulate('mom', 400, { set: { b } }) }));
export const MOM_PEAK = (() => { // how far past the bottom along w1 the ball rolls
  let mx = 0; for (const p of RUNS.mom.path) mx = Math.max(mx, p[0]); return mx; })();
export const NES_PEAK = (() => { let mx = 0; for (const p of RUNS.nes.path) mx = Math.max(mx, p[0]); return mx; })();
export const W2_PEAK = (k: Kind) => RUNS[k].path.reduce((m, p) => Math.max(m, Math.abs(p[1])), 0);

/* ================= 5-6. AdaGrad and RMSProp: per-weight step size ================= */
/** effective learning rate lr / sqrt(accumulated g^2) for each weight, per step */
export const EFF = (k: 'ada' | 'rms') => RUNS[k].rec.map((r) => [SET[k].lr / (Math.sqrt(r.s![0]) + EPS), SET[k].lr / (Math.sqrt(r.s![1]) + EPS)] as V2);
export const RMS_GAMMAS = [0.5, 0.9, 0.99];

/* ================= 7. Adam: bias correction ================= */
/** a constant gradient of 2, as on the worked card: raw m/sqrt(v) vs corrected */
export const BIAS = Array.from({ length: 12 }, (_, i) => { const t = i + 1, g = 2, b1 = 0.9, b2 = 0.999; let m = 0, v = 0; for (let j = 1; j <= t; j++) { m = b1 * m + (1 - b1) * g; v = b2 * v + (1 - b2) * g * g; } return { t, m, v, raw: m / Math.sqrt(v), mh: m / (1 - b1 ** t), vh: v / (1 - b2 ** t), fixed: (m / (1 - b1 ** t)) / Math.sqrt(v / (1 - b2 ** t)) }; });
export const ADAM_W2 = RUNS.adam.rec.slice(0, 2).map((r) => ({ g: r.g[1], m: r.m![1], s: r.s![1], mh: r.mh![1], sh: r.sh![1], step: r.step[1], w: r.w[1] }));

/* ================= 8. Adam + L2 vs AdamW ================= */
export const DECAY = { lr: 0.01, lam: 0.1, scales: [0.01, 1, 100], theta0: 1 };
/** worked step, steady state: sqrt(v_hat) equals the typical gradient size of each weight */
export const DECAY_STEP = DECAY.scales.map((sc) => ({ sc, l2: (DECAY.lr * DECAY.lam * DECAY.theta0) / sc, w: DECAY.lr * DECAY.lam * DECAY.theta0 }));
function decayRun(mode: 'l2' | 'adamw', sc: number, steps: number) {
  const r = rng(11), { lr, lam } = DECAY; let th = DECAY.theta0, m = 0, v = 0; const out = [th];
  for (let t = 1; t <= steps; t++) {
    let g = sc * gauss(r); if (mode === 'l2') g += lam * th;
    m = 0.9 * m + 0.1 * g; v = 0.999 * v + 0.001 * g * g;
    const adapt = (m / (1 - 0.9 ** t)) / (Math.sqrt(v / (1 - 0.999 ** t)) + EPS);
    th -= lr * (mode === 'adamw' ? adapt + lam * th : adapt); out.push(th);
  }
  return out;
}
export const DECAY_STEPS = 300;
export const DECAY_RUNS = DECAY.scales.map((sc) => ({ sc, l2: decayRun('l2', sc, DECAY_STEPS), adamw: decayRun('adamw', sc, DECAY_STEPS) }));

/* ================= 9. learning-rate schedules ================= */
export const SCHED = { T: 120, warm: 12, peak: 1, drop: [60, 90] };
export type SKey = 'const' | 'warm' | 'cos' | 'step';
export const SNAME: Record<SKey, string> = { const: 'constant', warm: 'warmup + cosine', cos: 'cosine', step: 'step decay' };
export const SCOL: Record<SKey, string> = { const: '#64748b', warm: '#dc2626', cos: '#2563eb', step: '#16a34a' };
export const cosAt = (t: number, T = SCHED.T) => 0.5 * (1 + Math.cos(Math.PI * Math.min(t, T) / T));
export const lrMul = (k: SKey, t: number) => (k === 'const' ? 1 : k === 'cos' ? cosAt(t) : k === 'step' ? SCHED.drop.reduce((m, d) => (t > d ? m * 0.1 : m), 1) : t <= SCHED.warm ? t / SCHED.warm : cosAt(t - SCHED.warm, SCHED.T - SCHED.warm));
export const SKEYS: SKey[] = ['const', 'warm', 'cos', 'step'];
export const SCHED_RUNS = SKEYS.map((k) => ({ k, run: simulate('adam', SCHED.T, { grad: noisyGrad(1, 3), lrAt: (t) => lrMul(k, t) }), floor: 0 }));
for (const s of SCHED_RUNS) s.floor = s.run.loss.slice(-20).reduce((a, b) => a + b, 0) / 20;
export const SCHED_FIRST = SCHED_RUNS.map((s) => ({ k: s.k, big: Math.max(...s.run.rec.slice(0, 5).map((r) => Math.hypot(r.step[0], r.step[1]))) }));

/* ================= 10. the race ================= */
export const RACE_STEPS = 80;

/* ================= 11. saddle point and plateau ================= */
export const saddleLoss = (w: V2) => 0.5 * w[0] ** 2 - 0.5 * w[1] ** 2 + 0.25 * w[1] ** 4;
export const saddleGrad = (w: V2): V2 => [w[0], -w[1] + w[1] ** 3];
export const SADDLE_START: V2 = [2, 0];
export const SADDLE_BOTTOM = -0.25; // minima at w2 = +-1
const saddleNoise = (sd: number, seed: number) => { const r = rng(seed); return (w: V2): V2 => { const g = saddleGrad(w); return [g[0], g[1] + sd * gauss(r)]; }; };
export const SADDLE_SD = 0.05;
export const SADDLE = (['sgd', 'mom', 'adam'] as Kind[]).map((k) => ({ k, set: k === 'adam' ? { lr: 0.1 } : k === 'mom' ? { lr: 0.1, b: 0.9 } : { lr: 0.1 }, exact: null as Run | null, noisy: null as Run | null }));
for (const s of SADDLE) {
  s.exact = simulate(s.k, 150, { start: SADDLE_START, grad: saddleGrad, lossF: saddleLoss, set: s.set });
  s.noisy = simulate(s.k, 150, { start: SADDLE_START, grad: saddleNoise(SADDLE_SD, 5), lossF: saddleLoss, set: s.set });
}
export const ESCAPE = (r: Run) => r.loss.findIndex((l) => l < -0.2); // steps until the loss is within 0.05 of the bottom
/** the worked step at the saddle itself */
export const SADDLE_AT = { g: saddleGrad([0, 0]), noise: 0.05, step: 0.1 * 0.05 };
/** plateau: f(w) = -exp(-w^2 / 2), flat far from the well */
export const plateauF = (w: number) => -Math.exp(-0.5 * w * w);
export const plateauG = (w: number) => w * Math.exp(-0.5 * w * w);
export const PLAT_START = 4.5;
function plateauRun(kind: 'sgd' | 'mom' | 'adam', steps: number) {
  let w = PLAT_START, v = 0, m = 0, s = 0; const path = [w];
  for (let t = 1; t <= steps; t++) {
    const g = plateauG(w);
    if (kind === 'sgd') w -= 1 * g;
    else if (kind === 'mom') { v = 0.9 * v + g; w -= 1 * v; }
    else { m = 0.9 * m + 0.1 * g; s = 0.999 * s + 0.001 * g * g; w -= 0.1 * (m / (1 - 0.9 ** t)) / (Math.sqrt(s / (1 - 0.999 ** t)) + 1e-12); }
    path.push(w);
  }
  const hit = path.findIndex((p) => Math.abs(p) < 0.5);
  return { kind, path, hit };
}
export const PLATEAU = (['sgd', 'mom', 'adam'] as const).map((k) => plateauRun(k, 400));

/* ================= 12. sharp vs flat minima ================= */
const WELL = { sharp: { c: -1, s: 0.12 }, flat: { c: 1.5, s: 0.7 }, depth: 0.9 };
export const wellLoss = (w: number, shift = 0) => 1 - WELL.depth * Math.max(Math.exp(-((w - shift + 1) ** 2) / (2 * WELL.sharp.s ** 2)), Math.exp(-((w - shift - 1.5) ** 2) / (2 * WELL.flat.s ** 2)));
export const SHIFT = 0.25;
export const WELL_AT = { sharp: { train: wellLoss(-1), test: wellLoss(-1, SHIFT), curv: WELL.depth / WELL.sharp.s ** 2 }, flat: { train: wellLoss(1.5), test: wellLoss(1.5, SHIFT), curv: WELL.depth / WELL.flat.s ** 2 } };
export const WELL_RANGE = [-2.5, 3.5] as const;
/** gradient descent started inside the sharp well: it stays only if lr < 2 / curvature (= 0.032) */
export const WELL_LR = [0.02, 0.05].map((lr) => { let w = -0.95; const path = [w]; for (let t = 0; t < 60; t++) { w -= lr * wellG(w); path.push(w); } return { lr, limit: 2 / WELL_AT.sharp.curv, path, end: w }; });
function wellG(w: number) { return (wellLoss(w + 1e-5) - wellLoss(w - 1e-5)) / 2e-5; }

/* ================= 13. choosing ================= */
export const CHOOSE: { when: string; pick: Kind | 'adamw'; why: string }[] = [
  { when: 'Small convnet, tuned schedule', pick: 'sgd', why: 'SGD + momentum, long schedule' },
  { when: 'Transformer, LLM', pick: 'adamw', why: 'AdamW + warmup + cosine' },
  { when: 'Sparse features, rare words', pick: 'ada', why: 'AdaGrad / Adam: rare rows get large steps' },
  { when: 'Noisy, non-stationary target (RL)', pick: 'rms', why: 'RMSProp / Adam' },
];
