/** A toy feed-click system run through the 9 steps: drifting CTRs, split choice, latency budget, an A/B z-test, retraining. */

const rng = (seed: number) => { let x = seed; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };

/** 6 items over 40 days. Item i's true CTR drifts linearly; observed daily CTR adds noise. */
export const DAYS = 40, ITEMS = 6;
const BASE = [0.03, 0.05, 0.08, 0.04, 0.06, 0.02], DRIFT = [0.0012, -0.0008, -0.0012, 0.001, 0, 0.0006];
export const trueCtr = (i: number, d: number) => Math.max(0.002, BASE[i] + DRIFT[i] * d);
export const OBS: number[][] = (() => {
  const r = rng(11);
  return Array.from({ length: ITEMS }, (_, i) => Array.from({ length: DAYS }, (_, d) => Math.max(0, trueCtr(i, d) + (r() - 0.5) * 0.01)));
})();

/** Model = per-item mean CTR on the training days. Error = mean absolute error on test days (in CTR points ×100). */
export type Split = 'random split' | 'time split';
export function splitEval(split: Split) {
  const r = rng(5);
  const days = Array.from({ length: 30 }, (_, d) => d); // days 0..29 are the dataset
  let train: number[], test: number[];
  if (split === 'time split') { train = days.slice(0, 24); test = days.slice(24); }
  else { const sh = [...days].sort(() => r() - 0.5); train = sh.slice(0, 24); test = sh.slice(24); }
  const model = Array.from({ length: ITEMS }, (_, i) => train.reduce((s, d) => s + OBS[i][d], 0) / train.length);
  const err = (dset: number[]) => dset.reduce((s, d) => s + OBS.reduce((t, row, i) => t + Math.abs(row[d] - model[i]), 0), 0) / (dset.length * ITEMS) * 100;
  // what happens in production: days 30..39 (the real future)
  return { train, test, model, offline: err(test), online: err(Array.from({ length: 10 }, (_, k) => 30 + k)) };
}

/** Request latency budget for an online ranker. */
export type RankModel = 'GBDT' | 'small transformer';
export const PER_ITEM_MS: Record<RankModel, number> = { GBDT: 0.05, 'small transformer': 0.4 };
export function latency(model: RankModel, candidates: number) {
  const parts = [
    { name: 'network', ms: 20 },
    { name: 'features', ms: 15 },
    { name: 'candidates', ms: 10 },
    { name: 'ranking', ms: PER_ITEM_MS[model] * candidates },
    { name: 'business rules', ms: 5 },
  ];
  const total = parts.reduce((s, p) => s + p.ms, 0);
  return { parts, total, within: total <= 100 };
}

/** Two-proportion z-test with observed CTRs equal to the true ones (5.0% control, 5.3% treatment). */
export function abTest(nPerArm: number, pA = 0.05, pB = 0.053) {
  const p = (pA + pB) / 2, se = Math.sqrt(p * (1 - p) * (2 / nPerArm));
  const z = (pB - pA) / se;
  const phi = (x: number) => 0.5 * (1 + erf(x / Math.SQRT2));
  const pValue = 2 * (1 - phi(Math.abs(z)));
  const ci = 1.96 * Math.sqrt(pA * (1 - pA) / nPerArm + pB * (1 - pB) / nPerArm);
  return { z, pValue, lift: pB - pA, ciLow: pB - pA - ci, ciHigh: pB - pA + ci, significant: pValue < 0.05 };
}
function erf(x: number) { // Abramowitz-Stegun 7.1.26
  const s = Math.sign(x); x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
}

/** After deploying at day 24: never retrain vs retrain every 4 days on the trailing 8 days. Daily error ×100. */
export function monitor(retrain: boolean) {
  let model = Array.from({ length: ITEMS }, (_, i) => OBS[i].slice(0, 24).reduce((s, v) => s + v, 0) / 24);
  const out: { day: number; err: number; retrained: boolean }[] = [];
  for (let d = 24; d < DAYS; d++) {
    let re = false;
    if (retrain && d > 24 && (d - 24) % 4 === 0) { model = Array.from({ length: ITEMS }, (_, i) => OBS[i].slice(d - 8, d).reduce((s, v) => s + v, 0) / 8); re = true; }
    out.push({ day: d, err: OBS.reduce((t, row, i) => t + Math.abs(row[d] - model[i]), 0) / ITEMS * 100, retrained: re });
  }
  const last5 = out.slice(-5).reduce((s, o) => s + o.err, 0) / 5;
  return { out, last5 };
}
