/**
 * The card rows of the types-of-RAG story movies, as plain strings (so a script can check that none is longer than 70 characters).
 * Numbers: rgtData.ts. First list of each step: the arithmetic on one concrete example. Second list: the general view.
 */
import {
  BIGGEST, BIG_CITIES, BIG_CO, BIG_READ_ALL, BIG_SUMM, CALL_S, CHK, CHUNKS, CQW, CTX_CALLS, CTX_IN, CTX_OUT_TOK, CTX_STORE, CTX_OUT, CH_TOK, DOC_CTX_TOK, C_CTX, C_GOLD, C_PLAIN,
  EDGES_MISSED, EXTRACT_CALLS, FUSE_A, FUSE_B, HN, KW, KWN, KWN_OUT, KW_RANK, KPL, LMAX, MISS, NCI, NCO, NCY, NDOCS, ORD_A, ORD_B, ORD_R, PROMPT, QPC, RES, RETR_S, ROUNDS, RRF, RK, SEEDS,
  SUMMARIES_TOK, SUMMARY_TEXT, SUMMARY_TOK, SURV, SWEEP, SWEEP_L, TINY_DOCS, TQ, TQW, TR_M2, TR_M3, TSC, TWORDS, VEC, VEC_RANK, W1_DOCS, WINDOW, READ_ALL_B, ctPerCity,
  d2, d3, d4, nt, f2, ci, tidf, rankOf,
} from './rgtData';

const ids = (a: number[], f: (i: number) => string) => a.map(f).join(', ');
const H = (o: number[]) => o.map((i) => HN[i]).join(', ');
const sh = (id: number) => `${W1_DOCS[id].a}–${W1_DOCS[id].b}`;
const mil = (v: number) => `${f2(v / 1e6, 1)} million`;

/* ================= 1. hybrid fusion ================= */
export const r1h = [
  `keyword scores (assumed): ${HN.map((h, i) => `${h} ${nt(KW[i], 1)}`).join(', ')}`,
  `cosines (assumed): ${HN.map((h, i) => `${h} ${d2(VEC[i])}`).join(', ')}`,
  `scale each list: (x − min) ÷ (max − min); D2 keyword ${KW[1]} ÷ ${KW[0]} = ${d3(KWN[1])}`,
  `D2 cosine: (${d2(VEC[1])} − ${d2(VEC[0])}) ÷ (${d2(VEC[1])} − ${d2(VEC[0])}) = 1; D1 cosine 0`,
  `weight .5 each: D2 = .5 × ${d3(KWN[1])} + .5 × 1 = ${d3(FUSE_A[1])}; D1 = ${d3(FUSE_A[0])}`,
  `order at .5: ${H(ORD_A)}`,
  `weight .7 on keywords: D1 = ${d3(FUSE_B[0])}, D2 = ${d3(FUSE_B[1])}; order ${H(ORD_B)}`,
  `RRF: D2 = 1/(${RK}+${KW_RANK[1]}) + 1/(${RK}+${VEC_RANK[1]}) = ${d4(RRF[1])}; D1 = ${d4(RRF[0])}`,
  `order by RRF: ${H(ORD_R)}; no weight, no scaling`,
];
const sw = SWEEP.filter((s) => s.win === SWEEP[0].win), flip = SWEEP.find((s) => s.win !== SWEEP[0].win);
const KWN_D2_OUT = KWN_OUT[1];
export const r1g = [
  'sweep the keyword weight from 0 to 1 in steps of .1',
  `${HN[SWEEP[0].win]} wins up to .${Math.round(sw[sw.length - 1].w * 10)}, ${HN[flip ? flip.win : 0]} from .${Math.round((flip ? flip.w : 0) * 10)} up`,
  'one flip: the weight picks the winner, so it must be tuned',
  `one huge keyword score (D1 = 40, not 12): D2 scales to ${d3(KWN_D2_OUT)}, not ${d3(KWN[1])}`,
  'rank fusion reads only places: 40 or 12 changes nothing',
  `RRF has one constant (${RK}); weighted fusion has a weight and a scale`,
  'the rank-fusion rule itself is worked in the RAG lesson',
];

