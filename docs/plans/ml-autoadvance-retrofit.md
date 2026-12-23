# ML section: auto-advance retrofit audit

Scope: the 33 lessons listed in `src/data/learnCompanions/ml1.json` and `ml2.json`. Their movies live in `src/lessons/three/learn/*Story.tsx` and `*Movies.tsx`.

Rule 2 (owner): pill scenes meant to be watched in order auto-advance via Movie3D `onEnd` (about 1.8 s pause, click wins). Rule 1: one worked example first.

## Method

Every pill movie in these files is one `useState` key plus `<Movie3D key={k} once ...>` plus a `<Pills>` group. The retrofit adds
`onEnd={nextOnEnd(k, startFirst(<pill keys>, <default>), setK)}` (helpers already in `HandKit.tsx`): the default scene plays first, then the remaining pills in pill order; a click remounts the movie, and the guarded update (`cur === k`) drops the stale timer.

## Per lesson

| lesson | movie files | pill movies | auto-advance now | worked example first? |
|---|---|---|---|---|
| data-preprocessing | PrepStory | 1 | 1/1 | partial (hand-worked numbers in prose and cards; pills are explore-only) |
| generalization-overfitting-regularization | GenStory | 1 | 1/1 | partial (hand-worked numbers in prose and cards; pills are explore-only) |
| supervised-learning | IntroStory | 8 | 8/8 | partial (hand-worked numbers in prose and cards; pills are explore-only) |
| linear-regression | LinRegStory | 0 | 0/0 (no pill movies: one Movie3D per step, driven by the step rail) | yes (normal equation with real XtX, then epochs) |
| ridge-regression | RegularizeStory | 5 | 2/5 | partial (hand-worked numbers in prose and cards; pills are explore-only) |
| lasso-regression | RegularizeStory, LassoEnetMovies | 6 | 3/6 | partial (hand-worked numbers in prose and cards; pills are explore-only) |
| elastic-net | RegularizeStory, LassoEnetMovies | 6 | 3/6 | partial (hand-worked numbers in prose and cards; pills are explore-only) |
| logistic-regression | LogRegStory | 0 | 0/0 (no pill movies: one Movie3D per step, driven by the step rail) | yes (listing-by-listing sigmoid and log loss) |
| sgd-classifier-regressor | SgdStory, SgdMovies | 10 | 9/10 | partial (hand-worked numbers in prose and cards; pills are explore-only) |
| k-nearest-neighbors | KnnMovies, KnnStory | 7 | 5/7 | yes (new flat: distance to every flat, then vote) |
| decision-tree | TreeStory | 0 | 0/0 (no pill movies: one Movie3D per step, driven by the step rail) | yes (try every threshold, Gini by hand) |
| random-forest | ForestStory | 0 | 0/0 (no pill movies: one Movie3D per step, driven by the step rail) | partial (hand-worked numbers in prose and cards; pills are explore-only) |
| boosting | BoostStory, BoostMovies | 10 | 9/10 | yes (round 0 mean, residual, add)  |
| xgboost-lightgbm-catboost | GbmLibStory | 7 | 5/7 | partial (hand-worked numbers in prose and cards; pills are explore-only) |
| support-vector-machines | SvmHouse3D, SvmStory | 1 | 0/1 | partial (StepCards in SvmStory; sweep pills have none) |
| naive-bayes-lda-qda | BayesStory, BayesMovies | 10 | 9/10 | yes (Bayes on real counts, prediction with every number) |
| model-evaluation-metrics | MetricsStory | 7 | 6/7 | partial (confusion matrix counts; sweep pills have none) |
| unsupervised-learning | IntroStory, UnsupMovies | 15 | 13/15 | partial (hand-worked numbers in prose and cards; pills are explore-only) |
| kmeans-hierarchical-clustering | ClusterMovies, ClusterStory | 14 | 14/14 | yes (assign, move, repeat on 8 points) |
| dbscan-hdbscan | DbscanStory, DbscanMovies | 17 | 14/17 | yes (neighbour counting against minPts) |
| gmm-spectral-clustering | GmmMovies, GmmStory | 15 | 10/15 | yes (E-step on one trip, M-step on one cloud) |
| pca-svd | PcaStory, PcaMovies | 8 | 5/8 | partial (hand-worked numbers in prose and cards; pills are explore-only) |
| ica-tsne-umap | EmbedStory | 5 | 4/5 | partial (hand-worked numbers in prose and cards; pills are explore-only) |
| association-rules | AssocStory | 0 | 0/0 (no pill movies: one Movie3D per step, driven by the step rail) | yes (transaction table, support/confidence counts) |
| topic-modeling | TopicStory | 5 | 4/5 | yes (DTM, TF-IDF, Gibbs one token) |
| recommender-systems | RecStory | 5 | 5/5 | yes (one prediction worked out) |
| learning-to-rank | RankStory | 7 | 7/7 | yes (DCG position by position) |
| hyperparameter-optimization | HpoStory | 5 | 5/5 | partial (hand-worked numbers in prose and cards; pills are explore-only) |
| ml-workflow-fundamentals | WorkflowStory | 0 | 0/0 (no pill movies: one Movie3D per step, driven by the step rail) | partial (hand-worked numbers in prose and cards; pills are explore-only) |
| survival-analysis | SurvStory | 3 | 2/3 | yes (Kaplan-Meier one churn at a time) |
| uncertainty-estimation-and-conformal-prediction | UncStory | 4 | 4/4 | yes (split conformal step by step) |
| anomaly-detection | AnomalyStory | 10 | 10/10 | partial (hand-worked numbers in prose and cards; pills are explore-only) |
| time-series-forecasting | TsStory | 8 | 8/8 | partial (hand-worked numbers in prose and cards; pills are explore-only) |

## Pill movies deliberately left click-only

Two-pill movies are two-parameter explorations (a grid of settings), not a sequence, so there is no meaningful order to play:
RegularizeStory GeoMovie; KnnMovies ImbalanceMovie (k x vote rule); BoostStory BoostKnobMovie; GbmLibStory GbmLamGamMovie, GbmKnobMovie; BayesMovies BarsMovie; UnsupMovies DensityMovie, NoiseMovie; DbscanStory ParamMovie; DbscanMovies CountMovie, McsMovie; GmmMovies EStepMovie, MStepMovie, GraphMovie, ToyLaplacianMovie, EigenMovie; PcaMovies ImageReconMovie; EmbedStory UmapMovie; TopicStory AlphaBetaMovie.
SvmHouse3D MarginMovie loops (not `once`) and is a C slider, so it stays a click-only explorer.
`phase`-keyed movies (`SgdStoryMovie`, `KnnStoryMovie`, ... ) have no pills; the lesson step rail chooses the scene, so there is nothing to auto-advance within them.

## Worked-example gaps (rule 1) not yet retrofitted

Most lessons already open each operation with a hand-worked scene (column above). The remaining gaps are explore-only pills (sweeps of k, lambda, C, alpha) that come after the worked scene in the same lesson; adding a StepCard in front of each of those is backlog, to be done lesson by lesson with real numbers from each lesson data file.
