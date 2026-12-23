import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AnnMovie, EmbMovie, SoftmaxMovie, TowerMovie } from '../three/learn/DrecMoviesA';
import { CrossMovie, FmMovie, SeqMovie, WideDeepMovie } from '../three/learn/DrecMoviesB';
import { MultiTaskMovie, ServeMovie, SummaryMovie, TrainRunMovie } from '../three/learn/DrecMoviesC';
import {
  ANN, ANN_HITS, BIG, BIGANN, BLOSS, BLOSSQ, BLOSS_MEAN, BP, BPQ, BS, BUCKET, BUDGET_MS, CFG, DCN, EXU, FM, GRAD_U0, IDCG_EX, K_RANK_MAX, LOOKUP, MT, PAIRED, RECALL50, RUN, S0_NEW,
  SEQ, STAGES, SWEEP, TOTAL_MS, UV, IV, WD, dcgOf, hitFlags, nz,
} from '../three/learn/drecStoryData';

const FLOW = ['Embeddings', 'Two towers', 'Softmax loss', 'ANN', 'Wide & deep', 'Cross layer', 'FM', 'Sequence', 'Multi-task', 'Training run', 'Serving', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="deep recommenders flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const n3 = (v: number) => nz(v, 3), c = (v: number) => v.toLocaleString('en-US');
const RF = '/docs/search-ranking-recommendations/recommendation-foundations', MF = '/docs/search-ranking-recommendations/matrix-factorization-embeddings', EX = '/docs/search-ranking-recommendations/exploration-feedback-loops';
const fl = { mf: hitFlags(EXU.mf), tt: hitFlags(EXU.tt) };
const hitRanks = (f: number[]) => f.map((h, i) => (h ? i + 1 : 0)).filter(Boolean).join(' and ');
const nh = (f: number[]) => f.reduce((a, b) => a + b, 0);
const best = Math.max(...Object.values(RUN).map((r) => r.ndcg));
void best;

const STEPS: LessonStep[] = [
  {
    title: 'Ids become rows of a table',
    body: (
      <>
        <p>A recommender mostly sees ids: user 2, item 4. A neural network wants numbers, so each id gets a short vector of its own, stored as one row of a table. Looking up the vector for item 3 is the same as multiplying a one-hot vector by the table, but the product is all zeros except one term, so nobody does the multiplication in practice: the row is just read.</p>
        <p>{`Take six made-up items and a table with three numbers per item. “Robot” is id 3, so its one-hot is (0, 0, 0, 1, 0, 0). Column by column the sum has a single non-zero term: 1 × 0 = ${nz(LOOKUP[0], 1)}, then 1 × 0.8 = ${nz(LOOKUP[1], 1)}, then 1 × 0.7 = ${nz(LOOKUP[2], 1)}. The answer, (0, 0.8, 0.7), is row 3 of the table copied out. A user id works the same way on the user table, and the six numbers go into the model together.`}</p>
        <p>{`At production size the table is the model. ${c(BIG.ids)} ids at ${BIG.dim} numbers each is ${c(BIG.params)} parameters, about ${(BIG.bytes / 1e6).toFixed(0)} MB at four bytes. A batch only moves the rows it touched, and a rare id is touched rarely, so its row stays close to its random start. The next lessons in this track build on this: how embeddings are learned from a rating matrix is in `}<a href={MF}>matrix factorisation and embeddings</a>{`, and what the ids stand for in `}<a href={RF}>recommendation foundations</a>.</p>
      </>
    ),
    stage: at(0, <EmbMovie />),
    takeaway: 'An id is a row of a table; a one-hot times the table just reads that row. The table is the biggest part of the model.',
  },
  {
    title: 'Two towers and one dot product',
    body: (
      <>
        <p>A <b>two-tower</b> model builds one vector for the user and one for the item, each from its own small network, and scores the pair with a dot product. Neither tower sees the other's input. That is a limit (step 5 returns to it) and also the reason the design is fast.</p>
        <Tex block>{String.raw`s(u, i) = f_\theta(u)^{\top} g_\phi(i)`}</Tex>
        <p>{`By hand, with made-up tower weights: Asha's table row (0.8, 0.3, −0.2) goes through a 2 × 3 weight matrix and a ReLU to give u = (${nz(UV[0][0], 2)}, ${nz(UV[0][1], 2)}); Heist's row (0.9, 0.2, −0.1) goes through its own matrix to give v = (${nz(IV[0][0], 2)}, ${nz(IV[0][1], 2)}). The score is ${nz(UV[0][0], 2)} × ${nz(IV[0][0], 2)} + 0 × ${nz(IV[0][1], 2)} = ${n3(BS[0][0])}. Plotted, items are points and a user is a direction; the best items lie furthest along it.`}</p>
        <p>Because an item vector depends only on the item, all item vectors can be computed before any request arrives. Only the user tower has to run online. That is what makes the next step, finding the top items among millions, possible.</p>
      </>
    ),
    stage: at(1, <TowerMovie />),
    takeaway: 'User vector and item vector from separate networks; score = dot product. Item vectors are precomputed.',
  },
  {
    title: 'Training with an in-batch softmax',
    body: (
      <>
        <p>Training data is a list of (user, clicked item) pairs. The cheap way to get negatives is to reuse the other clicks in the same batch: for each user, the item they clicked is the right answer and the other items in the batch are the wrong ones. The loss is a softmax cross-entropy over the batch.</p>
        <Tex block>{String.raw`P(i \mid u) = \frac{e^{s(u,i)}}{\sum_{j \in \text{batch}} e^{s(u,j)}}, \qquad \text{loss} = -\ln P(\text{clicked} \mid u)`}</Tex>
        <p>{`A batch of three clicks: Asha with Heist, Ben with Space, Caro with Romcom. Asha's row of scores is ${BS[0].map((v) => n3(v)).join(', ')}. The exponentials sum to ${n3(BS[0].reduce((a, v) => a + Math.exp(v), 0))}, so P(Heist) = ${n3(BP[0][0])} and the loss is −ln ${n3(BP[0][0])} = ${n3(BLOSS[0])}. The other rows give ${n3(BLOSS[1])} and ${n3(BLOSS[2])}, so the batch loss is ${n3(BLOSS_MEAN)}.`}</p>
        <p>{`The gradient on Asha's vector is Σ (P − target) · v over the batch items, which here is (${n3(GRAD_U0[0])}, ${n3(GRAD_U0[1])}). One step of size 0.5 moves Asha's score for Heist from ${n3(BS[0][0])} to ${n3(S0_NEW)}. Popular items appear in batches more often, so they are punished as negatives more often than they deserve; the usual fix subtracts ln q, the log of the item's sampling share, from each score. With made-up shares 0.3, 0.15 and 0.05 the row becomes ${BS[0].map((v, b) => n3(v - Math.log([0.3, 0.15, 0.05][b]))).join(', ')}, P(Heist) falls to ${n3(BPQ[0][0])} and the loss rises from ${n3(BLOSS[0])} to ${n3(BLOSSQ[0])}: the rare items now count as harder negatives.`}</p>
      </>
    ),
    stage: at(2, <SoftmaxMovie />),
    takeaway: `Softmax over the batch: loss ${n3(BLOSS[0])} for Asha, gradient moves her vector toward Heist; subtract ln q so popular items are not over-punished.`,
  },
  {
    title: 'Retrieval with an approximate index',
    body: (
      <>
        <p>With item vectors stored, retrieval is “find the items whose vector has the largest dot product with the user vector”. Scanning every item is exact and too slow at scale, so an <b>approximate nearest-neighbour</b> index groups items first and searches only the groups that look closest to the query.</p>
        <p>{`On our six items, two groups (A holds Heist, Noir and Romcom; B holds Space, Robot and Cooking, found by a few rounds of averaging). Asha's dot with the centre of A is ${n3(UV[0][0] * 0.51666 + UV[0][1] * 0.23333)} and with B it is ${n3(UV[0][0] * 0.13333 + UV[0][1] * 0.9)}, so only group A is scored: ${ANN[0].dots} dot products instead of six, same winner. Across the four users ${ANN_HITS} of 4 got exactly the best item. That is the trade: fewer dot products, and sometimes the true best sits across a border and is missed.`}</p>
        <p>{`At ten million items with ${c(BIGANN.lists)} lists and eight probed, a request costs ${c(BIGANN.lists)} centre dots plus 8 × ${c(Math.round(BIGANN.n / BIGANN.lists))}, about ${c(BIGANN.dots)} instead of ${c(BIGANN.brute)}, roughly ${nz(BIGANN.brute / BIGANN.dots, 0)} times fewer. Probing more lists raises recall and latency together. (The tiny example proves nothing about quality; it only shows the mechanism.)`}</p>
      </>
    ),
    stage: at(3, <AnnMovie />),
    takeaway: 'Group the item vectors, score only the closest groups: far fewer dot products, with a chance of missing the true best.',
  },
  {
    title: 'Wide and deep: memorise and generalise',
    body: (
      <>
        <p>A two-tower model cannot say “this user and this item together”. The ranker, which sees one candidate at a time, can. <b>Wide and deep</b> adds two parts into one logit: a wide linear part on hand-crossed binary features, which memorises pairs seen often, and a deep part, an MLP on embeddings, which generalises to pairs never seen.</p>
        <Tex block>{String.raw`\text{logit} = \underbrace{w^{\top}\phi(\text{crosses})}_{\text{wide}} + \underbrace{\text{MLP}(e_u, e_i)}_{\text{deep}}, \qquad p = \sigma(\text{logit})`}</Tex>
        <p>{`Caro (id 2) with Romcom (id 4). The deep input is her row and the item's row, six numbers. The two hidden units give ${n3(WD.h[0])} and ${n3(WD.h[1])}, so deep = 1.2 × ${n3(WD.h[0])} + 0.8 × ${n3(WD.h[1])} − 0.4 = ${n3(WD.deep)}. The wide part has the crossed flag “likes romance and the item is romance” = 1 with weight 1.5, an item flag with weight 0.3 and a bias of −0.5: ${nz(WD.wide, 2)}. The logit is ${n3(WD.z)} and p = ${n3(WD.p)}. Without the crossed flag the wide part is ${nz(WD.wideNoCross, 2)} and p falls to ${n3(WD.pNo)}. All weights here are made up; training chooses them.`}</p>
        <p>The cost is that a person has to decide which crosses to write. The next two steps learn the crosses instead.</p>
      </>
    ),
    stage: at(4, <WideDeepMovie />),
    takeaway: `Wide (crossed flags) ${nz(WD.wide, 2)} + deep (MLP) ${n3(WD.deep)} = logit ${n3(WD.z)}, p ${n3(WD.p)}; the cross alone moves p by ${n3(WD.p - WD.pNo)}.`,
  },
  {
    title: 'A cross layer learns the crosses',
    body: (
      <>
        <p>A <b>cross layer</b> builds feature products without anyone listing them. It takes the original input x₀ and the current layer's output xₗ and computes:</p>
        <Tex block>{String.raw`x_{l+1} = x_0\,(x_l^{\top} w_l) + b_l + x_l`}</Tex>
        <p>{`By hand with three numbers: x₀ = (1, 2, 0.5), w = (0.3, −0.1, 0.4), b = (0.1, 0, −0.1). First the scalar x₀ᵀw = 0.3 − 0.2 + 0.2 = ${n3(DCN.s)}. Scale x₀ by it: (${DCN.scaled.map((v) => nz(v, 2)).join(', ')}). Add b and add x₀ again (the skip) and the layer's output is (${DCN.x1.map((v) => nz(v, 2)).join(', ')}).`}</p>
        <p>{`Why this is a cross: the first output number contains x₀[0] times (w₀x₀[0] + w₁x₀[1] + w₂x₀[2]), so it holds the products of input 0 with every input, each weighted by w. A second layer repeats it on the new vector: x₁ᵀw₂ = ${n3(DCN.s2)} and x₂ = (${DCN.x2.map((v) => nz(v, 4)).join(', ')}), which now contains products of three inputs. Each layer costs 2d weights; a free weight for every pair of 1,000 inputs would be ${c((1000 * 1001) / 2)}.`}</p>
      </>
    ),
    stage: at(5, <CrossMovie />),
    takeaway: 'x₍l+1₎ = x₀ (xₗᵀw) + b + xₗ: each layer adds one more degree of feature products at 2d weights.',
  },
  {
    title: 'Factorisation machines: pair weights from vectors',
    body: (
      <>
        <p>A <b>factorisation machine</b> scores a row of mostly-zero features with a bias, a weight per active feature, and a pair term in which each feature owns a small vector and the pair's weight is the dot product of the two vectors.</p>
        <Tex block>{String.raw`\hat y = w_0 + \sum_i w_i x_i + \sum_{i<j} \langle v_i, v_j\rangle\, x_i x_j`}</Tex>
        <p>{`Three active features (all x = 1): user = Caro, item = Romcom, device = mobile, with weights 0.2, 0.4, −0.1, bias 0.1 and 2-number vectors (0.5, −0.2), (0.3, 0.6), (−0.4, 0.5). The linear part is 0.1 + 0.2 + 0.4 − 0.1 = 0.6. The pair dots are ${n3(FM.pairs[0].dot)}, ${n3(FM.pairs[1].dot)} and ${n3(FM.pairs[2].dot)}, which sum to ${n3(FM.pair)}. So ŷ = ${nz(FM.y, 2)} and p = ${n3(FM.p)}.`}</p>
        <p>{`The reason to share vectors: a pair never seen together still gets a weight, because each side's vector was learned elsewhere. The sum also needs no loop over pairs: ½[(Σv)² − Σv²] gives ${n3(FM.trick[0])} for the first factor and ${n3(FM.trick[1])} for the second, ${n3(FM.trickSum)} in all, the same as the three dots. With 40 active features that is 40 vector sums instead of 780 pairs. This is also how matrix factorisation (`}<a href={MF}>previous lesson</a>{`) appears here: with only a user and an item active, the pair term is the familiar dot product.`}</p>
      </>
    ),
    stage: at(6, <FmMovie />),
    takeaway: `Pair weight = dot of two feature vectors; ŷ = 0.6 + (${n3(FM.pair)}) = ${nz(FM.y, 2)}, computed with ½[(Σv)² − Σv²].`,
  },
  {
    title: 'Sequences: what comes next',
    body: (
      <>
        <p>So far a user was one vector. A <b>sequential recommender</b> uses what they did recently, in order, to predict the next item. A common core is attention: score each past item against the last one, turn the scores into weights with a softmax, and take the weighted sum as the user's current state.</p>
        <p>{`History: Heist, Noir, Space. The query is the last item, Space (−0.2, 0.9, 0.5), and the keys are the item rows. The dots are ${SEQ.raw.map((v) => nz(v, 2)).join(', ')}; divided by √3 they are ${SEQ.sc.map((v) => n3(v)).join(', ')}; the softmax gives weights ${SEQ.a.map((v) => n3(v)).join(', ')}. The weighted sum is ${nz(SEQ.ctx[0], 3)}, ${nz(SEQ.ctx[1], 3)}, ${nz(SEQ.ctx[2], 3)}. Dotting it with the three unseen items gives ${SEQ.cs.map((v) => n3(v)).join(', ')} (Robot, Romcom, Cooking); the softmax puts ${n3(SEQ.pr[0])} on Robot, the next-item guess.`}</p>
        <p>Real models add a position signal and a causal mask, and stack several layers, so that order and recency can change the weights. With three items there is little to be gained over a flat average, and the scene shows that honestly: both pick Robot.</p>
      </>
    ),
    stage: at(7, <SeqMovie />),
    takeaway: 'Attention: similarity to the last item → softmax weights → weighted sum of the history → score the candidates.',
  },
  {
    title: 'Several goals at once: multi-task heads',
    body: (
      <>
        <p>A click is not the only thing that matters; a clip that gets clicked and abandoned is not a good result. A <b>multi-task</b> model shares its lower layers and puts one head on top for each goal, here the chance of a click and the minutes watched if clicked. A final score combines them.</p>
        <p>{`One candidate, “${MT.rows[1].name}”, with shared vector (0.3, 0.8). The click head gives 1.5 × 0.3 − 0.5 × 0.8 − 0.4 = ${n3(MT.rows[1].zc)}, so p(click) = ${n3(MT.rows[1].pc)}. The watch head gives ${n3(MT.rows[1].zw)}, and minutes = e^${n3(MT.rows[1].zw)} = ${n3(MT.rows[1].minutes)}. Their product, ${n3(MT.rows[1].score)}, is the expected minutes per impression.`}</p>
        <p>{`With three candidates the click order is ${MT.byClick.map((i) => MT.rows[i].name).join(', ')}, but ranking by click × minutes gives ${MT.byScore.map((i) => MT.rows[i].name).join(', ')}. Training minimises L = L_click + λ·L_watch, and the weight λ and the combining formula are product decisions as much as modelling ones. All head weights are made up.`}</p>
      </>
    ),
    stage: at(8, <MultiTaskMovie />),
    takeaway: 'Shared layers, one head per goal, one combined score: click × minutes changes the order.',
  },
  {
    title: 'A seeded run against a matrix-factorisation baseline',
    body: (
      <>
        <p>{`To compare honestly we need many users, so a seeded script builds a synthetic log: ${CFG.nu} users in 4 taste groups with a device each, ${CFG.ni} items with a genre and a format, a hidden click rule that rewards a genre match, a device-format match and both together, and popularity. About ${nz(CFG.perUserTrain, 1)} training clicks per user, ${CFG.nTestUsers} users with hidden test clicks. Metrics are recall@10 (hidden clicks found in the top 10) and NDCG@10, ranking all items the user has not already clicked.`}</p>
        <p>{`One user by hand: ${EXU.test.length} hidden clicks, so the ideal top 10 would have ${Math.min(EXU.test.length, 10)} hits and IDCG = ${n3(IDCG_EX)}. MF finds ${nh(fl.mf)} at rank ${hitRanks(fl.mf)}: DCG ${n3(dcgOf(fl.mf))}, NDCG ${n3(dcgOf(fl.mf) / IDCG_EX)}. The two-tower finds ${nh(fl.tt)} at rank ${hitRanks(fl.tt)}: NDCG ${n3(dcgOf(fl.tt) / IDCG_EX)}. One user is an anecdote.`}</p>
        <p>{`Averaged over three training seeds, NDCG@10: popularity ${n3(RUN.pop.ndcg)}; MF on ids ${n3(RUN.mf.ndcg)} (range ${n3(RUN.mf.nRange[0])} to ${n3(RUN.mf.nRange[1])}); a two-tower on ids only ${n3(RUN.ttIds.ndcg)}; the two-tower with user group, device, genre and format added ${n3(RUN.tt.ndcg)} (${n3(RUN.tt.nRange[0])} to ${n3(RUN.tt.nRange[1])}). Per-user paired difference, tower minus MF: ${n3(PAIRED.tt.m)}, interval ${n3(PAIRED.tt.lo)} to ${n3(PAIRED.tt.hi)}, better for ${PAIRED.tt.better} users and worse for ${PAIRED.tt.worse}. The ids-only tower against MF is ${n3(PAIRED.ids.m)} with interval ${n3(PAIRED.ids.lo)} to ${n3(PAIRED.ids.hi)}, which includes zero: the softmax objective alone bought nothing; the gain comes from the side features, and ${BUCKET[0].tt > BUCKET[0].mf ? 'it is largest for the users with the fewest clicks' : 'it does not concentrate on sparse users'} (seed 1: ${n3(BUCKET[0].mf)} to ${n3(BUCKET[0].tt)}).`}</p>
        <p>{`Two things did not go well, and are left in. A small ranker (MLP on the tower vectors plus three cross flags) re-ordering the tower's top ${CFG.cand} came out worse: NDCG ${n3(RUN.pipeline.ndcg)}, ${n3(PAIRED.pipe.m)} against the tower alone (interval ${n3(PAIRED.pipe.lo)} to ${n3(PAIRED.pipe.hi)}). It was trained on about ${nz(CFG.perUserTrain, 0)} clicks per user, which is too little for it to beat a good retriever; I did not tune it. And the tower's recall peaked at epoch 1 and fell afterwards, so 15 epochs overtrains it (the curve is on test users, so it cannot choose the stopping point). The 50 candidates still held ${n3(RECALL50)} of the hidden clicks, so retrieval did its job. Everything here is a synthetic log with a rule I wrote: it shows mechanisms, not how a real system would score.`}</p>
      </>
    ),
    stage: at(9, <TrainRunMovie />),
    takeaway: `Tower with side features ${n3(RUN.tt.ndcg)} against MF ${n3(RUN.mf.ndcg)} NDCG@10; ids alone gained nothing, and the small re-ranker hurt (${n3(RUN.pipeline.ndcg)}).`,
  },
  {
    title: 'Serving: candidates, ranking, re-ranking',
    body: (
      <>
        <p>{`A request has a time budget, say ${BUDGET_MS} ms. The stages, with made-up costs: 8 ms for network and features; 17 ms to run the user tower and ask the index for 500 candidates out of ten million; the deep ranker at 0.05 ms per candidate, 500 × 0.05 = 25 ms; and a last re-ranking pass over 50 items at 0.1 ms each, 5 ms, where business rules and variety are applied. The total is 8 + 17 + 25 + 5 = ${nz(TOTAL_MS, 0)} ms.`}</p>
        <p>{`The budget fixes how many candidates the ranker can take. Everything except the ranker is ${nz(TOTAL_MS - STAGES[2].ms, 0)} ms, leaving ${BUDGET_MS - (TOTAL_MS - STAGES[2].ms)} ms, so at most ${c(K_RANK_MAX)} candidates. At 1,000 candidates the request takes ${nz(SWEEP[3].ms, 0)} ms; at 2,000 it takes ${nz(SWEEP[4].ms, 0)} ms and misses. The price of cutting early is that a good item dropped by retrieval never comes back, which is why retrieval is judged on recall (here ${n3(RECALL50)} for 50 candidates) and the ranker on NDCG. Choosing what to show so the system keeps learning is the subject of `}<a href={EX}>exploration and feedback loops</a>.</p>
      </>
    ),
    stage: at(10, <ServeMovie />),
    takeaway: `Candidates → rank → re-rank: ${nz(TOTAL_MS, 0)} ms of ${BUDGET_MS}; the budget leaves room for up to ${c(K_RANK_MAX)} ranked candidates.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why two towers for retrieval?</dt><dd>{`Item vectors depend only on the item, so they are computed offline and indexed; serving is one user-tower pass and an approximate search. With 10 million items and 8 of ${c(BIGANN.lists)} lists probed that is about ${c(BIGANN.dots)} dot products instead of ${c(BIGANN.brute)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does the logQ correction fix?</dt><dd>{`In-batch negatives are sampled in proportion to popularity, so popular items are punished too often. Subtracting ln q from each score fixes it; in the example the loss for Asha went from ${n3(BLOSS[0])} to ${n3(BLOSSQ[0])}.`}</dd></dl>
        <dl className="lsn-qa"><dt>What can a two-tower model not do, and who does it?</dt><dd>It cannot cross user and item features before the dot product. A ranker can, with crosses (wide and deep, a cross layer, a factorisation machine), but only on the few hundred candidates retrieval returned.</dd></dl>
        <dl className="lsn-qa"><dt>Cross layer in one line?</dt><dd>{`x₍l+1₎ = x₀(xₗᵀw) + b + xₗ: each layer raises the highest product degree by one at 2d weights. In the example x₀ = (1, 2, 0.5) became (${DCN.x1.map((v) => nz(v, 2)).join(', ')}).`}</dd></dl>
        <dl className="lsn-qa"><dt>Why does a factorisation machine handle unseen pairs?</dt><dd>Each feature has its own vector and a pair's weight is a dot product, so a pair never seen together still gets a weight from vectors learned in other rows.</dd></dl>
        <dl className="lsn-qa"><dt>{'How do you know the deep model beats a plain MF baseline?'}</dt><dd>{`Compare on the same held-out users with per-user paired differences and an interval. In the seeded run the side-feature tower beat MF by ${n3(PAIRED.tt.m)} NDCG@10 (interval ${n3(PAIRED.tt.lo)} to ${n3(PAIRED.tt.hi)}) but the ids-only tower did not (${n3(PAIRED.ids.m)}). Report what failed too: the small ranker was worse.`}</dd></dl>
        <dl className="lsn-qa"><dt>When is a sequence model worth it?</dt><dd>When the next click depends on order and recency of the last few (sessions, playlists). With a short, static history a flat average gives much the same answer.</dd></dl>
      </>
    ),
    stage: at(11, <SummaryMovie />),
    takeaway: 'Embeddings, towers, softmax loss, ANN, crosses, sequences, several goals, a baseline check, a latency budget.',
  },
];

export default function LcDeepRecommenders({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
