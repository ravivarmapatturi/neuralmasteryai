import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { PacelcMovie, PartitionMovie } from '../three/learn/Sd1CapScenes';
import { localAckMs, partitionRead, remoteAckMs } from '../three/learn/Sd1Sim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const prog = partitionRead('progress');

const FLOW = ['Model', 'One write', 'Local view', 'PACELC', 'Decision', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="cap and pacelc flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'State the model before applying the result',
    body: (
      <>
        <p className="lsn-definition">The <b>CAP theorem</b> says that during a network partition a distributed data store must choose between <b>consistency</b> and <b>availability</b>. <b>PACELC</b> adds that even without a partition, there is a trade-off between <b>latency</b> and <b>consistency</b>.</p>
        <p><b>In plain words:</b> when copies of data cannot talk to each other, you must choose between answering now and answering correctly.</p>
        <p>CAP is a theorem about a specific model: a replicated register, a <b>linearizable</b> contract (every read returns the latest completed write in one real-time order), and a network that may drop messages between replicas. Under a partition, a replica must either answer (availability) or keep the contract (consistency); it cannot always do both.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>C</b>Linearizability, not "the data is correct" in a loose sense.</li>
          <li style={def('#16a34a')}><b>A</b>Every request to a non-failed node eventually gets a non-error answer.</li>
          <li style={def('#dc2626')}><b>P</b>Messages between sides are lost. You do not choose it; networks do it.</li>
        </ul>
      </>
    ),
    stage: at(0, <PartitionMovie />),
    takeaway: 'CAP only bites during a partition, and only for the contract it names.',
  },
  {
    title: 'Follow one completed write across the cut',
    body: (
      <>
        <p>{`A and B both hold 7. The link breaks. A accepts a write of ${prog.a} and tells its client "done". Later, a read starts at B. Answering anyway returns ${prog.read}, which ${prog.respects ? 'respects' : 'violates'} the completed write. Under the linearizable policy B refuses instead.`}</p>
        <p>A third policy refuses the write at A unless it can reach the required participants; then no completed write exists for B to miss.</p>
      </>
    ),
    stage: at(1, <PartitionMovie />),
    takeaway: 'Answer with old data, refuse the read, or refuse the write: pick per action.',
  },
  {
    title: 'Local information cannot reveal an unreceived write',
    body: (
      <>
        <p>From B's side, "A changed 7 to 8" and "A received nothing" look identical: same local state, no messages. Any rule that answers from local information alone must give the same answer in both worlds, so it is wrong in one of them. Waiting helps only if the partition heals before the client's deadline; a fallback value is a weaker promise, not new information.</p>
        <p>A <b>quorum</b> lets the majority side keep going safely; the minority side still cannot acknowledge conflicting history. After healing, either reconcile competing histories (last-write-wins, merge, siblings) or fence the old writer so it cannot resume.</p>
      </>
    ),
    stage: at(2, <PartitionMovie />),
    takeaway: 'Partition recovery is reconciliation plus fencing, not just resync.',
  },
  {
    title: 'PACELC adds the normal-operation question',
    body: (
      <>
        <p>Abadi's PACELC: if <b>P</b>artitioned, choose <b>A</b> or <b>C</b>; <b>E</b>lse, choose <b>L</b>atency or <b>C</b>onsistency. Coordination costs time even when nothing is broken.</p>
        <Tex block>{String.raw`t_{\text{remote ack}} = t_{\text{one-way}} + t_{\text{flush}} + t_{\text{one-way}}`}</Tex>
        <p>{`With 20 ms one way and a 2 ms flush, waiting for the remote copy costs ${remoteAckMs(20)} ms per write; a local-only ack costs ${localAckMs()} ms but the remote copy lags. At 80 ms one way it is ${remoteAckMs(80)} ms.`}</p>
      </>
    ),
    stage: at(3, <PacelcMovie />),
    takeaway: `Synchronous cross-region write ≈ ${remoteAckMs(20)} ms vs ${localAckMs()} ms local.`,
  },
  {
    title: 'Turn the trade-off into an operational decision',
    body: (
      <>
        <p>Write a policy per action. Revocation: a disconnected edge stops serving after its freshness lease expires. Catalogue text: serve a bounded older copy. Payment: return "unknown outcome" and reconcile. One system can mix strong paths (inventory) and weak ones (descriptions) as long as a weak read never feeds a strong decision.</p>
        <p>Test it: cut the network with clients on both sides, record invocations, responses and state, then test the heal. "Quorum" or "synchronous" in a config is not a proof of linearizability.</p>
      </>
    ),
    stage: at(4, <PacelcMovie />),
    takeaway: 'Pick C or A per action, then test the cut and the heal.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does CAP actually say?</dt><dd>During a partition, a linearizable register cannot also guarantee every non-failed node answers.</dd></dl>
        <dl className="lsn-qa"><dt>Can you "choose CA"?</dt><dd>Only if partitions never happen. In a distributed system you choose what to do when they do.</dd></dl>
        <dl className="lsn-qa"><dt>B answers a read during a partition. What can go wrong?</dt><dd>{`It returns ${prog.read} after a completed write of ${prog.a}: a stale read that breaks linearizability.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does PACELC add?</dt><dd>{`The latency cost without partitions: a synchronous copy 20 ms away makes each write ≈ ${remoteAckMs(20)} ms.`}</dd></dl>
        <dl className="lsn-qa"><dt>Does a quorum beat CAP?</dt><dd>No; it lets the majority side progress safely while the minority refuses.</dd></dl>
      </>
    ),
    stage: at(5, <PartitionMovie />),
    takeaway: 'Model, cut, choice, recovery, everyday latency.',
  },
];

export default function LcCapAndPacelc({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
