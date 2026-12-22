import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { FamilyMovie, FitMovie, GridMovie, IdeaMovie, LossMovie, SplitMovie, TableMovie, TwoTasksMovie } from '../three/learn/IntroStory';
import { BEST_MODEL, BOOST, DEMO, DESC, DIST_RANGE, FAST_RATE, LIN1, LIN3, MEAN_BASE, MODEL, MODELS, POLYS, POLY_BEST, PRICE_RANGE, SIZE_RANGE, SMALL, SPLIT, SUP, SUP_BASE, SVM, TEST, VAL, pct } from '../three/learn/introStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const FLOW = ['The idea', 'Features and labels', 'Two kinds of answer', 'Loss', 'Split', 'Under and over', 'Lines and curves', 'Neighbours and margins', 'Trees', 'All side by side', 'Choosing'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Supervised learning flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const m = (k: string) => MODEL(k);
const [logi, bayes, knn, svm, tree, forest, boost] = ['logistic', 'bayes', 'knn', 'svm', 'tree', 'forest', 'boost'].map(m);
const p0 = POLYS[0], p1 = POLYS[1], p3 = POLYS[2], p9 = POLYS[3];
const wrongKnn = Math.round((1 - knn.val) * SPLIT.val);
const best = BEST_MODEL;
const solved = SUP.filter((f) => f.fast).length;

