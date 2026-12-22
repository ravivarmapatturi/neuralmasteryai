/**
 * Data for the hyperparameter-optimisation story lesson (lc-hyperparameter-optimization).
 * Everything here is PRECOMPUTED: hpoStoryCompute.ts holds the seeded computation (two-moons data, the 21 x 21 accuracy
 * grids, every search); `node scripts/gen-hpo-story-data.mjs` runs it once and writes hpoStoryData.generated.ts.
 * Only the cheap, on-demand pieces (a single model fit for the decision-surface scenes) still run in the browser.
 */
import { accuracyOf, cOf, decide, fitAlpha, gOf, type Pt } from './hpoKernel';
import { RAND_CURVE, BO_CURVE, BO_BUDGET, GRID_CURVE, TRAIN } from './hpoStoryData.generated';

export * from './hpoStoryData.generated';
export { cOf, gOf, fmtKnob, Phi, phi } from './hpoKernel';
export type { Pt } from './hpoKernel';
export type { Cell, ManualStep, BoIter, Rung } from './hpoStoryCompute';

const modelCache = new Map<string, { tr: Pt[]; alpha: Float64Array; g: number; trainAcc: number }>();
export function modelAt(ic: number, ig: number) {
  const key = `${ic},${ig}`;
  let m = modelCache.get(key);
  if (!m) { const g = gOf(ig), alpha = fitAlpha(TRAIN, cOf(ic), g); m = { tr: TRAIN, alpha, g, trainAcc: accuracyOf(TRAIN, alpha, g, TRAIN) }; modelCache.set(key, m); }
  return m;
}
/** decision value in [-inf, inf] at a plane point */
export const decisionAt = (ic: number, ig: number, x: number, y: number) => { const m = modelAt(ic, ig); return decide(m.tr, m.alpha, m.g, x, y); };
export const AT_BUDGET = (t: number) => ({
  random: RAND_CURVE[t - 1].mean,
  bo: BO_CURVE[Math.min(t, BO_BUDGET) - 1].mean,
  grid: [...GRID_CURVE].reverse().find((g) => g.t <= t)?.best ?? NaN,
});
