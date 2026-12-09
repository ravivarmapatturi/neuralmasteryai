import { ari, blobs, dbscan, kmeans, moons, rng, silhouette, type P2 } from './ml2Common';

/** Three blobs plus three far-away points. */
const B = blobs([[-2, 0], [2, 1.2], [0.5, -1.8]], [0.45, 0.45, 0.45], 25, 4);
export const FAM_X: P2[] = [...B.X, [3.6, -1.9], [-3.4, 1.9], [0.2, 2.4]];
export const FAM_KM = kmeans(FAM_X, 3, 2);
/** anomaly score = distance to the 5th nearest neighbour */
export const FAM_SCORE = FAM_X.map((x) => FAM_X.map((y) => Math.hypot(x[0] - y[0], x[1] - y[1])).sort((a, b) => a - b)[5]);
export const FAM_THR = [...FAM_SCORE].sort((a, b) => b - a)[2];
const mx = FAM_X.reduce((s, p) => s + p[0], 0) / FAM_X.length, my = FAM_X.reduce((s, p) => s + p[1], 0) / FAM_X.length;
const sxx = FAM_X.reduce((s, p) => s + (p[0] - mx) ** 2, 0), syy = FAM_X.reduce((s, p) => s + (p[1] - my) ** 2, 0), sxy = FAM_X.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0);
const th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
const tr = sxx + syy, det = sxx * syy - sxy * sxy;
/** first principal direction and the share of variance it keeps */
export const PC = { mx, my, ux: Math.cos(th), uy: Math.sin(th), share: (tr / 2 + Math.sqrt((tr * tr) / 4 - det)) / tr };

/** Moons: k-means wins on silhouette, DBSCAN wins on ARI. */
export const MOON = moons(60, 0.06, 3);
export const MOON_KM = kmeans(MOON.X, 2, 1).lab;
export const MOON_DB = dbscan(MOON.X, 0.3, 4).lab;
export const JUDGE = {
  km: { sil: silhouette(MOON.X, MOON_KM), ari: ari(MOON.y, MOON_KM) },
  db: { sil: silhouette(MOON.X, MOON_DB), ari: ari(MOON.y, MOON_DB), noise: MOON_DB.filter((l) => l < 0).length },
};

/** Scaling: two groups separated on age (years); income (dollars) is pure noise with a huge range. */
const S = blobs([[25, 0], [55, 0]], [2, 2], 30, 9);
const r = rng(5);
export const SC_RAW: P2[] = S.X.map((p) => [p[0], 50000 + (r() - 0.5) * 40000]);
export const SC_Y = S.y;
function standardize(X: P2[]): P2[] {
  const m = [0, 1].map((d) => X.reduce((s, p) => s + p[d], 0) / X.length);
  const sd = [0, 1].map((d) => Math.sqrt(X.reduce((s, p) => s + (p[d] - m[d]) ** 2, 0) / X.length));
  return X.map((p) => [(p[0] - m[0]) / sd[0], (p[1] - m[1]) / sd[1]]);
}
export const SC_STD = standardize(SC_RAW);
export const SCALE = { raw: kmeans(SC_RAW, 2, 1).lab, std: kmeans(SC_STD, 2, 1).lab };
export const SCALE_ARI = { raw: ari(SC_Y, SCALE.raw), std: ari(SC_Y, SCALE.std) };
