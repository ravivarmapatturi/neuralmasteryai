import { useState } from 'react';
import LessonShell, { type LessonStep } from './LessonShell';
import {
  DispatchSortCostMovie,
  HeapLimitsMovie,
  HeapOrderMathMovie,
  HeapRecapMovie,
  HeapTechniquesMovie,
  PopSiftDownMovie,
  PushAppendMovie,
  SiftUpRootMovie,
  SiftUpStep1Movie,
  TopKStreamMovie,
} from './three/HeapsScenes';

/* ---------- step 6 extra: interactive min-heap push / pop sandbox ---------- */
function MinHeapSandbox() {
  const [heap, setHeap] = useState<number[]>([5, 20, 10, 30, 25, 15]);
  const [input, setInput] = useState('8');
  const [log, setLog] = useState('Min-heap ready. Push a number to watch sift-up, or Pop min to watch sift-down.');

  const pushVal = (raw: number) => {
    if (!Number.isFinite(raw) || heap.length >= 11) return;
    const next = [...heap, raw];
    let i = next.length - 1;
    const swaps: string[] = [];
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      if (next[i] < next[p]) {
        swaps.push(`swap idx ${i} (${next[i]}) <-> idx ${p} (${next[p]})`);
        [next[i], next[p]] = [next[p], next[i]];
        i = p;
      } else {
        break;
      }
    }
    setHeap(next);
    setLog(
      swaps.length > 0
        ? `Pushed ${raw}: ${swaps.join(' -> ')}. Stopped at idx ${i}.`
        : `Pushed ${raw} at idx ${i}: parent ${next[Math.floor((i - 1) / 2)] ?? raw} <= ${raw}, 0 swaps needed.`,
    );
  };

  const popMin = () => {
    if (heap.length === 0) return;
    const min = heap[0];
    if (heap.length === 1) {
      setHeap([]);
      setLog(`Popped root ${min}. Heap is now empty.`);
      return;
    }
    const next = [...heap];
    const last = next.pop()!;
    next[0] = last;
    let i = 0;
    const swaps: string[] = [];
    while (true) {
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      let sm = i;
      if (l < next.length && next[l] < next[sm]) sm = l;
      if (r < next.length && next[r] < next[sm]) sm = r;
      if (sm === i) break;
      swaps.push(`swap idx ${i} (${next[i]}) <-> smaller child idx ${sm} (${next[sm]})`);
      [next[i], next[sm]] = [next[sm], next[i]];
      i = sm;
    }
    setHeap(next);
    setLog(
      `Popped ${min}, moved ${last} to root: ${swaps.length > 0 ? swaps.join(' -> ') : '0 swaps needed'}. New root = ${next[0]}.`,
    );
  };

  return (
    <div className="lsn-calc">
      <div className="lsn-row">
        <button type="button" className="lsn-btn" onClick={popMin} disabled={heap.length === 0}>
          Pop min ({heap[0] ?? '—'})
        </button>
        {[3, 8, 17].map((v) => (
          <button key={v} type="button" className="lsn-btn lsn-btn--ghost" onClick={() => pushVal(v)} disabled={heap.length >= 11}>
            + Push {v}
          </button>
        ))}
        <button
          type="button"
          className="lsn-btn lsn-btn--ghost"
          onClick={() => {
            setHeap([5, 20, 10, 30, 25, 15]);
            setLog('Reset to [5, 20, 10, 30, 25, 15].');
          }}
        >
          Reset
        </button>
      </div>

      <form
        className="lsn-row"
        onSubmit={(e) => {
          e.preventDefault();
          const n = Number(input.trim());
          if (Number.isFinite(n)) pushVal(Math.round(n));
        }}
      >
        <label className="lsn-field" style={{ flex: 1 }}>
          <span>Custom SLA minutes to push:</span>
          <input value={input} type="number" min={1} max={999} onChange={(e) => setInput(e.target.value)} />
        </label>
        <button type="submit" className="lsn-btn" disabled={heap.length >= 11 || !input.trim()}>
          Push
        </button>
      </form>

      <div className="lsn-chips" aria-label="Heap array slots">
        {heap.map((v, idx) => (
          <span
            key={`${idx}-${v}`}
            className="lsn-chip"
            style={{
              background: idx === 0 ? '#bbf7d0' : '#dbeafe',
              border: idx === 0 ? '2px solid #16a34a' : '1px solid #3b82f6',
              minWidth: '3.6rem',
            }}
          >
            <small>idx {idx}</small>
            <b>{v}</b>
          </span>
        ))}
      </div>

      <p className="lsn-stats">
        Array: <b>[{heap.join(', ')}]</b> · Global min at <code>heap[0]</code>: <b>{heap[0] ?? 'empty'}</b>
      </p>
      <p className="lsn-note">{log}</p>
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'Re-sorting every order to find the urgent one',
    body: (
      <>
        <p>
          Contoso's dispatch worker always ships the order with the smallest remaining SLA minutes. On 64 pending orders,
          re-sorting the whole queue on every arrival burns <code>64 * log2(64) = 384</code> comparisons, and even
          keeping a sorted array shifts ~32 items.
        </p>
        <p>
          At 100,000 orders, re-sorting burns millions of ops per second! You never need a fully sorted list—only the
          single smallest item on top.
        </p>
      </>
    ),
    stage: <DispatchSortCostMovie />,
    takeaway: 'Full sorting wastes O(n log n) when you only ever pop the current minimum or maximum.',
  },
  {
    title: 'Keep only a partial order: parent before child',
    body: (
      <>
        <p>
          A binary min-heap relaxes sorting to one rule: every parent is <code>&lt;=</code> both of its children (
          <code>heap[0]</code> is always the global minimum), while left vs right siblings stay unordered.
        </p>
        <p>
          Because a heap is a complete binary tree packed level by level, it stores inside a plain array with zero
          pointers: parent of index <code>i</code> is <code>(i - 1) // 2</code>, left child is <code>2i + 1</code>, and
          right child is <code>2i + 2</code>.
        </p>
      </>
    ),
    stage: <HeapOrderMathMovie />,
    takeaway: 'A complete tree packed into an array obeys heap[parent] <= heap[child] with O(1) index math.',
  },
  {
    title: 'Step 1: push 5 into the first free slot',
    body: (
      <>
        <p>
          Start with Contoso's valid min-heap array <code>[10, 20, 15, 30, 25]</code>. Suddenly an urgent order with SLA{' '}
          <code>5</code> minutes arrives.
        </p>
        <p>
          Append <code>5</code> straight onto the end at index 5 (<code>[10, 20, 15, 30, 25, 5]</code>), preserving the
          complete-tree shape in O(1). Its parent sits at index <code>(5 - 1) // 2 = 2</code>, which holds{' '}
          <code>15</code>—violating <code>parent &lt;= child</code>!
        </p>
      </>
    ),
    stage: <PushAppendMovie />,
    takeaway: 'Push appends at the next free array slot at the bottom right before repairing upward.',
  },
  {
    title: 'Step 2: swap 5 with its parent 15',
    body: (
      <>
        <p>
          Sift-up compares the new urgent order <code>5</code> sitting at index 5 against its parent <code>15</code> at
          index 2. Because <code>5 &lt; 15</code>, swap indices <code>5</code> and <code>2</code>!
        </p>
        <p>
          Now the array holds <code>[10, 20, 5, 30, 25, 15]</code>. Order <code>5</code> climbed one level higher in
          O(1), and its new parent sits at <code>(2 - 1) // 2 = 0</code> holding root <code>10</code>.
        </p>
      </>
    ),
    stage: <SiftUpStep1Movie />,
    takeaway: 'Each sift-up step swaps a smaller child with its parent, climbing one level toward the root.',
  },
  {
    title: 'Step 3: 5 reaches the root and stops',
    body: (
      <>
        <p>
          Next, compare urgent order <code>5</code> at index 2 against its new parent <code>10</code> at index 0.
          Because <code>5 &lt; 10</code>, swap indices <code>2</code> and <code>0</code> to produce{' '}
          <code>[5, 20, 10, 30, 25, 15]</code>.
        </p>
        <p>
          Order <code>5</code> now sits at index 0 (the root) and stops! Pushing took just 2 swaps—never more than{' '}
          <code>O(log n)</code> comparisons for a heap of n items.
        </p>
      </>
    ),
    stage: <SiftUpRootMovie />,
    takeaway: 'Sift-up terminates at the root or whenever parent <= child, taking O(log n) worst-case swaps.',
  },
  {
    title: 'Step 4: pop the minimum, then sift down',
    body: (
      <>
        <p>
          When Contoso ships <code>5</code> (pop root), never shift the rest of the array! Move the LAST item (
          <code>15</code> at index 5) up into root index 0 (<code>[15, 20, 10, 30, 25]</code>) so the tree stays
          complete.
        </p>
        <p>
          Now sift <code>15</code> down: compare both children <code>20</code> (idx 1) and <code>10</code> (idx 2). Pick
          the <strong>smaller</strong> child <code>10</code> so <code>10</code> stays smaller than sibling{' '}
          <code>20</code>, and swap <code>0 &lt;-&gt; 2</code> to reach <code>[10, 20, 15, 30, 25]</code>. Done in
          O(log n)!
        </p>
      </>
    ),
    stage: <PopSiftDownMovie />,
    extra: { label: '✎ Try heap push & pop', node: <MinHeapSandbox /> },
    takeaway: 'Pop moves the last item to index 0, then swaps downward with its smaller child in O(log n).',
  },
  {
    title: 'Dispatch by heapq and a top-10 sellers board',
    body: (
      <>
        <p>
          Python's <code>heapq</code> runs Maya's dispatch queue directly in O(log n) per order (negate priorities to get
          a max-heap in Python). Heaps also solve streaming Top-K cleanly!
        </p>
        <p>
          To track Contoso's top 10 selling products across 1,000,000 sales without sorting everything, maintain a{' '}
          <strong>min-heap</strong> of size 10: whenever a new item beats <code>heap[0]</code>, replace{' '}
          <code>heap[0]</code> with <code>heapq.heapreplace</code>. Total time is O(n log 10) and RAM stays O(10).
        </p>
      </>
    ),
    stage: <TopKStreamMovie />,
    takeaway: 'Keep a min-heap of size k to track the top-k largest items in O(n log k) time and O(k) RAM.',
  },
  {
    title: 'Heapify, heap sort and the two-heap median',
    body: (
      <>
        <p>
          Three more heap techniques pay off everywhere. Building a heap from an unsorted array bottom-up (sifting down
          from index <code>n // 2 - 1</code> to <code>0</code>) runs in linear <strong>O(n)</strong> time, not O(n log
          n), because half the nodes are leaves!
        </p>
        <p>
          Heap sort sorts in-place in O(n log n) time and O(1) space (though slower cache-wise than quicksort). And
          pairing a max-heap for the lower half with a min-heap for the upper half tracks a streaming median in O(log n)
          per insert.
        </p>
      </>
    ),
    stage: <HeapTechniquesMovie />,
    takeaway: 'Bottom-up heapify builds a heap in O(n), and two balanced heaps maintain a live median in O(log n).',
  },
  {
    title: 'A heap is not sorted and cannot search',
    body: (
      <>
        <p>
          Never mistake a heap for a sorted array or a BST! Reading <code>heap[1]</code> and <code>heap[2]</code> tells
          you only that both exceed <code>heap[0]</code>, not which one is larger.
        </p>
        <p>
          Checking whether an arbitrary order ID exists inside a heap takes O(n) linear scan, and removing an interior
          key needs an index map or lazy-deletion set (mark cancelled IDs and skip them if they ever hit the root).
        </p>
      </>
    ),
    stage: <HeapLimitsMovie />,
    takeaway: 'Heaps give O(1) peek and O(log n) pop on the extreme only—never O(log n) arbitrary search.',
  },
  {
    title: 'Smallest on top, everything else roughly',
    body: (
      <>
        <p>
          A priority queue gives up total order on purpose: keeping just enough structure so every parent beats its
          children puts the next urgent task on top in O(1) and handles every update in O(log n).
        </p>
        <p>
          Pack it into an array, sift up on push, sift down on pop, and pair with lazy deletion or size-k caps whenever
          streams scale.
        </p>
      </>
    ),
    stage: <HeapRecapMovie />,
    takeaway: 'Partial parent-child order buys O(1) extreme peeks and O(log n) updates inside a compact array.',
  },
];

export default function Heaps({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
