/**
 * Gaussian generative classifiers on the 200 listings (price gap, size → sold fast): naive Bayes (diagonal covariance per
 * class), LDA (one shared covariance), QDA (full covariance per class). Fitted in closed form on the 140 training listings.
 */
import type { Listing } from './logisticHouses';
import { BTRAIN, BVAL, BTEST } from './forestHouses';

type V = [number, number]; type M = [[number, number], [number, number]];
const feat = (l: Listing): V => [l.gap, l.size];
const mean = (ls: Listing[]): V => [ls.reduce((a, l) => a + l.gap, 0) / ls.length, ls.reduce((a, l) => a + l.size, 0) / ls.length];
const cov = (ls: Listing[], m: V): M => {
  let a = 0, b = 0, c = 0;
  for (const l of ls) { const d = [l.gap - m[0], l.size - m[1]]; a += d[0] * d[0]; b += d[0] * d[1]; c += d[1] * d[1]; }
  return [[a / ls.length, b / ls.length], [b / ls.length, c / ls.length]];
};
const det = (S: M) => S[0][0] * S[1][1] - S[0][1] * S[1][0];
const inv = (S: M): M => { const d = det(S); return [[S[1][1] / d, -S[0][1] / d], [-S[1][0] / d, S[0][0] / d]]; };
const logN = (x: V, m: V, S: M) => { const d = [x[0] - m[0], x[1] - m[1]], I = inv(S); return -0.5 * (d[0] * (I[0][0] * d[0] + I[0][1] * d[1]) + d[1] * (I[1][0] * d[0] + I[1][1] * d[1])) - 0.5 * Math.log(det(S)) - Math.log(2 * Math.PI); };

const F = BTRAIN.filter((l) => l.fast), S = BTRAIN.filter((l) => !l.fast);
export const PRIOR = { fast: F.length / BTRAIN.length, slow: S.length / BTRAIN.length };
export const MEAN = { fast: mean(F), slow: mean(S) };
const covF = cov(F, MEAN.fast), covS = cov(S, MEAN.slow);
const pooled: M = [[(covF[0][0] * F.length + covS[0][0] * S.length) / BTRAIN.length, (covF[0][1] * F.length + covS[0][1] * S.length) / BTRAIN.length], [(covF[1][0] * F.length + covS[1][0] * S.length) / BTRAIN.length, (covF[1][1] * F.length + covS[1][1] * S.length) / BTRAIN.length]];
const diag = (S2: M): M => [[S2[0][0], 0], [0, S2[1][1]]];
export type Kind = 'nb' | 'lda' | 'qda';
export const KINDS: Kind[] = ['nb', 'lda', 'qda'];
export const KIND_NAME: Record<Kind, string> = { nb: 'naive Bayes', lda: 'LDA', qda: 'QDA' };
export const COVS: Record<Kind, { fast: M; slow: M }> = { nb: { fast: diag(covF), slow: diag(covS) }, lda: { fast: pooled, slow: pooled }, qda: { fast: covF, slow: covS } };
/** P(fast | x) by Bayes' rule with Gaussian class densities */
export const pFast = (k: Kind, x: V) => { const a = logN(x, MEAN.fast, COVS[k].fast) + Math.log(PRIOR.fast), b = logN(x, MEAN.slow, COVS[k].slow) + Math.log(PRIOR.slow); return 1 / (1 + Math.exp(b - a)); };
const acc = (k: Kind, ls: Listing[]) => ls.filter((l) => (pFast(k, feat(l)) >= 0.5 ? 1 : 0) === l.fast).length / ls.length;
export const RESULTS = KINDS.map((k) => ({ k, train: acc(k, BTRAIN), val: acc(k, BVAL), test: acc(k, BTEST) }));
export const CORR = { fast: covF[0][1] / Math.sqrt(covF[0][0] * covF[1][1]), slow: covS[0][1] / Math.sqrt(covS[0][0] * covS[1][1]) };
export { BTRAIN as GTRAIN };
