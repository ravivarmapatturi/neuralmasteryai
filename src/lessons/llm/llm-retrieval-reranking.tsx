import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { f2, SENTS } from '../three/llm/ChunkingScenes';
import { HybridMovie, RerankMovie, twoStage } from '../three/llm/RerankScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const R = [0, 1, 2].map((q) => twoStage(q));
const [a, b, c] = R;
const pos = (l: number[], i: number) => l.indexOf(i) + 1;

const STEPS: LessonStep[] = [
  {
    title: 'Two stages: fast recall, then careful precision',
    body: (
      <>
        <p>Production retrieval is a funnel. A cheap <b>first stage</b> scans millions of chunks and returns a few dozen candidates; an expensive <b>second stage</b> re-reads only those and picks the handful that go into the prompt.</p>
        <ul className="lsn-defs">
          <li style={def('#c2410c')}><b>First stage</b>BM25 and/or a vector index. Goal: recall. The right chunk must be somewhere in the shortlist.</li>
          <li style={def('#15803d')}><b>Second stage (re-ranker)</b>Scores each (question, chunk) pair jointly. Goal: precision at the top, because only 3 to 5 chunks fit in the prompt.</li>
        </ul>
        <p>We keep the same 10 policy sentences (S1 to S10) as the chunking lesson, and three questions. Start with "Can I keep unused vacation days into next year?" The answer is S9: "A manager may approve carryover of up to 3 days."</p>
      </>
    ),
    stage: <HybridMovie />,
    takeaway: 'Stage 1 must not lose the answer; stage 2 must put it on top.',
  },
  {
    title: 'Keywords vs meaning',
    body: (
      <>
        <p>BM25 (from the semantic search lesson) scores shared words, weighted by rarity. Dense retrieval compares toy embeddings by cosine. They fail differently:</p>
        <p>{`For "How soon must a manager approve a leave request?" BM25 ranks S9 first because it shares "manager" and "approve", while the true answer S5 is only rank ${pos(a.fs.rb, 4)}. Dense search puts S5 first (cos ${f2(a.fs.d[4])}). For the vacation question both stages miss: BM25 and dense both prefer S8 "Unused leave expires on December 31", which shares "unused", and S9 sits at rank ${pos(b.fs.rb, 8)} (BM25) and ${pos(b.fs.rd, 8)} (dense).`}</p>
      </>
    ),
    stage: <HybridMovie />,
    takeaway: 'BM25 catches exact words, dense catches paraphrases; each fails where the other works.',
  },
  {
    title: 'Hybrid search with reciprocal rank fusion',
    body: (
      <>
        <p>BM25 scores (0 to about 3) and cosines (−1 to 1) are on different scales, so adding them is meaningless. <b>Reciprocal rank fusion (RRF)</b> ignores the scores and uses only ranks:</p>
        <Tex block>{String.raw`\text{RRF}(d) = \sum_{\text{lists } L} \frac{1}{k + \text{rank}_L(d)}, \qquad k = 60`}</Tex>
        <p>{`For the manager question, S5 gets 1/${60 + pos(a.fs.rb, 4)} + 1/61 = ${(a.fs.r[4] * 1000).toFixed(1)}×10⁻³ and is fused rank ${pos(a.fs.rr, 4)}: one strong vote beats one strong and one weak. For the vacation question S9 ends at fused rank ${b.goldBefore}. Not first, but inside the top 5, which is all the first stage has to achieve.`}</p>
        <p>The large k = 60 (from Cormack et al. 2009) flattens the curve so that being in both lists matters more than being first in one.</p>
      </>
    ),
    stage: <HybridMovie />,
    takeaway: 'RRF fuses lists by rank; it needs no score calibration.',
  },
  {
    title: 'Re-ranking reads question and chunk together',
    body: (
      <>
        <p>A <b>bi-encoder</b> embeds question and chunk separately, so it cannot check whether the chunk answers this particular question. A <b>cross-encoder</b> feeds "[question] [SEP] [chunk]" through one transformer and outputs a relevance score: every question token attends to every chunk token. It is far more accurate and far slower (one full forward pass per pair), so it only sees the shortlist.</p>
        <p>We cannot run a trained cross-encoder here, so the stage uses a transparent stand-in: <b>MaxSim</b> (each question word finds its best-matching chunk word, as in ColBERT) plus 0.5 if the chunk contains the kind of answer the question asks for (who → a role, how soon → a time, can I → a permission).</p>
        <p>{`Vacation question: S9 moves from rank ${b.goldBefore} to rank ${b.goldAfter}, because it is the only shortlisted chunk that grants permission ("may approve"). Holiday question: S6 stays rank ${c.goldAfter}. Honest weak spot: on the manager question our toy re-ranker drops S5 from rank ${a.goldBefore} to ${a.goldAfter}, behind S4 "${SENTS[3].t}", which matches every question word. It still reaches the prompt in the top 3.`}</p>
      </>
    ),
    stage: <RerankMovie />,
    takeaway: 'Cross-encoders score pairs jointly; affordable only on a short list.',
  },
  {
    title: 'Putting the funnel together',
    body: (
      <>
        <ol className="lsn-steps">
          <li>BM25 top-50 and vector top-50, in parallel (milliseconds).</li>
          <li>Fuse with RRF and keep the top 20 to 50.</li>
          <li>Re-rank those with a cross-encoder (bge-reranker, Cohere Rerank, a small LLM): tens of milliseconds on a GPU.</li>
          <li>Send the top 3 to 5 chunks to the generator.</li>
        </ol>
        <p>Re-ranker cost is linear in the shortlist size, so the shortlist is the knob: bigger means better recall into stage 2, more latency. Measure both stages separately (last lesson of this module).</p>
      </>
    ),
    stage: <RerankMovie />,
    takeaway: 'Hybrid recall, fused by rank, then a re-ranker for the final few.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why not use a cross-encoder for the whole corpus?</dt><dd>It needs a forward pass per (query, document) pair and cannot pre-compute document vectors, so millions of passes per query. Bi-encoders pre-compute embeddings once.</dd></dl>
        <dl className="lsn-qa"><dt>Why fuse with RRF instead of adding scores?</dt><dd>BM25 and cosine live on different, query-dependent scales. RRF uses only ranks, so it needs no normalisation or tuning beyond k.</dd></dl>
        <dl className="lsn-qa"><dt>When does BM25 beat dense retrieval?</dt><dd>Exact identifiers, codes, names and rare terms the embedding model never learned; dense wins on paraphrases.</dd></dl>
        <dl className="lsn-qa"><dt>What does the first stage optimise vs the re-ranker?</dt><dd>First stage: recall@k (answer anywhere in the shortlist). Re-ranker: precision and ranking at the top (MRR, nDCG@3).</dd></dl>
        <dl className="lsn-qa"><dt>How does ColBERT sit between the two?</dt><dd>It stores one vector per token and scores with MaxSim: more interaction than a single vector, still pre-computable, cheaper than a cross-encoder.</dd></dl>
      </>
    ),
    stage: <RerankMovie />,
    takeaway: 'Bi-encoder for recall, RRF for fusion, cross-encoder for precision.',
  },
];

export default function RetrievalReranking({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
