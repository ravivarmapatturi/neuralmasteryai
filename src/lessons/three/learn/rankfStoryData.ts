/**
 * Ranking-fundamentals story data: one query, ten made-up documents, one ranked list worked by hand for every metric.
 * Everything is computed here (exact, or a seeded run labelled as such). No browser imports, so a script can run it.
 * Made-up inputs (labelled in the lesson): cheap scores, model scores, relevance labels, click-if-seen probabilities, A/B counts.
 */
export const QUERY = 'cheap noise cancelling headphones';
export const K_CAND = 8;
export const BOOST = 0.5;
export const rd = (v: number, d = 3) => Number(v.toFixed(d));
export const n2 = (v: number) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace('-', '−');
export const n3 = (v: number) => (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3).replace('-', '−');
export const n4 = (v: number) => (Math.abs(v) < 0.00005 ? 0 : v).toFixed(4).replace('-', '−');
export const nz = (v: number, d = 4) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d).replace(/0+$/, '').replace(/\.$/, '').replace('-', '−');
export function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- 1. the ten documents ---------- */
export type Doc = { id: string; cheap: number; model: number | null; label: number };
export const DOCS: Doc[] = [
  { id: 'd1', cheap: 7.9, model: 1.2, label: 2 }, { id: 'd2', cheap: 7.5, model: 0.9, label: 1 }, { id: 'd3', cheap: 8.7, model: 2.4, label: 3 },
  { id: 'd4', cheap: 6.8, model: 0.5, label: 2 }, { id: 'd5', cheap: 9.1, model: 2.1, label: 0 }, { id: 'd6', cheap: 6.1, model: 0.2, label: 0 },
  { id: 'd7', cheap: 8.2, model: 1.5, label: 0 }, { id: 'd8', cheap: 7.0, model: 0.7, label: 0 }, { id: 'd9', cheap: 5.9, model: null, label: 1 },
  { id: 'd10', cheap: 5.0, model: null, label: 0 },
];
export const byId = (id: string) => DOCS.find((d) => d.id === id)!;
export const CHEAP_ORDER = [...DOCS].sort((a, b) => b.cheap - a.cheap);
export const CANDS = CHEAP_ORDER.slice(0, K_CAND);
export const CUT = CHEAP_ORDER.slice(K_CAND);
export const SCORED = [...CANDS].sort((a, b) => b.model! - a.model!);
export const FRESH = 'd5';
export const FINAL_SCORE = (d: Doc) => d.model! + (d.id === FRESH ? BOOST : 0);
export const RANKED = [...CANDS].sort((a, b) => FINAL_SCORE(b) - FINAL_SCORE(a));
export const LAB = RANKED.map((d) => d.label);
export const BIN = LAB.map((l) => (l >= 1 ? 1 : 0));
export const N = RANKED.length;
export const TOTAL_REL = DOCS.filter((d) => d.label >= 1).length;

/* ---------- 2. PageRank, 4 pages ---------- */
export const PR_EDGES: [number, number][] = [[0, 1], [0, 2], [1, 2], [2, 0], [3, 2]];
export const PR_D = 0.85;
export const PR = (() => {
  const out = [0, 0, 0, 0];
  for (const [a] of PR_EDGES) out[a]++;
  let p = [0.25, 0.25, 0.25, 0.25];
  const hist = [p];
  for (let k = 0; k < 60; k++) {
    const q = new Array(4).fill((1 - PR_D) / 4);
    for (const [a, b] of PR_EDGES) q[b] += (PR_D * p[a]) / out[a];
    p = q; hist.push(p);
  }
  return { out, hist, final: p, c1: hist[1][2], inC: [0, 1, 3].map((a) => ({ a, share: hist[0][a] / out[a] })) };
})();

/* ---------- 4. precision and recall at k ---------- */
export const P_AT = BIN.map((_, i) => BIN.slice(0, i + 1).reduce((a, b) => a + b, 0) / (i + 1));
export const R_AT = BIN.map((_, i) => BIN.slice(0, i + 1).reduce((a, b) => a + b, 0) / TOTAL_REL);
export const HITS = BIN.map((_, i) => BIN.slice(0, i + 1).reduce((a, b) => a + b, 0));

