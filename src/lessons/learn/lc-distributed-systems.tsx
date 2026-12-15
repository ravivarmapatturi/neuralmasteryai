import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { QuorumMovie, RetryMovie, SagaMovie } from '../three/learn/Sd1DistributedScenes';
import { majority, retryAmplification, sagaRun } from '../three/learn/Sd1Sim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const failRun = sagaRun(2).map((e) => e.step).join(' → ');

const FLOW = ['Monolith first', 'Consensus', 'Fencing + outbox', 'Sagas', 'Retries', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="distributed systems flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Start with a modular monolith',
    body: (
      <>
        <p className="lsn-definition"><b>Coordination in distributed systems</b> uses building blocks such as leader election, consensus (Raft, Paxos), distributed locks, membership and failure detection, so independent machines can agree on shared state despite crashes and network delays.</p>
        <p><b>In plain words:</b> many computers working together must agree on what happened even when messages get lost or machines crash.</p>
        <p>Every network hop between your own components adds partial failure, retries, and ordering questions that a function call inside one process does not have. Start with one deployable split into modules with clear ownership of data; extract a service only when a boundary needs independent scaling, deployment or ownership.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Consensus</b>One committed history across replicas.</li>
          <li style={def('#c2410c')}><b>Locks + fencing</b>One active owner, with stale owners rejected at the resource.</li>
          <li style={def('#16a34a')}><b>Outbox + sagas</b>Reliable events and multi-step business workflows.</li>
          <li style={def('#dc2626')}><b>Retries + breakers</b>Bounded failure propagation.</li>
        </ul>
      </>
    ),
    stage: at(0, <QuorumMovie />),
    takeaway: 'Distribute only where a boundary earns its coordination cost.',
  },
  {
    title: 'Consensus establishes one committed history',
    body: (
      <>
        <p>Raft and Paxos commit an entry once a <b>majority</b> stores it. Any two majorities share at least one node, so two sides of a split can never both commit conflicting entries.</p>
        <Tex block>{String.raw`q = \left\lfloor \tfrac{n}{2} \right\rfloor + 1`}</Tex>
        <p>{`With 5 nodes the majority is ${majority(5)}: a 3|2 split leaves the 3-side writable. With 4 nodes the majority is ${majority(4)}, so a 2|2 split stops writes on both sides; a fourth node adds cost without adding tolerance. That is why clusters use odd sizes.`}</p>
      </>
    ),
    stage: at(1, <QuorumMovie />),
    takeaway: '2f+1 nodes tolerate f failures; even sizes waste a node.',
  },
  {
    title: 'Locks need fencing; outbox links commit to publish',
    body: (
      <>
        <p>A lease-based lock can expire while its holder is paused; the holder wakes up and writes anyway. The fix is a <b>fencing token</b>: a number that increases with each grant, checked by the protected resource, which rejects anything older than the highest it has seen (next lessons go deep).</p>
        <p>Writing to your database and then publishing to a broker is two commits: a crash between them loses or duplicates the event. The <b>transactional outbox</b> writes the event row in the same transaction as the state change; a relay publishes it afterwards, at least once, so consumers must deduplicate.</p>
      </>
    ),
    stage: at(2, <QuorumMovie />),
    takeaway: 'Fence at the resource; put the event in the same transaction as the state.',
  },
  {
    title: 'Sagas manage partial business completion',
    body: (
      <>
        <p>A booking spans services that cannot share one transaction. A <b>saga</b> runs local transactions in order, each paired with a compensating action. If a later step fails, earlier ones are compensated in reverse.</p>
        <p>{`If issuing the ticket fails, the run is: ${failRun}. Compensation is a new business action: a refund does not erase the charge, and the customer may see both.`}</p>
      </>
    ),
    stage: at(3, <SagaMovie />),
    takeaway: 'Sagas give eventual business consistency, not isolation.',
  },
  {
    title: 'Retries and circuit breakers bound failure propagation',
    body: (
      <>
        <p>Retries at every layer multiply. With a attempts per layer and d layers the bottom service sees:</p>
        <Tex block>{String.raw`\text{load} = a^{d}`}</Tex>
        <p>{`Three attempts through four layers is ${retryAmplification(3, 4)}× the original traffic, exactly when the bottom service is already struggling. Retry at one layer, with exponential backoff, jitter and a retry budget; a circuit breaker stops calling a dependency that keeps failing and probes it before reopening.`}</p>
      </>
    ),
    stage: at(4, <RetryMovie />),
    takeaway: `3 attempts × 4 layers = ${retryAmplification(3, 4)}× load: retry in one place only.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why odd-sized consensus clusters?</dt><dd>{`Majority of 4 is ${majority(4)}, same failure tolerance as 3; a 2|2 split blocks writes everywhere.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why is a lock with a TTL not enough?</dt><dd>A paused holder can resume after expiry; the resource must check a fencing token.</dd></dl>
        <dl className="lsn-qa"><dt>DB write then publish to Kafka: what breaks?</dt><dd>A crash between them loses or duplicates the event; use a transactional outbox and idempotent consumers.</dd></dl>
        <dl className="lsn-qa"><dt>How do sagas handle a failed step?</dt><dd>Run compensations for completed steps in reverse order; design them to be idempotent.</dd></dl>
        <dl className="lsn-qa"><dt>Retry storm math?</dt><dd>{`attempts^depth: 3 attempts across 4 layers = ${retryAmplification(3, 4)}×.`}</dd></dl>
      </>
    ),
    stage: at(5, <SagaMovie />),
    takeaway: 'Quorum, fencing, outbox, saga, bounded retries.',
  },
];

export default function LcDistributedSystems({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
