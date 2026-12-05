import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { f2, SENTS } from '../three/llm/ChunkingScenes';
import { PipelineMovie, PromptMovie, runRag, TOPK } from '../three/llm/RagPipelineScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [r0, r1, r2] = [0, 1, 2].map(runRag);

const STEPS: LessonStep[] = [
  {
    title: 'Why retrieval-augmented generation',
    body: (
      <>
        <p>A language model only knows what was in its training data, frozen at a cutoff, and it will happily invent a plausible leave policy. <b>Retrieval-augmented generation (RAG)</b> (Lewis et al. 2020) fixes that at answer time: find the relevant passages in your own documents and put them in the prompt, so the model answers from evidence it can cite.</p>
        <ul className="lsn-defs">
          <li style={def('#1d4ed8')}><b>Offline (indexing)</b>Ingest documents, chunk them, embed every chunk, store vectors plus text in an index. Done once, refreshed when documents change.</li>
          <li style={def('#be185d')}><b>Online (per question)</b>Embed the question, retrieve the top-k chunks, assemble the prompt, generate.</li>
        </ul>
        <p>No retraining: updating knowledge means re-indexing a document.</p>
      </>
    ),
    stage: <PipelineMovie />,
    takeaway: 'RAG = look up evidence first, then answer from it.',
  },
  {
    title: 'Indexing: ingest, chunk, embed, store',
    body: (
      <>
        <p>Our pipeline uses the leave policy from the chunking lesson. Its sentences are short, so each of the 10 sentences is one chunk with an id (S1 to S10). Each chunk is embedded with the toy 8-concept model and stored next to its text and id.</p>
        <p>In production the same steps use a document parser (PDF, HTML), a chunker with metadata (source, section, date), an embedding model, and a vector database from the indexing lesson.</p>
      </>
    ),
    stage: <PipelineMovie />,
    takeaway: 'Index = chunk text + id + metadata + vector.',
  },
  {
    title: 'Retrieval at question time',
    body: (
      <>
        <p>{`The question is embedded with the same model (the purple bars are its real 8 numbers) and compared with every stored vector. We keep the top ${TOPK}.`}</p>
        <p>{`"${r0.Q.q}" retrieves ${r0.top.map((i) => SENTS[i].id).join(' and ')} (cos ${f2(r0.s[r0.top[0]])} and ${f2(r0.s[r0.top[1]])}). The holiday question retrieves ${r1.top.map((i) => SENTS[i].id).join(' and ')}. Both have the answer chunk at rank 1.`}</p>
        <Tex block>{String.raw`\text{context} = \operatorname{top-}k_{\,c \in \text{index}} \cos\big(E(q), E(c)\big)`}</Tex>
      </>
    ),
    stage: <PipelineMovie />,
    takeaway: 'Same embedding model for question and chunks; keep the top k.',
  },
  {
    title: 'Augment the prompt, generate with citations',
    body: (
      <>
        <p>{`The retrieved chunks are pasted into a prompt template with their ids, under an instruction to answer only from them and cite. The whole prompt here is about ${r0.promptWords} words. The stage shows it line by line.`}</p>
        <p>Our generator is deliberately simple: it quotes the best chunk and cites its id, which is exactly the information a real model would have. Citations let a reader (or an automatic check) verify every claim against its source, and "if it is not there, say so" gives the model permission to refuse instead of guessing.</p>
      </>
    ),
    stage: <PromptMovie />,
    takeaway: 'Context with ids + "answer only from context" + citations = a checkable answer.',
  },
  {
    title: 'The failure case: wrong chunk, wrong answer',
    body: (
      <>
        <p>{`Pick "${r2.Q.q}". Retrieval returns ${r2.top.map((i) => SENTS[i].id).join(' and ')}; the answer chunk ${SENTS[r2.Q.gold].id} ("${SENTS[r2.Q.gold].t}") is rank ${r2.goldRank}, just outside the top ${TOPK}. The model, faithfully following the context, answers "${SENTS[r2.top[0]].t}" and implies "no". The citation is real, the answer is wrong.`}</p>
        <p>This is the most common RAG failure: the generator is grounded, but in the wrong evidence. Fixes live upstream: bigger k with a re-ranker (previous lesson), better chunks, and query rewriting (next lesson). That is why RAG evaluation scores retrieval and generation separately.</p>
      </>
    ),
    stage: <PromptMovie />,
    takeaway: 'Most RAG errors are retrieval errors that look like confident answers.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Walk through a RAG pipeline.</dt><dd>Offline: parse, chunk, embed, index. Online: embed query, retrieve top-k (often hybrid + re-rank), build prompt with chunk ids, generate with citations, optionally verify.</dd></dl>
        <dl className="lsn-qa"><dt>RAG or fine-tuning for company knowledge?</dt><dd>RAG for facts that change or must be cited; fine-tuning for style, format or skills. They combine well.</dd></dl>
        <dl className="lsn-qa"><dt>Why must the query use the same embedding model as the index?</dt><dd>Different models produce different vector spaces; cosines between them are meaningless. Changing models means re-embedding the corpus.</dd></dl>
        <dl className="lsn-qa"><dt>How do you reduce hallucination in RAG?</dt><dd>Instruct "answer only from context, else say you don't know", require citations, check claims against chunks (faithfulness), and improve retrieval recall.</dd></dl>
        <dl className="lsn-qa"><dt>{`What went wrong in the vacation question?`}</dt><dd>{`Retrieval ranked the gold chunk ${r2.goldRank}, outside top-${TOPK}; the generator was faithful to the wrong context. Raising k, re-ranking or rewriting the query fixes it.`}</dd></dl>
      </>
    ),
    stage: <PromptMovie />,
    takeaway: 'Index offline, retrieve online, ground and cite, debug retrieval first.',
  },
];

export default function RagPipeline({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
