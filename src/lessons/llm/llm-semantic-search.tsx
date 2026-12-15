import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { bm25, dense, HybridMovie, KeywordMovie, PipelineMovie, QUERIES, rank, rrf, SpaceMovie } from '../three/llm/SemanticSearchScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const qCode = QUERIES[1];
const denseRankCode = rank(dense(qCode.v)).indexOf(8) + 1;
const bCode = bm25(qCode.text);
const hybridRankCode = rank(rrf(rank(bCode).filter((i) => bCode[i] > 0), rank(dense(qCode.v)))).indexOf(8) + 1;

const FLOW = ['Keywords', 'Dense', 'Hybrid', 'Pipeline', 'Interview'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="semantic search flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Keyword search and where it breaks',
    body: (
      <>
        <p className="lsn-definition"><b>Semantic search</b> retrieves documents by meaning rather than exact words: the query and every document are embedded into the same vector space, and results are ranked by vector similarity to the query.</p>
        <p><b>In plain words:</b> search by meaning finds the right answer even when it uses different words than your question.</p>
        <p>A help centre has 12 answers. A user types "I paid but want my money returned". The right answer is A: "Refunds are issued to your card within 5 days".</p>
        <p>Classic search engines use <b>keyword scoring</b>. The standard formula, <b>BM25</b>, gives a document points for every query word it contains, more for rare words (inverse document frequency) and more for repeated ones (term frequency, with diminishing returns):</p>
        <Tex block>{String.raw`\text{BM25}(q, d) = \sum_{w \in q} \mathrm{IDF}(w)\cdot\frac{tf(w,d)\,(k_1+1)}{tf(w,d) + k_1\left(1 - b + b\,\frac{|d|}{\text{avgdl}}\right)}`}</Tex>
        <p>The query and answer A share no word ("money returned" vs "refunds issued"), so every score is 0. Keyword search cannot match meaning. Try the other queries: for "error E1042" it works perfectly.</p>
      </>
    ),
    stage: at(0, <KeywordMovie />),
    takeaway: 'Keyword search matches words, not meaning; paraphrases score zero.',
  },
  {
    title: 'Dense retrieval: search by meaning',
    body: (
      <>
        <p><b>Dense retrieval</b> uses an embedding model (previous lesson) to turn every document and the query into vectors, so that texts with similar meaning point in similar directions. Here the vectors are 3-D for display, with axes you can read: billing, account, delivery.</p>
        <p>To search, embed the query with the <b>same</b> model and rank documents by cosine similarity:</p>
        <Tex block>{String.raw`\cos(q, d) = \frac{q \cdot d}{\lVert q \rVert\,\lVert d \rVert}`}</Tex>
        <p>"I paid but want my money returned" lands in the billing region, and A is its nearest neighbour. Switch queries and watch the red arrow move and the ranking change. Real embedding models use 384 to 4,096 dimensions, but the idea is the same.</p>
      </>
    ),
    stage: at(1, <SpaceMovie />),
    takeaway: 'Dense retrieval: embed query and documents, return the nearest vectors.',
  },
  {
    title: 'Where dense search fails, and hybrid search',
    body: (
      <>
        <p>Embeddings capture meaning but blur exact details. For "error E1042" the dense ranking puts generic billing answers first and the exact answer I only at <b>#{denseRankCode}</b>, while BM25 puts it at #1. Codes, names, product IDs and rare words are the classic dense-retrieval blind spot.</p>
        <p><b>Hybrid search</b> runs both and merges the two ranked lists. The most common merge is <b>reciprocal rank fusion (RRF)</b>, which only needs ranks, not comparable scores:</p>
        <Tex block>{String.raw`\text{RRF}(d) = \sum_{\text{lists}} \frac{1}{k + \text{rank}(d)}, \qquad k = 60`}</Tex>
        <p>{`With RRF, answer I is ranked #${hybridRankCode} for "error E1042", and the paraphrased queries still work. Switch query and method to compare all three.`}</p>
      </>
    ),
    stage: at(2, <HybridMovie />),
    takeaway: 'Dense for meaning, keywords for exact terms; hybrid (RRF) gets both.',
  },
  {
    title: 'The search pipeline',
    body: (
      <>
        <p>A semantic search system has two halves:</p>
        <ul className="lsn-defs">
          <li style={def('#475569')}><b>Offline (indexing)</b>Split documents into chunks, embed each chunk once, store the vectors in a vector index.</li>
          <li style={def('#b91c1c')}><b>Online (querying)</b>Embed the query with the same model, find the nearest vectors, return the top-k chunks.</li>
        </ul>
        <p>With millions of chunks, comparing the query against every vector is too slow, so vector databases use approximate nearest-neighbour indexes (HNSW, IVF), covered in the vector-index lesson. A re-ranker can then reorder the top results more precisely (retrieval and re-ranking lesson).</p>
      </>
    ),
    stage: at(3, <PipelineMovie />),
    takeaway: 'Embed documents once offline; embed each query online and search the index.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>BM25 vs dense retrieval?</dt><dd>BM25 scores exact word overlap weighted by rarity; no training, great for codes and names, blind to paraphrase. Dense retrieval compares learned embeddings; handles synonyms and paraphrase, weaker on exact identifiers and out-of-domain jargon.</dd></dl>
        <dl className="lsn-qa"><dt>Why use hybrid search?</dt><dd>The two fail on different queries. Fusing their rankings (often with RRF) improves recall across both kinds of queries; it is the default in most production RAG systems.</dd></dl>
        <dl className="lsn-qa"><dt>Why must the query use the same embedding model as the documents?</dt><dd>Vectors from different models live in different spaces; distances between them are meaningless.</dd></dl>
        <dl className="lsn-qa"><dt>Cosine vs dot product?</dt><dd>Cosine ignores vector length; dot product includes it. If embeddings are L2-normalised they are identical, which is why most models normalise.</dd></dl>
        <dl className="lsn-qa"><dt>How do you evaluate a search system?</dt><dd>With labelled query–relevant-document pairs and ranking metrics such as recall@k, MRR and nDCG (retrieval-metrics lesson).</dd></dl>
      </>
    ),
    stage: at(4, <HybridMovie />),
    takeaway: 'Know when keywords beat embeddings, and fuse them.',
  },
];

export default function SemanticSearch({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
