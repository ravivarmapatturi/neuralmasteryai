import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ReqMovie, StoreMovie, MachinesMovie, FunnelMovie } from '../three/learn/SrsdMoviesA';
import { LatencyMovie, FeatureMovie, TrainDataMovie, CacheMovie } from '../three/learn/SrsdMoviesB';
import { FreshMovie, ExperimentMovie, FailureMovie, WalkMovie } from '../three/learn/SrsdMoviesC';
import {
  AB, AB_DELTA, AB_N, AB_N_BON, AB_RES, AV_ALL, AV_FB, CA, CA_BACK, CA_HITS, CA_SAMPLE, CA_MEAN_MS, CA60, FETCH_B, FR, FR_CACHED, FR_CHG_DAY, FR_DELTA, FR_FIXED, FR_IDX, FR_REBUILD_S,
  HEDGE, HOT, HOT_Q, IDX_NODES, IPS_R, LADDER, NODE_QPS, ONE, ONLY, PLAN_SUM, QPS_AVG, QPS_PEAK, QPS_PLAN, RANK_CORES, RANK_NODES, REPL, REPL_MIN, REQ, RERANK, RET_SEQ, SAMPLE_FIX, SAMPLE_P,
  SHARDS, SK_SC, SKEW_BAD, SLACK_MS, SRC, STORE, SUM_SRC, TAIL_ANY, TD, TD_DAY_B, TOP, TOTAL_MS, TOTAL_SEQ, UNION, Z_A, Z_A_BON, Z_B, DOWN_ALL, DOWN_FB, STAGES, c, gb, nz, pct,
} from '../three/learn/srsdStoryData';

