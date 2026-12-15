import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { RingMovie, VnodeMovie } from '../three/learn/Sd1HashRingScenes';
import { RING_BEFORE, RING_KEYS, ringMoved, ringStats, successor } from '../three/learn/Sd1Sim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const p = (v: number) => `${(v * 100).toFixed(1)}%`;
const one = ringStats(1), fifty = ringStats(50);
const before = RING_KEYS.map((k) => `${k}→${successor(k, RING_BEFORE)}`).join(', ');

const FLOW = ['Successor', 'vs modulo', 'Virtual nodes', 'Replication', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="consistent hashing flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Clockwise successor defines the owner',
    body: (
      <>
        <p className="lsn-definition"><b>Consistent hashing</b> maps both keys and servers onto a hash ring and assigns each key to the next server clockwise, so adding or removing a server moves only about 1/N of the keys instead of nearly all of them; virtual nodes spread the load evenly.</p>
        <p><b>In plain words:</b> place keys and servers on a circle so adding a server only moves a small share of the keys.</p>
        <p>Hash keys and owners onto one circular space. A key belongs to the first owner token at or after its position, moving clockwise and wrapping past the end. Equality belongs to the token, so boundaries are defined.</p>
        <p>{`With A at 20, B at 50 and C at 80, the keys land as ${before}. Key 90 wraps around to A: A's interval crosses zero, which a flat diagram hides.`}</p>
        <Tex block>{String.raw`\text{owner}(k) = \min\{\, t \in T : t \ge h(k) \,\} \text{ (else wrap to } \min T)`}</Tex>
      </>
    ),
    stage: at(0, <RingMovie />),
    takeaway: 'Lookup is a binary search over sorted tokens plus a wrap.',
  },
  {
    title: 'Compare movement with modulo assignment',
    body: (
      <>
        <p>{`Add D at 35. It takes the interval (20, 35], which used to be B's. Of the five keys only ${ringMoved().join(', ')} moves; every key on A and C stays.`}</p>
        <p>{`Modulo assignment (hash % n) changes the divisor for every key. On 3,000 hashed keys going from 3 to 4 owners, hash % n moves ${p(one.modMoved)} of keys; the ring with 50 tokens per owner moves ${p(fifty.moved)}, close to the ideal 1/4 that the new owner should take.`}</p>
      </>
    ),
    stage: at(1, <VnodeMovie />),
    takeaway: 'Ring: only the new owner\'s interval moves. Modulo: about 3/4 of keys move.',
  },
  {
    title: 'Virtual nodes improve placement granularity',
    body: (
      <>
        <p>{`With one token per owner, interval sizes are random: after D joins the shares are ${one.load.map(p).join(' / ')} and D gets only ${p(one.load[3])}. With 50 virtual tokens per owner they become ${fifty.load.map(p).join(' / ')}.`}</p>
        <ul className="lsn-defs">
          <li style={def('#a855f7')}><b>Virtual node</b>A token (or partition) mapped to a physical machine. Many small intervals average out.</li>
          <li style={def('#dc2626')}><b>Not a failure domain</b>If A owns 50 tokens and dies, all 50 go together.</li>
          <li style={def('#64748b')}><b>Cost</b>More metadata and more peers involved in each rebalance.</li>
        </ul>
      </>
    ),
    stage: at(2, <VnodeMovie />),
    takeaway: 'More tokens per machine → smoother load, smaller rebalance units.',
  },
  {
    title: 'Replication and transfer need their own protocols',
    body: (
      <>
        <p>To place three replicas, walk clockwise and skip tokens whose physical machine (and zone) you already chose; three tokens are not three machines. The ring does not decide how many copies acknowledge a write or how conflicts resolve.</p>
        <ol className="lsn-steps">
          <li>Prepare D and snapshot key 30 from B.</li>
          <li>Catch up writes B accepted during the copy.</li>
          <li>Transfer authority (B stops accepting, D starts), then verify.</li>
          <li>Retire B's copy; throttle streaming against serving headroom.</li>
        </ol>
        <p>A ring keeps movement small; it does not split a hot key. If key 30 carries most traffic, D inherits the hotspot.</p>
      </>
    ),
    stage: at(3, <RingMovie />),
    takeaway: 'Move data and authority in separate, recoverable steps.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why consistent hashing over hash % n?</dt><dd>{`Changing n remaps almost everything (${p(one.modMoved)} here); a ring moves only the new owner's share (${p(fifty.moved)} with vnodes).`}</dd></dl>
        <dl className="lsn-qa"><dt>What do virtual nodes fix?</dt><dd>{`Uneven intervals: shares ${one.load.map(p).join('/')} with 1 token vs ${fifty.load.map(p).join('/')} with 50.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do you pick replicas on a ring?</dt><dd>Walk clockwise and take distinct physical machines in distinct zones, skipping repeated owners.</dd></dl>
        <dl className="lsn-qa"><dt>Does consistent hashing fix hot keys?</dt><dd>No; a single hot key stays on one owner. Split it (key suffixes) or cache it.</dd></dl>
        <dl className="lsn-qa"><dt>Two clients see different membership. Risk?</dt><dd>They route the same key to different owners; you need versioned membership and a cutover rule.</dd></dl>
      </>
    ),
    stage: at(4, <RingMovie />),
    takeaway: 'Successor rule, minimal movement, vnodes, distinct replicas.',
  },
];

export default function LcConsistentHashing({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
