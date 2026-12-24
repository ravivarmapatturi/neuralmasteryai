import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DupMovie, MnrlMovie, PairsMovie, SynMovie } from '../three/learn/FtembMovies1';
import { ForgetMovie, LeakMovie, OrdMovie } from '../three/learn/FtembMovies2';
import { BaselineMovie, ReindexMovie } from '../three/learn/FtembMovies3';
import {
  BASE, BM25, BM_COMMON, BM_RARE, BM_RATIO, CLEAN, COOL, COOLMIX, DB, DUP, DUP_B, EPOCHS, EPOCH_STEPS, EV, EV_HW, EV_N_FOR, FAQ_NEW, HOT, HOTMIX, LK_GROUP_LEAKED, LK_LEAKED, LOG_KEPT, M_LOSS, M_MEAN, M_P, PAIRS, R_RES,
  RI, RI_CATCHUP, RI_GB, RI_GB_DUAL, RI_MIN, RI_MIN_PAR, RR_MS, SEEDS, SYN, SYN_ALL_RATE, SYN_RAW, SYN_RT_RATE, SYN_TOTAL, WRONG_N, WRONG_RATE, ci, f2, f3, f4, nt, pc, worstGen,
} from '../three/learn/ftembData';

const FLOW = ['Pairs', 'Synthetic', 'Ranking loss', 'Duplicates', 'Ordering loss', 'Forgetting', 'Eval set', 'Re-index', 'Baseline', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Fine-tuning embedding models flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const LL = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/lessons/${to}`}>{children}</a>;
const d3 = (x: number) => f3(x).replace(/^0\./, '.');
const d4 = (x: number) => f4(x).replace(/^0\./, '.');
const [RA, RB] = R_RES;
const dropHot = (BASE.gen.m - HOT.gen[EPOCHS].m) / BASE.gen.m;
const wm = worstGen(HOTMIX);

const STEPS_: LessonStep[] = [
  {
    title: 'Building pairs from your own data',
    body: (
      <>
        <p className="lsn-definition"><b>A training pair</b> is a query together with the passage that answered it. Fine-tuning an embedding model needs nothing more than a pile of these.</p>
        <p><b>In plain words:</b> you show the model, many times, “this question belongs next to this page”, and let it move the two closer.</p>
        <p>{`Take a month of a support search log, with made-up counts: ${ci(1200)} searches. Searches where nobody clicked teach nothing, so drop 210 and ${ci(990)} remain. The same query leading to the same page twice is one vote counted twice, so drop 280 repeats and 710 remain. A click followed by a back-button press within five seconds usually means the page was wrong; drop 90 of those and ${LOG_KEPT} pairs remain. A FAQ page gives question and answer pairs without any log at all: 140 entries, of which 25 your log already produced, so ${FAQ_NEW} are new. Together ${LOG_KEPT} + ${FAQ_NEW} = ${PAIRS} pairs. Even after the filters a click is a vote, not proof: if ${pc(WRONG_RATE)} of the surviving clicks were wrong (an assumption), about ${WRONG_N} of the ${LOG_KEPT} pairs would teach the model something false.`}</p>
        <p>Every filter trades quantity for cleaner labels, and 735 pairs is a small set. That is normal for this task: the loss in step 3 works on whatever pairs you give it. What the pairs are for, why the batch itself supplies the negatives, and how pooling and cosine turn a text into a point are all in the <LL to="lc-training-embedding-models">training embedding models</LL> lesson; here we only ask what to feed it.</p>
      </>
    ),
    stage: at(0, <PairsMovie />),
    takeaway: `${ci(1200)} searches become ${LOG_KEPT} clean pairs after three filters; the FAQ adds ${FAQ_NEW}; ${PAIRS} in all (counts assumed).`,
  },
  {
    title: 'Synthetic queries for passages nobody searched for',
    body: (
      <>
        <p>{`If a passage has no queries at all, a language model can write some. Suppose 300 such passages and 4 generated queries each: ${SYN.passages} × ${SYN.perPassage} = ${ci(SYN_RAW)} candidate queries. A cheap quality gate: with the base model, the source passage must rank in the top 5 for its own generated query, otherwise the query is unclear or wrong. Say ${SYN.roundTrip} survive, which is ${pc(SYN_RT_RATE)} (the counts here are typed in, the rates computed from them). Then drop near-duplicate queries, leaving ${SYN.dedup}, ${pc(SYN.dedup / SYN.roundTrip, 1)} of the survivors and ${pc(SYN_ALL_RATE, 1)} of what was generated. Added to the real pairs: ${PAIRS} + ${SYN.dedup} = ${ci(SYN_TOTAL)}.`}</p>
        <p>What this buys is coverage: passages that no user has asked about yet now have a few queries pointing to them. What it does not buy is realism. A generated query is written from the passage in front of the model, so it tends to reuse the passage's own words, while real users type shorter and messier text. The top-5 gate also removes exactly the queries the base model finds hard, which are the ones most worth learning from. So mark every pair with its source; step 7 needs that to build an honest test set. The generation side of this, including filters and the risk of training on your own outputs, is worked in the <LL to="lc-synthetic-data-for-training">synthetic data</LL> lesson.</p>
      </>
    ),
    stage: at(1, <SynMovie />),
    takeaway: `${ci(SYN_RAW)} generated queries, ${SYN.roundTrip} in the top 5, ${SYN.dedup} after dedup; ${PAIRS} real + ${SYN.dedup} synthetic = ${ci(SYN_TOTAL)} (counts assumed).`,
  },
  {
    title: 'The ranking loss on a batch of three pairs',
    body: (
      <>
        <p className="lsn-definition"><b>Multiple-negatives ranking loss</b> treats a batch of pairs as a quiz: each query must pick its own passage out of all the passages in the batch. The other pairs' passages are the wrong answers, so no negatives need to be labelled.</p>
        <p>{`A batch of 3 pairs gives a 3 × 3 grid of cosines (made up). Row 1 reads .70 for its own passage, .62 for passage 2 and .10 for passage 3. Divide by τ = 0.05 to get logits 14, 12.4 and 2. The softmax gives ${d3(M_P[0][0])}, ${d3(M_P[0][1])} and almost nothing, so the loss of row 1 is −ln ${d3(M_P[0][0])} = ${d4(M_LOSS[0])}. Row 2 is already confident (p = ${d4(M_P[1][1])}, loss ${d4(M_LOSS[1])}), and so is row 3 (loss ${d4(M_LOSS[2])}). The batch loss is the mean, ${d4(M_MEAN)}. The push on row 1 is −.168 on its own passage and +.168 on the .62 one: nearly all of the gradient goes to the one close wrong answer, as the temperature lesson showed.`}</p>
        <Tex block>{String.raw`\mathcal{L}=-\frac1B\sum_{i}\ln\frac{e^{\cos(q_i,d_i)/\tau}}{\sum_{j}e^{\cos(q_i,d_j)/\tau}}`}</Tex>
        <p>{`Reading the grid down the columns instead asks each passage to pick its own query; averaging the two directions gives a symmetric loss. A pair can also carry an extra hard-negative passage, which simply adds one more column to the same softmax. Choosing and filtering those is covered in the `}<L to="training-fine-tuning/training-embedding-models">contrastive learning page</L>{'.'}</p>
      </>
    ),
    stage: at(2, <MnrlMovie />),
    takeaway: `Row losses ${M_LOSS.map(d4).join(', ')}; the batch mean is ${d4(M_MEAN)}; all tied would be ln 3 = 1.0986.`,
  },
  {
    title: 'When two pairs in a batch share a passage',
    body: (
      <>
        <p>{`The quiz assumes every other passage in the batch is a wrong answer. Break that and the loss misbehaves. Suppose queries 1 and 2 are both about the same passage, so the batch contains that passage twice. Row 1 now reads .70 for its own passage, .70 for the identical copy, then .15 and .05. The logits are 14, 14, 3 and 1; the two copies tie, so the softmax gives each ${d4(DUP.p[0])} and the loss is ${d4(DUP.loss)}, just above ln 2. Training can never push that row below ln 2, because it is told to make the copy of the right answer look worse than the right answer, and they are the same text. With four distinct passages (.70, .30, .15, .05) the same row has p = ${d4(CLEAN.p[0])} and a loss of ${d4(CLEAN.loss)}.`}</p>
        <p>{`How often does it happen? Take ${DB.pairs} pairs over ${DB.passages} passages, ${DB.per} each (assumed). For a random batch of B pairs, the chance that no two share a passage is the product, over each pick, of the share of remaining pairs that avoid the passages already chosen. It is ${pc(DUP_B[0].p, 1)} for B = 4, ${pc(DUP_B[1].p, 1)} for 8, ${pc(DUP_B[2].p, 1)} for 16 and ${pc(DUP_B[3].p, 1)} for 32. At a normal batch size most batches contain a collision. The cure is in the sampler: build batches that never put two pairs of one passage together, and remove repeated queries from the data in the first place.`}</p>
      </>
    ),
    stage: at(3, <DupMovie />),
    takeaway: `A copy as a negative caps p at .5 and the loss at ln 2; a random batch of 32 is collision-free only ${pc(DUP_B[3].p, 1)} of the time here.`,
  },
  {
    title: 'Graded labels: regression against an ordering loss',
    body: (
      <>
        <p>{`Sometimes you have more than yes or no: each pair carries a similarity grade, say .9, .7, .4 and .1 (assumed). Two ways to use it. The simplest is regression: make each cosine equal its label and minimise the mean of (cosine − label)². With model cosines .80, .55, .60 and .20 the errors are −.10, −.15, +.20 and +.10, the squares add to .0825 and the loss is ${d4(RA.mse)}. Notice the model has pairs 2 and 3 in the wrong order (.55 for the .7 pair, .60 for the .4 pair), and the loss barely says so.`}</p>
        <p>{`An ordering loss of the CoSENT kind asks only that a higher-labelled pair get a higher cosine. For every two pairs where label i is above label j it adds e^(s × (cos_j − cos_i)), then takes ln(1 + the sum); I use s = 20 here, a typed value playing the part of 1 ÷ τ. There are 6 such pairs. Five have the right order and add ${d4(RA.terms.reduce((a, b) => a + b, 0) - Math.max(...RA.terms))} in total; the one out of order, (.60 − .55) × 20 = 1, adds e^1 = 2.7183. The loss is ln(1 + 2.7446) = ${d4(RA.loss)}. A second model with cosines .60, .45, .30 and .10 has the right order but values far from the labels: regression says ${d4(RB.mse)}, worse than before, while the ordering loss says ${d4(RB.loss)}, nearly zero. Pick regression when the numbers themselves matter and ordering when only the ranking does.`}</p>
      </>
    ),
    stage: at(4, <OrdMovie />),
    takeaway: `Wrong order: regression ${d4(RA.mse)}, ordering ${d4(RA.loss)}. Right order, wrong values: regression ${d4(RB.mse)}, ordering ${d4(RB.loss)}.`,
  },
  {
    title: 'Forgetting, and what the guards cost',
    body: (
      <>
        <p>{`The toy: a general model is trained on 6 of 8 topics, then adapted to the 2 new ones, the domain. The domain has 12 classes with 20 pairs each, 240 pairs, and a batch holds 12 pairs, so an epoch is 240 ÷ 12 = ${EPOCH_STEPS} steps and ${EPOCHS} epochs are ${EPOCH_STEPS * EPOCHS} steps. Before any tuning, recall@1 over all 48 documents is ${d3(BASE.dom.m)} on domain queries and ${d3(BASE.gen.m)} on general ones. After one epoch at a high learning rate (0.1), domain recall is ${d3(HOT.dom[1].m)} and general recall has fallen to ${d3(HOT.gen[1].m)}, a loss of ${d3(BASE.gen.m - HOT.gen[1].m)}. After one epoch at a small one (0.01) it is ${d3(COOL.dom[1].m)} and ${d3(COOL.gen[1].m)}. A third recipe mixes general pairs in: every second step uses them, so there are ${EPOCH_STEPS / 2} domain steps an epoch.`}</p>
        <p>{`Over ${EPOCHS} epochs and ${SEEDS} seeded worlds, the picture is plain. High learning rate, domain only: domain ${d3(HOT.dom[EPOCHS].m)}, general ${d3(HOT.gen[EPOCHS].m)}, which is ${pc(dropHot)} of general recall gone and not coming back. High rate with general pairs: domain ${d3(HOTMIX.dom[EPOCHS].m)}, general ${d3(HOTMIX.gen[EPOCHS].m)}; general recall still fell first, to ${d3(wm.v)} at epoch ${wm.epoch}, and recovered. Small rate: domain ${d3(COOL.dom[EPOCHS].m)}, general ${d3(COOL.gen[EPOCHS].m)}, essentially no forgetting but a slower climb that had not caught the high-rate run by epoch ${EPOCHS}. Small rate with general pairs: domain ${d3(COOLMIX.dom[EPOCHS].m)}, general ${d3(COOLMIX.gen[EPOCHS].m)}. So the textbook effect does show, and so does its price: every guard gave up domain gain, and the cheapest guard here (a small rate) was also the slowest. This is a lookup-table encoder on synthetic text; the sizes are not a prediction for a real model. What carries over is the habit of measuring both curves after every epoch.`}</p>
      </>
    ),
    stage: at(5, <ForgetMovie />),
    takeaway: `After ${EPOCHS} epochs, domain / general: high lr ${d3(HOT.dom[EPOCHS].m)} / ${d3(HOT.gen[EPOCHS].m)}; small lr ${d3(COOL.dom[EPOCHS].m)} / ${d3(COOL.gen[EPOCHS].m)}; general ${d3(BASE.gen.m)} before.`,
  },
  {
    title: 'The evaluation set, and how it leaks',
    body: (
      <>
        <p>{`A tiny case: 20 pairs from 5 passages, 4 questions each (assumed). Hold out a quarter at random. A seeded Fisher-Yates shuffle of 0 to 19 puts the first 5 in the test set: ${LK_LEAKED.join(', ')}. They come from passages 1, 1, 1, 2 and 4, and training still holds other questions about each of those passages, so ${LK_LEAKED.length} of ${LK_LEAKED.length} test pairs leaked: the model has read their answers. Recall measured this way is inflated. Splitting by passage instead (hold out passage 0, pairs 0 to 3) leaks ${LK_GROUP_LEAKED.length} of 4, because no test passage appears in training. The same applies to near-duplicate queries and to synthetic queries written from a test passage.`}</p>
        <p>{`Size matters as much as leakage. With ${EV.n} test queries and true recall near ${nt(EV.p)}, the 95% band is about ± ${d3(EV_HW)}, so a gain of two points means nothing; seeing a 2-point change needs about ${ci(EV_N_FOR(0.02))} queries. In the toy runs, the high-rate model gets ${d3(HOT.trainDom.m)} on its training queries and ${d3(HOT.testDom.m)} on held-out ones; the small-rate one ${d3(COOL.trainDom.m)} and ${d3(COOL.testDom.m)}. The gap is memorisation. Report held-out numbers, keep a separate set of general queries to see forgetting, and write down which pairs are real and which synthetic. The metrics themselves (recall, MRR, nDCG) are worked in the training lesson.`}</p>
      </>
    ),
    stage: at(6, <LeakMovie />),
    takeaway: `Random split of 20 pairs: ${LK_LEAKED.length} of 5 test pairs leaked; split by passage: ${LK_GROUP_LEAKED.length} of 4. ${EV.n} test queries give ± ${d3(EV_HW)}.`,
  },
  {
    title: 'Re-indexing: time, bytes and a safe cut-over',
    body: (
      <>
        <p>{`New weights make new vectors, so every stored passage must be embedded again. Take ${ci(RI.docs)} passages (assumed) and a GPU that encodes ${RI.rate} per second (assumed): ${ci(RI.docs)} ÷ ${RI.rate} = ${ci(RI.docs / RI.rate)} seconds, ${f2(RI_MIN, 1)} minutes. Four GPUs in parallel cut that to ${f2(RI_MIN_PAR, 1)} minutes. A vector of ${RI.dim} float numbers is ${RI.dim} × 4 = ${ci(RI.dim * 4)} bytes, so one index holds ${f2(RI_GB, 2)} GB, and old and new side by side need ${f2(RI_GB_DUAL, 2)} GB; an int8 copy would be a quarter of that. While the build runs, new passages keep arriving: at 40 a minute (assumed), ${f2(RI_MIN, 1)} minutes adds ${ci(RI_CATCHUP)}, which takes about 8 seconds to encode at the same rate.`}</p>
        <p>{`The safe plan is a dual index. Build the new index beside the old one while the old one keeps serving. Encode every passage with the new model, replay a sample of ${RI.sampleQueries} real queries against both and compare recall. Then flip an alias so queries use the new encoder and the new index together, and keep the old pair for a few days in case you must roll back. The one thing never to do is send new query vectors to old passage vectors: the two live in different coordinate systems, and the scores mean nothing. The storage side of vector indexes is in the `}<LL to="lc-training-embedding-models">training lesson</LL>{'.'}</p>
      </>
    ),
    stage: at(7, <ReindexMovie />),
    takeaway: `${ci(RI.docs)} passages at ${RI.rate}/s: ${f2(RI_MIN, 1)} min on one GPU; ${f2(RI_GB, 2)} GB per index, ${f2(RI_GB_DUAL, 2)} GB during the cut-over (assumed sizes).`,
  },
  {
    title: 'When not to fine-tune',
    body: (
      <>
        <p>{`Start with a lexical baseline. Take 2,000 passages (assumed) in which the error code E4021 appears in 3 and the word “error” in 900. BM25's idf is ln(1 + (N − df + 0.5) ÷ (df + 0.5)): for the code, ln(1 + 1997.5 ÷ 3.5) = ${f3(BM_RARE)}; for “error”, ln(1 + 1100.5 ÷ 900.5) = ${f3(BM_COMMON)}. At average passage length one match scores roughly its idf, so a passage containing the code outranks one containing only the word by a factor of ${f2(BM_RATIO, 2)}. An embedding model may blur such a code into its neighbours; a lexical index is exact. The ranking function itself is worked out in the `}<LL to="lc-bm25">BM25 lesson</LL>{'.'}</p>
        <p>{`In the toy world the baseline is honest about what it can and cannot do. On the new-domain queries BM25 scores ${d3(BM25.dom.m)}, the un-adapted model ${d3(BASE.dom.m)} and the tuned one ${d3(HOT.dom[EPOCHS].m)}, so here fine-tuning was worth it. On general queries BM25 scores ${d3(BM25.gen.m)} against ${d3(BASE.gen.m)} for the general model. Run BM25 first, since it costs no training and sets the number to beat. If the right passage is usually in the top 50 but badly ordered, a reranker is the cheaper fix: 50 candidates at an assumed 6 ms each is ${RR_MS} ms a query, with no re-index. If it is missing from the top 50, the first stage needs to change, and that is the case for fine-tuning. With fewer than a few hundred pairs, the test set of step 7 will not even tell you whether it worked. Hybrid search is in `}<L to="search-ranking-recommendations/semantic-and-hybrid-search">semantic and hybrid search</L>{'.'}</p>
      </>
    ),
    stage: at(8, <BaselineMovie />),
    takeaway: `Rare code ${f3(BM_RARE)} against common word ${f3(BM_COMMON)}; toy domain recall: BM25 ${d3(BM25.dom.m)}, general ${d3(BASE.dom.m)}, tuned ${d3(HOT.dom[EPOCHS].m)}.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Where do training pairs come from, and how do you clean them?</dt><dd>Click logs, resolved tickets, FAQ pages, and generated queries. In the example 1,200 searches became {LOG_KEPT} pairs after dropping no-click, repeated and bounced ones; FAQ added {FAQ_NEW}. Clicks are votes, so some are wrong.</dd></dl>
        <dl className="lsn-qa"><dt>What does the in-batch ranking loss need, and what breaks it?</dt><dd>Only (query, passage) pairs; the batch supplies the negatives. A passage that appears twice in a batch is a negative that is identical to the positive, so the loss cannot go below ln 2 ({d4(DUP.loss)}). A random batch of 32 avoided that only {pc(DUP_B[3].p, 1)} of the time in the example.</dd></dl>
        <dl className="lsn-qa"><dt>Regression on the cosine, or an ordering loss?</dt><dd>Regression matches values; in the example a correctly ordered model scored {d4(RB.mse)} against {d4(RA.mse)} for a mis-ordered one. An ordering loss cares about rank only: {d4(RB.loss)} against {d4(RA.loss)}.</dd></dl>
        <dl className="lsn-qa"><dt>How do you stop forgetting?</dt><dd>Small learning rate, few epochs, general pairs mixed in, and both curves tracked each epoch. In the runs the high rate cost {pc(dropHot)} of general recall; every guard gave up some domain gain, so it is a trade, not a free fix.</dd></dl>
        <dl className="lsn-qa"><dt>How do you build the test set?</dt><dd>Split by passage, not by pair (random split leaked {LK_LEAKED.length} of 5 test pairs), keep general queries aside, and use enough queries: {EV.n} gives ± {d3(EV_HW)}.</dd></dl>
        <dl className="lsn-qa"><dt>What does deployment need?</dt><dd>Re-embed everything: {f2(RI_MIN, 1)} minutes on one GPU for {ci(RI.docs)} passages in the example, {f2(RI_GB_DUAL, 2)} GB while both indexes live, then an alias flip with a rollback window.</dd></dl>
        <dl className="lsn-qa"><dt>When would you not fine-tune?</dt><dd>When exact codes matter (use a lexical index), when the right passage is already in the top 50 (rerank), or when a BM25 and base-model baseline already meets the target.</dd></dl>
      </>
    ),
    stage: at(9, <ForgetMovie />),
    takeaway: 'Pairs from logs and FAQ, synthetic queries, ranking and ordering losses, duplicate batches, forgetting, a leak-free test set, re-indexing, and the baseline to beat.',
  },
];

export default function LcFineTuningEmbeddingModels({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS_} next={next} />;
}
