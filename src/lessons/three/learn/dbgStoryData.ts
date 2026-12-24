/**
 * Debugging training runs story data. Everything is arithmetic or read from a seeded training script, computed here; no browser imports.
 * ASSUMED (chosen for the example, labelled in the lesson): 4 classes and 6 features of synthetic Gaussian data (class noise 1.4), a 6-32-32-4 ReLU
 * network trained by plain gradient descent on 64 rows, the learning rates tried (0.0005, 0.1, 0.5, 3, 10), the 8-row debug batch, the logits (2, 1, 0, -1),
 * the one-weight example (x = 2, y = 1, start 0.1, rate 0.1), the dead-unit example, the tiny gradient-check model (x = 1.5, y = 1, w1 = 0.4, w2 = 0.8),
 * the 40 leaked rows out of 100, and the weight-decay strength 0.05.
 * COMPUTED: every logarithm, softmax, loss floor, update, accumulated gradient, finite difference and percentage below, and every loss, accuracy,
 * gradient norm, dead-unit count and logit size from dbgRuns.json (gen-dbg-runs.ts, seeded).
 */
import RUNS from './dbgRuns.json';

export const R = RUNS;
export const nz = (v: number, d = 2) => {
  const t = (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d);
  return (t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t).replace('-', '−');
};
export const c = (v: number) => Math.round(v).toLocaleString('en-US');
export const pc = (v: number, d = 1) => `${nz(v * 100, d)}%`;
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const sci = (v: number, d = 2) => {
  if (v === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(v))), m = v / 10 ** e;
  return `${nz(m, d)} × 10${String(e).replace('-', '⁻').replace(/\d/g, (x) => SUP[+x])}`;
};
/** a number that may be null (not finite) in the JSON */
export const at = (a: (number | null)[], i: number) => a[Math.min(i, a.length - 1)];
export const af = (a: (number | null)[], i: number, d = 3) => { const v = at(a, i); return v === null ? 'NaN' : nz(v, d); };
export const firstBelow = (a: (number | null)[], th: number) => a.findIndex((v) => v !== null && v < th);
export const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, v) => a + v, 0); return e.map((v) => v / s); };

export const CFG = R.cfg;
export const NCLASS = CFG.C;

/* ---------- 1. the loss a blind guess gives ---------- */
export const LN = { c4: Math.log(4), c10: Math.log(10), vocab: Math.log(50257) };
export const INIT = R.init0;
export const INIT_GAP = INIT.good - LN.c4;
export const GEO = (loss: number) => Math.exp(-loss);

/* ---------- 2. the overfit-one-batch test ---------- */
export const ONE = R.oneBatch;
export const ONE_LEN = ONE.ok.loss.length - 1;
export const ONE_BELOW = { ok: firstBelow(ONE.ok.loss, 0.05), shuffled: firstBelow(ONE.shuffled.loss, 0.05), soft2: firstBelow(ONE.soft2.loss, 0.05), nostep: firstBelow(ONE.nostep.loss, 0.05) };
export const ONE_SAME = ONE.labels.filter((y, i) => y === ONE.shufLabels[i]).length;

/* ---------- 3. a softmax applied twice ---------- */
export const SM_Z = [2, 1, 0, -1];
export const SM_E = SM_Z.map((v) => Math.exp(v));
export const SM_P = softmax(SM_Z);
export const SM_CE = -Math.log(SM_P[0]);
export const SM_Q = softmax(SM_P);
export const SM_E2 = SM_P.map((v) => Math.exp(v));
export const SM_CE2 = -Math.log(SM_Q[0]);
export const SM_BEST = Math.E / (Math.E + 3);
export const SM_FLOOR = -Math.log(SM_BEST);
export const floorFor = (k: number) => Math.log(1 + (k - 1) / Math.E);
export const SM_P_BIG = softmax([20, 0, 0, 0]);
export const SM_CE2_BIG = -Math.log(softmax(SM_P_BIG)[0]);

/* ---------- 4. learning rate: one weight by hand, then the sweep ---------- */
export const QUAD = { lam: 2, w0: 1 };
export const quadRun = (eta: number, n = 3) => { const w = [QUAD.w0]; for (let i = 0; i < n; i++) w.push(w[i] * (1 - eta * QUAD.lam)); return w; };
export const QUAD_ETA = [0.1, 1.1, 0.0005];
export const quadLoss = (w: number) => 0.5 * QUAD.lam * w * w;
export const LRS = R.lrRuns;
export const LR_KEYS = ['low', 'ok', 'mid', 'high'] as const;

/* ---------- 5. shuffled labels ---------- */
export const SH = R.sh;
export const SH_SAME_PC = SH.sameLabels / CFG.nTrain;

