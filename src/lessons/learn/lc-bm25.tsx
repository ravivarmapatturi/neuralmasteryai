import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BoardMovie, FieldMovie, HybridMovie } from '../three/learn/Bm25sMoviesC';
import { LenMovie, RankMovie, ScoreMovie, TuneMovie } from '../three/learn/Bm25sMoviesB';
import { CorpusMovie, FlawMovie, IdfMovie, K1Movie, SatMovie } from '../three/learn/Bm25sMoviesA';
import {
  AVG, B, BM, BM_MM, DENSE_MM, K1_SPAM, BM_ORDER, BM_RANK, DF, FUSE, FUSE_ORDER, ID, IDF, K1, LEN, LENX, N, RRF, RRF_K, RRF_ORDER, SAT, TFIDF, TFIDF_RANK, F_A, F_B, f2, f3, tfPart,
} from '../three/learn/bm25sStoryData';

const FLOW = ['The corpus', 'TF-IDF flaws', 'BM25 idf', 'Saturation', 'The k1 curves', 'Length', 'Full score', 'Ranking', 'Tuning', 'Fields', 'Hybrid', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="bm25 flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const names = (o: number[]) => o.map((i) => ID[i]).join(', ');

const STEPS: LessonStep[] = [
  {
    title: 'One query, six documents',
    body: (
      <>
        <p className="lsn-definition"><b>BM25</b> is a keyword scoring rule. For each word of the query it multiplies how rare the word is (its idf) by how often the document uses it (its term-frequency part), then adds the words up. It is the standard baseline for search by exact words.</p>
        <p><b>In plain words:</b> reward rare words, reward repeats a little, and do not be fooled by long pages or pages that shout.</p>
        <p>{`Everything here uses one query, “solar panel”, and six made-up documents of very different lengths: d1 a four-word guide, d2 an eleven-word how-to, d3 the word “solar” repeated eight times, d4 a ${LEN[3]}-word page that mentions both words once, d5 a six-word loans page, d6 an unrelated three-word page. Lengths: ${LEN.join(', ')}, so the average length is avgdl = ${LEN.reduce((a, b) => a + b, 0)} / ${N} = ${f2(AVG)} words.`}</p>
        <p>{`Counting is the whole input. “solar” is in ${DF[0]} of the ${N} documents (df = ${DF[0]}) and “panel” in ${DF[1]} (df = ${DF[1]}), so “panel” is the rarer, more informative word. If TF-IDF is new to you, start with the `}<a href="/docs/search-ranking-recommendations/tf-idf">TF-IDF lesson</a>; this one picks up where it stops.</p>
      </>
    ),
    stage: at(0, <CorpusMovie />),
    takeaway: 'Six documents, one query; BM25 needs only each word’s count, each page’s length, and the average length.',
  },
  {
    title: 'Where TF-IDF falls short',
    body: (
      <>
        <p>Raw TF-IDF multiplies the count of a word by ln(N / df). That is easy to compute and has two weaknesses that real search runs into at once.</p>
        <Tex block>{String.raw`\text{score}(d) = \sum_{t \in q} tf(t,d)\cdot \ln\frac{N}{df(t)}`}</Tex>
        <p>{`By hand: ln(${N}/${DF[0]}) = ${f3(Math.log(N / DF[0]))} for “solar” and ln(${N}/${DF[1]}) = ${f3(Math.log(N / DF[1]))} for “panel”. The spam page d3 has 8 × ${f3(Math.log(N / DF[0]))} = ${f3(TFIDF[2])} and no “panel” at all. The honest guide d1 has ${f3(Math.log(N / DF[0]))} + ${f3(Math.log(N / DF[1]))} = ${f3(TFIDF[0])}. Spam wins by ${f2(TFIDF[2] / TFIDF[0])}×.`}</p>
        <p>{`The first flaw is no term saturation: every extra repeat adds the same amount, so the score is a straight line with no ceiling. The second is no length normalisation: d1, d2 and d4 are ${LEN[0]}, ${LEN[1]} and ${LEN[3]} words long and all score exactly ${f3(TFIDF[0])}, because the formula never looks at length. (Dividing counts by length, as some TF-IDF versions do, over-corrects, so BM25 normalises more gently.)`}</p>
      </>
    ),
    stage: at(1, <FlawMovie />),
    takeaway: 'Raw TF-IDF is linear in the count and blind to length: the spam page wins and three different pages tie.',
  },
  {
    title: 'The BM25 idf, by hand',
    body: (
      <>
        <p>BM25 keeps the idea (rare words matter more) but changes the formula so that it never goes negative.</p>
        <Tex block>{String.raw`idf(t) = \ln\!\Big(1 + \frac{N - df + 0.5}{df + 0.5}\Big)`}</Tex>
        <p>{`For “solar”: N − df + 0.5 = ${N} − ${DF[0]} + 0.5 = 1.5, df + 0.5 = 5.5, the ratio is ${f3(1.5 / 5.5)}, adding 1 gives ${f3(1 + 1.5 / 5.5)}, and ln of that is ${f3(IDF[0])}. For “panel”: 3.5 / 3.5 = 1, plus 1 is 2, ln 2 = ${f3(IDF[1])}. The rarer word weighs ${f2(IDF[1] / IDF[0])} times as much.`}</p>
        <p>{`Why the two small additions? The 0.5 smooths the extremes, so a word that is in every document or in none does not divide by zero. The 1 inside the log matters more: without it, a word found in most documents would get a negative weight. Here df = 5 of 6 would give ln(0.273) = ${f3(Math.log(1.5 / 5.5))}, meaning a match would hurt the score. With the 1, even a very common word keeps a small positive weight.`}</p>
      </>
    ),
    stage: at(2, <IdfMovie />),
    takeaway: 'idf = ln(1 + (N − df + 0.5) / (df + 0.5)): rare words weigh more, and nothing goes negative.',
  },
  {
    title: 'Term-frequency saturation, by hand',
    body: (
      <>
        <p>The term-frequency part replaces the raw count. It rises quickly for the first few repeats, then flattens against a ceiling of k1 + 1. A second parameter, b, makes it depend on page length through K.</p>
        <Tex block>{String.raw`\text{tf part} = \frac{tf\,(k_1 + 1)}{tf + k_1\big(1 - b + b\,\tfrac{dl}{avgdl}\big)}`}</Tex>
        <p>{`Take “solar” in the spam page d3 with the usual k1 = ${K1} and b = ${B}. tf = 8, dl = 8, avgdl = ${f2(AVG)}. The length factor is 1 − ${B} + ${B} × ${f3(8 / AVG)} = ${f3(SAT.nm)}, so K = ${K1} × ${f3(SAT.nm)} = ${f3(SAT.K)}. Top: 8 × ${f2(K1 + 1)} = ${f2(SAT.num, 1)}. Bottom: 8 + ${f3(SAT.K)} = ${f3(SAT.den)}. The part is ${f3(SAT.part)}, nowhere near 8. Times the idf ${f3(SAT.idf)}, the term adds ${f3(SAT.term)}.`}</p>
        <p>{`On a page of average length, counts 1, 2, 4, 8, 12 give ${[1, 2, 4, 8, 12].map((tf) => f3(tfPart(tf, AVG))).join(', ')}. Twelve repeats earn barely twice what one does, and the ceiling is k1 + 1 = ${f2(K1 + 1)}. That is what “saturation” means: the tenth mention tells you almost nothing new.`}</p>
      </>
    ),
    stage: at(3, <SatMovie />),
    takeaway: 'tf part = tf (k1 + 1) / (tf + K): eight repeats give 1.943, not 8; the ceiling is k1 + 1.',
  },
  {
    title: 'What k1 does',
    body: (
      <>
        <p>k1 sets how fast the part saturates. With a small k1 the first mention does nearly all the work; with a large one repeats keep counting for longer.</p>
        <p>{`By hand at count 4 on an average-length page (so K = k1): with k1 = 0.5 the part is 4 × 1.5 / (4 + 0.5) = ${f3(tfPart(4, AVG, 0.5))}, already ${f2((tfPart(4, AVG, 0.5) / 1.5) * 100, 0)}% of its ceiling 1.5. With k1 = 2 it is 4 × 3 / (4 + 2) = ${f3(tfPart(4, AVG, 2))}, only ${f2((tfPart(4, AVG, 2) / 3) * 100, 0)}% of its ceiling 3.`}</p>
        <p>{`Plotted for k1 = 0.5, 1.2, 2 and 3, the curves share a shape: steep at the start, flattening towards k1 + 1. As k1 grows toward infinity the curve straightens into raw counting, which is exactly the TF-IDF behaviour we left. As k1 goes to 0 the part becomes “is the word present, yes or no”. The usual default of ${K1} sits in the middle; the best value depends on how repetitive your documents are.`}</p>
      </>
    ),
    stage: at(4, <K1Movie />),
    takeaway: 'k1 sets the ceiling (k1 + 1) and the speed: small k1 behaves like present/absent, large k1 like raw counts.',
  },
  {
    title: 'Length normalisation and b',
    body: (
      <>
        <p>A long page has more chances to contain a word by accident, so one mention in a long page is weaker evidence than one mention in a short page. b controls how much BM25 corrects for that, through K.</p>
        <p>{`By hand, “panel” once in d1 (4 words) and once in d4 (${LEN[3]} words), b = ${B}. d1: 1 − ${B} + ${B} × ${LEN[0]}/${f2(AVG)} = ${f3(LENX[1].nShort)}, K = ${f3(LENX[1].kShort)}, part = 1 × 2.2 / (1 + ${f3(LENX[1].kShort)}) = ${f3(LENX[1].short)}. d4: 1 − ${B} + ${B} × ${LEN[3]}/${f2(AVG)} = ${f3(LENX[1].nLong)}, K = ${f3(LENX[1].kLong)}, part = ${f3(LENX[1].long)}. The short page earns ${f2(LENX[1].short / LENX[1].long)}× more for the same single mention.`}</p>
        <p>{`b is a dial from no correction to full. At b = 0, K = k1 for every page and both get ${f3(LENX[0].short)}. At b = 1, the length factor is just dl / avgdl, giving ${f3(LENX[2].short)} against ${f3(LENX[2].long)}. A page of exactly average length has factor 1 for any b, which is why avgdl is part of the formula. The default ${B} corrects most of the way but not all of it.`}</p>
      </>
    ),
    stage: at(5, <LenMovie />),
    takeaway: 'b = 0 ignores length, b = 1 divides by it fully; 0.75 shrinks credit for long pages (1.310 against 0.600).',
  },
  {
    title: 'The full BM25 score, term by term',
    body: (
      <>
        <p>Now put the pieces together: for each query word, idf times the tf part, then add.</p>
        <Tex block>{String.raw`\text{BM25}(d,q) = \sum_{t \in q} idf(t)\cdot\frac{tf\,(k_1+1)}{tf + k_1\big(1-b+b\,\tfrac{dl}{avgdl}\big)}`}</Tex>
        <p>{`Take d1, four words with one “solar” and one “panel”. Both have tf part ${f3(tfPart(1, LEN[0]))}. “solar”: ${f3(IDF[0])} × ${f3(tfPart(1, LEN[0]))} = ${f3(IDF[0] * tfPart(1, LEN[0]))}. “panel”: ${f3(IDF[1])} × ${f3(tfPart(1, LEN[0]))} = ${f3(IDF[1] * tfPart(1, LEN[0]))}. Sum: ${f3(BM[0])}.`}</p>
        <p>{`Doing the same for every document gives d1 ${f3(BM[0])}, d2 ${f3(BM[1])}, d3 ${f3(BM[2])}, d4 ${f3(BM[3])}, d5 ${f3(BM[4])}, d6 ${f3(BM[5])}. A word that is absent contributes exactly 0, so d6 scores 0 and d3 and d5 only collect the “solar” term.`}</p>
      </>
    ),
    stage: at(6, <ScoreMovie />),
    takeaway: 'Score = sum over query words of idf × saturated, length-normalised count; d1 = 0.316 + 0.908 = 1.224.',
  },
  {
    title: 'The ranking against TF-IDF',
    body: (
      <>
        <p>Same documents, same query, two rankings. The proof that the two changes matter is who moves.</p>
        <p>{`The spam page d3 scored ${f3(TFIDF[2])} under raw TF-IDF and ranked ${TFIDF_RANK[2]}. Under BM25 its “solar” term is ${f3(IDF[0])} × ${f3(SAT.part)} = ${f3(BM[2])}, which puts it at rank ${BM_RANK[2]}. The long page d4, which TF-IDF tied with the short guide, now sits ${BM_RANK[3]}rd at ${f3(BM[3])}, and the short guide d1 (${f3(BM[0])}) is clear first.`}</p>
        <p>{`Final orders: TF-IDF puts d3 first with d1, d2 and d4 tied behind it; BM25 gives ${names(BM_ORDER)}. d3 does not fall to the bottom, because it does say “solar”, which is half the query. It just stops winning by repetition. The page that actually answers the whole query, with the shortest, tightest match, comes out on top. How to measure such an ordering is covered in `}<a href="/docs/search-ranking-recommendations/ranking-fundamentals">ranking fundamentals</a>.</p>
      </>
    ),
    stage: at(7, <RankMovie />),
    takeaway: 'Spam falls from first to fourth, the tie breaks in favour of short pages, and the guide that matches both words wins.',
  },
  {
    title: 'Tuning k1 and b',
    body: (
      <>
        <p>{`The defaults work on many collections, but they are only defaults. Raising k1 lets repeats count for more, which helps spam: the spam page d3 scores ${f3(K1_SPAM[1].spam)} at k1 = 0.5, ${f3(K1_SPAM[2].spam)} at 1.2 and ${f3(K1_SPAM[4].spam)} at 3. The honest guide d1 climbs too, but more slowly (${f3(K1_SPAM[1].short)}, ${f3(K1_SPAM[2].short)}, ${f3(K1_SPAM[4].short)}), so the gap narrows.`}</p>
        <p>{`Across nine settings (k1 in 0.5, 1.2, 2; b in 0, 0.75, 1) the top three barely change: d1 and d2 stay first and second. What moves is the tail. With k1 = 2 and b above 0, d3 passes the long page d4 and ranks third; with b = 0 the long page keeps third place because nothing discounts its length. On six documents the grid only shows direction. On a real collection you would choose k1 and b by evaluating on judged queries (the metrics from `}<a href="/docs/search-ranking-recommendations/ranking-fundamentals">ranking fundamentals</a>) and keep the pair with the best NDCG.</p>
        <p>Rules of thumb: raise b for collections with wildly varying lengths, lower it where length carries real information (a long, thorough document is not a worse answer). Raise k1 where repeating a term really means more, such as long documents about one topic.</p>
      </>
    ),
    stage: at(8, <TuneMovie />),
    takeaway: 'k1 and b are tuned on judged queries; the top of this ranking is stable, the tail moves.',
  },
  {
    title: 'Fields: BM25F, briefly',
    body: (
      <>
        <p>A web page has a title, headings and a body, and a match in the title says more. <b>BM25F</b> handles this by weighting each field’s count, normalising each by its own length, adding them into one pseudo count, and saturating once.</p>
        <p>{`Made-up example (the weights are chosen, not learned): title weight 3, body weight 1, title b = 0.5 and body b = 0.75, average title ${4} words, average body ${40} words. Page A has “panel” once in a 3-word title: norm 1 − 0.5 + 0.5 × 3/4 = ${f3(F_A.nT)}, weighted count 3 × 1 / ${f3(F_A.nT)} = ${f3(F_A.tfp)}, tf part ${f3(F_A.part)}, score ${f3(IDF[1])} × ${f3(F_A.part)} = ${f3(F_A.score)}.`}</p>
        <p>{`Page B has “panel” twice in a 40-word body: weighted count 2, part ${f3(F_B.part)}, score ${f3(F_B.score)}. The title hit wins. If we glued title and body into one field, the two body mentions would win instead (0.947 against 0.700). Saturating once after the sum, rather than per field, is what keeps a word repeated across fields from being counted three times at full strength.`}</p>
      </>
    ),
    stage: at(9, <FieldMovie />),
    takeaway: 'BM25F: weight and length-normalise per field, add, then saturate once; a title hit can beat two body hits.',
  },
  {
    title: 'Hybrid: BM25 plus a dense retriever',
    body: (
      <>
        <p>BM25 matches words, so it misses synonyms; a dense (embedding) retriever matches meaning but can miss exact rare tokens. Hybrid search runs both and fuses the lists. There are two common ways, and we try both on our six documents with made-up dense similarities (0.71, 0.83, 0.35, 0.42, 0.74, 0.30).</p>
        <p>{`Score fusion first. BM25 runs 0 to ${f2(Math.max(...BM))} and cosines 0.30 to 0.83, so you cannot add them raw; min-max scaling puts each on 0 to 1. d1: BM25 scaled 1, dense (0.71 − 0.30) / (0.83 − 0.30) = ${f3(DENSE_MM[0])}, fused 0.5 × 1 + 0.5 × 0.774 = ${f3(FUSE[0])}. d2: ${f3(BM_MM[1])} and ${f3(DENSE_MM[1])}, fused ${f3(FUSE[1])}. Order: ${names(FUSE_ORDER)}.`}</p>
        <p>{`Reciprocal rank fusion (RRF) ignores scores and uses only ranks: RRF(d) = Σ 1 / (${RRF_K} + rank). d2 is BM25 rank 2 and dense rank 1: 1/62 + 1/61 = ${f2(RRF[1], 5)}. d1 is rank 1 and 3: 1/61 + 1/63 = ${f2(RRF[0], 5)}. RRF order: ${names(RRF_ORDER)}. d2 beats d1 by a hair here, while score fusion put d1 first. Neither is wrong: RRF needs no scaling and survives scores on different scales, score fusion keeps how big the gaps are. Both need a judged set to tune.`}</p>
      </>
    ),
    stage: at(10, <HybridMovie />),
    takeaway: 'Fuse BM25 and dense lists by scaled scores or by RRF (1 / (60 + rank)); the top two can swap.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What two problems does BM25 fix in TF-IDF?</dt><dd>{`Term saturation (the part is capped at k1 + 1 = ${f2(K1 + 1)}, so eight repeats give ${f3(SAT.part)} not 8) and length normalisation (K scales with dl / avgdl, so one mention in a ${LEN[3]}-word page earns ${f3(LENX[1].long)} against ${f3(LENX[1].short)} in a ${LEN[0]}-word one).`}</dd></dl>
        <dl className="lsn-qa"><dt>Why +1 inside the idf log?</dt><dd>{`Without it a word in more than half the documents gets a negative weight: df = 5 of 6 would be ${f3(Math.log(1.5 / 5.5))}. With it, idf stays positive (${f3(IDF[0])}).`}</dd></dl>
        <dl className="lsn-qa"><dt>What do k1 and b mean?</dt><dd>k1 controls how fast repeated words stop mattering; b controls how much long pages are penalised (0 none, 1 full). Defaults 1.2 and 0.75; tune them on judged queries.</dd></dl>
        <dl className="lsn-qa"><dt>BM25 or embeddings?</dt><dd>Both. BM25 is exact on rare tokens, cheap and needs no training; dense search finds synonyms. Fuse them with RRF or scaled scores. For learning the final order from many features see <a href="/docs/search-ranking-recommendations/learning-to-rank">learning to rank</a>.</dd></dl>
        <dl className="lsn-qa"><dt>When would you use BM25F?</dt><dd>When documents have fields of different value, such as title and body. Weight each field’s count, normalise by field length, sum, then saturate once.</dd></dl>
      </>
    ),
    stage: at(11, <BoardMovie />),
    takeaway: 'idf × saturated tf, length-normalised, summed; spam falls to fourth; fuse with dense by RRF.',
  },
];

export default function LcBm25({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
