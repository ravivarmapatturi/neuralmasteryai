import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CAT, HIST_RES } from '../three/learn/ml1Math';
import { f2, f3, pc } from '../three/learn/ml1Plot';
import { CatMovie, GainMovie, HistMovie, XG_RES } from '../three/learn/XgboostScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [L0, L1, L10] = XG_RES;
const [EX, B64, B16, B4] = HIST_RES;

const STEPS: LessonStep[] = [
  {
    title: "XGBoost's objective, derived",
    body: (
      <>
        <p className="lsn-definition"><b>XGBoost</b>, <b>LightGBM</b> and <b>CatBoost</b> are optimized gradient-boosted decision tree libraries, with regularization, fast histogram-based splitting, missing-value handling and (in CatBoost) native categorical features, which make them the standard for tabular data.</p>
        <p>XGBoost (Chen and Guestrin, 2016) is gradient boosting with a regularised objective and a second-order Taylor expansion. For the tree f added at round t, with g_i and h_i the first and second derivatives of the loss at the current prediction:</p>
        <Tex block>{String.raw`\mathcal{L}^{(t)} \approx \sum_i \Big[g_i f(\mathbf{x}_i) + \tfrac12 h_i f(\mathbf{x}_i)^2\Big] + \gamma T + \tfrac12\lambda\sum_{j=1}^T w_j^2`}</Tex>
        <p>Group the points by leaf (G_j, H_j are the sums of g and h in leaf j). The best weight and the resulting score are closed-form:</p>
        <Tex block>{String.raw`w_j^* = -\frac{G_j}{H_j + \lambda}, \qquad \text{score} = -\tfrac12\sum_j \frac{G_j^2}{H_j+\lambda} + \gamma T`}</Tex>
      </>
    ),
    stage: <GainMovie />,
    takeaway: 'Second-order Taylor + L2 on leaves → w* = −G/(H+λ) in closed form.',
  },
  {
    title: 'The split gain',
    body: (
      <>
        <p>A split is worth the improvement in that score, minus the cost γ of one more leaf:</p>
        <Tex block>{String.raw`\text{Gain} = \tfrac12\Big[\frac{G_L^2}{H_L+\lambda} + \frac{G_R^2}{H_R+\lambda} - \frac{(G_L+G_R)^2}{H_L+H_R+\lambda}\Big] - \gamma`}</Tex>
        <p>{`The stage computes it for all 9 thresholds on 10 points (squared loss: g = ŷ − y, h = 1). Every λ picks x < 4.5, but the gain shrinks from ${f3(L0.best.gain)} (λ = 0) to ${f3(L1.best.gain)} (λ = 1) and ${f3(L10.best.gain)} (λ = 10), and the right leaf's weight from ${f3(L0.best.wR)} to ${f3(L10.best.wR)}.`}</p>
        <p>If the best gain is below 0 (it cannot beat γ), the node is not split: built-in pruning.</p>
      </>
    ),
    stage: <GainMovie />,
    takeaway: 'Gain = ½[G_L²/(H_L+λ) + G_R²/(H_R+λ) − G²/(H+λ)] − γ.',
  },
  {
    title: 'Finding splits fast: histograms',
    body: (
      <>
        <p>The exact algorithm sorts every feature and tries every distinct value. The histogram method bucketises each feature once into at most <code>max_bin</code> bins (LightGBM default 255) and only tries bin edges; the gradients for each bin are summed in one pass.</p>
        <p>{`On 400 points with a true step at 6.3: exact search tries ${EX.cands} thresholds, picks ${f2(EX.t)} and removes ${pc(EX.frac)} of the error. 16 bins try ${B16.cands} thresholds and remove ${pc(B16.frac)}; 64 bins ${pc(B64.frac)}. Only 4 bins is too coarse: ${pc(B4.frac)}.`}</p>
        <p>A further trick: the histogram of one child is the parent's minus the sibling's, so only the smaller child is computed.</p>
      </>
    ),
    stage: <HistMovie />,
    takeaway: 'Bin features once, try only bin edges: far cheaper, nearly as accurate.',
  },
  {
    title: 'How the tree grows, and LightGBM\'s tricks',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Level-wise (XGBoost default)</b>Split every node of a level; balanced, depth-controlled.</li>
          <li style={def('#ea580c')}><b>Leaf-wise (LightGBM)</b>Always split the leaf with the largest gain; lower loss for the same number of leaves, but deeper, so cap <code>num_leaves</code> and <code>min_data_in_leaf</code>.</li>
          <li style={def('#16a34a')}><b>GOSS</b>Keep all rows with large gradients, sample the small-gradient ones and up-weight them.</li>
          <li style={def('#7c3aed')}><b>EFB</b>Bundle mutually exclusive sparse features (e.g. one-hot columns) into one.</li>
        </ul>
      </>
    ),
    stage: <HistMovie />,
    takeaway: 'Leaf-wise growth + GOSS + feature bundling = LightGBM speed.',
  },
  {
    title: 'CatBoost: categories without leakage',
    body: (
      <>
        <p>A popular way to encode a high-cardinality category is its mean target. Computed on the same rows it will be trained on, each row's own label leaks into its feature.</p>
        <p>{`The stage uses a category with 150 levels that is pure noise. The greedy target mean correlates ${f2(CAT.greedyCorr)} with the training labels, a fake signal a tree would happily split on; on new data the correlation is ${f2(CAT.testCorr)}.`}</p>
        <p>{`CatBoost's <b>ordered target statistics</b> encode each row using only the rows before it in a random permutation (plus a prior), so a row never sees its own label: correlation ${f2(CAT.orderedCorr)}. The same idea, ordered boosting, removes the leak in residuals too. CatBoost also uses symmetric (oblivious) trees: one split per level, fast and regularised.`.replace(/<\/?b>/g, '')}</p>
      </>
    ),
    stage: <CatMovie />,
    takeaway: 'Target-encode with only earlier rows (ordered TS) to avoid label leakage.',
  },
  {
    title: 'Choosing between them',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>XGBoost</b>Mature, robust defaults, strong GPU support.</li>
          <li style={def('#16a34a')}><b>LightGBM</b>Fastest on large tabular data; tune num_leaves carefully.</li>
          <li style={def('#7c3aed')}><b>CatBoost</b>Many categorical features; good results with little tuning.</li>
        </ul>
        <p>All three: learning rate 0.01–0.1 with early stopping, subsampling rows and columns, and λ / min-child-weight for regularisation. Differences in accuracy are usually small next to feature engineering.</p>
      </>
    ),
    stage: <GainMovie />,
    takeaway: 'XGBoost robust, LightGBM fast, CatBoost categorical; tune ν + early stopping.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does XGBoost add to plain gradient boosting?</dt><dd>A second-order (Newton) approximation, L2/L1 penalties on leaf weights and γ per leaf, a closed-form gain, sparsity-aware splits and systems optimisations.</dd></dl>
        <dl className="lsn-qa"><dt>Write the optimal leaf weight.</dt><dd>w* = −G/(H + λ).</dd></dl>
        <dl className="lsn-qa"><dt>Leaf-wise vs level-wise growth?</dt><dd>Leaf-wise splits the best leaf anywhere (lower loss, deeper, can overfit); level-wise splits whole levels (balanced).</dd></dl>
        <dl className="lsn-qa"><dt>Why is naive target encoding dangerous?</dt><dd>Each row's own label leaks into its feature, producing fake signal on training data; use out-of-fold or ordered statistics.</dd></dl>
        <dl className="lsn-qa"><dt>Why histogram-based splits?</dt><dd>Trying only bin edges cuts split search from O(n) to O(bins) per feature with little accuracy loss.</dd></dl>
      </>
    ),
    stage: <CatMovie />,
    takeaway: 'Taylor objective, gain, histograms, leaf-wise, GOSS/EFB, ordered TS.',
  },
];

export default function LcXgboostLightgbmCatboost({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
