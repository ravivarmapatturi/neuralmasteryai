/**
 * Every number in the deep-network training lesson.
 * Typed in and labelled where shown (assumed): the two-weight example (weights, target, learning rate), the three batches of the zero_grad example, the sizes of
 * the memory ledger (100 million weights, a 7-billion-weight comparison), the branch output of the one-block example, the dropout mask of the evaluation example,
 * the weight gain of each wiring in the 50-block network and the corrupted batch of the spike run.
 * Computed here: every gradient, norm, clip factor, bias-corrected moment, update, accumulated gradient, byte count, rounded number (bf16 and fp16 are rounded
 * exactly, bit by bit) and layer-norm output; the Fisher-Yates example.
 * Baked by scripts/gen-tdnp-runs.ts into tdnpRuns.json (tdnpSim.ts): ten seeded 50-block networks, one AdamW training run, a corrupted-batch run with and without
 * clipping, dropout on and off at evaluation. A toy: 8-wide blocks and a 33-weight network, not a measurement of any real model.
 */
import RUNS from './tdnpRuns.json';
import { rng } from './bandSim.ts';
import { fisherYates, ln } from './tdnpSim.ts';

export { f2, f3, f4, nt, pc, ci } from './tembStoryData';
import { f2, f4 } from './tembStoryData';
export const sg = (v: number, d = 4) => f2(v, d);
export const sc = (v: number) => { if (v === 0) return '0'; const [m, e] = v.toExponential(1).split('e'); return `${m}e${e.replace('-', '−').replace('+', '')}`; };
export const sc4 = (v: number) => { const [m, e] = v.toExponential(4).split('e'); return `${m}e${e.replace('-', '−').replace('+', '')}`; };
export const d3 = (x: number) => f2(x, 3);
const nrm = (v: number[]) => Math.sqrt(v.reduce((a, b) => a + b * b, 0));

/* ================= 1. clipping by hand ================= */
export const W0 = [2, -1.5], TGT = [0.5, 0.2]; // (assumed)
export const G0 = W0.map((w, i) => w - TGT[i]);
export const LOSS0 = 0.5 * G0.reduce((a, g) => a + g * g, 0);
export const GN0 = nrm(G0);
export const CLIPV = 1.0;
export const SCALE0 = Math.min(1, CLIPV / GN0);
export const GC0 = G0.map((g) => g * SCALE0);
export const GCN0 = nrm(GC0);

/* ================= 2. AdamW by hand ================= */
export const LR2 = 0.1, B1 = 0.9, B2 = 0.999, EPS = 1e-8, WD2 = 0.01;
export function adamRun(clip: number | null, steps = 5) {
  let w = W0.slice();
  const m = [0, 0], v = [0, 0], rows: { loss: number; gn: number; w: number[]; mh: number[]; vh: number[]; upd: number[] }[] = [];
  for (let t = 1; t <= steps; t++) {
    let g = w.map((a, i) => a - TGT[i]);
    const loss = 0.5 * g.reduce((a, x) => a + x * x, 0), gn = nrm(g);
    if (clip !== null && gn > clip) g = g.map((x) => (x * clip) / gn);
    const mh: number[] = [], vh: number[] = [], upd: number[] = [], nw: number[] = [];
    for (let i = 0; i < 2; i++) {
      m[i] = B1 * m[i] + (1 - B1) * g[i]; v[i] = B2 * v[i] + (1 - B2) * g[i] * g[i];
      mh.push(m[i] / (1 - B1 ** t)); vh.push(v[i] / (1 - B2 ** t));
      upd.push(mh[i] / (Math.sqrt(vh[i]) + EPS));
      nw.push(w[i] - LR2 * (upd[i] + WD2 * w[i]));
    }
    rows.push({ loss, gn, w: nw, mh, vh, upd }); w = nw;
  }
  return rows;
}
export const AC = adamRun(CLIPV), AN = adamRun(null);
export const M1 = [0.1 * GC0[0], 0.1 * GC0[1]];
export const V1 = [0.001 * GC0[0] ** 2, 0.001 * GC0[1] ** 2];

