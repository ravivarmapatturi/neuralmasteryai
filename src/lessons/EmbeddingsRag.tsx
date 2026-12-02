import { useMemo, useState } from 'react';
import LessonShell, { type LessonStep } from './LessonShell';
import {
  GroundedAnswerMovie,
  HybridRerankMovie,
  IngestMovie,
  KnobsMovie,
  MeaningSpaceMovie,
  NoDocsMovie,
  QuerySearchMovie,
  TwoPipelinesMovie,
} from './three/RagScenes';

const DEFAULT_DOC =
  'Employees leaving the company or changing roles must return their work laptop, charger, and badge within 14 days of their last day. Ship equipment using the prepaid label from IT policy page 6, or drop it off at reception. Office wifi passwords expire every 90 days and can be reset in the IT portal.';

const CHIP_COLORS = ['#dbeafe', '#dcfce7', '#fef3c7', '#fce7f3', '#ede9fe', '#ccfbf1'];

function splitWordChunks(text: string, size: number): { words: string[]; chunks: { text: string; count: number }[] } {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const step = Math.max(1, size);
  const chunks: { text: string; count: number }[] = [];
  for (let k = 0; k < words.length; k += step) {
    const slice = words.slice(k, k + step);
    chunks.push({ text: slice.join(' '), count: slice.length });
  }
  return { words, chunks };
}

/* ---------- step 3 extra: paste text and split into chunks ---------- */
function ChunkerStage() {
  const [text, setText] = useState(DEFAULT_DOC);
  const [chunkWords, setChunkWords] = useState(12);
  const { words, chunks } = useMemo(() => splitWordChunks(text, chunkWords), [text, chunkWords]);

  return (
    <div className="lsn-tok">
      <label className="lsn-field">
        <span>Paste any text:</span>
        <textarea rows={4} maxLength={1200} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <label className="lsn-field lsn-field--range">
        <span>
          Chunk size: <b>{chunkWords} words</b>
        </span>
        <input type="range" min={4} max={30} step={1} value={chunkWords} onChange={(e) => setChunkWords(Number(e.target.value))} />
      </label>
      <div className="lsn-chips" aria-label="Document chunks">
        {chunks.map((ch, k) => (
          <span key={k} className="lsn-chip lsn-chip--chunk" style={{ background: CHIP_COLORS[k % CHIP_COLORS.length] }}>
            <small>
              Chunk {k + 1} · {ch.count} {ch.count === 1 ? 'word' : 'words'}
            </small>
            <span>{ch.text}</span>
          </span>
        ))}
      </div>
      <p className="lsn-stats">
        {words.length} words → <b>{chunks.length} {chunks.length === 1 ? 'chunk' : 'chunks'}</b>
      </p>
      <p className="lsn-note">
        This toy splitter cuts strictly by word count without running embeddings. Real systems often overlap neighbouring chunks slightly so a key fact is not split across two pieces.
      </p>
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'The model has never read your documents',
    body: (
      <p>
        An employee asks, "How many days do I have to return a work laptop?" Because the model only knows what was in its
        public training data, it guesses a common policy and answers "30 days." The true rule, "14 days," is sitting on
        page 6 of your internal IT policy, which the model has never seen. Without a way to look up your files, an LLM
        guesses what sounds plausible.
      </p>
    ),
    stage: <NoDocsMovie />,
    takeaway: 'A base model knows what it trained on, not what lives in your company documents.',
  },
  {
    title: 'Meaning becomes coordinates',
    body: (
      <p>
        Keyword matching misses when two people use different words for the same idea. An embedding model turns a phrase
        into a list of numbers, placing similar meanings near each other in 3D space. Phrases like "return a laptop,"
        "send back company computer," and "device return deadline" cluster tightly together, while "office wifi
        password" and "lunch menu" sit far away. Cosine similarity measures how closely two points align, from 0 to 1.
      </p>
    ),
    stage: <MeaningSpaceMovie />,
    takeaway: 'Embeddings turn meaning into geometry so similar ideas land close together.',
  },
  {
    title: 'Ingestion: chunk, embed, store',
    body: (
      <p>
        Before anyone asks a question, you prepare your files in an indexing step. A splitter cuts each document page
        into smaller chunks so each piece holds one focused topic. Then an embedding model converts every chunk into a
        vector arrow and saves it in a vector index. Try pasting your own paragraph on the second tab to see how chunk
        size changes the split.
      </p>
    ),
    stage: <IngestMovie />,
    extra: { label: '✎ Try it yourself', node: <ChunkerStage /> },
    takeaway: 'Chunking keeps each stored vector focused on one idea instead of an entire manual.',
  },
  {
    title: 'Query time: find the nearest chunks',
    body: (
      <p>
        When the employee asks, "How many days do I have to return a work laptop?", the system embeds that question with
        the exact same embedding model. It shoots the resulting vector arrow into the stored point cloud and measures
        cosine similarity against every chunk. Only the top 3 nearest chunks (top-k = 3), including IT policy page 6,
        light up while the rest fade out.
      </p>
    ),
    stage: <QuerySearchMovie />,
    takeaway: 'Retrieval at question time is nearest-neighbour search in the same embedding space.',
  },
  {
    title: 'Add the chunks to the prompt, then answer',
    body: (
      <p>
        Now the retrieved passages join the question inside one tall prompt. That combined prompt goes straight into the
        model, just like any other message. Reading page 6 directly inside its input, the model replies "14 days (IT
        policy p.6)" instead of guessing. That two-step loop is Retrieval-Augmented Generation, or RAG.
      </p>
    ),
    stage: <GroundedAnswerMovie />,
    takeaway: 'RAG does not retrain the model; it hands the model the right pages right in the prompt.',
  },
  {
    title: 'Hybrid search and reranking',
    body: (
      <p>
        Pure vector search handles synonyms nicely, yet it can stumble over exact error codes, form IDs, or names.
        Hybrid search runs keyword search (BM25) and vector search side by side, then merges both ranked lists into one
        pool. A reranker reads the question alongside each candidate card and reorders the pool so the strongest 3
        passages go to the model.
      </p>
    ),
    stage: <HybridRerankMovie />,
    takeaway: 'Combine keywords and vectors for recall, then use a reranker for precision.',
  },
  {
    title: 'The knobs that decide quality',
    body: (
      <p>
        Two settings control most retrieval mistakes: chunk size and top-k. Tiny chunks pinpoint a single line, yet
        they can strip away the surrounding sentence that explains it. Large chunks keep more context, yet extra topics
        blur the vector and bloat the prompt. Move both sliders below to see how the chunks and prompt budget shift.
      </p>
    ),
    stage: <KnobsMovie />,
    takeaway: 'Every RAG system balances chunk precision, surrounding context, and prompt size.',
  },
  {
    title: 'Two pipelines, one answer',
    body: (
      <p>
        In practice, RAG splits into two separate loops that meet at the vector index. On the left, an offline
        ingestion loop runs whenever documents change: pages become chunks, vectors, and index entries. On the right, an
        online loop runs for every user question: embed, search the index, build the prompt, and answer with facts.
      </p>
    ),
    stage: <TwoPipelinesMovie />,
    takeaway: 'Index your files offline ahead of time so user questions stay fast and grounded online.',
  },
];

export default function EmbeddingsRag({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
