/**
 * Every number in the continual-learning lesson. Two worlds:
 *  1. a two-parameter world (task A and task B are bowls with different curvatures), solved exactly by hand-sized arithmetic;
 *  2. a real tiny network (2 -> 16 -> 6, six blobs in three tasks of two classes) trained by scripts/gen-cont-runs.ts with a fixed
 *     seed. Its results are read from contRuns.json; nothing here is typed in except the two bowls and the choice of method settings.
 */
import RUNS from './contRuns.json';

export type P2 = [number, number];
/** round half away from zero to d decimals (what a calculator shows) */
export const rh = (v: number, d = 2) => { const k = 10 ** d, s = v < 0 ? -1 : 1; return (s * Math.round(Math.abs(v) * k + 1e-9)) / k; };
export const n2 = (v: number, d = 2) => { const r = rh(v, d); return (Object.is(r, -0) || r === 0 ? 0 : r).toFixed(d).replace('-', '−'); };
export const n3 = (v: number) => n2(v, 3);

/* ================= 1. the two-parameter world ================= */
export const TA = { c: [1, 1] as P2, h: [4, 0.05] as P2 }, TB = { c: [-0.6, -1.2] as P2, h: [0.4, 3] as P2 };
type T = typeof TA;
const loss = (t: T, p: P2) => 0.5 * (t.h[0] * (p[0] - t.c[0]) ** 2 + t.h[1] * (p[1] - t.c[1]) ** 2);
const grad = (t: T, p: P2): P2 => [t.h[0] * (p[0] - t.c[0]), t.h[1] * (p[1] - t.c[1])];
export const LA = (p: P2) => loss(TA, p), LB = (p: P2) => loss(TB, p);
export const LR = 0.1, STEPS = 150;
/** after task A the weights sit at A's best point */
export const TH0: P2 = [1, 1];
export const gA = (p: P2) => grad(TA, p), gB = (p: P2) => grad(TB, p);
const stepWith = (p: P2, g: P2): P2 => [p[0] - LR * g[0], p[1] - LR * g[1]];
export const th1 = stepWith(TH0, gB(TH0));
export const S1 = { g: gB(TH0), th1, la0: LA(TH0), lb0: LB(TH0), la1: LA(th1), lb1: LB(th1) };
export type Method = 'naive' | 'ewc' | 'replay';
export const REPLAY_W = 0.25, EWC_LAM = 1;
export function path(m: Method, lam = EWC_LAM, w = REPLAY_W, steps = STEPS): P2[] {
  let p = TH0; const out: P2[] = [p];
  for (let i = 0; i < steps; i++) {
    let g = gB(p);
    if (m === 'ewc') { const f = TA.h; g = [g[0] + lam * f[0] * (p[0] - TH0[0]), g[1] + lam * f[1] * (p[1] - TH0[1])]; }
    if (m === 'replay') { const a = gA(p); g = [g[0] + w * a[0], g[1] + w * a[1]]; }
    p = stepWith(p, g); out.push(p);
  }
  return out;
}
export const PATH = { naive: path('naive'), ewc: path('ewc'), replay: path('replay') };
export const END = { naive: PATH.naive[STEPS], ewc: PATH.ewc[STEPS], replay: PATH.replay[STEPS] };
export const closed = (lam: number): P2 => [(lam * TA.h[0] * TA.c[0] + TB.h[0] * TB.c[0]) / (lam * TA.h[0] + TB.h[0]), (lam * TA.h[1] * TA.c[1] + TB.h[1] * TB.c[1]) / (lam * TA.h[1] + TB.h[1])];
export const AT = (lam: number) => { const p = closed(lam); return { p, la: LA(p), lb: LB(p) }; };
export const LAMS2 = [0, 0.01, 0.1, 1, 10, 100, 1000];
/** replay: one step by hand, from the weights after 10 steps on B (far enough from A for A's gradient to matter) */
export const RK = 10;
export const RH = (() => {
  const th = PATH.naive[RK], b = gB(th), a = gA(th), wa: P2 = [REPLAY_W * a[0], REPLAY_W * a[1]], tot: P2 = [b[0] + wa[0], b[1] + wa[1]];
  return { th, b, a, wa, tot, nxtNaive: stepWith(th, b), nxtReplay: stepWith(th, tot) };
})();
/** EWC: the penalty at th1 */
export const EH = (() => {
  const d: P2 = [th1[0] - TH0[0], th1[1] - TH0[1]], t: P2 = [0.5 * EWC_LAM * TA.h[0] * d[0] ** 2, 0.5 * EWC_LAM * TA.h[1] * d[1] ** 2];
  return { d, t, pen: t[0] + t[1], pull: [EWC_LAM * TA.h[0] * d[0], EWC_LAM * TA.h[1] * d[1]] as P2 };
})();

