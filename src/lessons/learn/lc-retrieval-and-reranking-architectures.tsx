import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { FlatMovie, HnswMovie, IvfMovie, PqMovie } from '../three/learn/RraMovies1';
import { CascadeMovie, LateMovie, MemMovie, SparseMovie, VariantMovie } from '../three/learn/RraMovies2';
import { ExpMovie, RunMovie } from '../three/learn/RraMovies3';
import {
  CAND, CODE, EDGES0, CORDER, CDIST, CENT, DB, DIST, EFS, EXACT_D, FLAT_MULTS, FLAT_OPS, FLAT_ORDER, FLAT_SEC, FLAT_BYTES, GREEDY_WORK, HN_TINY, IDX, IVF_TINY, IVF_VECS, IVF_W, HNSW_W, LATE_DOC, LATE_RATIO,
  LATE_TOTAL, NB, NEED_R1, NLIST_B, NPROBE_B, NPROBES, N_W, POOL, MAXSIM, PQ_D, PQ_RATIO_B, PQ_SCAN_B, QUERY_ADDS, QERR, R2, R3, RUN_REL, SC_EXP, SC_OTHER, SEEDS, SINGLE_DOC, SPARSE_SHARE, TRUTH,
  UNION, UNION_REL, VOCAB, NNZ, POSTING, NREL, SLOTS, LIST_MIN, LIST_MAX, NQ_W, DIM_W, NLIST_W, TOPK_W, M_W, reach, ci, f2, gb, ms, nt, pl, pn,
} from '../three/learn/rraData';

