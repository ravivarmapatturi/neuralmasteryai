/**
 * The card rows of the retrieval-architectures story movies, as plain strings (so a script can check that none is longer than 70 characters).
 * Numbers: rraData.ts. First list of each step: the arithmetic on one concrete example. Second list: the general view.
 */
import {
  ADJ0, ADJ1, AFTER_L1, CAND, CB, CDIST, CENT, CODE, CODEBOOK_BYTES, DB, DIST, EDGES0, EXACT_D, EF_B, EFS, FLAT_BYTES, FLAT_MULTS, FLAT_OPS, FLAT_ORDER, FLAT_SEC, GREEDY_WORK,
  HN_TINY, HNSW_EXTRA, HNSW_LINKS, HNSW_W, IDX, IVF_OPS, IVF_TINY, IVF_VECS, IVF_W, LATE_DOC, LATE_RATIO, LATE_TOTAL, LIST_B, LIST_MAX, LIST_MIN, M_B, MAXSIM, NB, NEED_R1, NEED_TARGET,
  NLIST_B, NLIST_W, NNZ, NP, NPROBE_B, NPROBES, NQ_W, NREL, N_W, PM_B, PK_B, POOL, POSTING, PQ_BYTES, PQ_BYTES_B, PQ_D, PQ_RATIO_B, PQ_SCAN_B, PQ_TABLE_B, PQ_TABLE_MULTS, PTS, Q, QERR,
  QMEAN, QTOK, QUERY_ADDS, R2, R3, MS_PAIR, KEEP2, KEEP3, RUN_REL, SC_EXP, SC_OTHER, SEEDS, SINGLE_DOC, SLOTS, SPARSE_SHARE, SUBD_B, TABLE, TOK_B, TD_B, TB_B, TOPK_W, TRUTH, UNION,
  UNION_REL, UPPER, VARIANTS, VOCAB, WALK0, WALK1, XHAT, XHAT_D, XV, YV, CENT_BYTES, IDS_BYTES, CAND as CANDS, D1, D2, d3, ci, f2, gb, ms, nt, pl, pn, reach, sq, simM, maxs, mean2, EFC_W, M_W, M0_W, DIM_W,
  CL_W, ENTRY, TOP_NODES, GROUPS, relOf, sub,
} from './rraData';

void CANDS; void ADJ0; void ADJ1; void EDGES0; void PQ_BYTES; void SINGLE_DOC; void XHAT; void TOP_NODES; void GROUPS; void SLOTS; void PTS; void NP;
const xy = (p: number[]) => `(${p.map((v) => nt(v, 1)).join(', ')})`;
const n1 = (v: number) => nt(v, 3).replace(/^0\./, '.');
const n2 = (v: number) => v.toFixed(2).replace(/^0\./, '.');
const n4 = (v: number) => v.toFixed(4).replace(/^0\./, '.');
const xy3 = (p: number[]) => `(${p.map((v) => nt(v, 3)).join(', ')})`;
const bil = (v: number) => `${f2(v / 1e9, 2)} billion`;
const GB = (b: number) => `${f2(gb(b), 2)} GB`;

/* ================= 1. flat scan ================= */
const p3 = PTS[2], p1 = PTS[0];
export const r1h = [
  `12 chunk vectors in 2-D (assumed), question q = ${xy(Q)}, k = 3`,
  `p3 ${xy(p3)}: (${p3[0]}−${Q[0]})² + (${p3[1]}−${Q[1]})² = ${(p3[0] - Q[0]) ** 2} + ${(p3[1] - Q[1]) ** 2} = ${DIST[2]}`,
  `p1 ${xy(p1)}: (${p1[0]}−${Q[0]})² + (${p1[1]}−${Q[1]})² = ${(p1[0] - Q[0]) ** 2} + ${(p1[1] - Q[1]) ** 2} = ${DIST[0]}`,
  `all 12: ${DIST.join(', ')}`,
  `nearest three: ${FLAT_ORDER.slice(0, 3).map((i) => `${pn(i)} (${DIST[i]})`).join(', ')}`,
  `cost: 12 distances × 2 squares = ${FLAT_MULTS} multiplies, none skipped`,
  `${ci(NB)} × ${DB} numbers = ${bil(FLAT_OPS)} multiply-adds (assumed)`,
  `at ${ci(1e9)} a second (assumed): ${f2(FLAT_SEC, 2)} s for one question`,
  `memory: ${ci(NB)} × ${DB} × 4 bytes = ${GB(FLAT_BYTES)} (assumed)`,
];
export const r1g = [
  'a flat scan is exact: every index is judged against it',
  'cost grows with chunks × numbers per chunk, on every question',
  'an index gives up a little recall for far fewer distances',
  'recall@k = how many of the true top k the index returns',
  'IVF skips lists, HNSW skips by walking, PQ shrinks the vectors',
  'the table shows the same sum at three sizes',
];

