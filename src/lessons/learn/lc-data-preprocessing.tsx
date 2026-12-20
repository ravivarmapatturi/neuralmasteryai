import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { CleanMovie, EncodeMovie, HI, IQR, MED_SIZE, MU, OutlierMovie, Q1, Q3, ScaleMovie, SD } from '../three/learn/PrepScenes';

const FLOW = ['Missing & duplicates', 'Outliers', 'Scaling', 'Encoding & leakage'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Data pre-processing flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Missing values and duplicates',
    body: (
      <>
        <p className="lsn-definition"><b>Data pre-processing</b> turns raw data into clean numeric features a model can learn from: handling <b>missing values</b>, removing <b>duplicates</b>, treating <b>outliers</b>, <b>scaling</b> numeric features, <b>encoding</b> categories, and doing all of it without <b>leaking</b> test data into training.</p>
        <p><b>In plain words:</b> fix the holes, remove the copies, check the strange values, and put every column into a form the model can use.</p>
        <p>{`Our raw table has 10 houses. Two sizes are missing: we fill them with the median size of the others, ${MED_SIZE} m² (median rather than mean, so one huge house cannot drag it). Other options: drop the row (if few are missing), the mode for categories, or a model-based imputer; add a "was missing" flag if missingness itself carries information. Row 6 is an exact copy of row 2, so it is dropped: duplicates would count twice in training and can leak into the test set.`}</p>
      </>
    ),
    stage: at(0, <CleanMovie />),
    takeaway: 'Impute missing values (median for skewed numbers), drop exact duplicates.',
  },
  {
    title: 'Outliers: detect, then decide',
    body: (
      <>
        <p>{`The IQR rule: Q1 = ${Q1}, Q3 = ${Q3}, IQR = ${IQR}; anything above Q3 + 1.5·IQR = ${HI} (or below Q1 − 1.5·IQR) is flagged. One price, ₹410 lakh, is far above. The z-score rule (|z| > 3) is the other common test, but in small samples one extreme value inflates the standard deviation and can hide itself.`}</p>
        <p>Then decide, do not delete blindly: a data-entry error (an extra 0) is fixed or removed; a real but rare house can be kept, capped at the fence (winsorizing), or handled with a log transform or a robust model. Here it is capped.</p>
      </>
    ),
    stage: at(1, <OutlierMovie />),
    takeaway: 'Flag with IQR or z-score; fix errors, cap or transform real extremes.',
  },
  {
    title: 'Feature scaling: standardization and normalization',
    body: (
      <>
        <p>{`Features on very different scales (size in hundreds, bedrooms 1–5) distort distance-based models (k-NN, k-means, SVM) and slow gradient descent. Standardization: z = (x − mean) / sd, here mean ${MU.toFixed(1)} and sd ${SD.toFixed(1)}: centred at 0 with spread 1. Normalization (min-max): (x − min) / (max − min), squeezed into 0–1, sensitive to outliers.`}</p>
        <p>Tree-based models (decision trees, random forests, boosting) do not need scaling: they only compare values within one feature.</p>
      </>
    ),
    stage: at(2, <ScaleMovie />),
    takeaway: 'Standardize (mean 0, sd 1) or min-max (0–1) for distance- and gradient-based models.',
  },
  {
    title: 'Encoding categories, and fitting on training data only',
    body: (
      <>
        <p><b>One-hot encoding</b> turns a category like city into one 0/1 column per value, so the model does not invent an order (Delhi &lt; Mumbai &lt; Pune would be meaningless). Drop one column for plain linear regression to avoid perfect multicollinearity (the dummy-variable trap). Ordered categories (small/medium/large) can use <b>ordinal encoding</b>; very many categories use frequency or target encoding.</p>
        <p>The most important rule: split first, then <b>fit</b> every imputer, scaler and encoder on the <b>training rows only</b> and just <b>apply</b> them to validation and test rows. Fitting on all data leaks information about the test set and makes scores look better than they will be in production. In scikit-learn a Pipeline with a ColumnTransformer enforces this.</p>
        <dl className="lsn-qa"><dt>Mean or median imputation?</dt><dd>Median for skewed data or when outliers exist; mean for roughly symmetric data.</dd></dl>
        <dl className="lsn-qa"><dt>What is data leakage?</dt><dd>Information from the validation/test data (or the future) reaching training, e.g. fitting a scaler before the split.</dd></dl>
      </>
    ),
    stage: at(3, <EncodeMovie />),
    takeaway: 'One-hot for nominal categories; fit transforms on train, apply to test.',
  },
];

export default function LcDataPreprocessing({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
