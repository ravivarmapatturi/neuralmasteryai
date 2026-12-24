// Generates src/lessons/three/learn/bertcRuns.json (seeded tiny BERT-classifier worlds: frozen vs top layer vs full fine-tuning at several data sizes, learning-rate sweep, class imbalance with weighted loss and a threshold, temperature scaling). Run: node scripts/gen-bertc-runs.ts
import { writeFileSync } from 'node:fs';
import { world, makeData, train, forward, EPOCHS, VOC, DIM, LEN, BATCH, NOISE, FLIP, type Model, type Ex, type Mode } from '../src/lessons/three/learn/bertcSim.ts';

const SEEDS = 10, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const rd = (v: number, d = 4) => Number(v.toFixed(d));
const worlds = Array.from({ length: SEEDS }, (_, s) => world(100 + s));
const LRB = 0.003, LRH = 0.03;
const go = (n: number, mode: Mode, o: { lrBody?: number; warm?: boolean; epochs?: number } = {}) => worlds.map((w, s) => train(w, makeData(w, n, 200 + s), makeData(w, 400, 900 + s), { mode, lrBody: o.lrBody ?? LRB, lrHead: LRH, warm: o.warm, epochs: o.epochs, seed: s }));
const fin = (rs: ReturnType<typeof go>) => { const L = rs[0].curve.length - 1, g = (k: 'trAcc' | 'teAcc' | 'teNll') => rs.map((r) => r.curve[L][k]); return { tr: rd(mean(g('trAcc'))), te: rd(mean(g('teAcc'))), teSd: rd(sd(g('teAcc'))), nll: rd(mean(g('teNll'))) }; };
const out: Record<string, unknown> = { seeds: SEEDS, epochs: EPOCHS, voc: VOC, dim: DIM, len: LEN, batch: BATCH, noise: NOISE, flip: FLIP, lrBody: LRB, lrHead: LRH };
const SIZES = [8, 16, 32, 64, 128, 256];
out.sizes = SIZES.map((n) => ({ n, frozen: fin(go(n, 'frozen')), top: fin(go(n, 'top')), full: fin(go(n, 'full')) }));
{
  const cur = (rs: ReturnType<typeof go>) => ({ tr: rs[0].curve.map((_, j) => rd(mean(rs.map((r) => r.curve[j].trAcc)))), te: rs[0].curve.map((_, j) => rd(mean(rs.map((r) => r.curve[j].teAcc)))), nll: rs[0].curve.map((_, j) => rd(mean(rs.map((r) => r.curve[j].teNll)))) });
  out.curves = { n: 128, frozen: cur(go(128, 'frozen')), full: cur(go(128, 'full')) };
}
out.lrs = [0.0003, 0.001, 0.003, 0.01, 0.03, 0.1].map((lr) => ({ lr, ...fin(go(128, 'full', { lrBody: lr })) }));
out.warm = [0.03, 0.1].map((lr) => ({ lr, warm: fin(go(128, 'full', { lrBody: lr })), cold: fin(go(128, 'full', { lrBody: lr, warm: false })) }));
const predP = (m: Model, d: Ex[]) => d.map((e) => forward(m, e.ids).p[1]);
const prf = (p: number[], d: Ex[], thr: number) => {
  let tp = 0, fp = 0, fn = 0, tn = 0; p.forEach((q, i) => { const pred = q > thr ? 1 : 0, y = d[i].y; if (pred && y) tp++; else if (pred && !y) fp++; else if (!pred && y) fn++; else tn++; });
  const f = (a: number, b: number, c: number) => (2 * a + b + c ? (2 * a) / (2 * a + b + c) : 0);
  return { tp, fp, fn, tn, f1pos: f(tp, fp, fn), f1neg: f(tn, fn, fp), acc: (tp + tn) / d.length };
};
{
  // imbalance: 10% positive, 256 training sentences, 256 validation, 1000 test
  const POS = 0.1, rows = worlds.map((w, s) => {
    const tr = makeData(w, 256, 200 + s, POS), va = makeData(w, 256, 500 + s, POS), te = makeData(w, 1000, 900 + s, POS);
    const n1 = tr.filter((e) => e.y === 1).length, cw: [number, number] = [256 / (2 * (256 - n1)), 256 / (2 * n1)];
    const res = (cwt?: [number, number]) => { const m = train(w, tr, te, { mode: 'full', lrBody: LRB, lrHead: LRH, cw: cwt, seed: s }).m; return { m, pt: predP(m, te), pv: predP(m, va) }; };
    const a = res(), b = res(cw);
    const best = (r: { pv: number[] }) => { let bt = 0.5, bf = -1; for (let t = 0.05; t < 0.96; t += 0.05) { const q = prf(r.pv, va, t), mf = (q.f1pos + q.f1neg) / 2; if (mf > bf) { bf = mf; bt = t; } } return bt; };
    const mk = (r: { pt: number[]; pv: number[] }) => { const q = prf(r.pt, te, 0.5), t = best(r), q2 = prf(r.pt, te, t); return { q, q2, t }; };
    return { n1, cw, plain: mk(a), weighted: mk(b), pos: te.filter((e) => e.y === 1).length };
  });
  const agg = (k: 'plain' | 'weighted') => { const g = (f: (r: (typeof rows)[0]) => number) => rd(mean(rows.map(f))); return {
    thr05: { acc: g((r) => r[k].q.acc), prec: g((r) => (r[k].q.tp + r[k].q.fp ? r[k].q.tp / (r[k].q.tp + r[k].q.fp) : 0)), rec: g((r) => r[k].q.tp / (r[k].q.tp + r[k].q.fn)), f1pos: g((r) => r[k].q.f1pos), macro: g((r) => (r[k].q.f1pos + r[k].q.f1neg) / 2) },
    tuned: { thr: g((r) => r[k].t), acc: g((r) => r[k].q2.acc), prec: g((r) => (r[k].q2.tp + r[k].q2.fp ? r[k].q2.tp / (r[k].q2.tp + r[k].q2.fp) : 0)), rec: g((r) => r[k].q2.tp / (r[k].q2.tp + r[k].q2.fn)), f1pos: g((r) => r[k].q2.f1pos), macro: g((r) => (r[k].q2.f1pos + r[k].q2.f1neg) / 2) } }; };
  const majAcc = mean(rows.map((r) => 1 - r.pos / 1000)), majMacro = mean(rows.map((r) => { const q = r.pos / 1000; return (2 * (1 - q)) / (2 - q) / 2; }));
  out.imb = { pos: POS, trainN: 256, testN: 1000, testPosMean: rd(mean(rows.map((r) => r.pos)), 1), trainPosMean: rd(mean(rows.map((r) => r.n1)), 1), cwMean: [rd(mean(rows.map((r) => r.cw[0]))), rd(mean(rows.map((r) => r.cw[1])))], plain: agg('plain'), weighted: agg('weighted'), majAcc: rd(majAcc), majMacro: rd(majMacro) };
}
{
  // calibration: n = 64, full fine-tuning at a larger body rate (the overfit case), temperature fitted on 200 validation sentences, applied to 400 test sentences
  const BINS = 5, rows = worlds.map((w, s) => {
    const tr = makeData(w, 64, 200 + s), va = makeData(w, 200, 500 + s), te = makeData(w, 400, 900 + s);
    const m = train(w, tr, te, { mode: 'full', lrBody: 0.01, lrHead: LRH, seed: s }).m;
    const lg = (d: Ex[]) => d.map((e) => { const l = forward(m, e.ids).lg; return l[1] - l[0]; });
    const dv = lg(va), dt = lg(te), nllT = (z: number[], d: Ex[], T: number) => mean(z.map((v, i) => { const p1 = 1 / (1 + Math.exp(-v / T)); return -Math.log(d[i].y ? p1 : 1 - p1); }));
    let bT = 1, bn = 1e9; for (let T = 0.5; T <= 6.01; T += 0.05) { const q = nllT(dv, va, T); if (q < bn) { bn = q; bT = T; } }
    const bins = (T: number) => { const b = Array.from({ length: BINS }, () => ({ n: 0, conf: 0, ok: 0 })); dt.forEach((v, i) => { const p1 = 1 / (1 + Math.exp(-v / T)), pr = p1 > 0.5 ? 1 : 0, c = pr ? p1 : 1 - p1, k = Math.min(BINS - 1, Math.floor((c - 0.5) / (0.5 / BINS))); b[k].n++; b[k].conf += c; b[k].ok += pr === te[i].y ? 1 : 0; }); return b; };
    const ece = (b: ReturnType<typeof bins>) => b.reduce((s, q) => s + (q.n ? (q.n / dt.length) * Math.abs(q.ok / q.n - q.conf / q.n) : 0), 0);
    return { T: bT, nll1: nllT(dt, te, 1), nllT: nllT(dt, te, bT), ece1: ece(bins(1)), eceT: ece(bins(bT)), b1: bins(1), bT: bins(bT) };
  });
  const pool = (k: 'b1' | 'bT') => Array.from({ length: BINS }, (_, j) => { const n = rows.reduce((s, r) => s + r[k][j].n, 0); return { n, conf: n ? rd(rows.reduce((s, r) => s + r[k][j].conf, 0) / n) : 0, acc: n ? rd(rows.reduce((s, r) => s + r[k][j].ok, 0) / n) : 0 }; });
  out.cal = { n: 64, lrBody: 0.01, bins: BINS, T: rd(mean(rows.map((r) => r.T)), 2), TSd: rd(sd(rows.map((r) => r.T)), 2), nll1: rd(mean(rows.map((r) => r.nll1))), nllT: rd(mean(rows.map((r) => r.nllT))), ece1: rd(mean(rows.map((r) => r.ece1))), eceT: rd(mean(rows.map((r) => r.eceT))), b1: pool('b1'), bT: pool('bT') };
}
writeFileSync(new URL('../src/lessons/three/learn/bertcRuns.json', import.meta.url), JSON.stringify(out));
for (const s of out.sizes as any[]) console.log('n', s.n, 'frozen', s.frozen.te, 'top', s.top.te, 'full', s.full.te, 'tr', s.full.tr, 'nll', s.frozen.nll, s.full.nll);
for (const l of out.lrs as any[]) console.log('lr', l.lr, l.te, l.tr, l.nll);
console.log(JSON.stringify(out.warm), JSON.stringify(out.imb), JSON.stringify(out.cal));