/* ================= 2. IVF ================= */
export const r2h = [
  'three lists (assumed grouping): A p1-p4, B p5-p8, C p9-p12',
  `centroid = mean of its list: A (1+2+3+2)/4, (2+1+3+2)/4 = ${xy(CENT[0])}`,
  `B = ${xy(CENT[1])}, C = ${xy(CENT[2])}; q = ${xy(Q)} to each centroid:`,
  `A (${CENT[0][0] - Q[0]})² + (${CENT[0][1] - Q[1]})² = ${CDIST[0]}, B ${CDIST[1]}, C ${CDIST[2]}`,
  `nprobe 1: scan list A: 3 centroids + 4 points = ${IVF_TINY[0].work} (flat 12)`,
  `found ${pl(IVF_TINY[0].top)}: ${IVF_TINY[0].hit} of the true 3, recall ${n1(IVF_TINY[0].rec)}`,
  `p11 lives in list C, the second nearest centroid (${CDIST[2]})`,
  `nprobe 2: lists A and C: 3 + 8 = ${IVF_TINY[1].work}, recall ${IVF_TINY[1].hit}/3 = 1`,
  `nprobe 3 is a flat scan plus 3 centroids: ${IVF_TINY[2].work} distances`,
];
export const r2g = [
  'train once: k-means finds the centroids, each chunk joins a list',
  'ask: rank the centroids, scan only the nearest nprobe lists',
  'more nprobe: more recall, more work; all lists = a flat scan',
  `at scale (assumed): ${ci(NLIST_B)} lists, ${NPROBE_B} probes, ${ci(NB)} chunks`,
  `${ci(NLIST_B)} + ${NPROBE_B} × ${ci(LIST_B)} = ${ci(IVF_VECS)} vectors, ${ci(NB / IVF_VECS)}× fewer than flat`,
  `${ci(IVF_VECS)} × ${DB} = ${ci(IVF_OPS)} multiply-adds`,
  'the risk: the true neighbour sits in a list you skipped',
];

/* ================= 3. HNSW ================= */
const st1 = WALK1.steps[0], st0 = WALK0.steps[0];
const dd = (i: number) => `${pn(i)} ${DIST[i]}`;
export const r3h = [
  `graph (assumed): ${EDGES0.length} links among 12 points; top layer p4, p7, p11`,
  `start at the entry p7 ${xy(PTS[ENTRY])}: (${PTS[ENTRY][0]}−${Q[0]})² + (${PTS[ENTRY][1]}−${Q[1]})² = ${DIST[ENTRY]}`,
  `top-layer links: ${st1.seen.map(dd).join(', ')}`,
  `${pn(st1.to ?? 0)} is nearest (${DIST[st1.to ?? 0]} < ${DIST[ENTRY]}): move; no link is closer, stop`,
  `drop to the bottom layer at ${pn(WALK1.end)}: links ${st0.seen.map(pn).join(', ')}`,
  `${st0.seen.map(dd).join(', ')}: move to ${pn(st0.to ?? 0)}`,
  `${pn(WALK0.end)} links ${WALK0.steps[1].seen.map(pn).join(', ')}: ${dd(0)}; none under ${DIST[WALK0.end]}: stop`,
  `distances computed: ${AFTER_L1} on top + ${GREEDY_WORK - AFTER_L1} below = ${GREEDY_WORK} (flat 12)`,
  `beam ef = 3 keeps ${pl(HN_TINY[1].top)} with ${HN_TINY[1].work} distances`,
];
export const r3g = [
  'layers: a few long links on top, every chunk with short links below',
  'descend: greedy on each layer, its answer starts the layer below',
  'bottom layer: keep a beam of the ef best candidates',
  `ef 1 returned ${HN_TINY[0].hit} of 3 true; ef 3 returned ${HN_TINY[1].hit} of 3 (${HN_TINY[1].work} distances)`,
  'a greedy walk can stop at a local nearest; a wider beam escapes',
  `memory: 2 × ${M_B} ids × 4 bytes = ${HNSW_LINKS} bytes a chunk (assumed)`,
  'building the graph is the expensive part; queries are cheap',
];

