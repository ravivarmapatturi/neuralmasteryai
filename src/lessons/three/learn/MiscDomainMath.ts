/** Other-domain toys: anomaly detection on a drifting transaction stream (fixed vs rolling baseline), and sim-to-real
 * with domain randomisation for a 1-D position controller. */
import { miscGauss, miscRng } from './MiscKit.ts';

/** 240 transactions; mean 50, sd 8; at t = 120 spending drifts to mean 80 (a holiday season); 6 frauds of +55 */
export const MISC_FRAUD_T = [62, 90, 105, 165, 190, 225];
export function miscStream(seed = 21) {
  const r = miscRng(seed);
  return Array.from({ length: 240 }, (_, t) => (t < 120 ? 50 : 80) + 8 * miscGauss(r) + (MISC_FRAUD_T.includes(t) ? 55 : 0));
}
/** flag if z > 3 against a baseline: fixed = first 60 points; rolling = previous 40 points */
export function miscDetect(mode: 'fixed' | 'rolling') {
  const x = miscStream(), flags: boolean[] = [];
  const hist: number[] = x.slice(0, 40);
  const fm = x.slice(0, 60).reduce((a, b) => a + b, 0) / 60;
  const fs = Math.sqrt(x.slice(0, 60).reduce((a, b) => a + (b - fm) ** 2, 0) / 59);
  x.forEach((v, t) => {
    let m = fm, s = fs;
    if (mode === 'rolling') {
      const w = hist.slice(-40); m = w.reduce((a, b) => a + b, 0) / w.length;
      s = Math.sqrt(w.reduce((a, b) => a + (b - m) ** 2, 0) / (w.length - 1));
    }
    const f = t >= 40 && (v - m) / s > 3;
    flags.push(f);
    if (t >= 40) hist.push(v);
  });
  const caught = MISC_FRAUD_T.filter((t) => flags[t]).length;
  const falseAlarms = flags.filter((f, t) => f && !MISC_FRAUD_T.includes(t)).length;
  return { x, flags, caught, falseAlarms };
}

/** controller u = −k·x on dx = v, dv = u − f·v (dt 0.1), 80 steps from x = 1; cost Σ x² + 0.1 u² (inf if unstable) */
export function miscCtrlCost(k: number, f: number) {
  let x = 1, v = 0, c = 0;
  for (let i = 0; i < 80; i++) {
    const u = -k * x;
    v += 0.1 * (u - f * v); x += 0.1 * v;
    c += x * x + 0.1 * u * u;
    if (!Number.isFinite(c) || Math.abs(x) > 1e3) return Infinity;
  }
  return c;
}
export const MISC_KS = Array.from({ length: 60 }, (_, i) => 0.2 + i * 0.2);
/** choose k minimising mean cost over training frictions; evaluate on the real robot's friction */
export function miscSim2Real(realF = 0.3) {
  const pick = (fs: number[]) => MISC_KS.reduce((best, k) => {
    const c = fs.reduce((a, f) => a + miscCtrlCost(k, f), 0) / fs.length;
    return c < best.c ? { k, c } : best;
  }, { k: 0, c: Infinity }).k;
  const kSim = pick([4.0]);
  const kRand = pick(Array.from({ length: 9 }, (_, i) => 0.2 + i * 0.5));
  const kReal = pick([realF]);
  return { kSim, kRand, kReal, realF, cSim: miscCtrlCost(kSim, realF), cRand: miscCtrlCost(kRand, realF), cBest: miscCtrlCost(kReal, realF) };
}
/** trajectory for drawing */
export function miscTraj(k: number, f: number) {
  let x = 1, v = 0;
  const out = [x];
  for (let i = 0; i < 80; i++) { const u = -k * x; v += 0.1 * (u - f * v); x += 0.1 * v; out.push(x); }
  return out;
}
