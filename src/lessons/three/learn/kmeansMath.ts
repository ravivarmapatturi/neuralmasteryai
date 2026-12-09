import { blobs, d2, dist, kmeans, kppInit, lloyd, silhouette, type P2 } from './ml2Common';

export const KD = blobs([[-2.2, 0.8], [2.0, 1.0], [0, -1.4]], [0.5, 0.5, 0.5], 20, 21);
/** A bad start: all three centres in the top-left blob region. */
export const BAD_INIT: P2[] = [[-2.5, 1.0], [-1.9, 0.6], [1.0, -0.2]];
export const RUN_BAD = lloyd(KD.X, BAD_INIT, 30);
export const RUN_PP = lloyd(KD.X, kppInit(KD.X, 3, 3), 30);

/** Inertia and silhouette for k = 1..6 (best of 10 restarts). */
export const ELBOW = [1, 2, 3, 4, 5, 6].map((k) => { const r = kmeans(KD.X, k, 1); return { k, inertia: r.inertia, sil: k > 1 ? silhouette(KD.X, r.lab) : 0 }; });

/** Agglomerative clustering on 10 points; returns merges (a, b, height, new id). */
export const HP: P2[] = [[-3, 0.2], [-2.6, -0.3], [-2.2, 0.4], [-0.6, 0.1], [-0.2, -0.4], [0.3, 0.2], [0.8, -0.2], [2.4, 0.3], [2.8, -0.2], [3.3, 0.4]];
export type Merge = { a: number; b: number; h: number; id: number; members: number[] };
export function agglo(X: P2[], link: 'single' | 'complete' | 'ward'): Merge[] {
  let cl = X.map((_, i) => ({ id: i, m: [i] }));
  const out: Merge[] = []; let next = X.length;
  const cd = (A: number[], B: number[]) => {
    if (link === 'ward') {
      const cen = (M: number[]): P2 => [M.reduce((s, i) => s + X[i][0], 0) / M.length, M.reduce((s, i) => s + X[i][1], 0) / M.length];
      return Math.sqrt(((2 * A.length * B.length) / (A.length + B.length)) * d2(cen(A), cen(B)));
    }
    const ds = A.flatMap((i) => B.map((j) => dist(X[i], X[j])));
    return link === 'single' ? Math.min(...ds) : Math.max(...ds);
  };
  while (cl.length > 1) {
    let bi = 0, bj = 1, bh = Infinity;
    for (let i = 0; i < cl.length; i++) for (let j = i + 1; j < cl.length; j++) { const h = cd(cl[i].m, cl[j].m); if (h < bh) { bh = h; bi = i; bj = j; } }
    const m = [...cl[bi].m, ...cl[bj].m];
    out.push({ a: cl[bi].id, b: cl[bj].id, h: bh, id: next, members: m });
    cl = cl.filter((_, k) => k !== bi && k !== bj); cl.push({ id: next++, m });
  }
  return out;
}
export const TREES = { single: agglo(HP, 'single'), complete: agglo(HP, 'complete'), ward: agglo(HP, 'ward') };
