/**
 * What XGBoost and LightGBM change in gradient boosting, measured on our data:
 * regularised leaf values on round 1 of the house booster, and histogram binning of size on the 140 training listings.
 */
import { TRAIN } from './housePrices';
import { F0, SLOW } from './boostHouses';
import { BTRAIN } from './forestHouses';

const st = SLOW.stumps[0];
const L = TRAIN.filter((h) => h.size <= st.th), R = TRAIN.filter((h) => h.size > st.th);
const sumL = L.reduce((a, h) => a + (h.price - F0), 0), sumR = R.reduce((a, h) => a + (h.price - F0), 0);
export const LEAF = { th: st.th, nL: L.length, nR: R.length, sumL, sumR };
export const LAMS = [0, 1, 5, 20] as const;
export const leafValues = (lam: number) => ({ left: sumL / (L.length + lam), right: sumR / (R.length + lam) });

/** split search on size for the "sold fast" label: exact thresholds vs histogram bins */
const sizes = BTRAIN.map((h) => h.size), lab = BTRAIN.map((h) => h.fast);
const gini = (idx: number[]) => { if (!idx.length) return 0; const p = idx.filter((i) => lab[i]).length / idx.length; return 1 - p * p - (1 - p) * (1 - p); };
function bestSplit(ths: number[]) {
  let best = { th: 0, g: 1 };
  const all = sizes.map((_, i) => i);
  for (const th of ths) { const l = all.filter((i) => sizes[i] <= th), r = all.filter((i) => sizes[i] > th); if (!l.length || !r.length) continue; const g = (l.length * gini(l) + r.length * gini(r)) / all.length; if (g < best.g) best = { th, g }; }
  return best;
}
const uniq = [...new Set(sizes)].sort((a, b) => a - b);
const exactTh = uniq.slice(1).map((v, i) => (uniq[i] + v) / 2);
const MIN = Math.min(...sizes), MAX = Math.max(...sizes);
export const BINNINGS = [0, 32, 16, 8] as const; // 0 = exact
export const SPLITS = BINNINGS.map((b) => {
  const ths = b === 0 ? exactTh : Array.from({ length: b - 1 }, (_, i) => MIN + ((i + 1) * (MAX - MIN)) / b);
  return { bins: b, candidates: ths.length, ths, ...bestSplit(ths) };
});
export const SIZES = sizes, LABELS = lab, RANGE = { MIN, MAX }, ROOT_GINI = gini(sizes.map((_, i) => i));