/* ================= 4. product quantisation ================= */
const pieceDist = (m: number) => CB[m].map((c) => sq(sub(XV, m), c));
const tr = (m: number) => TABLE[m].join(' ');
export const r4h = [
  `chunk vector x (assumed): (${XV.slice(0, 2)} | ${XV.slice(2, 4)} | ${XV.slice(4, 6)} | ${XV.slice(6, 8)})`,
  'four pieces of 2 numbers; each piece has 4 codebook entries (assumed)',
  `piece 1 ${xy(sub(XV, 0))}: distances ${pieceDist(0).join(', ')} -> entry ${CODE[0]}`,
  `piece 2 ${xy(sub(XV, 1))}: distances ${pieceDist(1).join(', ')} -> entry ${CODE[1]}`,
  `piece 3 ${xy(sub(XV, 2))}: distances ${pieceDist(2).join(', ')} -> entry ${CODE[2]}`,
  `piece 4 ${xy(sub(XV, 3))}: distances ${pieceDist(3).join(', ')} -> entry ${CODE[3]}`,
  `stored: ${CODE.join(', ')} = 4 × 2 bits = 1 byte (x was 8 × 4 = 32)`,
  `rebuilt x̂ = (${XHAT.slice(0, 2)} | ${XHAT.slice(2, 4)} | ${XHAT.slice(4, 6)} | ${XHAT.slice(6, 8)}), squared error ${QERR}`,
  `query y (assumed) = (${YV.slice(0, 2)} | ${YV.slice(2, 4)} | ${YV.slice(4, 6)} | ${YV.slice(6, 8)}); table of 16 cells:`,
  `piece 1: ${tr(0)}   piece 2: ${tr(1)}`,
  `piece 3: ${tr(2)}   piece 4: ${tr(3)}`,
  `distance to x̂ = ${CODE.map((j, m) => TABLE[m][j]).join(' + ')} = ${PQ_D} (4 lookups, no multiply)`,
  `exact distance to x: ${EXACT_D}; to x̂: ${XHAT_D}`,
];
export const r4g = [
  'per chunk: 4 table lookups and 3 additions, no vector arithmetic',
  `table built once a question: 16 cells × 2 = ${PQ_TABLE_MULTS} multiplies`,
  `at scale (assumed): ${DB} = ${PM_B} pieces of ${SUBD_B}, ${PK_B} entries each`,
  `code = ${PQ_BYTES_B} bytes against ${ci(DB * 4)}: ${PQ_RATIO_B}× smaller`,
  `table = ${PM_B} × ${PK_B} × ${SUBD_B} = ${ci(PQ_TABLE_B)} multiply-adds, once`,
  `scan ${ci(NB)} codes: ${f2(PQ_SCAN_B / 1e6, 0)} M lookups, not ${bil(FLAT_OPS)} mult-adds`,
  'the price: distances are to a rebuilt vector, so near ranks can swap',
];

/* ================= 5. memory and time ================= */
const ix = (n: string) => IDX.find((x) => x.name === n)!;
export const r5h = [
  `flat: ${ci(NB)} × ${DB} × 4 bytes = ${GB(FLAT_BYTES)} (all sizes assumed)`,
  `HNSW links: 2 × ${M_B} × 4 = ${HNSW_LINKS} bytes a chunk; × ${ci(NB)} = ${GB(HNSW_EXTRA)}`,
  `upper layers add about ${GB(UPPER)}; HNSW total ${GB(ix('HNSW').bytes)}`,
  `IVF: centroids ${ci(NLIST_B)} × ${DB} × 4 = ${f2(CENT_BYTES / 1e6, 1)} MB; ids ${f2(IDS_BYTES / 1e6, 0)} MB`,
  `PQ: ${ci(NB)} × ${PQ_BYTES_B} bytes = ${GB(NB * PQ_BYTES_B)}; codebooks ${f2(CODEBOOK_BYTES / 1e6, 2)} MB`,
  `time at ${ci(1e9)} operations a second: flat ${ms(ix('flat').sec)}`,
  `IVF: ${ci(IVF_VECS)} × ${DB} = ${f2(IVF_OPS / 1e6, 1)} M operations = ${ms(ix('IVF flat').sec)}`,
  `HNSW: about ${ci(EF_B)} distances (assumed) × ${DB} = ${ms(ix('HNSW').sec)}`,
];
export const r5g = [
  ...IDX.map((x) => `${x.name}: ${GB(x.bytes)}, ${ms(x.sec)}`),
  'time counts arithmetic only; real speed also depends on memory',
  'HNSW has the least arithmetic but is the biggest to hold',
  'PQ cuts memory 32×; IVF cuts arithmetic; the pair does both',
];

