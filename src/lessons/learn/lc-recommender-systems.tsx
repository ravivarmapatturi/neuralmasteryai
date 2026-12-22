import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  ColdMovie, ContentMovie, EvalMovie, FlowMovie, ImplicitMovie, ItemMovie, MfMovie, PredictMovie, RecStoryMovie, RegMovie, SimMovie,
} from '../three/learn/RecStory';
import {
  CATALOGUE, COLD, COLD_ITEM, COLD_USER, CONTENT_GRID, COUNTS, EX, EX_NB, EX_PRED, FOCUS, FOCUS_RANK, GMEAN, GROUP_NAMES, ICF_EX,
  ICF_RMSE, IMPLICIT, ITEM_SIM_SAME, ITEMS, K_RANK, MF_EPOCHS, MF_FINAL, MF_HIST, MF_LAMBDA, MF_LR, MF_NEAR_SAME, MF_RMSE, NI, NU,
  POP, REG_RUNS, SIM_PICKS, TEST, TRAIN, UCF_K, UCF_RMSE, UMEAN, modelOf, profileOf, R,
} from '../three/learn/recStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const FLOW = ['The ratings', 'Hold some out', 'Most popular', 'Content-based', 'Similar people', 'User-based guess', 'Similar dishes', 'Factorisation', 'The penalty', 'Clicks, not stars', 'Judging a ranking', 'Cold start', 'Two stages', 'The result'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Recommender flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const dish = (i: number) => `${ITEMS[i].letter} (${ITEMS[i].name})`;
const who = (u: number) => `person ${u + 1}`;
const prof = profileOf(FOCUS);
const unseenByContent = ITEMS.filter((it) => R[FOCUS][it.id] === null).sort((a, b) => CONTENT_GRID[FOCUS][b.id] - CONTENT_GRID[FOCUS][a.id]).slice(0, K_RANK);
const mPop = modelOf('popularity'), mCon = modelOf('content'), mUcf = modelOf('user-based'), mIcf = modelOf('item-based'), mMf = modelOf('factorisation');
const [pHi, pMid, pLow] = SIM_PICKS;
const regBy = (l: number) => REG_RUNS.find((r) => r.lambda === l)!;
const regBest = REG_RUNS.reduce((a, b) => (b.test < a.test ? b : a));
const ep = (e: number) => MF_HIST[e];
const worstPop = POP.errors.reduce((a, b) => (Math.abs(b.err) > Math.abs(a.err) ? b : a));
const topCold = (n: number) => COLD.steps[n];

