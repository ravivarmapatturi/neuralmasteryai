/**
 * Feedback-loop toy: a recommender shows one of 8 items per request. Items 1-7 have 200 logged impressions each; item 8 is new
 * (none) and is truly the best. Greedy, ε-greedy and Thompson run 5000 requests (40 seeds); then IPS scores a policy from ε-greedy logs.
 */
import { msrRng } from './MsrKit';

export const MSR_CTR = [0.05, 0.04, 0.06, 0.03, 0.05, 0.04, 0.02, 0.09];
const HIST_N = 200, A0 = 1, B0 = 30; // Beta prior: mean ≈ 0.03
export type MsrExp = 'greedy' | 'eps' | 'ts';
export const MSR_EXP_NAME: Record<MsrExp, string> = { greedy: 'greedy on estimated CTR', eps: 'ε-greedy (ε = 0.05)', ts: 'Thompson sampling' };
function gamma(r: () => number, k: number): number {
  if (k < 1) return gamma(r, k + 1) * r() ** (1 / k);
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x, v;
    do { x = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); v = 1 + c * x; } while (v <= 0);
    v = v ** 3;
    if (Math.log(r()) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
  }
}
const T = 5000, RUNS = 40, CK = 50;
function run(p: MsrExp, seed: number) {
  const r = msrRng(seed);
  const n = MSR_CTR.map((_, i) => (i < 7 ? HIST_N : 0)), c = MSR_CTR.map((q, i) => (i < 7 ? Math.round(q * HIST_N) : 0));
  const shown = new Array(8).fill(0), shareHist: number[][] = [];
  let clicks = 0;
  const logs: { a: number; click: number; p: number }[] = [];
  for (let t = 0; t < T; t++) {
    const est = n.map((ni, i) => (c[i] + A0) / (ni + A0 + B0));
    const best = est.indexOf(Math.max(...est));
    let a: number, prob = 1;
    if (p === 'greedy') a = best;
    else if (p === 'eps') { a = r() < 0.05 ? Math.floor(r() * 8) : best; prob = a === best ? 0.95 + 0.05 / 8 : 0.05 / 8; }
    else { const th = n.map((ni, i) => { const x = gamma(r, c[i] + A0), y = gamma(r, ni - c[i] + B0); return x / (x + y); }); a = th.indexOf(Math.max(...th)); }
    const click = r() < MSR_CTR[a] ? 1 : 0;
    n[a]++; c[a] += click; shown[a]++; clicks += click;
    logs.push({ a, click, p: prob });
    if ((t + 1) % CK === 0) shareHist.push(shown.map((s) => s / (t + 1)));
  }
  return { shareHist, ctr: clicks / T, logs };
}
export const MSR_EXP = (['greedy', 'eps', 'ts'] as MsrExp[]).reduce((o, p) => {
  const rs = Array.from({ length: RUNS }, (_, i) => run(p, 500 + i));
  const shareHist = rs[0].shareHist.map((_, k) => MSR_CTR.map((__, i) => rs.reduce((s, x) => s + x.shareHist[k][i], 0) / RUNS));
  o[p] = { shareHist, ctr: rs.reduce((s, x) => s + x.ctr, 0) / RUNS, found: rs.filter((x) => x.shareHist.at(-1)![7] > 0.5).length / RUNS };
  return o;
}, {} as Record<MsrExp, { shareHist: number[][]; ctr: number; found: number }>);
export const MSR_CK = CK;
/** IPS from 40 ε-greedy runs' logs: estimate the CTR of "always show item 8" (true 0.09) and "always show item 3" (true 0.06) */
export const MSR_EXP_IPS = (() => {
  const est = (logs: { a: number; click: number; p: number }[], k: number) => logs.reduce((s, l) => s + (l.a === k ? l.click / l.p : 0), 0) / logs.length;
  const runs = Array.from({ length: 40 }, (_, i) => run('eps', 900 + i).logs);
  const e8 = runs.map((l) => est(l, 7)), e3 = runs.map((l) => est(l, 2));
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  return { e8, e3, mean8: mean(e8), mean3: mean(e3), min8: Math.min(...e8), max8: Math.max(...e8), min3: Math.min(...e3), max3: Math.max(...e3) };
})();
