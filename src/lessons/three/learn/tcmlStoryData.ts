/**
 * Training classical ML models: story data. Everything is arithmetic on two tiny tables written out below, or read from a seeded script (tcmlRuns.json, from scripts/gen-tcml-runs.ts); no browser imports.
 * ASSUMED (chosen for the example, labelled in the lesson): the 12-row table of step 1 (4 customers x 3 months, their amounts and labels), the 20 amounts and 4 positives of the table in steps 2-5 and 7,
 * the seeds 1 and 2 used for the small shuffles, the 16-byte node layout of step 11, the 20-round patience, the 300-round ceiling, the 24-configuration search space and the 4 customer-grouped folds.
 * COMPUTED: every mean, spread, threshold, fold accuracy, weight, loss, fold membership and byte count below, and every AUC, log loss, round count and node count read from tcmlRuns.json (seeded).
 * The big world is made up: 600 customers x 10 months, 6 features, a hidden customer effect, one customer-constant "fingerprint" feature; 360 / 120 / 120 customers for train / validation / test.
 */
import RUNS from './tcmlRuns.json';

export const R = RUNS;
export const nz = (v: number, d = 2) => {
  const t = (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d);
  return (t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t).replace('-', '−');
};
export const c = (v: number) => Math.round(v).toLocaleString('en-US');
export const pc = (v: number, d = 1) => `${nz(v * 100, d)}%`;
const rng = (seed: number) => { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Fisher–Yates shuffle, seeded */
export function shuffled<T>(a: readonly T[], seed: number): T[] { const u = rng(seed), b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
/** the same shuffle, with every draw written down */
export function fyTrace(n: number, seed: number) {
  const u = rng(seed), b = Array.from({ length: n }, (_, i) => i), steps: { i: number; u: number; j: number; after: number[] }[] = [];
  for (let i = n - 1; i > 0; i--) { const x = u(), j = Math.floor(x * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; steps.push({ i, u: x, j, after: [...b] }); }
  return { steps, out: b };
}
export const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
export const sdp = (a: number[]) => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length); };

/* ---------- 1. the 12-row table and three splits ---------- */
export const CUST = ['A', 'B', 'C', 'D'];
export const MON = ['Jan', 'Feb', 'Mar'];
const LAB: Record<string, number[]> = { A: [0, 0, 0], B: [1, 1, 1], C: [0, 0, 0], D: [1, 1, 0] };
const AMT1: Record<string, number[]> = { A: [20, 24, 22], B: [61, 66, 70], C: [35, 38, 33], D: [58, 63, 40] };
export type T1Row = { i: number; c: string; m: number; amt: number; y: number };
export const T1: T1Row[] = [0, 1, 2].flatMap((m) => CUST.map((cu) => ({ c: cu, m, amt: AMT1[cu][m], y: LAB[cu][m] }))).map((r, i) => ({ ...r, i }));
/** "knows only the customer": majority label of the same customer in training, else the majority of training (a tie counts as 0) */
export const memo = (tr: T1Row[], r: T1Row) => {
  const base = tr.reduce((a, t) => a + t.y, 0) * 2 > tr.length ? 1 : 0, same = tr.filter((t) => t.c === r.c);
  if (!same.length) return base;
  const k = same.reduce((a, t) => a + t.y, 0);
  return k * 2 > same.length ? 1 : k * 2 === same.length ? base : 0;
};
const SPLIT_SEED = 1;
const ord1 = shuffled(T1.map((_, i) => i), SPLIT_SEED);
const cOrd = shuffled([0, 1, 2, 3], SPLIT_SEED);
export const HELD = CUST[cOrd[0]];
const mk = (tr: T1Row[], te: T1Row[]) => { const seen = te.filter((r) => tr.some((t) => t.c === r.c)).length, hit = te.filter((r) => memo(tr, r) === r.y).length; return { tr, te, seen, hit, acc: hit / te.length, base: tr.reduce((a, t) => a + t.y, 0) * 2 > tr.length ? 1 : 0 }; };
export const SP1 = {
  random: mk(ord1.slice(0, 8).sort((a, b) => a - b).map((i) => T1[i]), ord1.slice(8).sort((a, b) => a - b).map((i) => T1[i])),
  group: mk(T1.filter((r) => r.c !== HELD), T1.filter((r) => r.c === HELD)),
  time: mk(T1.filter((r) => r.m < 2), T1.filter((r) => r.m === 2)),
};
export const rowName = (r: T1Row) => `${r.c}-${MON[r.m]}`;
export const SPLIT = R.split;

/* ---------- 2. the 20-row table: amounts in time order, 4 positives ---------- */
export const X20 = [28, 32, 30, 41, 36, 38, 44, 40, 47, 49, 51, 55, 58, 62, 60, 66, 72, 81, 90, 85];
const POS20 = new Set([13, 16, 17, 18]);
export const Y20 = X20.map((_, i) => (POS20.has(i) ? 1 : 0));
export const N20 = X20.length, NPOS20 = Y20.reduce((a, b) => a + b, 0), NNEG20 = N20 - NPOS20;
const TRN = 16;
export const SC = (() => {
  const tr = X20.slice(0, TRN), te = X20.slice(TRN);
  const m1 = mean(tr), s1 = sdp(tr), m2 = mean(X20), s2 = sdp(X20);
  return { sumTr: tr.reduce((a, b) => a + b, 0), m1, s1, m2, s2, te, z1: te.map((v) => (v - m1) / s1), z2: te.map((v) => (v - m2) / s2), ssTr: tr.reduce((a, v) => a + (v - m1) ** 2, 0) };
})();
export const SCALER = R.scaler;

/* ---------- 3-4. folds of the 20-row table, scored by a midpoint threshold ---------- */
export type FoldRes = { idx: number[]; nPos: number; mP: number; mN: number; thr: number; hit: number; posHit: number; acc: number; trainN: number; posTrain: number };
function scoreFold(folds: number[][], k: number): FoldRes {
  const val = folds[k], tr = folds.flatMap((f, j) => (j === k ? [] : f));
  const px = tr.filter((i) => Y20[i] === 1).map((i) => X20[i]), nx = tr.filter((i) => Y20[i] === 0).map((i) => X20[i]);
  const mP = mean(px), mN = mean(nx), thr = (mP + mN) / 2;
  const hit = val.filter((i) => (X20[i] > thr ? 1 : 0) === Y20[i]).length;
  const posHit = val.filter((i) => Y20[i] === 1 && X20[i] > thr).length;
  return { idx: val, posHit, nPos: val.filter((i) => Y20[i] === 1).length, mP, mN, thr, hit, acc: hit / val.length, trainN: tr.length, posTrain: px.length };
}
const FOLD_SEED = 1;
export const KF = 4;
export const RFOLDS = (() => { const o = shuffled(X20.map((_, i) => i), FOLD_SEED); return [0, 1, 2, 3].map((k) => o.slice(5 * k, 5 * k + 5)); })();
export const SFOLDS = (() => {
  const pos = shuffled(X20.map((_, i) => i).filter((i) => Y20[i] === 1), FOLD_SEED), neg = shuffled(X20.map((_, i) => i).filter((i) => Y20[i] === 0), FOLD_SEED);
  return [0, 1, 2, 3].map((k) => [pos[k], ...neg.slice(4 * k, 4 * k + 4)]);
})();
export const RF = RFOLDS.map((_, k) => scoreFold(RFOLDS, k));
export const SF = SFOLDS.map((_, k) => scoreFold(SFOLDS, k));
export const RF_MEAN = mean(RF.map((f) => f.acc)), SF_MEAN = mean(SF.map((f) => f.acc));
export const RF_SD = sdp(RF.map((f) => f.acc)), SF_SD = sdp(SF.map((f) => f.acc));
export const RF_ZERO = RF.findIndex((f) => f.nPos === 0);

/* ---------- 5. baselines ---------- */
export const P20 = NPOS20 / N20;
export const LL20 = -(P20 * Math.log(P20) + (1 - P20) * Math.log(1 - P20));
export const BL = R.baselines;

/* ---------- 6. early stopping ---------- */
export const ES = R.early;
export const esAt = (k: number) => ({ tr: ES.train[k - 1], va: ES.val[k - 1] });
/** rounds best..best+patience with the counter of rounds since the best */
export const ES_TRACE = Array.from({ length: ES.patience + 1 }, (_, d) => ({ k: ES.best + d, va: ES.val[ES.best + d - 1], since: d }));

/* ---------- 7. imbalance ---------- */
export const IMB = R.imbalance;
export const W20 = NNEG20 / NPOS20;
export const L_POS = -Math.log(0.2), L_NEG = -Math.log(0.8);

/* ---------- 8. the search ---------- */
export const SE = R.search;
export const WIN = SE.runs[SE.winner];
export const NFIT = SE.nCfg * (SE.folds + 1);
export const CVS = SE.runs.map((r) => r.cv);
export const CV_MIN = Math.min(...CVS), CV_MAX = Math.max(...CVS);
export const GAP_WIN = WIN.cv - WIN.fresh, GAP_ALL = SE.meanCv - SE.meanFresh;
export const hit = (q: number, n: number) => 1 - (1 - q) ** n;
export const Q_TOP = 0.1;
export const TREES_GROWN = SE.runs.reduce((s, r) => s + r.rounds.reduce((a, b) => a + b + ES.patience, 0) + r.bestRound + ES.patience, 0);

/* ---------- 9-11 ---------- */
export const FIN = R.final;
export const RP = R.repro;
export const ART = R.art;
export const BYTES_NODE = 16;
export const LR_PARAMS = R.cfg.nFeat + 1;
export const CFG = R.cfg;
