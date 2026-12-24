import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { BuildMovie, CtxMovie, HybridMovie, WalkMovie } from '../three/learn/RgtMovies1';
import { CommMovie, CostMovie, LoopMovie, ReflectMovie } from '../three/learn/RgtMovies2';
import { ChooseMovie, ExpMovie, RunMovie } from '../three/learn/RgtMovies3';
import {
  BIGGEST, BIG_CITIES, BIG_CO, BIG_READ_ALL, BIG_SUMM, CALL_S, CHK, CHUNKS, CH_TOK, CTX_CALLS, CTX_IN, C_CTX, C_GOLD, C_PLAIN, DOC_CTX_TOK, EDGES_MISSED, EXTRACT_CALLS, FUSE_A, FUSE_B, HN, KPL, KW, KWN, LMAX,
  MISS, NCI, NCO, NDOCS, ORD_A, ORD_B, ORD_R, PROMPT, QPC, READ_ALL_B, RES, RETR_S, ROUNDS, RRF, SEEDS, SUMMARIES_TOK, SUMMARY_TOK, SURV, SWEEP, SWEEP_L, TR_M2, TR_M3, TSC, TWORDS, WINDOW, ctPerCity, cityName,
  d2, d3, d4, f2, nt, ci, VEC, TINY_DOCS,
} from '../three/learn/rgtData';
import { ALWAYS, LEDGER, REF } from '../three/learn/rgtRows';