/* ================= 2. contextual retrieval ================= */
const wd = (per: [string, number][]) => per.map(([w]) => w).join(', ');
const ac = (per: [string, number][]) => per.map(([w]) => w).join(' ');
export const r2h = [
  `6 chunks from 3 reports; question "Acme revenue growth in Q2 2024"`,
  `question words: ${CQW.join(', ')} (growth ≠ grew)`,
  `chunk 3 "${CHUNKS[C_GOLD].text}" shares: ${wd(C_PLAIN.per[C_GOLD])}`,
  `idf(revenue) = ln(7 ÷ 3.5) = ${d3(C_PLAIN.sc[C_GOLD])}; chunks 1, 2, 3 all score it`,
  `three-way tie: the Acme Q2 chunk is no likelier than the others`,
  `prepend "${CHUNKS[C_GOLD].ctx}"`,
  `chunk 3 holds ${ac(C_CTX.per[C_GOLD])}: ${C_CTX.per[C_GOLD].map((p) => d3(p[1])).join(' + ')} = ${d3(C_CTX.sc[C_GOLD])}`,
  `chunk 1 (Acme Q1) shares ${wd(C_CTX.per[0])}: ${d3(C_CTX.sc[0])}; chunk 2: ${d3(C_CTX.sc[1])}`,
  `right chunk: tied with 2 others -> rank ${rankOf(C_CTX.order, C_GOLD)} (${d3(C_CTX.sc[C_GOLD])} against ${d3(C_CTX.sc[0])})`,
];
export const r2g = [
  'one model call per chunk, once, at index time (sizes assumed)',
  `${ci(CTX_CALLS)} chunks × (${CH_TOK} chunk + ${DOC_CTX_TOK} document tokens) = ${mil(CTX_IN)} in`,
  `writes ${CTX_OUT} tokens each: ${mil(CTX_OUT_TOK)} stored beside the chunks`,
  `storage: (${CH_TOK} + ${CTX_OUT}) ÷ ${CH_TOK} = ${f2(CTX_STORE, 2)} times the text`,
  'edit a document and its chunks are paid for again',
  'nothing extra is paid on each question',
];

/* ================= 3. graph: build ================= */
export const r3h = [
  `doc 1: "${TINY_DOCS[0]}"`,
  `doc 2: "${TINY_DOCS[1]}"`,
  `doc 3: "${TINY_DOCS[2]}"`,
  'a model reads each doc once: 3 calls (links below are assumed)',
  'doc 1 gives Mira – founded – Lumo',
  'doc 2 gives Lumo – based in – Quill; doc 3 gives Quill – in – Norland',
  '4 nodes (Mira, Lumo, Quill, Norland) and 3 links',
  'each link keeps the number of the doc it came from',
];
export const r3g = [
  `a link is missed with probability ${nt(MISS, 1)} (assumed)`,
  `a path of 1 link survives ${d2(SURV[0])}; of 2: ${nt(1 - MISS, 1)} × ${nt(1 - MISS, 1)} = ${d2(SURV[1])}`,
  `of 3 links: ${d3(SURV[2])}`,
  `the toy world: ${NDOCS} docs, so ${EXTRACT_CALLS} reading calls to build`,
  'a changed doc means re-reading it and fixing its links',
  'a wrong link is worse than a missing one: it is trusted',
];

