import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { biScore, colbertScore, ColbertMovie, crossScore, CrossMovie, BiMovie, CostMovie, PASS, PipeMovie, TaskMovie } from '../three/llm/BiCrossColbertScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f3 = (v: number) => v.toFixed(3);
const [p1, p2] = PASS;

const FLOW = ['Three ways', 'Bi-encoder', 'ColBERT', 'Cross-encoder', 'Trade-off', 'Re-rank', 'Interview'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="bi cross colbert flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Three ways to score relevance',
    body: (
      <>
        <p className="lsn-definition">A <b>bi-encoder</b> embeds query and document separately and compares vectors (fast, indexable). A <b>cross-encoder</b> reads query and document together and outputs a relevance score (accurate, slow). <b>ColBERT</b> (late interaction) keeps one vector per token and scores by summing each query token's best match.</p>
        <p><b>In plain words:</b> there are fast ways and careful ways to judge if a passage answers a question, and good search uses both.</p>
        <p>Search needs a function <Tex>{'\\text{score}(q, p)'}</Tex>: how well does passage <Tex>{'p'}</Tex> answer query <Tex>{'q'}</Tex>? Transformer models give three designs, which differ in <b>when</b> the query and the passage meet:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Bi-encoder</b>Encode each text alone into one vector; compare vectors. They meet only at the very end.</li>
          <li style={def('#7c3aed')}><b>ColBERT (late interaction)</b>Keep one vector per token; compare token against token at the end.</li>
          <li style={def('#c2410c')}><b>Cross-encoder</b>Feed query and passage into one model together; they interact in every layer.</li>
        </ul>
        <p>Our test: the query "reset my password" and passage P2, "Do NOT reset your password unless support asks". It shares every important word with the right answer P1 but means something else.</p>
      </>
    ),
    stage: at(0, <TaskMovie />),
    takeaway: 'Bi-encoder, ColBERT and cross-encoder differ in when query and passage interact.',
  },
  {
    title: 'Bi-encoder: two vectors, one cosine',
    body: (
      <>
        <p>A bi-encoder (the embedding models from the last lessons) turns each text into a single vector, here by averaging its token vectors (mean pooling), and scores with cosine similarity:</p>
        <Tex block>{String.raw`\text{score}(q,p) = \cos\big(\text{enc}(q),\ \text{enc}(p)\big)`}</Tex>
        <p>{`Its big advantage: passage vectors are computed once and cached, so a query costs one encoding plus a vector search. Its weakness shows here: P1 scores ${f3(biScore(p1.toks))} and P2 ${f3(biScore(p2.toks))}, almost a tie, because "not" is averaged in with everything else before the query ever sees it.`}</p>
      </>
    ),
    stage: at(1, <BiMovie />),
    takeaway: 'Bi-encoders are fast and cacheable, but compress each text before comparing.',
  },
  {
    title: 'ColBERT: token-level late interaction',
    body: (
      <>
        <p>ColBERT keeps one (small) vector per token. For each query token it finds the most similar passage token, then adds those best matches:</p>
        <Tex block>{String.raw`\text{score}(q,p) = \sum_{i \in q} \max_{j \in p}\ \cos(q_i, p_j) \qquad (\text{MaxSim})`}</Tex>
        <p>{`This matches words much more precisely than one averaged vector, and passage token vectors can still be pre-computed. But MaxSim only asks "is there a good match for each query word?". P1 and P2 both contain "reset" and "password", so both score ${f3(colbertScore(p1.toks))}: an exact tie.`}</p>
      </>
    ),
    stage: at(2, <ColbertMovie />),
    takeaway: 'ColBERT scores sum of best token matches: finer than one vector, still blind to how words combine.',
  },
  {
    title: 'Cross-encoder: read them together',
    body: (
      <>
        <p>A cross-encoder joins the texts into one input, <code>[CLS] query [SEP] passage</code>, runs a full transformer over it, and maps the result to one relevance score. Because attention runs across both texts in every layer, a query word can see the words around its match in the passage.</p>
        <p>{`In our one-layer toy, "reset" attends partly to "not", whose value is negative. P1 scores ${f3(crossScore(p1.toks))} and P2 drops to ${f3(crossScore(p2.toks))}: the cross-encoder ranks them correctly.`}</p>
        <p>The cost: nothing can be pre-computed. Every (query, passage) pair needs its own forward pass.</p>
      </>
    ),
    stage: at(3, <CrossMovie />),
    takeaway: 'Cross-encoders model query–passage interactions directly: most accurate, no caching.',
  },
  {
    title: 'The trade-off at scale',
    body: (
      <>
        <p>With 1 million passages:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Bi-encoder</b>~3 GB of vectors, ~20 ms per query.</li>
          <li style={def('#7c3aed')}><b>ColBERT</b>One 128-d vector per token: tens of GB of storage (compression schemes such as PLAID/residuals shrink it a lot), still fast.</li>
          <li style={def('#c2410c')}><b>Cross-encoder</b>No index, but scoring every passage means a million model passes: many minutes of GPU time per query.</li>
        </ul>
        <p>So no single model wins. Production systems combine them.</p>
      </>
    ),
    stage: at(4, <CostMovie />),
    takeaway: 'Accuracy rises from bi-encoder to ColBERT to cross-encoder; so does cost.',
  },
  {
    title: 'Retrieve, then re-rank',
    body: (
      <>
        <p>The standard pipeline uses each model where it is affordable:</p>
        <ol className="lsn-steps">
          <li><b>Retrieve</b> a shortlist (e.g. 100) with a bi-encoder and/or BM25 (hybrid search). Cheap, aims for high recall.</li>
          <li><b>Re-rank</b> only the shortlist with a cross-encoder. Expensive per pair, aims for precision at the top.</li>
          <li>Pass the top few to the LLM (RAG) or show them to the user.</li>
        </ol>
        <p>ColBERT can serve as either stage. The retrieval-and-re-ranking lesson builds this pipeline end to end.</p>
      </>
    ),
    stage: at(5, <PipeMovie />),
    takeaway: 'Bi-encoder for recall on everything, cross-encoder for precision on the shortlist.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Bi-encoder vs cross-encoder?</dt><dd>Bi-encoders embed query and document separately (cacheable, fast, used for first-stage retrieval). Cross-encoders process the pair jointly (most accurate, no caching, used for re-ranking a shortlist).</dd></dl>
        <dl className="lsn-qa"><dt>Why can't you use a cross-encoder for first-stage retrieval?</dt><dd>It needs one forward pass per (query, document) pair, so cost grows linearly with the collection for every query; millions of passes per query are impractical.</dd></dl>
        <dl className="lsn-qa"><dt>What is late interaction / MaxSim?</dt><dd>ColBERT stores per-token embeddings and scores by summing, for each query token, its maximum similarity to any document token. Interaction happens late (after encoding), so document embeddings can still be pre-computed.</dd></dl>
        <dl className="lsn-qa"><dt>What is ColBERT's main drawback?</dt><dd>Index size: one vector per token instead of one per document; mitigated by small dimensions, quantisation and centroid/residual compression (ColBERTv2, PLAID).</dd></dl>
        <dl className="lsn-qa"><dt>How do you train a cross-encoder re-ranker?</dt><dd>As a classifier or ranker on (query, passage, label) data, often with hard negatives from the first-stage retriever; it can also be distilled into bi-encoders.</dd></dl>
      </>
    ),
    stage: at(6, <CrossMovie />),
    takeaway: 'When they meet decides speed vs accuracy.',
  },
];

export default function BiCrossColbert({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
