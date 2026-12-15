import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import RagFlow from '../rag/RagFlow';
import { DbTable, FilterDemo, MetricPlayground } from '../rag/VectorBasics';
import { BENCH, f2, FlatMovie, hnsw, PqMovie, HnswMovie, ivf, IvfMovie, N, NLIST, PQ_BENCH, QUERY, rec, TOP_IDS, TradeMovie } from '../three/llm/VectorIndexScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const b = (name: string) => BENCH.find((x) => x.name === name)!;
const iv1 = ivf(QUERY, 1), iv2 = ivf(QUERY, 2);
const h10 = hnsw(QUERY, 10);
// memory for a real 768-d float32 embedding vs a PQ code of 96 sub-vectors × 1 byte
const D = 768, FULL = D * 4, M = 96;

const FLOW = ['Vector DB', 'Metrics', 'Exact search', 'IVF', 'HNSW', 'PQ', 'Recall vs work', 'Filters', 'Choosing', 'Interview'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="vector index flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'What a vector database does',
    body: (
      <>
        <p className="lsn-definition">A <b>vector database</b> stores embedding vectors together with their source text and metadata, and answers <b>nearest-neighbour</b> queries: given a query vector, return the stored vectors most similar to it, using an index (such as HNSW or IVF) to do so quickly at scale.</p>
        <p><b>In plain words:</b> a vector database finds the stored points closest to your question quickly, by checking only the likely places.</p>
        <p><b>Where we are in RAG:</b> our leave policy has been chunked, and every chunk has been turned into an embedding vector. Now those vectors need a home that can answer one question fast: <i>which stored vectors are closest to this query vector?</i></p>
        <p>A <b>vector database</b> stores, for every chunk, three things: the <b>vector</b>, the original <b>text</b> (what goes into the prompt) and <b>metadata</b> (source file, section, date, who may see it). On top sits an <b>index</b>, a data structure that finds nearest neighbours without checking every row.</p>
        <p>The picture is stage 4 of the pipeline: our 4 policy chunks as index rows. This lesson explains how "closest" is measured, how indexes make search fast at millions of rows, how metadata filters work, and how to pick a database.</p>
      </>
    ),
    stage: at(0, <RagFlow stage="index" />),
    inMovie: false,
    takeaway: 'A vector database = vector + text + metadata per chunk, plus an index that finds nearest vectors fast.',
  },
  {
    title: 'Measuring "close": cosine, dot product, L2',
    body: (
      <>
        <p>To find the closest vectors we need a number for "how close". Three are used everywhere:</p>
        <ul>
          <li><b>Cosine similarity</b> looks only at the angle between two vectors (1 = same direction, 0 = unrelated).</li>
          <li><b>Dot product</b> multiplies angle by length, so longer vectors score higher.</li>
          <li><b>Euclidean (L2) distance</b> is the straight-line gap between the two tips, where lower is closer.</li>
        </ul>
        <Tex block>{String.raw`\cos(a,b)=\frac{a\cdot b}{\lVert a\rVert\,\lVert b\rVert}`}</Tex>
        <Tex block>{String.raw`\lVert a-b\rVert^2 = \lVert a\rVert^2+\lVert b\rVert^2-2\,a\cdot b`}</Tex>
        <p>For normalized vectors (length 1), all three give the same ranking, which is why most RAG systems normalize and use the cheap dot product. Always use the metric your embedding model was trained with.</p>
      </>
    ),
    stage: at(1, <MetricPlayground />),
    inMovie: false,
    takeaway: 'Cosine = angle, dot = angle × length, L2 = distance; for normalized vectors they agree.',
  },
  {
    title: 'Nearest-neighbour search, the exact way',
    body: (
      <>
        <p>After chunking and embedding, retrieval is a geometry question: which stored vectors are closest to the query vector? A <b>vector database</b> stores the vectors plus an <b>index</b>, a data structure that answers that question fast.</p>
        <p>{`Our toy: ${N} seeded 2-D points standing in for chunk embeddings, and one query (red). The baseline is a flat index: compute the distance to every vector and keep the 10 smallest. It is exact, recall is 1.0 by definition, and it costs ${N} distance computations per query.`}</p>
        <Tex block>{String.raw`\text{cost}_{\text{flat}} = N \cdot d \text{ multiply-adds per query}`}</Tex>
        <p>For a few hundred thousand vectors that is fine (and on a GPU, fine for millions). Beyond that we trade exactness for speed.</p>
      </>
    ),
    stage: at(2, <FlatMovie />),
    takeaway: 'Flat search is exact and linear in N: the baseline every index is measured against.',
  },
  {
    title: 'IVF: search only nearby cells',
    body: (
      <>
        <p>An <b>inverted file index (IVF)</b> runs k-means once at build time. Each vector is stored in the list of its nearest centroid, so the space is cut into cells. At query time: compare the query with the centroids, then scan only the <b>nprobe</b> closest cells.</p>
        <p>{`Here k-means made ${NLIST} cells. With nprobe = 1 the query costs ${iv1.dist} distances (${NLIST} centroids + ${iv1.scanned.length} points) and recall@10 is ${f2(rec(iv1.top))}: true neighbours sitting just across a cell border are missed. nprobe = 2 costs ${iv2.dist} and recovers ${f2(rec(iv2.top))}.`}</p>
        <ul className="lsn-defs">
          <li style={def('#b45309')}><b>Recall@10</b>Fraction of the true 10 nearest neighbours (from flat search) that the index returned.</li>
          <li style={def('#1d4ed8')}><b>nprobe</b>How many cells to scan. The one knob that trades speed for recall.</li>
        </ul>
      </>
    ),
    stage: at(3, <IvfMovie />),
    takeaway: 'IVF = k-means cells + scan nprobe of them; misses happen at cell borders.',
  },
  {
    title: 'HNSW: walk a graph toward the query',
    body: (
      <>
        <p><b>HNSW</b> (Hierarchical Navigable Small World, Malkov and Yashunin 2016) links each vector to a few near neighbours, in several layers. Upper layers hold few nodes and act like highways; the bottom layer holds everything.</p>
        <p>{`Our version has 2 layers: ${TOP_IDS.length} top-layer nodes (purple) and all ${N} points below, each linked to its 5 nearest. Search starts at a fixed entry node, moves greedily to whichever neighbour is closer to the query (${h10.path.length - 1} hops here), then drops to the bottom layer and runs a beam search that keeps the ef best candidates. With ef = 10 it computed ${h10.dist} distances and found recall@10 = ${f2(rec(h10.top))}.`}</p>
        <p>HNSW is the default in most vector databases (pgvector, Qdrant, Weaviate, Milvus, FAISS's IndexHNSW). Its cost is memory for the links and slower inserts.</p>
      </>
    ),
    stage: at(4, <HnswMovie />),
    takeaway: 'HNSW: greedy hops on sparse upper layers, beam search of width ef at the bottom.',
  },
  {
    title: 'Product quantization: shrink the vectors',
    body: (
      <>
        <p>Speed is one limit; memory is the other. A 768-dimensional float32 embedding takes {FULL.toLocaleString()} bytes, so 100M chunks need about {Math.round((FULL * 1e8) / 1e9)} GB of RAM.</p>
        <p><b>Product quantization (PQ)</b> splits each vector into m sub-vectors, runs k-means in each sub-space (256 centroids = 1 byte), and stores only the centroid ids. With m = {M} a vector becomes {M} bytes, {FULL / M}× smaller. Distances are approximated with a small lookup table per query.</p>
        <Tex block>{String.raw`\lVert q - x \rVert^2 \approx \sum_{s=1}^{m} \lVert q_s - c_s(x) \rVert^2`}</Tex>
        <p>{`We ran it on the toy: 2 sub-vectors (x and y), 4 centroids each, so every point is a 4-bit code. Ranking by codes gives recall@10 = ${f2(PQ_BENCH.recall)} averaged over 50 queries. That is honestly poor: 4 bits cannot separate neighbours in a dense blob. Real systems use many more bits and re-rank the PQ shortlist with full vectors (IVF-PQ plus refinement).`}</p>
      </>
    ),
    stage: at(5, <PqMovie />),
    takeaway: 'PQ compresses vectors into centroid codes; re-rank its shortlist with exact distances.',
  },
  {
    title: 'Recall vs work',
    body: (
      <>
        <p>{`Averaged over 50 random queries: IVF with nprobe 1 needs ${Math.round(b('IVF nprobe 1').dist)} distances for recall ${f2(b('IVF nprobe 1').recall)}; HNSW with ef 20 needs ${Math.round(b('HNSW ef 20').dist)} for recall ${f2(b('HNSW ef 20').recall)}; flat needs ${N} for 1.00.`}</p>
        <p>On 200 points the savings look small. They grow with N: flat is O(N), IVF is roughly O(N · nprobe / nlist), and HNSW grows close to O(log N). Benchmarks such as ann-benchmarks plot exactly this curve, recall against queries per second, and you pick the operating point your latency budget allows.</p>
      </>
    ),
    stage: at(6, <TradeMovie />),
    takeaway: 'Pick an index by its recall-vs-latency curve on your own data.',
  },
  {
    title: 'Metadata filters: pre-filter vs post-filter',
    body: (
      <>
        <p>Real queries come with conditions: only documents this user may see, only this product, only the last 90 days. These conditions are applied to the <b>metadata</b> stored next to each vector, and there are two ways to apply them.</p>
        <ul>
          <li><b>Post-filtering</b> searches the top-k first and drops the rows that fail the filter. It is simple, but it can return fewer than k results, or none.</li>
          <li><b>Pre-filtering</b> (filtered search) restricts the search to allowed rows from the start, so you always get the best k allowed chunks. Modern engines such as Qdrant, pgvector with a WHERE clause, and Weaviate filter during the index traversal.</li>
        </ul>
        <p>For permissions, filtering is a security control, not a nicety. Retrieving a chunk the user may not see leaks it into the answer.</p>
      </>
    ),
    stage: at(7, <FilterDemo />),
    inMovie: false,
    takeaway: 'Filter during search (pre-filter) so you get k allowed results; post-filtering can return too few.',
  },
  {
    title: 'Choosing a vector database',
    body: (
      <>
        <p>All the options store vectors with text and metadata and run approximate nearest-neighbour search, usually HNSW. What differs is <b>operations</b> (a managed service or one you run yourself), <b>filtering and hybrid search</b>, and <b>scale</b>.</p>
        <p>A sound default: if you already run PostgreSQL, start with pgvector. Move to a dedicated engine when you need heavy filtering at scale, built-in hybrid search, or billions of vectors.</p>
      </>
    ),
    stage: at(8, <DbTable />),
    inMovie: false,
    takeaway: 'Pick by what you already operate, how you filter, and your scale, not by benchmarks alone.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>When is a flat index the right choice?</dt><dd>Small collections (up to roughly 10⁵ to 10⁶ vectors), when exact results matter, or as ground truth for measuring an approximate index.</dd></dl>
        <dl className="lsn-qa"><dt>What do nlist and nprobe control in IVF?</dt><dd>nlist is the number of k-means cells built; nprobe is how many nearest cells are scanned per query. Higher nprobe: better recall, more work.</dd></dl>
        <dl className="lsn-qa"><dt>Explain HNSW search.</dt><dd>Start at an entry node in the top layer, greedily move to closer neighbours until stuck, descend a layer and repeat; on layer 0 run a beam search of size ef and return the best k.</dd></dl>
        <dl className="lsn-qa"><dt>Why use product quantization?</dt><dd>Memory: vectors become short codes (e.g. 3,072 bytes to 96), so billions fit in RAM. Accuracy drops, so the shortlist is usually re-ranked with full vectors.</dd></dl>
        <dl className="lsn-qa"><dt>How do you evaluate an ANN index?</dt><dd>Recall@k against flat search on held-out queries, plotted against latency or QPS, plus memory and build time.</dd></dl>
      </>
    ),
    stage: at(9, <TradeMovie />),
    takeaway: 'Flat, IVF, HNSW, PQ: exactness, speed and memory trade-offs.',
  },
];

export default function VectorIndex({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
