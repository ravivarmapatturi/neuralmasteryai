/**
 * DBSCAN on the neighbourhood houses plus 6 odd properties (outliers). Density-based: a core point has at least
 * minPts houses within radius ε; clusters grow through core points; points reached by none are noise.
 */
import { PTS, toZ } from './clusterHouses';

export const ODD = [{ size: 30, ppm: 115 }, { size: 220, ppm: 40 }, { size: 210, ppm: 100 }, { size: 40, ppm: 45 }, { size: 125, ppm: 112 }, { size: 195, ppm: 78 }];
export const DPTS = [...PTS.map((p) => ({ size: p.size, ppm: p.ppm, area: p.area })), ...ODD.map((o) => ({ ...o, area: -1 }))];
const Z = DPTS.map((p) => toZ(p.size, p.ppm));
const dist = (i: number, j: number) => Math.hypot(Z[i][0] - Z[j][0], Z[i][1] - Z[j][1]);
export const MINPTS = 5;
export type Kind = 'core' | 'border' | 'noise';
export function dbscan(eps: number, minPts = MINPTS) {
  const n = Z.length, nb = Z.map((_, i) => Z.map((__, j) => j).filter((j) => dist(i, j) <= eps));
  const core = nb.map((l) => l.length >= minPts);
  const label = new Array(n).fill(-1); let c = 0;
  for (let i = 0; i < n; i++) {
    if (!core[i] || label[i] !== -1) continue;
    const queue = [i]; label[i] = c;
    while (queue.length) { const p = queue.shift()!; if (!core[p]) continue; for (const q of nb[p]) if (label[q] === -1) { label[q] = c; queue.push(q); } }
    c++;
  }
  const kind: Kind[] = label.map((l, i) => (l === -1 ? 'noise' : core[i] ? 'core' : 'border'));
  const oddCaught = DPTS.map((p, i) => p.area === -1 && kind[i] === 'noise').filter(Boolean).length;
  const realNoise = DPTS.map((p, i) => p.area !== -1 && kind[i] === 'noise').filter(Boolean).length;
  return { eps, label, kind, clusters: c, core: kind.filter((k) => k === 'core').length, border: kind.filter((k) => k === 'border').length, noise: kind.filter((k) => k === 'noise').length, oddCaught, realNoise };
}
export const EPSS = [0.15, 0.33, 0.6] as const;
export const RUNS = EPSS.map((e) => dbscan(e));
/** k-distance curve: each point's distance to its 5th nearest neighbour, sorted */
export const KDIST = Z.map((_, i) => Z.map((__, j) => dist(i, j)).sort((a, b) => a - b)[MINPTS]).sort((a, b) => a - b);