/* ================= 6. late interaction ================= */
const sA = simM(D1), mA = maxs(D1), mB = maxs(D2), mqA = mean2(D1), mqB = mean2(D2);
const lst = (a: number[]) => a.map((v) => nt(v, 2)).join(', ');
export const r6h = [
  `query tokens (assumed): ${QTOK.map(xy).join(' ')}`,
  `doc A tokens: ${D1.map(xy).join(' ')}`,
  `doc B tokens: ${D2.map(xy).join(' ')}`,
  `q1 against A: ${lst(sA[0])} -> max ${nt(mA[0], 2)}`,
  `q2 against A: ${lst(sA[1])} -> max ${nt(mA[1], 2)}`,
  `q3 against A: ${lst(sA[2])} -> max ${nt(mA[2], 2)}`,
  `MaxSim(A) = ${mA.map((v) => nt(v, 2)).join(' + ')} = ${nt(MAXSIM[0], 2)}`,
  `doc B: maxes ${lst(mB)} -> MaxSim(B) = ${nt(MAXSIM[1], 2)}`,
  `one vector each: mean query ${xy3(QMEAN)}`,
  `mean A ${xy3(mqA)} -> ${n1(POOL[0])}; mean B ${xy3(mqB)} -> ${n1(POOL[1])}`,
  `pooled picks B (${n1(POOL[1])} > ${n1(POOL[0])}); MaxSim picks A (${nt(MAXSIM[0], 2)} > ${nt(MAXSIM[1], 2)})`,
];
export const r6g = [
  'for each query token take its best match in the doc, then add',
  'a pooled vector blurs the doc into its average; MaxSim does not',
  `storage (assumed): ${TOK_B} tokens × ${TD_B} numbers × ${TB_B} bytes = ${ci(LATE_DOC)} bytes`,
  `a single ${DB} × 4 vector is ${ci(DB * 4)} bytes: ${f2(LATE_RATIO, 1)}× more a chunk`,
  `${ci(NB)} chunks: ${f2(LATE_TOTAL / 1e9, 0)} GB of token vectors against ${f2(FLAT_BYTES / 1e9, 2)} GB`,
  'so it often reranks a shortlist, or its vectors are compressed',
  'scoring reads a doc\'s token vectors, not one stored vector',
];

/* ================= 7. learned sparse ================= */
export const r7h = [
  'query "cash back", weights (assumed): cash 1.0, back .8',
  'chunk c2 by its words (assumed weights): refund 1.4, hours .9,',
  '   ride .6, ask .3. Shared with the query: none, score 0',
  'expansion adds (assumed): cash .5, money .7, back .6, return .4',
  `score = 1.0 × .5 + .8 × .6 = ${n1(SC_EXP)}`,
  'another chunk, "bike locked back at a station": back .5',
  `its score = .8 × .5 = ${n1(SC_OTHER)}, no cash term`,
  `ranking: c2 ${n1(SC_EXP)}, locked-back chunk ${n1(SC_OTHER)}, the rest 0`,
];
export const r7g = [
  `a sparse vector: one weight for each of ${ci(VOCAB)} words`,
  `almost all zero: ${NNZ} of ${ci(VOCAB)} = ${f2(SPARSE_SHARE * 100, 1)}% non-zero (assumed)`,
  'a model learns the weights and adds related words to the chunk',
  'index: for each word, the chunks holding it and their weight',
  'a query reads only the lists of its own words',
  `${ci(NB)} chunks: average list ${ci(POSTING)} (even spread, assumed)`,
  `2 query words: ${ci(QUERY_ADDS)} additions, not ${bil(FLAT_OPS)}`,
  'real lists are skewed: common words have far longer ones',
];