/* ================= 4. graph: the walk ================= */
const idfLumo = tidf('lumo'), idfBased = tidf('based');
export const r4h = [
  `question: "${TQ}"; the answer is in doc 3`,
  `plain top-2 by word overlap; idf = ln(4 ÷ (docs holding it + .5))`,
  `${TQW[1]} is in 2 docs: ${d3(idfLumo)}; ${TQW[2]} in 1 doc: ${d3(idfBased)}`,
  `doc 2 = ${d3(idfLumo)} + ${d3(idfBased)} = ${d3(TSC[1])}; doc 1 = ${d3(TSC[0])}; doc 3 = ${nt(TSC[2], 0)}`,
  'top 2 = docs 2, 1: the country is never read',
  'graph: start at Lumo (named in the question)',
  'hop 1: links at Lumo: Mira (doc 1), Quill (doc 2)',
  'hop 2: links at Quill: Norland (doc 3); stop after 2 hops',
  `read docs 1, 2, 3 = ${TWORDS.join(' + ')} = ${TWORDS.reduce((x, y) => x + y, 0)} words; answer Norland`,
];
export const r4g = [
  `plain reads ${KPL} docs whatever the question`,
  `2 hops, "which city" question: ${f2(RES.graph2.S1.docs, 2)} docs on average`,
  `3 hops, same question: ${f2(RES.graph3.S1.docs, 2)} docs`,
  'each hop pulls in every neighbour, e.g. all companies in a city',
  `3-link question from a person: 2 hops read ${f2(RES.graph2.M3.docs, 2)}, 3 hops ${f2(RES.graph3.M3.docs, 2)}`,
  'the hop limit guesses the question: 2 hops never reach 3 links',
];

/* ================= 5. communities ================= */
export const r5h = [
  `seeded toy world: ${NCO} company docs; which city hosts most companies?`,
  `the top ${KPL} chunks show at most ${KPL} of the ${NCO} company docs`,
  'group the graph by city: a city plus its companies is a community',
  `companies per city: ${ctPerCity.join(', ')} (sum ${ctPerCity.reduce((x, y) => x + y, 0)})`,
  `one line per community, e.g. "${SUMMARY_TEXT(0)}" (${SUMMARY_TOK} words)`,
  `${NCI} summaries × ${SUMMARY_TOK} = ${SUMMARIES_TOK} words; the ${NCO} company docs = ${READ_ALL_B} words`,
  `answer: T0${BIGGEST} with ${ctPerCity[BIGGEST]}, read from ${NCI} short lines`,
  `price: ${NCI} extra model calls at index time`,
];
export const r5g = [
  `scale up (assumed): ${ci(BIG_CO)} companies in ${ci(BIG_CITIES)} cities`,
  `reading every company doc: ${ci(BIG_CO)} × 7 = ${ci(BIG_READ_ALL)} words`,
  `a ${ci(WINDOW)}-token window (assumed): it does not fit`,
  `the summaries: ${ci(BIG_CITIES)} × ${SUMMARY_TOK} = ${ci(BIG_SUMM)} words: fits`,
  'at toy size reading everything is cheaper: the idea pays at scale',
  'a count over a table does this too, if the facts are in one',
];