/* ================= 3. decay: folded into the gradient, or applied to the weight ================= */
export const LRD = 0.01, W_D = 2; // (assumed)
export function decayRun(lam: number, mode: 'l2' | 'decoupled', steps = 100, gdata = 0) {
  let w = W_D, m = 0, v = 0;
  const path = [w];
  for (let t = 1; t <= steps; t++) {
    const g = gdata + (mode === 'l2' ? lam * w : 0);
    m = B1 * m + (1 - B1) * g; v = B2 * v + (1 - B2) * g * g;
    const mh = m / (1 - B1 ** t), vh = v / (1 - B2 ** t);
    w = w - LRD * (mh / (Math.sqrt(vh) + EPS) + (mode === 'decoupled' ? lam * w : 0));
    path.push(w);
  }
  return path;
}
export const LAMS = [0.1, 0.001];
export const DEC = LAMS.map((l) => ({ lam: l, l2: decayRun(l, 'l2'), dc: decayRun(l, 'decoupled'), l2b: decayRun(l, 'l2', 100, 1), dcb: decayRun(l, 'decoupled', 100, 1) }));

/* ================= 4. zero_grad ================= */
export const ZB = [[1, 3], [2, 6], [1.5, 4.5]]; // (x, y) rows of three batches, y = 3x (assumed)
export const ZLR = 0.1, ZN = 8;
export function zeroRun(zero: boolean) {
  let w = 0, acc = 0;
  const rows: { g: number; used: number; w: number }[] = [];
  for (let t = 0; t < ZN; t++) {
    const [x, y] = ZB[t % 3], g = (w * x - y) * x;
    acc = zero ? g : acc + g;
    w = w - ZLR * acc;
    rows.push({ g, used: acc, w });
  }
  return rows;
}
export const ZR = zeroRun(true), ZA = zeroRun(false);

/* ================= 5. memory ================= */
export const NM = 100e6, N7 = 7e9; // (assumed sizes)
export const gb = (bytes: number) => bytes / 1e9;
export const MEM = [
  { k: 'bf16 weights', b: 2 }, { k: 'bf16 gradients', b: 2 }, { k: 'fp32 master copy', b: 4 }, { k: 'AdamW first moment m', b: 4 }, { k: 'AdamW second moment v', b: 4 },
];
export const BPP = MEM.reduce((a, r) => a + r.b, 0);
export const NP = RUNS.np;

/* ================= 6. number formats ================= */
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
export const toBf16 = (x: number): number => {
  f32[0] = x; let b = u32[0];
  b = (b + 0x7fff + ((b >>> 16) & 1)) >>> 0; u32[0] = (b & 0xffff0000) >>> 0;
  return f32[0];
};
const rne = (x: number) => { const f = Math.floor(x), d = x - f; return d > 0.5 ? f + 1 : d < 0.5 ? f : f % 2 === 0 ? f : f + 1; };
export const toFp16 = (x: number): number => {
  const s = x < 0 ? -1 : 1, a = Math.abs(x);
  if (a === 0) return 0;
  if (a >= 65520) return s * Infinity;
  if (a < 2 ** -14) return s * rne(a / 2 ** -24) * 2 ** -24;
  let e = Math.floor(Math.log2(a)); if (2 ** e > a) e--; if (2 ** (e + 1) <= a) e++;
  const step = 2 ** (e - 10);
  return s * rne(a / step) * step;
};
export const SMALL = 1e-8, BIGV = 70000; // (assumed example values)
export const SMALL16 = toFp16(SMALL), SMALLB = toBf16(SMALL), BIG16 = toFp16(BIGV), BIGB = toBf16(BIGV);
export const UPD = 1e-4, NU = 100; // (assumed update size and count)
export const PA_B = toBf16(1 + UPD);
export const MASTER = (() => { f32[0] = 1; let m = f32[0]; for (let i = 0; i < NU; i++) { f32[0] = m + UPD; m = f32[0]; } return m; })();
export const LOWP = (() => { let w = 1; for (let i = 0; i < NU; i++) w = toBf16(w + UPD); return w; })();
export const MASTER_B = toBf16(MASTER);
export const FMT = [
  { k: 'fp32', e: 8, m: 23, minN: 2 ** -126, max: (2 - 2 ** -23) * 2 ** 127, sp: 2 ** -23 },
  { k: 'fp16', e: 5, m: 10, minN: 2 ** -14, max: 65504, sp: 2 ** -10 },
  { k: 'bf16', e: 8, m: 7, minN: 2 ** -126, max: (2 - 2 ** -7) * 2 ** 127, sp: 2 ** -7 },
];
export const FP16_MINSUB = 2 ** -24;

