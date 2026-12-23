import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ConMovie, ExplMovie, MatMovie, PopMovie } from '../three/learn/RecfMoviesA';
import { ColdMovie, ItemMovie, SparseMovie, UserMovie } from '../three/learn/RecfMoviesB';
import { BoardMovie, CovMovie, EvalMovie, PipeMovie } from '../three/learn/RecfMoviesC';
import {
  BLANK, CAND, CF_SCORE, COVER, ICF, ICNT, IMEAN, ITEMS, KNOWN, LAMBDA, NEW_CONTENT, NI, NOVEL, NU, PAIRS, PAIRS_OK, PAIRS_OK_SPARSE, PREC, PROF, RECALL, RERANKED, UCF, UMEAN, USIM, W_CF, CONTENT, f2, f3, hits, topk,
} from '../three/learn/recfStoryData';

const FLOW = ['The matrix', 'Feedback', 'Popularity', 'Content', 'User-user', 'Item-item', 'Sparsity', 'Cold start', 'Pipeline', 'Hold-out', 'Coverage', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="recommendation foundations flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/search-ranking-recommendations/${to}`}>{children}</a>;

const STEPS: LessonStep[] = [
  {
    title: 'One tiny matrix, nine blanks',
    body: (
      <>
        <p className="lsn-definition">A <b>recommender system</b> suggests items to a user who typed no query. It learns from past behaviour, laid out as a <b>user × item matrix</b> with most cells empty, and its job is to fill in the blanks and rank them.</p>
        <p><b>In plain words:</b> guess what each person would think of the things they have not tried, then show the best guesses first.</p>
        <p>{`Everything here uses one made-up matrix: five users (Ana, Ben, Cy, Dee, Eli), six items (I1 to I6, think of them as films) and ratings from 1 to 5. Of the ${NU} × ${NI} = ${NU * NI} cells, ${KNOWN} hold a rating and ${BLANK} are blank. Ana has rated four items and has two blanks, I4 and I5. Our running question: which of the two should we show her?`}</p>
        <p>Each method below answers it differently, and each answer is worked out on this one grid so you can check the arithmetic yourself. Search ranking, where a query is given, is the neighbouring topic; see <L to="ranking-fundamentals">ranking fundamentals</L>.</p>
      </>
    ),
    stage: at(0, <MatMovie />),
    takeaway: `${KNOWN} of ${NU * NI} cells are rated; recommendation means filling the ${BLANK} blanks and ranking them per user.`,
  },
  {
    title: 'Explicit and implicit feedback',
    body: (
      <>
        <p>{`Ratings are explicit feedback: a clear signal, but few people give them. Most real systems run on implicit feedback, what people do: open, watch, buy. Take Ana. Explicitly she gave 5, 4, 1, ?, ?, 2. Implicitly we only know she opened I1, I2, I3 and I6, so each becomes a 1.`}</p>
        <p>{`Look at what vanished. She rated I3 a 1, a clear dislike, yet the log records it exactly like I1, her 5. Across all five users, the log turns every one of the ${KNOWN} rated cells into a 1, including the low ones. And a 0 is ambiguous: she may never have seen I4, or seen it and passed. An explicit blank at least says "no opinion recorded".`}</p>
        <p>The practical consequence is that implicit systems have to sample negatives from the zeros, and doing that without bias is half the work. How that choice feeds back on itself is the subject of <L to="exploration-feedback-loops">exploration and feedback loops</L>.</p>
      </>
    ),
    stage: at(1, <ExplMovie />),
    takeaway: 'Implicit data is plentiful but loses the dislikes, and a 0 can mean "not seen".',
  },
  {
    title: 'The popularity baseline',
    body: (
      <>
        <p>Before anything clever, build the cheapest recommender: show each item&rsquo;s average rating, highest first, skipping what the user has already rated. Any real method has to beat this, so it is also the number to compare against.</p>
        <p>{`For Ana: I4 was rated 2, 4 and 5 by three people, average ${f3(IMEAN[3])}. I5 was rated 4, 2 and 5, also ${f3(IMEAN[4])}. A tie, broken by the lower id, so Ana would see I4 first. I1 has the best average (${f3(IMEAN[0])}) but she has already rated it.`}</p>
        <p>{`The weakness is that the list does not depend on who is asking. Ben, Cy, Dee and Eli get their own unrated items sorted by the same column averages. That gives a surprisingly strong baseline in many products and a surprisingly weak recommender in this one.`}</p>
      </>
    ),
    stage: at(2, <PopMovie />),
    takeaway: `Average rating: I4 and I5 tie at ${f3(IMEAN[3])}; the list ignores who is asking.`,
  },
  {
    title: 'Content-based: item features and a user profile',
    body: (
      <>
        <p>Content-based recommenders describe items by features and compare them with a profile of the user&rsquo;s taste. Here each item has three made-up features: (action, romance, scifi), one if it has that quality. I1 is (1,0,1), I2 (0,0,1), I3 (1,1,0), I4 (1,0,0), I5 (0,1,1), I6 (0,1,0).</p>
        <p>{`Ana's profile is her rated items' vectors, each multiplied by her rating, summed, and divided by the ratings' total: (5,0,5) + (0,0,4) + (1,1,0) + (0,2,0) = (6,3,9), divided by 12, gives (${PROF(0).map((v) => f2(v)).join(', ')}). She leans scifi.`}</p>
        <p>{`Then score each blank by cosine similarity, the dot product divided by both lengths: I4 gets ${f3(CONTENT(0, 3))} and I5 gets ${f3(CONTENT(0, 4))}, so I5 first. Nobody else's ratings were used, which is the strength: a brand-new item with features can be scored at once (we will do that for I7 below). The weakness is the third scene: you only ever get more of what you already like.`}</p>
      </>
    ),
    stage: at(3, <ConMovie />),
    takeaway: `Profile (0.50, 0.25, 0.75); cosine with I5 ${f3(CONTENT(0, 4))} beats I4 ${f3(CONTENT(0, 3))}.`,
  },
  {
    title: 'User-user collaborative filtering',
    body: (
      <>
        <p>Collaborative filtering (CF) ignores features and uses only who liked what. User-user CF finds people whose taste matches yours and lets them vote. To compare fairly, each rating is first centred on that user&rsquo;s own mean, so a generous rater and a harsh one can still agree.</p>
        <Tex block>{String.raw`\hat r_{ui} = \bar r_u + \frac{\sum_{v} \text{sim}(u,v)\,(r_{vi} - \bar r_v)}{\sum_v |\text{sim}(u,v)|}`}</Tex>
        <p>{`Similarity is the cosine of the centred ratings on the items both rated. Ana and Ben share I1, I2 and I6; both rate I1 and I2 above their means and I6 below, so the similarity is ${f3(USIM[0][1])}. To predict Ana on I5 we use everyone who rated it: Ben (${f3(USIM[0][1])}), Dee (${f3(USIM[0][3])}) and Cy, whose taste is the opposite (${f3(USIM[0][2])}). A negative neighbour rating below their mean (Cy gave a 2) counts as evidence for the item.`}</p>
        <p>{`The prediction is her mean ${f2(UMEAN[0])} plus the weighted deviation: ${f3(UCF(0, 4))} stars for I5, against ${f3(UCF(0, 3))} for I4. Cy's similarity rests on only two shared items, which is a warning that comes back in the sparsity step.`}</p>
      </>
    ),
    stage: at(4, <UserMovie />),
    takeaway: `Ana on I5: ${f2(UMEAN[0])} + weighted neighbour deviations = ${f3(UCF(0, 4))}; on I4 only ${f3(UCF(0, 3))}.`,
  },
  {
    title: 'Item-item collaborative filtering',
    body: (
      <>
        <p>Turn the table: instead of similar users, find similar items, meaning items that the same people rate the same way. The similarity is the adjusted cosine: each rating is centred on its user&rsquo;s mean, then the cosine is taken over the users who rated both items.</p>
        <Tex block>{String.raw`\hat r_{ui} = \frac{\sum_{j \in N(i)} \text{sim}(i,j)\, r_{uj}}{\sum_{j \in N(i)} \text{sim}(i,j)}`}</Tex>
        <p>{`I1 and I5 were both rated by Ben and Dee, and both were above average for both people, so sim(I5, I1) = 1.000. Ana rated I1, I2, I3 and I6. Keeping only the positively similar ones, I1 (1.000, she gave 5) and I2 (0.998, she gave 4), the prediction for I5 is (1.000 × 5 + 0.998 × 4) / (1.000 + 0.998) = ${f3(ICF(0, 4))}. For I4 it is ${f3(ICF(0, 3))}.`}</p>
        <p>The two CF methods agree on the order. Item-item is the one production systems often prefer: there are fewer items than users, item similarities change slowly, so the table can be built offline, and the answer explains itself, &ldquo;because you rated I1 and I2&rdquo;. The 1.000 above is a flag too: two raters make any similarity look perfect.</p>
      </>
    ),
    stage: at(5, <ItemMovie />),
    takeaway: `Ana on I5: ${f3(ICF(0, 4))} from I1 and I2; item similarities can be precomputed.`,
  },
  {
    title: 'Sparsity: not enough overlap',
    body: (
      <>
        <p>{`Both CF methods need shared ratings, and real matrices rarely have them. In our matrix Ana and Ben share three items, Ana and Cy two. Of ${PAIRS} pairs of users, ${PAIRS_OK} share at least two items. Now keep only each user's two highest ratings: only ${PAIRS_OK_SPARSE} pair of ${PAIRS} still shares two items, and a similarity computed from a single shared item says almost nothing.`}</p>
        <p>{`Scale it up. A made-up catalogue of 100,000 items where each user rates 20 is 0.020% filled. If two such users picked at random, they would share 20 × 20 / 100,000 = 0.004 items on average. Real tastes cluster, so the true overlap is larger, but still far too thin for neighbour methods to be reliable. (The 100,000 and 20 are illustrative round numbers, not a measured dataset.)`}</p>
        <p>The standard answer is to stop comparing pairs and learn a short vector for every user and item instead, which is what <L to="matrix-factorization-embeddings">matrix factorisation and embeddings</L> does.</p>
      </>
    ),
    stage: at(6, <SparseMovie />),
    takeaway: `Overlap vanishes fast: ${PAIRS_OK} of ${PAIRS} user pairs share 2+ items here, ${PAIRS_OK_SPARSE} once ratings thin out.`,
  },
  {
    title: 'The cold-start problem',
    body: (
      <>
        <p>A new item or a new user has no history, and each method fails in its own way. Take a made-up new item I7 with features (1,0,1) and no ratings. Item-item needs shared raters: 0 / 0. User-user needs a neighbour who rated it: nothing. Content-based needs only its features: cosine with Ana&rsquo;s profile is 1.25 / (0.935 × 1.414) = {f3(NEW_CONTENT)}, higher than I5&rsquo;s, so it can be recommended straight away.</p>
        <p>{`Now a new user, Fay, with no ratings. Her mean is 0 / 0, no shared items exist, and a content profile has nothing to average. Only the average-rating list still works, and I1 comes first at ${f3(IMEAN[0])}. In practice you show that list and ask her to rate a few items.`}</p>
        <p>The last scene is the table: no single method handles both. There is also a trap, because an item nobody sees gets no ratings and so is never recommended. Breaking that loop on purpose is the topic of <L to="exploration-feedback-loops">exploration and feedback loops</L>.</p>
      </>
    ),
    stage: at(7, <ColdMovie />),
    takeaway: 'CF fails for new users and new items; content works for items, averages work for users.',
  },
  {
    title: 'Candidate generation, ranking and re-ranking',
    body: (
      <>
        <p>With millions of items you cannot run a heavy model on all of them. Production systems work in three stages: <b>candidate generation</b> pulls a few hundred plausible items cheaply, <b>ranking</b> scores each with a better model, <b>re-ranking</b> adjusts the list with rules such as diversity or freshness.</p>
        <p>{`Ana's three candidates: I5 and I4 from the matrix and the new I7. The ranking score blends two signals (the ${W_CF} weight is made up): ${W_CF} × (predicted rating / 5) + ${f2(1 - W_CF)} × content cosine. I5 gets ${f3(0.5 * (CF_SCORE(CAND[0]) / 5) + 0.5 * CONTENT(0, 4))}. I7 has no ratings, so its rating term borrows Ana's mean, and it still scores well on content. I4 trails.`}</p>
        <p>{`Re-ranking then subtracts ${LAMBDA} times each item's feature similarity to what is already picked (the ${LAMBDA} is made up too). I7 resembles I5, so it loses ${f2(LAMBDA * 0.5)}, and I4, which is unlike I5, moves above it: ${RERANKED.chosen.map((i) => (i === 6 ? 'I7' : ITEMS[i])).join(', ')}. Accurate scores alone would have shown two near-duplicates side by side. The heavier models for the ranking stage are in `}<L to="deep-recommenders">deep recommenders</L>.</p>
      </>
    ),
    stage: at(8, <PipeMovie />),
    takeaway: 'Generate cheaply, rank with a better model, then re-rank for variety: I5, I4, I7.',
  },
  {
    title: 'Hold-out evaluation: precision and recall',
    body: (
      <>
        <p>To grade a recommender, hide some behaviour, recommend, then compare. Here the nine blank cells have made-up hidden ratings, and a hidden rating of 4 or 5 counts as relevant. Ana&rsquo;s hidden ratings are I4 = 2 and I5 = 5, so only I5 is relevant.</p>
        <p>{`Item-item CF puts I5 first: a hit. Precision@1 is hits divided by items shown: 1 / 1 = 1.00. Recall@1 is hits divided by relevant items: 1 / 1 = 1.00. With k = 2 the list is I5, I4: precision@2 = 1 / 2 = 0.50 and recall@2 stays 1.00. A longer list can only raise recall and tends to lower precision.`}</p>
        <p>{`Over all five users item-item scores precision@1 ${f2(PREC('item', 1))} (${hits('item', 0, 1) + hits('item', 1, 1) + hits('item', 2, 1) + hits('item', 3, 1) + hits('item', 4, 1)} hits in ${NU}), recall@1 ${f2(RECALL('item', 1))}; the average-rating list scores ${f2(PREC('pop', 1))}. Five users prove nothing, since the test is the arithmetic and not the evidence; real evaluation uses thousands of held-out events, and the ranking metrics in `}<L to="ranking-fundamentals">ranking fundamentals</L> carry over directly.</p>
      </>
    ),
    stage: at(9, <EvalMovie />),
    takeaway: `Precision@1: item-item ${f2(PREC('item', 1))}, average rating ${f2(PREC('pop', 1))}; recall@1 ${f2(RECALL('item', 1))}.`,
  },
  {
    title: 'Coverage and novelty',
    body: (
      <>
        <p>Accuracy is not the only thing to check. <b>Coverage</b> is the share of the catalogue that ever gets recommended; <b>novelty</b> is how unusual the recommended items are, measured as −log2 of the share of users who rated them (a rarer item scores higher).</p>
        <p>{`Item-item's five top-1 recommendations land on four distinct items, so coverage is 4 / ${NI} = ${f3(COVER('item', 1))}. I5 was rated by ${ICNT[4]} of ${NU} users, so its novelty is −log2(0.6) = 0.737, and averaging the five gives ${f3(NOVEL('item', 1))}.`}</p>
        <p>{`Compare a made-up list that shows I1 to everyone: coverage 1 / ${NI} = ${f3(1 / NI)}, novelty −log2(0.8) = 0.322. The four methods here tie on both numbers, so they only separate on accuracy. In real systems the three pull against each other: tuning only for accuracy tends to narrow the list to the already popular.`}</p>
      </>
    ),
    stage: at(10, <CovMovie />),
    takeaway: `Item-item: coverage ${f3(COVER('item', 1))}, novelty ${f3(NOVEL('item', 1))}; a one-item list scores 0.167 and 0.322.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Explicit versus implicit feedback?</dt><dd>Explicit is a stated rating: clear but scarce. Implicit is behaviour: plentiful, but a 0 may mean "not seen", and a disliked item that was opened looks like a liked one.</dd></dl>
        <dl className="lsn-qa"><dt>Why centre ratings in user-user CF?</dt><dd>People use the scale differently. Subtracting each user&rsquo;s mean compares taste, not generosity, and lets a negative similarity count as evidence against.</dd></dl>
        <dl className="lsn-qa"><dt>Why do many systems prefer item-item?</dt><dd>Fewer items than users, slower-changing similarities that can be precomputed offline, and an explanation for free.</dd></dl>
        <dl className="lsn-qa"><dt>What is cold start and how do you handle it?</dt><dd>No history for a new user or item, so CF has nothing to compare. Use content features, popularity as a fallback, a few onboarding ratings, and deliberate exposure for new items.</dd></dl>
        <dl className="lsn-qa"><dt>What are the three pipeline stages?</dt><dd>Generate candidates cheaply, rank them with a heavier model, re-rank with rules such as diversity. Each stage spends more per item on fewer items.</dd></dl>
        <dl className="lsn-qa"><dt>Precision@k versus recall@k, and what else do you check?</dt><dd>Precision is the share of the shown list that was relevant; recall is the share of relevant items that were shown. Add coverage and novelty so accuracy is not bought by recommending the same few items. For the learned alternative to neighbours see <L to="matrix-factorization-embeddings">matrix factorisation</L>, and the wider ML view is on the <a href="/docs/machine-learning/recommender-systems">recommender systems page</a>.</dd></dl>
      </>
    ),
    stage: at(11, <BoardMovie />),
    takeaway: `Matrix, baseline, content, CF, cold start, three stages, measured: ${f2(PREC('item', 1))} against ${f2(PREC('pop', 1))}.`,
  },
];

export default function LcRecommendationFoundations({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
void [topk, UMEAN, PROF, UCF, IMEAN, ITEMS, CAND];
