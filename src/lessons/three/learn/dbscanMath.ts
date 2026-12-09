import { ari, blobs, dbscan, dist, moons, rng, type P2 } from './ml2Common';

const M = moons(80, 0.05, 5);
const r = rng(13);
const noise: P2[] = Array.from({ length: 8 }, () => [-1.2 + r() * 3.4, -0.8 + r() * 2.0] as P2);
export const DX: P2[] = [...M.X, ...noise];
export const DY = [...M.y, ...noise.map(() => -1)];
export const MIN_PTS = 5;
export const EPS = [0.1, 0.2, 0.45];
export const RUNS = EPS.map((eps) => {
  const res = dbscan(DX, eps, MIN_PTS);
  const nC = new Set(res.lab.filter((l) => l >= 0)).size;
  const noiseN = res.lab.filter((l) => l < 0).length;
  const border = res.lab.filter((l, i) => l >= 0 && !res.core[i]).length;
  return { eps, ...res, nC, noiseN, border, ari: ari(DY, res.lab) };
});

/** k-distance plot: distance to the (MIN_PTS-1)-th neighbour, sorted. */
export const KDIST = DX.map((x) => DX.map((y) => dist(x, y)).sort((a, b) => a - b)[MIN_PTS - 1]).sort((a, b) => a - b);

/** Two clusters of very different density. */
const V = blobs([[-1.2, 0], [1.3, 0]], [0.15, 0.7], 40, 31);
export const VX = V.X, VY = V.y;
export const V_EPS = [0.15, 0.65, 0.9];
export const V_RUNS = V_EPS.map((eps) => { const res = dbscan(VX, eps, MIN_PTS); return { eps, lab: res.lab, nC: new Set(res.lab.filter((l) => l >= 0)).size, noiseN: res.lab.filter((l) => l < 0).length, ari: ari(VY, res.lab) }; });
/** Sweep of eps: cluster count, to show each density lives at its own radius. */
export const SWEEP = [0.08, 0.12, 0.2, 0.3, 0.45, 0.6, 0.9, 1.4, 2.0].map((eps) => { const res = dbscan(VX, eps, MIN_PTS); return { eps, nC: new Set(res.lab.filter((l) => l >= 0)).size, noiseN: res.lab.filter((l) => l < 0).length }; });