const FLOW = ['Flat scan', 'IVF lists', 'HNSW graph', 'Quantising', 'Memory', 'Late interaction', 'Sparse', 'Query variants', 'Cascade', 'Experiment', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Retrieval architectures flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const LL = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/lessons/${to}`}>{children}</a>;
const d3 = (x: number) => nt(x, 3).replace(/^0\./, '.');
const w1 = (x: number) => f2(x, 1);
const GB = (b: number) => `${f2(gb(b), 2)} GB`;
const i95 = reach(IVF_W, 0.95), h95 = reach(HNSW_W, 0.95), i99 = reach(IVF_W, 0.99), h99 = reach(HNSW_W, 0.99);
const ix = (n: string) => IDX.find((x) => x.name === n)!;
const c1 = CAND[1], c2 = CAND[2];

const STEPS_: LessonStep[] = [
  {
    title: 'Flat scan: every distance, every time',
    body: (
      <>
        <p className="lsn-definition"><b>Nearest-neighbour search</b> finds the stored vectors closest to a query vector. A <b>flat scan</b> measures the distance to every stored vector, so it is exact and slow, and it is the yardstick every faster index is judged against.</p>
        <p><b>In plain words:</b> to find the closest shop you measure the way to every shop in the country, then sort. Nothing is missed, and nothing is skipped either.</p>
        <p>{`The page this lesson follows describes a bi-encoder, where each chunk becomes one vector and the question becomes another. Here the vectors are shrunk to two numbers so the arithmetic fits on a card: twelve chunks, a question at (3, 5), and k = 3. The distance, squared so no square root is needed and the order is unchanged, to p3 at (3, 3) is 0² + 2² = ${DIST[2]}; to p1 at (1, 2) it is 2² + 3² = ${DIST[0]}. Do that for all twelve and the nearest three are ${FLAT_ORDER.slice(0, 3).map((i) => `${pn(i)} (${DIST[i]})`).join(', ')}. That cost ${FLAT_MULTS} multiplications.`}</p>
        <p>{`Now the same sum at a size where it hurts. Take ${ci(NB)} chunks of ${DB} numbers each (assumed): ${ci(FLAT_OPS)} multiply-adds for one question, and ${f2(FLAT_SEC, 2)} seconds at an assumed billion operations a second, with ${GB(FLAT_BYTES)} held in memory. Every question pays that again. Where the vectors come from is the subject of `}<LL to="lc-training-embedding-models">training embedding models</LL>{`; what to do with the top k once you have them (chunking, fusing with word search, a token budget, citations) is in `}<LL to="lc-rag">RAG</LL>{`. This lesson is about getting the top k without paying for the whole scan.`}</p>
      </>
    ),
    stage: at(0, <FlatMovie />),
    takeaway: `12 distances = ${FLAT_MULTS} multiplies for p3, p11, p4; at ${ci(NB)} × ${DB} that is ${f2(FLAT_OPS / 1e9, 2)} billion multiply-adds a question.`,
  },
  {
    title: 'IVF: scan only the nearest lists',
    body: (
      <>
        <p className="lsn-definition"><b>IVF</b> (inverted file) groups the vectors into lists around centroids. A question is compared with the centroids first, and only the <b>nprobe</b> nearest lists are scanned.</p>
        <p><b>In plain words:</b> sort the shops into three regional guides, ask which region you are nearest to, and read only that guide.</p>
        <p>{`Group the twelve points into three lists (the grouping is assumed; a real index finds it with k-means). Each centroid is the mean of its list: list A, points p1 to p4, has centroid (${CENT[0].join(', ')}); B is (${CENT[1].join(', ')}); C is (${CENT[2].join(', ')}). The question at (3, 5) is ${CDIST[0]} from A, ${CDIST[2]} from C and ${CDIST[1]} from B. With nprobe 1 we scan list A alone: 3 centroid distances plus 4 point distances is ${IVF_TINY[0].work}, against 12 for the flat scan. It returns ${pl(IVF_TINY[0].top)}, and two of those are in the true top 3, so recall is ${d3(IVF_TINY[0].rec)}. The third true neighbour, p11 at (5, 7), lives in list C, which was only the second nearest centroid (${CDIST[CORDER[1]]}).`}</p>
        <p>{`Raise nprobe to 2 and we scan A and C: ${IVF_TINY[1].work} distances and all three neighbours. That is the whole trade: a bigger nprobe buys recall with work, and nprobe equal to the number of lists is a flat scan plus the centroids. Twelve points are too few to show the saving; at the assumed scale of ${ci(NB)} chunks in ${ci(NLIST_B)} lists with ${NPROBE_B} probes you scan ${ci(IVF_VECS)} vectors, ${ci(NB / IVF_VECS)} times fewer. The risk to remember is a neighbour sitting just across a list border.`}</p>
      </>
    ),
    stage: at(1, <IvfMovie />),
    takeaway: `nprobe 1: ${IVF_TINY[0].work} distances, recall ${d3(IVF_TINY[0].rec)}; nprobe 2: ${IVF_TINY[1].work}, recall 1. At scale ${ci(IVF_VECS)} of ${ci(NB)} vectors.`,
  },
  {
    title: 'HNSW: walk a graph towards the question',
    body: (
      <>
        <p className="lsn-definition"><b>HNSW</b> (hierarchical navigable small world) links each vector to a few near neighbours and stacks sparser copies of the graph on top. A query walks greedily towards itself: from its current point, step to whichever link is closer, until none is.</p>
        <p><b>In plain words:</b> ask a local for the nearest petrol station, then ask the person standing there, and keep following the pointing finger.</p>
        <p>{`Here the links are drawn by hand: ${EDGES0.length} links among the twelve points, and three points (p4, p7, p11) also sit on a top layer. We enter at p7, at distance ${DIST[6]}. On the top layer its links are p4 (${DIST[3]}) and p11 (${DIST[10]}), so we step to p11. Dropping to the bottom layer at p11, its links are p9 (${DIST[8]}), p12 (${DIST[11]}), p10 (${DIST[9]}) and p3 (${DIST[2]}); p3 is closest, so we step there. From p3 only p1 (${DIST[0]}) is new, and nothing beats ${DIST[2]}, so we stop. Distances computed: ${GREEDY_WORK}, against 12.`}</p>
        <p>{`That greedy walk returns one point, p3, which is the nearest. For a top 3 we keep a beam: the ef best candidates seen so far, expanding each. With ef = 3 the walk returned ${pl(HN_TINY[1].top)} for ${HN_TINY[1].work} distances, all three true neighbours. A greedy walk can end at a local nearest that is not the global one, which is what the wider beam guards against. The cost shows up elsewhere: every chunk carries its links, 2 × 16 ids × 4 bytes is 128 bytes a chunk at the assumed settings, and building the graph is the slow part.`}</p>
      </>
    ),
    stage: at(2, <HnswMovie />),
    takeaway: `Greedy walk: ${GREEDY_WORK} distances to find p3; beam of 3: ${HN_TINY[1].work} distances, all of ${pl(TRUTH)}.`,
  },
  {
    title: 'Product quantisation: store codes, add table cells',
    body: (
      <>
        <p className="lsn-definition"><b>Product quantisation</b> (PQ) cuts a vector into pieces, replaces each piece by the id of its nearest entry in a small codebook, and stores only the ids. Distances to a query are then read from a table.</p>
        <p><b>In plain words:</b> instead of writing a colour as three exact numbers, write the number of the nearest paint in a box of 256.</p>
        <p>{`Take one chunk vector of 8 numbers (assumed): (1, 2 | 6, 1 | 3, 7 | 8, 9). Cut it into 4 pieces of 2; each piece has its own codebook of 4 entries (assumed). Piece 1, (1, 2), is nearest to entry ${CODE[0]}; piece 2 to entry ${CODE[1]}; piece 3 to entry ${CODE[2]}; piece 4 to entry ${CODE[3]}. The chunk is stored as ${CODE.join(', ')}: four 2-bit ids, one byte, instead of 8 × 4 = 32 bytes. Rebuilding it from the ids gives a vector off by a squared distance of ${QERR}; that error is the price.`}</p>
        <p>{`The saving at question time is the trick. For a query y (assumed) build a table once: the distance from each of its 4 pieces to each of the 4 entries, 16 cells. The distance to the stored chunk is then four cells added: ${PQ_D}, with no multiplication per chunk. (The true distance to the original vector is ${EXACT_D}; the table gives the distance to the rebuilt one, so ranks that are close can swap.) At the assumed scale, 768 numbers become 96 pieces of 8 with 256 entries each: ${ci(DB * 4)} bytes shrink to 96, ${PQ_RATIO_B} times smaller, and scanning ${ci(NB)} codes is ${f2(PQ_SCAN_B / 1e6, 0)} million lookups instead of ${f2(FLAT_OPS / 1e9, 2)} billion multiply-adds.`}</p>
      </>
    ),
    stage: at(3, <PqMovie />),
    takeaway: `Codes ${CODE.join(', ')} = 1 byte instead of 32; distance ${PQ_D} from four table cells (exact ${EXACT_D}).`,
  },
  {
    title: 'Memory and time at scale, side by side',
    body: (
      <>
        <p>{`Every figure here uses the same assumed index: ${ci(NB)} chunks, ${DB} numbers each, 4 bytes a number, an assumed billion operations a second, and settings of the kind written on each row. Nothing is measured; it is arithmetic you can redo.`}</p>
        <p>{`Flat is ${ci(NB)} × ${DB} × 4 bytes = ${GB(FLAT_BYTES)} and ${ms(ix('flat').sec)} a question. HNSW holds the same vectors plus 128 bytes of links a chunk, ${GB(ix('HNSW').bytes)} in all, and at about ${ci(1600)} distances (an assumed upper estimate) answers in ${ms(ix('HNSW').sec)}. IVF costs a little extra memory, ${GB(ix('IVF flat').bytes)}, and ${ci(IVF_VECS)} × ${DB} operations is ${ms(ix('IVF flat').sec)}. Product quantisation is the one that shrinks memory: 96 bytes a chunk, ${GB(ix('flat PQ').bytes)}, and combined with lists (${GB(ix('IVF PQ').bytes)}) it does the arithmetic in ${ms(ix('IVF PQ').sec)}.`}</p>
        <p>{`Read it as a map, not a ranking. The graph is quickest in operations but biggest to hold; PQ is smallest but answers about the rebuilt vector; lists are the simplest and pair well with either. The time column counts arithmetic only, and real speed also depends on how memory is read, which is why the toy experiment in step 10 counts distances and says so.`}</p>
      </>
    ),
    stage: at(4, <MemMovie />),
    takeaway: `Flat ${GB(FLAT_BYTES)}, HNSW ${GB(ix('HNSW').bytes)}, PQ ${GB(ix('flat PQ').bytes)}; ${ms(ix('flat').sec)} against ${ms(ix('IVF flat').sec)}, ${ms(ix('HNSW').sec)}, ${ms(ix('IVF PQ').sec)} (assumed sizes).`,
  },
  {
    title: 'Late interaction: keep every token vector',
    body: (
      <>
        <p className="lsn-definition"><b>Late interaction</b> keeps one vector per token for both the query and the document. A document scores by <b>MaxSim</b>: for each query token take its best match among the document tokens, then add those best matches.</p>
        <p><b>In plain words:</b> a checklist. Each item on the question is ticked by the single best line in the document, instead of comparing two blurry summaries.</p>
        <p>{`Three query tokens and two documents, with 2-number token vectors (assumed). Query token q1 = (1, 0) against document A's four tokens scores 1, 0, 0.6, 0.1, so its best is 1; q2 = (0, 1) also gets 1; q3 = (.6, .8) matches A's third token exactly, 0.36 + 0.64 = 1. MaxSim(A) = 1 + 1 + 1 = ${MAXSIM[0]}. Document B has four blurry tokens near (.6, .6): its best matches are .7, .7 and .86, so MaxSim(B) = ${nt(MAXSIM[1], 2)}.`}</p>
        <p>{`Now squash each side to one vector by averaging, as a bi-encoder does. The average query is (.533, .6); the average of A is (.425, .475), scoring ${d3(POOL[0])}; the average of B is (.6, .6), scoring ${d3(POOL[1])}. One vector prefers B, the blurry one; MaxSim prefers A, the one that has each wanted token. The price is bytes: assuming 100 tokens of 128 numbers at 2 bytes, a chunk takes ${ci(LATE_DOC)} bytes against ${ci(SINGLE_DOC)} for one vector, ${f2(LATE_RATIO, 1)} times more, or ${f2(LATE_TOTAL / 1e9, 0)} GB for ${ci(NB)} chunks. That is why it is often used to rerank a shortlist, or its vectors are compressed. For the cost of a joint reading instead, see `}<LL to="lc-search-learning-to-rank">search and learning to rank</LL>{`.`}</p>
      </>
    ),
    stage: at(5, <LateMovie />),
    takeaway: `MaxSim A ${MAXSIM[0]} against B ${nt(MAXSIM[1], 2)}; one pooled vector said B (${d3(POOL[1])} > ${d3(POOL[0])}). Token vectors cost ${f2(LATE_RATIO, 1)}× the bytes.`,
  },
  {
    title: 'Learned sparse retrieval: weights on words',
    body: (
      <>
        <p className="lsn-definition"><b>Learned sparse retrieval</b> gives each chunk a weight for words of a fixed vocabulary, mostly zero, and lets a model add related words the chunk never used. Matching is a dot product over shared words.</p>
        <p><b>In plain words:</b> keyword search, but a model has already written the synonyms on each page.</p>
        <p>{`The question is "cash back" (weights assumed: cash 1.0, back .8). Chunk c2, the refund rule, holds only its own words, refund, hours, ride and ask, so nothing is shared and its score is 0. This is the same miss that word search had in `}<LL to="lc-rag">the RAG lesson</LL>{`. Now let a model add words (assumed weights): cash .5, money .7, back .6, return .4. The score is 1.0 × .5 + .8 × .6 = ${d3(SC_EXP)}. Another chunk about locking the bike back at a station has back .5 and no cash, so it scores .8 × .5 = ${d3(SC_OTHER)}. The right chunk now ranks first.`}</p>
        <p>{`The vector is mostly empty: ${NNZ} non-zero weights of ${ci(VOCAB)} words is ${f2(SPARSE_SHARE * 100, 1)}% (assumed). That is what keeps the search cheap: an index keeps, for each word, the chunks that hold it, and a question reads only the lists of its own words. With ${ci(NB)} chunks spread evenly, a word's list has ${ci(POSTING)} entries, so two query words cost ${ci(QUERY_ADDS)} additions. Real vocabularies are skewed and common words have far longer lists, so treat that as a best case. The counting behind word search is worked in `}<LL to="lc-bm25">BM25</LL>{`.`}</p>
      </>
    ),
    stage: at(6, <SparseMovie />),
    takeaway: `Words only: score 0. With learned weights: 1.0 × .5 + .8 × .6 = ${d3(SC_EXP)}. A query reads ${ci(QUERY_ADDS)} list entries, not ${ci(NB)} chunks.`,
  },
  {
    title: 'Rewriting the question: multi-query and drafted answers',
    body: (
      <>
        <p className="lsn-definition"><b>Query expansion</b> searches with more than the question as typed: other wordings a model writes (multi-query), or a short drafted answer used as the search text (the idea behind the HyDE type of RAG).</p>
        <p><b>In plain words:</b> if one phrasing keeps missing, ask it four ways and keep everything any of them found.</p>
        <p>{`Say ${NREL} chunks answer the question (ids 1 to ${NREL}, assumed) and each search returns 3. The original question returns 1, 2 and 6: two relevant, recall 2 ÷ ${NREL} = .4. A first rewrite returns 2, 3, 7 and adds chunk 3. A second returns 1, 4, 6 and adds 4. The drafted answer, which reads more like a chunk than a question does, returns 3, 5, 8 and adds 5. After four searches all ${NREL} are in the pool: recall .4 became 1.`}</p>
        <p>{`Count what that cost. Four searches filled ${SLOTS} result slots but only ${UNION.length} chunks are different, so a reranker now has ${UNION.length} to read instead of 3. The pool holds ${UNION_REL.length} relevant of ${UNION.length}, ${d3(UNION_REL.length / UNION.length)}, a little below the original's 2 of 3 (${d3(2 / 3)}); and three model calls made the rewrites and the draft. A wrong draft can pull the search to the wrong topic. Merging the four ranked lists into one is the fusion rule of `}<LL to="lc-rag">the RAG lesson</LL>{`, and the other named variants are listed on the `}<L to="llms-genai/rag-types">types of RAG</L>{` page.`}</p>
      </>
    ),
    stage: at(7, <VariantMovie />),
    takeaway: `Recall ${d3(RUN_REL[0] / NREL)} -> 1 with 4 searches; the pool grew from 3 to ${UNION.length} chunks and 3 extra model calls.`,
  },
  {
    title: 'The cascade: retrieve, rerank, read',
    body: (
      <>
        <p>{`A real system chains the stages above: a cheap search over everything, a careful reranker over the shortlist, and the few chunks that fit the prompt. What to remember is that a later stage can only lose what an earlier stage let through, so the recalls multiply.`}</p>
        <p>{`Follow one relevant chunk (all rates assumed). Gate 1, the search, keeps 1,000 of ${ci(NB)} and holds the chunk with probability .90. Gate 2, a reranker keeping 20, holds it with ${nt(R2, 2)}. Gate 3, the prompt taking 5, holds it with ${nt(R3, 2)}. Overall: .90 × .90 × .85 = ${nt(c1.all, 4)}. The reranker made 1,000 passes at an assumed 0.5 ms, 500 ms.`}</p>
        <p>{`Division gives the budget. To end at .75 overall with gates 2 and 3 as they are, gate 1 must hold the chunk with .75 ÷ (.90 × .85) = ${d3(NEED_R1)}. The only lever there is a wider search: 2,000 candidates (assumed to lift gate 1 to .93) gives ${nt(c2.all, 4)} overall, still below .75, and doubles the reranker to ${ci(c2.ms)} ms. Width at the first stage is paid for by every later stage, and a better reranker cannot repair a gate 1 miss. The pairwise-scoring cost itself is in `}<LL to="lc-search-learning-to-rank">search and learning to rank</LL>{`; a grader that re-searches when the chunks look wrong, as in the corrective type of RAG, reopens gate 1 at the price of a second pass.`}</p>
      </>
    ),
    stage: at(8, <CascadeMovie />),
    takeaway: `.90 × .90 × .85 = ${nt(c1.all, 4)}; .75 overall needs gate 1 at ${d3(NEED_R1)}; 2,000 candidates reach ${nt(c2.all, 4)} for ${ci(c2.ms)} ms.`,
  },
  {
    title: 'A seeded experiment: recall against work',
    body: (
      <>
        <p>{`First by hand, on the twelve points. The true top 3 is ${pl(TRUTH)}. IVF with nprobe 1 returned ${pl(IVF_TINY[0].top)}: two in common, recall ${d3(IVF_TINY[0].rec)}, for ${IVF_TINY[0].work} distances. HNSW with ef 1 found ${HN_TINY[0].hit} of 3 for ${HN_TINY[0].work} distances; with ef 3, ${HN_TINY[1].hit} of 3 for ${HN_TINY[1].work}.`}</p>
        <p>{`Then I measured it. The world is ${ci(N_W)} points of ${DIM_W} numbers drawn around 20 cluster centres, ${NQ_W} questions per world, ${SEEDS} seeded worlds. Truth is the flat top ${TOPK_W}; recall@${TOPK_W} is the overlap divided by ${TOPK_W}; work is distances computed, with the centroid distances and the upper layers counted. IVF has ${NLIST_W} lists after 8 rounds of k-means; list sizes ranged from ${LIST_MIN} to ${LIST_MAX} points. HNSW has ${M_W} links a point and a build beam of 40. Both are plain implementations I wrote, with no tuning.`}</p>
        <p>{`For recall of at least .95, IVF first got there at nprobe ${NPROBES[i95]} with ${w1(IVF_W[i95].work)} distances and HNSW at ef ${EFS[h95]} with ${w1(HNSW_W[h95].work)}; the flat scan is ${ci(N_W)}. For at least .99, IVF needed nprobe ${NPROBES[i99]} and ${w1(IVF_W[i99].work)}, HNSW ef ${EFS[h99]} and ${w1(HNSW_W[h99].work)}. So here the graph computed fewer distances at both levels. I would not read that as "HNSW wins": the world is small and clustered, a distance count is not time (a graph walk jumps around memory), and a differently tuned IVF or a larger set could change the order. What does carry over is the shape: recall climbs fast and then flattens, and the last points of recall cost the most work.`}</p>
      </>
    ),
    stage: at(9, <ExpMovie />),
    takeaway: `At recall ≥ .95: flat ${ci(N_W)}, IVF ${w1(IVF_W[i95].work)}, HNSW ${w1(HNSW_W[h95].work)} distances; a toy world, so read the shape, not the winner.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why not scan every vector?</dt><dd>It is exact but costs chunks × numbers per question: {ci(FLAT_OPS)} multiply-adds for {ci(NB)} × {DB} (assumed), {f2(FLAT_SEC, 2)} s at a billion a second. An index trades some recall for far fewer distances.</dd></dl>
        <dl className="lsn-qa"><dt>How does IVF save work, and how can it miss?</dt><dd>It scans only the nprobe nearest lists. On the tiny set nprobe 1 cost {IVF_TINY[0].work} distances and missed p11, which sat in the second-nearest list; nprobe 2 cost {IVF_TINY[1].work} and found all three.</dd></dl>
        <dl className="lsn-qa"><dt>How does a graph index search?</dt><dd>Greedy steps to the closest link, layer by layer, then a beam of ef on the bottom. The walk used {GREEDY_WORK} distances against 12; a beam of 3 returned all three true neighbours for {HN_TINY[1].work}.</dd></dl>
        <dl className="lsn-qa"><dt>What does product quantisation give up?</dt><dd>Exactness. A chunk becomes ids ({CODE.join(', ')}, one byte), and its distance is read from a table: {PQ_D}, against {EXACT_D} for the original. At the assumed sizes 3,072 bytes become 96.</dd></dl>
        <dl className="lsn-qa"><dt>Why would late interaction beat one vector?</dt><dd>It matches token by token, so it preferred the document that had each wanted token (MaxSim {MAXSIM[0]} against {nt(MAXSIM[1], 2)}) where one pooled vector preferred the blurry one. It costs {f2(LATE_RATIO, 1)} times the bytes a chunk (assumed sizes).</dd></dl>
        <dl className="lsn-qa"><dt>What is learned sparse retrieval?</dt><dd>Word weights with a model adding related words. "cash back" scored 0 against the refund chunk by its own words and {d3(SC_EXP)} with the added words (weights assumed).</dd></dl>
        <dl className="lsn-qa"><dt>When does a reranker not help?</dt><dd>When the right chunk never reached it. Recalls multiply: .90 × .90 × .85 = {nt(c1.all, 4)}, and .75 overall needs {d3(NEED_R1)} at the first stage. Multi-query helped recall (.4 to 1) at the price of {UNION.length} chunks to rerank instead of 3.</dd></dl>
        <dl className="lsn-qa"><dt>What did the experiment show, and what did it not?</dt><dd>Both indexes reached recall .95 with a fraction of the {ci(N_W)} distances (IVF {w1(IVF_W[i95].work)}, HNSW {w1(HNSW_W[h95].work)}). It did not test a real library, real embeddings, or time. Related: <L to="llms-genai/retrieval-and-reranking-architectures">the page this lesson follows</L>, <L to="llms-genai/rag-types">types of RAG</L>, <LL to="lc-rag">RAG</LL>.</dd></dl>
      </>
    ),
    stage: at(10, <RunMovie />),
    takeaway: 'Flat, lists, graph, codes, token vectors, word weights, query variants, the cascade, and one measured comparison.',
  },
];

export default function LcRetrievalAndRerankingArchitectures({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS_} next={next} />;
}
void CDIST; void FLAT_ORDER;
