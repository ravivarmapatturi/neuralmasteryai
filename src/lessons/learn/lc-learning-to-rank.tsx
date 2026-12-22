import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  RankBiasMovie, RankLambdaMovie, RankListMovie, RankMetricsMovie, RankSameMseMovie, RankStageMovie, RankStoryMovie, RankSwapMovie, RankTrainMovie,
} from '../three/learn/RankStory';
import {
  ALL_ND_PAIRS, BASE_MEAN, BASE_MEAN_TEST, BASE_MEAN_TRAIN, BIAS, disc, EPOCHS, FINAL, GRADE_COUNT, LAMBDA_W, ND, NQ, ONLINE, PAIRS, PAIRS_PER_Q, PAIRS_Q0, QUERIES, SAME_MSE, STAGES,
  START, SWAPS, TWO, WORK, WORK_Q, N_TRAIN, TEST_Q,
} from '../three/learn/rankStoryData';

const f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3), pc = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['Definition', 'Candidates', 'DCG by hand', 'NDCG, MRR, MAP', 'Pointwise', 'Why not enough', 'Pairwise', 'Swaps', 'LambdaRank', 'Listwise', 'Click bias', 'Two stages', 'Interview'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Learning to rank flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const rel = (a: number, b: number) => (Math.abs(a - b) < 0.0005 ? 'the same as' : a > b ? 'higher than' : 'lower than');
const S = SAME_MSE!, F = FINAL;
const nDocs = NQ * ND, sw = SWAPS;

const STEPS: LessonStep[] = [
  {
    title: 'What ranking means',
    body: (
      <>
        <p className="lsn-definition"><b>Learning to rank</b> trains a model to put a list of items in the best order for one query, so the most relevant come first. What matters is the order, not the exact score each item gets.</p>
        <p><b>In plain words:</b> a search box finds many pages that match. Someone has to decide which goes first, because almost nobody looks past the first few. Learning to rank learns that decision from examples of good and bad orderings.</p>
        <p>{`Our running example: ${NQ} search queries, such as "${QUERIES[0]}" and "${QUERIES[4]}". For each query we have ${ND} candidate documents, so ${nDocs} rows in total. A person graded every document from 0 (not relevant) to 3 (perfect). Each row also has three features the model may use: how well the text matches, how fresh the page is, and how popular it is. We learn from the first ${N_TRAIN} queries and hold the last ${TEST_Q.length} back to test on. Grades come out as ${GRADE_COUNT.map((c, g) => `${c} of grade ${g}`).join(', ')}.`}</p>
        <p>Scores are only compared inside one query. A score of 2.1 for one query says nothing about a score of 2.1 for another.</p>
      </>
    ),
    stage: at(0, <RankStoryMovie phase={0} />),
    takeaway: 'Learn to order the documents of each query; only the order counts.',
  },
  {
    title: 'One query, eight candidates',
    body: (
      <>
        <p>{`Take one query: "${QUERIES[WORK_Q]}". The candidates arrive in an arbitrary order, each as a card with its three features and the grade a person gave it. Sort the cards by grade and you get the perfect order: ${WORK.rows.map((r) => r.irel).join(', ')} for the first five places.`}</p>
        <p>A model never sees the grade when it ranks new documents. It sees only the features, computes a score for each, and sorts by score. Training searches for the feature weights whose sorted order lands closest to the perfect order.</p>
        <p>To search for anything we first need a number that says how close two orders are. That is the next step.</p>
      </>
    ),
    stage: at(1, <RankStoryMovie phase={1} />),
    takeaway: 'Score each document from its features, sort, compare with the perfect order.',
  },
  {
    title: 'DCG, position by position',
    body: (
      <>
        <Tex block>{String.raw`\text{DCG@}k=\sum_{i=1}^{k}\frac{2^{rel_i}-1}{\log_2(i+1)}`}</Tex>
        <p>Every position adds a part. The numerator is the gain, 2 to the grade minus 1, so a grade-3 page is worth 7 and a grade-1 page only 1: great pages count far more than merely fine ones. The denominator is the discount: position 1 divides by log2(2) = 1, position 2 by log2(3) = {f2(1 / disc(2))}, position 5 by log2(6) = {f2(1 / disc(5))}. Later positions count for less because fewer people look there.</p>
        <p>{`For "${QUERIES[WORK_Q]}", ordered by plain text match, the five parts are ${WORK.rows.map((r) => f2(r.part)).join(', ')}, which add up to DCG@5 = ${f2(WORK.dcg)}. The perfect order gives ${f2(WORK.idcg)}.`}</p>
        <p>{`Dividing the two gives NDCG@5 = ${f2(WORK.dcg)} / ${f2(WORK.idcg)} = ${f3(WORK.ndcg)}. Dividing by the ideal puts every query on the same 0 to 1 scale, so a query with many great pages and one with few can be averaged.`}</p>
      </>
    ),
    stage: at(2, <RankStoryMovie phase={2} />),
    takeaway: 'NDCG = DCG of our order ÷ DCG of the perfect order, top positions weigh most.',
  },
  {
    title: 'NDCG, MRR and MAP',
    body: (
      <>
        <p>{`Computing the same order for all ${NQ} queries gives a mean NDCG@5 of ${f3(BASE_MEAN.ndcg)} for plain text match (${f3(BASE_MEAN_TRAIN)} on the ${N_TRAIN} training queries, ${f3(BASE_MEAN_TEST)} on the ${TEST_Q.length} held-out ones). That is the number every model below has to beat.`}</p>
        <p>Two other metrics treat relevance as a yes or no. Here "relevant" means grade 2 or 3.</p>
        <ul>
          <li>{`MRR, mean reciprocal rank: 1 divided by the position of the first relevant document. If it is first you get 1, second 0.5, fifth 0.2. It suits questions with one right answer. Mean: ${f3(BASE_MEAN.rr)}.`}</li>
          <li>{`MAP, mean average precision: for each relevant document, take the share of relevant ones among everything down to it, then average. It rewards finding all relevant documents early. Mean: ${f3(BASE_MEAN.ap)}.`}</li>
        </ul>
        <p>Use NDCG when grades matter, MRR when only the first good answer matters, MAP when each query has several yes-or-no matches.</p>
      </>
    ),
    stage: at(3, <RankMetricsMovie />),
    takeaway: 'NDCG for graded lists, MRR for first hit, MAP for all hits.',
  },
  {
    title: 'Pointwise: predict the grade',
    body: (
      <>
        <p>The simplest idea treats every row on its own. Predict the grade from the three features with a linear model, then sort the documents by the prediction.</p>
        <Tex block>{String.raw`\hat{y}=w_1\cdot\text{text}+w_2\cdot\text{fresh}+w_3\cdot\text{pop}+b,\qquad \text{loss}=(\hat{y}-y)^2`}</Tex>
        <p>{`Train it by gradient descent for ${EPOCHS} epochs, starting from deliberately poor weights. At the start only ${pc(START.pacc)} of the pairs in the training data are in the right order, and NDCG@5 is ${f3(START.train)}. Watch the cards re-sort. After ${EPOCHS} epochs NDCG@5 is ${f3(F.point.train)} on the training queries and ${f3(F.point.test)} on the held-out ones, with ${pc(F.point.pacc)} of pairs ordered correctly.`}</p>
        <p>It works, and it is easy: this is just regression. The next step shows what it quietly gets wrong.</p>
      </>
    ),
    stage: at(4, <RankTrainMovie method="point" />),
    takeaway: 'Pointwise = regress the grade, then sort. Simple and decent.',
  },
  {
    title: 'Why pointwise is not enough',
    body: (
      <>
        <p>Regression loss asks for the exact grade of every document, and it treats all positions equally. A ranker needs neither. Two mistakes can cost the same squared error and still hurt very differently.</p>
        <p>{`Take "${QUERIES[WORK_Q]}" and predict every grade exactly except one neighbouring pair whose predictions are swapped, a grade gap of ${S.gap} in both cases. Swap the pair at the top and the mean squared error is ${f2(S.top.mse)}, and the sorted list scores NDCG@5 ${f3(S.top.ndcg)}. Swap a pair further down and the error is the same ${f2(S.bottom.mse)}, yet NDCG@5 is ${f3(S.bottom.ndcg)}.`}</p>
        <p>Pointwise training spends effort fixing scores that never change the order, such as the exact value for a document already far below the others, and it cannot tell that the top of the list matters more. It also lets queries with large score offsets dominate. What we want to train on is the order itself.</p>
      </>
    ),
    stage: at(5, <RankSameMseMovie />),
    takeaway: 'Equal regression error can mean very different rankings; position matters.',
  },
  {
    title: 'Pairwise: learn which of two goes first',
    body: (
      <>
        <p>{`Instead of grades, learn comparisons. For every pair of documents in one query with different grades, the more relevant one should score higher. In our ${N_TRAIN} training queries that gives ${PAIRS.length} pairs (${PAIRS_PER_Q.join(', ')} per query, out of ${ALL_ND_PAIRS} possible pairs each, since pairs with equal grades say nothing).`}</p>
        <p>RankNet turns the score gap s_i − s_j into a probability that i beats j, and uses the logistic loss:</p>
        <Tex block>{String.raw`P(i\succ j)=\frac{1}{1+e^{-(s_i-s_j)}},\qquad L_{ij}=\log\!\big(1+e^{-(s_i-s_j)}\big)`}</Tex>
        <p>{`The loss is small when the better document wins by a wide margin and large when it loses. Same linear scorer, same starting weights, same ${EPOCHS} epochs. The share of pairs ordered correctly climbs from ${pc(START.pacc)} to ${pc(F.ranknet.pacc)}, and NDCG@5 from ${f3(START.train)} to ${f3(F.ranknet.train)} on training queries (${f3(F.ranknet.test)} held-out). Pointwise ended at ${f3(F.point.train)} and ${f3(F.point.test)}.`}</p>
      </>
    ),
    stage: at(6, <RankTrainMovie method="ranknet" />),
    takeaway: 'RankNet: logistic loss on score differences of pairs with different grades.',
  },
  {
    title: 'What a swap costs',
    body: (
      <>
        <p>RankNet counts every wrong pair equally, but the metric does not. If two documents trade places, NDCG changes by an amount we can compute exactly: the difference in gains times the difference in discounts, divided by the ideal DCG.</p>
        <Tex block>{String.raw`|\Delta \text{NDCG}_{ij}|=\frac{\left|(2^{rel_i}-2^{rel_j})\,\big(\tfrac{1}{\log_2(p_i+1)}-\tfrac{1}{\log_2(p_j+1)}\big)\right|}{\text{IDCG@}k}`}</Tex>
        <ul>
          <li>{`Positions ${sw[1].a} and ${sw[1].b} (grades ${sw[1].ra} and ${sw[1].rb}): ${f3(sw[1].d)}.`}</li>
          <li>{`Positions ${sw[2].a} and ${sw[2].b} (grades ${sw[2].ra} and ${sw[2].rb}): ${f3(sw[2].d)}.`}</li>
          <li>{`Positions ${sw[3].a} and ${sw[3].b} (grades ${sw[3].ra} and ${sw[3].rb}): ${f3(sw[3].d)}. Equal grades, so nothing changes.`}</li>
          <li>{`Positions ${sw[4].a} and ${sw[4].b}: ${f3(sw[4].d)}. Both are outside the top 5.`}</li>
        </ul>
        <p>So a mistake between the first two spots is expensive, one near the bottom costs nothing. Use the pills to try each swap.</p>
      </>
    ),
    stage: at(7, <RankSwapMovie />),
    takeaway: 'ΔNDCG of a swap = gain gap × discount gap ÷ ideal DCG.',
  },
  {
    title: 'LambdaRank: weight pairs by what they cost',
    body: (
      <>
        <p>NDCG itself cannot be trained directly: it depends on sorting, so it is flat nearly everywhere and has no gradient. LambdaRank sidesteps this. It keeps the RankNet pair gradient and multiplies it by the swap cost from the last step:</p>
        <Tex block>{String.raw`\lambda_{ij}=\frac{-1}{1+e^{\,s_i-s_j}}\;\big|\Delta \text{NDCG}_{ij}\big|`}</Tex>
        <p>{`The weights are rescaled so their average is 1, giving LambdaRank the same overall step size as RankNet. At the start, the biggest weight in this query is ${f2(LAMBDA_W.top[0].w)}: a grade-${LAMBDA_W.top[0].ri} document sits at position ${LAMBDA_W.top[0].pi} under a grade-${LAMBDA_W.top[0].rj} one. Meanwhile ${LAMBDA_W.zero} of ${LAMBDA_W.total} pairs weigh nothing.`}</p>
        <p>{`On the ${N_TRAIN} training queries LambdaRank reaches NDCG@5 ${f3(F.lambda.train)}, ${rel(F.lambda.train, F.ranknet.train)} RankNet's ${f3(F.ranknet.train)}. On the ${TEST_Q.length} held-out queries it gets ${f3(F.lambda.test)} against ${f3(F.ranknet.test)}, which is ${rel(F.lambda.test, F.ranknet.test)} it. With three weights, ${PAIRS_Q0.length} pairs in one query and only ${TEST_Q.length} test queries, the differences are small and noisy. The real gains show up on large, noisy data, usually with boosted trees: LambdaMART uses these λ values as the gradient for gradient-boosted trees and is the standard strong baseline.`}</p>
      </>
    ),
    stage: at(8, <RankLambdaMovie />),
    takeaway: 'λ = RankNet gradient × |ΔNDCG|; top-of-list errors get pushed hardest.',
  },
  {
    title: 'Listwise: the whole list at once',
    body: (
      <>
        <p>Listwise methods compare entire lists. ListNet turns the model's scores into a probability over the documents with a softmax, turns the grades into a target probability (each document's share of the total gain), and minimizes the cross-entropy between the two.</p>
        <Tex block>{String.raw`P_s(i)=\frac{e^{s_i}}{\sum_j e^{s_j}},\qquad P_y(i)=\frac{2^{rel_i}-1}{\sum_j (2^{rel_j}-1)},\qquad L=-\sum_i P_y(i)\log P_s(i)`}</Tex>
        <p>{`High-grade documents carry most of the target, so the model learns to put its probability on them. On our data it reaches NDCG@5 ${f3(F.listnet.train)} on the training queries and ${f3(F.listnet.test)} on held-out ones. Switch to the second view to see all four methods next to the plain text-match order (${f3(BASE_MEAN_TRAIN)} and ${f3(BASE_MEAN_TEST)}).`}</p>
        <p>With a model this small and data this clean, all four land close together. The choice matters more with bigger models and noisier labels.</p>
      </>
    ),
    stage: at(9, <RankListMovie />),
    takeaway: 'Listwise: compare the whole list, here by a softmax cross-entropy.',
  },
  {
    title: 'Learning from clicks: position bias',
    body: (
      <>
        <p>Human grades are expensive, so most real systems learn from clicks. But people click what they see, and they see the top far more than the bottom. A click measures relevance and position together.</p>
        <p>{`Simulate it: eight documents that are all equally good (${pc(BIAS.eqP)} chance to be clicked when looked at), each shown ${BIAS.N_IMP} times at its position, with a look chance of 1 divided by position to the power 0.8. The click rate falls from ${f2(BIAS.rows[0].rate)} at position 1 to ${f2(BIAS.rows[7].rate)} at position 8, with no difference in quality at all.`}</p>
        <p>{`The fix is inverse propensity weighting: count each click as 1 divided by the chance that position is looked at. The rates become ${f2(BIAS.rows[0].ipw)} and ${f2(BIAS.rows[7].ipw)}, close to the true ${f2(BIAS.eqP)}. The danger is real: document A (true chance ${f2(BIAS.A.p)}) shown first gets a click rate of ${f2(BIAS.A.rate)}, while the better document B (${f2(BIAS.B.p)}) shown fifth gets only ${f2(BIAS.B.rate)}. Weighted, B wins ${f2(BIAS.B.ipw)} to ${f2(BIAS.A.ipw)}. The look chances must themselves be estimated, for example by randomly shuffling a small share of traffic.`}</p>
      </>
    ),
    stage: at(10, <RankBiasMovie />),
    takeaway: 'Clicks follow position; weight each click by 1 ÷ look chance.',
  },
  {
    title: 'Two stages, and testing for real',
    body: (
      <>
        <p>{`A ranking model is too slow to run on every document. Real systems retrieve first, cheaply, then rank. Scoring ${STAGES.corpus.toLocaleString('en-US')} documents at an assumed ${STAGES.heavyMs} ms each takes ${Math.round(STAGES.allSeconds)} seconds; a cheap pass at ${STAGES.cheapMs} ms plus the model on ${STAGES.cand.toLocaleString('en-US')} survivors takes ${STAGES.twoSeconds.toFixed(1)} seconds.`}</p>
        <p>{`The price is that the first stage caps the second. In our data, keeping the top ${TWO.K} of ${ND} by text match holds ${pc(TWO.recall)} of the good documents. Reranking those gives NDCG@5 ${f3(TWO.twoStage)}, against ${f3(TWO.textOnly)} for text match alone and ${f3(TWO.fullModel)} if the model could see all ${ND}.`}</p>
        <p>{`Finally, offline NDCG is only a proxy. The real test is live. An A/B test splits users between two rankers. Interleaving is more sensitive: it shows each user one mixed list and credits clicks to the ranker that owns the clicked document. In a simulation with ${ONLINE.N_USERS.toLocaleString('en-US')} users, ${ONLINE.a} preferred the pointwise ranker, ${ONLINE.b} preferred LambdaRank and ${ONLINE.tie} tied (${ONLINE.none} clicked nothing). Offline gaps this small need a lot of traffic to confirm.`}</p>
      </>
    ),
    stage: at(11, <RankStageMovie />),
    takeaway: 'Retrieve cheaply, rank carefully, and confirm online.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Define NDCG@k.</dt><dd>{`The sum over the top k of (2^grade − 1) / log2(position + 1), divided by the same sum for the perfect order. In our example one query gets ${f2(WORK.dcg)} / ${f2(WORK.idcg)} = ${f3(WORK.ndcg)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why not just regress the relevance grade?</dt><dd>{`Regression cares about exact values and treats every position alike. Two lists with the same squared error scored NDCG@5 ${f3(S.top.ndcg)} and ${f3(S.bottom.ndcg)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Pointwise, pairwise, listwise?</dt><dd>Pointwise predicts each grade alone, pairwise learns which of two comes first (RankNet), listwise works with the whole list (ListNet, LambdaRank).</dd></dl>
        <dl className="lsn-qa"><dt>Why can't we optimize NDCG directly?</dt><dd>It depends on a sort, so it is piecewise flat in the scores and its gradient is zero or undefined.</dd></dl>
        <dl className="lsn-qa"><dt>What does LambdaRank change from RankNet?</dt><dd>It multiplies each pair's gradient by the |ΔNDCG| of swapping the two, so top positions get the most attention. LambdaMART runs the same idea with boosted trees.</dd></dl>
        <dl className="lsn-qa"><dt>Why are clicks biased training labels?</dt><dd>{`Higher positions are looked at more: equal documents got click rates from ${f2(BIAS.rows[0].rate)} down to ${f2(BIAS.rows[7].rate)}. Weight clicks by 1 / look chance, estimated from randomized traffic.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why retrieve and re-rank in two stages?</dt><dd>The heavy model is too slow for the whole corpus, so a cheap stage narrows it first. Its recall limits what the ranker can reach.</dd></dl>
        <dl className="lsn-qa"><dt>How do you compare two rankers online?</dt><dd>A/B test, or interleave their results in one list and compare clicks per ranker; interleaving needs far fewer users.</dd></dl>
      </>
    ),
    stage: at(12, <RankStageMovie />),
    takeaway: 'NDCG, three formulations, ΔNDCG weights, click bias, two stages.',
  },
];

export default function LcLearningToRank({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
