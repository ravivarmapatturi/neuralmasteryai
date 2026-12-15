import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { FenceMovie, ReleaseMovie } from '../three/learn/Sd1LockScenes';
import { fencedWrites, lateRelease } from '../three/learn/Sd1Sim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const noFence = fencedWrites(false), fence = fencedWrites(true);

const FLOW = ['Why lock', 'Two clocks', 'Fencing', 'Atomic ops', 'Contention', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="distributed locks flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Does the lock protect correctness or efficiency?',
    body: (
      <>
        <p className="lsn-definition">A <b>distributed lock</b> lets one process at a time across many machines perform an operation. It is usually implemented as a <b>lease</b> that expires, with <b>fencing tokens</b> (increasing numbers checked by the resource) so a process whose lease expired cannot corrupt data.</p>
        <p><b>In plain words:</b> a lock lets only one worker touch something at a time, but the thing itself must still check the worker is current.</p>
        <p>Ask what happens if two workers hold the lock at once. If the worst case is duplicated work (two workers rebuild the same cache), an efficiency lock with a simple lease is fine. If two holders corrupt data or double-charge a customer, the lock protects <b>correctness</b> and needs much stronger guarantees, including protection at the resource itself.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Lease</b>A lock that expires after a TTL, so a crashed holder does not block forever.</li>
          <li style={def('#c2410c')}><b>Fencing token</b>A number that increases with every grant and travels with each protected write.</li>
        </ul>
      </>
    ),
    stage: at(0, <FenceMovie />),
    takeaway: 'Efficiency locks may fail occasionally; correctness locks need fencing.',
  },
  {
    title: 'Lease expiry and worker lifetime are different clocks',
    body: (
      <>
        <p>Worker A holds a 30 s lease with epoch 7; at 5 s it stalls for 35 s (GC pause, VM freeze, slow disk). At 30 s the lease expires and B gets epoch 8. B writes at 35 s. A wakes at 40 s, still believing it owns the lock, and writes.</p>
        <p>{`Without a fence the storage ends with "${noFence.stored}": A's stale write overwrote B's. A cannot detect this itself; checking "do I still hold the lease?" right before writing has the same gap.`}</p>
      </>
    ),
    stage: at(1, <FenceMovie />),
    takeaway: 'A paused process cannot know its lease expired.',
  },
  {
    title: 'Fencing moves the check to the destination',
    body: (
      <>
        <p>The protected resource remembers the highest epoch h it accepted and applies an incoming write with epoch e only if:</p>
        <Tex block>{String.raw`e \ge h, \quad \text{then } h \leftarrow e \text{ atomically with the write}`}</Tex>
        <p>{`With the fence, B's epoch-8 write is ${fence.out[0].accepted ? 'accepted' : 'rejected'}, A's epoch-7 write is ${fence.out[1].accepted ? 'accepted' : 'rejected'}, and storage holds "${fence.stored}". The fence orders owners; it does not deduplicate two writes from the same owner, and a restored resource must not forget its fencing floor.`}</p>
      </>
    ),
    stage: at(2, <FenceMovie />),
    takeaway: 'Only the resource can reject a stale owner; put the check there.',
  },
  {
    title: 'Acquisition and release need atomic semantics',
    body: (
      <>
        <p>Acquire with one atomic command: <code>SET nm:lock token-A NX PX 30000</code>. A GET followed by SET lets two clients both see "free".</p>
        <p>{`Release must compare ownership. A's lease expired and B now holds the lock. If A releases with a plain DEL, the holder afterwards is ${String(lateRelease(false))}: A deleted B's lock. With compare-and-delete (a Lua script that deletes only if the value is token-A) the holder stays ${lateRelease(true)}.`}</p>
      </>
    ),
    stage: at(3, <ReleaseMovie />),
    takeaway: 'Acquire with SET NX PX; release only if the token matches.',
  },
  {
    title: 'Contention, deadlocks and fairness',
    body: (
      <>
        <p>Keep the critical section short and bounded; never hold a lock while waiting on an unrelated service. Retry acquisition with jittered backoff inside the caller's deadline, not a tight spin. Mutual exclusion does not imply fairness: one aggressive client can starve others.</p>
        <p>Monitor wait time, hold time, renewals, failed releases and rejected fenced writes. A rejected stale write is the fence doing its job; keep the evidence so nobody "fixes" it by bypassing the check.</p>
      </>
    ),
    stage: at(4, <ReleaseMovie />),
    takeaway: 'Short critical sections, jittered retries, and alert on fence rejections.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why can a Redis lease lock allow two writers?</dt><dd>The holder can pause past expiry; another worker acquires and both write.</dd></dl>
        <dl className="lsn-qa"><dt>What is a fencing token?</dt><dd>A monotonically increasing number per grant; the resource rejects writes with a token lower than the highest it has seen.</dd></dl>
        <dl className="lsn-qa"><dt>In the timeline, what does storage hold with and without fencing?</dt><dd>{`Without: "${noFence.stored}". With: "${fence.stored}".`}</dd></dl>
        <dl className="lsn-qa"><dt>Why not release with DEL?</dt><dd>After expiry the key may belong to another worker; DEL would delete their lock. Compare the token first, atomically.</dd></dl>
        <dl className="lsn-qa"><dt>When is a simple lease lock enough?</dt><dd>When two concurrent holders only waste work rather than corrupt state.</dd></dl>
      </>
    ),
    stage: at(5, <FenceMovie />),
    takeaway: 'Lease + fencing token checked at the resource + safe release.',
  },
];

export default function LcDistributedLocks({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
