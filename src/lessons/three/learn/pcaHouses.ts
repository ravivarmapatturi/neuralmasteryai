/**
 * PCA on the neighbourhood houses (standardized size and price per m²): projected variance for every direction,
 * the covariance eigenvectors (principal components), explained variance, and the 1-D projection / reconstruction.
 */
import { Z, PTS } from './clusterHouses';

const n = Z.length;
const C = [[0, 0], [0, 0]];
for (const z of Z) { C[0][0] += z[0] * z[0] / n; C[0][1] += z[0] * z[1] / n; C[1][1] += z[1] * z[1] / n; }
C[1][0] = C[0][1];
export const COV = C;
/** variance of the houses projected onto the unit direction at angle θ */
export const varAt = (th: number) => { const u = [Math.cos(th), Math.sin(th)]; return Z.reduce((s, z) => s + (z[0] * u[0] + z[1] * u[1]) ** 2, 0) / n; };
const tr = C[0][0] + C[1][1], dt = C[0][0] * C[1][1] - C[0][1] ** 2;
const l1 = tr / 2 + Math.sqrt(tr * tr / 4 - dt), l2 = tr / 2 - Math.sqrt(tr * tr / 4 - dt);
const ang = Math.atan2(l1 - C[0][0], C[0][1]);
export const PC = { l1, l2, ang, u1: [Math.cos(ang), Math.sin(ang)] as [number, number], u2: [-Math.sin(ang), Math.cos(ang)] as [number, number], explained: l1 / (l1 + l2) };
/** each house's coordinate along PC1, and its reconstruction error when we keep only PC1 */
export const SCORES = Z.map((z) => z[0] * PC.u1[0] + z[1] * PC.u1[1]);
export const RECON_MSE = Z.reduce((s, z, i) => s + (z[0] - SCORES[i] * PC.u1[0]) ** 2 + (z[1] - SCORES[i] * PC.u1[1]) ** 2, 0) / n;
export const AREA_RANGE = [0, 1, 2].map((a) => { const s = SCORES.filter((_, i) => PTS[i].area === a); return { a, min: Math.min(...s), max: Math.max(...s), mean: s.reduce((x, y) => x + y, 0) / s.length }; });