const STEPS: LessonStep[] = [
  {
    title: 'What supervised learning is',
    body: (
      <>
        <p className="lsn-definition"><b>Supervised learning</b> learns from examples that already carry the right answer. Each example is an input <b>x</b> (the features) paired with a known target <b>y</b> (the label), and the goal is a function <b>f</b> such that f(x) is close to y, including for inputs it has never seen.</p>
        <p><b>In plain words:</b> show the computer many solved problems, let it work out the pattern, then give it a new one and see how well it answers.</p>
        <p>{`One small dataset runs through this whole page: ${SUP.length} flats that have been sold. For each flat we know its size (between ${SIZE_RANGE[0]} and ${SIZE_RANGE[1]} square metres), how far it is from the city centre (${DIST_RANGE[0]} to ${DIST_RANGE[1]} km) and its age. We also know what happened: the price it sold for (₹${PRICE_RANGE[0]} to ₹${PRICE_RANGE[1]} lakh) and whether it sold within a month.`}</p>
        <p>{`On the stage the first four training flats teach the box f. Then a new flat arrives, ${DEMO.size} square metres, ${DEMO.dist} km from the centre and ${DEMO.age} years old, and f answers with a price of about ₹${f1(DEMO.price)} lakh. This page is a map: it introduces the vocabulary, then tours the main families of methods, and each one has its own full lesson.`}</p>
      </>
    ),
    stage: at(0, <IdeaMovie />),
    takeaway: 'Supervised = learn f from solved examples so that f(x) is close to y on new x.',
  },
  {
    title: 'Features go in, labels come out',
    body: (
      <>
        <p>Every row of the table is one example. The blue columns are the <b>features</b>, the facts we will always have when a new flat shows up. The orange columns are the <b>labels</b>, the things we want to predict, and which we only know for flats that are already sold.</p>
        <p>{`Notice there are two labels. The price is a number. "Sold fast" is a yes or no: ${solved} of the ${SUP.length} flats sold within a month, which is ${pct(solved / SUP.length)}. The kind of label decides the kind of problem, the kind of loss, and the metrics, so it is the first thing to look at in any new project.`}</p>
        <p>Features can be numbers, categories, text or pixels; they just have to be turned into numbers before a model sees them. The <a href="/lessons/lc-data-preprocessing">data preprocessing lesson</a> covers that step.</p>
      </>
    ),
    stage: at(1, <TableMovie />),
    takeaway: 'Features = what we know up front. Labels = the answer we want. Their type picks the problem.',
  },
  {
    title: 'Regression and classification, on the same flats',
    body: (
      <>
        <p>A number label gives <b>regression</b>. A category label gives <b>classification</b>. On the left of the stage, a straight line is fitted to price against size. On the right the same flats are placed by size and distance, coloured by whether they sold fast, and a classifier paints its boundary: orange territory is where it says "sold fast".</p>
        <p>{`Both fits are real. The line is price ≈ ${f1(LIN1.b)} + ${f2(LIN1.w)} × size, and on ${SPLIT.val} flats held back it misses by about ₹${f1(LIN1.val)} lakh. Predicting the average price for every flat would miss by ₹${f1(MEAN_BASE.val)} lakh, so the line has learned something. Using size, distance and age together brings the miss down to ₹${f1(LIN3.val)} lakh. The classifier on the right is a k-nearest-neighbours model (more on it below), and it gets ${pct(knn.val)} of the held-back flats right.`}</p>
        <p>The rings mark flats the model never trained on. Judging on those is what the rest of the page is about. Deeper lessons: <a href="/lessons/lc-linear-regression">linear regression</a> for the line, <a href="/lessons/lc-logistic-regression">logistic regression</a> for the simplest classifier.</p>
      </>
    ),
    stage: at(2, <TwoTasksMovie />),
    takeaway: 'Number out → regression (a line or curve). Category out → classification (a boundary).',
  },
  {
    title: 'Training means making the loss small',
    body: (
      <>
        <p>A model starts with a guess and needs a score for how wrong it is. That score is the <b>loss</b>. For prices the usual choice is the mean squared error: take each miss, square it, average.</p>
        <Tex block>{String.raw`L(w)=\frac{1}{n}\sum_{i=1}^{n}\big(y_i-w\,x_i\big)^{2}`}</Tex>
        <p>{`Training is a search for the slope w with the smallest loss. Gradient descent does it by feeling which way is downhill and stepping that way. Start from a slope of ${f2(DESC.w0)} (the line tilts the wrong way) and the loss is ${f2(DESC.steps[0].loss)}, which is a typical miss of ₹${f1(DESC.steps[0].rmse)} lakh. One step later the loss is ${f2(DESC.steps[1].loss)}, after four steps ${f2(DESC.steps[4].loss)}, and after sixteen it has settled at ${f3(DESC.steps[16].loss)}, a typical miss of ₹${f1(DESC.steps[16].rmse)} lakh. The lowest possible is ${f3(DESC.lossBest)}, so the walk got there.`}</p>
        <p>Use the step buttons on the stage. Left: the line and its red gaps shrink. Right: the dot rolls down the bowl. Every method on this page, from a straight line to a boosted forest, is some loss plus some way to lower it. Classification uses a different loss, one that punishes confident wrong answers heavily; the <a href="/lessons/lc-logistic-regression">logistic regression lesson</a> shows it.</p>
      </>
    ),
    stage: at(3, <LossMovie />),
    takeaway: 'Loss = one number for how wrong the model is. Training = moving the parameters downhill on it.',
  },
  {
    title: 'Split before you train',
    body: (
      <>
        <p>A model can score perfectly by memorising the answers it was shown, which says nothing about new flats. So the data is divided before anything else, and the parts have different jobs.</p>
        <ul>
          <li>{`Training set, ${SPLIT.train} flats: the model learns from these and only these.`}</li>
          <li>{`Validation set, ${SPLIT.val} flats: used to compare ideas, such as which model or how flexible. It is allowed to influence your choices.`}</li>
          <li>{`Test set, ${SPLIT.test} flats: locked away until the very end and used once to report the final number.`}</li>
        </ul>
        <p>The split is random here. For data in time order, such as sales over the years, split by date instead, or the model will peek into the future. When data is scarce, cross-validation repeats the split several ways and averages. The <a href="/lessons/lc-generalization-overfitting-regularization">generalisation lesson</a> and the <a href="/lessons/lc-model-evaluation-metrics">evaluation metrics lesson</a> go further.</p>
      </>
    ),
    stage: at(4, <SplitMovie />),
    takeaway: 'Train to learn, validate to choose, test once to report.',
  },
  {
    title: 'Too simple, just right, too flexible',
    body: (
      <>
        <p>{`How flexible should the model be? Take only ${SMALL.length} of the training flats and fit price against size with curves of increasing wiggliness. The numbers below are typical misses in ₹ lakh, on the 12 flats it learned from and on the ${SPLIT.val} it did not.`}</p>
        <ul>
          <li>{`A flat line (degree 0): ${f1(p0.train)} on training, ${f1(p0.val)} on new flats. It ignores size completely, so it is bad everywhere. This is `}<b>underfitting</b>.</li>
          <li>{`A straight line (degree 1): ${f1(p1.train)} and ${f1(p1.val)}. Both small and close together.`}</li>
          <li>{`A cubic (degree 3): ${f1(p3.train)} and ${f1(p3.val)}. Slightly better on training, already slightly worse on new flats.`}</li>
          <li>{`A degree-9 curve: ${f1(p9.train)} on training but ${f1(p9.val)} on new flats. It threads through the 12 points and swings wildly in between. This is `}<b>overfitting</b>.</li>
        </ul>
        <p>{`Training error alone would always pick the wiggliest curve. Validation error picks degree ${POLY_BEST.degree}. The gap between the two errors is the warning sign. The usual cures are more data, a simpler model, or a penalty on large weights (regularisation): see the <a href="/lessons/lc-generalization-overfitting-regularization">generalisation lesson</a>, and <a href="/lessons/lc-ridge-regression">ridge</a>, <a href="/lessons/lc-lasso-regression">lasso</a> and <a href="/lessons/lc-elastic-net">elastic net</a> for the penalties.`}</p>
      </>
    ),
    stage: at(5, <FitMovie />),
    takeaway: 'Underfit: bad everywhere. Overfit: great on training, bad on new data. Choose on validation.',
  },
  {
    title: 'The family tour: lines and probabilities',
    body: (
      <>
        <p>{`Now seven classifiers for "sold fast", all on the same ${SPLIT.train} training flats and the same ${SPLIT.val} held-back flats, each drawn as a decision boundary. Guessing "slow" for every flat would already be right ${pct(1 - mean(VAL.map((h) => h.fast)))} of the time, so that is the bar to beat.`}</p>
        <p>{`Logistic regression draws a straight boundary: one side gets a probability above one half, the other below. Here it scores ${pct(logi.val)} on held-back flats, no better than guessing "slow". That is not a bug: flats sell fast when they are mid-sized, a band in the middle, and no single straight line can enclose a band. Naive Bayes models each class with simple bell curves, which allows a curved edge, and reaches ${pct(bayes.val)}. It is very quick to train and works well on text, where it is less constrained. A model's shape matters more than how clever its training is.`}</p>
        <p>{`Switch between the two on the stage. Full lessons: `}<a href="/lessons/lc-logistic-regression">logistic regression</a>{`, `}<a href="/lessons/lc-naive-bayes-lda-qda">naive Bayes, LDA and QDA</a>{`, and `}<a href="/lessons/lc-sgd-classifier-regressor">SGD classifiers</a>{` for training either one on very large data.`}</p>
      </>
    ),
    stage: at(6, <FamilyMovie keys={['logistic', 'bayes']} />),
    takeaway: 'A straight boundary cannot trap a band. The model family limits what can be learned.',
  },
  {
    title: 'The family tour: neighbours and margins',
    body: (
      <>
        <p>{`k-nearest neighbours has no training step at all. To judge a new flat it finds the 5 most similar training flats and takes a vote. Its boundary follows the data wherever the votes change, and it scores ${pct(knn.val)} on held-back flats, getting ${wrongKnn} of ${SPLIT.val} wrong. The cost is that every prediction compares against the whole training set, and "similar" depends entirely on how the features are scaled.`}</p>
        <p>{`A support vector machine looks for the boundary with the widest empty margin between the classes, and with an RBF kernel that boundary can curve around groups. Only the ${SVM.nsv} training flats near the edge, called support vectors, shape it. It scores ${pct(svm.val)} here.`}</p>
        <p>{`Both land well above the ${pct(1 - mean(VAL.map((h) => h.fast)))} guessing bar and well above logistic regression, because they can draw curved shapes. Their lessons: `}<a href="/lessons/lc-k-nearest-neighbors">k-nearest neighbours</a>{` and `}<a href="/lessons/lc-support-vector-machines">support vector machines</a>{`.`}</p>
      </>
    ),
    stage: at(7, <FamilyMovie keys={['knn', 'svm']} />),
    takeaway: 'k-NN votes among similar flats. SVM finds the widest margin; a kernel lets it curve.',
  },
  {
    title: 'The family tour: trees, forests and boosting',
    body: (
      <>
        <p>{`A decision tree asks a chain of yes/no questions about one feature at a time, such as "is the size above 80?", so its regions are boxes. A tree of depth 3 scores ${pct(tree.val)} on held-back flats and ${pct(tree.train)} on its own training flats. Trees are easy to read and need no feature scaling, but one deep tree is unstable.`}</p>
        <p>{`A random forest grows 40 trees on shuffled copies of the data and averages their votes; the average is smoother and steadier (${pct(forest.val)} held back). Boosting instead grows small trees one after another, each fixing the mistakes of the ones before; ${BOOST.rounds} rounds fitted the training flats ${pct(boost.train)} correctly, but only ${pct(boost.val)} of the held-back flats. That is the overfitting gap from the last section appearing in a real model, and exactly what the validation set is for.`}</p>
        <p>With only 24 held-back flats, one flat is worth about 4 percentage points, so small differences between models here are noise. On real, larger tables of rows and columns, tree ensembles are usually the strongest default. Lessons: <a href="/lessons/lc-decision-tree">decision trees</a>, <a href="/lessons/lc-random-forest">random forests</a>, <a href="/lessons/lc-boosting">boosting</a> and <a href="/lessons/lc-xgboost-lightgbm-catboost">XGBoost, LightGBM and CatBoost</a>.</p>
      </>
    ),
    stage: at(8, <FamilyMovie keys={['tree', 'forest', 'boost']} />),
    takeaway: 'Trees ask questions, forests average many trees, boosting adds trees that fix earlier mistakes.',
  },
  {
    title: 'All seven on one page',
    body: (
      <>
        <p>{`Here are all the boundaries together. The held-back accuracies, from the table: ${MODELS.map((x) => `${x.name.split(' (')[0]} ${pct(x.val)}`).join(', ')}. The best of them on validation is ${best.name.split(' (')[0]}.`}</p>
        <p>{`The test set has stayed locked so far. Its accuracies: ${MODELS.map((x) => `${x.name.split(' (')[0]} ${pct(x.test)}`).join(', ')}. They are lower than the validation scores for the models that did best there, because picking the winner on validation flatters it a little. This is why the test set is looked at only once: it tells you what to expect on future flats, while the validation number was partly used up for choosing.`}</p>
        <p>{`The same ${TEST.length} test flats also give the regression line its final report, a typical miss of ₹${f1(LIN1.test)} lakh, close to its validation figure of ₹${f1(LIN1.val)} lakh. A small gap between validation and test is what a trustworthy pipeline looks like.`}</p>
      </>
    ),
    stage: at(9, <GridMovie />),
    takeaway: 'Same data, different shapes, different errors. Choose on validation, report once on test.',
  },
  {
    title: 'How to choose, and common questions',
    body: (
      <>
        <table>
          <thead><tr><th>If you have…</th><th>Start with</th><th>Why</th></tr></thead>
          <tbody>
            <tr><td>A number to predict, a roughly straight relation</td><td><a href="/lessons/lc-linear-regression">Linear regression</a>, then ridge or lasso</td><td>Fast, readable, hard to overfit</td></tr>
            <tr><td>A yes/no and you want probabilities</td><td><a href="/lessons/lc-logistic-regression">Logistic regression</a></td><td>Calibrated baseline, but straight boundary only</td></tr>
            <tr><td>Rows and columns of mixed features</td><td><a href="/lessons/lc-random-forest">Random forest</a> or <a href="/lessons/lc-boosting">boosting</a></td><td>Strong with little tuning, no scaling</td></tr>
            <tr><td>Few rows, clear margin, many features</td><td><a href="/lessons/lc-support-vector-machines">SVM</a></td><td>Works well on small, clean data</td></tr>
            <tr><td>Little data and a need to explain each case</td><td><a href="/lessons/lc-k-nearest-neighbors">k-NN</a> or <a href="/lessons/lc-decision-tree">a shallow tree</a></td><td>Easy to point at neighbours or rules</td></tr>
            <tr><td>Text with simple counts, tiny training time</td><td><a href="/lessons/lc-naive-bayes-lda-qda">Naive Bayes</a></td><td>Quick and surprisingly competitive</td></tr>
          </tbody>
        </table>
        <p>{`Always start with a baseline (the average, or "slow" for everyone: ${pct(SUP_BASE.majority)} here), then a simple model, and only then something more complex that earns its place on validation. Then check the numbers with the right metric: accuracy hides a lot when one class is rare (${pct(FAST_RATE.all)} of flats sold fast here); see the `}<a href="/lessons/lc-model-evaluation-metrics">evaluation metrics lesson</a>{`.`}</p>
        <dl className="lsn-qa"><dt>Regression or classification?</dt><dd>Look at the label: a number is regression, a category is classification.</dd></dl>
        <dl className="lsn-qa"><dt>Why a separate test set?</dt><dd>{`Every choice made by looking at validation results uses them up slightly. Only untouched flats give an honest estimate: here ${pct(best.val)} on validation but ${pct(best.test)} on test for the best model.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do I spot overfitting?</dt><dd>{`Training error keeps falling while validation error rises. The degree-9 curve had a training miss of ${f1(p9.train)} but ${f1(p9.val)} on new flats.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why did logistic regression fail here?</dt><dd>{`Its boundary is a straight line, and the pattern is a band (${pct(logi.val)} versus ${pct(knn.val)} for k-NN). A model can only learn shapes it is able to draw.`}</dd></dl>
        <dl className="lsn-qa"><dt>Is the model with the best score always the right choice?</dt><dd>Not when scores differ by less than the noise of a small validation set. Prefer the simpler, faster or more explainable one when the scores are close.</dd></dl>
        <dl className="lsn-qa"><dt>What if there are no labels?</dt><dd>Then you are in <a href="/lessons/lc-unsupervised-learning">unsupervised learning</a>, the next lesson in this section.</dd></dl>
      </>
    ),
    stage: at(10, <GridMovie />),
    takeaway: 'Baseline first, then simple, then complex; choose on validation and report once on test.',
  },
];

function mean(xs: number[]) { return xs.reduce((a, b) => a + b, 0) / xs.length; }

export default function LcSupervisedLearning({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
