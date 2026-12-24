// Generates src/lessons/three/learn/tdnpRuns.json (seeded: gradient norms across a 50-block network in four wirings, one AdamW training run on two noisy half-moons, a corrupted-batch run with and without clipping, dropout on vs off at evaluation). Run: node scripts/gen-tdnp-runs.ts
import { writeFileSync } from 'node:fs';
import { BATCH, DEPTH, D, GAIN, BRANCH, EPOCHS, HID, NP, NTR, NVA, STEPS_PER_EPOCH, TOTAL, WIRINGS, gradNorms, train } from '../src/lessons/three/learn/tdnpSim.ts';

const SEEDS = 10, SPIKE_AT = 120, SEED1 = 1;
const rd = (v: number, d = 5) => Number(v.toPrecision(d));
const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

const depth = Object.fromEntries(WIRINGS.map((w) => {
  const runs = Array.from({ length: SEEDS }, (_, i) => gradNorms(w, i + 1));
  const at = (l: number) => runs.map((r) => r[l]);
  return [w, { med: Array.from({ length: DEPTH }, (_, l) => rd(med(at(l)))), l1: at(0).map((v) => rd(v)), l25: at(24).map((v) => rd(v)), l50: at(DEPTH - 1).map((v) => rd(v)) }];
}));

const CLIP = 1.0;
const base = train(SEED1, { clip: CLIP });
const baseNoClip = train(SEED1, { clip: null });
const sp = (clip: number | null) => train(SEED1, { clip, spikeAt: SPIKE_AT, spikeFlip: true });
const spNo = sp(null), spCl = sp(CLIP);
const win = (a: number[]) => a.slice(SPIKE_AT - 4, SPIKE_AT + 16).map((v) => rd(v, 4));
const multi = Array.from({ length: SEEDS }, (_, i) => {
  const s = i + 1, b = train(s, { clip: null }), n = train(s, { clip: null, spikeAt: SPIKE_AT, spikeFlip: true }), c = train(s, { clip: CLIP, spikeAt: SPIKE_AT, spikeFlip: true });
  return { base: b.valLoss[EPOCHS - 1], no: n.valLoss[EPOCHS - 1], cl: c.valLoss[EPOCHS - 1], updNo: n.upd[SPIKE_AT] / b.upd[SPIKE_AT], updCl: c.upd[SPIKE_AT] / b.upd[SPIKE_AT], on: b.evalOn, off: b.evalOff };
});
const out = {
  seeds: SEEDS, d: D, depth: DEPTH, gain: GAIN, branch: BRANCH, hid: HID, np: NP, ntr: NTR, nva: NVA, batch: BATCH, epochs: EPOCHS, stepsPerEpoch: STEPS_PER_EPOCH, total: TOTAL, spikeAt: SPIKE_AT,
  depthRuns: depth,
  base: { trainLoss: base.trainLoss.map((v) => rd(v)), valLoss: base.valLoss.map((v) => rd(v)), valAcc: base.valAcc.map((v) => rd(v)), gnorm: base.gnorm.map((v) => rd(v, 4)), clipped: base.clipped, evalOn: rd(base.evalOn), evalOff: rd(base.evalOff), noClipFinalVal: rd(baseNoClip.valLoss[EPOCHS - 1]) },
  spike: { gnorm: win(spNo.gnorm), updNo: win(spNo.upd), updCl: win(spCl.upd), updBase: win(baseNoClip.upd), valNo: spNo.valLoss.map((v) => rd(v)), valCl: spCl.valLoss.map((v) => rd(v)), valBase: baseNoClip.valLoss.map((v) => rd(v)), clippedCl: spCl.clipped },
  multi: { baseVal: rd(mean(multi.map((m) => m.base))), noVal: rd(mean(multi.map((m) => m.no))), clVal: rd(mean(multi.map((m) => m.cl))), updNo: rd(mean(multi.map((m) => m.updNo)), 4), updCl: rd(mean(multi.map((m) => m.updCl)), 4), on: rd(mean(multi.map((m) => m.on))), off: rd(mean(multi.map((m) => m.off))), onWorse: multi.filter((m) => m.on > m.off).length },
};
writeFileSync(new URL('../src/lessons/three/learn/tdnpRuns.json', import.meta.url), JSON.stringify(out));
console.log(JSON.stringify(out.multi), JSON.stringify(out.base.clipped), out.base.valLoss.at(-1));
