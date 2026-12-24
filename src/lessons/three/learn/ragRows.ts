/**
 * The card rows of the RAG story movies, as plain strings (so a script can check that none is longer than 70 characters).
 * Numbers: ragData.ts. First list of each step: the arithmetic on one concrete example. Second list: the general view.
 */
import {
  ANS_BAD, ANS_GOOD, ANSWER_SPAN, ARRIVE, AFTER, AVGLEN, BM, BM_ORDER, BM_RANK, BUDGET, CAND, CH, COS, CORPUS_N, CUT_LEFT, CUT_RIGHT, DAYS, DENSE_ORDER, DENSE_RANK, DF, DOC_WORDS, DOCLEN, D1_N, D1_WORDS,
  EDGE_ORDER, EK, EV, EV_MEAN, FAITH_BAD, FAITH_GOOD, FIX, HEAD, HOURS_GAP, HOURS_NEW, HOURS_OLD, IDF, INSTR_N, IN_CTX, KEEP, KS, KEPT, LENS, MISS_COS, MISS_Q, MISS_VEC, NDOC, NFACT, NQ, OVER, OVL, PACK,
  PROMPT_N, QN, C2N, Q_N, Q_VEC, QT, RERANK, RESERVE, RK, RRF, RRF_ORDER, RRF_RANK, SEEDS, SPAN_AT, SPAN_N, SPAN_SHARE, STRATS, TERM, TF, TOPK, USED, WINDOW, K1, B,
  bmScores, cfg, ci, f2, f3, intactShare, nt, pc, supported, wc, DOT, FACT_N,
} from './ragData';

const d3 = (x: number) => f3(x).replace(/^0\./, '.');
const d5 = (x: number) => f2(x, 5).replace(/^0\./, '.');
const cn = (i: number) => `c${i + 1}`;
const list = (a: number[]) => a.map(cn).join(', ');
const v3 = (v: number[]) => `(${v.map((x) => nt(x, 2)).join(', ')})`;
const sc = (c: number) => CH[c].id.replace('c', '');
void sc;

/* ================= 1. the question ================= */
export const r1h = [
  `three pages: ${DOC_WORDS.join(' + ')} = ${CORPUS_N} words (1 word = 1 token)`,
  `question: ${Q_N} words, asks for a number of hours`,
  `the answer is one sentence of ${SPAN_N} words (the refund rule)`,
  `${SPAN_N} ÷ ${CORPUS_N} = ${pc(SPAN_SHARE, 1)} of all the text holds the answer`,
  `paste everything: ${CORPUS_N} + ${Q_N} = ${CORPUS_N + Q_N} tokens, fine for three pages`,
  `1,000,000 pages × 1,000 words = ${ci(1e9)} tokens (assumed): no`,
  'so search first, then paste only the few sentences that matter',
];
export const r1g = [
  'once, offline: split the pages, embed each piece, store them',
  'per question: search, fuse the lists, rerank the best few',
  'then: pack them into the prompt, answer, check the answer',
  'a weak search cannot be fixed by a stronger model after it',
  'this lesson: one question through every stage, with numbers',
  'the deep dives sit in their own lessons: links in the text',
];

/* ================= 2. chunking ================= */
const [F36, FO, FH] = STRATS;
export const r2h = [
  `page 1: ${D1_WORDS.join(' + ')} = ${D1_N} words in three sections`,
  `the answer sentence is words ${SPAN_AT + 1} to ${SPAN_AT + SPAN_N}`,
  `fixed ${FIX}: words 1-${FIX}, ${FIX + 1}-${2 * FIX}, ${2 * FIX + 1}-${D1_N}: ${F36.n} chunks`,
  `cut after word ${FIX}: "...${CUT_LEFT}" | "${CUT_RIGHT}..."`,
  `chunks holding all ${SPAN_N} words of the sentence: ${F36.chunks.filter((c) => c.text.includes(ANSWER_SPAN)).length}`,
  `overlap ${OVL}: a new chunk every ${FIX - OVL} words: ${FO.n} chunks, ${FO.stored} words stored`,
  `chunk 2 (words ${FO.chunks[1].from + 1}-${FO.chunks[1].to}) holds the sentence; +${FO.stored - F36.stored} words`,
  `by heading: ${FH.sizes.join(', ')} words, sentence whole, no repeats`,
];
export const r2g = [
  'fixed size: simple, but it can cut a sentence in two',
  `overlap: repeats border text (${FO.stored} stored against ${F36.stored})`,
  `by heading: whole sections, uneven sizes (${Math.min(...FH.sizes)} to ${Math.max(...FH.sizes)} words here)`,
  `add a header: "${HEAD(CH[1], 0)}" is ${wc(HEAD(CH[1], 0))} more words a chunk`,
  'real pages: also cap the size, split a long section again',
  'size is a trade: small is precise, big keeps context (step 12)',
];

