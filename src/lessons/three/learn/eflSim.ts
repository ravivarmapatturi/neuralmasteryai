/** Pure simulators for the exploration and feedback-loops lesson, shared by scripts/gen-efl-runs.ts (the baked runs) and eflStoryData.ts. */
import { rng } from './bandSim.ts';

/** 20 items with made-up true click rates (typed in, hidden from the ranker); item 3 (index) is the best at 0.14 */
export const Q = [0.04, 0.09, 0.06, 0.14, 0.03, 0.11, 0.05, 0.08, 0.02, 0.12, 0.07, 0.10, 0.03, 0.05, 0.13, 0.04, 0.06, 0.09, 0.02, 0.08];
export const M = Q.length;
export const BEST = Q.indexOf(Math.max(...Q));
/** chance a user looks at slot 1, 2, 3 of the list (made up) */
export const EXAM = [1.0, 0.6, 0.35];
export const K = EXAM.length;
export const REQ = 100, ROUNDS = 100, HIST = 20;
export type Pol = 'pop' | 'ctr' | 'slot' | 'ctrslot';
const USES_CTR = (p: Pol) => p === 'ctr' || p === 'ctrslot', RANDOM_SLOT = (p: Pol) => p === 'slot' || p === 'ctrslot';

export function gini(x: number[]) {
  const s = [...x].sort((a, b) => a - b), n = s.length, tot = s.reduce((a, b) => a + b, 0);
  if (tot === 0) return 0;
  return s.reduce((acc, v, i) => acc + (2 * (i + 1) - n - 1) * v, 0) / (n * tot);
}

export type Run = { gini: number[]; shareBest: number[]; bestInTop: number[]; ctr: number[]; cov: number; finalImp: number[]; finalClicks: number[] };
/** one seeded run: each round the ranker is rebuilt from all logged clicks, then REQ requests are served with the same list (random slot 3 for 'slot') */
export function play(p: Pol, seed: number): Run {
  const r = rng(seed);
  const clicks = Q.map((q) => { let c = 0; for (let k = 0; k < HIST; k++) if (r() < q) c++; return c; });
  const imp = new Array(M).fill(HIST), loopImp = new Array(M).fill(0), loopClk = new Array(M).fill(0);
  const out: Run = { gini: [], shareBest: [], bestInTop: [], ctr: [], cov: 0, finalImp: [], finalClicks: [] };
  for (let t = 0; t < ROUNDS; t++) {
    const score = clicks.map((c, i) => (USES_CTR(p) ? (c + 1) / (imp[i] + 20) : c) + r() * 1e-6);
    const order = [...Array(M).keys()].sort((a, b) => score[b] - score[a]);
    const top = order.slice(0, RANDOM_SLOT(p) ? 2 : K);
    let tc = 0;
    for (let u = 0; u < REQ; u++) {
      const list = [...top];
      if (RANDOM_SLOT(p)) { let x = Math.floor(r() * M); while (top.includes(x)) x = Math.floor(r() * M); list.push(x); }
      list.forEach((it, s) => { imp[it]++; loopImp[it]++; if (r() < EXAM[s] * Q[it]) { clicks[it]++; loopClk[it]++; tc++; } });
    }
    out.ctr.push(tc / REQ);
    out.gini.push(gini(loopImp));
    out.shareBest.push(loopImp[BEST] / (REQ * K * (t + 1)));
    out.bestInTop.push(order.slice(0, 2).includes(BEST) ? 1 : 0);
  }
  out.cov = loopImp.filter((v) => v > 0).length;
  out.finalImp = loopImp; out.finalClicks = loopClk;
  return out;
}

/* ---------- off-policy estimator study ---------- */
export const ACT = ['A', 'B', 'C'];
/** made-up true click rates of the three items in the logged-data example, the logging policy and the new policy under test */
export const TRUE3 = [0.25, 0.30, 0.35];
export const P_LOG = [0.6, 0.3, 0.1];
export const P_NEW = [0.2, 0.3, 0.5];
export const CLIP = 3;
export const estimate = (rows: { a: number; c: number }[], clip = Infinity) => {
  let num = 0, numC = 0, den = 0;
  for (const { a, c } of rows) { const w = P_NEW[a] / P_LOG[a]; num += w * c; numC += Math.min(w, clip) * c; den += w; }
  return { ips: num / rows.length, clipped: numC / rows.length, snips: num / den };
};
export function draw(n: number, seed: number) {
  const r = rng(seed), rows: { a: number; c: number }[] = [];
  for (let i = 0; i < n; i++) { const u = r(); const a = u < P_LOG[0] ? 0 : u < P_LOG[0] + P_LOG[1] ? 1 : 2; rows.push({ a, c: r() < TRUE3[a] ? 1 : 0 }); }
  return rows;
}
