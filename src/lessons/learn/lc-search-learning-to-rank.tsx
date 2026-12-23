import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { FeaturesMovie, LabelsMovie, WeightsMovie } from '../three/learn/SltrMoviesA';
import { LambdaMovie, RankNetMovie, TreeMovie } from '../three/learn/SltrMoviesB';
import { CascadeMovie, EvalMovie, NeuralMovie, SummaryMovie, TrainMovie } from '../three/learn/SltrMoviesC';
import {
  ATT, AGREE_ALL, AGREE_PAIR, BEST, BM_MAX, D_TOK, EX, HES_DOC, LAM_DOC, Q_TOK, SSE_ALL, BUDGET_MS, CK, CROSS, DOCS, EX_NDCG, IDCG, K_CROSS, K_MAX, MODELS, NDCG0, NDCG_HAND, NDOCS_BIG, NDOC, NQ_TEST, NQ_TRAIN, PAIRED_BM, PAIRED_LIN, PAIRS, PAIRS_TIES, PAIRS_WRONG,
  QUERY, RATIO_ONLINE, RECALL, RN, STAGES, SW_LOW, SW_TOP, SWEEP, TOTAL_MS, TREE, X, nz,
} from '../three/learn/sltrStoryData';

const FLOW = ['Features', 'Weights', 'Labels', 'RankNet', 'LambdaRank', 'Boosted trees', 'Training run', 'Is it real', 'Neural re-rankers', 'Cascade', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="search learning to rank flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const M = MODELS, c = (v: number) => v.toLocaleString('en-US');
const RK = '/docs/search-ranking-recommendations/ranking-fundamentals', BM = '/docs/search-ranking-recommendations/bm25', TF = '/docs/search-ranking-recommendations/tf-idf';
const ML = '/docs/machine-learning/learning-to-rank', BO = '/docs/machine-learning/boosting';
const HL = BEST.left.reduce((a, k) => a + HES_DOC[k], 0), HR = BEST.right.reduce((a, k) => a + HES_DOC[k], 0);
const LIN_SPREAD = Math.max(M.test.point, M.test.ranknet, M.test.lambda) - Math.min(M.test.point, M.test.ranknet, M.test.lambda);
const GOOD = EX.bm25.filter((v: number) => v >= 2).length, G5B = EX.bm25.slice(0, 5).filter((v: number) => v >= 2).length, G5M = EX.mart.slice(0, 5).filter((v: number) => v >= 2).length;
const R5 = RECALL[1], R10 = RECALL[3];

const STEPS: LessonStep[] = [
  {
    title: 'Each (query, page) pair becomes a row of numbers',
    body: (
      <>
        <p className="lsn-definition"><b>Learning to rank</b> in search means training a model that takes a row of numbers describing one query and one page, and gives back a score; sorting by that score gives the results page. The numbers are called <b>features</b>.</p>
        <p>{`Everything here uses one query, “${QUERY}”, and eight made-up pages d1 to d8. Start with page d3. Its BM25 score is ${nz(DOCS[2].bm25, 1)}, and the best BM25 score for this query is ${nz(BM_MAX, 1)} (page d2), so the first feature is ${nz(DOCS[2].bm25, 1)} / ${nz(BM_MAX, 1)} = ${nz(X[2][0], 3)}. Dividing by the best makes queries comparable, since raw BM25 grows with query length. The title contains all 3 query words, so the second feature is 3 / 3 = 1. The page is 45 days old, and freshness decays as e^(−age/60): e^(−0.75) = ${nz(X[2][2], 3)}. The last feature is a quality score, 0.8. So d3 is the row (${X[2].map((v) => nz(v, 3)).join(', ')}).`}</p>
        <p>{`Doing this for all eight pages gives an 8 × 4 table, one row per pair. Page d2 has the best BM25 (1.000) yet is ${nz(DOCS[1].age, 0)} days old, so its freshness is ${nz(X[1][2], 3)}; d4 is the opposite. A real system has hundreds of columns, but the shape is the same, and a training set is just ${NQ_TRAIN} queries × ${NDOC} pages = ${c(NQ_TRAIN * NDOC)} such rows with a label next to each. The BM25 column itself comes from `}<a href={BM}>BM25</a>{' and '}<a href={TF}>TF-IDF</a>; the metrics used below are the ones in <a href={RK}>ranking fundamentals</a>.</p>
      </>
    ),
    stage: at(0, <FeaturesMovie />),
    takeaway: 'A ranker never sees text: it sees a row of numbers per (query, page) pair, such as BM25 / best, title share, freshness, quality.',
  },
  {
    title: 'A ranker is a weight on each feature',
    body: (
      <>
        <p>The simplest ranker multiplies each feature by a weight and adds: score = w · x. With weights w = (0.6, 0.1, 0.1, 0.2), which are only a guess that BM25 matters most, page d1 gets 0.6 × 0.903 + 0.1 × 1 + 0.1 × 0.717 + 0.2 × 0.9.</p>
        <Tex block>{String.raw`\text{score}(x) = w \cdot x = \sum_k w_k\,x_k`}</Tex>
        <p>{`That is ${nz(0.6 * X[0][0], 3)} + 0.1 + ${nz(0.1 * X[0][2], 3)} + 0.18 = ${nz(0.6 * X[0][0] + 0.1 + 0.1 * X[0][2] + 0.18, 3)}. Page d2 gets ${nz(0.6 * X[1][0], 3)} + ${nz(0.1 * X[1][1], 3)} + ${nz(0.1 * X[1][2], 4)} + ${nz(0.2 * X[1][3], 3)} = ${nz(0.6 + 0.1 * X[1][1] + 0.1 * X[1][2] + 0.08, 3)}. So d1 now sits above d2, which BM25 alone had the wrong way round.`}</p>
        <p>{`To judge a whole order we use the labels (next step explains where they come from). BM25 alone puts the pages in the order d2 d1 d5 d3 d4 d6 d7 d8, with labels 1 3 2 3 2 0 1 0, and its NDCG is ${nz(NDCG0, 3)} (the best possible DCG for these labels is ${nz(IDCG, 3)}). The weighted score gives d1 d3 d2 d5 d4 d7 d6 d8 and NDCG ${nz(NDCG_HAND, 3)}. Guessing weights already helps, but guessing does not scale to hundreds of features, and nobody can tune it by eye. Training finds the weights from data.`}</p>
      </>
    ),
    stage: at(1, <WeightsMovie />),
    takeaway: 'score = w · x; hand weights lift NDCG from 0.764 to 0.985 here, but training should choose them.',
  },
  {
    title: 'Where the labels come from: raters and clicks',
    body: (
      <>
        <p>Training needs a target for every row. The careful source is human <b>judgments</b>: raters read the query and the page and grade it 0 to 3. For d3 three raters said 3, 3 and 2, the mean is 8 / 3 = 2.67, which rounds to label 3. For d5 they said 2, 3 and 1, mean 2, label 2.</p>
        <p>{`Raters disagree more than people expect: all three agreed on only ${AGREE_ALL} of the 8 pages, and two raters matched on ${AGREE_PAIR} of 24 rater pairs. Judgments are also slow and cost money per row, so a training set stays small.`}</p>
        <p>The other source is <b>clicks</b>, which are free and endless but biased.{` Suppose the chance a result is seen at rank k is 1/k (an assumption), and the chance of a click once seen is 0.23 for a label-1 page and 0.59 for a label-3 page (made up). Page d2, label 1, sits at rank 1: 1 × 0.23 = 0.23. Page d3, label 3, sits at rank 4: ¼ × 0.59 = 0.1475. The worse page collects more clicks. A seeded run of ${c(4000)} impressions gives ${CK.clicks[0]} clicks to d2 and ${CK.clicks[3]} to d3. Multiplying each click rate by its rank undoes the bias (inverse propensity weighting): d2 becomes ${nz(CK.ips[0], 3)} and d3 ${nz(CK.ips[3], 3)}, and sorted by that the pages come out in label order. The catch is noise: a page at rank 8 gets few clicks, and multiplying by 8 multiplies the noise too. Position bias and click models are worked through in `}<a href={RK}>ranking fundamentals</a>.</p>
      </>
    ),
    stage: at(2, <LabelsMovie />),
    takeaway: 'Judgments: clean, scarce, raters disagree. Clicks: plentiful, but position-biased, so reweight by 1 / P(seen).',
  },
  {
    title: 'RankNet: push one pair in the right order',
    body: (
      <>
        <p>With labels in hand, how do we train the weights? <b>RankNet</b> looks at a pair where one page is better than the other and asks the model for the probability that the better one wins, using the score gap:</p>
        <Tex block>{String.raw`P(i \succ j) = \sigma(s_i - s_j) = \frac{1}{1+e^{-(s_i-s_j)}}, \qquad \text{loss} = -\ln P`}</Tex>
        <p>{`Take d1 (label 3) and d2 (label 1) with the BM25 scores as they stand: 0.903 and 1. The gap is 0.903 − 1 = ${nz(RN.diff, 3)}, so P = σ(${nz(RN.diff, 3)}) = ${nz(RN.P, 3)}, a little worse than a coin flip, and the loss is −ln ${nz(RN.P, 3)} = ${nz(RN.loss, 3)}. The gradient on the score is λ = 1 − P = ${nz(RN.lam, 3)}: push d1 up and d2 down by that amount.`}</p>
        <p>{`For a linear model the push on the weights is Δw = η · λ · (x(d1) − x(d2)). With η = 0.5 that factor is ${nz(RN.eta * RN.lam, 3)}, and x(d1) − x(d2) = (${RN.dx.map((v) => nz(v, 3)).join(', ')}). The title weight rises by ${nz(RN.dw[1], 3)} because d1 matches more of the title, and the freshness weight by ${nz(RN.dw[2], 3)} because d1 is fresher. The new gap is ${nz(RN.diff1, 3)}, the loss falls to ${nz(RN.loss1, 3)}, and NDCG over all eight pages goes from ${nz(NDCG0, 3)} to ${nz(RN.ndcg1, 3)}. A training set repeats this over every pair with different labels (here ${PAIRS.length} of 28 pairs; ${PAIRS_TIES} are ties, and ${PAIRS_WRONG} are currently ordered wrongly). The same idea at the textbook level, with pointwise and listwise rivals, is in `}<a href={ML}>learning to rank</a>.</p>
      </>
    ),
    stage: at(3, <RankNetMovie />),
    takeaway: 'RankNet: P = σ(gap), loss = −ln P, push λ = 1 − P along (x_better − x_worse).',
  },
  {
    title: 'LambdaRank: weight each push by the NDCG it would change',
    body: (
      <>
        <p>RankNet treats every misordered pair as equally urgent. But the metric does not. Swapping the pages at ranks 1 and 2 changes the page people see first; swapping ranks 6 and 7 hardly changes anything. <b>LambdaRank</b> keeps the RankNet push and multiplies it by how much NDCG the swap would change:</p>
        <Tex block>{String.raw`\lambda_{ij} = \sigma(s_j - s_i)\cdot \left|\Delta \text{NDCG}_{ij}\right|`}</Tex>
        <p>{`In the BM25 order d2 is at rank 1 and d1 at rank 2. The gains are 2³ − 1 = 7 and 2¹ − 1 = 1, the discounts 1/log₂3 = 0.631 and 1/log₂2 = 1. So ΔDCG = (7 − 1) × (1 − 0.631) = ${nz(SW_TOP.d * IDCG, 3)}, and ΔNDCG = ${nz(SW_TOP.d * IDCG, 3)} / ${nz(IDCG, 3)} = ${nz(SW_TOP.d, 3)}. The RankNet push for this pair was ${nz(SW_TOP.rho, 3)}, so λ = ${nz(SW_TOP.rho, 3)} × ${nz(SW_TOP.d, 3)} = ${nz(SW_TOP.lam, 4)}.`}</p>
        <p>{`Now the pair d7 over d6 at ranks 7 and 6. The score gap is the same, so the RankNet push is the same ${nz(SW_LOW.rho, 3)}. But the gains are 1 and 0 and the discounts are nearly equal, so ΔNDCG is only ${nz(SW_LOW.d, 4)}, and λ = ${nz(SW_LOW.lam, 4)}, about ${nz(SW_TOP.d / SW_LOW.d, 0)} times smaller. Adding up each page's λ over all its pairs gives one number per page (d1 ${nz(LAM_DOC[0], 3)}, d2 ${nz(LAM_DOC[1], 3)}, d3 ${nz(LAM_DOC[2], 3)}, and so on): who should move up, who should move down, and by how much. The surprising part is that this works even though NDCG itself has no gradient, because we only need the direction in which each swap would move it. These per-page numbers are the targets for the next step.`}</p>
      </>
    ),
    stage: at(4, <LambdaMovie />),
    takeaway: 'λ = RankNet push × |ΔNDCG of the swap|: top-of-page mistakes get pushed hard, bottom-of-page ones barely.',
  },
  {
    title: 'LambdaMART: fit a tree to the lambdas',
    body: (
      <>
        <p>A linear model can only add up features. A <b>gradient-boosted tree</b> ranker can say things like “fresh only matters when the title also matches”. LambdaMART trains trees one at a time: each new tree is a small regression tree that predicts the current λ of every page, and its predictions are added to the scores. (Boosting is explained fully in <a href={BO}>boosting</a>.)</p>
        <p>{`By hand on our eight pages: the λ targets are ${LAM_DOC.map((v) => nz(v, 3)).join(', ')}. Without any split the squared error around their mean is ${nz(SSE_ALL, 3)}. A split puts pages left or right of a threshold and predicts each side's mean; the best split minimises the leftover squared error. Trying every feature and every threshold, title share ≤ ${nz(BEST.thr, 3)} wins with a leftover of ${nz(BEST.sse, 4)}: it isolates d1 and d3, the two pages whose titles match all three words, whose λ add to ${nz(BEST.lr, 3)}, while the other six add to ${nz(BEST.ll, 3)}.`}</p>
        <p>{`The leaf value is a Newton step: the sum of λ divided by the sum of the second-derivative weights. The right leaf gets ${nz(BEST.lr, 3)} / ${nz(HR, 3)} = ${nz(BEST.gr, 3)}, the left ${nz(BEST.ll, 3)} / ${nz(HL, 3)} = ${nz(BEST.gl, 3)}. Adding ν = 0.5 times the leaf value moves d1 from 0.903 to ${nz(TREE.S1[0], 3)} and d4 from 0.653 to ${nz(TREE.S1[3], 3)}, and NDCG climbs from ${nz(NDCG0, 3)} to ${nz(TREE.ndcg1, 3)} after a single tree. (ν = 0.5 is large so the effect is visible; in practice it is 0.05 to 0.3 and you add hundreds of trees.) Then recompute every λ with the new scores and fit the next tree.`}</p>
      </>
    ),
    stage: at(5, <TreeMovie />),
    takeaway: 'Each tree fits the current lambdas; leaf = Σλ / Σh; add ν × leaf to the scores and repeat.',
  },
  {
    title: 'Training a small ranker on seeded data',
    body: (
      <>
        <p>{`The eight-page example is for arithmetic. For a real comparison we need many queries, so a seeded script generates them: ${NQ_TRAIN} training queries and ${NQ_TEST} test queries, each with ${NDOC} pages and the same four features. The labels come from a hidden rule that includes interactions (freshness matters only for good title matches, quality has a cliff), so a straight weighted sum cannot capture all of it. Everything in this step and the next two is one fixed run, baked from the script so the page loads fast: same numbers every time, and labelled as a synthetic run, not a real search log.`}</p>
        <p>{`First, one test query by hand. BM25 puts the pages in an order whose top ten labels are ${EX.bm25.slice(0, 10).join(' ')}. Their DCG@10 is ${nz(EX_NDCG.dcgBm, 3)}. The best ten of that query's twenty pages would have DCG ${nz(EX_NDCG.idcg, 3)}, so NDCG@10 = ${nz(EX_NDCG.bm25, 3)}. The boosted trees put ${EX.mart.slice(0, 10).join(' ')} on top, DCG ${nz(EX_NDCG.dcgMart, 3)}, NDCG@10 ${nz(EX_NDCG.mart, 3)}.`}</p>
        <p>{`Averaged over the ${NQ_TEST} unseen queries: BM25 alone ${nz(M.test.bm25, 3)}; a linear model fitted to the labels (pointwise) ${nz(M.test.point, 3)}; linear RankNet ${nz(M.test.ranknet, 3)}; linear LambdaRank ${nz(M.test.lambda, 3)}; boosted trees with lambdas ${nz(M.test.mart, 3)}. The honest reading is that all three linear losses land within ${nz(LIN_SPREAD, 3)} of each other, so with four features the loss is not the lever; the trees add ${nz(M.test.mart - M.test.ranknet, 3)} to ${nz(M.test.mart - M.test.lambda, 3)} over them, because the rule is not linear. In the curve, 100 trees of 4 leaves each at ν = 0.1 end with train ${nz(M.train.mart, 3)} against test ${nz(M.test.mart, 3)}, a small overfit gap you watch for in practice by stopping when the test curve flattens.`}</p>
      </>
    ),
    stage: at(6, <TrainMovie />),
    takeaway: 'Seeded run: BM25 0.663, three linear losses about 0.904, boosted lambda trees 0.920 on 100 unseen queries.',
  },
  {
    title: 'Is the gain real? Compare per query',
    body: (
      <>
        <p>{`A mean NDCG of ${nz(M.test.mart, 3)} against ${nz(M.test.point, 3)} could be luck on these 100 queries. The fix is a paired comparison: both rankers answered the same queries, so take the difference per query and test whether the mean difference is distinguishable from zero. Pairing removes the fact that some queries are just hard for everyone.`}</p>
        <p>{`By hand on the first five test queries: the differences between trees and BM25 are the five numbers on the card; their mean is the average gain, the sample SD measures their spread, and SE = SD / √5. With only five queries the standard error is large, so the interval would be wide. With all 100: mean gain over BM25 ${nz(PAIRED_BM.m, 3)}, SD ${nz(PAIRED_BM.sd, 3)}, SE = ${nz(PAIRED_BM.sd, 3)} / 10 = ${nz(PAIRED_BM.se, 4)}, so a 95% interval of ${nz(PAIRED_BM.lo, 3)} to ${nz(PAIRED_BM.hi, 3)} (normal approximation, ±1.96 SE). The trees beat BM25 on ${PAIRED_BM.better} queries and lost on ${PAIRED_BM.worse}.`}</p>
        <p>{`The harder and more honest question is trees against the best linear ranker. The mean gain is ${nz(PAIRED_LIN.m, 3)}, with interval ${nz(PAIRED_LIN.lo, 3)} to ${nz(PAIRED_LIN.hi, 3)}: it excludes zero, so the gain is probably real, but it is small, and the trees win on ${PAIRED_LIN.better} queries and lose on ${PAIRED_LIN.worse}. Before shipping, offline gains like this still go to an online test, as covered in `}<a href={RK}>ranking fundamentals</a>.</p>
      </>
    ),
    stage: at(7, <EvalMovie />),
    takeaway: 'Take per-query differences, then mean ± 1.96 × SD/√n; the tree gain over the linear ranker is small but its interval excludes zero.',
  },
  {
    title: 'Neural re-rankers: bi-encoder against cross-encoder',
    body: (
      <>
        <p>Neural rankers read the actual text instead of hand-made features, in two shapes. A <b>bi-encoder</b> turns the query and each page into a vector separately, and the score is a dot product. A <b>cross-encoder</b> feeds the query and the page into one model together and reads out a single score.</p>
        <p>{`The bi-encoder by hand, with made-up 3-number embeddings: query (0.6, 0.8, 0); page A (0.8, 0.6, 0) gives 0.6 × 0.8 + 0.8 × 0.6 + 0 = ${nz(0.96, 2)}; page B (0, 0.6, 0.8) gives 0.48; page C (0.6, 0, 0.8) gives 0.36. The page vectors were computed ahead of time, once, so a query costs one pass over its ${Q_TOK} tokens plus one dot product per page.`}</p>
        <p>{`The cross-encoder reads query and page jointly: ${Q_TOK} + ${D_TOK} = ${CROSS.perPass} tokens per pass, so every query word can look at every page word (${c(ATT.cross)} attention pairs), which is why it is more accurate. But it needs one pass per candidate: ${K_CROSS} candidates cost ${K_CROSS} × ${CROSS.perPass} = ${c(CROSS.perQueryK)} tokens, ${c(RATIO_ONLINE)} times the bi-encoder's ${Q_TOK}; and scoring all ${c(NDOCS_BIG)} pages would read ${c(CROSS.perQueryAll)} tokens per query. These are counts of tokens, not measured seconds. So the usual split: a bi-encoder (or BM25) finds the hundreds of candidates, a cross-encoder scores only those, and its output is often just one more feature column in the tree ranker from step 6.`}</p>
      </>
    ),
    stage: at(8, <NeuralMovie />),
    takeaway: 'Bi-encoder: pages embedded offline, a dot product online. Cross-encoder: reads the pair, one pass per candidate: sharp, but too costly for the whole index.',
  },
  {
    title: 'The cascade and its latency budget',
    body: (
      <>
        <p>{`Putting it together: no single model can score everything cheaply and sharply, so search runs a cascade where each stage sees fewer pages and spends more on each. Take a ${BUDGET_MS} ms budget and these made-up costs: parsing and network 10 ms; the index returns 1000 pages out of ${c(10_000_000)} for a flat 25 ms; the tree ranker costs 0.04 ms per page, so 1000 × 0.04 = ${nz(STAGES[2].ms, 0)} ms; the cross-encoder costs 0.45 ms per page (batched), so ${K_CROSS} × 0.45 = ${nz(STAGES[3].ms, 0)} ms. The total is 10 + 25 + 40 + 45 = ${nz(TOTAL_MS, 0)} ms, leaving ${nz(BUDGET_MS - TOTAL_MS, 0)} ms of slack.`}</p>
        <p>{`The same arithmetic tells you how many candidates the big model can take. Everything before it costs ${nz(TOTAL_MS - STAGES[3].ms, 0)} ms, so (${BUDGET_MS} − ${nz(TOTAL_MS - STAGES[3].ms, 0)}) / 0.45 = ${nz(K_MAX, 0)} candidates at most. Giving it 200 pages costs ${nz(SWEEP[3].ms, 0)} ms in total, over budget; giving it all 1000 costs ${nz(SWEEP[5].ms, 0)} ms.`}</p>
        <p>{`The price of cutting is that a good page dropped early cannot come back. In the seeded run, cutting each test query to its top 5 of 20 keeps ${nz(R5.bm25, 2)} of the good pages (label 2 or 3) if BM25 does the cutting, and ${nz(R5.mart, 2)} if the tree ranker does; at 10 of 20 it is ${nz(R10.bm25, 2)} against ${nz(R10.mart, 2)}. In the example query from step 8 the tree ranker's top 5 holds ${G5M} of the ${GOOD} good pages, BM25's only ${G5B}. A better middle stage is what lets the expensive stage look at fewer pages and still miss little.`}</p>
      </>
    ),
    stage: at(9, <CascadeMovie />),
    takeaway: 'Each stage sees fewer pages and costs more per page; the budget fixes how many the big model can take, and the cut keeps or loses good pages.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is the difference between pointwise, pairwise and listwise training?</dt><dd>{`Pointwise predicts each page's label, pairwise orders two pages (RankNet: P = σ(gap), here ${nz(RN.P, 3)} for d1 over d2), listwise looks at the whole list. The metrics and the three families are in ranking fundamentals; this lesson turned the pairwise one into LambdaRank.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why does LambdaRank multiply by ΔNDCG?</dt><dd>{`Because NDCG cares much more about the top of the list. Same score gap, same RankNet push ${nz(SW_TOP.rho, 3)}; the swap at ranks 1 and 2 changes NDCG by ${nz(SW_TOP.d, 3)}, the swap at ranks 6 and 7 by ${nz(SW_LOW.d, 4)}. The gradient follows what the metric would do.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why are boosted trees still the workhorse for ranking?</dt><dd>{`They take mixed, unscaled features, capture interactions, and train quickly. In the seeded run they beat the best linear ranker by ${nz(PAIRED_LIN.m, 3)} NDCG@10 (interval ${nz(PAIRED_LIN.lo, 3)} to ${nz(PAIRED_LIN.hi, 3)}) and BM25 by ${nz(PAIRED_BM.m, 3)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Judgments or clicks?</dt><dd>Judgments are clean but scarce and raters disagree (3 of 8 pages had full agreement here). Clicks are abundant but position-biased: reweight by 1 / P(seen), and expect noise at low ranks. Most systems use both.</dd></dl>
        <dl className="lsn-qa"><dt>Why not run a cross-encoder on everything?</dt><dd>{`Tokens: ${c(CROSS.perQueryAll)} per query for ${c(NDOCS_BIG)} pages, against ${c(CROSS.perQueryK)} for 100 candidates. Under a ${BUDGET_MS} ms budget the big model can take about ${nz(K_MAX, 0)} pages in the example cascade.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do you know a new ranker is really better?</dt><dd>{`Per-query paired differences with an interval, then an online test. Compare against a strong baseline, not only against BM25: the first gap here is ${nz(PAIRED_BM.m, 3)}, the second only ${nz(PAIRED_LIN.m, 3)}.`}</dd></dl>
      </>
    ),
    stage: at(10, <SummaryMovie />),
    takeaway: 'Features, labels, pairwise push, NDCG-weighted lambdas, boosted trees, a paired test, a neural stage, a latency-bounded cascade.',
  },
];

export default function LcSearchLearningToRank({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