/* ---------- 5. reciprocal rank ---------- */
export const FIRST = BIN.indexOf(1) + 1;
export const RR = 1 / FIRST;
/** first-relevant ranks of three queries: this one and two made-up ones */
export const RR_QUERIES = [{ q: QUERY, first: FIRST }, { q: 'usb c charger', first: 1 }, { q: 'bluetooth speaker waterproof', first: 3 }].map((o) => ({ ...o, rr: 1 / o.first }));
export const MRR = RR_QUERIES.reduce((a, o) => a + o.rr, 0) / RR_QUERIES.length;

/* ---------- 6. average precision ---------- */
export const AP_RANKS = BIN.map((b, i) => (b ? i + 1 : 0)).filter((r) => r > 0);
export const AP_TERMS = AP_RANKS.map((r) => P_AT[r - 1]);
export const AP_SUM = AP_TERMS.reduce((a, b) => a + b, 0);
export const AP = AP_SUM / TOTAL_REL;
export const AP_SEEN = AP_SUM / AP_RANKS.length;
/** AP of the other two queries (made up, same total) to make a MAP */
export const apOf = (ranks: number[], total: number) => ranks.reduce((a, r, i) => a + (i + 1) / r, 0) / total;
export const Q2_RANKS = [1, 2, 3], Q3_RANKS = [3, 5];
export const MAP_Q = [AP, apOf(Q2_RANKS, 3), apOf(Q3_RANKS, 2)];
export const MAP = MAP_Q.reduce((a, b) => a + b, 0) / MAP_Q.length;

/* ---------- 7. DCG and NDCG ---------- */
export const gain = (l: number) => 2 ** l - 1;
export const disc = (i: number) => Math.log2(i + 1);
export const GAINS = LAB.map(gain);
export const DCG_T = GAINS.map((g, i) => g / disc(i + 1));
export const DCG = DCG_T.reduce((a, b) => a + b, 0);
export const IDEAL_LAB = DOCS.map((d) => d.label).sort((a, b) => b - a).slice(0, N);
export const IDEAL_T = IDEAL_LAB.map((l, i) => gain(l) / disc(i + 1));
export const IDCG = IDEAL_T.reduce((a, b) => a + b, 0);
export const NDCG = DCG / IDCG;
export const DCG_AT = (k: number) => DCG_T.slice(0, k).reduce((a, b) => a + b, 0);
export const IDCG_AT = (k: number) => IDEAL_T.slice(0, k).reduce((a, b) => a + b, 0);
/** linear gains, for contrast */
export const DCG_LIN = LAB.reduce((a, l, i) => a + l / disc(i + 1), 0);

/* ---------- 8. three loss families on the same list ---------- */
export const S_MODEL = SCORED.map((d) => d.model!);
export const Y_MODEL = SCORED.map((d) => d.label);
export const PW_SQ = S_MODEL.map((s, i) => (s - Y_MODEL[i]) ** 2);
export const PW_MSE = PW_SQ.reduce((a, b) => a + b, 0) / PW_SQ.length;
export const softplus = (x: number) => Math.log(1 + Math.exp(x));
/** the pair (d1 label 2) over (d7 label 0): indices in SCORED */
export const PAIR = { hi: SCORED.findIndex((d) => d.id === 'd1'), lo: SCORED.findIndex((d) => d.id === 'd7') };
export const PAIR_DIFF = S_MODEL[PAIR.hi] - S_MODEL[PAIR.lo];
export const PAIR_LOSS = softplus(-PAIR_DIFF);
export const PAIRS_ALL = (() => {
  let total = 0, wrong = 0;
  for (let i = 0; i < Y_MODEL.length; i++) for (let j = 0; j < Y_MODEL.length; j++) if (Y_MODEL[i] > Y_MODEL[j]) { total++; if (S_MODEL[i] <= S_MODEL[j]) wrong++; }
  return { total, wrong };
})();
export const SM = (() => { const e = S_MODEL.map(Math.exp), z = e.reduce((a, b) => a + b, 0); return e.map((v) => v / z); })();
export const PY = Y_MODEL.map((y) => y / Y_MODEL.reduce((a, b) => a + b, 0));
export const LIST_TERMS = PY.map((p, i) => (p > 0 ? -p * Math.log(SM[i]) : 0));
export const LIST_CE = LIST_TERMS.reduce((a, b) => a + b, 0);

