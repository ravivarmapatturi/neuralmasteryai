import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  AttnMovie, AnnMovie, BpeMovie, DijkMovie, EditMovie, TopoMovie, TrieMovie, ViterbiMovie,
} from '../three/learn/AlgoMovies2';
import {
  BigOMovie, BinaryMovie, HashMovie, HeapMovie, LinearMovie, MemoryMovie, SortMovie, StackQueueMovie, WalkMovie,
} from '../three/learn/AlgoMovies';
import {
  ANN_STATS, BIN, BPE, CG_GRAD, corpusTokens, countsAt, DIJK, dijkPath, ED, hashTable, HEAP_TR, KAHN, linearLooks, memCost, SORT_COUNT, SORT_ALL_CMP, tokenize, TOPK_FINAL, VT, WALKS, walkPath,
} from '../three/learn/algoStoryData';

const FLOW = ['Counting steps', 'Big-O', 'Array vs list', 'Hash map', 'Stack, queue', 'BFS, DFS', 'Binary search', 'Sorting', 'Heap, top-k', 'BPE merges', 'Trie', 'Dijkstra', 'Graph order', 'Edit distance', 'Viterbi', 'Nearest neighbour', 'Attention n²'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Algorithms flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const c16 = countsAt(16), c32 = countsAt(32);
const [h4, h8, h16] = [4, 8, 16].map(hashTable);
const mem = { read: memCost('read'), front: memCost('front'), middle: memCost('middle') };
const bfs = WALKS.bfs, dfs = WALKS.dfs, bfsP = walkPath(bfs), dfsP = walkPath(dfs);
const heap3 = HEAP_TR[3][15], heap5 = HEAP_TR[5][15];
const top3 = TOPK_FINAL(3).map((x) => x.w).join(', ');
const lowest = tokenize('lowest'), newer = tokenize('newer');
const route = dijkPath(5), dEnd = DIJK[DIJK.length - 1];
const brute = ANN_STATS.brute, ivf1 = ANN_STATS.ivf1, ivf2 = ANN_STATS.ivf2, lay = ANN_STATS.layers;
const last = BPE.rounds[BPE.rounds.length - 1];

const STEPS: LessonStep[] = [
  {
    title: 'What an algorithm costs: counting steps',
    body: (
      <>
        <p className="lsn-definition">An <b>algorithm</b> is a step-by-step recipe; a <b>data structure</b> is a way of laying out data so that the steps you need are cheap. We judge a recipe by counting its steps, not by timing it, because a step count is the same on every computer.</p>
        <p>Throughout this lesson we follow one small language assistant. It reads a sentence, splits it into tokens, looks each token up in a vocabulary, retrieves similar documents, scores the next word, and finally learns from its mistake. Every stage hides an algorithm, and every number on every stage was counted by really running it.</p>
        <p>{`We start with the plainest recipe there is. The vocabulary holds 16 words in the order they arrived, and we want "owl". Look at the first word, then the next, and so on. "owl" turns up on look ${linearLooks('owl')}; "ant" on look ${linearLooks('ant')}. A word that is not there ("zebra") costs all 16 looks before we can say so.`}</p>
        <p>Watch the row of orange squares fill: that tally is the cost. Double the vocabulary and the worst case doubles, which we will soon call <b>O(n)</b>.</p>
      </>
    ),
    stage: at(0, <LinearMovie />),
    takeaway: 'Cost = number of steps. A scan can need every item, so its worst case grows with the list.',
  },
  {
    title: 'Big-O: the shape of the growth',
    body: (
      <>
        <p><b>Big-O</b> names the shape of that growth when the input size n gets large. It ignores constants, so 2n and 5n are both "O(n)": for big n the shape decides everything, the constant only shifts it.</p>
        <p>{`The stage runs the real algorithms and counts. At n = 16 a scan makes ${c16.linear} looks, binary search ${c16.binary}, merge sort ${c16.merge} comparisons and a simple bubble sort ${c16.bubble}. At n = 32 those become ${c32.linear}, ${c32.binary}, ${c32.merge} and ${c32.bubble}. Doubling n doubled the scan, added one look to binary search, a little more than doubled merge sort, and quadrupled bubble sort.`}</p>
        <p>The coloured curves are the textbook shapes. The red O(n²) curve leaves the top of the chart at n = 12, the violet O(n log n) near n = 28, and the green O(log n) curve barely rises at all. That gap is the whole reason we care.</p>
      </>
    ),
    stage: at(1, <BigOMovie />),
    takeaway: 'O(log n) barely moves, O(n) climbs steadily, O(n²) explodes: pick the shape before the code.',
  },
  {
    title: 'Arrays vs linked lists: how memory layout sets the cost',
    body: (
      <>
        <p>Memory is a long street of numbered houses. An <b>array</b> stores items in neighbouring houses, so item 9 is at the start address plus 9 steps of 8: one calculation, no searching. Tensors are arrays for exactly this reason.</p>
        <p>A <b>linked list</b> stores each item wherever there is room, and each node carries a pointer to the next. Nothing is forced to sit together, so inserting is cheap, but reaching item 9 means following the pointers from the head.</p>
        <p>{`Pick each operation on the stage. Reading item 9: array ${mem.read.arr} step, list ${mem.read.list} steps. Inserting at the front: the array must slide all 12 words right (${mem.front.arr} steps) while the list just adds a node and moves the head (${mem.front.list}). Inserting in the middle is close to a tie (${mem.middle.arr} against ${mem.middle.list}) because the list still has to walk there first.`}</p>
        <p>Neither wins everywhere. Arrays win when you read by position, which is most of machine learning; lists win when you insert and delete at known places.</p>
      </>
    ),
    stage: at(2, <MemoryMovie />),
    takeaway: 'Array: jump straight to an index. List: cheap to rewire, slow to reach. The layout decides.',
  },
  {
    title: 'Hash map: jump straight to the right bucket',
    body: (
      <>
        <p>A tokenizer must turn a word into its id thousands of times a second. Scanning the vocabulary each time is too slow, so it uses a <b>hash map</b>. A <b>hash function</b> turns the word into a number, and that number, taken modulo the number of buckets, says which bucket to open.</p>
        <p>Our hash adds up the letter codes. Two different words can land in the same bucket: a <b>collision</b>, which we handle by keeping a short chain in each bucket. The <b>load factor</b> is words divided by buckets, and it controls how long the chains grow.</p>
        <p>{`With 4 buckets the load factor is ${h4.load.toFixed(1)}, the longest chain has ${h4.maxChain} words, and an average lookup takes ${h4.avgProbes.toFixed(2)} looks. With 8 buckets the load factor is ${h8.load.toFixed(1)}, the chain ${h8.maxChain} and the lookup ${h8.avgProbes.toFixed(2)}. With 16 it is ${h16.load.toFixed(1)}, ${h16.maxChain} and ${h16.avgProbes.toFixed(2)}.`}</p>
        <p>That is the engineering rule: keep the load factor below about 0.75, growing the table when it is crossed, and a lookup stays a few looks however big the vocabulary gets: O(1) on average.</p>
      </>
    ),
    stage: at(3, <HashMovie />),
    takeaway: 'Hash to a bucket, then check a short chain. Keep the load factor low and lookups stay O(1).',
  },
  {
    title: 'Stacks and queues: the order things wait',
    body: (
      <>
        <p>Many algorithms need a place to park work that is not done yet. The only question is which item to take next, and two simple answers cover most of the field.</p>
        <p>A <b>stack</b> is <b>last in, first out</b>: you add and remove at the same end, like a pile of plates. Undo history, the function call stack and depth-first search all behave this way. A <b>queue</b> is <b>first in, first out</b>: add at the back, take from the front, like a line at a counter. Waiting requests, batching and breadth-first search behave this way.</p>
        <p>On the stage the same five words go in, in the same order. The stack hands them back reversed (mat on sat cat the); the queue hands them back in order. That one difference is about to become the difference between two graph searches.</p>
      </>
    ),
    stage: at(4, <StackQueueMovie />),
    takeaway: 'Stack: newest first. Queue: oldest first. Same items, opposite order out.',
  },
  {
    title: 'Graph search: BFS with a queue, DFS with a stack',
    body: (
      <>
        <p>A <b>graph</b> is nodes joined by edges: a knowledge graph, a web of linked documents, the agents in a multi-agent system. To explore it we keep a container of nodes waiting to be visited, take one, and add its unseen neighbours.</p>
        <p>{`Use a queue and you get <b>breadth-first search</b>: all nodes one hop away, then two hops, spreading like ripples. Use a stack and you get <b>depth-first search</b>: follow one path as far as it goes, then back up. Search for node 8 from node 0. BFS visits ${bfs.length} nodes and returns the path ${bfsP.join(' → ')}, which is guaranteed to have the fewest hops (${bfsP.length - 1}). DFS happens to stop after ${dfs.length} nodes, but its path ${dfsP.join(' → ')} is longer (${dfsP.length - 1} hops).`.replace(/<\/?b>/g, '')}</p>
        <p>Choose BFS when "closest" matters, DFS when you only need to reach or enumerate everything and memory is tight.</p>
      </>
    ),
    stage: at(5, <WalkMovie />),
    takeaway: 'BFS (queue) finds the fewest hops. DFS (stack) dives deep and can take a long way round.',
  },
  {
    title: 'Binary search: halve the list with every look',
    body: (
      <>
        <p>Now sort the vocabulary A to Z. Look at the middle word. If the word we want sorts later, the whole left half can be thrown away; if earlier, the right half. Every look halves what remains: 16, 8, 4, 2, 1.</p>
        <p>{`"owl" is found on look ${BIN.owl.length}, "ant" on look ${BIN.ant.length}, and even the missing "zebra" is proved absent in ${BIN.zebra.length} looks, where the scan from step 1 needed 16. With a million sorted words the answer arrives in at most 20 looks. That is <b>O(log n)</b>: each doubling of the data costs one extra look.`.replace(/<\/?b>/g, '')}</p>
        <p>The price is that the data must be sorted, or kept in a structure that stays sorted, such as a database index.</p>
      </>
    ),
    stage: at(6, <BinaryMovie />),
    takeaway: 'Sorted data + look in the middle = O(log n): a million words in 20 looks.',
  },
  {
    title: 'Sorting: the same job at very different costs',
    body: (
      <>
        <p>Ranking is everywhere in machine learning: documents by relevance, recommendations by score. Four classic recipes sort the same 16 numbers on the stage, and each comparison is counted.</p>
        <p>{`Bubble sort keeps swapping neighbours: ${SORT_COUNT.bubble} comparisons. Insertion sort slides each new item back into place: ${SORT_COUNT.insertion}. Quick sort picks a pivot and splits around it: ${SORT_COUNT.quick}. Merge sort sorts halves and merges them: ${SORT_COUNT.merge}. Bubble sort always does about n²/2; the good recipes do about n log n.`}</p>
        <p>At 16 items the gap is a few dozen comparisons. At a million items it is roughly 10¹² against 2×10⁷, the difference between a coffee break and a month. Insertion sort is also genuinely good when the data is already nearly sorted, which is why real libraries mix recipes.</p>
      </>
    ),
    stage: at(7, <SortMovie />),
    takeaway: 'Good sorts are O(n log n); naive ones O(n²). Count the comparisons and the gap shows.',
  },
  {
    title: 'A heap: keep the best few without sorting everything',
    body: (
      <>
        <p>{`A language model ends every step with one logit per vocabulary word, and decoding needs only the best few. Sorting all 16 would cost about ${SORT_ALL_CMP} comparisons. A `}<b>min-heap</b>{' of size k does less: it is a tree stored in an array in which each parent is smaller than its children, so the smallest kept value is always on top.'}</p>
        <p>{`Each new logit is compared with the top only. If it is not larger, skip it. If it is, it replaces the top and sinks to its place. Keeping the best 3 costs ${heap3.cmp} comparisons and ends with ${top3}; keeping 5 costs ${heap5.cmp}. The cost is O(n log k), and k is tiny.`}</p>
        <p><b>Beam search</b> uses exactly this at every generated word: keep the k most probable partial sentences, drop the rest. The same structure is the priority queue inside Dijkstra's algorithm, coming up shortly.</p>
      </>
    ),
    stage: at(8, <HeapMovie />),
    takeaway: 'A size-k min-heap keeps the top k with a single comparison against its root: O(n log k).',
  },
  {
    title: 'Byte-pair encoding: building the vocabulary',
    body: (
      <>
        <p>So far the vocabulary was given. Real tokenizers <i>learn</i> it with <b>byte-pair encoding</b> (BPE). Start with every word split into single letters. Count how often each neighbouring pair occurs, merge the most frequent pair into a new token, and repeat.</p>
        <p>{`Our tiny corpus is low (5 times), lower (2), newest (6) and widest (3): ${corpusTokens(BPE.start)} letters in all. Merge 1 joins "e" and "s" (${BPE.rounds[0].count} occurrences), merge 2 joins "es" and "t" into "est", then lo, low, ne, new and finally newest. After 7 merges the same text takes only ${corpusTokens(last.segs)} tokens and the vocabulary has grown from ${BPE.base.length} letters to ${BPE.vocab.length} tokens.`}</p>
        <p>Frequent chunks become single tokens, rare words fall back to pieces. The vocabulary size is a budget: more merges mean shorter sequences but a bigger lookup table.</p>
      </>
    ),
    stage: at(9, <BpeMovie />),
    takeaway: 'BPE: count neighbouring pairs, merge the commonest, repeat. Common chunks become one token.',
  },
  {
    title: 'Tries: tokenizing with shared prefixes',
    body: (
      <>
        <p>{`Once the vocabulary exists, the tokenizer must apply it fast. Comparing a word against all ${BPE.vocab.length} tokens at every position wastes time, because tokens share beginnings: "lo" and "low" start the same way. A `}<b>trie</b>{' (a prefix tree) stores each shared beginning once. Each node is one letter, and a green node marks a place where a token ends.'}</p>
        <p>{`To tokenize, walk down from the root one letter at a time and remember the last green node you passed: that is the longest token. "lowest" walks l, o, w (a token), then e, s, t (another), giving ${lowest.toks.map((q) => q.tok).join(' | ')} after touching ${lowest.touched} nodes where a flat scan would make ${lowest.scan} comparisons. "newer" becomes ${newer.toks.map((q) => q.tok).join(' | ')}: the trie has no token for "er", so single letters take over.`}</p>
        <p>The work depends on the length of the word, not on the size of the vocabulary.</p>
      </>
    ),
    stage: at(10, <TrieMovie />),
    takeaway: 'A trie shares prefixes: tokenizing costs the word length, not the vocabulary size.',
  },
  {
    title: 'Dijkstra: shortest routes with a priority queue',
    body: (
      <>
        <p>When edges have costs, fewest hops is no longer the same as cheapest. <b>Dijkstra's algorithm</b> finds the cheapest route from one node to all others. It keeps a best-known distance for each node (infinity at first) and a priority queue, the heap from before, ordered by distance.</p>
        <p>{`Repeat: pull the closest unsettled node, settle it, and check each neighbour. If going through this node is cheaper, record the better distance. On the stage, settling C first (distance 2) improves B from 4 to 3, and B in turn improves D to 8. The cheapest A to F route is ${route.map((r) => 'ABCDEFG'[r]).join(' → ')} with cost ${dEnd.dist[5]}, found in ${DIJK.length} settlements.`}</p>
        <p>It works because the closest unsettled node can never be improved later, as long as all costs are positive. Routing, GraphRAG hop-weighting and planning all use this idea.</p>
      </>
    ),
    stage: at(11, <DijkMovie />),
    takeaway: 'Always settle the closest unsettled node next; a heap finds it fast.',
  },
  {
    title: 'Topological order: the schedule behind backprop',
    body: (
      <>
        <p>Training computes a loss from the weights through a chain of small operations: a <b>computation graph</b>. An operation can only run once all its inputs are ready, so we need an order in which every node comes after its inputs: a <b>topological order</b>.</p>
        <p>{`The stage uses Kahn's method. Each node counts how many inputs are still missing. Nodes with zero missing inputs wait in a queue; take one, finish it, and lower the count of everything it feeds. The order that falls out is ${KAHN.order.map((i) => ['x', 'w', 'b', 'y', 'p', 'r', 'z', 'e', 'sq', 'L'][i]).join(', ')}.`}</p>
        <p>{`Backpropagation walks the very same order in reverse. Switch to the backward pass: each node receives the slope of the loss from the nodes it feeds. The weight w feeds two nodes, p and r, so it adds two contributions: ${CG_GRAD.wViaP} + ${CG_GRAD.wViaR} = ${CG_GRAD.g[1]}. Frameworks build this schedule for you automatically.`}</p>
      </>
    ),
    stage: at(12, <TopoMovie />),
    takeaway: 'Run a node only when its inputs are done; backprop is the same order reversed.',
  },
  {
    title: 'Dynamic programming: edit distance',
    body: (
      <>
        <p>{`How different are two strings? Spell-correction, fuzzy search and speech scoring all ask this. The <b>edit distance</b> is the fewest single-letter inserts, deletes and swaps that turn one into the other. For "sunny" and "snowy" the answer is ${ED.dist}.`.replace(/<\/?b>/g, '')}</p>
        <p>Trying every edit sequence explodes. <b>Dynamic programming</b> notices that the answer for two prefixes needs only the answers for three smaller prefix pairs. Fill a table, each cell using the cell above (delete), the cell to the left (insert) and the diagonal (keep or swap), and take the cheapest.</p>
        <p>{`Watch the readout while the table fills: each cell shows its three candidates and keeps the smallest. The bottom-right cell holds the distance, and tracing back along the cheapest choices lists the edits. The table computes ${ED.cells} cells; plain recursion, which recomputes the same sub-questions again and again, makes ${ED.calls.toLocaleString('en-US')} calls for this tiny pair.`}</p>
      </>
    ),
    stage: at(13, <EditMovie />),
    takeaway: 'Store answers to small sub-problems once and reuse them: 25 cells instead of thousands of calls.',
  },
  {
    title: 'Viterbi: the best path through a lattice',
    body: (
      <>
        <p>The same idea finds the best <i>sequence</i>. Tag each word of "the dog saw the cat run" as determiner (D), noun (N) or verb (V). Each word has probabilities for each tag, and each tag has probabilities for what follows it. We want the single most probable tagging.</p>
        <p>{`There are ${VT.paths} possible taggings. But the best way to reach a tag at word 4 depends only on the best way to reach each tag at word 3, so we keep one number per cell and one back-pointer (the best previous tag). That needs only ${VT.ops} products instead of enumerating ${VT.paths} paths.`}</p>
        <p>{`At the last word, pick the best cell and follow the arrows backwards: ${VT.path.map((i) => VT.tags[i]).join(' ')}, probability ${VT.prob.toExponential(2)}. The identical table is used to decode speech recognisers, to find the best segmentation, and in sequence models with a CRF layer.`}</p>
      </>
    ),
    stage: at(14, <ViterbiMovie />),
    takeaway: 'Keep the best score and a back-pointer per cell; follow the pointers back for the best sequence.',
  },
  {
    title: 'Nearest neighbours: exact vs approximate search',
    body: (
      <>
        <p>{`Retrieval turns text into vectors and asks "which stored vector is closest to the query?". Exact search measures the distance to every vector: ${brute.avg.toFixed(0)} distances for ${brute.avg.toFixed(0)} vectors, fine for thousands, hopeless for billions. Vector databases therefore accept a small chance of missing the best one.`}</p>
        <p>{`Two classic tricks. In an <b>IVF</b> index the vectors are grouped into cells around centroids; a query measures the 8 centroids, then scans only the nearest cell (${ivf1.avg.toFixed(0)} distances on average, right ${(ivf1.recall * 100).toFixed(0)}% of the time) or the nearest two (${ivf2.avg.toFixed(0)}, right ${(ivf2.recall * 100).toFixed(0)}%). In a layered graph index (the idea behind <b>HNSW</b>), a sparse top layer gives long jumps, each lower layer refines the position, and the bottom layer is searched locally: ${lay.avg.toFixed(0)} distances, right ${(lay.recall * 100).toFixed(0)}% of the time.`.replace(/<\/?b>/g, '')}</p>
        <p>{`Try them in order on the stage. This query lies close to a cell boundary: probing one cell misses the true neighbour (green ring), probing two or walking the layers finds it. More probing buys more recall for more distances; that dial is the whole trade-off. Over 41 queries the counts above are exact.`}</p>
      </>
    ),
    stage: at(15, <AnnMovie />),
    takeaway: 'ANN skips most vectors: fewer distances for a small, tunable chance of a miss.',
  },
  {
    title: 'Why attention is O(n²), and how to tame it',
    body: (
      <>
        <p>The last stage of our pipeline is the transformer itself. Every token scores how relevant every token is, an n × n grid:</p>
        <Tex block>{String.raw`\text{pairs} = n \times n = n^2`}</Tex>
        <p>Pick 4, 8 or 16 tokens: 16, 64, 256 cells. Double the text and the work quadruples. At 1,000 tokens that is a million pairs per head per layer, which is why long contexts are expensive.</p>
        <p>The other two buttons show the escape routes. A language model only looks backwards, so the upper triangle can be skipped (about half the cells). A sliding window of 4 keeps only the nearest neighbours, so the work grows in step with n instead of n². FlashAttention keeps all cells but reorganises memory access; sparse and linear attention drop cells.</p>
        <dl className="lsn-qa"><dt>Why ignore constants in Big-O?</dt><dd>For large inputs the growth shape dominates: an O(n log n) sort eventually beats an O(n²) one whatever the constants.</dd></dl>
        <dl className="lsn-qa"><dt>Binary search or a hash map?</dt><dd>Hash map: O(1) average, no order. Sorted array or tree: O(log n), plus range queries and ordering.</dd></dl>
        <dl className="lsn-qa"><dt>When is BFS better than DFS?</dt><dd>When you need the fewest hops. DFS needs less memory and suits exhaustive enumeration.</dd></dl>
        <dl className="lsn-qa"><dt>How does beam search use a heap?</dt><dd>It keeps the top-k partial sequences by score and discards the rest at each step.</dd></dl>
        <dl className="lsn-qa"><dt>What does dynamic programming need?</dt><dd>Overlapping sub-problems and an answer that builds from smaller answers; then each sub-problem is solved once.</dd></dl>
        <dl className="lsn-qa"><dt>Why is vector search approximate?</dt><dd>Exact search touches every vector. Cells or layers touch a small fraction and accept a small chance of missing the best neighbour.</dd></dl>
      </>
    ),
    stage: at(16, <AttnMovie />),
    takeaway: 'n tokens means n² pairs; masks and windows cut the grid, which is how long context becomes affordable.',
  },
];

export default function LcAlgorithmsDataStructures({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