/* ================= 3. vector search ================= */
const q = Q_VEC, c2 = CH[1].vec;
export const r3h = [
  `assumed vectors: question ${v3(q)}, chunk 2 ${v3(c2)}`,
  `dot: ${nt(q[0], 2)}×${nt(c2[0], 2)} + ${nt(q[1], 2)}×${nt(c2[1], 2)} + ${nt(q[2], 2)}×${nt(c2[2], 2)} = ${d3(DOT(q, c2))}`,
  `question length: √(.49 + .49 + .01) = ${d3(QN)}`,
  `chunk 2 length: √(.9025 + .04 + .01) = ${d3(C2N)}`,
  `cosine = ${d3(DOT(q, c2))} ÷ (${d3(QN)} × ${d3(C2N)}) = ${d3(COS[1])}`,
  `same for the other five: ${COS.map((c, i) => (i === 1 ? null : d3(c))).filter(Boolean).join(', ')}`,
  `ranked: ${list(DENSE_ORDER)}; top ${TOPK} are ${list(DENSE_ORDER.slice(0, TOPK))}`,
];
export const r3g = [
  `cosines: ${COS.map((c, i) => `c${i + 1} ${d3(c)}`).join(', ')}`,
  `top ${TOPK}: ${list(DENSE_ORDER.slice(0, TOPK))}; c2 is rank ${DENSE_RANK[1]}, so it is missed`,
  `k = 3 would catch it, for ${wc(CH[1].text)} more words in the prompt`,
  'the old page looks as relevant as the new one to this index',
  'a real index finds the nearest vectors without scanning them all',
  'the vectors come from a trained model: see the embedding lessons',
];

/* ================= 4. keyword search ================= */
const hi = 1, t0 = 0;
const lf = (i: number) => 1 - B + (B * LENS[i]) / AVGLEN;
export const r4h = [
  `drop filler words (assumed list): keep ${QT.join(', ')}`,
  `chunks containing each: ${QT.map((t, i) => `${t} ${DF[i]}`).join(', ')} of 6`,
  `idf = ln(1 + (6 − n + .5) ÷ (n + .5)): hours ${d3(IDF[0])}, ride ${d3(IDF[3])}`,
  `chunk 2: ${QT.map((t, i) => `${t} ×${TF[i][1]}`).join(', ')}; ${LENS[1]} words, average ${f2(AVGLEN, 1)}`,
  `length factor: ${nt(1 - B, 2)} + ${nt(B, 2)} × ${LENS[1]} ÷ ${f2(AVGLEN, 2)} = ${d3(lf(1))}`,
  `hours: ${d3(IDF[t0])} × ${TF[t0][hi]}×${nt(K1 + 1, 1)} ÷ (${TF[t0][hi]} + ${nt(K1, 1)}×${d3(lf(1))}) = ${d3(TERM[t0][hi])}`,
  `add all four words: chunk 2 scores ${d3(BM[1])}`,
  `all six: ${BM.map((b, i) => `c${i + 1} ${d3(b)}`).join(', ')}`,
];
export const r4g = [
  `keyword order: ${list(BM_ORDER)}`,
  `meaning order: ${list(DENSE_ORDER)}`,
  `c2 is rank ${DENSE_RANK[1]} by meaning, rank ${BM_RANK[1]} by words: "hours" matched twice`,
  'c6 never says "hours" (it says "days"), so it falls behind c2',
  'a question in other words scores 0 everywhere: see step 10',
  'the formula and its two knobs are worked in the BM25 lesson',
];

