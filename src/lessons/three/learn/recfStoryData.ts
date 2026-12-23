/**
 * Every number in the Recommendation Foundations lesson. One tiny made-up matrix: 5 users x 6 items, ratings 1 to 5, ten blank cells.
 * All arithmetic is computed here. Typed in by hand and labelled where shown: the ratings, the three-number item feature vectors,
 * the ten hidden "true" ratings of the blank cells (used only to grade the recommenders), the made-up new user and new item,
 * and the made-up blend weight and diversity weight of the pipeline step.
 */
import { f2, f3, rh } from './bm25sStoryData';
export { f2, f3, rh };

export const USERS = ['Ana', 'Ben', 'Cy', 'Dee', 'Eli'];
export const ITEMS = ['I1', 'I2', 'I3', 'I4', 'I5', 'I6'];
export const INAME = ['Star Run', 'Moon Base', 'Heart Lane', 'City Chase', 'Love Orbit', 'Quiet Lake'];
/** ratings, 0 = blank (made up) */
export const R: number[][] = [
  [5, 4, 1, 0, 0, 2],
  [4, 5, 0, 2, 4, 1],
  [0, 1, 5, 4, 2, 0],
  [5, 0, 2, 0, 5, 1],
  [2, 0, 4, 5, 0, 5],
];
/** the rating each user would give each blank cell (made up, hidden from the recommenders, used only to grade them) */
export const TRUTH: Record<string, number> = { '0,3': 2, '0,4': 5, '1,2': 1, '2,0': 1, '2,5': 4, '3,1': 4, '3,3': 1, '4,1': 1, '4,4': 2 };
export const NU = USERS.length, NI = ITEMS.length;
export const FDIM = ['action', 'romance', 'scifi'];
/** item feature vectors (made up) */
export const FEAT: number[][] = [[1, 0, 1], [0, 0, 1], [1, 1, 0], [1, 0, 0], [0, 1, 1], [0, 1, 0]];
export const known = (u: number) => ITEMS.map((_, i) => i).filter((i) => R[u][i] > 0);
export const blanks = (u: number) => ITEMS.map((_, i) => i).filter((i) => R[u][i] === 0);
export const KNOWN = R.flat().filter((v) => v > 0).length;
export const BLANK = NU * NI - KNOWN;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const norm = (a: number[]) => Math.sqrt(sum(a.map((v) => v * v)));
export const cosv = (a: number[], b: number[]) => sum(a.map((v, i) => v * b[i])) / (norm(a) * norm(b));
export const umean = (u: number) => sum(known(u).map((i) => R[u][i])) / known(u).length;
export const UMEAN = USERS.map((_, u) => umean(u));

/* ================= implicit view ================= */
/** implicit view of Ana: she opened I1, I2, I3, I6, so those become 1; blanks stay unknown (derived from the matrix) */
export const IMPL = R.map((r) => r.map((v) => (v > 0 ? 1 : 0)));

/* ================= popularity baseline ================= */
export const ICNT = ITEMS.map((_, i) => R.filter((r) => r[i] > 0).length);
export const IMEAN = ITEMS.map((_, i) => sum(R.map((r) => r[i]).filter((v) => v > 0)) / ICNT[i]);
export const ISUM = ITEMS.map((_, i) => sum(R.map((r) => r[i])));
const pickBest = (cands: number[], sc: (i: number) => number) => [...cands].sort((a, b) => (Math.abs(sc(a) - sc(b)) < 1e-9 ? a - b : sc(b) - sc(a)));
export const POP_RANK = (u: number) => pickBest(blanks(u), (i) => IMEAN[i]);
export const POP_PICK = USERS.map((_, u) => POP_RANK(u)[0]);

/* ================= content-based ================= */
export const PROF_SUM = (u: number) => FDIM.map((_, d) => sum(known(u).map((i) => R[u][i] * FEAT[i][d])));
export const PROF_DEN = (u: number) => sum(known(u).map((i) => R[u][i]));
export const PROF = (u: number) => PROF_SUM(u).map((v) => v / PROF_DEN(u));
export const CONTENT = (u: number, i: number) => cosv(PROF(u), FEAT[i]);
export const CON_RANK = (u: number) => pickBest(blanks(u), (i) => CONTENT(u, i));
export const CON_PICK = USERS.map((_, u) => CON_RANK(u)[0]);
export const ANA_PROF_ROWS = known(0).map((i) => ({ i, r: R[0][i], v: FEAT[i], w: FEAT[i].map((x) => R[0][i] * x) }));
export const ANA_PN = norm(PROF(0));

