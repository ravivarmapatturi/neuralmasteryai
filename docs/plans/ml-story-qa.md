# ML story visual QA ledger

- lc-k-nearest-neighbors: flat-card labels collided (split into two lines), readouts ran over plot y-axis (plot frame shifted right), distance numbers under bars collided (staggered), x-axis caption collided. Fixed.
- lc-decision-tree: CRASH at the end of step 6 (TreeStory read .n of a leaf; fixed by picking the j-th split node). Card labels, readouts over plot axes, tree-diagram node labels, depth-scene legend, orphaned validation/test labels, regression plot readout. Fixed.
- lc-random-forest: card labels, readouts over plot (frames shifted), x-axis ticks vs caption, bootstrap oob tags, out-of-bag cell texts, random-feature tree (labels shortened, tree moved off the readout), feature-importance footnotes, regression readout, bagging/boosting captions. Fixed.
- lc-boosting: card labels, readouts over plot (frame shifted), rounds-chart ticks/caption/best-val label, gradient bar size labels, model-comparison bar names. Fixed.
- lc-xgboost-lightgbm-catboost: library cards overflowed (widened), readouts over plot, g/h bar labels colliding (staggered, h moved to own row), gain/leaf/hist labels over bars, grown-tree leaf labels, EFB headers + overflowing conflicts line, early-stopping titles/captions. Fixed.
- lc-naive-bayes-lda-qda: card labels, readouts over held-out cards and plot, y-axis caption colliding with titles, word-count labels, rule caption over dots. Fixed.
- lc-ridge-regression (shared RegularizeStory.tsx): bar names/titles/top values colliding, eigen-chart labels, CV y-label over ticks, bias-variance x caption, scale-bars spread labels. Fixed.
- lc-lasso-regression (shared RegularizeStory.tsx): coordinate-descent captions/new-weight label, path exit labels, raw lambda decimals in title and caption, three-model name rows. Fixed.
- lc-elastic-net (shared RegularizeStory.tsx): grouping-bar value labels and title, path exit labels, CV readout overlap. Fixed.
- lc-sgd-classifier-regressor: house card labels, readouts over plot (frames shifted), path traces leaving the frame (clamped), axis captions over tick numbers (shared Frame in ml1Plot.tsx: x caption lowered, y caption moved above the axis), classifier scene titles, streaming/cost titles. Fixed. NOTE: ml1Plot.tsx Frame label positions changed for every lesson using Frame xl/yl.
