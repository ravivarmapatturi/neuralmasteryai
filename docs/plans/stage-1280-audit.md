# Stage audit at 1280x800

The Learn story lessons listed as done in `models-math-story-rollout.md` and `ml-story-rollout.md` were checked at 1280x800 after the stage-height change (d10a7a50). For every step the first scene was captured at scrub 0.95 and measured: any 3D text, label or panel whose projected box leaves the canvas, or any mesh that does, is flagged; flagged scenes were viewed. Canvas at this size is about 914x532 (aspect 1.72), so the camera sits at the base distance and scenes wider than about 12 units clip. The cause is always the same: the scene is wider than the `fit` half-width the lesson gives Movie3D (default 4.95).

## Shared decision

`FitWidth` in `Movie3D.tsx` only knows the canvas aspect, not how wide a lesson draws. Making fit depend on aspect cannot help: a taller stage lowers the aspect, which already makes the width the limit. A fixed formula such as `max(fit, sceneHeight*aspect)` would grow with aspect, the wrong way round. A scene-measuring auto fit would zoom while animations change, so it was not done. Instead the shared story wrapper `CycleMovie` (HandKit.tsx) now defaults `fit` to 6.3; it only moves the camera back when the canvas is narrow (aspect under about 1.9), so 1366x768 and 1920x1080 are unchanged. Lessons that call `Movie3D` directly get `fit={6.3}` on the affected scene or wrapper.

## Findings

| Lesson | Steps | Problem | Fix | Re-checked |
|---|---|---|---|---|
| lc-association-rules | 3,10 | content cut off at the canvas edge: label count, label of 20 seen | fit={8.4} on the support and FP-tree build scenes (AssocStory.tsx); right half cut off | yes |
| lc-attention-transformers | 1,3,5,7,10,12,13,14 | content cut off at the canvas edge: label e  token embedding, label x  input vector | CycleMovie default fit 6.3 (HandKit.tsx) | yes, viewed; also 1920 and 1366 |
| lc-cnns | 7 | content cut off at the canvas edge: label pixels, label layer 1, label layer 2 | CycleMovie default fit 6.3 (HandKit.tsx) | yes |
| lc-elastic-net | 7 | content cut off at the canvas edge: label error (₹ lakh) | fit={7.4} on CvMovie (RegularizeStory.tsx) | yes |
| lc-hyperparameter-optimization | 3,4 | content cut off at the canvas edge: label height = validation accur | fit={7.4} for the 3D phases (HpoStory.tsx) | yes |
| lc-initialization-regularization-scheduling | 9,10,11 | content cut off at the canvas edge: label 0.05, label 0.1 | CycleMovie default fit 6.3 (HandKit.tsx) | yes |
| lc-lasso-regression | 7,9 | content cut off at the canvas edge: label cross-validation error | fit={7.4} on CvMovie and PathCvMovie (RegularizeStory.tsx, LassoEnetMovies.tsx) | yes, viewed |
| lc-linear-algebra | 18 | content cut off at the canvas edge: label price | CycleMovie default fit 6.3 (HandKit.tsx) | yes, viewed |
| lc-linear-attention-and-state-space-models | 6 | content cut off at the canvas edge: label key (1, 0) was written wi | fit={7.4} on the delta-rule scene (LinMovies2.tsx); its long caption line was wider than the 6.3 default | yes |
| lc-loss-functions | 6,7,8,9,11,13,14 | content cut off at the canvas edge: mesh Mesh | fit={6.3} on the LossKit story Movie3D | yes, viewed |
| lc-neural-network-fundamentals | 4 | content cut off at the canvas edge: label -2, label -1, label 0 | fit={6.3} on the hidden-layer warp scene (NnMovies.tsx) | yes, viewed; also 1920 and 1366 |
| lc-pca-svd | 17 | content cut off at the canvas edge: mesh Mesh, mesh LineSegments2, label −0.433 −0.536  0.085 | fit={8.4} on the SVD / whitening scene (PcaStory.tsx) | yes |
| lc-random-forest | 6 | content cut off at the canvas edge: mesh Mesh, mesh LineSegments2, label 0 sold · 4 not | fit={8.4} on the one-random-feature tree scene (ForestStory.tsx); tree runs off the right edge | yes, viewed |
| lc-ridge-regression | 8 | content cut off at the canvas edge: label error (₹ lakh) | fit={7.4} on the cross-validation scene (RegularizeStory.tsx); y-axis label cut on the left | yes |
| lc-survival-analysis | 12,13 | content cut off at the canvas edge: label C = (right + ½ tied) / pa | fit={8.4} on the C-index and ML-hazard scenes (SurvStory.tsx) | yes |
| lc-training-deep-networks | 2,3,5,6,8,10,11,13,14,15 | content cut off at the canvas edge: label 1e-5, label 1e-4, label 1e-3 | CycleMovie default fit 6.3 (HandKit.tsx) | yes, viewed |
| lc-unsupervised-learning | 5 | content cut off at the canvas edge: mesh Line2 | none: the violet variance curve in the axis-angle scene is drawn past the 180 degree axis end (scene data, not framing); widening the camera would not remove it. Left as is. | n/a |
| lc-xgboost-lightgbm-catboost | 1,13 | content cut off at the canvas edge: mesh Mesh, mesh LineSegments2 | fit={8.4} on the three-libraries card scene (GbmLibStory.tsx); outer cards cut off | yes, viewed |

