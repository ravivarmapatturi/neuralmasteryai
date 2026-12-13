/**
 * Gaussian mixture model on the neighbourhood houses (standardized size, price per m²), fitted with EM.
 * Records every iteration (means, covariances, log-likelihood) and the soft memberships; BIC for choosing k.
 */
import { PTS, Z, plusplus } from './clusterHouses';

type V = [number, number]; type M = [[number, number], [number, number]];
const det = (S: M) => S[0][0] * S[1][1] - S[0][1] * S[1][0];
const pdf = (x: V, m: V, S: M) => { const d = [x[0] - m[0], x[1] - m[1]], D = det(S), q = (S[1][1] * d[0] * d[0] - 2 * S[0][1] * d[0] * d[1] + S[0][0] * d[1] * d[1]) / D; return Math.exp(-0.5 * q) / (2 * Math.PI * Math.sqrt(D)); };

export function em(k: number, seed = 3, iters = 40) {
  let means = plusplus(k, seed).map((c) => [...c] as V);
  let covs: M[] = means.map(() => [[0.3, 0], [0, 0.3]]);
  let w = new Array(k).fill(1 / k);
  const hist: { means: V[]; covs: M[]; ll: number; resp: number[][] }[] = [];
  for (let it = 0; it < iters; it++) {
    // E-step: responsibility of each component for each house
    const resp = Z.map((x) => { const p = means.map((m, j) => w[j] * pdf(x, m, covs[j])); const s = p.reduce((a, b) => a + b, 0) || 1e-300; return p.map((v) => v / s); });
    const ll = Z.reduce((a, x) => a + Math.log(means.reduce((s, m, j) => s + w[j] * pdf(x, m, covs[j]), 0) || 1e-300), 0);
    hist.push({ means: means.map((m) => [...m] as V), covs: covs.map((c) => [[c[0][0], c[0][1]], [c[1][0], c[1][1]]] as M), ll, resp });
    // M-step: re-estimate weights, means and covariances from the soft counts
    const nk = means.map((_, j) => resp.reduce((a, r) => a + r[j], 0));
    w = nk.map((n) => n / Z.length);
    means = means.map((_, j) => [resp.reduce((a, r, i) => a + r[j] * Z[i][0], 0) / nk[j], resp.reduce((a, r, i) => a + r[j] * Z[i][1], 0) / nk[j]] as V);
    covs = means.map((m, j) => { let a = 1e-4, b = 0, c = 1e-4; resp.forEach((r, i) => { const d = [Z[i][0] - m[0], Z[i][1] - m[1]]; a += r[j] * d[0] * d[0]; b += r[j] * d[0] * d[1]; c += r[j] * d[1] * d[1]; }); return [[a / nk[j], b / nk[j]], [b / nk[j], c / nk[j]]] as M; });
  }
  const last = hist[hist.length - 1];
  const params = k * 6 - 1; // per component: 2 means + 3 covariance + 1 weight, minus 1 (weights sum to 1)
  return { k, hist, last, bic: -2 * last.ll + params * Math.log(Z.length) };
}
export const GMM = em(3);
export const BICS = [1, 2, 3, 4, 5].map((k) => ({ k, bic: Math.min(...[1, 2, 3].map((s) => em(k, s, 60).bic)) }));
export const UNSURE = GMM.last.resp.map((r, i) => ({ i, top: Math.max(...r) })).filter((x) => x.top < 0.9);
export const MATCH = (() => { const lab = GMM.last.resp.map((r) => r.indexOf(Math.max(...r))); let ok = 0; for (let k = 0; k < 3; k++) { const c = [0, 0, 0]; lab.forEach((l, i) => { if (l === k) c[PTS[i].area]++; }); ok += Math.max(...c); } return ok / PTS.length; })();
