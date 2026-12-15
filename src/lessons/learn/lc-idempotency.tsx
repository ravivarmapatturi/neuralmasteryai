import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { DEBIT_KEYS, DebitMovie, RetentionMovie } from '../three/learn/Sd1IdempotencyScenes';
import { debitRun, duplicatesCharged, retryDelays } from '../three/learn/Sd1Sim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const naive2 = debitRun(false, ['k7', 'k7']).balance, guarded2 = debitRun(true, ['k7', 'k7']).balance;
const naive4 = debitRun(false, DEBIT_KEYS).balance, guarded4 = debitRun(true, DEBIT_KEYS).balance;
const nRetries = retryDelays().length;

const FLOW = ['Identity', 'One boundary', 'Replay', 'Retention', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="idempotency flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Define identity before choosing a cache',
    body: (
      <>
        <p className="lsn-definition">An operation is <b>idempotent</b> if performing it several times has the same effect as performing it once. <b>Idempotency keys</b> attach a unique ID to each request, so a server that receives a retried request returns the stored result instead of acting twice.</p>
        <p><b>In plain words:</b> if the same request arrives twice, do the work once and give the same answer both times.</p>
        <p>An <b>idempotency key</b> names one logical action within a scope: tenant (or account), operation type, and the key itself. One tenant's key must never replay another tenant's result.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Client rule</b>Keep the key when retrying the same intent; make a new key for a new intent. A new key after a timeout turns uncertainty into a second charge.</li>
          <li style={def('#c2410c')}><b>Fingerprint</b>Store a hash of the meaningful request. Reusing k7 with a different amount is a conflict (HTTP 422), not a replay.</li>
        </ul>
        <p>{`k7 sent twice: applying every request leaves ${naive2}; a guarded operation leaves ${guarded2}.`}</p>
      </>
    ),
    stage: at(0, <DebitMovie />),
    takeaway: 'Key scope = tenant + operation + key, plus a request fingerprint.',
  },
  {
    title: 'Identity and effect need one durable boundary',
    body: (
      <>
        <p>Claim the key, perform the effect, and store the result atomically. In one database: a unique constraint on <code>(tenant, operation_type, idempotency_key)</code> and the debit in the same transaction. Two concurrent inserts cannot both win; the loser reads the winner's record.</p>
        <p>A local transaction cannot include an external payment provider or email service. Pass your key through if the provider accepts one; otherwise you need status queries and reconciliation.</p>
      </>
    ),
    stage: at(1, <DebitMovie />),
    takeaway: 'Unique constraint + effect in one transaction, or pass the key downstream.',
  },
  {
    title: 'In-progress is a real state; replay the original result',
    body: (
      <>
        <p>A duplicate can arrive while the first attempt is still running. Model <b>pending</b>, <b>completed</b> and <b>failed</b> explicitly: the second caller waits within its deadline, gets a status link, or gets a "try later" response. If pending ownership uses a lease, expiry means the first owner might be paused, not dead.</p>
        <p>{`Replay returns the stored outcome without performing anything. In the stage: k7, retry k7, then k8, then a late k7. Guarded, the balance ends at ${guarded4} (two debits, two replays). Unguarded it ends at ${naive4}. The late k7 must describe the original debit, not claim a new one.`}</p>
      </>
    ),
    stage: at(2, <DebitMovie />),
    takeaway: 'Store the result; a replay reports it and changes nothing.',
  },
  {
    title: 'Retention determines the late-retry guarantee',
    body: (
      <>
        <p>{`If the key record expires, a late retry looks new. With ${nRetries} retries whose delays have a long tail, a 5-minute record lets ${duplicatesCharged(300)} through as fresh charges, 1 hour lets ${duplicatesCharged(3600)}, 24 hours lets ${duplicatesCharged(86400)}.`}</p>
        <p>Match retention to the longest retry path (client backoff, offline queues, dead-letter redrive). For money, keep a permanent business uniqueness rule (order ID, ledger reference) separate from the shorter response cache. Bound keys with quotas and size limits so they cannot be abused to fill storage.</p>
      </>
    ),
    stage: at(3, <RetentionMovie />),
    takeaway: 'A 5-minute cache cannot promise "never charged twice".',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How do you make POST /payments safe to retry?</dt><dd>Client sends an idempotency key; server stores key + fingerprint + result with a unique constraint, in the same transaction as the effect.</dd></dl>
        <dl className="lsn-qa"><dt>Same key, different amount?</dt><dd>Reject as a conflict; never replay a result for a different intent.</dd></dl>
        <dl className="lsn-qa"><dt>Duplicate arrives while the first is running?</dt><dd>Return pending/status or make it wait; never run the effect twice.</dd></dl>
        <dl className="lsn-qa"><dt>How long should keys live?</dt><dd>{`At least as long as any retry path; here a 5-minute window let ${duplicatesCharged(300)} of ${nRetries} retries charge again.`}</dd></dl>
        <dl className="lsn-qa"><dt>Does deduplicating the DB row make the email send once?</dt><dd>No; each external boundary needs its own idempotency or reconciliation.</dd></dl>
      </>
    ),
    stage: at(4, <RetentionMovie />),
    takeaway: 'Scoped key, atomic claim + effect, explicit pending, replay, retention.',
  },
];

export default function LcIdempotency({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
