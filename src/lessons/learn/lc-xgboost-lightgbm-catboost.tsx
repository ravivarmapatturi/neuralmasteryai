import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { GbmCatMovie, GbmDefMovie, GbmEfbMovie, GbmGainMovie, GbmGhMovie, GbmGossMovie, GbmGrowMovie, GbmHistMovie, GbmKnobMovie, GbmLamGamMovie, GbmRecapMovie, GbmSparseMovie } from '../three/learn/GbmLibStory';
import {
  BEST2, BINS, CAT_ENC, CAT_COUNTS, CAT_PRIOR, CAT_ROWS, CATS, CAT_TEST, EFB, EFB_NAMES, EFB_ROWS, EXACT, EXACT_BEST, F0C, GAMS, GOSS_A, GOSS_B, GOSS_ERR, GOSS_EST, GOSS_FULL, GOSS_N, GOSS_SPLIT,
  GOSS_TOP, GOSS_SAMPLE, GOSS_USED, GOSS_WEIGHT, G2, H2, HIST, HP_ETA, HP_ROUNDS, LAM_ROWS, LEAF_BUDGET, LEAFW, LEVEL, LTEST, LTRAIN, LVAL, OBJ, P0, PLAIN_F0, PRICEY_T, RECAP, ROWS2, SPARSE, SYM,
  TREE1, UNIQUE_VALUES, XO, BIG, hpGet,
} from '../three/learn/gbmLibStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const sg = (v: number, d = 2) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d);
const FLOW = ['Three libraries', 'Plain boosting', 'g and h', 'Leaf weight and gain', 'λ and γ', 'Histograms', 'Missing values', 'Leaf-wise growth', 'GOSS', 'EFB', 'CatBoost', 'Hyperparameters', 'Which to pick'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Boosting libraries flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const nPricey = ROWS2.filter((r) => r.y === 1).length;
const [h4, h8, h16, h32] = [HIST[0], HIST[1], HIST[2], HIST[3]];
const bundleText = EFB.bundles.map((b) => `(${b.map((f) => EFB_NAMES[f]).join(', ')})`).join(', ');
const nSampledSmall = GOSS_N - GOSS_TOP;
const lamBetter = (a: number, b: number) => (a < b ? 'lower' : 'higher');
const naiveGap = CAT_ENC.trainNaive - CAT_ENC.testNaive, ordGap = CAT_ENC.trainOrdered - CAT_ENC.testOrdered;
const singles = CAT_COUNTS.filter((n) => n === 1).length;
const KN = (d: number, l: number) => hpGet(d, l);
const k11 = KN(1, 1), k21 = KN(2, 1), k31 = KN(3, 1), k20 = KN(2, 0), k210 = KN(2, 10), k30 = KN(3, 0);
const lastLevel = LEVEL.steps, lastLeaf = LEAFW.steps;
const mid = 3;
const leafLeads = LEAFW.train[mid] < LEVEL.train[mid];
const finalLeafLower = LEAFW.train[lastLeaf] < LEVEL.train[lastLevel];
const objGain = OBJ.root - OBJ.split;
const lam0 = LAM_ROWS[0], lam1 = LAM_ROWS[1], lam5 = LAM_ROWS[2], lam20 = LAM_ROWS[3];
const nPrunedByLam = LAM_ROWS.filter((r) => r.raw - GAMS[1] <= 0).length;

const STEPS: LessonStep[] = [
  {
    title: 'Three production gradient-boosting libraries',
    body: (
      <>
        <p className="lsn-definition"><b>XGBoost, LightGBM and CatBoost</b> are three production libraries for gradient-boosted decision trees. They run the same loop as plain boosting (fit a small tree to what the model still gets wrong, add a fraction of it, repeat), but each one adds engineering and maths upgrades that make the loop faster, more stable and better with real tabular data.</p>
        <p>Plain boosting has three weak spots. A leaf built from a handful of rows reacts too strongly to noise. Trying every possible split point is slow when there are millions of rows. And categories such as a neighbourhood name have no sensible number to put into a tree. The libraries answer these in different ways:</p>
        <ul>
          <li><b>XGBoost</b> uses the first and second derivative of the loss, puts a penalty on tree size and leaf weights, and has a rule for missing values.</li>
          <li><b>LightGBM</b> sorts feature values into bins, grows trees leaf by leaf, and skips rows and features it does not need.</li>
          <li><b>CatBoost</b> encodes categories in an order that stops the label leaking into the feature, and builds symmetric trees.</li>
        </ul>
        <p>{`We follow one running example: the ${LTRAIN.length} training houses from the boosting lesson, plus a larger table of ${BIG.length} listings when speed matters.`}</p>
      </>
    ),
    stage: at(0, <GbmDefMovie />),
    takeaway: 'Same boosting loop; better maths, speed and categorical handling.',
  },
  {
    title: 'Recap: one round of plain gradient boosting',
    body: (
      <>
        <p>{`Start from the mean price, F₀ = ₹${f1(PLAIN_F0)} L. The sticks are the residuals (actual price minus the guess). A depth-1 tree fitted to those residuals asks "size ≤ ${RECAP.s1.th} m²?" and answers ${sg(RECAP.s1.l, 1)} for small houses and ${sg(RECAP.s1.r, 1)} for large ones. We add η = ${RECAP.eta} of it, and the training MSE falls from ${f1(RECAP.train0)} to ${f1(RECAP.train1)}.`}</p>
        <p>That is the whole of plain gradient boosting in a few seconds. Two things in it are loose. The leaf value is just the average error, with nothing to stop a leaf with two houses from trusting those two houses. And "the best question" was found by trying every cut and measuring squared error, with no penalty for making the tree bigger. The next steps tighten exactly these two points.</p>
      </>
    ),
    stage: at(1, <GbmRecapMovie />),
    takeaway: 'Plain boosting: mean, fit residuals, add η of the tree; leaves are unregularised.',
  },
  {
    title: 'XGBoost looks at the slope and the curvature',
    body: (
      <>
        <p>{`Plain boosting only uses the residual, which is the first derivative (slope) of the loss. XGBoost also uses the second derivative (curvature). For every row it keeps two numbers: the gradient g and the hessian h. To make both visible we turn the houses into a yes/no question, "is the price at least ₹${PRICEY_T} L?" (${nPricey} of ${ROWS2.length} houses say yes), and use log loss.`}</p>
        <p>{`With a predicted probability p and the true answer y (0 or 1), g = p − y and h = p(1 − p). Round 1 started from p₀ = ${f2(P0)} (log-odds ${f2(F0C)}) and split at size ≤ ${TREE1.root.split!.th} m² into leaves of ${TREE1.root.left!.n} and ${TREE1.root.right!.n} houses. Round 2, drawn here, begins from the updated probabilities. The ${ROWS2.filter((r) => r.g > 0.5).length} small houses that really are cheap but still get a positive p have big positive g (their prediction is too high). The rows the model already agrees with have small g and a small h.`}</p>
        <p>{`Read h as "how much should I trust a step here": a row near p = 0.5 has h close to 0.25 (largest), a row the model is sure about has h near 0. Together, G = Σg = ${sg(G2, 3)} and H = Σh = ${f3(H2)} summarise any group of rows, and the next two steps use only these sums. For squared error h is always 1, which is why plain boosting could ignore it.`}</p>
      </>
    ),
    stage: at(2, <GbmGhMovie />),
    takeaway: 'g = slope of the loss, h = curvature; every row carries both.',
  },
  {
    title: 'The best leaf weight and the split gain',
    body: (
      <>
        <p>XGBoost adds a penalty to the loss for a tree with T leaves and leaf weights w:</p>
        <Tex block>{String.raw`\mathcal{L} = \sum_i \ell(y_i,\hat y_i) + \gamma\,T + \tfrac12 \lambda \lVert w\rVert^2`}</Tex>
        <p>Approximating the loss with g and h and minimising over one leaf gives a closed form. For a leaf holding the rows with sums G and H:</p>
        <Tex block>{String.raw`w^* = -\frac{G}{H+\lambda}\qquad \text{gain} = \tfrac12\left[\frac{G_L^2}{H_L+\lambda}+\frac{G_R^2}{H_R+\lambda}-\frac{(G_L+G_R)^2}{H_L+H_R+\lambda}\right]-\gamma`}</Tex>
        <p>{`Take the cut "size ≤ ${BEST2.th} m²" on round 2, with λ = ${XO.lam} and γ = 0. The left side holds ${BEST2.nL} houses with G_L = ${sg(BEST2.GL, 3)} and H_L = ${f3(BEST2.HL)}; the right side holds ${BEST2.nR} houses with G_R = ${sg(BEST2.GR, 3)} and H_R = ${f3(BEST2.HR)}. The leaf weights are w*_L = ${sg(OBJ.wL, 3)} and w*_R = ${sg(OBJ.wR, 3)}, and the gain is ${f3(BEST2.raw)}. Without the cut, the one leaf would get ${sg(OBJ.wRoot, 3)}. The objective drops from ${f3(OBJ.root)} to ${f3(OBJ.split)}, a change of ${f3(objGain)}, which is the same number as the gain.`}</p>
        <p>XGBoost computes this gain for every candidate cut and takes the largest. Press the pills to compare: the middling and worst cuts have smaller gains, so the best cut wins.</p>
      </>
    ),
    stage: at(3, <GbmGainMovie />),
    takeaway: 'w* = −G/(H+λ); gain = ½[score_L + score_R − score_parent] − γ.',
  },
  {
    title: 'λ shrinks the leaves, γ prunes the splits',
    body: (
      <>
        <p>{`Both penalties sit in the formulas above. λ is in every denominator. For this cut the left leaf is ${sg(lam0.wL, 2)} at λ = 0, ${sg(lam1.wL, 2)} at λ = ${lam1.lam}, ${sg(lam5.wL, 2)} at λ = ${lam5.lam} and ${sg(lam20.wL, 2)} at λ = ${lam20.lam}; the right leaf goes ${sg(lam0.wR, 2)}, ${sg(lam1.wR, 2)}, ${sg(lam5.wR, 2)}, ${sg(lam20.wR, 2)}. A leaf with a small H is shrunk the most, which is exactly the leaf we trust least. λ also lowers the gain itself, from ${f2(lam0.raw)} to ${f2(lam20.raw)}.`}</p>
        <p>{`γ is a flat price per extra leaf. A split survives only if gain − γ is positive. With γ = ${GAMS[1]} the cut survives at λ = 0 and λ = ${lam1.lam}${nPrunedByLam > 0 ? `, but ${nPrunedByLam} of the 4 λ settings leave a gain below ${GAMS[1]} and the split is pruned` : ''}; with γ = ${GAMS[2]} it is pruned in ${LAM_ROWS.filter((r) => r.raw - GAMS[2] <= 0).length} of the 4 cases. A pruned split leaves a single leaf, so γ decides how big a tree is allowed to grow without any depth limit.`}</p>
        <p>Press the pills for λ and γ and read the verdict under the bars.</p>
      </>
    ),
    stage: at(4, <GbmLamGamMovie />),
    takeaway: 'λ shrinks weights (small-H leaves most); γ removes splits whose gain is too small.',
  },
  {
    title: 'Histogram split finding: scan bins, not every value',
    body: (
      <>
        <p>{`Trying a cut between every pair of distinct values costs one pass per candidate. On ${BIG.length} listings with ${UNIQUE_VALUES} different sizes that is ${EXACT.length} candidate cuts for one feature at one node; with hundreds of features and many nodes, it adds up. The fast libraries first put every feature into bins (a histogram of g and h per bin) and only try the bin edges. XGBoost calls this the hist method, LightGBM does it by default with 255 bins.`}</p>
        <p>{`The exact scan finds its best cut at ${f1(EXACT_BEST.th)} m² with gain ${Math.round(EXACT_BEST.raw)}. With equal-count (quantile) bins: ${BINS[0]} bins try ${h4.evals} cuts and keep ${(h4.kept * 100).toFixed(1)}% of that gain; ${BINS[1]} bins try ${h8.evals} cuts (${(h8.kept * 100).toFixed(1)}%); ${BINS[2]} bins try ${h16.evals} (${(h16.kept * 100).toFixed(1)}%); ${BINS[3]} bins try ${h32.evals} (${(h32.kept * 100).toFixed(1)}%). At ${BINS[2]} bins that is ${EXACT.length - h16.evals} fewer evaluations for nearly the same split.`}</p>
        <p>Binning also lets a child's histogram be computed by subtracting its sibling's from the parent's, so only the smaller child is ever scanned. Press the pills to see how the chosen cut moves toward the exact one as bins get finer.</p>
      </>
    ),
    stage: at(5, <GbmHistMovie />),
    takeaway: 'Bin once, scan the bin edges: far fewer candidates, almost the same split.',
  },
  {
    title: 'Missing values get a default direction',
    body: (
      <>
        <p>{`Suppose ${SPARSE.miss.length} of the ${ROWS2.length} houses have no size recorded. XGBoost does not fill them in. For each candidate cut it scores the visible rows, then tries sending all missing rows to the left and all to the right, and keeps the better of the two as that split's default direction.`}</p>
        <p>{`The ${SPARSE.miss.length} missing houses carry G = ${sg(SPARSE.Gm, 3)} and H = ${f3(SPARSE.Hm)}. The best cut among the visible houses is size ≤ ${SPARSE.best.th} m². Sending the missing rows left gives a gain of ${f3(SPARSE.best.gl)}; sending them right gives ${f3(SPARSE.best.gr)}. So ${SPARSE.best.dir} wins and is stored in the tree. At prediction time a missing size follows that arrow, so the model learned what "unknown" most resembles from the data.`}</p>
        <p>This costs nothing extra: only the non-missing rows are scanned, and the missing rows are added in as one more block of (G, H). It is the same reason sparse data (lots of zeros) is fast in these libraries.</p>
      </>
    ),
    stage: at(6, <GbmSparseMovie />),
    takeaway: 'Try missing → left and → right per split, keep the better one.',
  },
  {
    title: 'LightGBM: grow leaf by leaf',
    body: (
      <>
        <p>{`Level-wise growth (the XGBoost default) splits every node on a level before going deeper. LightGBM splits whichever current leaf has the biggest gain, wherever it is, until a leaf budget is used up. Here both build one tree for house price from size and age with the same budget of ${LEAF_BUDGET} leaves, on ${GROW_N()} training rows.`}</p>
        <p>{`Level-wise ends ${LEVEL.depth} levels deep and leaf-wise ${LEAFW.depth}, because leaf-wise keeps digging where the gain is. After ${mid} splits the training MSE is ${f1(LEVEL.train[mid])} for level-wise and ${f1(LEAFW.train[mid])} for leaf-wise (${leafLeads ? 'leaf-wise is ahead' : 'level-wise is ahead'}). After all ${lastLevel} splits it is ${f1(LEVEL.train[lastLevel])} against ${f1(LEAFW.train[lastLeaf])}, and the validation MSE is ${f1(LEVEL.val[lastLevel])} against ${f1(LEAFW.val[lastLeaf])}. ${finalLeafLower ? 'Leaf-wise fits the training rows better' : 'Here the greedy order did not end up ahead on training error'}, but a lopsided deep branch can chase noise: validation is ${lamBetter(LEAFW.val[lastLeaf], LEVEL.val[lastLevel])} for leaf-wise. That is why LightGBM has num_leaves, min_data_in_leaf and max_depth to limit it, especially on small data.`}</p>
      </>
    ),
    stage: at(7, <GbmGrowMovie />),
    takeaway: 'Leaf-wise spends the leaf budget where gain is largest; cap it on small data.',
  },
  {
    title: 'GOSS: keep the rows that matter',
    body: (
      <>
        <p>{`Rows with a tiny gradient are already well predicted, so they add little to a split's gain. Gradient-based one-side sampling keeps all of the biggest-gradient rows and only a random few of the rest. Here, with ${GOSS_N} rows: keep the top ${Math.round(GOSS_A * 100)}% by |g| (${GOSS_TOP} rows), draw ${GOSS_SAMPLE} rows (${Math.round(GOSS_B * 100)}% of all) from the other ${nSampledSmall}, and multiply the sampled rows' g and h by (1 − ${GOSS_A}) / ${GOSS_B} = ${GOSS_WEIGHT}, so that the small-gradient part still counts for its true share.`}</p>
        <p>{`The split at size ≤ ${GOSS_SPLIT.th} m² has gain ${Math.round(GOSS_FULL.raw)} on all ${GOSS_N} rows and ${Math.round(GOSS_EST.raw)} from the ${GOSS_USED} GOSS rows. One draw is noisy, so we repeated it ${300} times: the average error of the gain estimate is ${Math.round(GOSS_ERR.goss)} with GOSS and ${Math.round(GOSS_ERR.uniform)} with a plain random sample of the same ${GOSS_USED} rows. ${GOSS_ERR.goss < GOSS_ERR.uniform ? 'Keeping the large-gradient rows gives the better estimate.' : 'On this tiny example the two are close; GOSS pays off on larger data.'}`}</p>
      </>
    ),
    stage: at(8, <GbmGossMovie />),
    takeaway: 'GOSS: keep big-|g| rows, sample the rest with a compensating weight.',
  },
  {
    title: 'EFB: bundle features that are never on together',
    body: (
      <>
        <p>{`Wide, sparse tables (one-hot columns, flags) have many features that are almost never non-zero in the same row. Exclusive feature bundling merges such features into one. Our small table has ${EFB_ROWS} rows and ${EFB_NAMES.length} features with ${EFB.nonzero} non-zero cells. Three neighbourhood columns are one-hot, so exactly one of them is on in each row. Pool, garden and lift are rare flags.`}</p>
        <p>{`Greedy bundling tests each feature against existing bundles and joins the first one with no row where both are non-zero. ${EFB.conflictPairs.length} feature pairs conflict. The result is ${EFB.bundles.length} bundles, ${bundleText}. To keep the values apart, each feature in a bundle gets an offset equal to the size of the earlier ones (a feature with values 1 to 3 pushes the next one up by 3). The merged column is lossless: a value tells you which original feature it came from. ${EFB_NAMES.length} columns to build histograms for become ${EFB.bundles.length}.`}</p>
      </>
    ),
    stage: at(9, <GbmEfbMovie />),
    takeaway: 'EFB: merge mutually exclusive sparse features using value offsets.',
  },
  {
    title: 'CatBoost: categories without leaking the label',
    body: (
      <>
        <p>{`Add a neighbourhood to each of ${CAT_ROWS.length} houses (${CATS.map((c, i) => `${c} ${CAT_COUNTS[i]}`).join(', ')}). A tree needs a number, and the popular choice is target encoding: replace the neighbourhood by the average price of its houses. Done naively, each row's own price is inside its own feature. For the ${singles} neighbourhoods with a single house the encoding equals that house's price exactly, a perfect feature that tells the model nothing real.`}</p>
        <p>{`CatBoost shuffles the rows and encodes each row from the rows before it only: (sum of earlier same-neighbourhood prices + prior) / (their count + 1), with the overall mean ₹${f1(CAT_PRIOR)} L as the prior. The number the model trains on never contains the row's own label. Check it: the naive encoding correlates ${f2(CAT_ENC.trainNaive)} with price on the training rows but only ${f2(CAT_ENC.testNaive)} on ${CAT_TEST.length} new houses (gap ${f2(naiveGap)}). The ordered encoding gives ${f2(CAT_ENC.trainOrdered)} on training and ${f2(CAT_ENC.testOrdered)} on new houses (gap ${f2(ordGap)}). The honest feature looks weaker in training because it is not cheating.`}</p>
        <p>{`The third pill shows CatBoost's other signature, the symmetric (oblivious) tree: every node on a level asks the same question, so a depth-${SYM.levels.length} tree is ${SYM.levels.length} questions and a table of ${SYM.leaves.length} leaf values. A new house's yes/no answers are the bits of its leaf number, here ${SYM.bits.join('')} = leaf ${SYM.newLeaf}. Its training MSE is ${f1(SYM.loss)} against ${f1(LEVEL.train[lastLevel])} for a free-form tree with the same ${LEAF_BUDGET} leaves, so it fits less tightly, but it is very fast to evaluate and hard to overfit.`}</p>
      </>
    ),
    stage: at(10, <GbmCatMovie />),
    takeaway: 'Ordered statistics keep a row\'s own label out of its feature; symmetric trees are a lookup table.',
  },
  {
    title: 'The hyperparameters that matter',
    body: (
      <>
        <table>
          <thead><tr><th>Idea</th><th>XGBoost</th><th>LightGBM</th><th>CatBoost</th><th>Raise it and…</th></tr></thead>
          <tbody>
            <tr><td>Step size</td><td>learning_rate</td><td>learning_rate</td><td>learning_rate</td><td>learns faster, noisier</td></tr>
            <tr><td>Rounds</td><td>n_estimators + early_stopping_rounds</td><td>n_estimators + early_stopping</td><td>iterations + early_stopping_rounds</td><td>fits more; stop when validation stops improving</td></tr>
            <tr><td>Tree size</td><td>max_depth</td><td>num_leaves, max_depth</td><td>depth</td><td>more interactions, more overfit</td></tr>
            <tr><td>Smallest leaf</td><td>min_child_weight (sum of h)</td><td>min_child_samples</td><td>min_data_in_leaf</td><td>fewer tiny leaves</td></tr>
            <tr><td>Row sampling</td><td>subsample</td><td>bagging_fraction</td><td>subsample</td><td>less variance, less data per tree</td></tr>
            <tr><td>Column sampling</td><td>colsample_bytree</td><td>feature_fraction</td><td>rsm</td><td>trees differ more</td></tr>
            <tr><td>Penalties</td><td>reg_lambda, reg_alpha, gamma</td><td>lambda_l2, lambda_l1, min_gain_to_split</td><td>l2_leaf_reg</td><td>shrinks leaves, prunes splits</td></tr>
          </tbody>
        </table>
        <p>{`Two of them on our ${LTRAIN.length} houses, with η = ${HP_ETA} and up to ${HP_ROUNDS} rounds, stopping at the round with the best validation error. Depth 1, 2 and 3 at reg_lambda = 1 reach a best validation MSE of ${f1(k11.val[k11.best])} (round ${k11.best}), ${f1(k21.val[k21.best])} (round ${k21.best}) and ${f1(k31.val[k31.best])} (round ${k31.best}): deeper trees need fewer rounds, because each round does more. At depth 2, reg_lambda 0, 1 and 10 give ${f1(k20.val[k20.best])} (round ${k20.best}), ${f1(k21.val[k21.best])} (round ${k21.best}) and ${f1(k210.val[k210.best])} (round ${k210.best}). With no penalty, depth 3 drives the training error to ${f1(k30.train[HP_ROUNDS])} at round ${HP_ROUNDS} while validation is ${f1(k30.val[HP_ROUNDS])}; a large reg_lambda keeps both curves close but slow. With only ${LVAL.length} validation houses the differences are small and noisy, so treat the shape, not the digits, as the lesson.`}</p>
      </>
    ),
    stage: at(11, <GbmKnobMovie />),
    takeaway: 'Small η + early stopping; tune depth or leaves, then the penalties and sampling.',
  },
  {
    title: 'Which one to pick, and interview questions',
    body: (
      <>
        <ul>
          <li><b>XGBoost</b>: mature and well documented, exact or hist split finding, solid regularisation; the safe default.</li>
          <li><b>LightGBM</b>: fastest on big data thanks to bins, leaf-wise growth, GOSS and EFB; watch num_leaves on small datasets.</li>
          <li><b>CatBoost</b>: best when many columns are categories and you do not want to tune much; ordered statistics and symmetric trees give stable results.</li>
        </ul>
        <p>On most tabular problems the gap between the three is smaller than the gain from good features and a clean validation set. Try one, tune η and the number of rounds with early stopping, and only then compare libraries.</p>
        <dl className="lsn-qa"><dt>What does XGBoost use the hessian for?</dt><dd>{`The leaf weight w* = −G/(H+λ) and the split gain both come from a second-order approximation of the loss, so the same code serves squared error, log loss and others; h also acts as a confidence weight (a leaf of confident rows has a small H).`}</dd></dl>
        <dl className="lsn-qa"><dt>{'What do λ and γ do?'}</dt><dd>λ appears in every denominator and shrinks leaf weights, most for leaves with little total hessian. γ is a fixed cost per leaf: a split is kept only if its gain exceeds γ.</dd></dl>
        <dl className="lsn-qa"><dt>Why is histogram split finding faster, and what does it cost?</dt><dd>{`It tries only the bin edges (${h16.evals} cuts with ${BINS[2]} bins instead of ${EXACT.length} here), keeping ${(h16.kept * 100).toFixed(1)}% of the exact gain. The cost is a slightly coarser threshold.`}</dd></dl>
        <dl className="lsn-qa"><dt>How are missing values handled?</dt><dd>Per split, missing rows are tried on both sides and the better side becomes the default direction, learned from the data.</dd></dl>
        <dl className="lsn-qa"><dt>Leaf-wise or level-wise?</dt><dd>Leaf-wise (LightGBM) spends a leaf budget where the gain is largest and often fits better per leaf, but grows lopsided and overfits small data unless num_leaves and min_data_in_leaf are set. Level-wise is balanced and safer.</dd></dl>
        <dl className="lsn-qa"><dt>What are GOSS and EFB?</dt><dd>GOSS keeps the large-gradient rows and a reweighted sample of the rest. EFB bundles mutually exclusive sparse features into one column with value offsets.</dd></dl>
        <dl className="lsn-qa"><dt>What is target leakage in categorical encoding, and how does CatBoost avoid it?</dt><dd>With naive target encoding a row's own label sits inside its feature. CatBoost computes each row's statistic from earlier rows in a random order only, so the label is never seen by its own feature.</dd></dl>
      </>
    ),
    stage: at(12, <GbmDefMovie />),
    takeaway: 'XGBoost: safe default. LightGBM: speed. CatBoost: categories. Validate before comparing.',
  },
];

function GROW_N() { return LEVEL.g.root.n; }
void [LTEST, EXACT_BEST];

export default function LcXgboostLightgbmCatboost({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