/* ================= user-based CF ================= */
export function UDET(u: number, v: number) {
  const co = ITEMS.map((_, i) => i).filter((i) => R[u][i] > 0 && R[v][i] > 0);
  const cu = co.map((i) => R[u][i] - UMEAN[u]), cv = co.map((i) => R[v][i] - UMEAN[v]);
  const dot = sum(cu.map((x, k) => x * cv[k])), nu = norm(cu), nv = norm(cv);
  return { co, cu, cv, dot, nu, nv, sim: nu * nv > 0 ? dot / (nu * nv) : NaN };
}
export const USIM = USERS.map((_, u) => USERS.map((_v, v) => (u === v ? 1 : UDET(u, v).sim)));
export function UPRED(u: number, i: number) {
  const parts = USERS.map((_, v) => v).filter((v) => v !== u && R[v][i] > 0 && !Number.isNaN(USIM[u][v])).map((v) => {
    const dev = R[v][i] - UMEAN[v];
    return { v, sim: USIM[u][v], r: R[v][i], mean: UMEAN[v], dev, contrib: USIM[u][v] * dev };
  });
  const num = sum(parts.map((p) => p.contrib)), den = sum(parts.map((p) => Math.abs(p.sim)));
  return { parts, num, den, adj: num / den, pred: UMEAN[u] + num / den };
}
export const UCF = (u: number, i: number) => UPRED(u, i).pred;
export const UCF_RANK = (u: number) => pickBest(blanks(u), (i) => UCF(u, i));
export const UCF_PICK = USERS.map((_, u) => UCF_RANK(u)[0]);

/* ================= item-based CF (adjusted cosine) ================= */
export function IDET(i: number, j: number) {
  const co = USERS.map((_, u) => u).filter((u) => R[u][i] > 0 && R[u][j] > 0);
  const ci = co.map((u) => R[u][i] - UMEAN[u]), cj = co.map((u) => R[u][j] - UMEAN[u]);
  const dot = sum(ci.map((x, k) => x * cj[k])), ni = norm(ci), nj = norm(cj);
  return { co, ci, cj, dot, ni, nj, sim: ni * nj > 0 ? dot / (ni * nj) : NaN };
}
export const ISIM = ITEMS.map((_, i) => ITEMS.map((_j, j) => (i === j ? 1 : IDET(i, j).sim)));
export function IPRED(u: number, i: number) {
  const parts = known(u).filter((j) => ISIM[i][j] > 0).map((j) => ({ j, sim: ISIM[i][j], r: R[u][j], contrib: ISIM[i][j] * R[u][j] }));
  const num = sum(parts.map((p) => p.contrib)), den = sum(parts.map((p) => p.sim));
  return { parts, num, den, pred: parts.length ? num / den : UMEAN[u] };
}
export const ICF = (u: number, i: number) => IPRED(u, i).pred;
export const ICF_RANK = (u: number) => pickBest(blanks(u), (i) => ICF(u, i));
export const ICF_PICK = USERS.map((_, u) => ICF_RANK(u)[0]);

/* ================= sparsity ================= */
/** how many items each pair of users both rated */
export const COUNT_CO = USERS.map((_, u) => USERS.map((_v, v) => (u === v ? known(u).length : UDET(u, v).co.length)));
export const PAIRS = (NU * (NU - 1)) / 2;
export const PAIRS_OK = USERS.flatMap((_, u) => USERS.map((_v, v) => [u, v])).filter(([u, v]) => u < v && COUNT_CO[u][v] >= 2).length;
/** the same matrix with every user's two lowest ratings removed (derived), to show how quickly the overlap goes */
export const R_SPARSE = R.map((r) => {
  const ks = r.map((v, i) => [v, i]).filter(([v]) => v > 0).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 2).map(([, i]) => i);
  return r.map((v, i) => (ks.includes(i) ? v : 0));
});
export const COUNT_CO_SPARSE = USERS.map((_, u) => USERS.map((_v, v) => ITEMS.filter((_i, i) => R_SPARSE[u][i] > 0 && R_SPARSE[v][i] > 0).length));
export const PAIRS_OK_SPARSE = USERS.flatMap((_, u) => USERS.map((_v, v) => [u, v])).filter(([u, v]) => u < v && COUNT_CO_SPARSE[u][v] >= 2).length;

