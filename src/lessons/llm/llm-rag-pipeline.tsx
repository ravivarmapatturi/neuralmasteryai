import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import RagFlow from '../rag/RagFlow';
import { RagMap } from '../rag/RagStory';
import RagPipelineIso from '../three/llm/RagPipelineIso';
import { QUESTION, recursiveSplit, holdsAnswer } from '../rag/ragWorld';

const chunks = recursiveSplit(200, 20);
const answerChunk = chunks.findIndex(holdsAnswer) + 1;

const FLOW = ['Overview', 'Load', 'Chunk', 'Embed', 'Store', 'Embed query', 'Search', 'Prompt', 'Answer', 'Failure', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="rag pipeline flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The whole pipeline, one question',
    body: (
      <>
        <p className="lsn-definition">A <b>RAG pipeline</b> is the end-to-end system behind retrieval-augmented generation. <b>Indexing</b> loads, chunks, embeds and stores documents ahead of time; <b>querying</b> embeds each question, retrieves the most relevant chunks, adds them to the prompt and generates a grounded, cited answer.</p>
        <p><b>In plain words:</b> we prepare the documents once by cutting them into pieces and filing them by meaning, then for each question we pull out the best pieces and let the model answer from them.</p>
        <p>This lesson runs one complete RAG system end to end and opens every box. It is the same leave policy and the same question as the rest of the module: <b>"{QUESTION}"</b></p>
        <p>The pipeline has two phases, and each step of this lesson moves one stage along the rail at the top of the picture.</p>
        <ul>
          <li><b>Indexing</b> (blue) runs ahead of time: load the documents, chunk them, embed the chunks, store them in an index.</li>
          <li><b>Querying</b> (green) runs on every question: embed the question, search the top-k chunks, build the prompt, generate the answer.</li>
        </ul>
      </>
    ),
    stage: at(0, <RagPipelineIso />),
    extra: { label: 'Map', node: <div className="rag-stage"><RagMap /></div> },
    takeaway: 'Indexing prepares the knowledge once; querying uses it on every question.',
  },
  {
    title: '1 · Load the documents',
    body: (
      <>
        <p>Indexing starts with a <b>loader</b>, which reads each source into plain text and keeps metadata: the file name, the section, the date, and who may see it. Real systems ingest PDFs, web pages, Markdown, Confluence or SharePoint pages and database exports, each with its own parser.</p>
        <p>Our corpus is one Markdown file. Loading is boring when it works and painful when it does not. Scanned PDFs need OCR, tables need a layout parser, and missing metadata cannot be added later, so it is worth getting right here.</p>
      </>
    ),
    stage: at(1, <RagFlow stage="docs" />),
    inMovie: false,
    takeaway: 'Load text plus metadata (source, section, permissions); everything later depends on it.',
  },
  {
    title: '2 · Chunk',
    body: (
      <>
        <p>{`The text is cut into chunks, the units we embed and retrieve. Here we use recursive character splitting (chunk_size 200, chunk_overlap 20), which cuts at paragraph and sentence boundaries. The policy becomes ${chunks.length} chunks, and the answer sentence sits whole in chunk ${answerChunk}.`}</p>
        <p>Every chunk keeps a pointer back to its document and section, so the answer can cite it later.</p>
      </>
    ),
    stage: at(2, <RagFlow stage="chunk" />),
    inMovie: false,
    takeaway: 'Chunks are the searchable units; good boundaries keep each fact whole.',
  },
  {
    title: '3 · Embed every chunk',
    body: (
      <>
        <p>An <b>embedding model</b> turns each chunk into a vector, a list of numbers that captures its meaning. Texts about the same thing get vectors that point the same way.</p>
        <p>Real embedding models (OpenAI text-embedding-3, BGE, E5, Cohere embed) output 384 to 3,072 unlabelled numbers. To make this visible, our toy model outputs 8 numbers on named axes, such as <i>request</i>, <i>approval</i> and <i>timing</i>. Darker cells mean a stronger link to that concept.</p>
      </>
    ),
    stage: at(3, <RagFlow stage="embed" />),
    inMovie: false,
    takeaway: 'Embedding: text in, meaning vector out. Similar meaning, similar direction.',
  },
  {
    title: '4 · Store in a vector index',
    body: (
      <>
        <p>Each vector is stored with its chunk text and metadata in a <b>vector database</b> or index. Indexing is now done, and it only reruns when documents change.</p>
        <p>With a handful of rows we can compare a question with every vector exactly. At millions of rows that is too slow, so the index uses an approximate structure such as HNSW (a layered graph) or IVF (clusters). These find nearly the same neighbours in milliseconds.</p>
      </>
    ),
    stage: at(4, <RagFlow stage="index" />),
    inMovie: false,
    takeaway: 'The index holds vector + text + metadata per chunk; approximate indexes keep search fast at scale.',
  },
  {
    title: '5 · Embed the question',
    body: (
      <>
        <p>Now a user asks the question. The querying phase starts by embedding the question with the <b>same embedding model</b> used for the chunks. Two models would produce numbers that mean different things, and comparing them would be meaningless.</p>
        <p>Our question's vector loads mostly on <i>approval</i>, <i>timing</i> and <i>request</i>, the same concepts as the chunk that holds the answer.</p>
      </>
    ),
    stage: at(5, <RagFlow stage="query" />),
    inMovie: false,
    takeaway: 'Embed the question with the same model as the chunks, so the vectors are comparable.',
  },
  {
    title: '6 · Search: score every chunk, keep the top k',
    body: (
      <>
        <p>The index compares the question vector with the chunk vectors using <b>cosine similarity</b>: 1 means the same direction (same meaning) and 0 means unrelated. The chunks are ranked by score and the top <code>k</code> are kept.</p>
        <p>{`Chunk ${answerChunk}, which holds the answer, should rank first. Drag top_k: more chunks give a better chance of including the answer (recall), but also more text for the model to read and pay for. Production systems often retrieve 20–50 and then re-rank to 3–5 with a cross-encoder, as the Retrieval & Re-ranking lesson shows.`}</p>
      </>
    ),
    stage: at(6, <RagFlow stage="search" interactiveK />),
    inMovie: false,
    takeaway: 'Rank chunks by cosine similarity and keep the top k: k trades recall against prompt length.',
  },
  {
    title: '7 · Build the augmented prompt',
    body: (
      <>
        <p>This is the "augmented" in RAG. The prompt is assembled from three parts:</p>
        <ul>
          <li>an <b>instruction</b>: answer only from the context, cite the number, and say "I don't know" if the context does not contain the answer;</li>
          <li>the <b>retrieved chunks</b>, numbered and labelled with their source;</li>
          <li>the <b>question</b>.</li>
        </ul>
        <p>That is the exact text on the right. The instruction matters as much as retrieval: without "only from the context", the model may mix in its own guesses.</p>
      </>
    ),
    stage: at(7, <RagFlow stage="prompt" />),
    inMovie: false,
    takeaway: 'Prompt = grounding instruction + numbered retrieved chunks + the question.',
  },
  {
    title: '8 · Generate a grounded, cited answer',
    body: (
      <>
        <p>The LLM reads the prompt and writes the answer from the context, citing the chunk it used. The citation is what makes RAG trustworthy: a person (or an automatic check) can open context {`[${1}]`} and confirm the claim.</p>
        <p>The model is the same as in the closed-book exam. Only its input changed, and that turned a confident guess into a grounded answer.</p>
      </>
    ),
    stage: at(8, <RagFlow stage="answer" />),
    inMovie: false,
    takeaway: 'Same model, better input: the answer is grounded in retrieved text and cites it.',
  },
  {
    title: 'When a stage fails, everything after it fails',
    body: (
      <>
        <p>Now the same pipeline with one change: <b>fixed 100-character chunks</b> and <b>top_k = 1</b>. The answer sentence is cut across two chunks, so neither one holds it, and the single chunk retrieved does not contain the full answer.</p>
        <p>The LLM can only be as good as its context. Instructed correctly, it says it does not know, which is the right behaviour. A careless prompt would let it guess. Most bad RAG answers are retrieval or chunking failures, not model failures, which is why evaluation measures retrieval and generation separately.</p>
      </>
    ),
    stage: at(9, <RagFlow stage="answer" chunker="character-100" k={1} />),
    inMovie: false,
    takeaway: 'Debug RAG stage by stage: a chunking or retrieval failure cannot be fixed by the LLM.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Walk me through a RAG pipeline.</dt><dd>Indexing: load documents with metadata, chunk them, embed each chunk, store vectors with text and metadata in a vector index. Querying: embed the question with the same model, retrieve the top-k chunks by similarity (optionally re-rank), build a prompt with a grounding instruction and numbered chunks, and generate an answer with citations.</dd></dl>
        <dl className="lsn-qa"><dt>Why must the question use the same embedding model?</dt><dd>Vectors from different models live in different spaces; similarity between them is meaningless.</dd></dl>
        <dl className="lsn-qa"><dt>How do you choose k?</dt><dd>Larger k raises recall but lengthens and dilutes the prompt. Retrieve generously (20–50), re-rank, and pass 3–5, tuned on a labelled question set.</dd></dl>
        <dl className="lsn-qa"><dt>An answer is wrong. Where do you look first?</dt><dd>Check whether the right chunk was retrieved. If not, it's a chunking, embedding or retrieval problem. If it was retrieved but the answer is still wrong, look at the prompt and the generation (faithfulness).</dd></dl>
      </>
    ),
    stage: at(10, <RagFlow stage="search" />),
    inMovie: false,
    takeaway: 'Name every stage, why the same embedding model, how to pick k, and how to debug.',
  },
];

export default function RagPipeline({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
