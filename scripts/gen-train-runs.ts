// Generates src/lessons/three/learn/trainRuns.json (every heavy number of the training-deep-networks lesson).
import { writeFileSync } from 'node:fs';
import { moons, train, makeNet, forward, backward, flat, evaluate, layerNorm, gnormOf, type Cfg, type Grads, type Net, type Fw } from '../src/lessons/three/learn/trainEngine.ts';

const r = (v: number, d = 5) => Number(v.toFixed(d));
const rs = (a: ArrayLike<number>, d = 5) => Array.from(a, (v) => r(v, d));
const tr = moons(400, 0.18, 7), va = moons(400, 0.18, 8);
const base: Cfg = { depth: 6, width: 8, act: 'relu', lr: 0.1, batch: 32, steps: 200, seed: 3 };
const out: Record<string, unknown> = {};
const lossOf = (x: { steps: { loss: number }[] }) => rs(x.steps.map((s) => s.loss));
const smooth = (a: number[], k = 8) => a.map((_, i) => { const w = a.slice(Math.max(0, i - k + 1), i + 1); return w.reduce((s, v) => s + v, 0) / w.length; });

/* 1 loop: hand example on a fresh 6-layer net, 4 samples */
{
  const net = makeNet({ ...base, steps: 1 }), idx = [0, 1, 2, 3].map((i) => i * 5 + 1);
  const fw = forward(net, flat(tr, idx), 4, true), yb = idx.map((k) => tr.y[k]), g = backward(net, fw, yb);
  const l = base.depth - 1;
  out.loop1 = { x: idx.map((k) => tr.X[k].map((v) => r(v, 2))), y: yb, p: rs(fw.p, 4), w: r(net.W[l][0], 4), g: r(g.W[l][0], 4), lr: 0.1 };
  const run = train(base, tr, va, 10);
  out.loopRun = { loss: lossOf(run), perEpoch: rs(smooth(run.steps.map((s) => s.loss), 12), 4), evalAt: run.evalAt.map((e) => ({ s: e.step, tl: r(e.tl, 4), vl: r(e.vl, 4), va: r(e.va, 3) })) };
}

/* 2 gradients per layer: sigmoid, healthy relu, exploding relu */
const variants: Record<string, Cfg> = {
  sigmoid: { ...base, act: 'sigmoid', steps: 120, lr: 0.5 },
  healthy: { ...base, steps: 120, lr: 0.1 },
  explode: { ...base, steps: 120, lr: 0.002, initScale: 2.2 },
};
out.grad = {};
for (const [k, c] of Object.entries(variants)) {
  const run = train(c, tr, va, 20);
  (out.grad as any)[k] = { layer: run.steps.map((s) => rs(s.layer, 6)), loss: rs(run.steps.map((s) => s.loss), 4), acc: r(run.train.acc, 3) };
  console.log('grad', k, run.steps[0].layer.map((v) => v.toExponential(1)).join(' '), 'final loss', run.steps.at(-1)!.loss.toFixed(3), 'acc', run.train.acc);
}

/* 3 histograms: tanh net at three init scales; snapshots */
const SNAP = [0, 40, 119];
const histAct = (a: Float64Array, lo: number, hi: number, n: number) => { const h = Array(n).fill(0); for (const v of a) h[Math.min(n - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * n)))]++; return h.map((c) => r(c / a.length, 4)); };
const histLog = (a: Float64Array[], lo: number, hi: number, n: number) => { const h = Array(n).fill(0); let t = 0; for (const x of a) for (const v of x) { const e = Math.log10(Math.abs(v) + 1e-30); h[Math.min(n - 1, Math.max(0, Math.floor(((e - lo) / (hi - lo)) * n)))]++; t++; } return h.map((c) => r(c / t, 4)); };
out.hist = {};
for (const [k, sc] of Object.entries({ small: 0.3, good: 1, big: 3.5 })) {
  const snaps: unknown[] = [];
  const c: Cfg = { ...base, act: 'tanh', initScale: sc, lr: 0.1, steps: 120, batch: 64, hook: (s, net, fw, g) => {
    if (!SNAP.includes(s)) return;
    const acts = Array.from({ length: base.depth - 1 }, (_, l) => histAct(fw.cache[l].h!, -1, 1, 20));
    const grads = Array.from({ length: base.depth }, (_, l) => histLog([g.W[l]], -9, 1, 20));
    snaps.push({ s, acts, grads, ln: Array.from({ length: base.depth }, (_, l) => r(layerNorm(g, l), 6)) });
  } };
  const run = train(c, tr, va);
  (out.hist as any)[k] = { snaps, loss: rs(run.steps.map((s) => s.loss), 4), acc: r(run.train.acc, 3) };
  console.log('hist', k, run.train.acc.toFixed(2), (snaps as any)[0].ln.join(' '));
}

