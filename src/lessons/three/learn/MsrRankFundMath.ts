/** Ranking fundamentals toy: PageRank power iteration on the Learn page's 4-node graph, and click position bias corrected with IPS. */
import { msrRng } from './MsrKit';

export const MSR_PR_NODES = ['A', 'B', 'C', 'D'];
export const MSR_PR_EDGES: [number, number][] = [[0, 1], [0, 2], [1, 2], [2, 0], [3, 2]];
export const MSR_D = 0.85;
export const MSR_PR = (() => {
  const N = 4, out = [0, 0, 0, 0];
  for (const [a] of MSR_PR_EDGES) out[a]++;
  let p = [0.25, 0.25, 0.25, 0.25];
  const hist = [p];
  for (let k = 0; k < 40; k++) {
    const q = new Array(N).fill((1 - MSR_D) / N);
    for (const [a, b] of MSR_PR_EDGES) q[b] += (MSR_D * p[a]) / out[a];
    p = q; hist.push(p);
  }
  return hist;
})();

/** 5 results shown in a fixed order; P(examine rank k) = 1/k; P(click | examined) = relevance */
export const MSR_REL = [0.2, 0.3, 0.1, 0.7, 0.4];
export const MSR_EXAM = [1, 1 / 2, 1 / 3, 1 / 4, 1 / 5];
export const MSR_CLICKS = (() => {
  const r = msrRng(42), n = 20000, clicks = [0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) if (r() < MSR_EXAM[k] && r() < MSR_REL[k]) clicks[k]++;
  return { n, ctr: clicks.map((c) => c / n), ips: clicks.map((c, k) => c / MSR_EXAM[k] / n) };
})();