## Clean at 1280x800 (no scene touches the canvas edge)

lc-activation-functions, lc-advanced-architectures, lc-advanced-rl, lc-algorithms-data-structures, lc-anomaly-detection, lc-audio-fundamentals, lc-autoencoders, lc-bandits, lc-bm25, lc-boosting, lc-calculus-optimization, lc-classical-nlp, lc-continual-learning, lc-dbscan-hdbscan, lc-decision-tree, lc-deep-recommenders, lc-distributed-training, lc-dpo-and-preference-optimization, lc-evaluation-and-serving, lc-exploration-feedback-loops, lc-foundation-model-internals, lc-generative-models, lc-gmm-spectral-clustering, lc-graph-ml-fundamentals, lc-ica-tsne-umap, lc-k-nearest-neighbors, lc-kmeans-hierarchical-clustering, lc-learning-to-rank, lc-linear-regression, lc-logistic-regression, lc-matrix-factorization-embeddings, lc-ml-workflow-fundamentals, lc-model-evaluation-metrics, lc-naive-bayes-lda-qda, lc-nn-layers-reference, lc-optimizers, lc-pretraining-llms-from-scratch, lc-probability-statistics, lc-ranking-fundamentals, lc-recommendation-foundations, lc-recommender-systems, lc-recurrent-looped-transformers, lc-rl-environments-and-reward-engineering, lc-rl-fundamentals, lc-search-autocomplete, lc-search-learning-to-rank, lc-search-recommendation-system-design, lc-sequence-models, lc-sgd-classifier-regressor, lc-supervised-learning, lc-support-vector-machines, lc-tf-idf, lc-time-series-forecasting, lc-topic-modeling, lc-uncertainty-estimation-and-conformal-prediction, lc-vision-architectures, lc-vision-fundamentals, lc-vision-tasks-and-models

## Not yet audited cleanly (capture errors, retried)

none

## Notes

- The capture pass started before the shared CycleMovie default landed, so lessons audited after that point (about the last 60) were measured with it already active; a clean row there means clean with the fix, not that it was clean before.
- Every scene was measured by projecting text, labels, panels and meshes onto the canvas (backdrop-sized meshes ignored); only flagged scenes and the changed scenes were saved as screenshots and viewed.
- lc-unsupervised-learning step 5 still shows a curve running past the axis; that is scene geometry, left alone.
- Unchanged lessons kept the default look at 1366x768 and 1920x1080 (spot-checked on attention, NN fundamentals, XGBoost, association rules, random forest, ridge).