const FLOW = ['Requirements', 'Memory', 'Machines', 'Funnel', 'Latency', 'Features', 'Training data', 'Caching', 'Freshness', 'Experiments', 'Failures', 'Walk-through'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="search and recommendation system design flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const D = '/docs/search-ranking-recommendations/';
const RK = `${D}ranking-fundamentals`, BM = `${D}bm25`, TF = `${D}tf-idf`, LTR = `${D}search-learning-to-rank`, RF = `${D}recommendation-foundations`, MF = `${D}matrix-factorization-embeddings`, DR = `${D}deep-recommenders`, EF = `${D}exploration-feedback-loops`;

const STEPS: LessonStep[] = [
  {
    title: 'Start with requirements and one number: peak QPS',
    body: (
      <>
        <p className="lsn-definition"><b>System design</b> for search and recommendations means choosing the stages, the machines and the safety nets so that a request is answered fast, on fresh data, and keeps working when a part fails. It starts with numbers you state yourself.</p>
        <p>{`None of the numbers in this lesson is measured. They are assumptions, written down so the arithmetic has something to chew on: ${c(REQ.dau)} users a day, ${REQ.perUser} requests each (searches and feed loads), a catalogue of ${c(REQ.items)} items, ${REQ.shown} results a page, a p99 latency goal of ${REQ.sloMs} ms. Everything after this is derived from them.`}</p>
        <p>{`Take the traffic. ${c(REQ.dau)} × ${REQ.perUser} = ${c(REQ.dau * REQ.perUser)} requests a day; a day has ${c(24 * 3600)} seconds, so the average is ${c(QPS_AVG)} queries per second. Traffic is not flat, so assume the busiest moment is ${REQ.peakX} times the average: ${c(QPS_PEAK)}, which we round up and plan for as ${c(QPS_PLAN)} QPS. Machines are bought for the peak, not the mean.`}</p>
      </>
    ),
    stage: at(0, <ReqMovie />),
    takeaway: `Say your assumptions aloud, then derive: ${c(REQ.dau)} × ${REQ.perUser} / 86,400 = ${c(QPS_AVG)} QPS average, ×3 = plan for ${c(QPS_PLAN)}.`,
  },
  {
    title: 'How much memory the catalogue needs',
    body: (
      <>
        <p>{`Do one item first. A page is indexed under about ${120} distinct terms (assumed). Each entry in an inverted index, a posting (explained in `}<a href={BM}>BM25</a>{` and `}<a href={TF}>TF-IDF</a>{`), takes about 6 bytes after compression, so ${ONE.postings} bytes per item. Its embedding (the vector from `}<a href={MF}>embeddings</a>{` and `}<a href={DR}>the towers</a>{`) has 64 numbers of 4 bytes: ${ONE.emb} bytes. The ANN graph that finds near vectors keeps 32 links of 4 bytes: ${ONE.graph}.`}</p>
        <p>{`That is ${ONE.postings + ONE.emb + ONE.graph} bytes an item, and ${c(REQ.items)} items make ${gb(HOT)} GB of memory that must be hot. The page text (${gb(STORE.docs, 0)} GB) can sit on SSD, and the feature and user-vector tables (${gb(STORE.itemFeat + STORE.userFeat, 1)} and ${gb(STORE.userEmb, 1)} GB) live in a key-value store, so they do not set how many index machines you need.`}</p>
        <p>{`One lever is quantisation: store each vector number in 1 byte instead of 4. The hot total drops from ${gb(HOT)} to ${gb(HOT_Q)} GB, at the price of a little recall that you must measure before shipping.`}</p>
      </>
    ),
    stage: at(1, <StoreMovie />),
    takeaway: `${ONE.postings + ONE.emb + ONE.graph} bytes an item × ${c(REQ.items)} = ${gb(HOT)} GB hot; int8 vectors bring it to ${gb(HOT_Q)} GB.`,
  },
  {
    title: 'Shards, replicas and the ranker fleet',
    body: (
      <>
        <p>{`Assume a node gives 6 GB to index data. ${gb(HOT)} / 6 = ${nz(HOT / 6e9, 2)}, so we need ${SHARDS} shards of ${gb(HOT / SHARDS)} GB each. A query must ask every shard, since any shard may hold a good page. That is fan-out: ${c(QPS_PLAN)} requests a second become ${c(QPS_PLAN)} × ${SHARDS} = ${c(QPS_PLAN * SHARDS)} shard queries a second.`}</p>
        <p>{`If a shard query costs 4 ms of one core and a node has 16 cores run at 60%, one node does 16 × 0.6 / 0.004 = ${c(NODE_QPS)} per second. ${c(QPS_PLAN)} / ${c(NODE_QPS)} = ${nz(QPS_PLAN / NODE_QPS, 2)}, so ${REPL_MIN} replicas of each shard, plus one spare so losing a node does not hurt: ${REPL}. That is ${SHARDS} × ${REPL} = ${IDX_NODES} index nodes. Shards split the data; replicas split the load.`}</p>
        <p>{`The ranker is an equally large bill. Each request scores ${c(UNION)} candidates (step 4) at 0.02 ms each; at ${c(QPS_PLAN)} QPS that keeps ${nz(RANK_CORES, 1)} cores busy, ${nz(RANK_CORES / 0.6, 0)} at the same 60% target, which is ${RANK_NODES} nodes of 16 cores. Ranking costs as many machines as retrieval even after the funnel narrows it, and scoring all ${c(REQ.items)} items would need about ${c((QPS_PLAN * REQ.items * 0.02 / 1000) / 0.6 / 16)} nodes.`}</p>
      </>
    ),
    stage: at(2, <MachinesMovie />),
    takeaway: `${SHARDS} shards × ${REPL} replicas = ${IDX_NODES} index nodes; the ranker alone needs about ${RANK_NODES} more.`,
  },
  {
    title: 'The funnel: retrieve, merge, rank, re-rank',
    body: (
      <>
        <p>{`Scoring 20 million items with a heavy model is impossible, so the funnel narrows. Retrieval asks three cheap sources at once: keyword matching (`}<a href={BM}>BM25</a>{`), vector search (ANN on the tower embeddings, `}<a href={DR}>deep recommenders</a>{`) and co-visitation (items seen together with the user's recent items, `}<a href={RF}>recommendation foundations</a>{`).`}</p>
        <p>{`Their lists overlap. With ${SRC.map((s) => `${s.n} from ${s.k}`).join(', ')} the sum is ${SUM_SRC}, but 120 + 40 + 90 = 250 items were removed as overlaps (the 10 in all three were counted three times and also removed three times, so they must be added back once): ${SUM_SRC} − 250 + 10 = ${c(UNION)} distinct candidates. Region by region: ${ONLY.b} only in BM25, ${ONLY.a} only in ANN, ${ONLY.c} only in co-visit and ${ONLY.ba + ONLY.bc + ONLY.ac + ONLY.abc} found by two or more.`}</p>
        <p>{`The ranker (a learned model as in `}<a href={LTR}>learning to rank</a>{`; metrics in `}<a href={RK}>ranking fundamentals</a>{`) keeps the top ${TOP}. Then comes re-ranking, which applies rules the model does not know. By hand: eight items by score, one out of stock, at most two of a category in the top five. Result: ${RERANK.order.map((x) => x.id).join(' ')}; C and E are pushed below because three and four shoes would crowd the top.`}</p>
      </>
    ),
    stage: at(3, <FunnelMovie />),
    takeaway: `${c(REQ.items)} → ${c(UNION)} (union of three sources) → ${TOP} ranked → ${REQ.shown} shown, with policy applied last.`,
  },
  {
    title: 'The latency budget, stage by stage',
    body: (
      <>
        <p>{`Give every stage an allowance, in milliseconds at p99 (assumed): gateway and parsing ${STAGES[0].ms}, retrieval ${STAGES[1].ms}, merge ${STAGES[2].ms}, feature fetch ${STAGES[3].ms}, ranker ${STAGES[4].ms}, re-rank ${STAGES[5].ms}, response ${STAGES[6].ms}. The ranker's ${STAGES[4].ms} ms comes from 1,660 × 0.02 = 33.2, rounded up.`}</p>
        <p>{`The trick is retrieval. BM25 takes 30 ms, ANN 25, co-visit 12. Asked one after another that is ${RET_SEQ} ms and the whole path comes to ${TOTAL_SEQ} ms, over the ${REQ.sloMs} ms goal. Asked at once, the cost is the slowest, 30 ms, and the total is ${TOTAL_MS} ms. Parallel fan-out, then wait for the slowest.`}</p>
        <p>{`That leaves ${REQ.sloMs} − ${TOTAL_MS} = ${SLACK_MS} ms of slack. Adding p99s is pessimistic (all stages rarely hit their worst at once), which is the cushion you want. Keep it for the day the ranker runs three times slower: ${TOTAL_MS + 2 * STAGES[4].ms} ms would miss the goal, so every stage also needs a time-out (step 11).`}</p>
      </>
    ),
    stage: at(4, <LatencyMovie />),
    takeaway: `Parallel retrieval: ${TOTAL_MS} ms against ${TOTAL_SEQ} ms in a row; ${SLACK_MS} ms of slack under the ${REQ.sloMs} ms goal.`,
  },
  {
    title: 'Feature store and online/offline skew',
    body: (
      <>
        <p>A <b>feature store</b> serves the numbers the ranker needs (item click rate, price, user history) from a fast key-value store at serving time, and the same numbers to training. <b>Skew</b> is when training saw a different value than serving does.</p>
        <p>{`An example by hand. The score is 0.3 + 4 × (item click rate). Item X's click rate over the whole day is 0.043, and the training row was built with that daily total, so X scores ${nz(SK_SC.xTrain, 3)}. But when the request actually arrived, only the clicks so far were known: 0.037, scoring ${nz(SK_SC.xServe, 3)}. Item Y, at 0.040, scores ${nz(SK_SC.y, 3)}. Training says X beats Y; serving says Y beats X. The model trusted a number from the future.`}</p>
        <p>{`The cure is to log the features exactly as served and train on that log (a point-in-time join), then replay a sample offline and alert when a feature differs by more than 5%. In the made-up check, ${SKEW_BAD} of 6 features cross it. Fetching is not free either: ${c(UNION)} candidates × 160 bytes = ${nz(FETCH_B / 1000, 0)} KB per request, which is why you batch into one multi-get per shard.`}</p>
      </>
    ),
    stage: at(5, <FeatureMovie />),
    takeaway: `Train on the features as served: a daily total (${nz(SK_SC.xTrain, 3)}) flips X and Y against what serving sees (${nz(SK_SC.xServe, 3)}).`,
  },
  {
    title: 'Training data, propensities and sampling',
    body: (
      <>
        <p>{`Clicks are the labels, and they are biased by position (see `}<a href={EF}>exploration and feedback loops</a>{` and the click section of `}<a href={LTR}>learning to rank</a>{`). Suppose item A sits at rank 1 and gets 100 clicks in 1,000 views (10%); item B sits at rank 4 and gets 40 (4%). Assume the chance a user looks at rank k is 1/k. Divide the click rate by it: A is 0.10 / 1 = ${nz(IPS_R.relA, 2)}, B is 0.04 / 0.25 = ${nz(IPS_R.relB, 2)}. B is the better item, just shown lower. That only works if you logged the position and the probability the item was shown (and whether it was a random exploration slot).`}</p>
        <p>{`Volume forces sampling. ${c(REQ.dau * REQ.perUser)} requests × ${REQ.shown} results = ${nz(TD.impr / 1e9, 0)} billion impressions a day; at 200 bytes a row that is ${gb(TD_DAY_B, 0)} GB a day. Keep every click and 10% of the non-clicks. With a 2% click rate the sampled data has 0.02 / (0.02 + 0.98 × 0.1) = ${pct(SAMPLE_P, 1)} clicks, so the model predicts too high. Correct with p = r p′ / (1 − p′ + r p′), r = 0.1: ${nz(0.1 * SAMPLE_P, 4)} / ${nz(1 - SAMPLE_P + 0.1 * SAMPLE_P, 4)} = ${pct(SAMPLE_FIX, 1)}.`}</p>
      </>
    ),
    stage: at(6, <TrainDataMovie />),
    takeaway: `Log position, P(shown) and served features; weight clicks by 1 / P(seen); fix calibration after down-sampling (${pct(SAMPLE_P, 1)} back to ${pct(SAMPLE_FIX, 0)}).`,
  },
  {
    title: 'Caching: hit-rate arithmetic',
    body: (
      <>
        <p>{`A cache stores the answer to a query for a time to live, T. If a query arrives λ times a second, the first request after expiry misses and fills the entry, and about λT requests then hit it. So the hit rate is λT / (1 + λT). Take the query ranked 10th by popularity under an assumed 1/k popularity law over ${c(CA.Q)} distinct queries: its share is ${pct(CA_SAMPLE[1].share, 2)} of search traffic, about 4.8 requests a second, so with T = 60 s it hits ${pct(CA_SAMPLE[1].hit, 1)}. A query asked once an hour hits almost never.`}</p>
        <p>{`Weighting every query's rate by its share of traffic gives the overall hit rate: ${pct(CA_HITS[0].hit, 1)} at T = 10 s, ${pct(CA60.hit, 1)} at 60 s, ${pct(CA_HITS[2].hit, 1)} at 300 s. Only unpersonalised search is cacheable (assume 40% of requests), so at 60 s the cache absorbs ${pct(CA60.all, 1)} of all traffic: mean latency about ${nz(CA_MEAN_MS, 0)} ms instead of ${TOTAL_MS}, and ${c(CA_BACK)} QPS reaching the backend.`}</p>
        <p>The honest design lesson: do not size the fleet on the hit rate. A cold start, a deploy or a trending event empties the cache exactly when load is highest. Treat the cache as a bonus and the plan from steps 2 and 3 as the floor.</p>
      </>
    ),
    stage: at(7, <CacheMovie />),
    takeaway: `Hit rate = λT / (1 + λT); a 60 s TTL catches ${pct(CA60.hit, 0)} of search, ${pct(CA60.all, 0)} of all traffic: a bonus, not a capacity plan.`,
  },
  {
    title: 'Freshness: how fast a change becomes searchable',
    body: (
      <>
        <p>{`Walk one edit through the pipeline. A seller changes a price: the change stream delivers it in ${FR.stream} s, an indexing worker processes it in ${FR.index} s, and the in-memory segment is refreshed every ${FR.refresh} s, so the worst wait is ${FR.stream} + ${FR.index} + ${FR.refresh} = ${FR_IDX} s. The goal was ${REQ.freshS} s. Met, for queries that are not cached.`}</p>
        <p>{`Rebuilding the index for every edit would be wasteful. ${nz(FR.upd * 100, 0)}% of ${c(REQ.items)} items change a day (${c(REQ.items * FR.upd)}) plus ${c(FR.newDay)} new ones: ${c(FR_CHG_DAY)} changes, about 5.8 a second. One hour of them is ${c(FR_DELTA)} documents, a few tens of megabytes: a small delta index searched together with the big base index, merged hourly. The ANN graph takes new vectors live, and a full rebuild of one shard (${c(REQ.items / SHARDS)} items at 2,000 inserts a second) takes ${c(FR_REBUILD_S)} s, so it runs off to the side.`}</p>
        <p>{`The cache then adds its own delay. With a ${FR.ttl} s TTL the worst case is ${FR_IDX} + ${FR.ttl} = ${FR_CACHED} s, over the goal. Cutting the TTL to ${FR.ttlFix} s gives ${FR_FIXED} s, at the cost of a lower hit rate (step 8), or purge the entry when a price or stock level changes.`}</p>
      </>
    ),
    stage: at(8, <FreshMovie />),
    takeaway: `Index delay ${FR_IDX} s worst case; a ${FR.ttl} s cache pushes it to ${FR_CACHED} s, so cap the TTL at ${FR.ttlFix} s or purge on change.`,
  },
  {
    title: 'A/B testing: sample size and guardrails',
    body: (
      <>
        <p>{`Before shipping a new ranker, test it on live users. How many per arm? Assume a baseline of ${pct(AB.p, 0)} of users clicking and a goal of detecting a 1% relative lift, so δ = 0.20 × 0.01 = ${nz(AB_DELTA, 3)}. With a 5% two-sided test (z = ${nz(Z_A, 2)}) and 80% power (z = ${nz(Z_B, 2)}):`}</p>
        <Tex block>{String.raw`n = \frac{2\,(z_{\alpha/2}+z_{\beta})^2\,p(1-p)}{\delta^2}`}</Tex>
        <p>{`That is 2 × ${nz((Z_A + Z_B) ** 2, 2)} × 0.16 / ${nz(AB_DELTA ** 2, 6)} = ${c(AB_N)} users per arm. Halving the lift quadruples it. If you judge five metrics (one main, four guardrails) and want the family error held to 5%, test each at 1%: z = ${nz(Z_A_BON, 2)} and n grows to ${c(AB_N_BON)}.`}</p>
        <p>{`Then decide with a rule fixed beforehand. In a made-up result with ${c(AB_RES.n)} per arm, ${pct(AB_RES.pc, 2)} against ${pct(AB_RES.pt, 2)}: gap ${nz(AB_RES.d, 4)}, standard error ${nz(AB_RES.se, 5)}, z = ${nz(AB_RES.z, 1)}, interval ${nz(AB_RES.lo, 4)} to ${nz(AB_RES.hi, 4)}. The main metric rose, but ship only if guardrails (p99 latency, zero-result rate, seller diversity, errors) stay inside their limits. Run whole weeks so weekday patterns average out; the paired-difference idea is in `}<a href={LTR}>learning to rank</a>{`.`}</p>
      </>
    ),
    stage: at(9, <ExperimentMovie />),
    takeaway: `n = 2 (z_α + z_β)² p (1−p) / δ² = ${c(AB_N)} per arm for a 1% lift; guardrails decide whether a win ships.`,
  },
  {
    title: 'Failure modes and fallbacks',
    body: (
      <>
        <p>{`Fan-out has a tail cost. If each shard is slow on 1% of calls, then with ${SHARDS} shards the chance at least one is slow is 1 − 0.99^${SHARDS} = ${pct(TAIL_ANY, 2)}, about four times worse. A hedged request sends a second copy to another replica after the p95 mark; the request is slow only if both are, 0.01 × 0.01 = ${nz(HEDGE.both, 4)}, for ${pct(HEDGE.extra, 0)} extra load.`}</p>
        <p>{`Dependencies multiply. Seven parts at 99.9% each, all required, give 0.999^7 = ${pct(AV_ALL, 2)}: ${nz(DOWN_ALL, 0)} minutes down in a 30-day month. If only the gateway and any one of three retrieval sources are required (the three failing together is 0.001³ = 1e−9) availability is ${pct(AV_FB, 2)}, ${nz(DOWN_FB, 0)} minutes. Every optional part must degrade, not fail.`}</p>
        <p>{`When load or time-outs threaten the goal, step down a ladder: ${LADDER.map((l) => `${l.k} ${l.ms} ms`).join(', ')}. Each rung trades quality for speed, so the system answers worse rather than not at all.`}</p>
      </>
    ),
    stage: at(10, <FailureMovie />),
    takeaway: `Fan-out makes a 1% tail into ${pct(TAIL_ANY, 1)}; fallbacks lift availability from ${pct(AV_ALL, 2)} to ${pct(AV_FB, 2)}; a ladder of ${LADDER.length} levels sheds work.`,
  },
  {
    title: 'The interview walk-through and Q&A',
    body: (
      <>
        <p>{`Trace one request to hold the design in your head: the catalogue of ${c(REQ.items)}, three sources give ${c(UNION)} distinct candidates, features come in one batched fetch, the ranker scores them and keeps ${TOP}, re-ranking applies the rules and ${REQ.shown} go out, ${TOTAL_MS} ms in all. A cache check comes first and logging of features and positions comes last.`}</p>
        <p>{`Pace a ${PLAN_SUM}-minute answer: 5 on requirements and numbers, 6 on capacity, 10 on the funnel, 8 on features and training data, 6 on cache and freshness, 5 on experiments, 5 on failures and wrap-up. Walk it top to bottom and state each assumption as an assumption.`}</p>
        <dl className="lsn-qa"><dt>Where do you start?</dt><dd>{`With requirements and arithmetic: ${c(QPS_AVG)} QPS average becomes ${c(QPS_PLAN)} at peak. The numbers decide the architecture, not the other way round.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why a funnel?</dt><dd>{`The ranker costs 0.02 ms an item; on 20 million items that is 400 s per request. After retrieval it is ${nz(UNION * 0.02, 1)} ms. Cheap and wide first, costly and narrow last.`}</dd></dl>
        <dl className="lsn-qa"><dt>How many machines?</dt><dd>{`Memory sets shards (${gb(HOT)} GB / 6 GB → ${SHARDS}); QPS × fan-out sets replicas (${REPL}, one is spare), so ${IDX_NODES} index nodes plus about ${RANK_NODES} for ranking.`}</dd></dl>
        <dl className="lsn-qa"><dt>What is training-serving skew?</dt><dd>The ranker sees different feature values in training than at serving. Log features as served, train on the log, and replay a sample to alert on gaps.</dd></dl>
        <dl className="lsn-qa"><dt>What if the ranker is slow or down?</dt><dd>{`Time out, then skip it and order by retrieval score (${LADDER[2].ms} ms), or serve a stored list (${LADDER[3].ms} ms). Retrieval is parallel and any one source suffices.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do you know it is better?</dt><dd>{`An A/B test sized in advance (${c(AB_N)} per arm for a 1% lift), a main metric, and guardrails on latency, zero results and diversity. Related lessons: `}<a href={EF}>exploration and feedback loops</a>{`, `}<a href={RK}>ranking fundamentals</a>{`.`}</dd></dl>
      </>
    ),
    stage: at(11, <WalkMovie />),
    takeaway: 'Numbers, funnel, budget, features, data, cache, freshness, test, failure: say the assumptions, then derive.',
  },
];

export default function LcSearchRecommendationSystemDesign({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