/* ================= 6. reflection ================= */
export const LEDGER = { n: 10, need: 4, pass: 3, ctx: 40, ans: 25 };
const L = LEDGER;
export const ALWAYS_CTX = L.n * L.pass * L.ctx, ALWAYS_ANS = L.n * L.ans, ALWAYS = ALWAYS_CTX + ALWAYS_ANS;
export const REF_CTX = L.need * L.pass * L.ctx, REF_CAND = L.need * L.pass * L.ans, REF_REL = L.need * L.pass, REF_SUP = L.need, REF_DEC = L.n, REF_NO = (L.n - L.need) * L.ans;
export const REF = REF_NO + REF_CTX + REF_CAND + REF_DEC + REF_REL + REF_SUP;
export const r6h = [
  `${L.n} questions; ${L.need} need documents, ${L.n - L.need} do not (assumed)`,
  `always retrieve: ${L.n} × ${L.pass} passages × ${L.ctx} = ${ci(ALWAYS_CTX)} context tokens`,
  `answers ${L.n} × ${L.ans} = ${ALWAYS_ANS}; total ${ci(ALWAYS)} tokens`,
  `reflect first: a "retrieve?" mark per question = ${REF_DEC} tokens`,
  `retrieve for ${L.need}: ${L.need} × ${L.pass} × ${L.ctx} = ${REF_CTX} context tokens`,
  `an answer per passage: ${L.need} × ${L.pass} × ${L.ans} = ${REF_CAND}`,
  `marks: ${REF_REL} "relevant?" + ${REF_SUP} "supported?" = ${REF_REL + REF_SUP}`,
  `the ${L.n - L.need} without documents: ${L.n - L.need} × ${L.ans} = ${REF_NO}`,
  `total ${REF_NO} + ${REF_CTX} + ${REF_CAND} + ${REF_DEC} + ${REF_REL + REF_SUP} = ${REF} against ${ci(ALWAYS)}`,
];
export const r6g = [
  'decide: does this question need documents at all?',
  'critique: is each passage relevant? is the answer supported?',
  'the marks are written by the model itself as it generates',
  'a trained model is needed; a prompt alone does not give it',
  `if 1 of the ${L.n - L.need} skipped questions needed documents: 1 wrong answer in ${L.n}`,
  `saving here: ${ci(ALWAYS)} − ${REF} = ${ci(ALWAYS - REF)} tokens (assumed sizes)`,
];

/* ================= 7. the loop, by hand ================= */
const T3 = TR_M3, lp = T3.loop, tr = lp.trace;
const q3 = T3.q.text;
const chk = tr.map((r) => r.checkTokens);
const ans = lp.cost.tokens - chk.reduce((x, y) => x + y, 0);
const wordsOf = (a: number[]) => a.reduce((s, i) => s + W1_DOCS[i].text.split(' ').length, 0);
export const r7h = [
  `question: ${q3}`,
  `round 1 query: ${tr[0].query.join(' ')}`,
  `got ${tr[0].got.map(sh).join(' and ')}; chain not at a country yet`,
  `check reads 2 docs: ${PROMPT} + ${q3.split(' ').length} + ${wordsOf(tr[0].got)} = ${chk[0]} tokens`,
  `round 2 query: ${tr[1].query.join(' ')}`,
  `got ${tr[1].got.map(sh).join(' and ')}; check ${chk[1]} tokens, still no country`,
  `round 3 query: ${tr[2].query.join(' ')}; got ${tr[2].got.map(sh).join(' and ')}`,
  `chain ${T3.q.anchor} → ${W1_DOCS[T3.q.gold[0]].b} → ${W1_DOCS[T3.q.gold[1]].b} → ${W1_DOCS[T3.q.gold[2]].b}: enough; check ${chk[2]} tokens`,
  `answer call reads all ${lp.read.length} docs: ${ans} tokens`,
];
export const r7g = [
  'plan: split the question into the facts it needs',
  'retrieve: search for the next missing fact',
  'check: does the evidence read so far answer it?',
  'if not: re-query with what the last round turned up',
  'if yes, or after the round cap: answer from the docs read',
  'a stray document can mislead the next query (round 2 here)',
];

