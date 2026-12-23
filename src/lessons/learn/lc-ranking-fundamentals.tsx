import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AbMovie, BiasMovie, ClickModelMovie, InterleaveMovie, SummaryMovie } from '../three/learn/RankfMoviesC';
import { ApMovie, LossesMovie, MrrMovie, NdcgMovie } from '../three/learn/RankfMoviesB';
import { LabelsMovie, PageRankMovie, PrecRecMovie, StagesMovie } from '../three/learn/RankfMoviesA';
import {
  AB, AP, AP_SEEN, AP_SUM, CASCADE, CTR_EXACT, DCG, DCG_LIN, IDCG, LAB, LIST_CE, MAP, MRR, NDCG, PAIRS_ALL, PAIR_LOSS, PR, PW_MSE, P_AT, QUERY, R_AT, SESS_WIN, SIM, TDI, TOTAL_REL, nz,
} from '../three/learn/rankfStoryData';

const FLOW = ['Three stages', 'PageRank', 'Labels', 'Precision, recall', 'MRR', 'AP, MAP', 'NDCG', 'Loss families', 'Position bias', 'Click models', 'A/B test', 'Interleaving', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="ranking fundamentals flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Retrieve, score, re-rank',
    body: (
      <>
        <p className="lsn-definition"><b>Ranking</b> orders a set of candidate items by how well they answer a query or suit a user. Real systems do it in stages: a cheap <b>candidate generation</b> step picks a few hundred items out of millions, a heavier model <b>scores</b> them, and a last <b>re-rank</b> step applies rules before the page is shown.</p>
        <p><b>In plain words:</b> first narrow the field quickly, then judge the finalists carefully, then tidy the list.</p>
        <p>{`Everything in this lesson uses one query, “${QUERY}”, and ten made-up documents d1 to d10. The cheap stage gives each a word-match score, for example d5 9.1, d3 8.7, d7 8.2, and keeps the top 8. That cuts d9 (score 5.9) and d10 (5.0). The cut matters: d9 is actually relevant, so no later stage can ever show it, and recall is capped at 4 of ${TOTAL_REL} = ${nz(4 / TOTAL_REL)} before any model runs.`}</p>
        <p>The heavier model then reads query and document together and gives d3 2.4, d5 2.1, d7 1.5, d1 1.2, d2 0.9, d8 0.7, d4 0.5, d6 0.2 (made up). A re-rank rule gives fresh pages +0.5, and d5 is fresh: 2.1 + 0.5 = 2.6, which beats d3 at 2.4. So the final list is d5, d3, d7, d1, d2, d8, d4, d6, and that is the list every metric below will score. For the cheap word-match scores themselves see <a href="/docs/search-ranking-recommendations/tf-idf">TF-IDF</a> and <a href="/docs/search-ranking-recommendations/bm25">BM25</a>.</p>
      </>
    ),
    stage: at(0, <StagesMovie />),
    takeaway: 'Cheap stage cuts the field (and caps recall), a model scores, rules re-rank; we score the final list.',
  },
  {
    title: 'A quality feature: PageRank',
    body: (
      <>
        <p>One score the model can use has nothing to do with the query: how much authority a page has. A page is important if important pages link to it. A random surfer follows a link with probability d, or jumps to a random page otherwise:</p>
        <Tex block>{String.raw`PR(p) = \frac{1-d}{N} + d \sum_{q \to p} \frac{PR(q)}{L(q)}`}</Tex>
        <p>{`Take four pages with links A→B, A→C, B→C, C→A, D→C, d = 0.85, and everyone starting at 0.25. Page C is linked from A, B and D. A splits its 0.25 over two links, so it gives 0.125; B and D each give all 0.25. The shares add to 0.625, so PR(C) = 0.15/4 + 0.85 × 0.625 = 0.0375 + 0.53125 = ${nz(PR.c1, 5)} after one round. Repeating for every page until nothing moves gives A ${nz(PR.final[0], 3)}, B ${nz(PR.final[1], 3)}, C ${nz(PR.final[2], 3)}, D ${nz(PR.final[3], 3)}.`}</p>
        <p>D has no in-links, so it keeps only the teleport floor 0.15/4 = 0.0375. PageRank says who is authoritative, not who answers this query: a famous page about something else still scores high, link farms can inflate it, and closed catalogues have no links at all. So it enters the stage-2 model as one feature among many.</p>
      </>
    ),
    stage: at(1, <PageRankMovie />),
    takeaway: 'PageRank = authority from links; useful as a feature, never a relevance judgement.',
  },
  {
    title: 'Relevance labels',
    body: (
      <>
        <p>To measure a ranking you need to know which results were good. A <b>relevance label</b> is a judgement for one (query, document) pair, usually graded 0 to 3: 0 off topic, 1 related, 2 good, 3 exactly what was wanted.</p>
        <p>{`Our final list has labels ${LAB.join(', ')} for d5, d3, d7, d1, d2, d8, d4, d6. The most popular-looking result, d5, is off topic (0), while d3 is perfect (3). For metrics that only ask “relevant or not” we collapse the grades: label ≥ 1 counts as relevant, giving 0 1 0 1 1 0 1 0. Four of the eight shown are relevant, and d9, the one the cheap stage cut, has label 1, so the query has R = ${TOTAL_REL} relevant documents in all.`}</p>
        <p>Labels come from trained human raters or are inferred from clicks (steps 9 and 10). Both are noisy, so before comparing models check that the labels are stable; a metric is only as good as them.</p>
      </>
    ),
    stage: at(2, <LabelsMovie />),
    takeaway: 'Graded 0 to 3 per (query, doc); binary = label ≥ 1; count the relevant docs that were never shown.',
  },
  {
    title: 'Precision@k and recall@k',
    body: (
      <>
        <p>Two plain questions about the top k results. <b>Precision@k</b>: of the k shown, what share is relevant? <b>Recall@k</b>: of all relevant documents that exist, what share is in the top k?</p>
        <Tex block>{String.raw`P@k = \frac{\text{relevant in top } k}{k}, \qquad R@k = \frac{\text{relevant in top } k}{R}`}</Tex>
        <p>{`On our list the binary labels are 0 1 0 1 1 0 1 0. For k = 3 the top three are 0, 1, 0: one hit. P@3 = 1/3 = ${nz(P_AT[2], 3)} and R@3 = 1/${TOTAL_REL} = ${nz(R_AT[2])}. At k = 5 there are 3 hits, so P@5 = 3/5 = ${nz(P_AT[4])} and R@5 = 3/${TOTAL_REL} = ${nz(R_AT[4])}. At k = 8, P@8 = 4/8 = ${nz(P_AT[7])} and R@8 = 4/${TOTAL_REL} = ${nz(R_AT[7])}.`}</p>
        <p>Recall never falls as k grows, precision wobbles, and recall stops at 0.8 because d9 was cut in step 1. Neither number cares about order inside the top k: swapping the 1 at rank 2 with the 0 at rank 1 leaves P@3 unchanged. The next metrics fix that.</p>
      </>
    ),
    stage: at(3, <PrecRecMovie />),
    takeaway: 'P@k = hits / k, R@k = hits / R; order inside the top k is invisible.',
  },
  {
    title: 'Reciprocal rank and MRR',
    body: (
      <>
        <p>When a person wants one answer (a navigation query, a question), only the position of the first good result counts. The <b>reciprocal rank</b> is 1 divided by that position, and the <b>mean reciprocal rank (MRR)</b> averages it over queries.</p>
        <Tex block>{String.raw`RR = \frac{1}{\text{rank of first relevant}}, \qquad MRR = \frac{1}{|Q|}\sum_{q} RR_q`}</Tex>
        <p>{`In our list rank 1 (d5) is off topic and rank 2 (d3) is relevant, so RR = 1/2 = 0.5. Had d3 been first it would be 1; at rank 10, 0.1. Everything after the first hit is ignored. Add two more made-up queries whose first hits are at ranks 1 and 3 (RR = 1 and 0.333): MRR = (0.5 + 1 + 0.333) / 3 = ${nz(MRR, 3)}.`}</p>
        <p>MRR is blunt but easy to explain. It cannot tell a list with one good result from a list with five.</p>
      </>
    ),
    stage: at(4, <MrrMovie />),
    takeaway: 'RR = 1 / rank of the first hit; MRR averages over queries.',
  },
  {
    title: 'Average precision and MAP',
    body: (
      <>
        <p><b>Average precision (AP)</b> rewards finding relevant documents early and finding all of them. At each rank where a relevant document appears, take the precision so far; average these over all R relevant documents, including any never shown (they add zero).</p>
        <Tex block>{String.raw`AP = \frac{1}{R}\sum_{k:\ \text{rank } k \text{ relevant}} P@k`}</Tex>
        <p>{`Our hits are at ranks 2, 4, 5, 7. Precision there: P@2 = 1/2 = 0.5, P@4 = 2/4 = 0.5, P@5 = 3/5 = 0.6, P@7 = 4/7 = 0.571. Their sum is ${nz(AP_SUM, 3)}. Dividing by R = ${TOTAL_REL} gives AP = ${nz(AP, 3)}. Dividing by 4 (only the ones we showed) would give ${nz(AP_SEEN, 3)} and hide the missed d9, which is why R is the count of all relevant documents.`}</p>
        <p>{`The mean of AP over queries is MAP. With two more made-up queries (APs 1.0 and 0.367), MAP = (${nz(AP, 3)} + 1 + 0.367) / 3 = ${nz(MAP, 3)}. Like precision it uses binary labels, so a perfect result and a barely related one count the same.`}</p>
      </>
    ),
    stage: at(5, <ApMovie />),
    takeaway: 'AP = mean of precision at each hit, divided by all R relevant; MAP averages queries.',
  },
  {
    title: 'DCG and NDCG',
    body: (
      <>
        <p><b>Discounted cumulative gain (DCG)</b> uses the graded labels. Each result earns a gain from its label, and the gain is divided by a discount that grows with rank, so the same good result is worth less lower down. <b>NDCG</b> divides by the DCG of the best possible order, giving a number from 0 to 1.</p>
        <Tex block>{String.raw`DCG = \sum_{i=1}^{n} \frac{2^{\ell_i}-1}{\log_2(i+1)}, \qquad NDCG = \frac{DCG}{IDCG}`}</Tex>
        <p>{`Labels 0 3 0 2 1 0 2 0 give gains 0 7 0 3 1 0 3 0. Rank 2: 7 / log₂3 = 7 / 1.585 = ${nz(7 / Math.log2(3), 3)}. Rank 4: 3 / log₂5 = ${nz(3 / Math.log2(5), 3)}. Rank 5: 1 / log₂6 = ${nz(1 / Math.log2(6), 3)}. Rank 7: 3 / 3 = 1. Adding them, DCG = ${nz(DCG, 3)}.`}</p>
        <p>{`The best order of the judged documents is 3 2 2 1 1 0 0 0 (d9 counts), whose DCG is IDCG = ${nz(IDCG, 3)}. So NDCG = ${nz(DCG, 3)} / ${nz(IDCG, 3)} = ${nz(NDCG, 3)}. The 2^ℓ − 1 gain makes one perfect result worth more than two good ones; with plain labels as gains the DCG would be ${nz(DCG_LIN, 3)}, which understates that.`}</p>
      </>
    ),
    stage: at(6, <NdcgMovie />),
    takeaway: 'DCG = Σ (2^label − 1) / log2(rank + 1); NDCG = DCG / best possible DCG.',
  },
  {
    title: 'Pointwise, pairwise, listwise losses',
    body: (
      <>
        <p>Metrics such as NDCG are step functions of the order, so they cannot be trained on directly. Learning to rank trains on a smooth <b>loss</b> instead, and the three families differ in what they look at: one document, one pair, or the whole list. We use the model scores from step 1 against the labels.</p>
        <p>{`Pointwise regresses each label: (2.4 − 3)² = 0.36, (2.1 − 0)² = 4.41, and so on; the eight squares sum to 10.45 and the mean squared error is ${nz(PW_MSE, 3)}. It wants the score to equal the label, though only the order matters.`}</p>
        <p>{`Pairwise takes two documents with different labels. d1 (label 2) should score above d7 (label 0), but 1.2 − 1.5 = −0.3, so the logistic loss is ln(1 + e^0.3) = ${nz(PAIR_LOSS, 3)}; had the gap been +2 it would be 0.127. Of ${PAIRS_ALL.total} pairs with different labels, ${PAIRS_ALL.wrong} are ordered wrongly.`}</p>
        <p>{`Listwise turns the scores into a softmax (the chance each document comes first) and compares it with the labels turned into shares (label / 8, since they sum to 8). The cross-entropy is ${nz(LIST_CE, 3)}, and it is zero only when the two match.`} Training these on real queries, and the LambdaRank trick of weighting pairs by the NDCG they would change, is built out in <a href="/docs/search-ranking-recommendations/learning-to-rank">learning to rank</a> and <a href="/docs/machine-learning/learning-to-rank">the machine-learning version</a>.</p>
      </>
    ),
    stage: at(7, <LossesMovie />),
    takeaway: 'Pointwise: score each doc. Pairwise: order two docs. Listwise: match a distribution over the list.',
  },
  {
    title: 'Clicks and position bias',
    body: (
      <>
        <p>Human labels are expensive, and users click all day, so clicks look like free labels. But a click needs two things: the user must see the result, and then like it.</p>
        <Tex block>{String.raw`P(\text{click at } k) = P(\text{seen at } k)\cdot P(\text{click}\mid\text{seen})`}</Tex>
        <p>{`Take five logged results where P(seen at rank k) = 1/k and P(click if seen) = 0.2, 0.3, 0.1, 0.7, 0.4 (made up). Rank 1 gets 1 × 0.2 = 0.2 clicks per impression. Rank 4, the genuinely best result, gets 0.25 × 0.7 = 0.175. All five rates are ${CTR_EXACT.map((v) => nz(v, 3)).join(', ')}.`}</p>
        <p>{`A seeded simulation of ${SIM.n} impressions agrees (${SIM.ctr.map((v) => nz(v, 3)).join(', ')}). A model trained on raw click rates would conclude that rank 1 is best and keep the current order: the old ranking teaches itself to the new model.`}</p>
      </>
    ),
    stage: at(8, <BiasMovie />),
    takeaway: 'Click = seen × liked; raw click rates reward being on top.',
  },
  {
    title: 'Click models and inverse propensity',
    body: (
      <>
        <p>A <b>click model</b> says how likely each position was to be seen. Once you know that, you can undo the bias by weighting each click by 1 over the chance it was seen, which is <b>inverse propensity scoring (IPS)</b>.</p>
        <Tex block>{String.raw`\widehat{\text{rel}}(k) = \frac{\text{click rate at } k}{P(\text{seen at } k)}`}</Tex>
        <p>{`Rank 4: 0.175 / 0.25 = 0.7. Rank 1: 0.2 / 1 = 0.2. Rank 5: 0.08 / 0.2 = 0.4. The true values are recovered, and rank 4 is now clearly the best. On the seeded run ${SIM.clicks[3]} clicks at rank 4 give ${SIM.clicks[3]} / ${SIM.n} / 0.25 = ${nz(SIM.ips[3], 4)}, close to 0.7. Variance grows where P(seen) is small, so practical systems clip the weights.`}</p>
        <p>{`Where does P(seen) come from? The simplest model is 1/k. A cascade model has the user scan top to bottom and stop at the first click: seen(k+1) = seen(k) × (1 − p(k)). With the same five results, seen = 1, ${CASCADE.slice(1).map((v) => nz(v, 4)).join(', ')}. Here a strong result at rank 4 hides rank 5 much more than 1/k would say. In practice the examination probabilities are estimated from randomised swaps or fitted to logged clicks.`}</p>
      </>
    ),
    stage: at(9, <ClickModelMovie />),
    takeaway: 'IPS divides clicks by P(seen); position-based and cascade models give different P(seen).',
  },
  {
    title: 'Offline against online: the A/B test',
    body: (
      <>
        <p><b>Offline</b> evaluation scores a ranker on judged queries with the metrics above: fast, repeatable, but the labels are a snapshot and may not match what users want. <b>Online</b> evaluation shows real users the new ranker and watches behaviour. The standard form is an A/B test: half the sessions get ranker A, half get B.</p>
        <p>{`Suppose (made-up counts) A got 2000 clicks in 20000 sessions (0.100) and B got 2100 (0.105). Pool them: p = 4100 / 40000 = 0.1025. The standard error of a difference is √(p(1 − p) · 2/n) = ${nz(AB.se, 5)}, so z = 0.005 / ${nz(AB.se, 5)} = ${nz(AB.z, 2)} and the two-sided p-value is ${nz(AB.p, 3)}. That is above 0.05, so we cannot say B is better, even though it looks it. A 95% interval for the difference, ${nz(AB.lo, 4)} to ${nz(AB.hi, 4)}, straddles zero.`}</p>
        <p>{`To detect a gap this small you need far more sessions: the usual rule of thumb 16 p(1 − p) / δ² gives about ${AB.need} per arm. So offline NDCG chooses which candidates are worth trying, and online tests decide what ships.`}</p>
      </>
    ),
    stage: at(10, <AbMovie />),
    takeaway: 'Offline = fast, stale labels; online = real users, slow and noisy; small gaps need many sessions.',
  },
  {
    title: 'Interleaving',
    body: (
      <>
        <p>An A/B test compares two groups of users, and user differences add noise. <b>Interleaving</b> shows one user a single merged list built from both rankers and credits each click to the ranker that supplied the result.</p>
        <p>{`Team-draft interleaving, by hand. A ranks d5 d3 d7 d1; B ranks d3 d1 d5 d2. Round 1, a coin lets A pick first: A takes its top, d5; then B takes its top unused, d3. Round 2, the coin lets B go first: B takes d1 (its d3 is used); A takes d7 (d5 and d3 are used). The user sees ${TDI.out.map((o) => o.id).join(' ')}. They click d3 and d1, both supplied by B, so B gets ${TDI.credit.B} credits to A's ${TDI.credit.A}: B wins this session.`}</p>
        <p>{`Over many sessions you count winners. In five sessions (the first as above, four made up) A won ${SESS_WIN.A}, B won ${SESS_WIN.B}, and ${SESS_WIN.tie} tied. Because both rankers face the same user in the same session, differences between users cancel, which makes it a paired comparison. It tells you which ranker users prefer, not by how much a business metric moves, so a short interleaving run often screens candidates before a full A/B test.`}</p>
      </>
    ),
    stage: at(11, <InterleaveMovie />),
    takeaway: 'Interleave two rankers into one list, credit clicks to the source, count session winners.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why separate retrieval from ranking?</dt><dd>{`Retrieval must be cheap because it touches everything; the ranker can be heavy because it sees few. The cost: anything retrieval drops is lost. Here d9 was relevant but cut, so recall could never exceed 4/${TOTAL_REL} = 0.8.`}</dd></dl>
        <dl className="lsn-qa"><dt>Which metric when?</dt><dd>{`Precision and recall for sets, MRR when one answer is enough, AP/MAP for binary labels with many answers, NDCG when labels are graded. On one list: P@3 = ${nz(P_AT[2], 3)}, RR = 0.5, AP = ${nz(AP, 3)}, NDCG = ${nz(NDCG, 3)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why the log in NDCG?</dt><dd>It is a gentle discount: rank 8 still counts for 1/3 of rank 1, while rank 2 counts for 0.63. The 2^label − 1 gain then makes perfect results worth much more than merely good ones.</dd></dl>
        <dl className="lsn-qa"><dt>Why not train on raw clicks?</dt><dd>Position bias: top results are clicked because they are seen. Weight clicks by 1 / P(seen), or randomise a small slice of traffic to measure it.</dd></dl>
        <dl className="lsn-qa"><dt>How do you pick between two rankers?</dt><dd>Offline NDCG on judged queries to shortlist, then interleaving for a fast preference signal, then an A/B test on the business metric before shipping.</dd></dl>
        <dl className="lsn-qa"><dt>Why is PageRank not a relevance score?</dt><dd>It is query-independent authority. It is one feature among many in the scoring model.</dd></dl>
      </>
    ),
    stage: at(12, <SummaryMovie />),
    takeaway: 'Stages, labels, six metrics, three losses, click bias and IPS, A/B and interleaving.',
  },
];

export default function LcRankingFundamentals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