/* 5 batch norm: worked batch and loss with/without */
{
  const c: Cfg = { ...base, steps: 1 }, net = makeNet(c), idx = [0, 1, 2, 3].map((i) => i * 7 + 2);
  const fw = forward(net, flat(tr, idx), 4, true);
  const z = Array.from({ length: 4 }, (_, s) => fw.cache[1].z[s * 8 + 0] * 1);
  out.bnEx = rs(z, 4);
  const lr = 0.5;
  const a = train({ ...base, act: 'sigmoid', steps: 150, lr, bn: false }, tr, va), b = train({ ...base, act: 'sigmoid', steps: 150, lr, bn: true }, tr, va);
  out.bnRun = { plain: rs(smooth(a.steps.map((s) => s.loss), 6), 4), bn: rs(smooth(b.steps.map((s) => s.loss), 6), 4), pAcc: r(a.val!.acc, 3), bAcc: r(b.val!.acc, 3) };
  const a2 = train({ ...base, steps: 150, lr: 1.5, bn: false }, tr, va), b2 = train({ ...base, steps: 150, lr: 1.5, bn: true }, tr, va);
  out.bnLow = { plain: rs(smooth(a2.steps.map((s) => s.loss), 6), 4), bn: rs(smooth(b2.steps.map((s) => s.loss), 6), 4) };
  console.log('bn lr.6 plain', a.val!.acc, a.steps.at(-1)!.loss, 'bn', b.val!.acc, b.steps.at(-1)!.loss, '| lr.05', a2.steps.at(-1)!.loss, b2.steps.at(-1)!.loss);
}

/* 7 residual: 20 layers */
{
  const cfg: Cfg = { ...base, depth: 20, act: 'tanh', steps: 150, lr: 0.1, batch: 64 };
  const res: Record<string, unknown> = {};
  for (const [k, rz] of Object.entries({ plain: false, skip: true })) {
    const run = train({ ...cfg, resid: rz, initScale: rz ? 0.5 : 1 }, tr, va);
    res[k] = { layer0: run.steps[0].layer.map((v) => r(v, 8)), layerEnd: run.steps.at(-1)!.layer.map((v) => r(v, 8)), loss: rs(smooth(run.steps.map((s) => s.loss), 6), 4), acc: r(run.val!.acc, 3) };
    console.log('res', k, run.steps[0].layer[0].toExponential(1), run.steps[0].layer[19].toExponential(1), run.steps.at(-1)!.loss.toFixed(3), run.val!.acc);
  }
  out.resid = res;
}

/* 8 clipping */
{
  const mk = (clip?: number) => train({ ...base, steps: 100, lr: 0.3, spikes: [30, 62], clip }, tr, va);
  const a = mk(), b = mk(1);
  out.clip = { raw: rs(a.steps.map((s) => s.gnorm), 3), noLoss: rs(a.steps.map((s) => s.loss), 3), after: rs(b.steps.map((s) => s.gclip), 3), cLoss: rs(b.steps.map((s) => s.loss), 3), noAcc: r(a.val!.acc, 3), cAcc: r(b.val!.acc, 3) };
  console.log('clip', a.steps[30].gnorm, a.steps[62].gnorm, 'loss after spike', a.steps[31].loss, 'clipped', b.steps[31].loss, 'acc', a.val!.acc, b.val!.acc);
}

/* 9 lr finder */
{
  const N = 120, lo = 1e-4, hi = 3, lrAt = (s: number) => lo * (hi / lo) ** (s / (N - 1));
  const run = train({ ...base, steps: N, lrAt, batch: 32 }, tr, null);
  out.lrf = { lr: rs(run.steps.map((s) => s.lr), 8), loss: rs(smooth(run.steps.map((s) => s.loss), 5), 4) };
  const runs: Record<string, number[]> = {};
  for (const lr of [0.001, 0.1, 2.5]) { const x = train({ ...base, steps: 100, lr }, tr, va); runs[String(lr)] = rs(smooth(x.steps.map((s) => s.loss), 6), 4); console.log('lr', lr, x.steps.at(-1)!.loss.toFixed(3), x.val!.acc); }
  out.lrRuns = runs;
  console.log('lrf', out.lrf && (out.lrf as any).loss.filter((_: any, i: number) => i % 10 === 0).join(' '));
}

/* 10 batch size */
{
  const res: Record<string, unknown> = {};
  const net0 = makeNet({ ...base, steps: 1 });
  const noise: Record<string, number[]> = {};
  const rr = (s: number) => { let a = s; return () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; }; };
  for (const bs of [1, 4, 16, 64, 256]) {
    const rnd = rr(bs * 97 + 1), gs: number[] = [];
    for (let t = 0; t < 300; t++) { const idx = Array.from({ length: bs }, () => Math.floor(rnd() * 400)); const fw = forward(net0, flat(tr, idx), bs, true); gs.push(backward(net0, fw, idx.map((k) => tr.y[k])).W[5][0]); }
    const m = gs.reduce((s, v) => s + v, 0) / gs.length, sd = Math.sqrt(gs.reduce((s, v) => s + (v - m) ** 2, 0) / gs.length);
    noise[String(bs)] = [r(m, 5), r(sd, 5)]; res[`g${bs}`] = rs(gs.slice(0, 60), 4);
  }
  out.noise = noise; out.gs = res; console.log('noise', JSON.stringify(noise));
  const runs: Record<string, unknown> = {};
  for (const bs of [4, 32, 400]) {
    const x = train({ ...base, batch: bs, steps: Math.round((400 / bs) * 25), lr: 0.1 }, tr, va, Math.max(1, Math.round(400 / bs)));
    runs[String(bs)] = { loss: rs(smooth(x.steps.map((s) => s.loss), Math.max(4, 400 / bs)).filter((_, i) => i % Math.max(1, Math.round(bs / 16)) === 0), 4), steps: x.steps.length, va: r(x.val!.acc, 3), vl: r(x.val!.loss, 4), tl: r(x.train.loss, 4), ta: r(x.train.acc, 3), gap: r(x.val!.loss - x.train.loss, 4) };
    console.log('bs', bs, JSON.stringify({ ...(runs[String(bs)] as any), loss: undefined }));
  }
  out.batch = runs;
}