/* ================= 8. query variants ================= */
const ids = (a: number[]) => a.join(', ');
export const r8h = [
  `${NREL} chunks answer the question (ids 1-${NREL}); each search returns 3`,
  `original: ${ids(VARIANTS[0].ids)}; relevant ${ids(relOf(VARIANTS[0].ids))}: ${RUN_REL[0]} of ${NREL} = ${n1(RUN_REL[0] / NREL)}`,
  `rewrite A: ${ids(VARIANTS[1].ids)}; adds 3: ${RUN_REL[1]} of ${NREL}`,
  `rewrite B: ${ids(VARIANTS[2].ids)}; adds 4: ${RUN_REL[2]} of ${NREL}`,
  `drafted answer: ${ids(VARIANTS[3].ids)}; adds 5: ${RUN_REL[3]} of ${NREL} = 1`,
  `12 result slots; ${UNION.length} different chunks after removing repeats`,
  `pool: ${UNION_REL.length} relevant of ${UNION.length} = ${n1(UNION_REL.length / UNION.length)} (original 2 of 3 = ${n1(2 / 3)})`,
  `cost: 4 searches, ${UNION.length} chunks to rerank, 3 extra model calls`,
];
export const r8g = [
  'rewrite: ask a model for other wordings of the question',
  'multi-query: search every wording, merge, drop repeats',
  'drafted answer: search with a made-up answer that reads like a chunk',
  'a wrong draft pulls the search towards the wrong topic',
  'gain: recall goes up; price: calls, searches, a longer pool',
  'merging the lists by rank is the fusion step of the RAG lesson',
];

/* ================= 9. cascade ================= */
const c1000 = CAND[1], c2000 = CAND[2];
export const r9h = [
  'one relevant chunk must pass three gates (all assumed)',
  `gate 1: search keeps 1,000 of ${ci(NB)}, holds it with ${n2(c1000.r1)}`,
  `gate 2: rerank keeps ${KEEP2} of 1,000, holds it with ${n2(R2)}`,
  `gate 3: the prompt takes ${KEEP3} of ${KEEP2}, holds it with ${n2(R3)}`,
  `all three: ${n2(c1000.r1)} × ${n2(R2)} × ${n2(R3)} = ${n4(c1000.all)}`,
  `reranker passes: 1,000 × ${MS_PAIR} ms = ${c1000.ms} ms (assumed)`,
  `to reach ${n2(NEED_TARGET)} overall: ${n2(NEED_TARGET)} ÷ (${n2(R2)} × ${n2(R3)}) = ${n1(NEED_R1)} at gate 1`,
  `widen to 2,000: ${n2(c2000.r1)} -> ${n4(c2000.all)} overall, ${ci(c2000.ms)} ms`,
];
export const r9g = [
  'a later stage can only lose what an earlier stage let through',
  ...CAND.map((c) => `${ci(c.n)} candidates: gate 1 ${n2(c.r1)}, overall ${n1(c.all)}, ${ci(c.ms)} ms`),
  'the reranker is the spend; search recall is the ceiling',
  'a grader that re-searches when chunks miss reopens gate 1',
];

