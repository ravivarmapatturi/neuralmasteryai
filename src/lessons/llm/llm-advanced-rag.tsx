import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { RagMap } from '../rag/RagStory';
import Tex from '../Tex';
import { f2, SENTS } from '../three/llm/ChunkingScenes';
import { cost, CostMovie, HANDBOOK, HYDE, HydeMovie, K, LONG_TOK, METHODS, MULTI, PER_DAY, PRICE_PER_M, QueryMovie, RAG_TOK, REWRITE, VAGUE } from '../three/llm/AdvancedRagScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [orig, rew, multi, hyde] = METHODS;

const FLOW = ['What\'s added', 'Bad questions', 'Rewriting', 'Multi-query', 'HyDE', 'Long context', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="advanced rag flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: "What 'advanced RAG' adds to the basic pipeline",
    body: (
      <>
        <p className="lsn-definition"><b>Advanced RAG</b> is the set of techniques that improve retrieval beyond a single search with the user's raw question: rewriting the query, searching with several reformulations, searching with a hypothetical answer (HyDE), re-ranking, and deciding when a long context window should replace retrieval.</p>
        <p><b>In plain words:</b> before searching, we fix up the question so the search finds the right pages, and sometimes we skip search and just paste in everything.</p>
        <p><b>Basic RAG</b> embeds the user's question exactly as typed and searches once. That fails in predictable ways:</p>
        <ul>
          <li>the question is vague ("what about leave?");</li>
          <li>it uses different words than the documents ("vacation" vs "leave");</li>
          <li>it needs facts spread across several chunks.</li>
        </ul>
        <p><b>Advanced RAG</b> is the set of techniques that fix these failures without changing the documents. Most act on the highlighted box, <i>before</i> the question is embedded:</p>
        <ul>
          <li><b>query rewriting</b> turns a vague question into a precise search query;</li>
          <li><b>multi-query</b> searches several phrasings and fuses the results;</li>
          <li><b>HyDE</b> searches with a hypothetical answer instead of the question.</li>
        </ul>
        <p>The last step asks when you should skip retrieval altogether and use a long context window.</p>
      </>
    ),
    stage: at(0, <QueryMovie />),
    extra: { label: 'Pipeline map', node: <div className="rag-stage"><RagMap active="Embed question" /></div> },
    takeaway: 'Advanced RAG improves the query and the retrieval step; most fixes happen before the question is embedded.',
  },
  {
    title: 'Bad questions make bad retrieval',
    body: (
      <>
        <p>{`Real users type fragments. On the leave policy someone asks "${VAGUE}" The answer is S9, "${SENTS[8].t}"`}</p>
        <p>{`Embedded as typed, the question is pure "carryover" in our toy space. Retrieval ranks S10 "${SENTS[9].t}" first and S9 only rank ${orig.gold} (cosine ${f2(orig.gsim)}). The index is fine and the embedding model is fine: the search text is the problem. Advanced RAG mostly means changing what we search with.`}</p>
      </>
    ),
    stage: at(1, <QueryMovie />),
    takeaway: 'Retrieval quality is capped by the text you search with.',
  },
  {
    title: 'Query rewriting',
    body: (
      <>
        <p>Before retrieval, ask an LLM to rewrite the user's message into a complete, standalone question, using the chat history if there is one (this also resolves "it" and "that" in follow-up questions).</p>
        <p>{`Rewrite: "${REWRITE}" It adds the words a policy would use. S9 moves to rank ${rew.gold}, cosine ${f2(rew.gsim)}. Cost: one small LLM call before every search.`}</p>
      </>
    ),
    stage: at(2, <QueryMovie start={1} />),
    takeaway: 'Rewrite vague or conversational input into a standalone question.',
  },
  {
    title: 'Multi-query: several phrasings, fused',
    body: (
      <>
        <p>{`Generate several rewrites, retrieve for each, and fuse the lists with RRF (from the re-ranking lesson). Ours: ${MULTI.map((m) => `"${m}"`).join(', ')}.`}</p>
        <p>{`Honest result: the fused list's top 3 contains all three carryover sentences, but S9 is rank ${multi.gold}, because S8 "Unused leave expires" ranks high for several phrasings and RRF rewards agreement. Multi-query buys recall (coverage of different readings of the question), not precision. Pair it with a larger k or a re-ranker.`}</p>
      </>
    ),
    stage: at(3, <QueryMovie start={2} />),
    takeaway: 'Multi-query widens recall across interpretations; it does not pick the winner.',
  },
  {
    title: 'HyDE: search with a fake answer',
    body: (
      <>
        <p><b>HyDE</b> (Hypothetical Document Embeddings, Gao et al. 2022) asks an LLM to write a plausible answer, without retrieval, and embeds that instead of the question. The fake answer may be wrong in its details, but it is written like the documents, so it lands near real answers.</p>
        <p>{`Hypothetical answer: "${HYDE}" Its cosine with S9 is ${f2(hyde.gsim)} (question: ${f2(orig.gsim)}), and S9 is rank ${hyde.gold}. The stage shows why: its 8 concept numbers have the same shape as S9's.`}</p>
        <Tex block>{String.raw`\text{retrieve}\big(E(\text{LLM}(q))\big) \text{ instead of } \text{retrieve}\big(E(q)\big)`}</Tex>
        <p>Risk: if the model's guess is confidently wrong about the topic, HyDE retrieves the wrong neighbourhood. Only the retrieved real chunks go into the final prompt, never the fake answer.</p>
      </>
    ),
    stage: at(4, <HydeMovie />),
    takeaway: 'HyDE matches answer to answer, which is easier than question to answer.',
  },
  {
    title: 'When long context beats RAG',
    body: (
      <>
        <p>{`Models with 100k to 1M-token windows tempt you to skip retrieval and paste everything. For a ${HANDBOOK.toLocaleString()}-token handbook that is ${LONG_TOK.toLocaleString()} input tokens per question, against ${RAG_TOK.toLocaleString()} for ${K} chunks of 300 tokens. At an assumed $${PRICE_PER_M} per million input tokens: $${cost(LONG_TOK).toFixed(2)} vs $${cost(RAG_TOK).toFixed(4)} per question, or $${(cost(LONG_TOK) * PER_DAY).toFixed(0)} vs $${(cost(RAG_TOK) * PER_DAY).toFixed(0)} per ${PER_DAY.toLocaleString()} questions, before latency.`}</p>
        <ul className="lsn-defs">
          <li style={def('#b91c1c')}><b>Long context wins</b>Small or single documents, questions that need the whole text (summarise, compare sections), low query volume. Prompt caching cuts the repeat cost.</li>
          <li style={def('#15803d')}><b>RAG wins</b>Corpora bigger than any window, high volume, fresh data, per-user permissions, and citations. Models also use the middle of very long prompts less reliably ("lost in the middle", Liu et al. 2023).</li>
        </ul>
      </>
    ),
    stage: at(5, <CostMovie />),
    takeaway: 'Long context trades money and latency for simplicity; measure both on your workload.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is query rewriting and when do you need it?</dt><dd>An LLM turns the raw message (vague, conversational, with pronouns) into a standalone search query. Needed in chat, where follow-ups depend on history.</dd></dl>
        <dl className="lsn-qa"><dt>How does HyDE work and what is its risk?</dt><dd>Generate a hypothetical answer, embed it, retrieve real chunks near it. Answer-like text matches documents better; a wrong-topic hallucination retrieves the wrong area.</dd></dl>
        <dl className="lsn-qa"><dt>Multi-query vs a single rewrite?</dt><dd>Multi-query covers several interpretations and fuses with RRF: better recall for ambiguous questions, more retrieval calls, and it still needs a re-ranker for the top.</dd></dl>
        <dl className="lsn-qa"><dt>With 1M-token context windows, is RAG dead?</dt><dd>{`No: cost scales with tokens (here ${(LONG_TOK / RAG_TOK).toFixed(0)}× more per question), latency grows, corpora exceed windows, and citations and access control need retrieval. Long context is great for small, whole-document tasks.`}</dd></dl>
        <dl className="lsn-qa"><dt>Name other advanced RAG techniques.</dt><dd>Parent-document retrieval (retrieve small, return the larger parent), metadata filters, step-back questions, query decomposition for multi-part questions, and re-ranking.</dd></dl>
      </>
    ),
    stage: at(6, <CostMovie />),
    takeaway: 'Fix the query (rewrite, multi-query, HyDE) and choose RAG vs long context by cost and task.',
  },
];

export default function AdvancedRag({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