/* 11 fit diagnostics: under, good, over (60 train points) */
{
  const small = moons(50, 0.3, 21), val = moons(400, 0.3, 22);
  const mk = (c: Partial<Cfg>) => train({ ...base, batch: 50, steps: 600, lr: 0.3, act: 'tanh', ...c }, small, val, 10);
  const under = mk({ depth: 2, width: 1, lr: 0.05, steps: 100 }), good = mk({ depth: 4, width: 48, steps: 600, lr: 0.2, wd: 0.01 }), over = mk({ depth: 4, width: 48, steps: 600, lr: 0.2 });
  const pk = (x: ReturnType<typeof train>) => ({ s: x.evalAt.map((e) => e.step), tl: rs(x.evalAt.map((e) => e.tl), 4), vl: rs(x.evalAt.map((e) => e.vl), 4), ta: rs(x.evalAt.map((e) => e.ta), 3), va: rs(x.evalAt.map((e) => e.va), 3) });
  out.fit = { under: pk(under), good: pk(good), over: pk(over) };
  for (const [k, x] of Object.entries({ under, good, over })) console.log('fit', k, x.evalAt.at(-1)!.tl.toFixed(3), x.evalAt.at(-1)!.vl.toFixed(3), x.evalAt.at(-1)!.ta, x.evalAt.at(-1)!.va, 'minVl', Math.min(...x.evalAt.map((e) => e.vl)).toFixed(3));
}

/* 13 mixed precision: gradient samples + per-step max */
{
  const net = makeNet({ ...base, act: 'sigmoid', steps: 1 }), idx = Array.from({ length: 32 }, (_, i) => i * 3);
  const fw = forward(net, flat(tr, idx), 32, true), g = backward(net, fw, idx.map((k) => tr.y[k]));
  out.mpGrads = g.W.map((w) => rs(w, 12)).flat();
  console.log('mp grads', Math.min(...(out.mpGrads as number[]).map(Math.abs).filter((v) => v > 0)), Math.max(...(out.mpGrads as number[]).map(Math.abs)));
  const x = train({ ...base, steps: 100, lr: 0.1, spikes: [40] }, tr, null);
  out.mpMax = rs(x.steps.map((s) => s.gmax), 5);
}

/* 14 accumulation hand example */
{
  const net = makeNet({ ...base, steps: 1 }), idx = [3, 8, 13, 18, 23, 28, 33, 38];
  const gOf = (ids: number[]) => backward(net, forward(net, flat(tr, ids), ids.length, true), ids.map((k) => tr.y[k])).W[5][0];
  out.accum = { micro: [0, 2, 4, 6].map((i) => r(gOf(idx.slice(i, i + 2)), 5)), full: r(gOf(idx), 5), exact: [0, 2, 4, 6].map((i) => gOf(idx.slice(i, i + 2))).reduce((s, v) => s + v, 0) / 4 - gOf(idx) };
  console.log('accum', JSON.stringify(out.accum));
}

/* 15 debugging: overfit one batch */
{
  const one = { X: tr.X.slice(0, 8), y: tr.y.slice(0, 8) };
  const cfg: Cfg = { ...base, batch: 8, steps: 120, lr: 0.3 };
  const runs: Record<string, unknown> = {};
  const variants2: Record<string, Cfg> = { healthy: cfg, slow: { ...cfg, lr: 0.00005 }, raw: { ...cfg, inScale: 400 }, nozero: { ...cfg, accumBug: true }, zeros: { ...cfg, initScale: 0.0, outScale: 0 } };
  for (const [k, c] of Object.entries(variants2)) { const x = train(c, one, null); runs[k] = { loss: rs(x.steps.map((s) => s.loss), 4), acc: r(x.train.acc, 3) }; console.log('dbg', k, x.steps[0].loss.toFixed(3), x.steps.at(-1)!.loss.toFixed(4), x.train.acc); }
  out.debug = runs;
}

writeFileSync(new URL('../src/lessons/three/learn/trainRuns.json', import.meta.url), JSON.stringify(out));
console.log('bytes', JSON.stringify(out).length);
