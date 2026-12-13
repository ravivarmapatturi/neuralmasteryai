import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  AttnMovie, BinaryMovie, GrowthMovie, HashMovie, HeapMovie, LinearMovie, SortMovie,
  BIN, BUBBLE_C, BUCKETS, hash, LINEAR_STEPS, MERGE_C, TABLE, TARGET, TOPK,
} from '../three/learn/AlgoBasics3D';

const FLOW = ['Cost of a recipe', 'Big-O', 'Binary search', 'Hash map', 'Sorting', 'Heap / top-k', 'Attention O(n²)'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Algorithms flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const b = hash(TARGET);

const STEPS: LessonStep[] = [
  {
    title: 'What an algorithm costs',
    body: (
      <>
        <p className="lsn-definition">An <b>algorithm</b> is a step-by-step recipe for solving a problem; a <b>data structure</b> is a way of organising data so that the steps you need are cheap. <b>Complexity</b> (Big-O) describes how an algorithm's work grows as its input grows.</p>
        <p>Our running example is a <b>vocabulary of 16 words</b>, the kind of list a tokenizer looks words up in. The job: find the word "{TARGET}".</p>
        <p>{`The simplest recipe is `}<b>linear search</b>{`: look at the first word, then the next, and so on. Here "${TARGET}" is found on look ${LINEAR_STEPS}; in the worst case it takes all 16. With 16,000 words it could take 16,000 looks. The work grows in step with the number of words.`}</p>
        <p>We measure an algorithm by counting steps like these, not seconds, because steps do not depend on how fast the computer is.</p>
      </>
    ),
    stage: at(0, <LinearMovie />),
    takeaway: 'Cost = number of steps; linear search grows in step with the list.',
  },
  {
    title: 'Big-O: how the work grows',
    body: (
      <>
        <p><b>Big-O</b> names the shape of that growth when the input size n gets large. It ignores constant factors (2n and 5n are both "O(n)") because for big n the shape is what matters.</p>
        <ul>
          <li><b>O(1)</b>: same work at any size (a hash lookup).</li>
          <li><b>O(log n)</b>: one extra step each time n doubles (binary search).</li>
          <li><b>O(n)</b>: work grows in step with n (scanning a list).</li>
          <li><b>O(n log n)</b>: a good sort.</li>
          <li><b>O(n²)</b>: every item with every other item (self-attention).</li>
        </ul>
        <p>Switch n on the stage from 16 to 4,096: O(log n) goes from 4 to 12 steps, while O(n²) goes from 256 to over 16 million. Heights are on a log scale so all five fit.</p>
      </>
    ),
    stage: at(1, <GrowthMovie />),
    takeaway: 'Big-O = growth shape; O(log n) barely moves, O(n²) explodes.',
  },
  {
    title: 'Binary search: halve the list each look',
    body: (
      <>
        <p>Sort the vocabulary A → Z first. Now look at the <b>middle</b> word. If "{TARGET}" comes later in the alphabet, the whole left half can be thrown away; if earlier, the right half.</p>
        <p>{`Each look halves what is left: 16 → 8 → 4 → 2 → 1. Here "${TARGET}" is found on look ${BIN.length}. With a million sorted words, at most 20 looks. That is `}<b>O(log n)</b>.</p>
        <p>The catch: the data must be sorted (or kept in a sorted structure, like a balanced tree or a database index).</p>
      </>
    ),
    stage: at(2, <BinaryMovie />),
    takeaway: 'Sorted data + look in the middle = O(log n).',
  },
  {
    title: 'Hash map: jump straight to the right bucket',
    body: (
      <>
        <p>A <b>hash map</b> (a dictionary in Python) does even better. A <b>hash function</b> turns the word into a number, and that number says which <b>bucket</b> to store it in. To find a word, compute its hash and look only in that bucket.</p>
        <p>{`Our hash adds up the letter codes and takes the remainder after dividing by ${BUCKETS}. "${TARGET}" goes to bucket ${b}, which also holds ${TABLE[b].filter((w) => w !== TARGET).join(' and ')}: two words with the same bucket is a `}<b>collision</b>{`, so we check ${TABLE[b].length} words instead of 1.`}</p>
        <p>With a good hash and enough buckets, each bucket stays tiny, so a lookup takes a few steps no matter how big the vocabulary: <b>O(1) on average</b>. Tokenizer vocabularies, caches and de-duplication all use this.</p>
      </>
    ),
    stage: at(3, <HashMovie />),
    takeaway: 'Hash → bucket → a few looks: O(1) on average.',
  },
  {
    title: 'Sorting: the same job, very different costs',
    body: (
      <>
        <p>Ranking is everywhere in ML: retrieved documents by relevance, recommendations by score. Both algorithms on the stage sort the same 16 scores, and the code really counts every comparison:</p>
        <ul>
          <li>{`A simple sort (bubble sort) compares neighbours again and again: ${BUBBLE_C} comparisons. That grows like `}<b>O(n²)</b>.</li>
          <li>{`Merge sort splits the list in halves, sorts each half, then merges them: ${MERGE_C} comparisons. That grows like `}<b>O(n log n)</b>.</li>
        </ul>
        <p>At 16 items the gap is small. At a million items it is about a trillion comparisons against about twenty million.</p>
      </>
    ),
    stage: at(4, <SortMovie />),
    takeaway: 'Good sorts are O(n log n); naive ones O(n²).',
  },
  {
    title: 'A heap: keep the best few without sorting everything',
    body: (
      <>
        <p>{`Often you only need the top few, say the best ${TOPK} of many candidates. A `}<b>min-heap</b>{` keeps the ${TOPK} best seen so far with the smallest of them on top. For each new score, compare it with the top only: if it is bigger, swap it in; if not, ignore it.`}</p>
        <p>That costs O(n log k) instead of sorting all n. <b>Beam search</b> in language models does exactly this at every generated word: it keeps the k most probable partial sentences and drops the rest.</p>
      </>
    ),
    stage: at(5, <HeapMovie />),
    takeaway: 'Min-heap of size k: compare with the top, O(n log k).',
  },
  {
    title: 'Why attention is O(n²)',
    body: (
      <>
        <p>In a transformer, every token scores how relevant every other token is. With n tokens that is an n × n grid of scores:</p>
        <Tex block>{String.raw`\text{pairs} = n \times n = n^2`}</Tex>
        <p>Pick 4, 8 or 16 tokens on the stage: 16, 64, 256 cells. Double the text, four times the work. That is why long contexts are expensive, and why FlashAttention (smarter memory use) and sparse or linear attention (skip most pairs) exist.</p>
        <dl className="lsn-qa"><dt>Why ignore constants in Big-O?</dt><dd>For large inputs the growth shape dominates: an O(n log n) sort beats an O(n²) one eventually, whatever the constants.</dd></dl>
        <dl className="lsn-qa"><dt>Binary search vs hash map?</dt><dd>Hash map: O(1) average lookups, no order. Sorted array or tree: O(log n) lookups, but also range queries and ordering.</dd></dl>
        <dl className="lsn-qa"><dt>How does beam search use a heap?</dt><dd>It keeps the top-k partial sequences by score and discards the rest at each step.</dd></dl>
      </>
    ),
    stage: at(6, <AttnMovie />),
    takeaway: 'n tokens → n² pairs: the bottleneck of long-context LLMs.',
  },
];

export default function LcAlgorithmsDataStructures({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