/* ---------- 9-10. position bias, click models ---------- */
export const P_REL = [0.2, 0.3, 0.1, 0.7, 0.4];
export const EXAM = P_REL.map((_, k) => 1 / (k + 1));
export const CTR_EXACT = P_REL.map((p, k) => EXAM[k] * p);
export const SIM = (() => {
  const r = rng(42), n = 20000, clicks = [0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) if (r() < EXAM[k] && r() < P_REL[k]) clicks[k]++;
  return { n, clicks, ctr: clicks.map((c) => c / n), ips: clicks.map((c, k) => c / EXAM[k] / n) };
})();
export const BEST_K = P_REL.indexOf(Math.max(...P_REL));
export const CTR_BEST_K = CTR_EXACT.indexOf(Math.max(...CTR_EXACT));
export const CASCADE = (() => { const e = [1]; for (let k = 1; k < P_REL.length; k++) e.push(e[k - 1] * (1 - P_REL[k - 1])); return e; })();

/* ---------- 11. A/B test ---------- */
export const AB = (() => {
  const n = 20000, cA = 2000, cB = 2100, pA = cA / n, pB = cB / n, pool = (cA + cB) / (2 * n);
  const se = Math.sqrt(pool * (1 - pool) * (2 / n)), z = (pB - pA) / se;
  const erf = (x: number) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
  const cdf = (v: number) => 0.5 * (1 + erf(v / Math.SQRT2));
  const seU = Math.sqrt((pA * (1 - pA)) / n + (pB * (1 - pB)) / n);
  const need = Math.ceil((16 * pA * (1 - pA)) / (pB - pA) ** 2);
  return { n, cA, cB, pA, pB, pool, se, z, p: 2 * (1 - cdf(Math.abs(z))), lo: pB - pA - 1.96 * seU, hi: pB - pA + 1.96 * seU, need };
})();

/* ---------- 12. team-draft interleaving ---------- */
export const LIST_A = ['d5', 'd3', 'd7', 'd1'];
export const LIST_B = ['d3', 'd1', 'd5', 'd2'];
/** coin: which team goes first in each round (fixed here so it can be followed by hand) */
export const COIN: ('A' | 'B')[] = ['A', 'B'];
export const TDI = (() => {
  const out: { id: string; team: 'A' | 'B' }[] = [], used = new Set<string>();
  const pick = (L: string[], team: 'A' | 'B') => { const id = L.find((x) => !used.has(x)); if (id) { used.add(id); out.push({ id, team }); } };
  for (const first of COIN) { if (first === 'A') { pick(LIST_A, 'A'); pick(LIST_B, 'B'); } else { pick(LIST_B, 'B'); pick(LIST_A, 'A'); } }
  const clicked = ['d3', 'd1'];
  const credit = { A: 0, B: 0 };
  for (const c of clicked) credit[out.find((o) => o.id === c)!.team]++;
  return { out, clicked, credit };
})();
/** five sessions: the first is the one above, the other four are made up */
export const SESSIONS: { A: number; B: number }[] = [TDI.credit, { A: 1, B: 1 }, { A: 0, B: 1 }, { A: 2, B: 0 }, { A: 0, B: 3 }];
export const SESS_WIN = { A: SESSIONS.filter((s) => s.A > s.B).length, B: SESSIONS.filter((s) => s.B > s.A).length, tie: SESSIONS.filter((s) => s.A === s.B).length };