const FLOW = ['Hybrid fusion', 'Context', 'Build a graph', 'Walk it', 'Communities', 'Reflection', 'The loop', 'Stop and cost', 'Choosing', 'Experiment', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Types of RAG flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const LL = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/lessons/${to}`}>{children}</a>;
const H = (o: number[]) => o.map((i) => HN[i]).join(', ');
const lp = TR_M3.loop, ltr = lp.trace, chk = ltr.map((r) => r.checkTokens), pc = TR_M3.plain.cost;
const m = (k: 'plain' | 'graph2' | 'graph3' | 'loop', q: 'S1' | 'M2' | 'M3') => RES[k][q];
const A = (k: 'plain' | 'graph2' | 'graph3' | 'loop', q: 'S1' | 'M2' | 'M3') => d2(m(k, q).acc);
const T = (k: 'plain' | 'graph2' | 'graph3' | 'loop', q: 'S1' | 'M2' | 'M3') => f2(m(k, q).tokens, 0);
const sl = (L: number, q: 'S1' | 'M2' | 'M3') => d2(SWEEP_L[L - 1][q].acc);
const flip = SWEEP.find((s) => s.win !== SWEEP[0].win);
const TOKS_ALL = LEDGER.n * LEDGER.pass * LEDGER.ctx;

const STEPS_: LessonStep[] = [
  {
    title: 'Hybrid: two lists, one order',
    body: (
      <>
        <p className="lsn-definition"><b>Hybrid retrieval</b> runs a keyword search and a vector search side by side and merges the two ranked lists into one. The question is how to merge lists whose scores mean different things.</p>
        <p><b>In plain words:</b> two judges score the same five entries on different scales, one out of 12 and one between 0 and 1, and you must produce one ranking.</p>
        <p>{`The rank-fusion rule, and why raw scores cannot simply be added, are worked in `}<LL to="lc-rag">the RAG lesson</LL>{`. Here is the other common way, so the two can be compared on the same five documents (all scores assumed). Keyword scores are ${KW.join(', ')} and cosines are ${VEC.map(d2).join(', ')}. First scale each list to 0..1 by (x − min) ÷ (max − min): D2's keyword score becomes 4.1 ÷ 12 = ${d3(KWN[1])}, and its cosine, the best in its list, becomes 1. At weight .5 on each list, D2 scores .5 × ${d3(KWN[1])} + .5 × 1 = ${d3(FUSE_A[1])} and wins, with order ${H(ORD_A)}. Put weight .7 on keywords and D1, whose keyword score is the largest, scores ${d3(FUSE_B[0])} and takes the lead: ${H(ORD_B)}. Rank fusion with the usual 60 gives D2 1/62 + 1/61 = ${d4(RRF[1])} against D1's ${d4(RRF[0])}, so ${H(ORD_R)}.`}</p>
        <p>{`Sweeping the weight from 0 to 1 shows ${HN[SWEEP[0].win]} winning until .${Math.round(((flip ? flip.w : 0) - 0.1) * 10)} and ${HN[flip ? flip.win : 0]} from .${Math.round((flip ? flip.w : 0) * 10)}: one flip, so the weight is a setting you must tune on real questions. One enormous keyword score also changes the scale of everything else: with D1 at 40 instead of 12, D2's scaled keyword score falls from ${d3(KWN[1])} to ${d3(4.1 / 40)}. Rank fusion looks only at places, so neither change touches it. Neither recipe knows which document is right; both only combine two opinions. The page behind this step lists all nine types: `}<L to="llms-genai/rag-types">Types of RAG</L>{`.`}</p>
      </>
    ),
    stage: at(0, <HybridMovie />),
    takeaway: `Weighted: D2 ${d3(FUSE_A[1])} at .5, D1 ${d3(FUSE_B[0])} at .7. Rank fusion: D2 ${d4(RRF[1])}, no weight to tune.`,
  },
  {
    title: 'Contextual retrieval: give each chunk its source',
    body: (
      <>
        <p className="lsn-definition"><b>Contextual retrieval</b> writes a short line saying where a chunk comes from and glues it to the front of the chunk before indexing, so the chunk can match questions that name its source.</p>
        <p><b>In plain words:</b> a page torn from a report says "revenue grew 3%". Stapling the cover slip, "Acme, second quarter 2024", back onto it tells you whose revenue.</p>
        <p>{`Six chunks, from three reports (made up). The question is "Acme revenue growth in Q2 2024", and its words are acme, revenue, growth, q2 and 2024. The score of a chunk is the sum of the idf of each question word it holds, with idf = ln(7 ÷ (chunks holding it + .5)). Revenue is in 3 of the 6 chunks: ln(7 ÷ 3.5) = ${d3(C_PLAIN.sc[C_GOLD])}. Chunks 1, 2 and 3 each hold only that word, so all three score ${d3(C_PLAIN.sc[C_GOLD])}, a tie, and the right chunk, number 3, is no likelier to come first than Birch's or last quarter's. (Growth does not match grew: there is no stemming here.)`}</p>
        <p>{`Now prepend "${CHUNKS[C_GOLD].ctx}". Chunk 3 holds acme, revenue, q2 and 2024: ${C_CTX.per[C_GOLD].map((p) => d3(p[1])).join(' + ')} = ${d3(C_CTX.sc[C_GOLD])}. Chunk 1, from Acme's first quarter, holds acme, revenue and 2024 and scores ${d3(C_CTX.sc[0])}. The right chunk goes from a three-way tie to first place.`}</p>
        <p>{`The price is paid when documents are indexed. At an assumed ${ci(CTX_CALLS)} chunks, each call reads the chunk (${CH_TOK} tokens) and its document (${DOC_CTX_TOK}): ${f2(CTX_IN / 1e6, 1)} million tokens once, and again for every document that changes. Nothing extra is paid on each question.`}</p>
      </>
    ),
    stage: at(1, <CtxMovie />),
    takeaway: `Right chunk: a three-way tie at ${d3(C_PLAIN.sc[C_GOLD])} -> ${d3(C_CTX.sc[C_GOLD])} against ${d3(C_CTX.sc[0])}; ${f2(CTX_IN / 1e6, 1)} million tokens at index time (assumed).`,
  },
  {
    title: 'GraphRAG: read the documents into a graph',
    body: (
      <>
        <p className="lsn-definition"><b>GraphRAG</b> has a model read every document once, write down the entities and the links between them, and keep those links as a graph. A question can then follow links instead of hoping the right chunk sounds like the question.</p>
        <p><b>In plain words:</b> instead of a pile of pages, a pinboard with names on pins and string between them, and a label on each string saying which page it came from.</p>
        <p>{`Three made-up documents: "${TINY_DOCS[0]}", "Lumo is based in Quill" and "Quill is a city in Norland". A model reads each once, which is 3 calls, and writes the links (assumed output): Mira – founded – Lumo, Lumo – based in – Quill, Quill – in – Norland. That is 4 nodes and 3 links, and each link remembers its document.`}</p>
        <p>{`The risk is in the reading. If a link is missed with probability ${nt(MISS, 1)} (assumed), a path of one link survives ${d2(SURV[0])}, a path of two ${nt(1 - MISS, 1)} × ${nt(1 - MISS, 1)} = ${d2(SURV[1])}, and a path of three ${d3(SURV[2])}. In the toy world used later (${ci(NDOCS)} one-sentence documents) building costs ${ci(EXTRACT_CALLS)} reading calls, and about ${f2(EDGES_MISSED, 1)} links are missed in each world. A changed document must be read again.`}</p>
      </>
    ),
    stage: at(2, <BuildMovie />),
    takeaway: `3 documents -> 4 nodes, 3 links, 3 calls. A path of 1, 2, 3 links survives ${d2(SURV[0])}, ${d2(SURV[1])}, ${d3(SURV[2])} at a ${nt(MISS, 1)} miss rate (assumed).`,
  },
  {
    title: 'Walking two hops where top-k stops',
    body: (
      <>
        <p className="lsn-definition">A <b>multi-hop question</b> needs a fact that the question does not mention, found through a second fact that it does. Top-k search ranks documents by how much they sound like the question, so the second document ranks last.</p>
        <p><b>In plain words:</b> "which country is Lumo based in?" never says Quill, so the page that says Quill is in Norland looks unrelated.</p>
        <p>{`Score the three documents by word overlap, idf = ln(4 ÷ (documents holding the word + .5)). Lumo is in 2 documents: ${d3(Math.log(4 / 2.5))}. Based is in 1: ${d3(Math.log(4 / 1.5))}. Document 2 scores ${d3(TSC[1])}, document 1 scores ${d3(TSC[0])}, and document 3 scores 0, so the top two are documents 2 and 1 and the country is never read. Walk the graph instead: start at Lumo, which the question names. Hop 1 follows its links to Mira (document 1) and Quill (document 2). Hop 2 follows Quill's link to Norland (document 3). Three documents read, ${TWORDS.reduce((x, y) => x + y, 0)} words, answer Norland.`}</p>
        <p>{`The walk has costs the example hides. Every hop pulls in every neighbour. In the toy world, a 2-hop walk for a one-document question reads ${f2(RES.graph2.S1.docs, 2)} documents on average and a 3-hop walk ${f2(RES.graph3.S1.docs, 2)}, against ${KPL} for top-${KPL}, because every other company in the same city comes along. And the hop limit is a guess: two hops can never reach a fact three links away, and starting from a person the answer is three links off.`}</p>
      </>
    ),
    stage: at(3, <WalkMovie />),
    takeaway: `Top-2 reads docs 2 and 1 (${d3(TSC[1])}, ${d3(TSC[0])}) and misses the country. Two hops read all 3 documents. Toy worlds: ${f2(RES.graph2.S1.docs, 2)} documents per walk on average.`,
  },
  {
    title: 'Communities: summaries for corpus-wide questions',
    body: (
      <>
        <p className="lsn-definition">A <b>community</b> is a group of entities that link to each other far more than to the rest, such as a city and its companies. GraphRAG writes one short summary per community and answers broad questions from the summaries.</p>
        <p><b>In plain words:</b> to know which street has the most shops, nobody reads every shop's page; a clerk has already written one line per street.</p>
        <p>{`The question: which city hosts the most companies? No chunk holds that answer, and the top ${KPL} chunks can show at most ${KPL} of the ${NCO} company documents. In the seeded toy world, group the graph by city. The companies per city are ${ctPerCity.join(', ')}, which add up to ${ctPerCity.reduce((x, y) => x + y, 0)}. A model writes one line for each, like "${cityName(0)} hosts ${ctPerCity[0]} companies". Ten lines of ${SUMMARY_TOK} words is ${SUMMARIES_TOK} words, against ${READ_ALL_B} words for the ${NCO} company documents, and the answer, ${cityName(BIGGEST)} with ${ctPerCity[BIGGEST]}, is on the first line. The summaries cost ${NCI} more model calls when indexing.`}</p>
        <p>{`At this size reading all ${READ_ALL_B} words is the cheaper option, so the toy only shows the shape. Scale it up (assumed): ${ci(BIG_CO)} companies in ${ci(BIG_CITIES)} cities. Reading every company document is ${ci(BIG_CO)} × 7 = ${ci(BIG_READ_ALL)} words, more than an assumed ${ci(WINDOW)}-token window. The ${ci(BIG_CITIES)} summaries are ${ci(BIG_SUMM)} words and fit. If the facts already sit in a table, a count answers this directly, with no model at all.`}</p>
      </>
    ),
    stage: at(4, <CommMovie />),
    takeaway: `${NCI} summary lines (${SUMMARIES_TOK} words) against ${NCO} documents (${READ_ALL_B} words); at ${ci(BIG_CO)} companies, ${ci(BIG_READ_ALL)} words do not fit ${ci(WINDOW)}, ${ci(BIG_SUMM)} do.`,
  },
  {
    title: 'Reflection: retrieve only when needed',
    body: (
      <>
        <p className="lsn-definition"><b>Reflection</b> here means the model writes short marks about its own work as it answers: whether it needs documents at all, whether each passage is relevant, and whether its answer is supported by the passage. The marks steer retrieval and the choice between candidate answers.</p>
        <p><b>In plain words:</b> before opening the library, the writer asks "do I even need a book for this?", and after opening one, "does this page help, and did I copy it faithfully?"</p>
        <p>{`A ledger of ten questions (all sizes assumed): ${LEDGER.need} need documents, ${LEDGER.n - LEDGER.need} do not, a retrieval brings ${LEDGER.pass} passages of ${LEDGER.ctx} tokens, an answer is ${LEDGER.ans} tokens. Always retrieving costs ${LEDGER.n} × ${LEDGER.pass} × ${LEDGER.ctx} = ${ci(TOKS_ALL)} context tokens plus ${LEDGER.n} × ${LEDGER.ans} = ${LEDGER.n * LEDGER.ans} for answers: ${ci(ALWAYS)}. Reflecting first costs ${LEDGER.n} marks for the decisions; retrieval for ${LEDGER.need} questions is ${LEDGER.need * LEDGER.pass * LEDGER.ctx} context tokens; an answer drafted from each passage is ${LEDGER.need} × ${LEDGER.pass} × ${LEDGER.ans} = ${LEDGER.need * LEDGER.pass * LEDGER.ans}; ${LEDGER.need * LEDGER.pass} relevance marks and ${LEDGER.need} support marks are ${LEDGER.need * LEDGER.pass + LEDGER.need}; and the ${LEDGER.n - LEDGER.need} easy ones cost ${(LEDGER.n - LEDGER.need) * LEDGER.ans}. Total ${REF} against ${ci(ALWAYS)}.`}</p>
        <p>{`Two things the ledger leaves out. The model must be trained to write these marks; asking an ordinary model in a prompt for "retrieve: yes or no" is a different, weaker thing, and prompt design is covered in `}<LL to="lc-prompt-engineering">prompt engineering</LL>{`. And a wrong decision is silent: if one of the ${LEDGER.n - LEDGER.need} skipped questions did need documents, that is one wrong answer in ${LEDGER.n} that nothing flags.`}</p>
      </>
    ),
    stage: at(5, <ReflectMovie />),
    takeaway: `${REF} tokens against ${ci(ALWAYS)} for always retrieving (assumed ledger); a wrong "no retrieval" is silent.`,
  },
  {
    title: 'Agentic loops: plan, retrieve, check, re-query',
    body: (
      <>
        <p className="lsn-definition">An <b>agentic retrieval loop</b> repeats a small cycle: plan what is missing, retrieve, check whether the evidence now answers the question, and if not search again using what the last round found. It stops when the check says enough or a round cap is reached.</p>
        <p><b>In plain words:</b> a researcher who finds the founder's name, then searches for the company, then the city, then the country, instead of hoping one search holds all four.</p>
        <p>{`One question from a seeded toy world: "${TR_M3.q.text}". Round 1 searches ${ltr[0].query.join(' ')} and finds two documents, but the chain from ${TR_M3.q.anchor} has not reached a country. The check call reads ${PROMPT} prompt tokens, the question, and the documents: ${chk[0]} tokens. Round 2 searches for the new names it found (${ltr[1].query.join(' ')}), reads ${chk[1]} tokens, and has the company's city but not its country. Round 3 searches the city (${ltr[2].query.join(' ')}) and the chain closes. Then the answer call reads all ${lp.read.length} documents. Not every document is useful: the grey chips in the picture are strays that came along, and a stray can mislead the next query, which is why round 2 here is wider than it needs to be.`}</p>
        <p>{`This question was picked because the loop needed all three rounds; it is an illustration, and step 10 has the unselected numbers. The orange arrows in the second scene repeat, the green arrow and the cap end it. The page's full list of nine types, with the agent type last, is `}<L to="llms-genai/rag-types">Types of RAG</L>{`.`}</p>
      </>
    ),
    stage: at(6, <LoopMovie />),
    takeaway: `3 rounds, each a search and a check (${chk.join(', ')} tokens), then the answer call: ${lp.cost.tokens} tokens in ${lp.cost.calls} calls.`,
  },
  {
    title: 'The stop rule and what a loop costs',
    body: (
      <>
        <p>{`Price the same question. The three checks cost ${chk.join(', ')} tokens, because each re-reads every document so far; the answer call costs ${lp.cost.tokens - chk.reduce((x, y) => x + y, 0)}; the total is ${lp.cost.tokens}. With an assumed ${RETR_S} s a search and ${CALL_S} s a model call, the latency is ${ltr.length} × ${RETR_S} + ${lp.cost.calls} × ${CALL_S} = ${f2(lp.cost.latency, 1)} s. Plain top-${KPL} on the same question is one call, ${pc.tokens} tokens and ${f2(pc.latency, 1)} s, so the loop costs ${f2(lp.cost.tokens / pc.tokens, 1)} times the tokens and ${f2(lp.cost.latency / pc.latency, 1)} times the time. (Plain, on this question, does not find the answer; see the next steps.)`}</p>
        <p>{`There are two ways to stop. The check can decide the evidence is enough: here it follows the chain from the named thing to the answer type, and I assumed it wrongly says "enough" ${nt(CHK * 100, 0)}% of the time. Or a cap on rounds ends it whatever the check says, so a missing fact cannot loop forever. The cap matters in both directions. Across the toy worlds, a cap of 1 answers ${sl(1, 'M2')} of the two-document questions, a cap of 2 answers ${sl(2, 'M2')}, and the three-document questions need a cap of 3: ${sl(2, 'M3')} at cap 2, ${sl(3, 'M3')} at cap 3. A cap of 4 adds ${f2(SWEEP_L[3].M3.tokens - SWEEP_L[2].M3.tokens, 0)} tokens for a three-document question and almost no accuracy.`}</p>
        <p>{`Reflection, in step 6, decides whether to retrieve once. A loop decides again after every round, which is more flexible and also the reason its cost varies from question to question.`}</p>
      </>
    ),
    stage: at(7, <CostMovie />),
    takeaway: `${chk.join(' + ')} + ${lp.cost.tokens - chk.reduce((x, y) => x + y, 0)} = ${lp.cost.tokens} tokens, ${f2(lp.cost.latency, 1)} s; cap ${LMAX} was needed for 3 facts (assumed times).`,
  },
  {
    title: 'Choosing: one failure, one fix',
    body: (
      <>
        <p>{`Begin with plain top-k and measure it on questions from real users, then add a mechanism only for a failure you can name. The toy numbers below are the prices of the three mechanisms of the last steps; hybrid and contextual retrieval change what the search sees, while graphs and loops change how many searches it takes.`}</p>
        <p>{`On a question that needs one document, plain top-${KPL} answered ${A('plain', 'S1')} of them at ${T('plain', 'S1')} tokens; the loop answered ${A('loop', 'S1')} at ${T('loop', 'S1')}. On two documents, plain answered ${A('plain', 'M2')}, the 2-hop graph ${A('graph2', 'M2')} at ${T('graph2', 'M2')} tokens, and the loop ${A('loop', 'M2')} at ${T('loop', 'M2')}. The graph also paid ${ci(EXTRACT_CALLS)} reading calls before any question arrived. The flowchart turns that into an order of questions to ask: names or codes missed (hybrid), chunks lost their source (context), answers spread over the corpus (summaries), facts chained across documents (a capped loop or a graph walk), most questions needing no documents (reflection).`}</p>
        <p>{`What is deliberately left out here: chunking, top-k and the token budget are in `}<LL to="lc-rag">RAG</LL>{`; the indexes underneath, rewriting a question and a corrective retry in general terms are in `}<LL to="lc-retrieval-and-reranking-architectures">retrieval and reranking architectures</LL>{`; the counting behind keyword scores is in `}<LL to="lc-bm25">BM25</LL>{`.`}</p>
      </>
    ),
    stage: at(8, <ChooseMovie />),
    takeaway: `2 documents: plain ${A('plain', 'M2')}, graph ${A('graph2', 'M2')}, loop ${A('loop', 'M2')} (toy). Add one fix for one named failure.`,
  },
  {
    title: 'A seeded experiment: plain, graph, loop',
    body: (
      <>
        <p>{`First one question by hand. In seeded world 1, the first two-document question is "${TR_M2.q.text}". Top-${KPL} returned ${TR_M2.plain.read.length} documents, none the city's country document, so it was not answered, at ${TR_M2.plain.cost.tokens} tokens. The 2-hop graph read ${TR_M2.g2.read.length} documents but its reading missed one link, so the country was out of reach. The loop found the company documents in round 1, the city's in round 2, and answered at ${TR_M2.loop.cost.tokens} tokens.`}</p>
        <p>{`Then I measured it. Each world has ${NCO} companies, ${NCI} cities, 4 countries and ${ci(NDOCS)} one-sentence documents; a question counts as answered when every document it needs was read, with no model answering anything. By construction the second and third documents of a chain share no word with the question, which is what makes plain top-k fail on them: the toy is built to show the mechanism, not to estimate how often it happens. ${SEEDS} seeded worlds, ${QPC} questions of each kind. Needing one document: plain ${A('plain', 'S1')}, graph ${A('graph2', 'S1')}, loop ${A('loop', 'S1')}. Needing two: plain ${A('plain', 'M2')}, graph ${A('graph2', 'M2')}, loop ${A('loop', 'M2')}. Needing three: plain ${A('plain', 'M3')}, a 2-hop graph ${A('graph2', 'M3')}, a 3-hop graph ${A('graph3', 'M3')}, loop ${A('loop', 'M3')}. Tokens per question for the loop: ${T('loop', 'S1')}, ${T('loop', 'M2')}, ${T('loop', 'M3')}, against ${T('plain', 'S1')}, ${T('plain', 'M2')}, ${T('plain', 'M3')} for plain.`}</p>
        <p>{`How to read it, honestly: this is a toy. The documents are one sentence, retrieval is word overlap rather than embeddings, and I assumed a ${nt(MISS * 100, 0)}% chance of a missed link, a ${nt(CHK * 100, 0)}% chance that the loop's check wrongly stops, and the seconds per search and call. The loop's three-document result moves a lot between worlds (${f2(ROUNDS[2], 1)} rounds on average), and the graph's gap comes mostly from the assumed miss rate. What survives the toy is the shape: plain is enough when one document holds the answer, and the other two buy reach on chained questions at several times the tokens.`}</p>
      </>
    ),
    stage: at(9, <ExpMovie />),
    takeaway: `2 documents (toy): plain ${A('plain', 'M2')}, graph ${A('graph2', 'M2')}, loop ${A('loop', 'M2')}; loop ${T('loop', 'M2')} tokens against ${T('plain', 'M2')}. One document: plain is enough.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Weighted fusion or rank fusion?</dt><dd>Weighted needs scaling and a weight: at weight .5 D2 won with {d3(FUSE_A[1])}, at .7 D1 won with {d3(FUSE_B[0])}. Rank fusion used places only: D2 {d4(RRF[1])}, no weight (the rule is in <LL to="lc-rag">RAG</LL>).</dd></dl>
        <dl className="lsn-qa"><dt>What does adding context to a chunk change?</dt><dd>Its match score. The Acme Q2 chunk went from a three-way tie at {d3(C_PLAIN.sc[C_GOLD])} to {d3(C_CTX.sc[C_GOLD])} against {d3(C_CTX.sc[0])}, paid for at index time: {f2(CTX_IN / 1e6, 1)} million tokens at an assumed {ci(CTX_CALLS)} chunks.</dd></dl>
        <dl className="lsn-qa"><dt>Why does top-k miss a multi-hop question?</dt><dd>The second document does not sound like the question. In the tiny example it scored 0 while the first two scored {d3(TSC[1])} and {d3(TSC[0])}; two hops of the graph reached it.</dd></dl>
        <dl className="lsn-qa"><dt>What can go wrong with a graph?</dt><dd>Links missed while reading: at an assumed {nt(MISS, 1)}, a three-link path survives {d3(SURV[2])}. Each hop also reads every neighbour: {f2(RES.graph3.S1.docs, 2)} documents for a one-document question in the toy.</dd></dl>
        <dl className="lsn-qa"><dt>When do community summaries beat reading the documents?</dt><dd>When the documents do not fit. At toy size, {SUMMARIES_TOK} words against {READ_ALL_B}; at an assumed {ci(BIG_CO)} companies, {ci(BIG_SUMM)} against {ci(BIG_READ_ALL)} words in a {ci(WINDOW)}-token window.</dd></dl>
        <dl className="lsn-qa"><dt>What does reflection save, and cost?</dt><dd>On an assumed ledger, {REF} tokens against {ci(ALWAYS)}. It needs a model trained to write the marks, and a wrong "no retrieval" is silent.</dd></dl>
        <dl className="lsn-qa"><dt>How do you stop an agent loop?</dt><dd>A check that the evidence answers the question, and a cap on rounds. The toy needed cap 3 for three facts ({sl(3, 'M3')} against {sl(2, 'M3')} at cap 2) and cost {lp.cost.tokens} tokens on one question against {pc.tokens} for plain.</dd></dl>
        <dl className="lsn-qa"><dt>What did the experiment not show?</dt><dd>Anything about real embeddings, documents or models: it is {SEEDS} toy worlds with assumed miss and false-stop rates. More: <L to="llms-genai/rag-types">Types of RAG</L>, <LL to="lc-retrieval-and-reranking-architectures">retrieval and reranking architectures</LL>, <LL to="lc-bm25">BM25</LL>.</dd></dl>
      </>
    ),
    stage: at(10, <RunMovie />),
    takeaway: 'Fusion, context, graph, walk, summaries, reflection, loop, its cost, a choice, one toy measurement.',
  },
];

export default function LcRagTypes({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS_} next={next} />;
}
void CHUNKS; void CALL_S; void d3;