/* ---------- 6. forgotten zero_grad: one weight by hand ---------- */
export const ZG = { x: 2, y: 1, w0: 0.1, lr: 0.1 };
export function zgRun(accumulate: boolean, steps = 3) {
  let w = ZG.w0, G = 0;
  const rows: { w: number; err: number; g: number; used: number; wNext: number }[] = [];
  for (let i = 0; i < steps; i++) {
    const err = w * ZG.x - ZG.y, g = err * ZG.x;
    G = accumulate ? G + g : g;
    const wNext = w - ZG.lr * G;
    rows.push({ w, err, g, used: G, wNext });
    w = wNext;
  }
  return rows;
}
export const ZG_OK = zgRun(false), ZG_BUG = zgRun(true);
export const ACC = R.acc;

/* ---------- 7. leaked validation rows ---------- */
export const LEAK = R.leak;
export const LEAK_MIX = (LEAK.nLeak * LEAK.accLeaked + (LEAK.nVal - LEAK.nLeak) * LEAK.accClean) / LEAK.nVal;
export const LEAK_LOSS_MIX = (LEAK.nLeak * LEAK.lossLeaked + (LEAK.nVal - LEAK.nLeak) * LEAK.lossClean) / LEAK.nVal;

/* ---------- 8. dead ReLUs ---------- */
export const DEAD_EX = { w: [1, -1], b: -3, pts: [[2, 1], [1, 2], [0, 0], [-1, -2]] };
export const DEAD_PRE = DEAD_EX.pts.map(([a, b]) => DEAD_EX.w[0] * a + DEAD_EX.w[1] * b + DEAD_EX.b);
export const DEAD_HI = LRS.high.deadAt;
export const DEAD_UNITS = CFG.sizes[1] + CFG.sizes[2];
export const deadTotal = (d: number[]) => d.reduce((a, v) => a + v, 0);

/* ---------- 9. gradient size layer by layer ---------- */
export const DEPTH = R.depthRun;
export const DEPTH_KEYS = ['small', 'good', 'big'] as const;
export const DEPTH_N = DEPTH.good.da.length;
export const depthRatio = (k: (typeof DEPTH_KEYS)[number]) => DEPTH[k].da.map((v) => v / DEPTH[k].da[DEPTH_N - 1]);
export const DEPTH_FACTOR = { half: 0.5 ** (DEPTH_N - 1), twice: 2 ** (DEPTH_N - 1) };
export const DEPTH_FIRST_LAST = { small: DEPTH.small.da[0] / DEPTH.small.da[DEPTH_N - 1], big: DEPTH.big.da[0] / DEPTH.big.da[DEPTH_N - 1] };

/* ---------- 10. tracing a NaN ---------- */
export const NAN = R.nan;
export const EXP_MAX = Math.log(Number.MAX_VALUE);
export const NAIVE = { e1000: Math.exp(1000), e0: Math.exp(0), em1000: Math.exp(-1000) };
export const NAIVE_P = NAIVE.e1000 / (NAIVE.e1000 + NAIVE.e0);
export const STABLE_LSE = [0, -1000];
export const NAN_AT = NAN.run.nanAt;

/* ---------- 11. gradient check ---------- */
export const GC = { x: 1.5, y: 1, w1: 0.4, w2: 0.8, eps: 1e-4 };
export const gcLoss = (w1: number, w2: number) => 0.5 * (w2 * Math.tanh(w1 * GC.x) - GC.y) ** 2;
export const GC_H = Math.tanh(GC.w1 * GC.x);
export const GC_OUT = GC.w2 * GC_H;
export const GC_ERR = GC_OUT - GC.y;
export const GC_G1 = GC_ERR * GC.w2 * (1 - GC_H * GC_H) * GC.x;
export const GC_G1_BUG = GC_ERR * GC.w2 * GC.x;
export const GC_G2 = GC_ERR * GC_H;
export const gcNum = (eps: number) => (gcLoss(GC.w1 + eps, GC.w2) - gcLoss(GC.w1 - eps, GC.w2)) / (2 * eps);
export const gcRel = (a: number, b: number) => Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b));
export const GC_EPS = [1e-1, 1e-2, 1e-4, 1e-6, 1e-8, 1e-12];
export const GC_NUM = gcNum(GC.eps);
export const GCK = R.gcheck;

/* ---------- 12. reading the curves ---------- */
export const CV = R.curves;
export const CV_STEP = 4;
export const bestVal = (r: { vloss: (number | null)[] }) => { const v = r.vloss as number[]; const i = v.indexOf(Math.min(...v)); return { i, step: i * CV_STEP, v: v[i] }; };
export const last = <T,>(a: T[]) => a[a.length - 1];
