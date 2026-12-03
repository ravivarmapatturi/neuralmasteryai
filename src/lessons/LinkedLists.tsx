import { useState } from 'react';
import LessonShell, { type LessonStep } from './LessonShell';
import {
  ArrayVsLinkedMovie,
  DoublyUnlinkMovie,
  LinkedListRecapMovie,
  ListVariantsMovie,
  MergeTwoListsMovie,
  NodeChainMovie,
  PitfallsMovie,
  PrependHeadMovie,
  ReverseFinishMovie,
  ReverseFlipMovie,
} from './three/LinkedListsScenes';

/* ---------- step 4 extra: interactive recently viewed doubly-linked LRU bar ---------- */
const EXTRA_PRODUCTS = ['Clock', 'Chair', 'Bowl', 'Desk'];

function RecentListExplorer() {
  const [nodes, setNodes] = useState<string[]>(['Vase', 'Mug', 'Lamp', 'Rug', 'Pot']);
  const [lastOp, setLastOp] = useState<string>('Click any item below to unlink it from its neighbors and move it to head in O(1).');
  const [shiftsSaved, setShiftsSaved] = useState(0);

  const clickItem = (item: string) => {
    const idx = nodes.indexOf(item);
    if (idx === 0) {
      setLastOp(`${item} is already at head -> 0 pointer writes needed.`);
      return;
    }
    const prev = nodes[idx - 1];
    const next = nodes[idx + 1] ?? 'TAIL*';
    setNodes([item, ...nodes.slice(0, idx), ...nodes.slice(idx + 1)]);
    setShiftsSaved((s) => s + idx);
    setLastOp(
      `Unlinked ${item}: ${prev}.next = ${next}, ${next}.prev = ${prev}; moved ${item} before ${nodes[0]} (saved ${idx} array shift${idx === 1 ? '' : 's'}).`,
    );
  };

  const addProduct = (item: string) => {
    if (nodes.includes(item)) {
      clickItem(item);
      return;
    }
    setNodes([item, ...nodes.slice(0, 4)]);
    setShiftsSaved((s) => s + 4);
    setLastOp(`Prepended ${item}: ${item}.next = ${nodes[0]}, head = ${item} (evicted ${nodes[nodes.length - 1]} at tail in O(1)).`);
  };

  return (
    <div className="lsn-calc">
      <div className="lsn-row">
        <span className="lsn-stats">Click an active node to move it to front:</span>
        <button
          type="button"
          className="lsn-btn lsn-btn--ghost"
          onClick={() => {
            setNodes(['Vase', 'Mug', 'Lamp', 'Rug', 'Pot']);
            setShiftsSaved(0);
            setLastOp('Reset chain to HEAD* <-> Vase <-> Mug <-> Lamp <-> Rug <-> Pot <-> TAIL*.');
          }}
        >
          Reset
        </button>
      </div>

      <div className="lsn-chips" aria-label="Doubly linked recently viewed chain">
        <span className="lsn-chip" style={{ background: '#fde68a' }}>
          <b>HEAD*</b>
          <small>sentinel</small>
        </span>
        {nodes.map((item, idx) => (
          <button
            key={item}
            type="button"
            className="lsn-chip"
            onClick={() => clickItem(item)}
            style={{
              background: idx === 0 ? '#bbf7d0' : '#dbeafe',
              border: idx === 0 ? '2px solid #16a34a' : '1px solid #3b82f6',
              cursor: 'pointer',
              font: 'inherit',
            }}
          >
            <b>{item}</b>
            <small>{idx === 0 ? 'head' : `idx ${idx}`}</small>
          </button>
        ))}
        <span className="lsn-chip" style={{ background: '#fde68a' }}>
          <b>TAIL*</b>
          <small>sentinel</small>
        </span>
      </div>

      <div className="lsn-pills" role="group" aria-label="Open a new product">
        {EXTRA_PRODUCTS.map((p) => (
          <button key={p} type="button" onClick={() => addProduct(p)}>
            + Open {p}
          </button>
        ))}
      </div>

      <p className="lsn-stats">
        Pointer rewires per click: <b>O(1) constant</b> · Array element shifts avoided so far: <b>{shiftsSaved}</b>
      </p>
      <p className="lsn-note">{lastOp}</p>
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'A recently viewed list that shifts on every click',
    body: (
      <>
        <p>
          Contoso displays each shopper's Recently Viewed items at the top of the page. When Maya clicks an older item or
          adds a new product at index 0 of a plain array, every earlier item must slide one slot to the right.
        </p>
        <p>
          If a shopper browses 1,000 items or an in-memory cache tracks 10,000 recent keys, shifting the array on every
          click wastes O(n) work instead of rewiring a few pointers in O(1).
        </p>
      </>
    ),
    stage: <ArrayVsLinkedMovie />,
    takeaway: 'Shifting an array on every move-to-front costs O(n), while pointer rewiring stays O(1).',
  },
  {
    title: 'Nodes that point to the next node',
    body: (
      <>
        <p>
          A singly linked list drops contiguous memory. Each item lives inside its own node containing two pieces: the
          payload (<code>value</code>) and a pointer (<code>next</code>) holding the address of the following node.
        </p>
        <p>
          The list starts at a <code>head</code> reference (<code>Mug -&gt; Lamp -&gt; Rug -&gt; Pot</code>) and
          terminates when the tail's <code>next</code> points to <code>None</code>. To reach index 3, you must hop node
          by node in O(n), yet editing at a known node takes O(1).
        </p>
      </>
    ),
    stage: <NodeChainMovie />,
    takeaway: 'Linked nodes trade O(1) random indexing for O(1) pointer splices once you hold the node.',
  },
  {
    title: 'Step 1: insert at the head in O(1)',
    body: (
      <>
        <p>
          When a shopper opens a brand-new product (<code>Vase</code>), prepending it to the front takes two pointer
          assignments regardless of list length.
        </p>
        <p>
          First, set <code>vase.next = head</code> so <code>Vase</code> links straight to <code>Mug</code>. Second, move{' '}
          <code>head = vase</code>. Zero existing nodes moved in memory, and the operation completes in strict O(1) time.
        </p>
      </>
    ),
    stage: <PrependHeadMovie />,
    takeaway: 'Prepending a node sets new.next = head and updates head = new in two O(1) steps.',
  },
  {
    title: 'Step 2: unlink a node and move it to front',
    body: (
      <>
        <p>
          Now the shopper clicks <code>Lamp</code>, which already sits in the middle between <code>Mug</code> and{' '}
          <code>Rug</code>. In a doubly linked list, every node holds both <code>prev</code> and <code>next</code>{' '}
          pointers.
        </p>
        <p>
          We unlink <code>Lamp</code> cleanly in O(1): <code>Lamp.prev.next = Lamp.next</code> (<code>Mug -&gt; Rug</code>
          ) and <code>Lamp.next.prev = Lamp.prev</code> (<code>Rug.prev = Mug</code>). Then we attach <code>Lamp</code>{' '}
          right in front of <code>Vase</code> as the new head.
        </p>
      </>
    ),
    stage: <DoublyUnlinkMovie />,
    extra: { label: '✎ Try recent list', node: <RecentListExplorer /> },
    takeaway: 'Doubly linked nodes unlink themselves in O(1) without scanning from head to find prev.',
  },
  {
    title: 'Singly, doubly, circular and the sentinel',
    body: (
      <>
        <p>
          Pick the link layout that matches your edits. Singly linked lists save one pointer per node and suit stacks or
          forward streams. Doubly linked lists store <code>prev</code> + <code>next</code> so removing any given node
          takes O(1), powering LRU caches.
        </p>
        <p>
          Circular lists link <code>tail.next = head</code> for round-robin loops, and adding a dummy sentinel node at
          head/tail eliminates null-edge <code>if</code> checks on empty lists.
        </p>
      </>
    ),
    stage: <ListVariantsMovie />,
    takeaway: 'Use doubly linked + sentinel nodes when you delete arbitrary nodes cleanly in O(1).',
  },
  {
    title: 'Reverse step 1: turn each pointer around',
    body: (
      <>
        <p>
          Reversing a linked list in place uses three pointers: <code>prev = None</code>, <code>cur = head</code>, and{' '}
          <code>nxt</code>. Before flipping <code>cur.next = prev</code>, always save <code>nxt = cur.next</code> so you
          do not drop the rest of the list!
        </p>
        <p>
          On <code>[Mug, Lamp, Rug, Pot]</code>, <code>cur</code> walks left to right (<code>0 -&gt; 1 -&gt; 2 -&gt; 3</code>
          ): first <code>Mug</code> points to <code>None</code>, then <code>Lamp</code> points back to <code>Mug</code>,{' '}
          <code>Rug</code> to <code>Lamp</code>, and <code>Pot</code> to <code>Rug</code>.
        </p>
      </>
    ),
    stage: <ReverseFlipMovie />,
    takeaway: 'Save nxt = cur.next, flip cur.next = prev, then advance prev = cur and cur = nxt.',
  },
  {
    title: 'Reverse step 2: prev becomes the new head',
    body: (
      <>
        <p>
          After <code>Pot</code> flips its pointer back to <code>Rug</code>, <code>nxt</code> is <code>None</code>.
          Advancing <code>prev = cur</code> puts <code>prev</code> squarely on <code>Pot</code>, and <code>cur = nxt</code>{' '}
          hits <code>None</code> so the while-loop exits.
        </p>
        <p>
          Return <code>prev</code> as the brand-new head (<code>Pot -&gt; Rug -&gt; Lamp -&gt; Mug -&gt; None</code>).
          Every link flipped cleanly in one O(n) pass using O(1) extra memory.
        </p>
      </>
    ),
    stage: <ReverseFinishMovie />,
    takeaway: 'When cur reaches None, prev points to the final node—the new head of the reversed list.',
  },
  {
    title: 'Merge phone and laptop histories in one pass',
    body: (
      <>
        <p>
          Shoppers browse Contoso on both phone and laptop, creating two sorted timestamp chains (<code>10, 22</code> on
          phone; <code>15, 30</code> on laptop). Merging them in one pass uses a dummy sentinel head and a{' '}
          <code>tail</code> pointer.
        </p>
        <p>
          Compare the two front nodes (<code>10</code> vs <code>15</code>): wire <code>tail.next</code> to{' '}
          <code>10</code> (phone), advance phone, then attach <code>15</code> (laptop), <code>22</code> (phone), and{' '}
          <code>30</code> (laptop). Total time is O(n + m) with O(1) extra nodes.
        </p>
      </>
    ),
    stage: <MergeTwoListsMovie />,
    takeaway: 'Merge two sorted linked lists cleanly in O(n + m) by attaching the smaller head to a dummy tail.',
  },
  {
    title: 'Lost nodes, None checks and cache misses',
    body: (
      <>
        <p>
          Three sharp edges trip up linked-list code. Flipping <code>cur.next = prev</code> before saving{' '}
          <code>nxt = cur.next</code> leaks the rest of the chain immediately. Calling <code>head.next</code> without
          checking <code>if head is None</code> crashes on empty inputs.
        </p>
        <p>
          Finally, because nodes scatter across heap RAM, CPU prefetcher cache hits drop compared to flat arrays—so use
          arrays whenever middle inserts are rare.
        </p>
      </>
    ),
    stage: <PitfallsMovie />,
    takeaway: 'Save next before rewiring, guard None pointers, and prefer arrays unless O(1) splices matter.',
  },
  {
    title: 'Rewire pointers instead of shifting items',
    body: (
      <>
        <p>
          Whenever your workflow inserts, removes, or reorders items at known spots—like LRU caches, recently viewed
          bars, or undo chains—rewiring pointers keeps edits O(1).
        </p>
        <p>
          Pair doubly linked nodes with a dummy sentinel to avoid edge branches, keep three pointers straight during
          reversal, and fall back to contiguous arrays when fast random indexing or cache speed wins.
        </p>
      </>
    ),
    stage: <LinkedListRecapMovie />,
    takeaway: 'Use linked lists when pointer splices beat array shifts, and guard every rewire step.',
  },
];

export default function LinkedLists({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