/* ================= 8. stop rule and cost ================= */
const p3 = T3.plain.cost;
export const r8h = [
  `check calls re-read everything so far: ${chk.join(', ')} tokens`,
  `answer call: ${ans} tokens; total ${chk.join(' + ')} + ${ans} = ${lp.cost.tokens}`,
  `latency (assumed): ${tr.length} × ${RETR_S} s + ${lp.cost.calls} × ${CALL_S} s = ${f2(lp.cost.latency, 1)} s`,
  `plain top-${KPL}, same question: 1 call, ${p3.tokens} tokens, ${f2(p3.latency, 1)} s`,
  `loop ÷ plain: ${lp.cost.tokens} ÷ ${p3.tokens} = ${f2(lp.cost.tokens / p3.tokens, 1)} times the tokens, ${f2(lp.cost.latency / p3.latency, 1)} times the time`,
  'stop 1: the check finds a chain from the named thing to the answer',
  `stop 2: a cap of ${LMAX} rounds, whatever the check says`,
  `assumed: the check wrongly says "enough" ${nt(CHK * 100, 0)}% of the time`,
];
const sl = (L: number, k: 'S1' | 'M2' | 'M3') => SWEEP_L[L - 1][k];
export const r8g = [
  `cap 1: accuracy ${d2(sl(1, 'S1').acc)} / ${d2(sl(1, 'M2').acc)} / ${d2(sl(1, 'M3').acc)} for 1 / 2 / 3-link questions`,
  `cap 2: ${d2(sl(2, 'S1').acc)} / ${d2(sl(2, 'M2').acc)} / ${d2(sl(2, 'M3').acc)}`,
  `cap 3: ${d2(sl(3, 'S1').acc)} / ${d2(sl(3, 'M2').acc)} / ${d2(sl(3, 'M3').acc)}`,
  `cap 4: ${d2(sl(4, 'S1').acc)} / ${d2(sl(4, 'M2').acc)} / ${d2(sl(4, 'M3').acc)}; 3-link tokens ${f2(sl(4, 'M3').tokens, 0)} against ${f2(sl(3, 'M3').tokens, 0)}`,
  'a cap that is too low cannot reach the third fact',
  'a cap that is too high pays for rounds that find nothing',
];

/* ================= 9. choosing ================= */
const m = (k: 'plain' | 'graph2' | 'graph3' | 'loop', q: 'S1' | 'M2' | 'M3') => RES[k][q];
export const r9h = [
  `one fact: plain ${f2(m('plain', 'S1').tokens, 0)} tokens, accuracy ${d2(m('plain', 'S1').acc)}`,
  `one fact: loop ${f2(m('loop', 'S1').tokens, 0)} tokens, accuracy ${d2(m('loop', 'S1').acc)}: same answers, 2 calls`,
  `two facts: plain accuracy ${d2(m('plain', 'M2').acc)} at ${f2(m('plain', 'M2').tokens, 0)} tokens`,
  `two facts: graph ${f2(m('graph2', 'M2').tokens, 0)} tokens, accuracy ${d2(m('graph2', 'M2').acc)}`,
  `two facts: loop ${f2(m('loop', 'M2').tokens, 0)} tokens, accuracy ${d2(m('loop', 'M2').acc)}`,
  `graph also paid ${EXTRACT_CALLS} reading calls to build, once`,
  'a type pays when its failure is real, not before',
];
export const r9g = [
  'start with plain top-k and measure on real questions',
  'names or codes missed -> add keyword search (step 1)',
  'chunks lose their source -> add context (step 2)',
  'answers spread over a corpus -> community summaries (step 5)',
  'facts chain across documents -> graph walk or capped loop',
  'many questions need no documents -> reflection (step 6)',
];

