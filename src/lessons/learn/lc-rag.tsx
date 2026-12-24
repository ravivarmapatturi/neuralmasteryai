import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { ChunkMovie, CorpusMovie, KeyMovie, RunMovie, VecMovie } from '../three/learn/RagMovies1';
import { BudgetMovie, FuseMovie, GroundMovie, PromptMovie, RerankMovie } from '../three/learn/RagMovies2';
import { EvalMovie, FailMovie, SweepMovie } from '../three/learn/RagMovies3';
import {
  ANS_BAD, AFTER, BM, BM_ORDER, BUDGET, CAND, CH, COS, CORPUS_N, DENSE_ORDER, DENSE_RANK, D1_N, EV, EV_MEAN, FAITH_BAD, FIX, GRID, HOURS_GAP, HOURS_NEW, HOURS_OLD, INSTR_N, KEEP, KEPT, KS, OVL, PACK, PROMPT_N,
  Q_N, EK, RK, RRF, RRF_ORDER, SEEDS, SPAN_N, SPAN_SHARE, STRATS, TOPK, USED, WINDOW, CUT_LEFT, CUT_RIGHT, NQ, NDOC, DOCLEN, d3, f2, ci, pc, intactShare, nt, DOT, Q_VEC, QN, C2N,
} from '../three/learn/ragData';
import { r13 } from '../three/learn/ragRows';