/* ================= 7. fifty blocks deep ================= */
export const DR = RUNS.depthRuns;
export type WK = 'sigmoid' | 'relu' | 'pre' | 'post';
export const WKEYS: WK[] = ['sigmoid', 'relu', 'pre', 'post'];
export const WNAME: Record<WK, string> = { sigmoid: 'plain sigmoid', relu: 'plain ReLU, gain 2', pre: 'pre-norm residual', post: 'post-norm residual' };
export const dl = (k: WK, i: number) => DR[k].med[i];
export const L1S = (k: WK) => DR[k].l1;
export const mn = (a: number[]) => Math.min(...a);
export const mx = (a: number[]) => Math.max(...a);
export const SLOPE = 0.375; // 1.5 x sigmoid slope .25 at zero (assumed gain 1.5)
export const BRSL = 0.05; // residual branch slope (assumed)
export const CH = [1, 2, 3, 4].map((n) => ({ n, plain: SLOPE ** n, res: (1 + BRSL) ** n }));
export const CH50 = { plain: SLOPE ** 50, res: (1 + BRSL) ** 50 };

/* ================= 8. pre-norm and post-norm in one block ================= */
export const XB = ln([3, 1, -1, -3]); // a stream vector already normalised
export const FB = [0.4, -0.2, 0.1, 0.3]; // the branch output (assumed)
export const SB = XB.map((a, i) => a + FB[i]);
export const POSTB = ln(SB);
export const SB_STD = Math.sqrt(SB.reduce((a, b) => a + (b - SB.reduce((x, y) => x + y, 0) / 4) ** 2, 0) / 4 + 1e-5);
export const XB_NORM = nrm(XB), SB_NORM = nrm(SB), POST_NORM = nrm(POSTB);

/* ================= 9. one run, from the shuffle to the curve ================= */
export const R = RUNS;
export const FY = (() => { const r = rng(5); const out = fisherYates(6, r); return out; })();
export const FY_STEPS = (() => { const a = [0, 1, 2, 3, 4, 5], rows: { i: number; j: number; after: number[] }[] = []; let k = 0; for (let i = 5; i >= 1; i--) { const j = FY.js[k++]; [a[i], a[j]] = [a[j], a[i]]; rows.push({ i, j, after: a.slice() }); } return rows; })();
export const WARM = 12, LRM = 0.03;
export const warmLr = (t: number) => (LRM * (t + 1)) / WARM;
export const TOTAL = R.total, SPE = R.stepsPerEpoch;
export const lrCos = (t: number) => (t < WARM ? warmLr(t) : 0.5 * LRM * (1 + Math.cos((Math.PI * (t - WARM)) / (TOTAL - WARM))));
export const GMAX = Math.max(...R.base.gnorm);
export const GMEAN = R.base.gnorm.reduce((a, b) => a + b, 0) / R.base.gnorm.length;

/* ================= 10. a corrupted batch ================= */
export const SP = R.spike;
export const SPI = 4; // index of the spike step inside the baked window of 20 steps (steps 116..135)
export const SPS = R.spikeAt;
export const SPSCALE = Math.min(1, CLIPV / SP.gnorm[SPI]);

/* ================= 11. evaluation mode ================= */
export const EH = [0.6, -0.3, 0.8, 0.1], EW = [1.0, 0.5, -0.8, 0.4], EM = [1.25, 0, 1.25, 1.25]; // hidden outputs, output weights, dropout mask at rate .2 (assumed)
export const ZEV = EH.reduce((a, h, i) => a + h * EW[i], 0);
export const ZTR = EH.reduce((a, h, i) => a + h * EM[i] * EW[i], 0);
export const sigm = (x: number) => 1 / (1 + Math.exp(-x));
export const PEV = sigm(ZEV), PTR = sigm(ZTR);
void f4;
