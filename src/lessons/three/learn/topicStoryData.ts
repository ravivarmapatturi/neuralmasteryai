/**
 * Data for the topic-modelling story lesson (lc-topic-modeling).
 * Everything here is PRECOMPUTED: topicStoryCompute.ts holds the seeded computation (corpus, TF-IDF, LSA, NMF, Gibbs LDA,
 * alpha/beta grid, choice of K, embedding + clustering); `node scripts/gen-topic-story-data.mjs` runs it once and writes
 * topicStoryData.generated.ts. Importing this file therefore only parses JSON instead of re-running ~1 s of sampling.
 */
import { AB_GRID, K_RES } from './topicStoryData.generated';

export * from './topicStoryData.generated';
export type { Doc, Detail, GibbsRun, AB, KRes, Cell } from './topicStoryCompute';

export const abOf = (a: number, b: number) => AB_GRID[`${a}_${b}`];
export const kOf = (k: number) => K_RES.find((x) => x.k === k)!;
