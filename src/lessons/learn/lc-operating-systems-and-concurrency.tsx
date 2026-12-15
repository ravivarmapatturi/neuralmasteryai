import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CacheMovie, RaceMovie, ScheduleMovie } from '../three/learn/CsxOsScenes';
import { cacheWalk, race, schedule } from '../three/learn/CsxOsSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const cpuT = schedule('CPU-bound', '4 threads'), cpuP = schedule('CPU-bound', '4 processes');
const ioT = schedule('I/O-bound', '4 threads'), ioP = schedule('I/O-bound', '4 processes');
const raw = race(false), safe = race(true);
const row = cacheWalk('row by row'), col = cacheWalk('column by column');
const x = (v: number) => `${v.toFixed(2)}x`;

const FLOW = ['Processes & threads', 'Concurrency vs parallel', 'The GIL', 'Memory', 'CPU caches', 'File systems', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="operating systems and concurrency flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Processes isolate, threads share',
    body: (
      <>
        <p className="lsn-definition">A <b>process</b> is a running program with its own memory; a <b>thread</b> is a unit of execution inside a process that shares its memory. <b>Concurrency</b> is making progress on several tasks at once, and in CPython the <b>GIL</b> lets only one thread run Python bytecode at a time.</p>
        <p><b>In plain words:</b> your program runs as a process with its own memory; threads inside it share that memory, which is fast but lets them corrupt each other's data unless access is coordinated.</p>
        <p>A process is a running program with its own private memory. A thread runs inside a process and shares that memory with every other thread there. Sharing is cheap communication and also the source of a whole class of bugs.</p>
        <p>{`The movie runs two threads that each add 1 to a shared counter three times. Each += is three micro-ops: load, add, store. When the OS switches threads between a load and a store, one thread overwrites the other's result: the counter ends at ${raw.final} instead of ${raw.expected}. Holding a lock across the read-modify-write gives ${safe.final}.`}</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Process</b>Own address space; sharing needs pipes, sockets or shared memory.</li>
          <li style={def('#ea580c')}><b>Thread</b>Shares the heap; cheap to create; needs locks or queues.</li>
        </ul>
      </>
    ),
    stage: at(0, <RaceMovie />),
    takeaway: 'Processes trade communication cost for isolation; threads trade isolation for cheap sharing.',
  },
  {
    title: 'Concurrency is structure, parallelism is execution',
    body: (
      <>
        <p>Concurrency means several tasks are in progress at overlapping times, possibly interleaved on one core. Parallelism means they execute at the same instant on separate execution units.</p>
        <p>{`The scheduler below is a real slot-by-slot simulation of four workers. With 4 threads on CPU-bound work, all four are in progress the whole time (concurrent), but only one blue slot appears per column: ${cpuT.makespan} slots for ${cpuT.serial} slots of work, ${x(cpuT.speedup)}. Switch to processes and four blue slots appear per column.`}</p>
      </>
    ),
    stage: at(1, <ScheduleMovie />),
    takeaway: 'Interleaving is concurrency; simultaneous columns are parallelism.',
  },
  {
    title: 'The GIL serializes Python bytecode, not waits',
    body: (
      <>
        <p>{`CPython's Global Interpreter Lock lets one thread execute bytecode at a time per process. On CPU-bound work, 4 threads take ${cpuT.makespan} slots (${x(cpuT.speedup)}), while 4 processes take ${cpuP.makespan} slots including one startup slot (${x(cpuP.speedup)}).`}</p>
        <p>{`The GIL is released while a thread waits on I/O. Pick the I/O-bound workload: threads now finish in ${ioT.makespan} slots (${x(ioT.speedup)}) and processes in ${ioP.makespan} (${x(ioP.speedup)}). Threads get most of the benefit without process overhead.`}</p>
        <Tex block>{String.raw`\text{speedup} = \frac{\text{serial slots}}{\text{makespan}}`}</Tex>
        <p>That is why PyTorch's DataLoader uses worker processes for Python-heavy decoding, and why NumPy and PyTorch kernels, which release the GIL inside C/CUDA code, are not limited by it.</p>
      </>
    ),
    stage: at(2, <ScheduleMovie />),
    takeaway: 'CPU-bound Python: processes. I/O-bound: threads are the simpler fit.',
  },
  {
    title: 'Stack, heap and virtual memory',
    body: (
      <>
        <p>The stack holds call frames and is freed in last-in-first-out order. The heap holds every Python object and tensor buffer. Each process sees its own virtual address space; the MMU maps fixed-size pages to physical frames on demand.</p>
        <ol className="lsn-steps">
          <li>The program touches a virtual address.</li>
          <li>If its page is not in RAM, a page fault fires and the OS loads it from swap or a mapped file.</li>
          <li>Too many faults is thrashing: the machine is not out of memory but is unusably slow.</li>
        </ol>
        <p>Private address spaces are also why the threads in the race share a counter but two processes would each have their own copy.</p>
      </>
    ),
    stage: at(3, <RaceMovie />),
    takeaway: 'Virtual memory gives isolation and laziness; paging is where it costs time.',
  },
  {
    title: 'CPU caches reward sequential access',
    body: (
      <>
        <p>Caches load whole cache lines, so reading neighbours is nearly free. The toy matrix has 64 floats stored row by row, 4 floats per line, and a 4-line LRU cache.</p>
        <p>{`Walking row by row gives ${row.h} hits and ${row.m} misses, about ${row.ns.toLocaleString('en-US')} ns at 1 ns per hit and 100 ns per miss. Walking column by column touches 8 different lines per column, more than the cache holds, so every read misses: ${col.m} misses, ${col.ns.toLocaleString('en-US')} ns, ${(col.ns / row.ns).toFixed(1)}x slower for identical work.`}</p>
        <Tex block>{String.raw`t \approx h \cdot t_{\text{hit}} + m \cdot t_{\text{miss}}`}</Tex>
      </>
    ),
    stage: at(4, <CacheMovie />),
    takeaway: 'Contiguous, predictable access keeps the CPU fed from cache.',
  },
  {
    title: 'File systems: sequential, buffered, mapped',
    body: (
      <>
        <p>The same rule holds one level down. Reading one large file sequentially beats reading many small scattered files, which is why TFRecord, WebDataset and Parquet pack examples together.</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Buffered I/O</b>The OS page cache keeps recently read blocks, so epoch two is often faster.</li>
          <li style={def('#a855f7')}><b>mmap</b>Maps a file into the address space; pages fault in only when sliced.</li>
        </ul>
      </>
    ),
    stage: at(5, <CacheMovie />),
    takeaway: 'Pack small files into large sequential ones; let mmap load lazily.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Four Python threads on CPU-bound work: speedup?</dt><dd>{`About none: ${x(cpuT.speedup)} here, because the GIL allows one bytecode thread at a time.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why does DataLoader use processes?</dt><dd>Each process has its own interpreter and GIL, so Python decoding and augmentation run in parallel.</dd></dl>
        <dl className="lsn-qa"><dt>Why can counter += 1 lose updates?</dt><dd>{`It is load, add, store; a switch in between overwrites a write (${raw.final} instead of ${raw.expected}). Use a lock, a queue or an atomic.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why is a column walk of a row-major array slow?</dt><dd>{`Each read lands on a new cache line, so it misses: ${col.m}/64 misses vs ${row.m}/64.`}</dd></dl>
        <dl className="lsn-qa"><dt>When is spawning processes a bad idea?</dt><dd>For tiny tasks, where startup and pickling cost more than the work; measure end to end.</dd></dl>
      </>
    ),
    stage: at(6, <ScheduleMovie />),
    takeaway: 'Classify the work, pick threads or processes, protect shared state, read memory in order.',
  },
];

export default function LcOperatingSystemsAndConcurrency({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