const STEPS: LessonStep[] = [
  {
    title: 'What a recommender is',
    body: (
      <>
        <p className="lsn-definition"><b>A recommender system</b> predicts what a user will like from what they and other users did in the past, then ranks the things they have not seen yet and shows the best few.</p>
        <p>{`Our toy: ${NU} people have rated some of ${NI} dishes from 1 to 5 stars. The stage is a grid, people front to back, dishes left to right, and a bar's height is the rating. The dishes come in four taste groups of three (${GROUP_NAMES.join(', ')}), and the ratings were produced from two hidden tastes per person (how much they like heat and how much they like sweetness) plus a little noise. No model gets to see those tastes, only the ratings.`}</p>
        <p>{`Look at the empty space. Of ${COUNTS.cells} cells only ${COUNTS.observed} hold a rating, and the model will not even see all of those. Real systems are far emptier than this: a person rates a tiny fraction of the catalogue. The whole task is to fill the blanks well enough to rank them.`}</p>
      </>
    ),
    stage: at(0, <RecStoryMovie phase={0} />),
    takeaway: 'A sparse people × items grid; the job is to guess the blanks and rank them.',
  },
  {
    title: 'Hold some ratings back first',
    body: (
      <>
        <p>{`To know whether a guess is any good we need ratings the model never sees. We hide ${TEST.length} of the ${COUNTS.observed} ratings (the amber tiles) and keep ${TRAIN.length} for learning. Each person keeps at least three training ratings and each dish at least two.`}</p>
        <p>{`From the model's side, ${COUNTS.cells - TRAIN.length} of the ${COUNTS.cells} cells (${Math.round(COUNTS.emptyShare * 100)}%) are now empty. Everything that follows is learned from the ${TRAIN.length} blue bars only and scored on the ${TEST.length} amber ones. The usual score for a predicted rating is the root mean squared error, the typical size of a miss in stars:`}</p>
        <Tex block>{String.raw`\mathrm{RMSE}=\sqrt{\tfrac1n\sum_{(u,i)\in\text{held out}}(r_{ui}-\hat r_{ui})^2}`}</Tex>
      </>
    ),
    stage: at(1, <RecStoryMovie phase={1} />),
    takeaway: 'Hide some known ratings, learn from the rest, score on the hidden ones.',
  },
  {
    title: 'The baseline to beat: most popular',
    body: (
      <>
        <p>{`The simplest guess ignores the person: predict the average rating of the dish. The overall average is ${f2(GMEAN)} stars. Using it for every held-out cell gives an error of ${f2(POP.rmseGlobal)} stars; using each dish's own average gives ${f2(POP.rmseItem)}. The worst miss is ${f1(Math.abs(worstPop.err))} stars, for ${who(worstPop.u)} and dish ${dish(worstPop.i)}.`}</p>
        <p>{`The dish average does not help much here, and the reason is the heart of the lesson: people disagree. A dish that one group loves and another dislikes averages to the middle, which is wrong for everybody. As a ranking, "most popular" gets ${f2(mPop.precision)} precision in the top ${K_RANK} on average. Any real method has to beat this.`}</p>
      </>
    ),
    stage: at(2, <RecStoryMovie phase={2} />),
    takeaway: 'Popularity ignores who is asking, so it blurs the disagreements between people.',
  },
  {
    title: 'Content-based: use what we know about the dishes',
    body: (
      <>
        <p>{`Suppose the catalogue records three numbers per dish: how spicy, how sweet and how rich it is (richness is unrelated to taste here, a distractor). Build a person's profile as the weighted average of the dishes they rated, each weighted by how far its rating is above or below their own average. After centring each feature around neutral, ${who(FOCUS)}'s profile is spicy ${f2(prof[0])}, sweet ${f2(prof[1])}, rich ${f2(prof[2])}.`}</p>
        <Tex block>{String.raw`\text{score}(u,i)=\cos(\text{profile}_u,\ \text{features}_i)=\frac{\text{profile}_u\cdot \text{features}_i}{\lVert\text{profile}_u\rVert\,\lVert\text{features}_i\rVert}`}</Tex>
        <p>{`Score every dish this person has not rated and take the top ${K_RANK}: ${unseenByContent.map((it) => dish(it.id)).join(', ')}. Averaged over everyone, the top ${K_RANK} contains ${f2(mCon.precision)} liked dishes per slot, against ${f2(mPop.precision)} for popularity. It works because the features carry the taste signal. It needs no other users, so it can recommend a dish nobody has rated, but it can only recommend more of what a person already liked and is only as good as the features.`}</p>
      </>
    ),
    stage: at(3, <ContentMovie />),
    takeaway: 'Content-based: a person is the average of the item features they liked; recommend items close to it.',
  },
  {
    title: 'User-based filtering: who is like me?',
    body: (
      <>
        <p>{`Collaborative filtering uses nobody's features, only the ratings. First idea: find people who rate like you. Compare two people on the dishes both rated. Cosine similarity uses the raw stars; Pearson correlation first subtracts each person's own average, so a generous rater and a harsh rater with the same taste still match:`}</p>
        <Tex block>{String.raw`\mathrm{sim}(u,v)=\frac{\sum_{i}(r_{ui}-\bar r_u)(r_{vi}-\bar r_v)}{\sqrt{\sum_i (r_{ui}-\bar r_u)^2}\ \sqrt{\sum_i (r_{vi}-\bar r_v)^2}}\quad\text{over dishes both rated}`}</Tex>
        <p>{`Pick a comparison on the stage. ${who(EX.u)} against ${who(pHi.v)} over ${pHi.co} shared dishes: cosine ${f2(pHi.cos)}, Pearson ${f2(pHi.pearson)}. Against ${who(pMid.v)} over ${pMid.co}: cosine ${f2(pMid.cos)}, Pearson ${f2(pMid.pearson)}. Against ${who(pLow.v)} over ${pLow.co}: cosine ${f2(pLow.cos)}, Pearson ${f2(pLow.pearson)}.`}</p>
        <p>Notice that raw cosine stays high for everyone, because all ratings are positive numbers pointing the same general way. Pearson separates people who agree from people who disagree. With so few shared dishes (we require at least two) these numbers are shaky; real systems shrink similarities that rest on little overlap.</p>
      </>
    ),
    stage: at(4, <SimMovie />),
    takeaway: 'Pearson on co-rated items: positive = similar taste, negative = opposite taste.',
  },
  {
    title: 'User-based filtering: one prediction worked out',
    body: (
      <>
        <p>{`Predict a held-out cell: ${who(EX.u)} and dish ${dish(EX.i)}. Take the up to ${UCF_K} most similar people who rated that dish (similarity above zero); here ${EX_NB.length} qualify: ${EX_NB.map((n) => `${who(n.v)} (Pearson ${f2(n.pearson)}, rated it ${n.r}, their average ${f2(UMEAN[n.v])})`).join('; ')}.`}</p>
        <Tex block>{String.raw`\hat r_{ui}=\bar r_u+\frac{\sum_{v\in N}\mathrm{sim}(u,v)\,(r_{vi}-\bar r_v)}{\sum_{v\in N}\lvert \mathrm{sim}(u,v)\rvert}`}</Tex>
        <p>{`The top is ${f2(EX_PRED.num)}, the bottom ${f2(EX_PRED.den)}, so the neighbours' weighted deviation is ${f2(EX_PRED.delta)}. Add it to ${who(EX.u)}'s own average ${f2(UMEAN[EX.u])} and the prediction is ${f2(EX_PRED.pred)} stars. The truth is ${EX.truth}. We chose a held-out cell where the neighbours exist and the guess lands close, to show the mechanism working: it is off by ${f2(Math.abs(EX_PRED.pred - EX.truth))} stars. Do not expect that everywhere, since neighbours that each rated only a few dishes are weak evidence. Over all ${TEST.length} held-out cells the user-based error is ${f2(UCF_RMSE)} stars (the dish average gave ${f2(POP.rmseItem)}).`}</p>
      </>
    ),
    stage: at(5, <PredictMovie />),
    takeaway: 'Prediction = my average + similarity-weighted deviations of my nearest raters.',
  },
  {
    title: 'Item-based filtering: which dishes go together?',
    body: (
      <>
        <p>{`Flip the viewpoint: compare dishes instead of people. Two dishes are similar when the same people rate them above (or below) their usual level. For each dish we take its column of centred ratings (a person's rating minus their average, zero where missing) and compute the cosine between two columns. The ${NI} × ${NI} heat grid is the result: orange where the same people like both, blue where they split.`}</p>
        <p>{`Even with this tiny table, the most similar dish to each one belongs to its own taste group for ${ITEM_SIM_SAME} of ${NI} dishes. To predict, look at the dishes the person did rate, keep the ${ICF_EX.nb.length} most similar to the target, and average their ratings weighted by similarity. For ${who(EX.u)} and dish ${dish(EX.i)}: ${ICF_EX.nb.map((n) => `${dish(n.j)} rated ${R[EX.u][n.j]} with similarity ${f2(n.s)}`).join('; ')}, giving ${f2(ICF_EX.pred)} (truth ${EX.truth}).`}</p>
        <p>{`Over all held-out cells the item-based error is ${f2(ICF_RMSE)} stars, worse than the dish average here, because each person rated so few dishes that there are often no good neighbours. Item-item similarities change slowly and can be precomputed, which is why this form is popular when there are many more users than items.`}</p>
      </>
    ),
    stage: at(6, <ItemMovie />),
    takeaway: 'Item-based: score a dish by the person\'s ratings of the dishes most similar to it.',
  },
  {
    title: 'Matrix factorisation: learn the hidden tastes',
    body: (
      <>
        <p>{`Neighbour methods look things up. Factorisation learns. Give every person a short vector p and every dish a short vector q (two numbers each, our two hidden tastes) and explain a rating as the average plus their dot product:`}</p>
        <Tex block>{String.raw`\hat r_{ui}=\mu+\mathbf p_u\cdot\mathbf q_i\qquad\text{so}\qquad R\approx U\,V^{\top}`}</Tex>
        <Tex block>{String.raw`\min_{P,Q}\ \sum_{(u,i)\in\text{train}}\big(r_{ui}-\mu-\mathbf p_u\cdot\mathbf q_i\big)^2+\lambda\big(\lVert\mathbf p_u\rVert^2+\lVert\mathbf q_i\rVert^2\big)`}</Tex>
        <p>{`We train with stochastic gradient descent: visit each training rating, measure the error e, and nudge both vectors (learning rate ${MF_LR}, penalty λ = ${MF_LAMBDA}). Press play: the grid on the left is the model's prediction for every cell. At epoch 0 the vectors are random and the training error is ${f2(ep(0).train)}. After 10 epochs it is ${f2(ep(10).train)} (held-out ${f2(ep(10).test)}), after 30 it is ${f2(ep(30).train)} (held-out ${f2(ep(30).test)}), and after ${MF_EPOCHS} it is ${f2(MF_FINAL.train)} (held-out ${f2(MF_RMSE)}).`}</p>
        <p>{`On the right, each person (a numbered diamond) and each dish (a coloured letter) sits at its two learned numbers. Nobody told the model about the four taste groups, yet the dishes sort themselves into them: for ${MF_NEAR_SAME} of ${NI} dishes the nearest other dish in factor space is in the same group. A person is recommended the dishes that lie in their direction. Held-out error ${f2(MF_RMSE)} is well under the dish average ${f2(POP.rmseItem)}.`}</p>
      </>
    ),
    stage: at(7, <MfMovie />),
    takeaway: 'Learn a small vector per person and dish; a rating is their dot product. Similar items end up close.',
  },
  {
    title: 'The knob: how hard to penalise big factors',
    body: (
      <>
        <p>{`The penalty λ shrinks the learned vectors. With ${TRAIN.length} ratings and ${NU * 2 + NI * 2} free numbers the model has plenty of room to memorise. Pick a value on the stage. Final errors after ${MF_EPOCHS} epochs (training / held-out): ${REG_RUNS.map((r) => `λ = ${r.lambda}: ${f2(r.train)} / ${f2(r.test)}`).join(', ')}.`}</p>
        <p>{`Reading the numbers: the more penalty, the higher the training error, since the model is held back. A penalty that is too strong (λ = ${REG_RUNS[REG_RUNS.length - 1].lambda}) leaves the factors almost at zero (typical size ${f2(REG_RUNS[REG_RUNS.length - 1].size)}), so the model falls back to the average and the held-out error is ${f2(REG_RUNS[REG_RUNS.length - 1].test)}. On this small, fairly clean toy the best held-out error is at λ = ${regBest.lambda} (${f2(regBest.test)}); the gap between held-out and training error is ${f2(regBy(0).test - regBy(0).train)} with no penalty and ${f2(regBy(MF_LAMBDA).test - regBy(MF_LAMBDA).train)} at λ = ${MF_LAMBDA}. With only ${TEST.length} held-out ratings, small differences are noise; on real data a moderate penalty, chosen by validation, almost always helps.`}</p>
        <p>The other knobs are the number of factors (too many memorise, too few miss tastes) and the number of epochs (stop when held-out error stops falling).</p>
      </>
    ),
    stage: at(8, <RegMovie />),
    takeaway: 'The penalty trades training fit against shrinkage; too much flattens everything to the average. Choose it on held-out data.',
  },
  {
    title: 'Clicks, not stars: implicit feedback',
    body: (
      <>
        <p>{`Most real data has no ratings, only behaviour: clicks, plays, purchases. We simulate that here: ${IMPLICIT.clicks} clicks in ${IMPLICIT.cells} cells, with people clicking mostly on dishes they would have rated 4 or 5. The catch is that a blank cell now means "unknown", not "disliked". If we only train on clicks, a model learns to predict a click everywhere.`}</p>
        <p>{`The fix is <b>negative sampling</b>: for every click, pick ${IMPLICIT.negPerPos} random dishes the person has not clicked and treat them as "no". Some of those are secretly dishes they would like; with many random draws the errors average out. The score becomes a probability, with the dot product passed through a sigmoid:`}</p>
        <Tex block>{String.raw`P(\text{click})=\sigma(\mathbf p_u\cdot\mathbf q_i),\qquad \text{loss}=-\log\sigma(\mathbf p_u\cdot\mathbf q_i)-\sum_{j\in\text{sampled}}\log\bigl(1-\sigma(\mathbf p_u\cdot\mathbf q_j)\bigr)`}</Tex>
        <p>{`Test: hide one click per person (${IMPLICIT.users} people had two or more), train on the other ${IMPLICIT.trainClicks} clicks with fresh negatives each round for ${IMPLICIT.epochs} rounds, and check whether the hidden click lands in the top ${K_RANK} of the dishes the person has not clicked. The factorisation model gets ${IMPLICIT.hitsMf} of ${IMPLICIT.users}; ranking by raw click count gets ${IMPLICIT.hitsPop}. The alternative to sampling is to keep every blank but give each click a confidence weight (implicit ALS).`}</p>
      </>
    ),
    stage: at(9, <ImplicitMovie />),
    takeaway: 'Implicit data has only positives: sample negatives or weight by confidence.',
  },
  {
    title: 'Judging a ranking, not just a rating',
    body: (
      <>
        <p>{`A rating error such as RMSE (${f2(POP.rmseItem)} for popularity, ${f2(UCF_RMSE)} user-based, ${f2(ICF_RMSE)} item-based, ${f2(MF_RMSE)} factorisation) treats every cell equally. But a user only sees the top few. So we also score the top ${K_RANK} list against what the person would truly like (here, 4 or 5 stars on a dish they have not rated; we know it because we generated the data):`}</p>
        <ul>
          <li><b>precision@k</b>: of the k shown, the share they would like.</li>
          <li><b>recall@k</b>: of all the unseen dishes they would like, the share that made the list.</li>
          <li><b>NDCG@k</b>: like precision, but a hit at the top counts more than a hit lower down (each hit is divided by log₂ of its position plus one), divided by the best possible score.</li>
        </ul>
        <p>{`Worked for ${who(FOCUS)} with the factorisation model: ${FOCUS_RANK.m.rel} unseen dishes would be liked, and ${FOCUS_RANK.m.hits} of the top ${K_RANK} are among them. Precision ${FOCUS_RANK.m.hits}/${K_RANK} = ${f2(FOCUS_RANK.m.precision)}, recall ${FOCUS_RANK.m.hits}/${FOCUS_RANK.m.rel} = ${f2(FOCUS_RANK.m.recall)}, NDCG = ${f2(FOCUS_RANK.m.dcg)} / ${f2(FOCUS_RANK.m.idcg)} = ${f2(FOCUS_RANK.m.ndcg)}. Popularity gets precision ${f2(FOCUS_RANK.mPop.precision)} and NDCG ${f2(FOCUS_RANK.mPop.ndcg)} for the same person.`}</p>
        <p>{`Averaged over all ${NU} people (precision / NDCG at ${K_RANK}): popularity ${f2(mPop.precision)} / ${f2(mPop.ndcg)}, content-based ${f2(mCon.precision)} / ${f2(mCon.ndcg)}, user-based ${f2(mUcf.precision)} / ${f2(mUcf.ndcg)}, item-based ${f2(mIcf.precision)} / ${f2(mIcf.ndcg)}, factorisation ${f2(mMf.precision)} / ${f2(mMf.ndcg)}. The rankings and the rating errors do not always agree: item-based has the worst rating error but ranks better than popularity. A good offline split follows time (train on the past, test on the future), and the final word is an online experiment.`}</p>
      </>
    ),
    stage: at(10, <EvalMovie />),
    takeaway: 'RMSE scores every cell; precision, recall and NDCG score the few items actually shown.',
  },
  {
    title: 'Cold start: nothing known yet',
    body: (
      <>
        <p>{`A new person has no ratings, a new dish has none either, and every method above leans on ratings. Two common remedies:`}</p>
        <p>{`New person. Show the most popular dishes first, then fit the person's own vector quickly as ratings arrive, keeping all dish vectors fixed (a small least-squares problem with two unknowns). We removed ${who(COLD_USER)} from training, retrained, then revealed their ratings one at a time. With none, the top ${K_RANK} popular dishes hit ${topCold(0).hits} of ${K_RANK} liked (NDCG ${f2(topCold(0).ndcg)}). With one rating: ${topCold(1).hits} of ${K_RANK} (NDCG ${f2(topCold(1).ndcg)}); with two: ${topCold(2).hits} (${f2(topCold(2).ndcg)}); with three: ${topCold(3).hits} (${f2(topCold(3).ndcg)}); with ${COLD.steps.length - 1}: ${topCold(COLD.steps.length - 1).hits} (${f2(topCold(COLD.steps.length - 1).ndcg)}). This person's taste is easy to pin down; a harder one needs more.`}</p>
        <p>{`New dish. Learn a map from the dish's visible features to its taste vector, using the other ${NI - 1} dishes, then give the new dish a vector before anyone rates it. For ${dish(COLD_ITEM.item)}, removed from training, the features-based vector is (${f2(COLD_ITEM.qNew[0])}, ${f2(COLD_ITEM.qNew[1])}) against the learned (${f2(COLD_ITEM.qTrue[0])}, ${f2(COLD_ITEM.qTrue[1])}), and predicting its ${COLD_ITEM.cells.length} real ratings gives error ${f2(COLD_ITEM.rmseContent)} stars against ${f2(COLD_ITEM.rmseMean)} for just guessing the average.`}</p>
        <p>Other fixes: ask a few onboarding questions, use side information (age group, device, location), and reserve a small share of slots for exploration so new items get seen at all.</p>
      </>
    ),
    stage: at(11, <ColdMovie />),
    takeaway: 'Cold start: fall back to popularity, then use a few ratings or the item\'s own features.',
  },
  {
    title: 'Big catalogues: retrieve, then rank',
    body: (
      <>
        <p>{`Scoring every item with a heavy model for every user does not scale. Production systems split the work. Stage one, <b>retrieval</b>, is cheap and aims for recall: find a few hundred plausible candidates from millions, by nearest neighbours in the embedding space (the same vectors as before). Stage two, <b>ranking</b>, is expensive and aims for precision: score only those candidates with a rich model that can use many more features.`}</p>
        <p>{`Simulated here: ${CATALOGUE.N} dishes with 2-D vectors and one extra feature the cheap stage does not see (freshness). Exact search would multiply the person's vector with all ${CATALOGUE.N}. The approximate index groups the dishes into ${CATALOGUE.CELLS} cells and scans only the ${CATALOGUE.NPROBE} cells that face the person: ${CATALOGUE.scannedCount} dishes (${Math.round(CATALOGUE.scannedShare * 100)}%), and still ${Math.round(CATALOGUE.recall * 100)}% of the exact top ${CATALOGUE.TOPC} are found. Those ${CATALOGUE.TOPC} go to the ranker, which orders them using the dot product plus freshness. Of the true best ${CATALOGUE.truthN} dishes (by that fuller score), the candidate list contains ${CATALOGUE.candidatesInTruth}; the final five shown contain ${CATALOGUE.finalInTruth}, against ${CATALOGUE.retrievalOnlyInTruth} if we had shown the first five candidates without ranking.`}</p>
        <p>A re-ranking pass often follows for variety, freshness and business rules. Real retrieval stages use approximate nearest-neighbour libraries and several candidate sources at once; the funnel shape is the same.</p>
      </>
    ),
    stage: at(12, <FlowMovie />),
    takeaway: 'Cheap retrieval keeps recall high; the heavy ranker only sees the few hundred that survive.',
  },
  {
    title: 'The finished grid, and the interview questions',
    body: (
      <>
        <p>{`The trained factorisation fills every empty cell (orange). For ${who(FOCUS)} the top ${K_RANK} unseen dishes are ${FOCUS_RANK.list.slice(0, K_RANK).map(dish).join(', ')}; ${FOCUS_RANK.m.hits} of them are dishes this person would truly give 4 or 5 stars. Held-out rating error ${f2(MF_RMSE)} against ${f2(POP.rmseItem)} for the dish average, and precision@${K_RANK} ${f2(mMf.precision)} against ${f2(mPop.precision)}.`}</p>
        <dl className="lsn-qa"><dt>Collaborative versus content-based filtering?</dt><dd>Collaborative uses only the pattern of who liked what and needs no item features, but fails for items or people with no history. Content-based uses item features, handles new items, but cannot discover tastes outside a person's past.</dd></dl>
        <dl className="lsn-qa"><dt>Why Pearson instead of cosine for user similarity?</dt><dd>Subtracting each person's own average removes generous-versus-harsh rating habits, so only the pattern of likes and dislikes is compared.</dd></dl>
        <dl className="lsn-qa"><dt>How does matrix factorisation work?</dt><dd>It learns a short vector per user and per item so their dot product (plus an average) matches the known ratings, with an L2 penalty against memorising. SGD or alternating least squares fits it.</dd></dl>
        <dl className="lsn-qa"><dt>How do you handle implicit feedback?</dt><dd>Clicks are positives only. Sample negatives from unclicked items, or keep all blanks with confidence weights as in implicit ALS.</dd></dl>
        <dl className="lsn-qa"><dt>Which metrics, and why not only RMSE?</dt><dd>Users see a short ranked list, so use ranking metrics such as precision@k, recall@k and NDCG@k, on a time-based split, then confirm with an online experiment.</dd></dl>
        <dl className="lsn-qa"><dt>What is cold start and how do you fix it?</dt><dd>New users or items have no history. Use popularity, a few onboarding questions, item features mapped to the embedding space, fast fold-in of a new user vector, and some exploration.</dd></dl>
        <dl className="lsn-qa"><dt>Why two stages for large catalogues?</dt><dd>A heavy model cannot score millions of items per request. Cheap nearest-neighbour retrieval narrows to hundreds, and a rich ranker orders them.</dd></dl>
      </>
    ),
    stage: at(13, <RecStoryMovie phase={3} />),
    takeaway: 'Hold out, beat popularity, learn embeddings, judge the ranking, retrieve then rank.',
  },
];

export default function LcRecommenderSystems({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
