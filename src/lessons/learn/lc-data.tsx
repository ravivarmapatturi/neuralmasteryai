import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { SHARD, Sd2CacheMovie, Sd2ReplicaMovie, Sd2ShardMovie } from '../three/learn/Sd2DataScenes';
import { staleShare } from '../three/learn/Sd2DataModel';
import { sd2Pct } from '../three/learn/Sd2Util';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const hot = SHARD.shards.reduce((a, s) => (s.load > a.load ? s : a));
const cold = SHARD.shards.reduce((a, s) => (s.load < a.load ? s : a));

const FLOW = ['Four decisions', 'Replication', 'Sharding', 'CAP + txns', 'Caches', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="data flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Four separate storage decisions',
    body: (
      <>
        <p className="lsn-definition"><b>Data ownership</b> assigns each piece of data to one service that is its source of truth. <b>Consistency models</b> define what readers may see after a write, from strong consistency (always the latest value) to eventual consistency (replicas converge over time).</p>
        <p><b>In plain words:</b> choose where data lives, how many copies you keep, how you split it, and how old a cached copy may be.</p>
        <p>“Which database?” hides several decisions that fail in different ways. For one operation, such as updating a profile or taking a payment, answer four questions separately:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Ownership</b>Who may change the fact, and which state changes together (SQL vs NoSQL starts here, from access and update patterns).</li>
          <li style={def('#7c3aed')}><b>Access</b>Which key or index finds it (a composite index must match the filter and sort order).</li>
          <li style={def('#c2410c')}><b>Visibility</b>Which copy may answer a read: primary, replica, or cache.</li>
          <li style={def('#15803d')}><b>Invariant</b>What must stay true under concurrent updates, protected by a transaction.</li>
        </ul>
        <p>The stage starts with visibility, because extra copies are where most surprises come from.</p>
      </>
    ),
    stage: at(0, <Sd2ReplicaMovie />),
    takeaway: 'Placement, access, visibility and invariants are different properties of the same operation.',
  },
  {
    title: 'Replication copies state; it does not define freshness',
    body: (
      <>
        <p>{`The primary commits a new version every 100 ms; the replica replays each one after a lag. Reads sent to the replica return whatever it has replayed. Over this 1.6 s run, ${sd2Pct(staleShare(50))} of replica reads are stale at 50 ms lag, ${sd2Pct(staleShare(150))} at 150 ms, and ${sd2Pct(staleShare(400))} at 400 ms. With zero lag, none are.`}</p>
        <p>A durable remote log and a current read are different progress points. Whether a stale read is acceptable is a consistency-model decision (read-your-writes, monotonic reads), not a property of “having replicas”.</p>
      </>
    ),
    stage: at(1, <Sd2ReplicaMovie />),
    takeaway: 'A replica answers with its replayed history; define which reads may tolerate that.',
  },
  {
    title: 'Sharding changes ownership, and hot keys do not split',
    body: (
      <>
        <p>{`Hashing 1,000 keys onto 4 shards gives each shard about 250 keys. Now send 100,000 requests with Zipf-shaped popularity: the single most popular key takes ${sd2Pct(SHARD.topKeyShare)} of all traffic. Shard ${hot.shard}, which owns it, receives ${sd2Pct(hot.load / 1e5)} of requests while shard ${cold.shard} receives ${sd2Pct(cold.load / 1e5)}.`}</p>
        <p>Equal key counts hide an indivisible hot key. Adding shards cannot split one key; you need key design (salting, splitting the aggregate), caching, or replication for reads. Consistent hashing only limits how many keys move when membership changes; moving data and write authority still needs a migration protocol.</p>
      </>
    ),
    stage: at(2, <Sd2ShardMovie />),
    takeaway: 'Balance traffic, not key counts; one hot key stays on one owner.',
  },
  {
    title: 'CAP, PACELC and transactions',
    body: (
      <>
        <p>CAP describes what a system promises <i>during a partition</i>: refuse some requests (consistency) or answer from a copy that may be behind (availability). PACELC adds the normal case: even without a partition, waiting for a remote acknowledgement costs latency.</p>
        <Tex block>{String.raw`\text{if Partition: } A \text{ or } C, \qquad \text{Else: } L \text{ or } C`}</Tex>
        <p>Transactions protect named invariants. Atomic writes on disjoint rows can still break a rule across rows (two clinicians both leave on-call): that is write skew, the next companion lesson.</p>
      </>
    ),
    stage: at(3, <Sd2ReplicaMovie />),
    takeaway: 'CAP is about partitions; PACELC adds the everyday latency cost of coordination.',
  },
  {
    title: 'Caches need a staleness contract',
    body: (
      <>
        <p>Delete-on-write looks safe: commit to the database, then delete the cache key. But a reader that started earlier read v1, stalled, and then sets the cache after the delete. The database holds v2 and the cache serves v1 until its TTL.</p>
        <p>Switch to a versioned set: the cache refuses a value older than the version it knows. That needs extra assumptions (a version on every write, an atomic compare-and-set in the cache), which is exactly what the page means by a staleness contract.</p>
      </>
    ),
    stage: at(4, <Sd2CacheMovie />),
    takeaway: 'Bound staleness explicitly: TTL, versioned sets, or a lease on refill.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Does adding read replicas make reads consistent?</dt><dd>No. Replicas serve what they have replayed; with lag, reads can be stale. You choose per read whether that is allowed or route it to the primary.</dd></dl>
        <dl className="lsn-qa"><dt>Your shards hold equal key counts but one is overloaded. Why?</dt><dd>A hot key: traffic is skewed and one key cannot be split by adding shards. Fix with key design, caching or read replicas for that key.</dd></dl>
        <dl className="lsn-qa"><dt>What does consistent hashing solve, and what does it not?</dt><dd>It limits how many keys remap when a node joins or leaves; it does not move the data or transfer write authority safely.</dd></dl>
        <dl className="lsn-qa"><dt>How can a cache keep a stale value after delete-on-write?</dt><dd>A slow reader read the old value before the write and sets it after the delete. Use versioned or leased refills and a TTL bound.</dd></dl>
        <dl className="lsn-qa"><dt>CAP vs PACELC in one line?</dt><dd>CAP: during a partition choose availability or consistency. PACELC: otherwise choose latency or consistency.</dd></dl>
      </>
    ),
    stage: at(5, <Sd2ShardMovie />),
    takeaway: 'Ownership, access, visibility, invariant: name all four for every operation.',
  },
];

export default function LcData({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
