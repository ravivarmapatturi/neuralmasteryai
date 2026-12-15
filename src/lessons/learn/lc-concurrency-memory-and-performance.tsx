import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { GcMovie, SchedMovie, VecMovie } from '../three/learn/OpsPyConcScenes';
import { loopMs, schedule, vecMs } from '../three/learn/OpsPyConcSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const m = (e: Parameters<typeof schedule>[0], w: Parameters<typeof schedule>[1]) => schedule(e, w).makespan.toLocaleString('en-US');

const FLOW = ['async/await', 'Threads vs procs', 'GC', 'Vectorize', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="concurrency memory and performance flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'async/await: one thread, many waits',
    body: (
      <>
        <p className="lsn-definition"><b>Python concurrency</b> runs work in overlapping time with threads (good for I/O, limited by the GIL for CPU work), processes (true parallelism) or asyncio (cooperative I/O). <b>Memory and performance</b> work means profiling, then removing hot spots and needless allocations.</p>
        <p><b>In plain words:</b> how Python does many things at once, cleans up memory, and runs fast.</p>
        <p>An event loop runs coroutines on one thread. <code>await</code> on a network call hands control back to the loop, which runs another coroutine until the response arrives. Concurrency comes from overlapping waits, not from parallel computation.</p>
        <p>{`Eight tasks that each do 5 ms of Python, wait 200 ms on I/O, then 5 ms more: sequentially ${m('sequential', 'I/O-bound')} ms, under asyncio ${m('asyncio', 'I/O-bound')} ms. One blocking call (time.sleep, a sync HTTP client, heavy CPU) inside a coroutine freezes every other coroutine.`}</p>
      </>
    ),
    stage: at(0, <SchedMovie />),
    takeaway: 'asyncio overlaps waiting; never block the loop.',
  },
  {
    title: 'Threads vs processes under the GIL',
    body: (
      <>
        <p>CPython’s Global Interpreter Lock lets one thread execute Python bytecode at a time; it is released while waiting on I/O (and inside many C extensions such as NumPy).</p>
        <p>{`I/O-bound: threads finish in ${m('threads', 'I/O-bound')} ms, like asyncio. CPU-bound (200 ms of pure Python each): threads take ${m('threads', 'CPU-bound')} ms, no better than sequential ${m('sequential', 'CPU-bound')} ms, because they queue for the GIL. Four processes, each with its own interpreter and GIL, take ${m('processes (4)', 'CPU-bound')} ms including start-up.`}</p>
        <ul className="lsn-defs">
          <li style={def('#93c5fd')}><b>I/O-bound</b>asyncio or a ThreadPoolExecutor.</li>
          <li style={def('#ea580c')}><b>CPU-bound Python</b>ProcessPoolExecutor / multiprocessing (pay pickling and start-up), or move the loop into NumPy/C.</li>
        </ul>
      </>
    ),
    stage: at(1, <SchedMovie />),
    takeaway: 'Threads for waiting, processes for Python computation.',
  },
  {
    title: 'Reference counting and the cyclic GC',
    body: (
      <>
        <p>Every CPython object counts the references to it; when the count reaches zero it is freed immediately. Delete the variable that held a logger and the logger is freed, then its config, in a cascade.</p>
        <p>A model and its optimizer that reference each other keep each other’s count at 1 forever. The cyclic garbage collector finds them: for each tracked object it subtracts references coming from other tracked objects; anything left with zero external references and unreachable from those that have some is garbage. The stage runs exactly that algorithm.</p>
        <p>Practical consequences: large cycles linger until a GC pass; <code>del</code> plus <code>gc.collect()</code> and <code>torch.cuda.empty_cache()</code> when freeing GPU memory between experiments; <code>weakref</code> for caches and back-pointers.</p>
      </>
    ),
    stage: at(2, <GcMovie />),
    takeaway: 'Refcount frees most objects instantly; the cycle detector cleans up the rest later.',
  },
  {
    title: 'Profile, then vectorize',
    body: (
      <>
        <p>Measure before optimizing: <code>cProfile</code> for exact call counts, <code>py-spy</code> for low-overhead sampling of a running process, <code>line_profiler</code> for one hot function, <code>tracemalloc</code> for memory.</p>
        <p>{`The usual fix is to stop paying interpreter overhead per element. With an illustrative 50 ns per loop iteration and 5 µs per vectorized call: 100 elements cost the same either way, 10,000 elements are ${(loopMs(1e4) / vecMs(1e4)).toFixed(0)}× faster vectorized, a million ${(loopMs(1e6) / vecMs(1e6)).toFixed(0)}×. The GPU version is the same lesson: many tiny kernel launches lose to one fused operation.`}</p>
      </>
    ),
    stage: at(3, <VecMovie />),
    takeaway: 'Profile first; then move per-element loops into NumPy/PyTorch.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why don’t threads speed up CPU-bound Python?</dt><dd>The GIL lets one thread run bytecode at a time; use processes or vectorized C code.</dd></dl>
        <dl className="lsn-qa"><dt>When is asyncio the right tool?</dt><dd>Many concurrent I/O waits (HTTP calls to model APIs, databases) on one thread, with async-aware libraries.</dd></dl>
        <dl className="lsn-qa"><dt>How does CPython free memory?</dt><dd>Reference counting frees at zero immediately; a generational cycle collector finds unreachable reference cycles.</dd></dl>
        <dl className="lsn-qa"><dt>Which profiler on a live production worker?</dt><dd>A sampling profiler such as py-spy: low overhead, no code changes.</dd></dl>
        <dl className="lsn-qa"><dt>Why is a NumPy expression faster than a loop?</dt><dd>It pays interpreter overhead once and runs the element loop in optimized C (often SIMD).</dd></dl>
      </>
    ),
    stage: at(4, <GcMovie />),
    takeaway: 'GIL, asyncio, processes, refcount + GC, profile and vectorize.',
  },
];

export default function PythonConcurrency({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