/* ================= 5. fusion ================= */
const rr = (r: number) => 1 / (RK + r);
export const r5h = [
  'a cosine and a keyword score use different scales: use ranks',
  `rule: add 1 ÷ (${RK} + rank) over the lists a chunk appears in`,
  `c2: dense ${DENSE_RANK[1]}, words ${BM_RANK[1]}: 1÷${RK + DENSE_RANK[1]} + 1÷${RK + BM_RANK[1]} = ${d5(rr(DENSE_RANK[1]))} + ${d5(rr(BM_RANK[1]))} = ${d5(RRF[1])}`,
  `c6: dense ${DENSE_RANK[5]}, words ${BM_RANK[5]}: ${d5(rr(DENSE_RANK[5]))} + ${d5(rr(BM_RANK[5]))} = ${d5(RRF[5])}`,
  `c1: dense ${DENSE_RANK[0]}, words ${BM_RANK[0]}: ${d5(rr(DENSE_RANK[0]))} + ${d5(rr(BM_RANK[0]))} = ${d5(RRF[0])}`,
  `fused order: ${list(RRF_ORDER)}`,
  `top ${TOPK} now holds c2; the dense list alone had missed it`,
];
export const r5g = [
  `rank 1 gives ${d5(rr(1))}, rank 10 gives ${d5(rr(10))}: a gentle slope`,
  `two 10th places (${d5(2 * rr(10))}) beat one 1st place (${d5(rr(1))})`,
  'so a chunk both lists like beats a chunk only one list loves',
  `the ${RK} keeps a single first place from running away (a usual default)`,
  'any number of lists fuse the same way, e.g. rephrased questions',
  'it only orders: it cannot tell a current page from an old one',
];

/* ================= 6. reranking ================= */
export const r6h = [
  `fusion gave ${OVER} candidates for ${KEEP} places: ${list(CAND)}`,
  'the reranker reads question + chunk together, one pair at a time',
  `scores (assumed): ${AFTER.map((c) => `${CH[c].id} ${nt(RERANK[CH[c].id], 2)}`).join(', ')}`,
  `new order: ${list(AFTER)}; keep the best ${KEEP}: ${list(KEPT)}`,
  `c2 moves from place ${CAND.indexOf(1) + 1} to 1: it says "48 hours"`,
  `${CH[CAND[CAND.length - 1]].id} (${CH[CAND[CAND.length - 1]].head.toLowerCase()}) is cut: it scores ${nt(RERANK[CH[CAND[CAND.length - 1]].id], 2)}`,
  `passes used: ${OVER} (one per candidate), not 6`,
];
export const r6g = [
  `${OVER} candidates = ${OVER} model passes; 1,000,000 chunks = 1,000,000`,
  'so cheap search finds candidates and the reranker orders them',
  'pull 3 to 5 times more candidates than you will keep',
  'it can only reorder what it is given: a missed chunk stays missed',
  'bi-encoder against cross-encoder cost: see the ranking lesson',
  'the scores here are assumed: no real reranker was run',
];

/* ================= 7. the token budget ================= */
const cost = PACK.map((p) => p.cost);
export const r7h = [
  `window ${WINDOW} tokens (assumed small, to see the squeeze)`,
  `instruction ${INSTR_N} + question ${Q_N} + answer reserve ${RESERVE} = ${INSTR_N + Q_N + RESERVE}`,
  `left for sources: ${WINDOW} − ${INSTR_N + Q_N + RESERVE} = ${BUDGET}`,
  `c2 with header: ${wc(HEAD(CH[PACK[0].c], 0))} + ${wc(CH[PACK[0].c].text)} = ${cost[0]} → fits, used ${PACK[0].used}`,
  `c6 with header: ${wc(HEAD(CH[PACK[1].c], 1))} + ${wc(CH[PACK[1].c].text)} = ${cost[1]} → ${PACK[0].used} + ${cost[1]} = ${PACK[1].used} fits`,
  `c1 with header: ${cost[2]} → ${PACK[1].used} + ${cost[2]} = ${PACK[1].used + cost[2]} > ${BUDGET}: left out`,
  `context: ${list(IN_CTX)}; ${USED} of ${BUDGET} used, ${BUDGET - USED} spare`,
];
const allCost = sum6();
function sum6() { return CH.reduce((s, c, i) => s + wc(HEAD(c, i)) + wc(c.text), 0); }
export const r7g = [
  'greedy: take chunks in rerank order, skip one that does not fit',
  'keep trying later chunks: a smaller one may still fit',
  `all six chunks would cost ${allCost}; the pack costs ${USED}`,
  `prompt = ${INSTR_N} + ${USED} + ${Q_N} = ${PROMPT_N} tokens, ${WINDOW - PROMPT_N} left`,
  'a bigger window raises the budget, not the quality of the chunks',
  'every token sent is paid for, on every question',
];