/* ================= cold start ================= */
/** a brand-new item (made up): action + scifi, nobody has rated it */
export const NEW_FEAT = [1, 0, 1];
export const NEW_RATERS = 0;
export const NEW_CONTENT = cosv(PROF(0), NEW_FEAT);
export const POP_TOP = ITEMS.map((_, i) => i).sort((a, b) => IMEAN[b] - IMEAN[a] || a - b)[0];

/* ================= pipeline: candidate generation -> ranking -> re-ranking, for Ana ================= */
/** blend weight of the ranking stage and diversity weight of the re-ranking stage (made up) */
export const W_CF = 0.5, LAMBDA = 0.8;
/** candidate generation: items Ana has not rated that are close to something she rated 4 or 5, plus the new item (feature match) */
export const LIKED = known(0).filter((i) => R[0][i] >= 4);
export const NEWI = 6; // index of the new item I7 in the pipeline lists
const featOf = (i: number) => (i === NEWI ? NEW_FEAT : FEAT[i]);
export const CAND = [4, 3, NEWI]; // I5, I4 from the matrix, I7 new
export const CAND_SRC = ['neighbours of I1 and I2', 'popular with Ben, Cy, Eli', 'new: content match only'];
export const CF_SCORE = (i: number) => (i === NEWI ? UMEAN[0] : ICF(0, i));
export const CF_NOTE = (i: number) => (i === NEWI ? 'no ratings, use her mean' : 'item-based prediction');
export const CON_SCORE = (i: number) => cosv(PROF(0), featOf(i));
export const BLEND = (i: number) => W_CF * (CF_SCORE(i) / 5) + (1 - W_CF) * CON_SCORE(i);
export const RANKED = [...CAND].sort((a, b) => BLEND(b) - BLEND(a));
export const SIMF = (a: number, b: number) => cosv(featOf(a), featOf(b));
/** greedy re-ranking: score - LAMBDA * (largest feature similarity to what is already in the list) */
export function RERANK() {
  const chosen: number[] = [], log: { pick: number; rows: { i: number; base: number; pen: number; adj: number }[] }[] = [];
  const left = [...RANKED];
  while (left.length) {
    const rows = left.map((i) => { const pen = chosen.length ? LAMBDA * Math.max(...chosen.map((c) => SIMF(i, c))) : 0; return { i, base: BLEND(i), pen, adj: BLEND(i) - pen }; });
    const best = [...rows].sort((a, b) => b.adj - a.adj)[0];
    log.push({ pick: best.i, rows });
    chosen.push(best.i); left.splice(left.indexOf(best.i), 1);
  }
  return { chosen, log };
}
export const RERANKED = RERANK();

/* ================= evaluation ================= */
export const REL = (u: number, i: number) => (TRUTH[`${u},${i}`] ?? 0) >= 4;
export type Meth = 'pop' | 'con' | 'user' | 'item';
export const METHS: Meth[] = ['pop', 'con', 'user', 'item'];
export const MNAME: Record<Meth, string> = { pop: 'average rating', con: 'content', user: 'user-user CF', item: 'item-item CF' };
export const MCOL: Record<Meth, string> = { pop: '#64748b', con: '#7c3aed', user: '#2563eb', item: '#ea580c' };
export const RANKS: Record<Meth, (u: number) => number[]> = { pop: POP_RANK, con: CON_RANK, user: UCF_RANK, item: ICF_RANK };
export const topk = (m: Meth, u: number, k: number) => RANKS[m](u).slice(0, k);
export const nRel = (u: number) => blanks(u).filter((i) => REL(u, i)).length;
export const hits = (m: Meth, u: number, k: number) => topk(m, u, k).filter((i) => REL(u, i)).length;
export const PREC = (m: Meth, k: number) => sum(USERS.map((_, u) => hits(m, u, k))) / sum(USERS.map((_, u) => topk(m, u, k).length));
const withRel = USERS.map((_, u) => u).filter((u) => nRel(u) > 0);
export const REC_USERS = withRel;
export const RECALL = (m: Meth, k: number) => sum(withRel.map((u) => hits(m, u, k) / nRel(u))) / withRel.length;
export const COVER = (m: Meth, k: number) => new Set(USERS.flatMap((_, u) => topk(m, u, k))).size / NI;
export const SHARE = ITEMS.map((_, i) => ICNT[i] / NU);
export const NOVEL = (m: Meth, k: number) => { const l = USERS.flatMap((_, u) => topk(m, u, k)); return sum(l.map((i) => -Math.log2(SHARE[i]))) / l.length; };
