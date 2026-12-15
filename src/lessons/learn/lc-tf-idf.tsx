import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_TABLE, msrIdf } from '../three/learn/MsrTfIdfMath';
import { MsrTfArrowMovie, MsrTfScoreMovie } from '../three/learn/MsrTfIdfScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [ML, L, DL] = MSR_TABLE;
const f4 = (v: number) => v.toFixed(4);
const f3 = (v: number) => v.toFixed(3);

const FLOW = ['Term frequency', 'Rarity', 'Query score', 'Cosine', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="tf idf flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Term frequency',
    body: (
      <>
        <p className="lsn-definition"><b>TF-IDF</b> (term frequency–inverse document frequency) weights a word by how often it appears in a document times how rare it is across all documents, so distinctive words get high weight and common words low weight; documents become sparse vectors for search and classification.</p>
        <p><b>In plain words:</b> a word counts more when it appears often in a document but rarely across all documents.</p>
        <p>Four documents: D1 "machine learning is powerful", D2 "deep learning is part of machine learning", D3 "machine learning improves search", D4 "cooking food is fun". A document that uses a search word more is probably more about it, but a longer document uses every word more, so count the share:</p>
        <Tex block>{String.raw`\text{tf}(t, d) = \frac{\text{count of } t \text{ in } d}{\text{words in } d}`}</Tex>
        <p>"machine" is 1/4 = 0.25 of D1 but only 1/7 ≈ 0.143 of D2.</p>
      </>
    ),
    stage: at(0, <MsrTfScoreMovie start={0} />),
    takeaway: 'TF = how much of the document is this word.',
  },
  {
    title: 'Inverse document frequency',
    body: (
      <>
        <p>A word that appears everywhere tells you nothing about which document to return. Weight each word by how rare it is across the N documents:</p>
        <Tex block>{String.raw`\text{idf}(t) = \ln\frac{N}{\text{df}(t)}`}</Tex>
        <p>{`"machine", "learning" and "is" each appear in 3 of 4 documents: idf = ln(4/3) = ${f4(msrIdf('machine'))}. "deep" appears once: idf = ln 4 = ${f4(msrIdf('deep'))}, almost five times heavier. A word in every document gets idf 0 and is effectively a stop word.`}</p>
      </>
    ),
    stage: at(1, <MsrTfArrowMovie />),
    takeaway: 'IDF = log(N / df): rare words count, common words fade.',
  },
  {
    title: 'Scoring a query',
    body: (
      <>
        <Tex block>{String.raw`\text{score}(q, d) = \sum_{t \in q} \text{tf}(t, d)\cdot \text{idf}(t)`}</Tex>
        <p>{`For "machine learning": D1 and D3 tie at ${f4(ML.score[0])}, D2 gets ${f4(ML.score[1])}, D4 gets 0. The tie is exact: both have 4 words and each query word once. D2 says the words three times but is 7 words long, so its share is smaller.`}</p>
        <p>{`Change the query to "learning": D2 now wins with ${f4(L.score[1])}, because it says "learning" twice. With "deep learning", the rare word dominates: D2 jumps to ${f4(DL.score[1])}.`}</p>
      </>
    ),
    stage: at(2, <MsrTfScoreMovie start={0} />),
    takeaway: 'Score = Σ tf × idf over query words.',
  },
  {
    title: 'Documents as arrows and cosine similarity',
    body: (
      <>
        <p>Give every vocabulary word an axis and a document becomes an arrow of tf-idf weights. Two arrows that point the same way are about the same thing, whatever their length:</p>
        <Tex block>{String.raw`\cos(\mathbf{q}, \mathbf{d}) = \frac{\mathbf{q}\cdot\mathbf{d}}{\lVert\mathbf{q}\rVert\,\lVert\mathbf{d}\rVert}`}</Tex>
        <p>{`Cosine breaks the D1/D3 tie for "machine learning": D1 ${f3(ML.cos[0])}, D3 ${f3(ML.cos[2])}. D3's other words, "improves" and "search", are rare (idf ln 4), so its arrow leans away from the query; D1's extra words "is" (common) and "powerful" pull it away less.`}</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Dot-product score</b>Rewards matching words, ignores what else the document is about.</li>
          <li style={def('#ea580c')}><b>Cosine</b>Also penalises documents mostly about other things.</li>
        </ul>
      </>
    ),
    stage: at(3, <MsrTfArrowMovie />),
    takeaway: 'Cosine compares directions; off-topic rare words lower it.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why multiply by IDF?</dt><dd>To down-weight words that appear in most documents and so cannot discriminate between them.</dd></dl>
        <dl className="lsn-qa"><dt>Why normalise TF by length?</dt><dd>Otherwise long documents win simply by repeating every word more often.</dd></dl>
        <dl className="lsn-qa"><dt>What does cosine similarity ignore?</dt><dd>Vector length: only the direction (the mix of words) matters.</dd></dl>
        <dl className="lsn-qa"><dt>What can TF-IDF not do?</dt><dd>Match synonyms or meaning ("car" vs "automobile"); it is pure word overlap. Dense embeddings handle that.</dd></dl>
        <dl className="lsn-qa"><dt>What is the main weakness BM25 fixes?</dt><dd>TF grows without limit (10 mentions count 10×), and length normalisation is crude.</dd></dl>
      </>
    ),
    stage: at(4, <MsrTfScoreMovie start={2} />),
    takeaway: 'TF, IDF, Σ tf·idf, cosine, and their limits.',
  },
];

export default function LcTfIdf({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