/* ================= 8. the prompt and its citations ================= */
const h1 = HEAD(CH[IN_CTX[0]], 0), h2 = HEAD(CH[IN_CTX[1]], 1);
export const r8h = [
  `instruction: ${INSTR_N} words; it asks for a [n] after each claim`,
  `${h1} ${CH[IN_CTX[0]].text.split(' ').slice(0, 4).join(' ')}...`,
  `${h2} ${CH[IN_CTX[1]].text.split(' ').slice(0, 4).join(' ')}...`,
  `question: ${Q_N} words`,
  `prompt: ${INSTR_N} + ${USED} + ${Q_N} = ${PROMPT_N} tokens, ${WINDOW - PROMPT_N} left`,
  `answer: ${ANS_GOOD.length} claims, tagged [1], [1], [2]`,
  'a reader can open the page behind each [n]',
];
export const r8g = [
  'the [n] is the chunk slot in this prompt: keep a slot-to-page map',
  'the header carries page title, section and year into the prompt',
  'if no source says it, the instruction lets the model say so',
  'a citation shows where a claim came from, not that it is true',
  'that is the next step: check each claim against its source',
];

/* ================= 9. grounding ================= */
export const r9h = [
  `draft answer: ${ANS_BAD.length} claims, each tagged with a source`,
  ...ANS_BAD.map((c, i) => `claim ${i + 1} "${c.phrase.length > 38 ? c.phrase.slice(0, 36) + '..' : c.phrase}": ${supported(c) ? 'in [1]' : 'in no source'} ${supported(c) ? '✓' : '✗'}`),
  `faithfulness = supported ÷ claims = ${ANS_BAD.filter(supported).length} ÷ ${ANS_BAD.length} = ${d3(FAITH_BAD)}`,
  'fix: drop claim 4 or say "not stated", then check again',
];
export const r9g = [
  'faithful: every claim is in the sources',
  `the good answer scores ${f2(FAITH_GOOD, 0)} (its claim on 7 days is in [2])`,
  '"within 7 days [1]" can be faithful to an old page and still wrong',
  'so faithfulness and correctness are two separate checks',
  'here a phrase match; real checkers use a judge model, with errors',
  'answer relevance is a third check: did it address the question',
];

/* ================= 10. failure modes ================= */
const mb = bmScores(MISS_Q);
const mtop = mb.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 3).map((x) => x[1]);
export const r10a = [
  `new question: "${MISS_Q}"`,
  'words it shares with chunk 2 (the refund rule): none',
  `keyword scores: ${mtop.map((i) => `c${i + 1} ${d3(mb[i])}`).join(', ')}, c2 ${d3(mb[1])}`,
  `keyword top 3: ${list(mtop)}; the refund rule is not there`,
  `dense (assumed ${v3(MISS_VEC)}): c2 ${d3(MISS_COS[1])} is the top cosine`,
  'fusion keeps c2 in the list; keywords alone would lose it',
  'context recall for this question: 0 ÷ 1 = 0',
];
export const r10b = [
  `five chunks arrive in this order (assumed): ${ARRIVE.join(', ')}`,
  `the needed chunk, c2, sits at slot ${ARRIVE.indexOf('c2') + 1} of ${ARRIVE.length}: the middle`,
  'long prompts are often read best at the start and the end',
  `reranker scores: ${[...ARRIVE].sort((a, b) => RERANK[b] - RERANK[a]).map((c) => `${c} ${nt(RERANK[c], 2)}`).join(', ')}`,
  'edge order: best first, second best last, weakest in the middle',
  `new order: ${EDGE_ORDER.join(', ')}: c2 is slot 1`,
  'cheap to change; whether it helps is something to test',
];
export const r10c = [
  `c2 (${CH[1].doc}, ${CH[1].year}): refund within ${HOURS_NEW} hours`,
  `c6 (${CH[5].doc}, ${CH[5].year}): within ${DAYS} days`,
  `${DAYS} days × 24 = ${HOURS_OLD} hours; ${HOURS_OLD} − ${HOURS_NEW} = ${HOURS_GAP} hours apart`,
  'both are faithful to their own page; only one is true today',
  `the header says so: "${CH[5].doc}" and ${CH[5].year}`,
  `answer from the newest (${CH[1].year} over ${CH[5].year}), mention the old`,
  'better: drop replaced pages from the index when you build it',
];