/* ================= 10. the experiment ================= */
const t2 = TR_M2;
export const r10h = [
  `toy world, seed 1: ${NCO} companies, ${NCI} cities, ${NCY} countries, ${NDOCS} docs`,
  `question: "${t2.q.text.replace('which country is the company ', 'country of ')}"`,
  `needs ${t2.q.gold.map(sh).join(' and ')}`,
  `plain top-${KPL}: ${t2.plain.read.map(sh).join(', ')}: no city doc`,
  `graph, 2 hops: read ${t2.g2.read.length} docs; the ${sh(t2.q.gold[1])} link was missed at build`,
  `loop round 1: ${t2.loop.trace[0].got.map(sh).join(', ')}; round 2: ${t2.loop.trace[1].got.map(sh).join(', ')}`,
  `loop answered in ${t2.loop.rounds} rounds: ${t2.loop.cost.tokens} tokens, ${f2(t2.loop.cost.latency, 1)} s`,
  `plain ${t2.plain.cost.tokens} tokens, graph ${t2.g2.cost.tokens}, loop ${t2.loop.cost.tokens}`,
];
const a = (k: 'plain' | 'graph2' | 'graph3' | 'loop', q: 'S1' | 'M2' | 'M3') => `${d2(RES[k][q].acc)} ± ${d2(RES[k][q].sd)}`;
export const r10s = [
  `${SEEDS} seeded worlds × ${QPC} "which city" questions each (1 doc needed)`,
  `plain top-${KPL}: accuracy ${a('plain', 'S1')}`,
  `graph, 2 hops: ${a('graph2', 'S1')} (a missed link, ${nt(MISS * 100, 0)}% of docs)`,
  `graph, 3 hops: ${a('graph3', 'S1')}; loop: ${a('loop', 'S1')}`,
  `docs read: plain ${KPL}, graph ${f2(RES.graph2.S1.docs, 1)} and ${f2(RES.graph3.S1.docs, 1)}, loop ${f2(RES.loop.S1.docs, 1)}`,
  'the simplest question: plain is as good and the cheapest',
];
export const r10m = [
  `"which country" with 2 docs needed, ${SEEDS * QPC} questions`,
  `plain ${a('plain', 'M2')}; graph 2 hops ${a('graph2', 'M2')}`,
  `loop ${a('loop', 'M2')} in ${f2(ROUNDS[1], 1)} rounds on average`,
  `with 3 docs needed: plain ${a('plain', 'M3')}, graph 2 hops ${a('graph2', 'M3')}`,
  `graph 3 hops ${a('graph3', 'M3')}; loop ${a('loop', 'M3')} (${f2(ROUNDS[2], 1)} rounds)`,
  'the loop varies a lot between worlds: see the ± above',
];
export const r10c = [
  `tokens per question, 1 / 2 / 3 docs needed (mean of ${SEEDS * QPC} each):`,
  `plain ${(['S1', 'M2', 'M3'] as const).map((k) => f2(RES.plain[k].tokens, 0)).join(' / ')}`,
  `graph 2 hops ${(['S1', 'M2', 'M3'] as const).map((k) => f2(RES.graph2[k].tokens, 0)).join(' / ')}`,
  `loop ${(['S1', 'M2', 'M3'] as const).map((k) => f2(RES.loop[k].tokens, 0)).join(' / ')}; ${f2(RES.loop.M3.latency, 1)} s on 3 docs`,
  `toy: one-sentence docs, word overlap, no real embeddings`,
  `assumed: ${nt(MISS * 100, 0)}% link misses, ${nt(CHK * 100, 0)}% false stops, ${RETR_S} s search, ${CALL_S} s call`,
  `${f2(EDGES_MISSED, 1)} of ${NDOCS} links missed per world on average`,
  'accuracy = every needed doc was read; no model answered anything',
];

/* ================= 11. the whole run ================= */
export const r11 = [
  `hybrid: D2 .671 at weight .5; D1 ${d3(FUSE_B[0])} at .7; RRF D2 ${d4(RRF[1])}`,
  `context: chunk 3 from a 3-way tie (${d3(C_PLAIN.sc[2])}) to ${d3(C_CTX.sc[2])}, rank 1`,
  `graph: 2 hops, 3 docs, ${TWORDS.reduce((x, y) => x + y, 0)} words, Norland`,
  `communities: ${NCI} lines of ${SUMMARY_TOK} words against ${READ_ALL_B}`,
  `reflection: ${REF} tokens against ${ci(ALWAYS)} (assumed ledger)`,
  `loop: ${lp.cost.tokens} tokens in ${lp.cost.calls} calls, ${f2(lp.cost.latency, 1)} s`,
  `measured (toy): 2 docs, plain ${d2(RES.plain.M2.acc)}, graph ${d2(RES.graph2.M2.acc)}, loop ${d2(RES.loop.M2.acc)}`,
];
void ids; void FUSE_A; void d4;
