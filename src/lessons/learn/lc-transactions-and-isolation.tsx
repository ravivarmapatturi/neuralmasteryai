import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { RULE_RESULT, Sd2InterleaveMovie, Sd2ScheduleMovie, SUMMARY } from '../three/learn/Sd2TxnScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const S = SUMMARY.snapshot, Z = SUMMARY.serializable;

const FLOW = ['Invariant', 'Write skew', 'Interleavings', 'Engine names', 'Retry', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="transactions and isolation flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'An invariant that spans two rows',
    body: (
      <>
        <p className="lsn-definition">A <b>transaction</b> groups database operations so they succeed or fail together (ACID). <b>Isolation levels</b> (read committed, repeatable read, serializable) define which anomalies concurrent transactions may see, such as <b>write skew</b>, where two transactions each make a valid change that together break a rule.</p>
        <p><b>In plain words:</b> when two people change data at the same time, the database must stop them from breaking a rule together.</p>
        <p>Alice and Bob are both on call. The rule: at least one stays on call. Each runs the same transaction: read the roster, and if the <i>other</i> person is on call, set <i>my own</i> row to off duty, then commit.</p>
        <Tex block>{String.raw`\text{invariant: } \textstyle\sum_{\text{clinicians}} \text{on\_call} \ge 1`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Read set</b>The other person's row (the condition).</li>
          <li style={def('#c2410c')}><b>Write set</b>Only my own row. The two write sets never overlap.</li>
        </ul>
        <p>A row constraint cannot express this rule; the concurrency protocol must cover the rows used to make the decision.</p>
      </>
    ),
    stage: at(0, <Sd2ScheduleMovie />),
    takeaway: 'The rule lives across rows, so looking only for overlapping writes misses the conflict.',
  },
  {
    title: 'A stable snapshot still permits write skew',
    body: (
      <>
        <p>{`Under snapshot isolation (PostgreSQL REPEATABLE READ) both transactions read a snapshot where the other is on call. Each writes a different row, so there is no write/write conflict and both commit. The stage executes the page's schedule: clinicians on call = ${RULE_RESULT.snapshot}.`}</p>
        <p>No serial order can produce zero: if Alice goes first, Bob must stay; if Bob goes first, Alice must stay. That cycle (Alice before Bob before Alice) is the signature of <b>write skew</b>.</p>
      </>
    ),
    stage: at(1, <Sd2ScheduleMovie initial="snapshot" />),
    takeaway: 'Snapshot isolation is not serializable: disjoint writes from overlapping reads can break a shared rule.',
  },
  {
    title: 'How often does it happen? Every interleaving, executed',
    body: (
      <>
        <p>{`Two transactions of three steps each (read, write, commit) can interleave in ${S.total} ways. Running all of them under repeatable read, ${S.zero} of ${S.total} end with nobody on call. Only the two fully serial orders are safe.`}</p>
        <p>{`Switch to serializable: ${Z.zero} schedules break the invariant, but ${Z.aborts} of them make one transaction fail with a serialization error and retry. A lock on a shared guard row gets ${SUMMARY.lock.zero} violations by making the second reader wait.`}</p>
      </>
    ),
    stage: at(2, <Sd2InterleaveMovie />),
    takeaway: 'Under snapshot isolation 18 of 20 interleavings violate the rule; serializable turns them into aborts.',
  },
  {
    title: 'Isolation names are engine-specific',
    body: (
      <>
        <p><b>Read Committed</b> takes a new snapshot per statement: a single conditional <code>UPDATE … WHERE EXISTS(…)</code> can be safe, but a separate read then an unconditional write races. <b>Repeatable Read</b> in PostgreSQL uses one snapshot per transaction and still allows write skew. <b>Serializable</b> means the committed result equals <i>some</i> serial order; the engine may run transactions concurrently and abort the ones that cannot be ordered. <b>Strict serializable</b> adds real-time order.</p>
        <p>Do not import another engine's behaviour because it uses the same level name: read that engine's documented anomalies.</p>
      </>
    ),
    stage: at(3, <Sd2InterleaveMovie />),
    takeaway: 'Check the documented anomalies for your engine and version, not the label.',
  },
  {
    title: 'Retry the decision, not the last statement',
    body: (
      <>
        <p>{`A serialization failure (SQLSTATE 40001) means the reads that justified the decision are invalid. Retrying the whole transaction makes Bob re-read the roster, see Alice off, and stay: on call = ${RULE_RESULT['ssi-whole']}. Re-sending only the final UPDATE replays a decision made from the old snapshot: on call = ${RULE_RESULT['ssi-last']}.`}</p>
        <p>Bound retries with a deadline and jitter. Keep external effects (emails, remote charges) out of the retried block, or protect them with an outbox and idempotency keys: a local rollback does not unsend a message.</p>
      </>
    ),
    stage: at(4, <Sd2ScheduleMovie initial="ssi-whole" />),
    takeaway: 'Retry the full read-decide-write transaction; a partial retry reuses a stale decision.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is write skew?</dt><dd>Two transactions read overlapping data, then write different rows based on what they read, producing a state no serial order allows (both clinicians leave).</dd></dl>
        <dl className="lsn-qa"><dt>Does snapshot isolation prevent it?</dt><dd>No. It prevents lost updates on the same row (first committer wins), but disjoint writes from overlapping reads both commit.</dd></dl>
        <dl className="lsn-qa"><dt>Three ways to protect the on-call rule?</dt><dd>Serializable isolation with full-transaction retry, SELECT … FOR UPDATE on all rows the decision reads (or a shared guard row), or a single atomic conditional statement covering the predicate.</dd></dl>
        <dl className="lsn-qa"><dt>Your serializable transaction fails with 40001. What do you retry?</dt><dd>The entire transaction from its first read, with a bounded retry budget; never only the last write.</dd></dl>
        <dl className="lsn-qa"><dt>Is serializable the same as running transactions one at a time?</dt><dd>No. The result must be equivalent to some serial order; the engine runs them concurrently and aborts unsafe combinations.</dd></dl>
      </>
    ),
    stage: at(5, <Sd2InterleaveMovie />),
    takeaway: 'Name the invariant, cover its read set, retry the whole decision.',
  },
];

export default function LcTransactionsAndIsolation({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