/* ================= 11. evaluation ================= */
const e6 = EV[5], e5 = EV[4];
export const r11h = [
  `question 6 needs 2 chunks: ${e6.gold.join(' and ')} (range, charging)`,
  `top ${EK} by keywords: ${e6.top.join(', ')}`,
  `relevant among them: ${e6.rel} (${e6.gold.join(', ')})`,
  `context precision = ${e6.rel} ÷ ${EK} = ${d3(e6.prec)}`,
  `context recall = ${e6.rel} ÷ ${e6.gold.length} = ${f2(e6.rec, 0)}`,
  `answer: ${e6.claims} claims, ${e6.ok} supported: faithfulness ${f2(e6.faith, 0)}`,
  `a reader checks the answer (assumed): ${e6.correct ? 'correct' : 'wrong'}`,
];
export const r11g = [
  `means over 6: precision ${d3(EV_MEAN.prec)}, recall ${d3(EV_MEAN.rec)}`,
  `faithfulness ${d3(EV_MEAN.faith)}, correct ${f2(EV_MEAN.cor * 6, 0)} of 6`,
  `question 5: recall ${f2(e5.rec, 0)}; no answer can be right, and it made one up`,
  'question 2: recall 1, faithful 1, wrong: it used 48 hours from c2',
  `with k = ${EK} and one relevant chunk, precision cannot pass ${d3(1 / EK)}`,
  'six questions are a demo: a real set is far larger and varied',
];

/* ================= 12. the sweep ================= */
const g = (s: number, o: number, kj: number) => cfg(s, o).recall[kj].m;
const kLast = KS.length - 1;
export const r12h = [
  `toy world: ${NDOC} pages of ${DOCLEN} words, ${NFACT} facts a page, ${FACT_N} words each`,
  'sentences are 8 or 12 words: every start is a multiple of 4',
  'chunk size 16 starts at 0, 4, 8, 12; a fact fits for 0, 4, 8 only',
  `fits: 3 of 4 = ${pc(intactShare(16), 1)} is a ceiling at any k`,
  `size 32: starts 0, 4, ..., 28; fits for 0 to 24: 7 of 8 = ${pc(intactShare(32), 1)}`,
  `size 64: 15 of 16 = ${pc(intactShare(64), 1)}; size 128: 31 of 32 = ${pc(intactShare(128), 1)}`,
  'overlap lets two chunks cover each cut, so the ceiling lifts',
  `now measure: ${SEEDS} seeded worlds, ${NQ} questions each, real BM25`,
];
export const r12g = [
  `no overlap, k = ${KS[kLast]}: size 16 ${d3(g(16, 0, kLast))}, 32 ${d3(g(32, 0, kLast))}, 64 ${d3(g(64, 0, kLast))}, 128 ${d3(g(128, 0, kLast))}`,
  `each is within ${d3(Math.max(...[16, 32, 64, 128].map((z) => Math.abs(g(z, 0, kLast) - intactShare(z)))))} of its ceiling: more chunks cannot fix a cut fact`,
  `a whole page (240): ${d3(g(240, 0, 0))} at k = 1, ${f2(g(240, 0, 3), 3)} at k = 5`,
  'it is weaker at k = 1; I did not test why',
  `overlap 25%, size 32: ${d3(g(32, 8, 0))} at k = 1, ${d3(g(32, 8, 1))} at k = 2`,
  `spread across worlds at k = 1: ± ${d3(cfg(32, 0).recall[0].sd)} (size 32)`,
];
const T = (s: number, _o: number) => 2 * s;
export const r12c = [
  `words sent = k × chunk size; at k = 2, a whole page is ${T(240, 0)}`,
  `size 240, k = 2: ${T(240, 0)} words, recall ${d3(g(240, 0, 1))}`,
  `size 128, k = 2: ${T(128, 0)} words, recall ${d3(g(128, 0, 1))}`,
  `size 32 + overlap 8, k = 2: ${T(32, 8)} words, recall ${d3(g(32, 8, 1))}`,
  `similar recall for ${f2(T(240, 0) / T(32, 8), 1)} times fewer words in the prompt`,
  'but 32 words may be too little to answer from, whatever the recall',
  'this toy matches words only: no paraphrase, dense search or reranker',
  'it shows the cut-fact ceiling and what overlap buys, not the best size',
];

/* ================= 13. the whole run ================= */
export const r13 = [
  `chunks: by heading, ${CH.length} chunks with headers`,
  `dense top ${TOPK}: ${list(DENSE_ORDER.slice(0, TOPK))}; keyword top ${TOPK}: ${list(BM_ORDER.slice(0, TOPK))}`,
  `fused: ${list(RRF_ORDER.slice(0, 3))}; reranked: ${list(KEPT)}`,
  `packed ${USED} of ${BUDGET} tokens: ${list(IN_CTX)}`,
  'answer cites [1] 48 hours, [2] the replaced 7 days',
  `eval on 6: recall ${d3(EV_MEAN.rec)}, precision ${d3(EV_MEAN.prec)}, ${f2(EV_MEAN.cor * 6, 0)} of 6 right`,
];
void RRF_RANK; void PROMPT_N;