/* ================= 2. the real network ================= */
type Mx = { cil: number[][]; til: number[][] };
export const R = RUNS as unknown as {
  cfg: { NC: number; H: number; NTR: number; NTE: number; params: number; gridN: number; gridR: number };
  train: number[][][]; curve: { step: number; acc: number[] }[]; maps: string[];
  hand: { x: number[]; y: number; zA: number[]; zB: number[] };
  naive: Mx; replay: { k: number; m: Mx }[]; ewc: { lam: number; m: Mx }[]; bestLam: number; iso: Mx; joint: { cil: number[]; til: number[] }; aloneA: { cil: number[] };
  fisher: { ex: { name: string; F: number; star: number; now: number; big: { y: number; p: number; g: number }[]; sumSq: number; sumRest: number }[]; pen1: number; penBest: number; sumF: number; nEx: number };
  sortedF: { i: number; name: string; F: number; d: number }[];
  dom: { naive: number[][]; joint: number[]; pts: number[][][] };
};
export const NTEST = 2 * R.cfg.NTE; // test examples per task
export const CLS_COL = ['#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#2563eb', '#7c3aed'];
export const TASK_NAME = ['A', 'B', 'C'];
export const TASK_COL = ['#d97706', '#0d9488', '#7c3aed'];
export const acc = (c: number) => rh(c / NTEST);
/** a count matrix as rounded accuracies (what the lesson prints) */
export const accM = (m: number[][]) => m.map((r) => r.map(acc));
export const aa = (M: number[][]) => rh(M[2].reduce((s, v) => s + v, 0) / 3);
export const bwt = (M: number[][]) => rh(((M[2][0] - M[0][0]) + (M[2][1] - M[1][1])) / 2);
export const REPLAY_K = 5;
export const MATS = {
  naive: R.naive,
  replay: R.replay.find((r) => r.k === REPLAY_K)!.m,
  ewc: R.ewc.find((r) => r.lam === R.bestLam)!.m,
  iso: R.iso,
};
export type MKey = keyof typeof MATS;
export const MNAME: Record<MKey, string> = { naive: 'plain training', replay: `replay, ${REPLAY_K} per class`, ewc: `EWC, λ = ${R.bestLam}`, iso: 'frozen body + own heads' };
export const JOINT = { cil: R.joint.cil.map(acc), til: R.joint.til.map(acc) };
export const jointAA = (k: 'cil' | 'til') => rh(R.joint[k].reduce((s, v) => s + v, 0) / 3 / NTEST);
export const GRID = (i: number) => Array.from(R.maps[i], Number);

/* the worked test point, a class-1 example of task A */
export const HP = (() => {
  const h = R.hand, ex = (z: number[]) => z.map(Math.exp), eA = ex(h.zA), eB = ex(h.zB), sA = eA.reduce((a, b) => a + b, 0), sB = eB.reduce((a, b) => a + b, 0);
  return { ...h, eA, eB, sA, sB, pA: eA.map((e) => e / sA), pB: eB.map((e) => e / sB), restA: sA - eA[h.y] };
})();
export const WIN_B = HP.zB.indexOf(Math.max(...HP.zB));
