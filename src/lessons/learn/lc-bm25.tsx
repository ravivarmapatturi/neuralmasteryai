import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_BENCH, MSR_BM_TABLE, msrBmTf } from '../three/learn/MsrBm25Math';
import { MsrBmRankMovie, MsrSatMovie } from '../three/learn/MsrBm25Scenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [D1, D2, D3, D4] = MSR_BM_TABLE;
const f2 = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);

const FLOW = ['TF-IDF flaws', 'Saturation k1', 'Length b', 'Smoothed IDF', 'Why BM25', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="bm25 flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The two flaws of TF-IDF',
    body: (
      <>
        <p className="lsn-definition"><b>BM25</b> is a keyword ranking function that scores a document for a query by summing, over the query terms, an IDF weight times a term-frequency factor that saturates (parameter k1) and is normalized by document length (parameter b). It is the standard lexical search baseline.</p>
        <p><b>In plain words:</b> this search score stops rewarding a word after a few repeats and does not favour long documents just for being long.</p>
        <p>With raw counts, TF-IDF grows linearly: a page that says "neural" 20 times scores 20× one that says it once. Keyword stuffing wins. And its length handling is crude: either none (raw counts favour long pages) or full division (which over-punishes them).</p>
        <p>{`Four documents for "neural ranking" in a 1000-document corpus. Raw-count TF-IDF puts the 400-word keyword-stuffed page D2 first with ${f2(D2.tfidf)}, five times the on-topic article D1 (${f2(D1.tfidf)}), even though D2 never mentions "ranking".`}</p>
      </>
    ),
    stage: at(0, <MsrBmRankMovie start="tfidf" />),
    takeaway: 'Linear TF rewards repetition; length is mishandled.',
  },
  {
    title: 'Saturation: the k₁ knob',
    body: (
      <>
        <p>BM25 replaces the count with a curve that flattens:</p>
        <Tex block>{String.raw`\text{BM25}(q, d) = \sum_{t \in q} \text{IDF}(t)\cdot\frac{\text{tf}\,(k_1 + 1)}{\text{tf} + k_1\left(1 - b + b\,\frac{|d|}{\text{avgdl}}\right)}`}</Tex>
        <p>{`The TF part can never exceed k₁ + 1. With k₁ = 1.2 and an average-length document, tf = 3 gives ${f3(MSR_BENCH.tfPart)} and tf = 20 gives ${f3(msrBmTf(20, 100))}: almost seven times the mentions for about a third more score. Smaller k₁ saturates faster (tf = 20 gives ${f3(msrBmTf(20, 100, 0.5))} at k₁ = 0.5); larger k₁ stays closer to raw counts.`}</p>
      </>
    ),
    stage: at(1, <MsrSatMovie />),
    takeaway: 'TF part saturates at k₁ + 1; k₁ sets how fast.',
  },
  {
    title: 'Length normalisation: the b knob',
    body: (
      <>
        <p>The denominator scales k₁ by the document's length relative to average. A 300-word document needs more mentions than a 50-word one to reach the same TF part (compare the curves). b sets how strongly: b = 0 ignores length, b = 1 normalises fully; 0.75 is the default.</p>
        <ul className="lsn-defs">
          <li style={def('#a855f7')}><b>b = 0</b>{`The long survey D4 wins (${f2(D4.bm25b0)}) and the short abstract D3 drops to last (${f2(D3.bm25b0)}).`}</li>
          <li style={def('#2563eb')}><b>b = 0.75</b>{`D1 ${f2(D1.bm25)}, D3 ${f2(D3.bm25)}, D4 ${f2(D4.bm25)}, D2 ${f2(D2.bm25)}: the on-topic article wins and the stuffed page is last.`}</li>
        </ul>
      </>
    ),
    stage: at(2, <MsrBmRankMovie start="bm25" />),
    takeaway: 'b controls length normalisation; 0.75 is the usual default.',
  },
  {
    title: 'The smoothed IDF',
    body: (
      <>
        <p>Lucene's BM25 uses</p>
        <Tex block>{String.raw`\text{IDF}(t) = \ln\!\left(1 + \frac{N - \text{df} + 0.5}{\text{df} + 0.5}\right)`}</Tex>
        <p>{`which never goes negative, even for words in most documents. The Learn page's benchmark (N = 1000, df = 100, tf = 3, average length): IDF ${MSR_BENCH.idf.toFixed(4)}, TF part ${MSR_BENCH.tfPart.toFixed(4)}, score ${MSR_BENCH.score.toFixed(4)}. Raising tf to 30 only lifts it to ${MSR_BENCH.score30.toFixed(4)}.`}</p>
      </>
    ),
    stage: at(3, <MsrSatMovie />),
    takeaway: 'Smoothed IDF stays positive; the benchmark scores 3.612.',
  },
  {
    title: 'Why BM25 still matters',
    body: (
      <>
        <p>BM25 needs no training, runs on an inverted index in milliseconds over billions of documents, and nails exact matches that embeddings blur: product codes, names, error messages, rare jargon. That is why RAG systems run it alongside dense retrieval (hybrid search) and fuse the two rankings, for example with reciprocal rank fusion.</p>
      </>
    ),
    stage: at(4, <MsrBmRankMovie start="bm25" />),
    takeaway: 'Fast, training-free, exact-match strong: the sparse half of hybrid search.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does k₁ control?</dt><dd>How quickly the term-frequency contribution saturates; the TF part is bounded by k₁ + 1.</dd></dl>
        <dl className="lsn-qa"><dt>What does b control?</dt><dd>How much document length relative to the average discounts term frequency; 0 = none, 1 = full.</dd></dl>
        <dl className="lsn-qa"><dt>Why does BM25 resist keyword stuffing?</dt><dd>Saturation caps the gain from repeats, and the stuffed page's length raises its denominator.</dd></dl>
        <dl className="lsn-qa"><dt>Why keep BM25 next to embeddings?</dt><dd>It matches exact rare tokens (IDs, names, codes) reliably and cheaply where dense vectors often miss them.</dd></dl>
        <dl className="lsn-qa"><dt>Can BM25 handle synonyms?</dt><dd>No, it is lexical; use query expansion or a dense retriever.</dd></dl>
      </>
    ),
    stage: at(5, <MsrSatMovie />),
    takeaway: 'Saturation, length normalisation, smoothed IDF, hybrid search.',
  },
];

export default function LcBm25({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