const FLOW = ['The pages', 'Chunking', 'Vectors', 'Keywords', 'Fusion', 'Reranking', 'Budget', 'Prompt', 'Grounding', 'Failures', 'Evaluation', 'The sweep', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Retrieval-augmented generation flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const LL = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/lessons/${to}`}>{children}</a>;
const d5 = (x: number) => f2(x, 5).replace(/^0\./, '.');
const g = (s: number, o: number, kj: number) => GRID.find((r) => r.size === s && r.overlap === o)!.recall[kj];
const [F36, FO, FH] = STRATS;
const K = KS.length - 1;
const ceil = (z: number) => pc(intactShare(z), 1);
const mtop = (a: number[], n: number) => a.slice(0, n).map((c) => `c${c + 1}`).join(' and ');
const e5 = EV[4], e6 = EV[5];

const STEPS_: LessonStep[] = [
  {
    title: 'Three short pages and one question',
    body: (
      <>
        <p className="lsn-definition"><b>Retrieval-augmented generation</b> answers a question from pages the model was never trained on: it first searches for the few passages that matter, pastes them into the prompt, and asks the model to answer from them.</p>
        <p><b>In plain words:</b> an open-book exam. The hard part is not writing the answer; it is finding the right page quickly and then using it honestly.</p>
        <p>{`Everything in this lesson runs on one tiny, made-up set: three pages about renting an electric bike, ${CORPUS_N} words in all (one word counted as one token, to keep the sums by hand). The question is "How many hours do I have to ask for a refund after a ride?" (${Q_N} words). The answer lives in one sentence of ${SPAN_N} words, ${SPAN_N} ÷ ${CORPUS_N} = ${pc(SPAN_SHARE, 1)} of all the text. Pasting all three pages is fine here: ${CORPUS_N} + ${Q_N} = ${CORPUS_N + Q_N} tokens.`}</p>
        <p>{`It stops being fine at scale: a million pages of a thousand words is ${ci(1e9)} tokens (assumed), far beyond any window. So we search first. The stages run in two groups: split, embed and store the pages once; then, for each question, search, fuse, rerank, pack, prompt and check. When to use this at all, against fine-tuning or a longer prompt, is the cost question in `}<LL to="lc-prompt-rag-or-fine-tune">RAG, prompting or fine-tuning</LL>{'; this lesson is the pipeline itself.'}</p>
      </>
    ),
    stage: at(0, <CorpusMovie />),
    takeaway: `${CORPUS_N} words of pages, ${SPAN_N} of them the answer (${pc(SPAN_SHARE, 1)}); search first, then paste only those.`,
  },
  {
    title: 'Chunking: where the cuts fall',
    body: (
      <>
        <p>{`Pages are cut into chunks, because a whole page is too coarse to match and a vector for it blurs everything inside. Take page 1: ${D1_N} words. Cut it into fixed pieces of ${FIX} words and the chunks are words 1-${FIX}, ${FIX + 1}-${2 * FIX} and ${2 * FIX + 1}-${D1_N}. The answer sentence runs from word 32 to word 44, so the first cut lands inside it: one chunk ends "…${CUT_LEFT}" and the next begins "${CUT_RIGHT}…". No chunk holds the whole sentence.`}</p>
        <p>{`Two fixes. Overlap ${OVL} words: a new chunk starts every ${FIX - OVL} words, so chunk 2 (words 29-64) holds the whole sentence; the price is ${FO.stored} words stored against ${F36.stored}. Or cut along the page's own headings: ${FH.sizes.join(', ')} words, the sentence whole, nothing repeated, but uneven sizes. Both usually add a header, page title and section, in front of each chunk; "[1] Rental terms, Refunds:" is 4 more words that tell the model where the text came from.`}</p>
        <p>{'Size is a real trade: small chunks match precisely but may lack the context to answer from, big ones carry context but blur the match and use the budget. Step 12 measures how much a boundary alone can cost. The long catalogue of chunking styles is on the '}<L to="llms-genai/rag#chunking-strategies">RAG page</L>{'.'}</p>
      </>
    ),
    stage: at(1, <ChunkMovie />),
    takeaway: `Fixed ${FIX} cut the ${SPAN_N}-word answer in two; overlap ${OVL} (${FO.stored} words stored) or headings kept it whole.`,
  },
  {
    title: 'Vector search: one cosine, then a top-k',
    body: (
      <>
        <p className="lsn-definition"><b>Dense retrieval</b> turns the question and every chunk into vectors and returns the chunks whose vectors point the same way, measured by the cosine.</p>
        <p>{`Real vectors have hundreds of numbers and come from a trained model (see `}<LL to="lc-training-embedding-models">training embedding models</LL>{`). Here each has three made-up numbers, on the axes refund, time and hardware: the question is (0.7, 0.7, 0.1) and chunk 2, the refund rule, is (0.95, 0.2, 0.1). The dot product is 0.7 × 0.95 + 0.7 × 0.2 + 0.1 × 0.1 = ${d3(DOT(Q_VEC, CH[1].vec))}. The lengths are ${d3(QN)} and ${d3(C2N)}, so the cosine is ${d3(DOT(Q_VEC, CH[1].vec))} ÷ (${d3(QN)} × ${d3(C2N)}) = ${d3(COS[1])}.`}</p>
        <p>{`Do the same for all six chunks: ${COS.map((c, i) => `c${i + 1} ${d3(c)}`).join(', ')}. Ranked: ${DENSE_ORDER.map((c) => `c${c + 1}`).join(', ')}. Keep the top k = ${TOPK} and you get c6 and c1. Chunk 2, the page that really answers, is third and missed, while the replaced 2023 page c6 comes first because it talks about the same thing in nearly the same way. (The vectors are assumed; a real model need not behave this way, but near-duplicate pages do crowd each other like this.) k = 3 would catch it, at ${CH[1].text.split(' ').length} more words in the prompt. How such an index searches millions of vectors quickly is on the `}<L to="llms-genai/rag#rag-optimization">RAG page</L>{'.'}</p>
      </>
    ),
    stage: at(2, <VecMovie />),
    takeaway: `cos(question, c2) = ${d3(COS[1])}; the top ${TOPK} are ${mtop(DENSE_ORDER, TOPK)}, c2 is rank ${DENSE_RANK[1]}.`,
  },
  {
    title: 'Keyword search sees the word "hours"',
    body: (
      <>
        <p>{'Sparse retrieval counts words. It is worked in full in '}<LL to="lc-bm25">BM25</LL>{' and '}<LL to="lc-tf-idf">TF-IDF</LL>{`; here we only run it once on the same six chunks. Drop filler words (an assumed list) and the question keeps hours, ask, refund, ride. Two chunks contain "hours", two "ask", two "refund", four "ride", of six. A rare word counts more: idf = ln(1 + (6 − n + 0.5) ÷ (n + 0.5)) gives ${d3(1.0296)} for hours and ${d3(0.4418)} for ride.`}</p>
        <p>{`Chunk 2 has hours twice, ask once, refund three times, ride once, in 30 words against an average of 21.8. Its length factor is 0.25 + 0.75 × 30 ÷ 21.83 = 1.281, and the "hours" part is 1.030 × (2 × 2.2) ÷ (2 + 1.2 × 1.281) = 1.281. Adding the four words, chunk 2 scores ${d3(BM[1])}. All six: ${BM.map((b, i) => `c${i + 1} ${d3(b)}`).join(', ')}.`}</p>
        <p>{`So by words the order is ${BM_ORDER.map((c) => `c${c + 1}`).join(', ')}: chunk 2 first, because it says "hours" and the old chunk says "days". By meaning chunk 2 was third. The two methods disagree exactly where it matters, which is why systems run both. Their blind spots are different: this method scores 0 for any chunk that shares no word with the question, as step 10 shows.`}</p>
      </>
    ),
    stage: at(3, <KeyMovie />),
    takeaway: `Chunk 2 scores ${d3(BM[1])} by words (rank 1) and is rank ${DENSE_RANK[1]} by meaning.`,
  },
  {
    title: 'Fusing the two lists with ranks',
    body: (
      <>
        <p>{`A cosine near .9 and a word score of 4 cannot be added: they live on different scales. Reciprocal rank fusion throws the scores away and keeps only the places. A chunk earns 1 ÷ (${RK} + place) from each list it appears in, and the earnings are added.`}</p>
        <p>{`Chunk 2 was third by meaning and first by words: 1 ÷ 63 + 1 ÷ 61 = ${d5(1 / 63)} + ${d5(1 / 61)} = ${d5(RRF[1])}. Chunk 6 was first and second: ${d5(1 / 61)} + ${d5(1 / 62)} = ${d5(RRF[5])}. Chunk 1 was second and third: ${d5(RRF[0])}. The fused order is ${RRF_ORDER.map((c) => `c${c + 1}`).join(', ')}. The top two now contain chunk 2, which the meaning list alone had missed.`}</p>
        <p>{`The 60 makes the slope gentle: first place is worth ${d5(1 / 61)}, tenth ${d5(1 / 70)}, so two tenth places (${d5(2 / 70)}) beat a lone first (${d5(1 / 61)}). Notice what fusion did not do: it still ranks the old chunk first, because both lists like it. It orders; it cannot know which page is current. That is the next stage's job, and later a metadata one. The page behind this idea is `}<L to="llms-genai/rag#hybrid-search">hybrid search</L>{'.'}</p>
      </>
    ),
    stage: at(4, <FuseMovie />),
    takeaway: `Fused scores: c6 ${d5(RRF[5])}, c2 ${d5(RRF[1])}, c1 ${d5(RRF[0])}; c2 enters the top two.`,
  },
  {
    title: 'Reranking: reading question and chunk together',
    body: (
      <>
        <p>{'So far each chunk was scored without looking at the question and the chunk together. A reranker does exactly that, one pair at a time, which is more careful and much more costly: the bi-encoder against cross-encoder cost is worked in '}<LL to="lc-search-learning-to-rank">search and learning to rank</LL>{'.'}</p>
        <p>{`Here we over-retrieve: ${CAND.length} candidates (${CAND.map((c) => `c${c + 1}`).join(', ')}) for ${KEEP} places. Reading each with the question gives scores (assumed, no real reranker was run): ${AFTER.map((c) => `c${c + 1} ${nt(CH[c].id === 'c2' ? 0.93 : CH[c].id === 'c6' ? 0.62 : CH[c].id === 'c1' ? 0.28 : 0.04, 2)}`).join(', ')}. The new order is ${AFTER.map((c) => `c${c + 1}`).join(', ')}, and the best ${KEEP} are ${KEPT.map((c) => `c${c + 1}`).join(', ')}. Chunk 2 moves to first because it states "48 hours" for a question about hours, and the damage chunk is cut.`}</p>
        <p>{`The cost is one model pass per pair: ${CAND.length} passes here, 1,000,000 for a million chunks, which is why the cheap searches come first and the reranker sees only a short list. The price of a short list is that the reranker can reorder only what it is given. Pulling three to five times more candidates than you keep leaves room for it to help.`}</p>
      </>
    ),
    stage: at(5, <RerankMovie />),
    takeaway: `${CAND.length} candidates, ${CAND.length} passes; c2 rises to first and the top ${KEEP} are ${KEPT.map((c) => `c${c + 1}`).join(', ')}. Scores assumed.`,
  },
  {
    title: 'Packing the context into a token budget',
    body: (
      <>
        <p>{`The model reads a limited window. Assume ${WINDOW} tokens, small on purpose. Reserve the instruction (${INSTR_N} words), the question (${Q_N}) and room for the answer (40): ${INSTR_N} + ${Q_N} + 40 = ${INSTR_N + Q_N + 40}. That leaves ${BUDGET} tokens for sources.`}</p>
        <p>{`Walk down the reranked list, counting each chunk with its header. Chunk 2: ${PACK[0].cost} tokens, fits, ${PACK[0].used} used. Chunk 6: ${PACK[1].cost}, ${PACK[0].used} + ${PACK[1].cost} = ${PACK[1].used}, fits. Chunk 1: ${PACK[2].cost}, ${PACK[1].used} + ${PACK[2].cost} = ${PACK[1].used + PACK[2].cost}, which is over ${BUDGET}, so it is left out. The context is c2 and c6, ${USED} of ${BUDGET} tokens, ${BUDGET - USED} spare.`}</p>
        <p>{`This greedy rule (take the next chunk in order, skip one that does not fit, keep trying smaller ones) is the usual one. The point is the pressure: all six chunks would have cost ${CH.reduce((t, c, i) => t + c.text.split(' ').length + `[${i + 1}] ${c.doc}, ${c.head}:`.split(' ').length, 0)} tokens and every token is paid for on every question. A bigger window raises the budget; it does not make a poor chunk better.`}</p>
      </>
    ),
    stage: at(6, <BudgetMovie />),
    takeaway: `${WINDOW} − ${INSTR_N + Q_N + 40} = ${BUDGET} for sources; c2 (${PACK[0].cost}) and c6 (${PACK[1].cost}) fit, c1 (${PACK[2].cost}) does not.`,
  },
  {
    title: 'The prompt, with citations',
    body: (
      <>
        <p>{`Now the prompt is assembled: the instruction ("Answer using only the sources below. Cite each claim like [1]. If the sources do not say, say so."), the two numbered sources, each with its page title and section, and the question. ${INSTR_N} + ${USED} + ${Q_N} = ${PROMPT_N} tokens, ${WINDOW - PROMPT_N} left for the answer against the 40 reserved.`}</p>
        <p>{'A good answer comes back as three claims: the refund must be asked for within 48 hours of the end of the ride [1]; after 48 hours none is given [1]; an older page said 7 days [2] but it is marked replaced. Each tag is the slot of a source in this prompt, so the system keeps a small map from slot to page and a reader can open the page behind any claim.'}</p>
        <p>{'The header earns its words here: it is how the model could tell that source 2 is a replaced page. Citations do one job, pointing at where a claim came from. They do not show that the claim is true or that the source says what the claim says, and a model can attach a tag to a made-up sentence. That is why the next step checks them. The wider craft of structuring prompts is on the '}<L to="llms-genai/prompt-engineering">prompt engineering</L>{' page.'}</p>
      </>
    ),
    stage: at(7, <PromptMovie />),
    takeaway: `Prompt = ${INSTR_N} + ${USED} + ${Q_N} = ${PROMPT_N} tokens; each [n] points at a slot, not at the truth.`,
  },
  {
    title: 'Grounding: is each claim in its source?',
    body: (
      <>
        <p className="lsn-definition"><b>Faithfulness</b> (also called groundedness) is the share of an answer's claims that the sources support. It does not ask whether the answer is right, only whether it stayed within what it was given.</p>
        <p>{`Take a draft answer with ${ANS_BAD.length} claims, all tagged [1]. Claim 1, within 48 hours of the end of the ride: found in source 1. Claim 2, after 48 hours no refund: found. Claim 3, the refund goes back to the card used to pay: found. Claim 4, refunds reach the card within 3 days: it appears in no source. Faithfulness = 3 ÷ 4 = ${d3(FAITH_BAD)}. The fix is to drop the claim or have the model say the sources do not state it, then check again.`}</p>
        <p>{'Faithful and correct are different things. An answer "within 7 days [1]", built from the replaced page, would pass this check and still be wrong today. And a correct answer from memory, with no source, would fail it. Here the check is a phrase match against the packed context; a real checker is usually a second model acting as judge, and it makes mistakes of its own. A third question, whether the answer addresses what was asked, is a separate score again.'}</p>
      </>
    ),
    stage: at(8, <GroundMovie />),
    takeaway: `3 of ${ANS_BAD.length} claims supported: faithfulness ${d3(FAITH_BAD)}; faithful is not the same as correct.`,
  },
  {
    title: 'Three ways it breaks',
    body: (
      <>
        <p>{`Retrieval miss. Ask "Can I get my cash returned for a bike trip?" Chunk 2 shares no word with it, so its keyword score is 0 and it falls out of the top three (c1, c4 and c3 come back); the refund rule is simply not in the prompt, and context recall for this question is 0 ÷ 1 = 0. By meaning (an assumed vector) chunk 2 has the highest cosine, .978. This is what the fusion step buys, and no wording of the prompt can repair a missing chunk.`}</p>
        <p>{'Lost in the middle. Five chunks arrive as c3, c1, c2, c5, c6, so the one that is needed sits in slot 3 of 5. Long prompts are often used less well in the middle than at the two ends. A cheap response is edge order: best chunk first, second best last, the weakest in the middle, which puts c2 in slot 1. I would treat that as something to test on your own prompts, not as a guaranteed gain.'}</p>
        <p>{`Conflicting sources. The 2025 page says 48 hours; the replaced 2023 page says 7 days, which is 7 × 24 = ${HOURS_OLD} hours, ${HOURS_OLD} − ${HOURS_NEW} = ${HOURS_GAP} hours apart. Each is faithful to its own page and only one is true today. The header carries the title and the year, the answer follows the newer one and mentions the older, and the best fix is upstream: do not index replaced pages at all. More on failure causes is on the `}<L to="llms-genai/rag#common-failure-modes">RAG page</L>{'.'}</p>
      </>
    ),
    stage: at(9, <FailMovie />),
    takeaway: `A miss gives recall 0; the middle slot hides c2; ${HOURS_OLD} against ${HOURS_NEW} hours needs a newer-wins rule.`,
  },
  {
    title: 'Evaluation on a tiny set, by hand',
    body: (
      <>
        <p>{`Three scores, each answering a different question. Context precision: of the chunks returned, how many were relevant. Context recall: of the relevant chunks, how many came back. Faithfulness: step 9. And whether the answer is correct, which a person (or a judge model) decides.`}</p>
        <p>{`Question 6 is "How far does the battery go and can I charge it wet?" It needs two chunks, c4 and c5. Keyword search returned ${e6.top.join(', ')}: ${e6.rel} of the ${EK} returned are relevant, so precision = ${e6.rel} ÷ ${EK} = ${d3(e6.prec)}; ${e6.rel} of ${e6.gold.length} needed came back, so recall = 1. The answer made ${e6.claims} claims, all supported, faithfulness 1, and a reader (assumed) called it correct.`}</p>
        <p>{`Across six questions: mean precision ${d3(EV_MEAN.prec)}, recall ${d3(EV_MEAN.rec)}, faithfulness ${d3(EV_MEAN.faith)}, ${EV.filter((e) => e.correct).length} of 6 correct. The table tells you which stage to fix. Question 5 has recall 0, so no answer could be right, and the model made one up (faithfulness .5). Question 2 has recall 1 and faithfulness 1 but is wrong: it quoted 48 hours from the refund chunk for a question about rentals. With k = 3 and one relevant chunk, precision cannot exceed .333, so do not chase precision at a fixed k. Six questions are a demonstration, not a test set; a real one is far larger and includes questions with no answer. Tools that automate these scores are on the `}<L to="llms-genai/rag#evaluating-rag">RAG page</L>{' and in '}<LL to="lc-evaluation-and-serving">evaluation and serving</LL>{'.'}</p>
      </>
    ),
    stage: at(10, <EvalMovie />),
    takeaway: `Q6: precision ${d3(e6.prec)}, recall 1. Over 6: recall ${d3(EV_MEAN.rec)}, correct ${EV.filter((e) => e.correct).length}/6; Q5's recall is ${e5.rec}.`,
  },
  {
    title: 'A seeded experiment: chunk size against k',
    body: (
      <>
        <p>{`By hand first. In the toy world, facts are 8 words and every sentence starts at a multiple of 4. A 16-word chunk starts at 0, 4, 8 or 12 words into a fact's position, and the whole fact fits only for the starts 0, 4 and 8: 3 of 4 = ${ceil(16)}. That is a ceiling that no k can lift. Size 32: 7 of 8 = ${ceil(32)}. Size 64: ${ceil(64)}; size 128: ${ceil(128)}. Overlap lets two chunks cover every cut.`}</p>
        <p>{`Then I measured it: ${SEEDS} seeded worlds of ${NDOC} pages of ${DOCLEN} words with 6 facts each, ${NQ} questions per world, searched with real BM25. With no overlap and k = 8, recall is ${d3(g(16, 0, K).m)} at size 16, ${d3(g(32, 0, K).m)} at 32, ${d3(g(64, 0, K).m)} at 64 and ${d3(g(128, 0, K).m)} at 128, each within a point of its ceiling. A whole page (240 words) escapes the ceiling but loses at k = 1 (${d3(g(240, 0, 0).m)}, ± ${d3(g(240, 0, 0).sd)}) and reaches ${f2(g(240, 0, 2).m, 3)} by k = 3. Size 32 with overlap 8 gives ${d3(g(32, 8, 0).m)} at k = 1 and ${d3(g(32, 8, 1).m)} at k = 2.`}</p>
        <p>{`The cost view is where it gets interesting: at k = 2 a whole page sends 480 words for ${d3(g(240, 0, 1).m)}, size 32 with overlap sends 64 for ${d3(g(32, 8, 1).m)}. I would not read that as "use 32 words". The toy matches words only, with no paraphrase, no dense search and no reranker; a fact counts as found whenever one returned chunk holds its whole sentence, whether or not the model could answer from 32 words. What carries over is narrower: a cut fact is a ceiling that more chunks do not lift, overlap is what lifts it, and the comparison has to be measured on your own pages.`}</p>
      </>
    ),
    stage: at(11, <SweepMovie />),
    takeaway: `Ceilings ${ceil(16)}, ${ceil(32)}, ${ceil(64)}, ${ceil(128)}; measured within a point. Size 32 + overlap 8: ${d3(g(32, 8, 1).m)} at k = 2 for 64 words.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why search before generating?</dt><dd>The corpus will not fit in the window and the model never saw it. The three pages here were {CORPUS_N} words, a million would be {ci(1e9)} tokens (assumed), so only the matching sentences go in.</dd></dl>
        <dl className="lsn-qa"><dt>What does chunking risk?</dt><dd>A cut through the answer. Fixed {FIX} split the {SPAN_N}-word sentence in two; overlap {OVL} or headings kept it whole. In the toy sweep a 16-word chunk could never beat {ceil(16)} at any k.</dd></dl>
        <dl className="lsn-qa"><dt>Dense or keyword search?</dt><dd>Both. By meaning the right chunk was rank {DENSE_RANK[1]}; by words it was rank 1 because of "hours". A question in other words scores 0 by words and was caught by meaning.</dd></dl>
        <dl className="lsn-qa"><dt>How are two ranked lists fused?</dt><dd>By places, with 1 ÷ ({RK} + place), since scores are on different scales. Chunk 2 got {d5(RRF[1])} and joined the top two.</dd></dl>
        <dl className="lsn-qa"><dt>Why rerank, and why not rerank everything?</dt><dd>It reads question and chunk together, so it is more accurate and costs a pass per pair: {CAND.length} here, a million for a million chunks. It only reorders what it is given.</dd></dl>
        <dl className="lsn-qa"><dt>How do you decide what goes in the prompt?</dt><dd>Subtract the instruction, question and answer reserve from the window ({WINDOW} − {INSTR_N + Q_N + 40} = {BUDGET}) and pack chunks in rerank order. c2 and c6 fit ({USED} tokens); c1 did not.</dd></dl>
        <dl className="lsn-qa"><dt>Faithful or correct?</dt><dd>Different checks. Faithfulness was {d3(FAITH_BAD)} for the draft with one invented claim; an answer from the replaced page can be faithful and wrong. Check recall first: a question with recall 0 cannot be answered rightly.</dd></dl>
        <dl className="lsn-qa"><dt>Which failures should you look for?</dt><dd>A retrieval miss, the needed chunk in the middle of a long prompt, and conflicting sources ({HOURS_OLD} against {HOURS_NEW} hours). Related: <L to="llms-genai/rag">the page this lesson follows</L>, <LL to="lc-fine-tuning-embedding-models">fine-tuning embedding models</LL>.</dd></dl>
      </>
    ),
    stage: at(12, <RunMovie rows={r13} />),
    takeaway: 'Pages, chunks, vectors and words, fusion, rerank, budget, prompt, grounding, three failures, evaluation, the sweep.',
  },
];


export default function LcRag({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS_} next={next} />;
}
