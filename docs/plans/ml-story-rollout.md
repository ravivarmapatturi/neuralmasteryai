# ML algorithm story rollout (owner request 2026-12-22)

Goal: every ML algorithm companion lesson becomes ONE continuous story, like
`lc-linear-regression.tsx` (LinRegStory.tsx + linregData.ts) and
`lc-support-vector-machines.tsx` (SvmStory.tsx + svmStoryData.ts).

## The format (copy the two reference lessons)

1. Definition first (`lsn-definition`), plain words, one small running dataset (16 train / 4 val / 4 test style),
   all numbers computed in a `<algo>StoryData.ts` file (seeded rng, exact maths, no invented numbers).
2. One `Story({phase})` scene: data cards → split → examples fly onto the plot as points → the algorithm's
   mechanism animated step by step (epochs / splits / iterations) → error → predict a new example + val/test check.
   Each phase starts where the previous one ended. `Movie3D ... once`.
3. Extra movies for: the maths (derivation), the key knob (pills), variants/types, assumptions or when-to-use.
4. Rail `FLOW` + `at(i, movie)`; 10–13 steps; Q&A (`lsn-qa`) for interview questions.
5. Verify: `npx tsc -b` (nvm node 22 PATH) + headless `_cap3d.cjs` error check; at most one screenshot per lesson.
   Commit + push per lesson.

## Ledger ([x] = shipped and pushed)

- [x] lc-linear-regression
- [x] lc-support-vector-machines
- [x] lc-logistic-regression
- [x] lc-k-nearest-neighbors
- [x] lc-decision-tree
- [x] lc-random-forest
- [x] lc-boosting
- [x] lc-xgboost-lightgbm-catboost
- [x] lc-naive-bayes-lda-qda
- [x] lc-ridge-regression / lc-lasso-regression / lc-elastic-net
- [x] lc-sgd-classifier-regressor
- [x] lc-kmeans-hierarchical-clustering
- [x] lc-dbscan-hdbscan
- [x] lc-gmm-spectral-clustering
- [x] lc-pca-svd
- [x] lc-ica-tsne-umap
- [x] lc-anomaly-detection
- [x] lc-model-evaluation-metrics
- [x] lc-sgd-classifier-regressor
- [x] lc-time-series-forecasting
- [x] lc-survival-analysis
- [x] lc-uncertainty-estimation-and-conformal-prediction
- [x] lc-hyperparameter-optimization
- [ ] lc-association-rules, lc-topic-modeling, lc-learning-to-rank (later)
- [x] lc-recommender-systems
- [x] lc-learning-to-rank
- [x] lc-association-rules
- [x] lc-topic-modeling
- [x] lc-ml-workflow-fundamentals
- [x] lc-supervised-learning
- [x] lc-unsupervised-learning
