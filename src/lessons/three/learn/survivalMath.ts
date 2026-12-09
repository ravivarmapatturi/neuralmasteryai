import { rng } from './ml2Common';

export type Subj = { t: number; e: 0 | 1; g: 0 | 1 };
/** Two groups, exponential event times (hazard 0.10 vs 0.20 per month), uniform censoring up to 24 months. */
const r = rng(515);
export const HAZ = [0.1, 0.2];
export const DATA: Subj[] = [];
[0, 1].forEach((g) => { for (let i = 0; i < 30; i++) { const T = -Math.log(Math.max(1e-9, r())) / HAZ[g]; const C = 4 + r() * 20; DATA.push({ t: Math.min(T, C), e: T <= C ? 1 : 0, g: g as 0 | 1 }); } });
export const CENSORED = DATA.filter((d) => !d.e).length;

export type KMStep = { t: number; s: number; atRisk: number; d: number };
export function km(sub: Subj[]): KMStep[] {
  const times = [...new Set(sub.filter((x) => x.e).map((x) => x.t))].sort((a, b) => a - b);
  let s = 1; const out: KMStep[] = [{ t: 0, s: 1, atRisk: sub.length, d: 0 }];
  for (const t of times) { const n = sub.filter((x) => x.t >= t).length; const d = sub.filter((x) => x.t === t && x.e).length; s *= 1 - d / n; out.push({ t, s, atRisk: n, d }); }
  return out;
}
export const KM = [0, 1].map((g) => km(DATA.filter((d) => d.g === g)));
export const median = (c: KMStep[]) => c.find((x) => x.s <= 0.5)?.t ?? NaN;
/** naive: treat censored times as event times */
export const NAIVE = [0, 1].map((g) => { const sub = DATA.filter((d) => d.g === g); return { meanAll: sub.reduce((s, x) => s + x.t, 0) / sub.length, dropFrac12: sub.filter((x) => x.e && x.t <= 12).length / sub.filter((x) => x.e).length }; });
export const S12 = KM.map((c) => [...c].reverse().find((x) => x.t <= 12)!.s);

/** log-rank test */
const erf = (x: number) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
export function logRank() {
  const times = [...new Set(DATA.filter((x) => x.e).map((x) => x.t))].sort((a, b) => a - b);
  let O = 0, E = 0, V = 0;
  for (const t of times) {
    const n = DATA.filter((x) => x.t >= t).length, n1 = DATA.filter((x) => x.t >= t && x.g === 1).length;
    const d = DATA.filter((x) => x.t === t && x.e).length, d1 = DATA.filter((x) => x.t === t && x.e && x.g === 1).length;
    O += d1; E += (d * n1) / n; if (n > 1) V += (d * (n1 / n) * (1 - n1 / n) * (n - d)) / (n - 1);
  }
  const chi2 = (O - E) ** 2 / V; const p = 1 - erf(Math.sqrt(chi2 / 2));
  return { O, E, chi2, p };
}
export const LR = logRank();

/** Cox PH with one binary covariate (group), fitted by Newton on the Breslow partial likelihood. */
export function cox() {
  let b = 0; const path: { b: number; ll: number }[] = [];
  const pl = (beta: number) => {
    let ll = 0, g = 0, h = 0;
    for (const s of DATA.filter((x) => x.e)) {
      const R = DATA.filter((x) => x.t >= s.t); const w = R.map((x) => Math.exp(beta * x.g));
      const S0 = w.reduce((a, c) => a + c, 0), S1 = R.reduce((a, x, i) => a + w[i] * x.g, 0);
      ll += beta * s.g - Math.log(S0); g += s.g - S1 / S0; h -= S1 / S0 - (S1 / S0) ** 2;
    }
    return { ll, g, h };
  };
  for (let i = 0; i < 8; i++) { const { ll, g, h } = pl(b); path.push({ b, ll }); b -= g / h; }
  const fin = pl(b); const se = Math.sqrt(-1 / fin.h);
  return { beta: b, hr: Math.exp(b), lo: Math.exp(b - 1.96 * se), hi: Math.exp(b + 1.96 * se), path, ll: fin.ll };
}
export const COX = cox();
export const TRUE_HR = HAZ[1] / HAZ[0];
