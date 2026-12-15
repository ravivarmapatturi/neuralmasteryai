import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { CrashMovie, MatrixMovie, verdict } from '../three/learn/Sd1DeliveryScenes';
import { CRASH_POINTS, crashRun, failureMatrix } from '../three/learn/Sd1Sim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;

const FLOW = ['Boundary', 'Crash window', 'Transactions', 'Ordering', 'Failure matrix', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="delivery guarantees flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Count the boundary the user depends on',
    body: (
      <>
        <p className="lsn-definition"><b>Message delivery guarantees</b> describe how many times a message is processed: <b>at-most-once</b> (may be lost), <b>at-least-once</b> (may be duplicated) or <b>exactly-once</b>, which in practice means at-least-once delivery combined with idempotent processing.</p>
        <p><b>In plain words:</b> messages can be lost or sent twice, so decide which one you can live with and guard against the other.</p>
        <p>"Exactly once" is meaningless until you say exactly once <i>what</i>, observed <i>where</i>.</p>
        <ul className="lsn-defs">
          <li style={def('#64748b')}><b>Attempt</b>One try to send or execute.</li>
          <li style={def('#2563eb')}><b>Delivery</b>An observation at a named receiving boundary.</li>
          <li style={def('#16a34a')}><b>Effect</b>The committed state change the business cares about.</li>
        </ul>
        <p><b>At-most-once</b> may lose but never repeats; <b>at-least-once</b> may repeat but never loses (within retention); an <b>exactly-once effect</b> needs both, which comes from transactions or idempotent effects, not from the network.</p>
      </>
    ),
    stage: at(0, <CrashMovie />),
    takeaway: 'Promise a count of effects at a boundary, not of messages on a wire.',
  },
  {
    title: 'The crash window moves when acknowledgement moves',
    body: (
      <>
        <p>{`A consumer handles event 7 and crashes after its first durable step. Recording progress before the effect gives ${verdict(crashRun('progress-first', 1).length)}. Applying the effect before progress gives ${verdict(crashRun('effect-first', 1).length)}. Committing effect, identity and progress in one transaction gives ${verdict(crashRun('atomic', 1).length)}.`}</p>
        <p>A timeout cannot tell which side of the window you were on: before sending, during processing, or after the receiver committed but before the reply arrived. Treat it as "unknown" and resolve it by identity.</p>
      </>
    ),
    stage: at(1, <CrashMovie />),
    takeaway: 'Ack first = may lose. Ack last = may duplicate. Atomic = once.',
  },
  {
    title: 'Transactions align supported records; external effects need cooperation',
    body: (
      <>
        <p>If input identity, result and progress live in one database transaction, a crash leaves all or none. Kafka transactions do the same for Kafka outputs and consumed offsets, but not for an external database or an email provider.</p>
        <p>For external effects, a local outbox makes the obligation durable, yet "call provider" and "mark sent" still have a gap. Pass an idempotency key the provider honours, or query its status before retrying; otherwise you can only reconcile. Compensation (a refund) repairs the business outcome but does not erase the original effect.</p>
      </>
    ),
    stage: at(2, <CrashMovie />),
    takeaway: 'Exactly-once ends at the edge of the transaction; beyond it, use keys or reconciliation.',
  },
  {
    title: 'Ordering, identity and retention constrain the claim',
    body: (
      <>
        <p>Dedup identity must have a stable scope: an offset repeats in every partition, and a receipt ID differs across consumer groups. Include source and business identity. The dedup record must outlive every replay path: broker retention, dead-letter redrive, backups and disaster recovery. A snapshot restore can roll back your dedup table while the external effect remains.</p>
      </>
    ),
    stage: at(3, <MatrixMovie />),
    takeaway: 'Dedup scope and retention must cover every way an old input can return.',
  },
  {
    title: 'Use a failure matrix as an executable test plan',
    body: (
      <>
        <p>{`Crash at each point (${CRASH_POINTS.join(', ')}) for each ordering, recover, and count effects. Progress-first: ${failureMatrix('progress-first').join(', ')}. Effect-first: ${failureMatrix('effect-first').join(', ')}. Atomic: ${failureMatrix('atomic').join(', ')}.`}</p>
        <p>Only one cell per unsafe ordering fails, which is exactly why random testing misses it. Drive interleavings with barriers, trigger the crash only after observing the durable boundary, and track pending, failed and unknown outcomes separately.</p>
      </>
    ),
    stage: at(4, <MatrixMovie />),
    takeaway: 'Inject the crash at every boundary; one bad cell is enough to break the promise.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Is exactly-once delivery possible?</dt><dd>Not over an unreliable network; exactly-once effects are, via transactions or idempotent processing at a defined boundary.</dd></dl>
        <dl className="lsn-qa"><dt>Commit offset before or after processing?</dt><dd>{`Before: ${verdict(crashRun('progress-first', 1).length)} on a crash. After: ${verdict(crashRun('effect-first', 1).length)}. Same transaction: ${verdict(crashRun('atomic', 1).length)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Do Kafka transactions make my DB write exactly-once?</dt><dd>No; they cover Kafka outputs and offsets. Use a dedup key or outbox in the database.</dd></dl>
        <dl className="lsn-qa"><dt>How long must dedup records live?</dt><dd>Longer than any replay path: retention, DLQ redrive, backup restores.</dd></dl>
        <dl className="lsn-qa"><dt>The payment API has no idempotency key. Now what?</dt><dd>Query status before retrying an unknown outcome, and reconcile; never blind-retry.</dd></dl>
      </>
    ),
    stage: at(5, <MatrixMovie />),
    takeaway: 'Attempts vs effects, crash windows, atomic boundaries, retention.',
  },
];

export default function LcDeliveryGuarantees({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
