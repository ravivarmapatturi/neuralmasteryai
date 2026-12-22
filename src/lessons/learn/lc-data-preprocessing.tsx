import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CollinMovie, DupMovie, EncodeMovie, FeatureEngMovie, MissingMovie, OutlierDetectMovie, OutlierTreatMovie, PipelineMovie, RawTableMovie, ScaleMovie, SelectMovie, SplitMovie, WhyScaleMovie } from '../three/learn/PrepStory';
import * as D from '../three/learn/prepStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const FLOW = ['Raw table', 'Missing values', 'Duplicates', 'Find outliers', 'Treat outliers', 'Scaling', 'Why scale', 'Encoding', 'New features', 'Split safely', 'Select features', 'Collinearity', 'Pipeline'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Data pre-processing flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const E = D.MISS_EFFECT, O = D.OUT, S = D.SCALE, W = D.WHY, F = D.FE, SP = D.SPLIT, EN = D.ENC;

const STEPS: LessonStep[] = [
  {
    title: 'What pre-processing is, and the messy table',
    body: (
      <>
        <p className="lsn-definition"><b>Data pre-processing</b> turns a raw table into clean numeric features a model can learn from: fixing <b>missing values</b>, removing <b>duplicates</b>, treating <b>outliers</b>, <b>scaling</b>, <b>encoding</b> categories, <b>engineering</b> new columns, and doing all of it without <b>leaking</b> test data into training.</p>
        <p><b>In plain words:</b> before a model sees the data, make sure every cell is filled, honest and in a form the model can use.</p>
        <p>{`We follow one table through the whole lesson: ${D.N_RAW} flats with size (m²), bedrooms, city, age (years) and price (₹ lakh). It was built with problems planted on purpose, so each step has something real to find. Looking first is the first step: ${D.MISSING.size} sizes, ${D.MISSING.age} ages and ${D.MISSING.city} cities are blank, which touches ${D.MISSING.rowsWithAny} of ${D.N_RAW} rows. Deleting all of those rows would throw away ${Math.round((100 * D.MISSING.rowsWithAny) / D.N_RAW)}% of the data. Some rows also look suspiciously alike, and one price, ${O.errPrice}, looks very large.`}</p>
        <p>Useful first checks in code: the shape of the table, the count of blanks per column, the data type of each column, and a summary of min, max, mean and quartiles.</p>
      </>
    ),
    stage: at(0, <RawTableMovie />),
    takeaway: 'Inspect first: count blanks per column, look for copies and odd values.',
  },
  {
    title: 'Missing values: drop, fill or predict',
    body: (
      <>
        <p>Pick the method on the stage and watch the size column change. The grey dots are the true sizes of the blank flats, which we know only because we built the table; the red dots are what each method puts in.</p>
        <ul>
          <li><b>Drop the rows</b>: simple, but here it leaves only {E.drop.rows} of {D.N_DEDUP} flats, and the mean size moves from {f1(E.trueMean)} to {f1(E.drop.mean)}. Reasonable only when few rows are affected and the gaps are random.</li>
          <li><b>Mean or median</b>: every blank gets the same number ({f1(E.obsMean)} or {f1(E.obsMedian)}). The column mean stays about right, but the standard deviation shrinks from {f1(E.trueSd)} to {f1(E.mean.sd)}, because filled cells add no spread. The typical error of the filled values is {f1(E.mean.rmse)} m². Use the median for skewed columns and the mode (most common value, here {E.modeCity}) for categories.</li>
          <li><b>Model-based</b>: predict the blank from other columns. Regressing size on bedrooms (size ≈ {f1(E.bedFit[0])} + {f1(E.bedFit[1])} × beds) cuts the error to {f1(E.model.rmse)} m² and keeps the spread ({f1(E.model.sd)}). More complex versions (k-NN imputer, iterative imputer) do this with many columns.</li>
          <li><b>Flag column</b>: keep a 0/1 column "was missing". If the blank carries meaning, for example the {E.flag.nMiss} flats with no age average ₹{f1(E.flag.meanPriceMiss)} lakh against ₹{f1(E.flag.meanPriceHave)} lakh for the rest, the model can use it. Always combine it with one of the fills above.</li>
        </ul>
        <p>We use model imputation for size, the median ({E.medAge} years) for age, the mode for city, and flag columns for both numbers.</p>
      </>
    ),
    stage: at(1, <MissingMovie />),
    takeaway: 'Drop only when few rows are affected; otherwise fill (median, mode or a model) and add a flag column.',
  },
  {
    title: 'Duplicates: exact copies and near copies',
    body: (
      <>
        <p>{`Exact duplicates are rows equal in every column: row ${D.EXACT_PAIRS[0].dup} repeats row ${D.EXACT_PAIRS[0].of} and row ${D.EXACT_PAIRS[1].dup} repeats row ${D.EXACT_PAIRS[1].of}. Left in, they count twice during training, and if one copy lands in the training set and the other in the test set, the model is scored on a flat it has already memorised.`}</p>
        <p>{`Near-duplicates are the same real flat entered twice with small differences. Row ${D.NEAR_ID} matches row ${D.NEAR.closest.a} except that size and price are each 1 higher. An exact check misses it. Instead, measure the distance between every pair of rows on standardised columns: this pair is ${f2(D.NEAR.closest.d)} apart, while the next closest pair is ${f2(D.NEAR.second.d)}. The gap between 0.03 and 0.41 makes the threshold (here ${D.NEAR.threshold}) easy to choose.`}</p>
        <p>{`Removing all three leaves ${D.N_DEDUP} rows. Near-duplicates need a human look: two genuinely different flats can be neighbours in the same building. On big tables use hashing or blocking (compare only rows sharing a key such as city) instead of checking every pair.`}</p>
      </>
    ),
    stage: at(2, <DupMovie />),
    takeaway: 'Drop exact copies; find near-copies by distance and review them.',
  },
  {
    title: 'Outliers: find them with IQR and z-scores',
    body: (
      <>
        <p>An <b>outlier</b> is a value far from the rest. It is either an error (an extra zero) or a rare but real case (a mansion). Two standard detectors, both shown on our prices:</p>
        <ul>
          <li><b>IQR rule</b>: Q1 = {O.q1}, Q3 = {O.q3}, so IQR = {O.iqr}. A value above Q3 + 1.5 × IQR = {O.hi} (or below Q1 − 1.5 × IQR = {O.lo}) is flagged. It uses quartiles, which one extreme value cannot move.</li>
          <li><b>z-score rule</b>: z = (x − mean) / sd; flag |z| &gt; 3. Here the price {O.errPrice} has z = {f1(O.errZ)}. But the same value inflated the standard deviation to {f1(O.s)} (it would be {f1(D.OUT_FIX.remove.sd)} without it): in small samples an extreme value hides itself, because the maximum possible z in n values is limited.</li>
        </ul>
        <p>{`Both rules flag exactly one flat, id ${O.errId} with price ${O.errPrice}. The largest genuine price, ${D.BIG_FLAT.price} for a ${D.BIG_FLAT.size} m² flat, is not flagged: it is big because the flat is big. Detection only raises a question; the next step decides the answer.`}</p>
      </>
    ),
    stage: at(3, <OutlierDetectMovie />),
    takeaway: 'IQR fences are robust; z-scores are inflated by the very outlier they hunt.',
  },
  {
    title: 'Outliers: keep, cap or remove, and what each does to the fit',
    body: (
      <>
        <p>Try each choice and watch the fitted line price = w × size + b. The grey dashed line is the fit without the bad row.</p>
        <ul>
          <li><b>Keep</b>: the line tilts to chase the typo, slope {f2(D.OUT_FIX.keep.fit.w)} lakh per m² against {f2(D.OUT_FIX.remove.fit.w)} without it, and the typical error (RMSE) grows to {f1(D.OUT_FIX.keep.fit.rmse)} from {f1(D.OUT_FIX.remove.fit.rmse)}.</li>
          <li><b>Cap</b> (winsorise): pull the value back to the fence, {O.hi}. The slope becomes {f2(D.OUT_FIX.cap.fit.w)}: better, but the price {O.hi} is still invented.</li>
          <li><b>Remove</b>: right for a known error. A real rare flat should not be removed; instead cap it, log-transform the column, or use a model that is robust to extremes (trees, Huber loss).</li>
        </ul>
        <p>{`We remove the typo row (${D.N_DEDUP} → ${D.N_CLEAN} flats) and keep the genuine large flat. Rule: never delete a value only because it is extreme; delete it because you know it is wrong.`}</p>
      </>
    ),
    stage: at(4, <OutlierTreatMovie />),
    takeaway: 'One bad row can tilt the whole line; remove errors, cap or transform real extremes.',
  },
  {
    title: 'Scaling: standardise, min-max or robust',
    body: (
      <>
        <p>Columns live on different scales: size is in the hundreds, bedrooms are 1 to 4. Scaling rewrites a column on a common scale. The stage shows our {D.N_CLEAN} sizes under each recipe; the red dot is the {S.max} m² flat.</p>
        <Tex block>{String.raw`z=\frac{x-\mu}{\sigma}\qquad x'=\frac{x-x_{\min}}{x_{\max}-x_{\min}}\qquad x''=\frac{x-\text{median}}{\text{IQR}}`}</Tex>
        <p>{`Standardisation gives mean 0 and spread 1 (mean ${f1(S.mean)}, sd ${f1(S.sd)} here). Min-max puts everything in 0 to 1, but the one big flat sets the top, so the other flats are squeezed into 0 to ${f2(Math.max(...S.minmax.filter((_, i) => i !== S.bigIdx)))}. Robust scaling uses the median (${f1(S.median)}) and IQR (${f1(S.iqr)}), so extremes barely change the centre and spread of the rest. Choose min-max when you need a fixed range (images, some neural inputs), standardisation by default, robust scaling when outliers remain.`}</p>
      </>
    ),
    stage: at(5, <ScaleMovie />),
    takeaway: 'Standardise by default, min-max for fixed ranges, robust when outliers remain.',
  },
  {
    title: 'Why scaling matters: k-NN, SVM and gradient descent',
    body: (
      <>
        <p>{`Distance-based models (k-NN, k-means, SVM with an RBF kernel) measure how far apart two rows are. Take flats ${W.A.id} and ${W.B.id}: they differ by ${Math.abs(W.dSize)} m² and ${Math.abs(W.dBeds)} bedrooms. In raw units the squared distance is ${(W.rawSize * 100).toFixed(1)}% size, so bedrooms might as well not exist. After standardising, size contributes ${(W.stdSize * 100).toFixed(0)}%, and both features have a say.`}</p>
        <p>{`Gradient descent is hurt in another way. Fitting price from size and bedrooms, raw features force a tiny learning rate (${W.lrRaw.toExponential(1)} is the largest that does not diverge), and the loss crawls: MSE is still ${f1(W.rawCurve[W.E])} after ${W.E} epochs while the best possible is ${f1(W.bestMse)}. Standardised, a step of ${f2(W.lrStd)} works and the loss is within 5% of the best by epoch ${W.stdIters ?? 'n/a'}. This is also why penalised models (ridge, lasso) need scaled inputs: the penalty treats all weights alike.`}</p>
        <p>Tree-based models (decision trees, random forests, boosting) only compare values inside one column, so they do not need scaling.</p>
      </>
    ),
    stage: at(6, <WhyScaleMovie />),
    takeaway: 'Unscaled features let one column dominate distances and make gradient descent crawl; trees do not care.',
  },
  {
    title: 'Encoding categories: one-hot, ordinal and target',
    body: (
      <>
        <p>Models need numbers. How to convert a category depends on whether it has a real order.</p>
        <ul>
          <li><b>One-hot</b> for city (no order): one 0/1 column per value, so Pune is not "bigger" than Delhi. For plain linear regression drop one column to avoid the dummy-variable trap (the columns would add up to a constant, perfect multicollinearity).</li>
          <li><b>Ordinal</b> for ordered categories such as the age band new &lt; mid &lt; old: one column 0, 1, 2. Never do this for city.</li>
          <li><b>Target encoding</b> for cities with very many values: replace each by the mean price of its flats. Dangerous: {`Goa has only ${EN.byCity[1].n} flats, so its encoded value ${f1(EN.byCity[1].mean)} is just the average of its own two prices.`} The row's own price sits inside its own feature, so the feature looks great on training data and fails on new data. Correlation with price: {f2(EN.corrNaive)} naive, {f2(EN.corrLoo)} when each flat is left out of its own average. Compute target encodings out-of-fold (or with smoothing) and on training rows only.</li>
        </ul>
      </>
    ),
    stage: at(7, <EncodeMovie />),
    takeaway: 'One-hot for unordered, ordinal for ordered; target encoding needs out-of-fold computation.',
  },
  {
    title: 'Feature engineering: ratios and the log transform',
    body: (
      <>
        <p>Often the best gain comes from building a column the model cannot easily build by itself. Size per bedroom is a ratio of two columns: {`its correlation with price is ${f2(F.corrRatio)}, against ${f2(F.corrSize)} for size and ${f2(F.corrBeds)} for beds, so here it adds little and validation would likely say drop it`}. That is normal: try ideas, keep the ones that help on validation data. Beware ratios built from the target (price per m²) as inputs: they leak the answer.</p>
        <p>{`Prices are right-skewed: the mean (${f1(F.meanPrice)}) sits above the median (${f1(F.medianPrice)}), and the skewness is ${f2(F.skewPrice)}. Taking the logarithm pulls the long tail in and the skewness becomes ${f2(F.skewLog)}. Predicting log(price) fits linear models better, turns percentage errors into additive ones, and reduces outlier pull. Predictions must be converted back with exp().`}</p>
        <Tex block>{String.raw`\text{skewness}=\frac{1}{n}\sum_i\left(\frac{x_i-\bar x}{\sigma}\right)^3`}</Tex>
      </>
    ),
    stage: at(8, <FeatureEngMovie />),
    takeaway: 'Build ratios and transforms, keep what validation rewards; log tames a long right tail.',
  },
  {
    title: 'Split first, and fit every transform on train only',
    body: (
      <>
        <p>{`Split the ${D.N_CLEAN} cleaned flats into ${SP.nTrain} for training and ${SP.nTest} for testing before any statistic is computed. Every imputer, scaler, encoder and selector is then fit on the training rows and merely applied to the test rows.`}</p>
        <p>{`Compare the two settings on the stage. Fit on train only: mean size ${f1(SP.mTr)}, sd ${f1(SP.sTr)}. Fit on all rows: ${f1(SP.mAll)} and ${f1(SP.sAll)}. The test flats get slightly different z-scores (largest shift ${f2(SP.maxShift)}). Small here, but real: the test set has influenced the model's inputs, so its score is too optimistic. With few rows, strong outliers or target encoding the leak can be large.`}</p>
        <p>In scikit-learn a <b>Pipeline</b> with a ColumnTransformer enforces this, and inside cross-validation it refits the transforms in every fold.</p>
      </>
    ),
    stage: at(9, <SplitMovie />),
    takeaway: 'Split first; fit(train), transform(train and test); a Pipeline enforces it.',
  },
  {
    title: 'Feature selection: filter, wrapper, embedded',
    body: (
      <>
        <p>{`More columns are not always better. We now have ${D.FEATS.length} candidates on the ${SP.nTrain} training flats (including size in square feet, a unit-converted copy of size). Three families of methods:`}</p>
        <ul>
          <li><b>Filter</b>: score each feature alone against the price, with correlation or mutual information (how much knowing the feature reduces uncertainty about the price). Fast, but size and size_sqft both score {f2(D.FILTER[0].corr)}: redundancy is invisible.</li>
          <li><b>Wrapper</b>: try subsets with the real model. Forward selection by leave-one-out error picked {D.WRAPPER.chosen.join(', ')}: error {f1(D.WRAPPER.baseline)} with no features, {f1(D.WRAPPER.steps[D.WRAPPER.steps.length - 1].cv)} with these, but {f1(D.WRAPPER.allCv)} with all {D.FEATS.length}. Accurate, but costly (one model per candidate subset).</li>
          <li><b>Embedded</b>: the model selects while training. L1 (lasso) shrinks weights and sets many exactly to 0; at λ = {D.LASSO.paths[D.LASSO_PICK].lambda}, {D.LASSO.paths[D.LASSO_PICK].nonzero} of {D.FEATS.length} weights stay non-zero. Tree models give feature importances similarly.</li>
        </ul>
        <p>With only {SP.nTrain} rows every one of these scores is noisy; treat the ranking as a hint, and repeat it inside cross-validation.</p>
      </>
    ),
    stage: at(10, <SelectMovie />),
    takeaway: 'Filter is fast, wrapper is accurate, embedded is built into training; do it on train rows.',
  },
  {
    title: 'Multicollinearity: correlation grid and VIF',
    body: (
      <>
        <p>Two columns that carry the same information make a model's individual weights unstable. The grid shows pairwise correlations of the numeric training columns: size and size_sqft correlate at {f2(D.CORRMAT[0][1])} (the same measurement in different units), and size and beds at {f2(D.CORRMAT[0][2])}.</p>
        <p>The <b>variance inflation factor</b> tells how well each column can be rebuilt from the others: VIF = 1 / (1 − R²). {`Here size and size_sqft reach ${Math.round(D.VIF[0]).toLocaleString('en-US')}; beds ${f1(D.VIF[2])}; age ${f1(D.VIF[3])}. Above 5 to 10 is a warning. The damage: with size alone each m² adds ₹${f2(D.COLLIN_FIT.wSizeOnly)} lakh, but with both size columns the weights become ${f1(D.COLLIN_FIT.wSizeBoth)} and +${f1(D.COLLIN_FIT.wSqftBoth)}: huge, opposite and meaningless, though predictions stay fine.`}</p>
        <p>{`Fix: drop one of the pair. Dropping size_sqft still leaves VIFs of ${D.VIF_AFTER.vif.map((v) => f1(v)).join(', ')} (size and beds are tangled); dropping beds too brings all to about ${f1(Math.max(...D.VIF_AFTER2.vif))}. Alternatives: combine them (PCA), or use ridge regression, which tolerates collinearity.`}</p>
      </>
    ),
    stage: at(11, <CollinMovie />),
    takeaway: 'Check correlations and VIF; drop or combine duplicated information.',
  },
  {
    title: 'The whole pipeline, and common questions',
    body: (
      <>
        <p>{`Put it together: ${D.PIPE.raw} raw rows become ${D.PIPE.dedup} after duplicates and ${D.PIPE.clean} after the typo is removed, then split into ${D.PIPE.train} train and ${D.PIPE.test} test. Blanks are filled and flagged, columns scaled and encoded, new columns built, and ${D.PIPE.features} candidate features are cut to ${D.PIPE.kept}. Row-level cleaning (copies, known errors) can happen before the split; anything that learns a statistic is fit on train only.`}</p>
        <dl className="lsn-qa"><dt>Mean or median imputation?</dt><dd>Median for skewed columns or when outliers exist, mean for symmetric ones, mode for categories; a model or k-NN when columns are related.</dd></dl>
        <dl className="lsn-qa"><dt>What is data leakage?</dt><dd>Information from validation or test data (or the future, or the target) reaching training, for example fitting a scaler before the split or target-encoding without leaving the row out.</dd></dl>
        <dl className="lsn-qa"><dt>Do trees need scaling or one-hot?</dt><dd>Not scaling. Trees only compare values inside one column. Encoding is still needed for text categories in most libraries.</dd></dl>
        <dl className="lsn-qa"><dt>Standardisation or min-max?</dt><dd>Standardise by default; min-max for bounded inputs; robust scaling if outliers stay in.</dd></dl>
        <dl className="lsn-qa"><dt>How do you handle an imbalanced or very rare category?</dt><dd>Group rare values into "other", or use target encoding with smoothing computed out-of-fold.</dd></dl>
      </>
    ),
    stage: at(12, <PipelineMovie />),
    takeaway: 'Clean rows, split, then fit every learned step on train only, in one pipeline.',
  },
];

export default function LcDataPreprocessing({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
