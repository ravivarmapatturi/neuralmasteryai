import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { SetupMovie, IndexMovie, TfMovie, IdfMovie } from '../three/learn/TfidfMoviesA';
import { SmoothIdfMovie, VectorMovie, CosineMovie, RankMovie } from '../three/learn/TfidfMoviesB';
import { LengthMovie, StopMovie, LimitsMovie, BoardMovie } from '../three/learn/TfidfMoviesC';
import {
  AVG, CAND, COS, COS_NOSTOP, COS_S, DF, DOCS, DOT_RANK, H1, H6, IDF_UNSEEN, INDEX, K1, LEN, LN, N, NAME, NO_THE_SAME, NRM, QN, QUERY, RANK, RANK_S, SAT, SHARE_RANK,
  SKIPPED, TF_EX, TOTAL_POSTINGS, V, W, cnt, df, f2, f3, idf, idfs, tfLog,
} from '../three/learn/tfidfStoryData';

const FLOW = ['Documents', 'Inverted index', 'Term frequency', 'Idf', 'Smoothed idf', 'Vectors', 'Cosine', 'Ranking', 'Length', 'Stop words', 'Limits', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="TF-IDF search flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const q = QUERY.join(' ');
const [T1, T4, T6] = TF_EX;
const ids = (a: { d: number }[]) => a.map((r) => r.d).join(', ');
const hp = H1.parts;
const dropMoves = !NO_THE_SAME;
const stopSame = COS.map((c, i) => Math.abs(c - COS_NOSTOP[i]) < 1e-9).filter(Boolean).length;
const S5 = SAT.find((s) => s.c === 5)!;
void AVG; void DF; void NRM;

const STEPS: LessonStep[] = [
  {
    title: `One query, six documents`,
    body: (
      <>
        <p className="lsn-definition"><b>TF-IDF</b> scores a document for a query by multiplying two things for each query word: how often the document uses it (term frequency) and how rare the word is across all documents (inverse document frequency). Search engines use it as the classic first-stage ranker.</p>
        <p>{`Everything here uses one query, “${q}”, and ${N} made-up documents. Take document 4, “${DOCS[3].join(' ')}”. It has ${LEN[3]} words. “apple” appears ${cnt(3, 'apple')} times, “red” once, and “the” ${cnt(3, 'the')} times. Those three counts and the length ${LEN[3]} are the raw material for every number below.`}</p>
        <p>The aim is a score per document that we can sort. If you want to see tf-idf used as a feature for a classifier instead of a ranker, the <a href="/lessons/lc-classical-nlp">classical NLP lesson</a> introduces it on movie reviews; this lesson goes deeper on the search side. For how ranking is judged afterwards, see <a href="/lessons/lc-ranking-fundamentals">ranking fundamentals</a>.</p>
      </>
    ),
    stage: at(0, <SetupMovie />),
    takeaway: 'A search is a query, a pile of documents, and one score per document.',
  },
  {
    title: 'The inverted index: look words up, do not scan pages',
    body: (
      <>
        <p>{`Reading all ${N} documents for every query would not scale to millions. So search engines flip the table. Walk through the documents once and, for each word, write down which documents contain it and how many times. For “apple”: document 1 has it once, document 2 once, document 3 not at all, document 4 twice, document 5 not at all, document 6 five times. The list is ${INDEX.apple.map((p) => `(${p.d}, ${p.c})`).join(', ')}. Each pair is called a posting, and the word's list is its <b>posting list</b>.`}</p>
        <p>{`Do that for every word and you have an <b>inverted index</b>: ${V} words, ${TOTAL_POSTINGS} postings in total. The list's length is also the word's document frequency, so “apple” has df ${df('apple')} and “red” has df ${df('red')}. For our query we read only two lists: red gives documents ${INDEX.red.map((p) => p.d).join(', ')} and apple gives ${INDEX.apple.map((p) => p.d).join(', ')}. Their union is documents ${CAND.join(', ')}. Document ${SKIPPED[0]} shares no word with the query, so it is never opened.`}</p>
      </>
    ),
    stage: at(1, <IndexMovie />),
    takeaway: 'An inverted index maps each word to the documents (and counts) that hold it, so a query reads only its own lists.',
  },
  {
    title: 'Term frequency: how much does this document say the word?',
    body: (
      <>
        <p>{`Start with document 4 and the word “apple”: ${T4.c} mentions in ${T4.len} words. The simplest weight is the raw count, ${T4.raw}. A gentler one is the log version, 1 + ln ${T4.c} = ${f3(T4.log)}, which says a second mention helps but less than the first. A third rule uses the share of the document: ${T4.c}/${T4.len} = ${f3(T4.norm)}.`}</p>
        <Tex block>{String.raw`\mathrm{tf}_{\text{raw}}=c\qquad \mathrm{tf}_{\text{log}}=1+\ln c\ (c>0)\qquad \mathrm{tf}_{\text{share}}=\frac{c}{\text{length}}`}</Tex>
        <p>{`Now compare the sweet-apple page (apple ×${T1.c}) with the spam page, document 6, which says “apple” ${T6.c} times. With raw counts document 6 counts ${f2(T6.raw / T1.raw, 1)} times heavier; with log, ${f2(T6.log / T1.log, 1)} times; with share, ${f2(T6.norm / T1.norm, 1)} times. Which variant to choose is a design decision, and it matters again at the end of the lesson. The rest of this lesson uses the raw count, because the cosine step will take care of length.`}</p>
      </>
    ),
    stage: at(2, <TfMovie />),
    takeaway: 'Raw count, log count and share of the document are three ways to say “how much”; they differ in how they treat repeats and length.',
  },
  {
    title: 'Inverse document frequency: rare words say more',
    body: (
      <>
        <p>{`A word that is in every document cannot help you choose between them. Idf turns that into a number. “red” is in ${df('red')} of ${N} documents: ln(${N}/${df('red')}) = ${f3(idf('red'))}. “apple” is in ${df('apple')}: ln(${N}/${df('apple')}) = ${f3(idf('apple'))}. “sweet” is in just one: ln(${N}/1) = ${f3(idf('sweet'))}. And “the” is in all ${N}: ln(${N}/${N}) = ${f3(idf('the'))}.`}</p>
        <Tex block>{String.raw`\mathrm{idf}(w)=\ln\frac{N}{\mathrm{df}(w)}`}</Tex>
        <p>{`The logarithm keeps the scale tame: ten times as many documents would add only ln 10 = ${f3(Math.log(10))} to every idf. Notice that for our query “red” is worth more than “apple” (${f3(idf('red'))} against ${f3(idf('apple'))}) simply because fewer documents contain it.`}</p>
      </>
    ),
    stage: at(3, <IdfMovie />),
    takeaway: 'idf = ln(N / df): 0 for a word in every document, largest for a word in only one.',
  },
  {
    title: 'Smoothed idf: a second recipe',
    body: (
      <>
        <p>{`Plain idf has a gap: a query word that no document contains has df = 0, and ln(${N}/0) cannot be computed. A common repair adds one to both counts and one to the result: ln((N+1)/(df+1)) + 1. For “red” that is ln(${N + 1}/${df('red') + 1}) + 1 = ${f3(idfs('red'))}. For “the” it is ln(${N + 1}/${df('the') + 1}) + 1 = ${f3(idfs('the'))}, so a word in every document keeps a small weight instead of dropping to zero. A never-seen word gets ln(${N + 1}/1) + 1 = ${f3(IDF_UNSEEN)}.`}</p>
        <Tex block>{String.raw`\mathrm{idf}_{\text{smooth}}(w)=\ln\frac{N+1}{\mathrm{df}(w)+1}+1`}</Tex>
        <p>{`Does it change the answer? Re-running the whole ranking with smoothed idf gives the order ${ids(RANK_S)}, and plain gives ${ids(RANK)}. The scores move (document 1: ${f3(COS[0])} becomes ${f3(COS_S[0])}) but, on this tiny corpus, not the order. On real data the two recipes can disagree on close calls. The rest of the lesson keeps plain idf so every number can be checked by hand.`}</p>
      </>
    ),
    stage: at(4, <SmoothIdfMovie />),
    takeaway: 'Smoothed idf avoids undefined and zero values; scores shift, order often does not.',
  },
  {
    title: 'TF-IDF vectors: a document as a row of weights',
    body: (
      <>
        <p>{`Multiply the two ingredients word by word. Document 1 is “${DOCS[0].join(' ')}”. “the” has count 1 and idf ${f3(idf('the'))}, so 0. “red” gives 1 × ${f3(idf('red'))} = ${f3(idf('red'))}. “apple” gives ${f3(idf('apple'))}, “is” gives ${f3(idf('is'))}, and “sweet” gives ${f3(idf('sweet'))}. The other ${V - 5} words of the vocabulary are 0. That row of ${V} numbers is document 1's <b>tf-idf vector</b>.`}</p>
        <Tex block>{String.raw`w_{d,t}=\mathrm{tf}(t,d)\times\mathrm{idf}(t)`}</Tex>
        <p>{`Do it for every document and you get a ${DOCS.length} × ${V} matrix that is mostly zeros. The query is treated as a tiny document: each query word once, with the same idf. So the query vector has ${f3(idf('red'))} in the “red” cell, ${f3(idf('apple'))} in the “apple” cell and 0 elsewhere, and its length is √(${f3(idf('red') ** 2)} + ${f3(idf('apple') ** 2)}) = ${f3(QN)}.`}</p>
      </>
    ),
    stage: at(5, <VectorMovie />),
    takeaway: 'Each document and the query become a row of count × idf weights, mostly zeros.',
  },
  {
    title: 'Cosine similarity: do they point the same way?',
    body: (
      <>
        <p>{`Compare the query with document 1. Only “red” and “apple” are in both. The dot product is ${f3(hp[0].q)} × ${f3(hp[0].d)} + ${f3(hp[1].q)} × ${f3(hp[1].d)} = ${f3(H1.dot)}. The query's length is ${f3(QN)}. Document 1's length is the square root of its squared weights, which comes to ${f3(H1.dn)}, mostly from the rare word “sweet”. Dividing: ${f3(H1.dot)} / (${f3(QN)} × ${f3(H1.dn)}) = ${f3(H1.cos)}.`}</p>
        <Tex block>{String.raw`\cos(\mathbf q,\mathbf d)=\frac{\mathbf q\cdot\mathbf d}{\lVert\mathbf q\rVert\,\lVert\mathbf d\rVert}`}</Tex>
        <p>{`Think of each vector as an arrow. Cosine is 1 when two arrows point the same way and 0 when they share no word, whatever their lengths. In the picture, document 1 lands exactly on the query in the red-apple plane, yet its cosine is only ${f3(H1.cos)}, because its other words (“is”, “sweet”) pull the full arrow away.`}</p>
      </>
    ),
    stage: at(6, <CosineMovie />),
    takeaway: 'cosine = dot product ÷ (length of query × length of document): 0 means no shared word, 1 means the same mix.',
  },
  {
    title: 'Ranking the six documents',
    body: (
      <>
        <p>{`Now score the rest the same way. Document 6, “${DOCS[5].join(' ')}”, has only “apple”, with weight 5 × ${f3(idf('apple'))} = ${f3(H6.parts[1].d)}. Its dot with the query is ${f3(idf('apple'))} × ${f3(H6.parts[1].d)} = ${f3(H6.dot)}, its length is ${f3(H6.dn)}, so the cosine is ${f3(H6.dot)} / (${f3(QN)} × ${f3(H6.dn)}) = ${f3(H6.cos)}.`}</p>
        <p>{`Sorted, the results are ${RANK.slice(0, 5).map((r, i) => `${i + 1}. document ${r.d} (${NAME[r.d - 1]}) at ${f3(r.c)}`).join('; ')}; document ${SKIPPED[0]} scores 0 and was never read. The whole search was: look up two lists, score ${CAND.length} documents, sort. The end result is plausible except for one thing: the top result is the page that just says “apple” five times. Keep that in mind for the limits step.`}</p>
      </>
    ),
    stage: at(7, <RankMovie />),
    takeaway: 'Score only the candidates from the index, sort descending, return the top k.',
  },
  {
    title: 'Length normalisation: do not reward long pages for being long',
    body: (
      <>
        <p>{`Take the long page, document 4, with ${LEN[3]} words. Its dot product with the query is ${f3(LN[1].dot)}, bigger than document 1's ${f3(LN[0].dot)}, simply because it has more words and says “apple” twice. But its vector is long too, ${f3(LN[1].nrm)}, since it has many rare words. Cosine divides that length out: ${f3(LN[1].dot)} / (${f3(QN)} × ${f3(LN[1].nrm)}) = ${f3(LN[1].cos)}.`}</p>
        <p>{`See the effect on the order: by dot product alone it is ${ids(DOT_RANK)}; by cosine it is ${ids(RANK)}; and using a simple “count ÷ length” in place of the count gives ${ids(SHARE_RANK)}. The rule you choose decides which pages the engine prefers. Cosine's rule is automatic: a page that spends most of its words on things the query does not ask about is pushed down.`}</p>
      </>
    ),
    stage: at(8, <LengthMovie />),
    takeaway: 'Without length normalisation long pages win on size; cosine divides the length out.',
  },
  {
    title: 'Stop words: idf has already done the job',
    body: (
      <>
        <p>{`A stop word is a very common word like “the” or “is” that engines used to throw away before indexing. Look at what tf-idf does to “the”: it is in all ${N} documents, so its idf is ln(${N}/${N}) = ${f3(idf('the'))}. Document 4 has “the” ${cnt(3, 'the')} times, and ${cnt(3, 'the')} × 0 = 0. It adds nothing to any vector, so dropping it changes no score.`}</p>
        <p>{`“is” is a slightly different case. It is in ${df('is')} of ${N} documents, so its idf is ${f3(idf('is'))}, small but not zero. Dropping both words ${dropMoves ? 'does move some scores' : 'moves no score'}: ${stopSame} of ${N} cosines stay exactly the same, and document 1 goes from ${f3(COS[0])} to ${f3(COS_NOSTOP[0])}. So idf acts as a soft stop list that fades words in proportion to how common they are. A literal stop list still saves space: “the” and “is” account for ${INDEX.the.length + INDEX.is.length} of the ${TOTAL_POSTINGS} postings.`}</p>
      </>
    ),
    stage: at(9, <StopMovie />),
    takeaway: 'A word in every document gets idf 0, so tf-idf already ignores it; a stop list mainly saves index space.',
  },
  {
    title: 'The limits, and why BM25 exists',
    body: (
      <>
        <p>{`Remember the winner, document 6. Its weight for “apple” is 1 × ${f3(idf('apple'))} = ${f3(SAT[0].lin)} for one mention, ${f3(SAT[1].lin)} for two, and ${f3(S5.lin)} for five. The weight grows in a straight line, so a page can climb the ranking just by repeating a word. After the first few mentions a page does not become much more relevant, so a better rule flattens out: the form c × (k + 1) / (c + k) with k = ${K1} (a value chosen by hand to illustrate) counts five mentions as ${f2(S5.satRaw)} rather than 5.`}</p>
        <p>{`That is limit one: <b>no saturation</b>. Limit two: <b>no model of length</b>. Cosine penalises long vectors, but it never asks how long a page of this kind normally is. BM25 keeps the same inverted index and the same idf, and adds a saturating term-frequency curve and an explicit, tunable length adjustment. That is the next lesson: <a href="/lessons/lc-bm25">BM25</a>. For how to measure whether one ranker beats another, see <a href="/lessons/lc-ranking-fundamentals">ranking fundamentals</a>.`}</p>
      </>
    ),
    stage: at(10, <LimitsMovie />),
    takeaway: 'tf-idf grows linearly with repeats and has no length model; BM25 adds saturation and a tunable length term.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does an inverted index store?</dt><dd>{`For each word, the documents that contain it and the counts. “apple” maps to ${INDEX.apple.map((p) => `${p.d}:${p.c}`).join(' ')}, and its length is the word's df, ${df('apple')}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Compute an idf.</dt><dd>{`ln(N/df). “red” is in ${df('red')} of ${N}: ln(${N}/${df('red')}) = ${f3(idf('red'))}. Smoothed: ln((N+1)/(df+1)) + 1 = ${f3(idfs('red'))}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why cosine rather than a plain dot product?</dt><dd>{`The dot product grows with document length. Document 4 had a dot of ${f3(LN[1].dot)} but a cosine of ${f3(LN[1].cos)}, because its vector is long (${f3(LN[1].nrm)}).`}</dd></dl>
        <dl className="lsn-qa"><dt>Why remove stop words at all?</dt><dd>{`For tf-idf mostly to save index space: “the” already has idf ${f3(idf('the'))} here. Words with small but nonzero idf, like “is” (${f3(idf('is'))}), do still shift scores slightly.`}</dd></dl>
        <dl className="lsn-qa"><dt>Which tf variant would you pick?</dt><dd>{`Log damps repeats the most (${f2(T6.log / T1.log, 1)} times for document 6 against 1, raw gives ${f2(T6.raw / T1.raw, 1)}). Pick by how much you want repeated words to count.`}</dd></dl>
        <dl className="lsn-qa"><dt>What are tf-idf's two main weaknesses for search?</dt><dd>{`No saturation: weight is linear in the count, so document ${RANK[0].d}, which says one word ${cnt(5, 'apple')} times, ranked first. And no length model beyond the vector norm. BM25 addresses both.`}</dd></dl>
        <dl className="lsn-qa"><dt>Where is tf-idf used besides search?</dt><dd>As features for text classifiers, covered in <a href="/lessons/lc-classical-nlp">classical NLP</a>.</dd></dl>
      </>
    ),
    stage: at(11, <BoardMovie />),
    takeaway: 'Index, tf, idf, tf × idf, cosine, sort; then know where it breaks and what BM25 changes.',
  },
];

void W; void tfLog;
export default function LcTfIdf({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
