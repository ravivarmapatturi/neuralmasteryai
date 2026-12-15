import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { Sd2AsyncMovie, Sd2LatencyMovie, Sd2QuorumMovie } from '../three/learn/Sd2RegionScenes';
import { asyncFailover, commitLatency, PLACEMENTS, quorum } from '../three/learn/Sd2RegionModel';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const L5 = commitLatency(5, true), L20 = commitLatency(20, true), L40 = commitLatency(40, true);
const A50 = asyncFailover(50), A200 = asyncFailover(200);

const FLOW = ['Authority', 'Coordination', 'Async copies', 'Quorum', 'Failover', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="multi region design flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Serving presence is not mutation authority',
    body: (
      <>
        <p className="lsn-definition"><b>Multi-region design</b> runs a system in several geographic regions for lower latency and resilience to regional outages, deciding which region owns each piece of data, how it replicates, and how traffic fails over when a region goes down.</p>
        <p><b>In plain words:</b> running in several places around the world helps survive disasters, but someone must still own each change.</p>
        <p>Two regions with healthy frontends do not mean two safe writers. Name three things separately for every operation: the read path, the write path, and who owns the data.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Active/passive</b>One region is authoritative; another stands ready to recover.</li>
          <li style={def('#7c3aed')}><b>Home region</b>Each tenant or key has one writer region; other regions forward its writes. Moving a home is an ownership migration (catch-up, fencing, routing).</li>
          <li style={def('#c2410c')}><b>Multi-writer</b>Needs a real conflict or coordination protocol. Last-write-wins can silently discard a legitimate concurrent action.</li>
        </ul>
      </>
    ),
    stage: at(0, <Sd2QuorumMovie />),
    takeaway: 'Two active frontends ≠ two independent writers; state who owns each write.',
  },
  {
    title: 'Coordination adds a real critical path',
    body: (
      <>
        <p>Local durable work takes 2 ms. Waiting for the remote copy needs a round trip plus its flush:</p>
        <Tex block>{String.raw`t_{\text{ack}} = \max\big(t_{\text{local}},\; 2\,t_{\text{one-way}} + t_{\text{remote flush}}\big)`}</Tex>
        <p>{`With one-way delays of 5, 20 and 40 ms the synchronous ack takes ${L5.ack}, ${L20.ack} and ${L40.ack} ms; local-only stays at ${L20.local} ms. These are illustrative inputs, not cloud measurements. A remote durable ack protects history; it does not mean every regional reader has replayed the write.`}</p>
      </>
    ),
    stage: at(1, <Sd2LatencyMovie />),
    takeaway: 'Synchronous cross-region writes cost at least one round trip on every commit.',
  },
  {
    title: 'Async copies trade latency for recovery exposure',
    body: (
      <>
        <p>{`Acknowledge locally and ship the change later, and the primary can die with acknowledged writes the remote copy never received. Here the primary acknowledges a write every 20 ms and fails at 1,000 ms. With a 50 ms lag, ${A50.lost} of ${A50.acked} acknowledged writes are lost on promotion; with 200 ms lag, ${A200.lost}.`}</p>
        <p>That missing tail is your recovery point. Measure recoverable progress, keep operation identities so lost work can be reconciled, and never just re-enable the old primary as a second writer when it returns.</p>
      </>
    ),
    stage: at(2, <Sd2AsyncMovie />),
    takeaway: 'Async lag × write rate ≈ acknowledged work you can lose on failover.',
  },
  {
    title: 'Quorum placement decides which losses you survive',
    body: (
      <>
        <p>{`A 3-voter group needs ${quorum(PLACEMENTS[0], null).majority}. With A:2, B:1, losing B leaves ${quorum(PLACEMENTS[0], 'B').survivors} voters (fine) but losing A leaves ${quorum(PLACEMENTS[0], 'A').survivors}: writes stop. With one voter in each of three regions, losing any one leaves ${quorum(PLACEMENTS[1], 'A').survivors}.`}</p>
        <p>Survivors also need serving capacity for redirected traffic: cold caches, reconnect storms and retries all land on them at once.</p>
      </>
    ),
    stage: at(3, <Sd2QuorumMovie />),
    takeaway: 'Count voters per failure domain; two regions cannot tolerate losing the heavier one.',
  },
  {
    title: 'Failover and failback are ownership transitions',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Establish the new writer's eligible history before advertising it.</li>
          <li>Fence the former writer at the protected resources (an ownership epoch), not just in DNS: clients and proxies keep old routes.</li>
          <li>Check the control plane: identity, keys, config and images may live in the failed region.</li>
          <li>Failback is a second migration: reconcile the old region's divergent writes, then move ownership back.</li>
        </ol>
        <p>Rehearse it with the old writer left alive but isolated, and confirm it rejects obsolete writes.</p>
      </>
    ),
    stage: at(4, <Sd2AsyncMovie />),
    takeaway: 'A DNS change is not a promotion; fence old writers and treat failback as its own migration.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why is a synchronous cross-region commit slow?</dt><dd>It waits for a full round trip plus the remote flush: 2 × 20 ms + 2 ms = 42 ms in the example, on every write.</dd></dl>
        <dl className="lsn-qa"><dt>What do you lose with async replication?</dt><dd>Acknowledged writes still in flight when the primary dies: a recovery-point exposure roughly equal to lag × write rate.</dd></dl>
        <dl className="lsn-qa"><dt>Three voters, two in A and one in B. Which region loss is survivable?</dt><dd>Only losing B. Losing A removes the majority; use three regions with one voter each for symmetric tolerance.</dd></dl>
        <dl className="lsn-qa"><dt>Is active/active serving the same as multi-writer?</dt><dd>No. Every region can serve reads and forward writes to a single home-region writer per key.</dd></dl>
        <dl className="lsn-qa"><dt>What makes failover safe beyond DNS?</dt><dd>Fencing the old writer with an epoch, verifying the new writer's history, independent control-plane access, and a rehearsed failback.</dd></dl>
      </>
    ),
    stage: at(5, <Sd2LatencyMovie />),
    takeaway: 'Ownership, latency, exposure, quorum, fencing.',
  },
];

export default function LcMultiRegionDesign({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
