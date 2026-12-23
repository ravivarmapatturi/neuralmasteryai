# ML story depth audit (2026-12-22)

Method: structural read of every shipped ML story lesson against `ml-story-rollout.md`. For each lesson I counted steps,
distinct movies, steps that reuse an unrelated movie, and concepts that appear only in step text or formulas.
Deep read-through was done for the weakest lesson; the scores for the others come from the structural counts
(distinct movies per step, presence of maths / knob / variants / when-to-use movies) and are a first pass, not a frame-by-frame review.

Score: 5 = every concept shown, its own movie per step; 3 = core mechanism shown, several concepts text only; 1 = boxes and text.

| Rank | Lesson | Steps / distinct movies | Gaps | Score |
|---|---|---|---|---|
| 1 | lc-logistic-regression | 12 / 3 | Regularisation (runaway weights, C knob, L1 vs L2) text only and reuses the 2-feature map; multi-class softmax text only; log-loss shape (why confident mistakes cost so much) and odds / log-odds reading of a weight not shown; assumptions step reuses the threshold movie; "linear log-odds" check never drawn | 2 |
| 2 | lc-lasso-regression | 13 / 13 | DEEPENED 2026-12-23: own movies for why corners give zeros (400 random optima, circle vs diamond), soft-thresholding sieve on the six real pulls, path + CV curve + feature lamps, unit-blind penalty (standardised vs raw drop order), 200-resample selection stability, n<p | 4.5 |
| 3 | lc-elastic-net | 12 / 12 | DEEPENED 2026-12-23: own movies for the alpha morph (same-reach shapes + sparsity-share curve), weight-plane paths and bootstrap scatter (lasso on the axes, enet on the diagonal), (lambda, l1_ratio) CV grid with kept-features view, three-method selection stability, n<p | 4.5 |
| 4 | lc-k-nearest-neighbors | 19 / 14 | DEEPENED 2026-12-23: own movies for cosine vs Euclidean vs Manhattan neighbour sets, scaling rank reshuffle (slope graph), class imbalance (k x plain / 1/d / class-balanced votes, rare-class recall), traced k-d tree search with counted distance computations, cost vs data size and vs features, distance-concentration histograms, k-NN regression vs a line beyond the data | 4.5 |
| 5 | lc-unsupervised-learning | 16 / 15 | DEEPENED 2026-12-23: 7 own movies (UnsupMovies.tsx, unsupStoryData.ts): k-means local minima from 16 starts, PCA as a turning axis with variance-kept curve, kNN density flags with masking, co-occurrence/lift table with support counts, elbow plus per-flat silhouette plot, raw-vs-scaled pitfall, k-means on uniform noise with a 30-draw baseline | 4.5 |
| 6 | lc-boosting | 19 / 12 | DEEPENED 2026-12-23: own movies for residual bars shrinking per round, learning rate x trees validation grid with early-stopping rounds, row subsampling (seed-averaged), overfitting train vs val (stumps vs depth-3), AdaBoost weight update + alpha curve, bias vs variance of one tree vs bagging vs boosting (150 refits), squared/absolute/Huber/log loss with outliers | 4.5 |
| 7 | lc-naive-bayes-lda-qda | 18 / 12 | DEEPENED 2026-12-23: 8 own movies (BayesMovies.tsx, bayesExtraData.ts): prior x likelihood bars with prior pills, per-class Gaussian bells with query pills, duplicated feature double-counting with reliability diagram, Laplace alpha curve, LDA pooled shape, QDA curve vs LDA line zoomed out, LDA vs PCA projection angle sweep, validation error vs n (40 fits per size) | 4.5 |
| 8 | lc-sgd-classifier-regressor | 16 / 14 | DEEPENED 2026-12-23: own movies for sorted vs shuffled visiting order (w trace with the price behind each update), mini-batch gradient scatter around the true gradient (300 draws, size 1 to 16), momentum memory weights and loss curves for four betas, downhill-arrow field on the raw vs standardised loss bowl, plus a new averaged-SGD (ASGD) step; only the paths step still uses the shared path movie | 4.5 |
| 9 | lc-hyperparameter-optimization, lc-topic-modeling, lc-ica-tsne-umap, lc-anomaly-detection | 13 / 6-12 | Each has story + maths + knob + variants + pitfalls movie | 4 |
| 9d | lc-gmm-spectral-clustering | 21 / 21 | DEEPENED 2026-12-23: own movies (GmmMovies.tsx + gmmExtraData.ts) for the E-step on one trip (weight x bell height, divide by sum), the M-step on one cloud (fractional trips, mean and ellipse morph), k-means as the zero-variance limit, EM random starts (100-start histogram, best/median/worst), singular collapse and the covariance floor, kNN vs RBF similarity graphs with the sigma knob, a six-node Laplacian worked example (x^T L x), and eigenvector strips plus the embedding plane. Soft assignments, covariance types, BIC/AIC, density, eigengap and the comparison keep their existing movies | 4.5 |
| 9a | lc-kmeans-hierarchical-clustering | 21 / 19 | DEEPENED 2026-12-23: 8 own movies (ClusterMovies.tsx, clusterExtraData.ts): Voronoi cells (start/round 1/final/k=6), inertia staircase for assign vs update halves, k-means++ D-squared probability bars vs random, gap statistic vs 30 random clouds, three more failures (spread, strips, rings) with single-linkage comparison, mini-batch cost vs quality (20 seeds), single-linkage chaining over a bridge for four linkages, clusters-vs-cut-height staircase with step widths | 4.5 |
| 9b | lc-pca-svd | 21 / 20 | DEEPENED 2026-12-23: 8 own movies (PcaMovies.tsx, pcaExtraData.ts): uncentred PC1 pointing at the mean, unit pitfall (lakh vs rupees vs standardised) in real size-price coordinates, covariance as an ellipse with correlation pills, SVD of a 2x2 map as turn-stretch-turn on the unit circle, 20-feature scree with five rules for k plus a shuffled baseline, 8x8 image reconstruction vs k with eigen-images, kernel PCA on two rings (3 widths), whitening in stages | 4.5 |
| 9c | lc-dbscan-hdbscan | 26 / 18 | DEEPENED 2026-12-23: 12 own movies (DbscanMovies.tsx, dbscanExtraData.ts): crowded-region density map (minPts pills), neighbour-count histogram vs minPts filled ping by ping, one-way density reachability and core-chain connectivity, border ping order dependence (toy, with real-data counts), eps sweep scrubber with curves, unit pitfall (metres vs km vs standardised), cost vs n and vs features (grid checks, distance concentration), Prim tree raw vs mutual reachability, splits surviving min cluster size, stability areas parent vs children, min-cluster-size knob on two datasets, k-means vs DBSCAN vs HDBSCAN on moons / rings / blobs | 4.5 |
| 10 | remaining (linear-regression, svm gold; metrics, ts, survival, uncertainty, recsys, rank, assoc, workflow, supervised, xgboost-family) | 11-14 / 8-13 | One movie per step or better | 4.5 |

## Top 5 weakest
1. lc-logistic-regression (2)
2. lc-lasso-regression (3)
3. lc-elastic-net (3)
4. lc-k-nearest-neighbors (3.5)
5. lc-unsupervised-learning (was 3.5, now 4.5)

Not audited per instruction: data-preprocessing, random-forest, decision-tree (another agent).
