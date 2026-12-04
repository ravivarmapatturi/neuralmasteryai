import LessonShell, { type LessonStep } from '../LessonShell';
import { FAQ_COUNT, SearchWorldMovie, type SearchMode } from '../three/llm/SemanticSearchScenes';

const stage = (mode: SearchMode) => <SearchWorldMovie mode={mode} />;

const STEPS: LessonStep[] = [
  {
    title: 'Twelve answers, three questions',
    body: <><p>A support search must find the answer even when a person asks in different words. We will keep the same <strong>{FAQ_COUNT} FAQ answers</strong> on screen and try three questions against them.</p><p>Each answer becomes a point in a learned vector space. The question becomes another point. Search ranks answers by how close their vectors are; the moving query point and its score readout show that computation.</p></>,
    stage: stage('world'),
    takeaway: 'A dense retriever compares one query vector with precomputed answer vectors.',
  },
  {
    title: 'Exact words miss a paraphrase',
    body: <><p>Try the billing question, “I paid but want my money returned.” <strong>BM25</strong> is a sparse keyword ranker: it counts matching terms, gives rare terms more weight, and limits the reward for repeating a word. Here the FAQ says “refund” and “payment,” so the different wording shares no useful terms.</p><p>For each matching query term t, BM25 adds IDF(t) × tf(t,d)(k₁+1) / (tf(t,d)+k₁(1−b+b·|d|/avgdl)). IDF(t)=ln(1+(N−df+0.5)/(df+0.5)); k₁=1.2 and b=0.75 are the repetition and length-normalization settings used by this scene. The live score is computed over all {FAQ_COUNT} answers. A zero score means this lexical search has no evidence to rank, even though the refund answer is plainly relevant.</p></>,
    stage: stage('keyword-miss'),
    takeaway: 'BM25 is strong when words match and blind when a paraphrase shares no terms.',
  },
  {
    title: 'Encode the question and answers',
    body: <><p>A sentence <strong>embedding</strong> is a list of numbers whose direction represents learned meaning. At indexing time, a bi-encoder turns each FAQ answer into a row of a document matrix D. At search time, the same encoder turns the question into q.</p><p>Our small, hand-built vectors make the mechanics visible; they are illustrative coordinates, not output from a production model. The actual model computes vectors from text, but the matrix operation is the same.</p></>,
    stage: stage('matrix'),
    takeaway: 'Store one vector per answer once; compute one fresh vector for each question.',
  },
  {
    title: 'Compare directions with cosine',
    body: <><p>Vector length should not decide whether two sentences mean the same thing. <strong>Cosine similarity</strong> compares the angle between them: cos(q,d) = (q · d) / (||q|| ||d||). The dot product multiplies matching coordinates; dividing by both lengths leaves a score from −1 to 1.</p><p>Move the question selector. The query point shifts through the same answer cloud, and the nearest FAQ gets a computed cosine score. A score near 1 means the directions closely align.</p></>,
    stage: stage('cosine'),
    takeaway: 'Cosine compares vector direction, so a longer vector alone does not win.',
  },
  {
    title: 'Rank all answers by score',
    body: <><p>For every answer dᵢ, compute sᵢ = cos(q,dᵢ), then sort from largest to smallest. The live ranking is the actual ordering of the FAQ rows by those computed scores; top-k retrieval returns only the first k rows.</p><p>The control changes k, so you can see the recall trade-off: a short list saves reading and context, while a cutoff that is too small can drop a useful answer ranked just below it.</p></>,
    stage: stage('ranking'),
    takeaway: 'Retrieval is a score for each row followed by a descending sort and a cutoff.',
  },
  {
    title: 'Softmax is a view, not a relevance guarantee',
    body: <><p>We can turn the cosine scores into a distribution with softmax: pᵢ = exp(sᵢ / τ) / Σⱼ exp(sⱼ / τ). The temperature τ controls how concentrated that distribution looks. Lower τ makes small score gaps look larger.</p><p>Slide temperature and watch the probabilities recompute. These are normalized scores over this toy FAQ set; they are not calibrated probabilities that an answer is correct. Retrieval usually ranks by cosine directly.</p></>,
    stage: stage('softmax'),
    takeaway: 'Softmax rescales relative scores; it does not prove the top answer is correct.',
  },
  {
    title: 'An exact code breaks the semantic shortcut',
    body: <><p>Now search for the exact identifier <code>PX-417</code>. Our toy encoder has no learned meaning for an unseen code, so its query vector is zero and cosine has no direction to compare. The answer about that code exists, but dense search cannot identify it from this query.</p><p>BM25 sees the literal code in the FAQ and gives that answer a positive score. This is why exact names, IDs, error strings, and quoted clauses need lexical retrieval alongside semantic retrieval.</p></>,
    stage: stage('code-failure'),
    takeaway: 'Dense search handles paraphrases; sparse search protects exact identifiers.',
  },
  {
    title: 'Combine the two kinds of evidence',
    body: <><p><strong>Hybrid retrieval</strong> runs dense and sparse search together. Their raw scores have different scales, so a simple safe merge is reciprocal rank fusion: RRF(d) = Σᵣ 1 / (k + rankᵣ(d)), where each rank is the answer’s position in a result list.</p><p>Switch between the paraphrase and code question. The combined ranked list keeps the semantic refund match and restores the exact-code answer. A production system can tune the fusion and measure it on labelled questions.</p></>,
    stage: stage('hybrid'),
    takeaway: 'Fuse ranks, not incompatible raw scores, when lexical and dense search complement each other.',
  },
  {
    title: 'Know what retrieval still cannot promise',
    body: <><p>A nearest answer is only the closest answer in this corpus. It may still be wrong, stale, or incomplete. A weak embedding model, missing FAQ, mismatched query/document instructions, or an overly small top-k can all hide the needed evidence.</p><p>For a larger system, precompute document vectors and use an approximate nearest-neighbor index to avoid comparing every row. Evaluate with questions that have labelled relevant answers: recall@k asks whether a relevant answer appears in the first k results. A reranker can refine retrieved candidates, but cannot recover an answer the first stage never returned.</p></>,
    stage: stage('limits'),
    takeaway: 'Measure retrieval against labelled queries; closeness alone is not a correctness check.',
  },
  {
    title: 'Interview check',
    body: <><h3>Why can dense retrieval find a paraphrase that BM25 misses?</h3><p>BM25 needs overlapping terms; the refund question and answer use different words. The embedding query lands close to the answer because the toy coordinates encode related meaning.</p><h3>How is cosine similarity computed?</h3><p>Take the dot product of query and document vectors, then divide by both vector lengths. That makes the score depend on angle rather than magnitude.</p><h3>Why does an exact product code favor sparse search?</h3><p>The code is an identifier, not a semantic concept. Our zero query vector has no direction, while BM25 matches the literal PX-417 token in its FAQ.</p><h3>Why not add cosine and BM25 scores directly?</h3><p>Their scales differ. Reciprocal rank fusion combines their positions, so a BM25 score is never treated as numerically comparable to a cosine.</p><h3>Can a reranker fix a missed first-stage result?</h3><p>No. It only reorders candidates it receives, so the retrieval cutoff must first include the relevant answer.</p></>,
    stage: stage('interview'),
    takeaway: 'Explain the score, its blind spot, and the complementary retrieval path.',
  },
  {
    title: 'Replay the search story',
    body: <><p>Replay the same FAQ world. First the billing paraphrase produces no lexical match; then its query vector points toward the refund answer and cosine ranks it. Softmax can display relative scores, but its shape is not a correctness certificate.</p><p>Finally the unseen code loses its dense direction, while BM25 recovers the exact FAQ. Hybrid retrieval combines both rankings, and labelled recall checks whether the needed answer survives the top-k cutoff.</p></>,
    stage: stage('recap'),
    takeaway: 'Meaning handles wording variation; literal matching handles exact strings; evaluation checks both.',
  },
];

export default function SemanticSearch({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
