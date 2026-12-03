import { useState } from 'react';
import LessonShell, { type LessonStep } from './LessonShell';
import {
  ArrayShiftProblemMovie,
  BfsQueueMovie,
  EnqueueDequeueMovie,
  FifoQueueMovie,
  QueuePitfallsMovie,
  QueueRecapMovie,
  RateLimiterDequeMovie,
  RingFillMovie,
  RingWrapMovie,
  SlidingWindowMaxMovie,
} from './three/QueuesScenes';

/* ---------- step 5 extra: interactive modulo-4 ring buffer simulator ---------- */
function RingBufferSandbox() {
  const CAP = 4;
  const [buf, setBuf] = useState<(string | null)[]>([null, '#102', '#103', '#104']);
  const [head, setHead] = useState(1);
  const [tail, setTail] = useState(0);
  const [size, setSize] = useState(3);
  const [nextOrder, setNextOrder] = useState(105);
  const [log, setLog] = useState('Started with [#102, #103, #104]: head=1, tail=0 (wrapped!), size=3.');

  const enqueue = () => {
    if (size >= CAP) return;
    const item = `#${nextOrder}`;
    const nextBuf = [...buf];
    nextBuf[tail] = item;
    const nextTail = (tail + 1) % CAP;
    setBuf(nextBuf);
    setTail(nextTail);
    setSize((s) => s + 1);
    setNextOrder((n) => n + 1);
    setLog(
      `enqueue(${item}) wrote to slot ${tail}; tail wrapped (${tail} + 1) % ${CAP} = ${nextTail}.` +
        (nextTail === head ? ' head == tail & size == 4 -> FULL!' : ''),
    );
  };

  const dequeue = () => {
    if (size <= 0) return;
    const removed = buf[head];
    const nextBuf = [...buf];
    nextBuf[head] = null;
    const nextHead = (head + 1) % CAP;
    setBuf(nextBuf);
    setHead(nextHead);
    setSize((s) => s - 1);
    setLog(
      `dequeue() removed ${removed} from slot ${head}; head stepped (${head} + 1) % ${CAP} = ${nextHead}.` +
        (nextHead === tail ? ' head == tail & size == 0 -> EMPTY!' : ''),
    );
  };

  const reset = () => {
    setBuf([null, '#102', '#103', '#104']);
    setHead(1);
    setTail(0);
    setSize(3);
    setNextOrder(105);
    setLog('Reset to [_, #102, #103, #104]: head=1, tail=0, size=3.');
  };

  return (
    <div className="lsn-calc">
      <div className="lsn-row">
        <button type="button" className="lsn-btn" onClick={enqueue} disabled={size >= CAP}>
          enqueue(#{nextOrder})
        </button>
        <button type="button" className="lsn-btn" onClick={dequeue} disabled={size <= 0}>
          dequeue() from head={head}
        </button>
        <button type="button" className="lsn-btn lsn-btn--ghost" onClick={reset}>
          Reset
        </button>
      </div>

      <div className="lsn-chips" aria-label="Ring buffer slots">
        {buf.map((val, idx) => {
          const isH = idx === head;
          const isT = idx === tail;
          return (
            <span
              key={idx}
              className="lsn-chip"
              style={{
                background: val ? '#dbeafe' : '#f1f5f9',
                border: isH && isT ? '2px solid #dc2626' : isH ? '2px solid #2563eb' : isT ? '2px solid #16a34a' : '1px solid rgba(0,0,0,0.1)',
                minWidth: '5.2rem',
              }}
            >
              <small>
                slot {idx}
                {isH ? ' · head' : ''}
                {isT ? ' · tail' : ''}
              </small>
              <b>{val ?? '—'}</b>
            </span>
          );
        })}
      </div>

      <p className="lsn-stats">
        head = <b>{head}</b> · tail = <b>{tail}</b> · size = <b>{size} / {CAP}</b>{' '}
        {head === tail ? (size === CAP ? '— head == tail & size == 4 (FULL)' : '— head == tail & size == 0 (EMPTY)') : ''}
      </p>
      <p className="lsn-note">{log}</p>
    </div>
  );
}

/* ---------- step 6 extra: interactive sliding-log rate limiter ---------- */
function RateLimiterSandbox() {
  const MAX_REQ = 3;
  const WINDOW = 10;
  const [now, setNow] = useState(12);
  const [reqs, setReqs] = useState<number[]>([1, 4, 8]);
  const [status, setStatus] = useState('Clock at t=12s with [1s, 4s, 8s] stored. Send a request or advance time.');
  const [ok, setOk] = useState(true);

  const sendRequestAt = (t: number) => {
    const cutoff = t - WINDOW;
    const expired = reqs.filter((x) => x <= cutoff);
    const active = reqs.filter((x) => x > cutoff);
    if (active.length >= MAX_REQ) {
      setReqs(active);
      setOk(false);
      setStatus(`t=${t}s (cutoff=${cutoff}s): popped ${expired.length}, still ${active.length}/${MAX_REQ} active -> 429 Too Many Requests!`);
    } else {
      const next = [...active, t];
      setReqs(next);
      setOk(true);
      setStatus(`t=${t}s (cutoff=${cutoff}s): popleft() expired [${expired.join(', ') || 'none'}] -> append(${t}s), 200 OK (${next.length}/${MAX_REQ}).`);
    }
  };

  const reset = () => {
    setNow(12);
    setReqs([1, 4, 8]);
    setOk(true);
    setStatus('Reset to t=12s with deque [1s, 4s, 8s].');
  };

  return (
    <div className="lsn-calc">
      <div className="lsn-row">
        <button type="button" className="lsn-btn" onClick={() => sendRequestAt(now)}>
          Send request at t={now}s
        </button>
        <button type="button" className="lsn-btn lsn-btn--ghost" onClick={() => setNow((n) => n + 1)}>
          Clock +1s
        </button>
        <button type="button" className="lsn-btn lsn-btn--ghost" onClick={() => setNow((n) => n + 3)}>
          Clock +3s
        </button>
        <button type="button" className="lsn-btn lsn-btn--ghost" onClick={reset}>
          Reset
        </button>
      </div>

      <div className="lsn-chips" aria-label="Rate limiter deque timestamps">
        {reqs.length === 0 ? (
          <span className="lsn-chip" style={{ background: '#f1f5f9' }}>
            <small>deque empty</small>
          </span>
        ) : (
          reqs.map((ts, idx) => (
            <span
              key={`${ts}-${idx}`}
              className="lsn-chip"
              style={{ background: ts <= now - WINDOW ? '#fee2e2' : '#dbeafe' }}
            >
              <b>t={ts}s</b>
              <small>{ts <= now - WINDOW ? 'expired (<= cutoff)' : 'active'}</small>
            </span>
          ))
        )}
      </div>

      <p className={ok ? 'lsn-calc__ok' : 'lsn-calc__bad'}>{status}</p>
      <p className="lsn-note">
        Current clock: <b>t={now}s</b> · Window cutoff: <b>{now - WINDOW}s</b> · Limit: <b>{MAX_REQ} req / {WINDOW}s</b>.
      </p>
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'An order queue that shifts the whole backlog',
    body: (
      <>
        <p>
          Contoso lines up incoming checkout orders <code>[#101, #102, #103, #104, #105]</code> in a plain array. When a
          worker pulls <code>#101</code> from the front using <code>list.pop(0)</code>, Python shifts <code>#102</code>,{' '}
          <code>#103</code>, <code>#104</code>, and <code>#105</code> left one slot.
        </p>
        <p>
          If a flash sale queues 100,000 orders, popping every single one from index 0 costs O(n^2) total
          shifts—turning a fast checkout pipeline into a frozen backlog.
        </p>
      </>
    ),
    stage: <ArrayShiftProblemMovie />,
    takeaway: 'Dequeueing from index 0 of a plain array shifts every waiting order and scales quadratically.',
  },
  {
    title: 'First in, first out',
    body: (
      <>
        <p>
          A queue enforces First In, First Out (FIFO)—just like a bakery line where the first customer in line gets
          served first.
        </p>
        <p>
          Instead of sliding elements forward, a real queue keeps separate front (<code>head</code>) and rear (
          <code>tail</code>) anchors so both <code>enqueue</code> (join rear) and <code>dequeue</code> (leave front) run
          in strict O(1) time.
        </p>
      </>
    ),
    stage: <FifoQueueMovie />,
    takeaway: 'Queues serve arrivals in FIFO order with O(1) enqueue at the rear and O(1) dequeue at the front.',
  },
  {
    title: 'Step 1: enqueue at the rear, dequeue at the front',
    body: (
      <>
        <p>
          Look at a 4-slot order queue holding <code>#101</code>, <code>#102</code>, <code>#103</code>, and{' '}
          <code>#104</code>. Order <code>#101</code> arrived earliest and sits at the front ready to ship.
        </p>
        <p>
          When <code>#105</code> enqueues at the rear of this 4-slot queue, <code>#101</code> exits cleanly from the
          front to make room without shifting <code>#102</code>, <code>#103</code>, or <code>#104</code> in memory.
        </p>
      </>
    ),
    stage: <EnqueueDequeueMovie />,
    takeaway: 'FIFO queues push new arrivals at the rear and drain completed items from the front.',
  },
  {
    title: 'Step 2: a ring buffer fills toward the end',
    body: (
      <>
        <p>
          How do you build an O(1) queue inside a fixed array of capacity 4 without shifting? Keep two index pointers:{' '}
          <code>head</code> (next item to read) and <code>tail</code> (next free slot to write).
        </p>
        <p>
          Suppose <code>#101</code> already dequeued from index 0, so <code>head</code> sits at index 1 (
          <code>#102</code>). As <code>#103</code> and <code>#104</code> enqueue rightward into slots 2 and 3,{' '}
          <code>tail</code> advances to index 3 and wraps to slot 0—leaving index 0 open behind <code>head</code>!
        </p>
      </>
    ),
    stage: <RingFillMovie />,
    takeaway: 'Advancing head and tail independently keeps dequeue O(1) and leaves freed slots behind head.',
  },
  {
    title: 'Step 3: head and tail both wrap around',
    body: (
      <>
        <p>
          Instead of stopping at index 3 of a 4-slot array, wrap around using modulo capacity:{' '}
          <code>next_idx = (idx + 1) % 4</code>!
        </p>
        <p>
          After <code>#104</code> fills slot 3, <code>tail</code> wraps via <code>(3 + 1) % 4 = 0</code> so{' '}
          <code>#105</code> lands cleanly in freed slot 0 (<code>tail</code> becomes 1), and dequeueing{' '}
          <code>#102</code> advances <code>head</code> from 1 to 2. Tracking <code>size</code> distinguishes full (
          <code>size == cap</code>) from empty (<code>size == 0</code>) with zero ambiguity.
        </p>
      </>
    ),
    stage: <RingWrapMovie />,
    extra: { label: '✎ Try Ring Buffer', node: <RingBufferSandbox /> },
    takeaway: 'Modulo arithmetic (idx + 1) % cap turns a fixed array into an endless O(1) ring buffer.',
  },
  {
    title: 'A sliding-log rate limiter on a deque',
    body: (
      <>
        <p>
          A deque (double-ended queue, like Python's <code>collections.deque</code>) supports O(1) <code>append</code>,{' '}
          <code>appendleft</code>, <code>pop</code>, and <code>popleft</code> using doubly linked blocks.
        </p>
        <p>
          Contoso's API gateway uses a deque to allow at most 3 requests per 10 seconds per IP. When request{' '}
          <code>t = 12s</code> arrives with <code>[1s, 4s, 8s]</code> stored, we pop expired timestamps{' '}
          <code>&lt;= 12 - 10 = 2s</code> from the left (<code>t=1s</code> exits), see size 2 &lt; 3, and accept{' '}
          <code>t=12s</code>.
        </p>
      </>
    ),
    stage: <RateLimiterDequeMovie />,
    extra: { label: '✎ Try Rate Limiter', node: <RateLimiterSandbox /> },
    takeaway: 'Deques power sliding-window rate limiters by expiring old timestamps from the left in O(1).',
  },
  {
    title: 'Deques and the sliding-window maximum',
    body: (
      <>
        <p>
          Given hourly traffic <code>[12, 8, 15, 9, 11, 7]</code>, how do you report the peak inside every 3-hour window
          in O(n) total? Keep a monotonic decreasing deque of indices!
        </p>
        <p>
          On the right, pop any smaller values from the back because they can never beat the new bigger arrival (when{' '}
          <code>15</code> arrives, <code>8</code> and <code>12</code> pop). On the left, pop <code>L - 1</code> if it
          slides out of the window. The front always holds the window max (<code>15</code> for windows{' '}
          <code>[12,8,15]</code>, <code>[8,15,9]</code>, <code>[15,9,11]</code>).
        </p>
      </>
    ),
    stage: <SlidingWindowMaxMovie />,
    takeaway: 'A monotonic deque trims smaller values from the rear and stale indices from the front in O(n) total.',
  },
  {
    title: 'Queues drive breadth-first search',
    body: (
      <>
        <p>
          Depth-first search follows a stack; Breadth-First Search (BFS) relies on a FIFO queue so it discovers every
          node at distance 1 before touching any node at distance 2.
        </p>
        <p>
          Starting at <code>Home</code>, BFS enqueues <code>Mens</code> and <code>Sale</code> (ring 1). Popping{' '}
          <code>Mens</code> enqueues <code>Shoe</code> and <code>Hat</code> behind <code>Sale</code>—guaranteeing{' '}
          <code>Sale</code> runs before ring 2 (<code>Shoe, Hat, Bag, Coat</code>)!
        </p>
      </>
    ),
    stage: <BfsQueueMovie />,
    takeaway: 'A FIFO queue guarantees BFS visits nodes in strict layer-by-layer distance order.',
  },
  {
    title: 'pop(0), full buffers and unbounded backlogs',
    body: (
      <>
        <p>
          Avoid three production queue bugs. Never implement a queue with Python's <code>list.pop(0)</code> or JS{' '}
          <code>array.shift()</code>—use <code>collections.deque.popleft()</code> or a ring buffer.
        </p>
        <p>
          Second, in a ring buffer, keep an explicit <code>count</code> variable so <code>head == tail</code> never
          confuses empty with full. Third, set a max capacity and backpressure policy (reject or shed load) so slow
          consumers never crash servers with out-of-memory backlogs.
        </p>
      </>
    ),
    stage: <QueuePitfallsMovie />,
    takeaway: 'Use deque/ring buffers instead of pop(0), track count in rings, and cap queue backlogs.',
  },
  {
    title: 'Serve in order, wrap around, use both ends',
    body: (
      <>
        <p>
          Queues bring fair O(1) ordering to checkout backlogs, level-order tree searches, and real-time event
          pipelines. Simply stepping separate head and tail pointers eliminates costly array shifts.
        </p>
        <p>
          Wrap a fixed array with modulo arithmetic into a ring buffer when memory budgets stay tight, and upgrade to a
          deque whenever sliding windows or rate limiters need O(1) pops from both ends.
        </p>
      </>
    ),
    stage: <QueueRecapMovie />,
    takeaway: 'Replace array-front shifts with O(1) FIFO queues, modulo ring buffers, and double-ended deques.',
  },
];

export default function Queues({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
