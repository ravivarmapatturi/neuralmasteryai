import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { TableMovie, PredictMovie, LossMovie, SgdStepMovie } from '../three/learn/MfeMoviesA';
import { RunMovie, AlsMovie, BiasMovie, ImplicitMovie } from '../three/learn/MfeMoviesB';
import { SamplingMovie, NeighbourMovie, TowerMovie, BoardMovie } from '../three/learn/MfeMoviesC';
import {
  ALPHA, B, BPR, C, COST, H8, SIM, TAGS, W_IMP, angle, GAPS, H2, H3, H4, H6, H10, HB, HP, HT, IALS, IN, LAM, LOO, MAP_COS, MASKED_ALS, MU, N_OBS, NEW_ITEM, PARAMS, ROT, SEEDS_RMSE, SGD, SGD_UP_EPOCHS, SGD_FINAL, UN, WTOT, ZERO_FILL,
  f1, f2, f3, fv, predL, TOWER, UL, VL, ALS_FROM_INIT,
} from '../three/learn/mfeStoryData';

const FLOW = ['Table', 'Predict', 'Loss', 'SGD step', 'Training', 'ALS', 'Biases', 'Implicit', 'Sampling', 'Neighbours', 'Two-tower', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="matrix factorization flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const NF = (n: number) => n.toLocaleString('en-US');
const alsUp = ALS_FROM_INIT.curve.slice(1).filter((v, k) => v > ALS_FROM_INIT.curve[k] + 1e-9).length;
const PL = SGD.lossC.slice(5, 11);
const gp = GAPS.map((g) => predL(g.u, g.i));

const STEPS: LessonStep[] = [
  {
    title: 'A table with holes, and the idea behind filling it',
    body: (
      <>
        <p className="lsn-definition"><b>Matrix factorization</b> fills in a table of ratings by giving every user and every item a short list of hidden numbers, and predicting each rating as the dot product of the two lists.</p>
        <p>{`Everything in this lesson lives on one small table: ${UN.length} people, ${IN.length} topics (${IN.join(', ')}), ratings from 1 to 5. Alice gave Algebra a 5, VecSearch a 4 and GraphRAG a 1, and never rated TwoTower. Count the known cells row by row and you get 3 + 3 + 3 + 3 = ${N_OBS} out of 16, so ${GAPS.length} cells, a quarter of the table, are blank. Those blanks are what a recommender has to guess.`}</p>
        <p>The trick is to explain the table with fewer numbers than it has cells. Write it as <Tex>{String.raw`R \approx U V^{\top}`}</Tex>, where U has one row of k = 2 numbers per user and V one row of 2 numbers per item. {`Here that is ${PARAMS} numbers for ${N_OBS} known ratings, so the toy gains nothing in size. At a million users and a hundred thousand items with k = 64 it is about 70 million numbers instead of 100 billion cells, and that is the whole point.`} If the table had no gaps, a truncated SVD would give the best such factors directly (see <a href="/lessons/lc-pca-svd">PCA and SVD</a>); the gaps are why we need a different loss, coming in step 3.</p>
        <p>For where this sits among other recommenders, see <a href="/lessons/lc-recommendation-foundations">recommendation foundations</a>.</p>
      </>
    ),
    stage: at(0, <TableMovie />),
    takeaway: 'Rating ≈ user vector · item vector; learn the vectors from the known cells, then read the blanks off.',
  },
  {
    title: 'Predicting one blank: a dot product by hand',
    body: (
      <>
        <p>{`Suppose training has given Alice the vector ${fv(UL[0])} and TwoTower the vector ${fv(VL[2])} (these come from the run in step 5, rounded to two decimals so you can follow the arithmetic). Multiply matching entries and add: ${f2(UL[0][0])} × ${f2(VL[2][0])} = ${f3(H2.p1)}, ${f2(UL[0][1])} × ${f2(VL[2][1])} = ${f3(H2.p2)}, total ${f3(H2.s)}. Alice's blank cell gets ${f2(H2.s)} stars.`}</p>
        <Tex block>{String.raw`\hat r_{ui} = \mathbf{u}_u^{\top}\mathbf{v}_i = u_1 v_1 + u_2 v_2 = \lVert \mathbf{u}\rVert\,\lVert \mathbf{v}\rVert \cos\theta`}</Tex>
        <p>{`The same number is also a picture: the two vectors point ${f1(angle(UL[0]) - angle(VL[2]))}° apart, close enough that their cosine is ${f3(H2.cosUV)}, and the two lengths ${f2(H2.nu)} and ${f2(H2.nv)} scale it up. Similar direction means similar taste.`}</p>
        <p>{`The other three blanks come out as ${gp.slice(1).map((v) => f2(v)).join(', ')}. Two of them are below 1 star, which is not a rating at all. Nothing in the model knows the scale, so in practice you clip to the range 1 to 5, or you let the loss and biases handle it. Notice that this is a real, slightly awkward result, not something to hide.`}</p>
      </>
    ),
    stage: at(1, <PredictMovie />),
    takeaway: 'A prediction is a dot product: matching entries multiplied and added; it equals length × length × cosine.',
  },
  {
    title: 'The loss: known cells only, plus a penalty',
    body: (
      <>
        <p>{`To learn good vectors we need a score for how wrong they are. Take Alice's three known ratings: the vectors predict ${H3.alice.map((x) => f3(x.p)).join(', ')} for ratings of ${H3.alice.map((x) => x.r).join(', ')}, so the squared errors are ${H3.alice.map((x) => f3(x.e2)).join(', ')} and her total is ${f3(H3.aliceSum)}. Doing that for all ${N_OBS} known cells gives ${f3(H3.sseHand)}.`}</p>
        <Tex block>{String.raw`L = \sum_{(u,i)\ \text{known}} \big(r_{ui} - \mathbf{u}_u^{\top}\mathbf{v}_i\big)^2 + \lambda\Big(\sum_u \lVert \mathbf{u}_u\rVert^2 + \sum_i \lVert \mathbf{v}_i\rVert^2\Big)`}</Tex>
        <p>{`The second part, with λ = ${LAM}, adds a penalty for long vectors: the squared lengths add up to ${f3(H3.sumNorm)}, so the penalty is ${f3(H3.penHand)} and the loss is ${f3(H3.total)}. The penalty is much bigger than the fit error here, which tells you the vectors had to grow long to reproduce 1s and 5s from only 12 ratings.`}</p>
        <p>{`Two choices matter. First, only known cells are summed. If you fill the blanks with zeros and train anyway, every blank is predicted as ${f2(ZERO_FILL.mean)}: the model has learned that unseen means hated. Training on known cells only puts the blanks at ${MASKED_ALS.gapPred.map((v) => f2(v)).join(', ')} instead. Second, the penalty has a real job. Hiding each known rating in turn and predicting it, the average error is ${f3(LOO[0].mae)} at λ = ${LOO[0].lam}, ${f3(LOO[1].mae)} at λ = ${LOO[1].lam} and ${f3(LOO[2].mae)} at λ = ${LOO[2].lam}, against ${f3(B.looMu)} for always guessing ${f1(MU)}. On this tiny table λ = 0.1 does worse than guessing the mean, and λ = 1 does clearly better; the right λ always has to be chosen on held-out data.`}</p>
      </>
    ),
    stage: at(2, <LossMovie />),
    takeaway: 'Sum squared error over known cells only, add λ times the squared lengths, and choose λ on hold-out data.',
  },
  {
    title: 'Learning: one stochastic gradient step by hand',
    body: (
      <>
        <p>{`Start from small seeded values. Take one known rating, Alice × Algebra = ${H4.o.r}, with u = ${fv(H4.u)} and v = ${fv(H4.v)}. The prediction is ${f3(H4.pr.p1)} + ${f3(H4.pr.p2)} = ${f3(H4.p)}, so the error is e = ${H4.o.r} − ${f3(H4.p)} = ${f3(H4.e)}. Each vector is pushed toward the other in proportion to that error.`}</p>
        <Tex block>{String.raw`\mathbf{u} \leftarrow \mathbf{u} + \eta\big(e\,\mathbf{v} - \tfrac{\lambda}{3}\mathbf{u}\big),\qquad \mathbf{v} \leftarrow \mathbf{v} + \eta\big(e\,\mathbf{u} - \tfrac{\lambda}{3}\mathbf{v}\big)`}</Tex>
        <p>{`With η = 0.05 and the penalty share λ/3 = ${f3(H4.g)} (each user and item appears in exactly three known ratings, so the penalty is split evenly), Alice's vector becomes ${fv(H4.un, 3)} and Algebra's becomes ${fv(H4.vn, 3)}. The prediction moves from ${f3(H4.p)} to ${f3(H4.pn)}: one step closed a small part of a big gap, which is why training takes many passes. A pass visits all ${N_OBS} known ratings in shuffled order.`}</p>
      </>
    ),
    stage: at(3, <SgdStepMovie />),
    takeaway: 'Predict, measure the error, nudge both vectors toward each other; repeat over all known ratings.',
  },
  {
    title: 'Training: the loss curve and the learned map',
    body: (
      <>
        <p>{`Run that update for ${SGD.lossC.length - 1} passes from one seeded start. The loss begins at ${f1(SGD.lossC[0])}, almost all of it fit error, and ends at ${f2(SGD_FINAL.loss)}, mostly penalty, with an RMSE of ${f3(SGD_FINAL.rmse)} on the known cells. The curve is not a clean slide: it sits on a flat stretch near ${f1(Math.min(...PL))} to ${f1(Math.max(...PL))} between passes 5 and 10, because at first every vector drifts toward the same direction and predicts roughly the average rating, then breaks apart. And it is not monotone, since it went up on ${SGD_UP_EPOCHS.length} of the ${SGD.lossC.length - 1} passes. That is normal for stochastic updates with a fixed step.`}</p>
        <p>{`Now look at the vectors themselves. Alice and Bob point close together (cosine ${f2(MAP_COS.aliceBob)}), as do Algebra and VecSearch (${f2(MAP_COS.algVec)}) and TwoTower and GraphRAG (${f2(MAP_COS.ttGraph)}), while Algebra and GraphRAG are far apart (${f2(MAP_COS.algGraph)}). The picture is not two tidy clusters but an arc: the four topics line up in the order the table suggests, and Alice, Bob, Charlie and Diana line up along it too. Twenty other seeds reached an RMSE between ${f3(SEEDS_RMSE[0])} and ${f3(SEEDS_RMSE[1])}, (the worst of them stalled well above the rest, so one start in twenty is a poor one); the axes themselves are free to rotate, as step 10 shows.`}</p>
      </>
    ),
    stage: at(4, <RunMovie />),
    takeaway: 'The loss plateaus, drops, and then jitters; the learned map orders tastes along an arc.',
  },
  {
    title: 'ALS: solve one user exactly',
    body: (
      <>
        <p>{`There is another way to learn. If every item vector is held fixed, finding the best vector for one user is an ordinary ridge regression with a closed form. Alice rated Algebra 5, VecSearch 4, GraphRAG 1. With the three start vectors as rows of A, AᵀA = [[${f2(H6.a, 4)}, ${f2(H6.b, 4)}], [${f2(H6.b, 4)}, ${f2(H6.d, 4)}]]; adding λ = ${LAM} to the diagonal gives ${f2(H6.a2, 4)} and ${f2(H6.d2, 4)}, and Aᵀr = (${f2(H6.p, 4)}, ${f2(H6.q, 4)}). The determinant is ${f2(H6.det, 4)}, so Alice's vector is (${f2(H6.x[0])}, ${f2(H6.x[1])}).`}</p>
        <Tex block>{String.raw`\mathbf{u}_u = \big(V_u^{\top}V_u + \lambda I\big)^{-1} V_u^{\top}\,\mathbf{r}_u`}</Tex>
        <p>{`Do that for every user, then fix the users and do the same for every item, and repeat. Each half-step is exact, so the loss cannot rise: it rose on ${alsUp} of ${ALS_FROM_INIT.curve.length - 1} half-steps, against ${SGD_UP_EPOCHS.length} of ${SGD.lossC.length - 1} passes for SGD. In this run ALS reaches ${f2(ALS_FROM_INIT.curve[ALS_FROM_INIT.curve.length - 1])} after 40 rounds while SGD is at ${f2(SGD.lossC[40])} after 40 passes and ${f2(SGD_FINAL.loss)} after 200; the two are not the same unit of work, so this is not a race. ALS needs no learning rate and every user's solve is independent, so it parallelises.`}</p>
      </>
    ),
    stage: at(5, <AlsMovie />),
    takeaway: 'Fix one side, solve the other exactly with a small linear system, and alternate; the loss never rises.',
  },
  {
    title: 'Biases: some raters and items sit high or low',
    body: (
      <>
        <p>{`Some users give high marks to everything and some items are loved by all. Put that into a few extra numbers instead of the vectors: ŷ = μ + b_u + b_i + u · v. By hand for Alice × TwoTower: the mean of the ${N_OBS} known ratings is ${NF(N_OBS * MU)}/${N_OBS} = ${f1(MU)}. TwoTower's ratings are ${HB.iAlg[2].vals.join(', ')}, mean ${f3(HB.iAlg[2].mean)}, so its bias is ${f3(HB.ib)}. Alice's ratings minus the mean minus the item bias are ${HB.uAl.map((x) => f3(x.res)).join(', ')}, and their mean, ${f3(HB.ub)}, is her bias. Biases alone give ${f1(MU)} + (${f3(HB.ub)}) + ${f3(HB.ib)} = ${f3(HB.pred)} stars.`}</p>
        <p>{`On this table the idea barely pays. Every bias is within ±0.17, and RMSE on the known cells goes only from ${f3(B.rmseMu)} (the mean) to ${f3(B.rmseBias)} (with biases). Hiding each rating in turn, the average error is ${f3(B.looMu)} for the mean, ${f3(B.looBias)} with biases, ${f3(B.looMf)} for the dot product alone and ${f3(B.looBoth)} for both. So here biases make the hold-out error worse: with only three ratings per person and per item the bias estimates are mostly noise. The table is balanced by construction. Biases earn their place on real data where raters differ a lot and each has many ratings.`}</p>
      </>
    ),
    stage: at(6, <BiasMovie />),
    takeaway: 'ŷ = μ + b_u + b_i + u · v; biases help when raters and items really differ and counts are large, not on a tiny balanced table.',
  },
  {
    title: 'Implicit feedback: views, not ratings',
    body: (
      <>
        <p>{`Often there are no ratings, only counts of what people opened. Alice opened Algebra ${C[0][0]} times and VecSearch ${C[0][1]} times, and never the other two. Turn that into a preference p (1 if she opened it, else 0) and a confidence w = 1 + α·c with α = ${ALPHA}: Algebra gets w = ${W_IMP[0][0]}, VecSearch w = ${W_IMP[0][1]}, and each unseen item w = 1. Unlike the explicit case, the zeros are now part of the loss, but weakly: a zero means "not seen yet", not "disliked".`}</p>
        <Tex block>{String.raw`L = \sum_{\text{all cells}} w_{ui}\big(p_{ui} - \mathbf{u}_u^{\top}\mathbf{v}_i\big)^2 + \lambda(\dots)`}</Tex>
        <p>{`With trained vectors, Alice's four cells contribute weighted errors that add to ${f3(H8.sum)} (against ${f3(H8.sumU)} with every weight 1), and the number to hold on to is how the weight is spread: the ten viewed cells carry a total weight of ${WTOT.pos}, the ${WTOT.neg} zero cells ${WTOT.neg} between them. Training this on all 16 cells and ranking the never-opened ones, Alice's TwoTower scores ${f2(IALS.score(0, 2))} and GraphRAG ${f2(IALS.score(0, 3))}. Without the weights (every cell weight 1) the order is the same on this tiny table; the weights change the numbers, not the ranking. Scores here estimate a 0 or 1 preference, not stars.`}</p>
      </>
    ),
    stage: at(7, <ImplicitMovie />),
    takeaway: 'Count → preference p and confidence w; every cell is in the loss, but zeros get a weak weight.',
  },
  {
    title: 'Negative sampling: do not walk every blank',
    body: (
      <>
        <p>{`With millions of items, summing over every blank cell is out of reach. Instead, for each viewed cell draw a few random unseen items as stand-in negatives and train on the order within each pair. By hand, from the seeded start: Alice viewed ${IN[HP.i]}; the draw picked ${IN[HP.j]}. The scores are ${f3(HP.si)} and ${f3(HP.sj)}, so x = ${f3(HP.x)}, σ(x) = ${f3(HP.s)} and the loss −ln σ(x) = ${f3(HP.l)}. The update gives Alice ${fv(HP.un, 3)}, the viewed item ${fv(HP.vin, 3)} and the sampled one ${fv(HP.vjn, 3)}, and x becomes ${f3(HP.xn)} with loss ${f3(HP.ln)}.`}</p>
        <Tex block>{String.raw`\ell = -\ln \sigma\big(\mathbf{u}^{\top}\mathbf{v}_{+} - \mathbf{u}^{\top}\mathbf{v}_{-}\big)`}</Tex>
        <p>{`Repeated for 200 passes, the share of (viewed, unseen) pairs that the model orders correctly climbs from ${f2(BPR.aucC[0] * 100, 0)}% at the start to ${f2(BPR.aucC[2] * 100, 0)}% after 5 passes and ${f2(BPR.aucC[3] * 100, 0)}% after 20. That is measured on the training pairs only, so it shows learning, not generalisation. The saving is large at scale: with a made-up catalogue of a million users and a hundred thousand items, all cells are ${NF(COST.full)} terms, while 20 views per user and 4 sampled negatives each is ${NF(COST.sampled)}. A blank is never treated as a verdict, only as a candidate to rank below something viewed.`}</p>
      </>
    ),
    stage: at(8, <SamplingMovie />),
    takeaway: 'Train on pairs (viewed beats a random unseen item) instead of every blank cell.',
  },
  {
    title: 'Embeddings as a similarity space',
    body: (
      <>
        <p>{`Once items have vectors, similar items are nearby vectors. Compare Algebra ${fv(VL[0])} and VecSearch ${fv(VL[1])}: the dot is ${f3(H10.d)}, the lengths are ${f3(H10.na)} and ${f3(H10.nb)}, so cosine = ${f3(H10.d)} / (${f3(H10.na)} × ${f3(H10.nb)}) = ${f3(H10.cos)}. Algebra and GraphRAG reach only ${f3(SIM[0][3])}. Cosine ignores length and keeps direction, which is why it is the usual choice for "more like this".`}</p>
        <p>{`One more property worth knowing: these axes carry no meaning. Rotate every vector by 40° and Alice × TwoTower stays ${f3(ROT.before)} (${f3(ROT.after)} after), and the cosine between Algebra and VecSearch stays ${f3(ROT.cosBefore)}. Any rotation gives equally good factors, so "dimension 1 is maths" is never a safe reading; only angles and dot products are. For serving, ten million items with 64 numbers each is about 2.56 GB, so an approximate nearest-neighbour index is used rather than scanning everything. For how this fits into a full pipeline see <a href="/lessons/lc-recommender-systems">recommender systems</a>.`}</p>
      </>
    ),
    stage: at(9, <NeighbourMovie />),
    takeaway: 'Compare items by the angle between their vectors; the axes themselves mean nothing because any rotation fits equally well.',
  },
  {
    title: 'From factorization to two towers',
    body: (
      <>
        <p>{`Matrix factorization looks vectors up by id, so a brand-new item has no vector and cannot be scored. A two-tower model replaces each lookup with a small network of features: one tower turns user features into u, the other turns item features into v, and the score is still the dot product u · v. To feel the cold-start gain, sketch an item tower with no training at all: give each tag the average vector of the items that carry it, and an item the average of its tags. A new item "${NEW_ITEM.name}" tagged ${HT.idx.map((k) => TAGS[k]).join(' and ')} adds its two tag vectors to (${f2(HT.sum[0])}, ${f2(HT.sum[1])}) and halves that to ${fv(HT.v, 3)}, and Alice scores it ${f3(HT.s.s)}.`}</p>
        <p>{`This is only a sketch: on the four known items such averages land with cosines of ${f2(Math.min(...TOWER.fit.map((x) => x.cos)))} to ${f2(Math.max(...TOWER.fit.map((x) => x.cos)))} against the learned vectors, but nothing here was trained or tested on unseen items. A real tower is trained on logged clicks, usually with sampled negatives as in step 9. `}The full treatment, including the popularity correction, is in <a href="/lessons/lc-deep-recommenders">deep recommenders</a>.</p>
      </>
    ),
    stage: at(10, <TowerMovie />),
    takeaway: 'Two towers keep the dot product but compute the vectors from features, so unseen items and users still get one.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why sum only over known cells?</dt><dd>{`Blanks are unknown, not zero. Training with zeros made every blank ${f2(ZERO_FILL.mean)} here; known-only training put them at ${MASKED_ALS.gapPred.map((v) => f2(v)).join(', ')}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Do the arithmetic for one prediction.</dt><dd>{`Alice ${fv(UL[0])} · TwoTower ${fv(VL[2])} = ${f3(H2.p1)} + ${f3(H2.p2)} = ${f3(H2.s)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why ALS never goes up but SGD does?</dt><dd>{`Each ALS half-step is an exact minimum with the other side fixed. SGD takes noisy steps of fixed size: its loss rose on ${SGD_UP_EPOCHS.length} of ${SGD.lossC.length - 1} passes.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does λ do?</dt><dd>{`It keeps vectors short. On the hold-out test the error was ${f3(LOO[0].mae)}, ${f3(LOO[1].mae)} and ${f3(LOO[2].mae)} for λ = 0.01, 0.1 and 1, so it must be tuned.`}</dd></dl>
        <dl className="lsn-qa"><dt>Can you read "dimension 1 = maths"?</dt><dd>{`No. A 40° rotation of every vector leaves every dot product and cosine unchanged (${f3(ROT.before)} before and after).`}</dd></dl>
        <dl className="lsn-qa"><dt>How do implicit data differ?</dt><dd>{`Every cell counts, with p = 1 for viewed and weight 1 + α·c, so Alice's three views of Algebra weigh ${W_IMP[0][0]}; zeros weigh 1. Or sample negatives and train on pairs.`}</dd></dl>
        <dl className="lsn-qa"><dt>Where does it fail?</dt><dd>New users and items have no vector, and with few ratings per row the model overfits or, as with the biases above, adds noise. Two-tower models and the ideas in <a href="/lessons/lc-deep-recommenders">deep recommenders</a> address cold start.</dd></dl>
      </>
    ),
    stage: at(11, <BoardMovie />),
    takeaway: 'Dot-product model, loss on known cells, SGD or ALS, biases when data allows, weights or sampling for views, angles not axes.',
  },
];

void H3; void H4;
export default function LcMatrixFactorizationEmbeddings({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
