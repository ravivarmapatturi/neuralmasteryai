/**
 * Evaluation metrics on one model: the 25-tree random forest (forestHouses.ts) scoring the 60 held-out listings
 * (validation + test). Score = share of trees voting "sold fast". Every number in the lesson comes from here.
 */
import { BTEST, BVAL, votes } from './forestHouses';

export const HELD = [...BVAL, ...BTEST].map((l) => ({ ...l, score: votes(l, 25) / 25 }));
export const N_POS = HELD.filter((l) => l.fast).length, N_NEG = HELD.length - N_POS;
export function confusion(th: number) {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (const l of HELD) { const p = l.score >= th; if (p && l.fast) tp++; else if (p) fp++; else if (l.fast) fn++; else tn++; }
  const precision = tp + fp ? tp / (tp + fp) : 1, recall = tp / (tp + fn), fpr = fp / (fp + tn);
  return { th, tp, fp, fn, tn, acc: (tp + tn) / HELD.length, precision, recall, fpr, f1: precision + recall ? (2 * precision * recall) / (precision + recall) : 0 };
}
export const THS = [0.3, 0.5, 0.7] as const;
/** ROC: sweep every distinct score as a threshold */
const cuts = [1.01, ...[...new Set(HELD.map((l) => l.score))].sort((a, b) => b - a), -0.01];
export const ROC = cuts.map((c) => { const m = confusion(c); return { th: c, fpr: m.fpr, tpr: m.recall, precision: m.precision }; });
export const AUC = ROC.slice(1).reduce((a, p, i) => a + (p.fpr - ROC[i].fpr) * (p.tpr + ROC[i].tpr) / 2, 0);
/** the "lazy" model that always says "slow" */
export const ALWAYS_SLOW_ACC = N_NEG / HELD.length;
