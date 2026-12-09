/** Probability toy: CLT on exponential sample means, a bootstrap CI, Bayes on a screening test, MLE vs MAP, entropy and KL. */
import { msrMean, msrQuantile, msrRng } from './MsrKit';

export const MSR_CLT_NS = [1, 4, 30] as const;
const BINS = 24, LO = 0, HI = 3;
function hist(xs: number[]) {
  const h = new Array(BINS).fill(0);
  for (const x of xs) { const i = Math.floor(((x - LO) / (HI - LO)) * BINS); if (i >= 0 && i < BINS) h[i]++; }
  const w = (HI - LO) / BINS;
  return h.map((c) => c / (xs.length * w));
}
export const MSR_CLT = MSR_CLT_NS.map((n) => {
  const r = msrRng(100 + n), means: number[] = [];
  for (let k = 0; k < 4000; k++) { let s = 0; for (let j = 0; j < n; j++) s -= Math.log(1 - r()); means.push(s / n); }
  const m = msrMean(means), sd = Math.sqrt(msrMean(means.map((x) => (x - m) ** 2)));
  return { n, dens: hist(means), mean: m, sd, theorySd: 1 / Math.sqrt(n) };
});
export const MSR_BIN_W = (HI - LO) / BINS;
export const msrNormal = (x: number, mu: number, sd: number) => Math.exp(-((x - mu) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));

/** bootstrap: 20 response-time measurements (ms), skewed */
export const MSR_SAMPLE = (() => { const r = msrRng(7); return Array.from({ length: 20 }, () => Math.round(80 + 60 * -Math.log(1 - r()))); })();
export const MSR_BOOT = (() => {
  const r = msrRng(11), n = MSR_SAMPLE.length, means: number[] = [];
  for (let b = 0; b < 2000; b++) { let s = 0; for (let i = 0; i < n; i++) s += MSR_SAMPLE[Math.floor(r() * n)]; means.push(s / n); }
  const m = msrMean(MSR_SAMPLE), sd = Math.sqrt(MSR_SAMPLE.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1));
  return { means, mean: m, lo: msrQuantile(means, 0.025), hi: msrQuantile(means, 0.975), normLo: m - 1.96 * sd / Math.sqrt(n), normHi: m + 1.96 * sd / Math.sqrt(n) };
})();
/** Bayes: 1% prevalence, 95% sensitivity, 90% specificity */
export const MSR_BAYES = (() => { const p = 0.01, se = 0.95, sp = 0.9; const pos = p * se + (1 - p) * (1 - sp); return { p, se, sp, pos, post: (p * se) / pos }; })();
/** coin: 3 heads in 3 flips; MLE vs MAP with Beta(2,2) */
export const MSR_COIN = { mle: 3 / 3, map: (3 + 1) / (3 + 2) };
export const MSR_PQ = { p: [0.7, 0.2, 0.1], q: [0.4, 0.4, 0.2] };
const H = (p: number[]) => -p.reduce((s, x) => s + x * Math.log2(x), 0);
const CE = (p: number[], q: number[]) => -p.reduce((s, x, i) => s + x * Math.log2(q[i]), 0);
export const MSR_INFO = { Hp: H(MSR_PQ.p), CEpq: CE(MSR_PQ.p, MSR_PQ.q), KL: CE(MSR_PQ.p, MSR_PQ.q) - H(MSR_PQ.p) };