/* ================= 10. the experiment ================= */
const ivfRow = (j: number) => `nprobe ${NPROBES[j]}: recall ${n1(IVF_W[j].rec)} ± ${n1(IVF_W[j].sd)}, work ${f2(IVF_W[j].work, 1)}`;
const hnRow = (j: number) => `ef ${EFS[j]}: recall ${n1(HNSW_W[j].rec)} ± ${n1(HNSW_W[j].sd)}, work ${f2(HNSW_W[j].work, 1)}`;
export const r10h = [
  `tiny set, true 3: ${pl(TRUTH)}; nprobe 1 returned ${pl(IVF_TINY[0].top)}`,
  `overlap ${IVF_TINY[0].hit} of 3: recall ${n1(IVF_TINY[0].rec)}, work ${IVF_TINY[0].work} (flat 12)`,
  `HNSW ef 1: ${HN_TINY[0].hit} of 3 for ${HN_TINY[0].work}; ef 3: ${HN_TINY[1].hit} of 3 for ${HN_TINY[1].work}`,
  `now ${ci(N_W)} points, ${DIM_W} numbers each, ${CL_W} clusters, ${NQ_W} questions`,
  `${SEEDS} seeded worlds; truth = the flat top ${TOPK_W}; recall@${TOPK_W} = overlap ÷ ${TOPK_W}`,
  'work = distances computed (centroids and upper layers included)',
  `flat scan: recall 1 by definition, work ${ci(N_W)}`,
];
const r95i = reach(IVF_W, 0.95), r95h = reach(HNSW_W, 0.95), r99i = reach(IVF_W, 0.99), r99h = reach(HNSW_W, 0.99);
export const r10i = [
  `IVF: ${NLIST_W} lists, 8 rounds of k-means, ${ci(N_W)} points`,
  `list sizes across the worlds: ${LIST_MIN} to ${LIST_MAX} points`,
  ivfRow(0), ivfRow(2), ivfRow(4), ivfRow(6),
  `nprobe ${NPROBES[7]}: recall ${n1(IVF_W[7].rec)}, work ${ci(IVF_W[7].work)} (flat + ${NLIST_W})`,
  `first nprobe with recall ≥ .95: ${NPROBES[r95i]} (work ${f2(IVF_W[r95i].work, 1)})`,
];
export const r10n = [
  `HNSW: ${M_W} links a point, ${M0_W} on the bottom layer, build beam ${EFC_W}`,
  hnRow(0), hnRow(2), hnRow(4), hnRow(5), hnRow(7),
  `first ef with recall ≥ .95: ${EFS[r95h]} (work ${f2(HNSW_W[r95h].work, 1)})`,
  `first ef with recall ≥ .99: ${EFS[r99h]} (work ${f2(HNSW_W[r99h].work, 1)})`,
];
const cmp = (a: number, b: number) => (a < b ? 'fewer' : 'more');
export const r10f = [
  `recall ≥ .95: flat ${ci(N_W)}, IVF ${f2(IVF_W[r95i].work, 0)}, HNSW ${f2(HNSW_W[r95h].work, 0)} distances`,
  `recall ≥ .99: flat ${ci(N_W)}, IVF ${f2(IVF_W[r99i].work, 0)}, HNSW ${f2(HNSW_W[r99h].work, 0)} distances`,
  cmp(HNSW_W[r95h].work, IVF_W[r95i].work) === cmp(HNSW_W[r99h].work, IVF_W[r99i].work) ? `HNSW computed ${cmp(HNSW_W[r95h].work, IVF_W[r95i].work)} distances than IVF at both levels` : `HNSW computed ${cmp(HNSW_W[r95h].work, IVF_W[r95i].work)} than IVF at .95, ${cmp(HNSW_W[r99h].work, IVF_W[r99i].work)} at .99`,
  'a distance count is not time: a graph walk jumps around memory',
  `small and friendly: ${ci(N_W)} points, ${CL_W} clean clusters, one data shape`,
  'my HNSW and IVF are plain, untuned: not a ranking of real libraries',
];
export const r11 = [
  `flat: 12 distances, ${FLAT_MULTS} multiplies, exact ${pl(TRUTH)}`,
  `IVF: nprobe 1 = ${IVF_TINY[0].work} distances, ${IVF_TINY[0].hit}/3; nprobe 2 = ${IVF_TINY[1].work}, ${IVF_TINY[1].hit}/3`,
  `HNSW: greedy ${GREEDY_WORK} distances; beam 3: ${HN_TINY[1].work}, ${HN_TINY[1].hit}/3`,
  `PQ: codes ${CODE.join(', ')} = 1 byte; distance ${PQ_D} by 4 lookups`,
  `MaxSim A ${nt(MAXSIM[0], 2)} against B ${nt(MAXSIM[1], 2)}; pooled said B`,
  `variants: recall ${n1(RUN_REL[0] / NREL)} -> 1; cascade overall ${n4(c1000.all)}`,
  `measured: recall ≥ .95 at ${f2(IVF_W[r95i].work, 0)} (IVF), ${f2(HNSW_W[r95h].work, 0)} (HNSW)`,
];
void CDIST; void d3; void FLAT_SEC; void CAND; void PQ_BYTES_B; void CB;
