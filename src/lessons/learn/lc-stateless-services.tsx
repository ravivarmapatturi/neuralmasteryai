import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { SessionMovie, VersionMovie } from '../three/learn/Sd1StatelessScenes';
import { lookupSession, versionRace } from '../three/learn/Sd1Sim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const blind = versionRace(false), guarded = versionRace(true);

const FLOW = ['Find state', 'Sticky', 'Sessions vs claims', 'Outside state', 'Lifecycle', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="stateless services flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Find state by asking what survives replacement',
    body: (
      <>
        <p className="lsn-definition">A <b>stateless service</b> keeps no client data between requests on its own servers: session and application state live in an external store (a database or cache) or in the request, so any instance can serve any request and instances can be added or removed freely.</p>
        <p><b>In plain words:</b> keep anything important off the server itself, so any server can be swapped out without losing it.</p>
        <p>A service is stateless when any replica can handle any request: the request carries identifiers, and anything needed to interpret them lives outside the process. The test is replacement: after a restart, does a valid request still work?</p>
        <ul className="lsn-defs">
          <li style={def('#64748b')}><b>Derived cache</b>A compiled template or cached lookup. Losing it costs a miss, not correctness (but staleness still matters).</li>
          <li style={def('#dc2626')}><b>Authoritative state</b>A login session, an upload checkpoint, a dedup record. Losing it logs users out, loses bytes, or repeats actions.</li>
          <li style={def('#b45309')}><b>Local disk</b>Still local state, unless the platform guarantees a durable volume with its own lifecycle.</li>
        </ul>
      </>
    ),
    stage: at(0, <SessionMovie />),
    takeaway: 'Classify state by the consequence of losing it.',
  },
  {
    title: 'Sticky sessions preserve locality, not durability',
    body: (
      <>
        <p>{`Only A knows session s7 belongs to Alice. Routed to A the lookup returns ${lookupSession('local', 'A', false)}; routed to B it returns ${String(lookupSession('local', 'B', false))}; after A restarts it returns ${String(lookupSession('local', 'A', true))}. The load balancer did nothing wrong: ownership was hidden in one process.`}</p>
        <p>{`Move the record to a shared store and every case returns ${lookupSession('shared', 'B', true)}. The failure boundary moves to a component designed for durability. Use affinity only as a performance hint that a different replica can recover from.`}</p>
      </>
    ),
    stage: at(1, <SessionMovie />),
    takeaway: 'If rebalancing logs users out, affinity is acting as ownership.',
  },
  {
    title: 'Server sessions vs self-contained claims',
    body: (
      <>
        <p>A <b>server session</b> keeps state behind an ID: easy central revocation and permission changes, at the cost of a lookup (or a bounded freshness cache) per request.</p>
        <p>A <b>signed token</b> (e.g. a JWT) carries claims any replica can verify with no lookup. A valid signature proves who issued the claims, not that they are still true: revocation needs short expiry, a denylist, or key rotation. Both make handlers stateless; neither is free.</p>
      </>
    ),
    stage: at(2, <SessionMovie />),
    takeaway: 'Tokens trade lookup cost for revocation delay.',
  },
  {
    title: 'Keep accepted work outside the worker, and make updates conditional',
    body: (
      <>
        <p>If you reply "accepted", the work must be in a durable queue or record, not an in-memory timer. Shared placement solves discovery; it does not solve concurrent writes.</p>
        <p>{`Replicas A and B both read version 7. A commits dark (v8). With a blind write B commits from its old snapshot and the final record is theme ${blind.final.theme}, v${blind.final.version}: A's change is lost. With a version check B gets "${guarded.log[1].split(': ')[1]}" and the record stays ${guarded.final.theme}, v${guarded.final.version}.`}</p>
        <p>The check and the update must be one atomic statement; a SELECT followed by an unconditional UPDATE recreates the race.</p>
      </>
    ),
    stage: at(3, <VersionMovie />),
    takeaway: 'Optimistic concurrency: write only if the version you read is still current.',
  },
  {
    title: 'Design startup and shutdown around replacement',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Readiness opens only when the instance can do its job (config, credentials, connections, warm enough), not when the process starts.</li>
          <li>Planned stop: fail readiness, stop taking new work, drain in-flight requests within the grace period, release leases.</li>
          <li>Unplanned stop: no hook runs. Durable ownership needs a lease or queue redelivery so a replacement can resume without the dead instance's help.</li>
        </ol>
      </>
    ),
    stage: at(4, <VersionMovie />),
    takeaway: 'Test kill -9, not just graceful shutdown.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What makes a service stateless?</dt><dd>Any replica can serve any request because required state lives outside the process and survives replacement.</dd></dl>
        <dl className="lsn-qa"><dt>Are sticky sessions a scaling strategy?</dt><dd>Only for locality. A deploy, scale-in or crash still loses in-memory state, so correctness cannot depend on them.</dd></dl>
        <dl className="lsn-qa"><dt>JWT vs server session?</dt><dd>JWT avoids a lookup but cannot be revoked instantly; server sessions revoke centrally but need a fast store.</dd></dl>
        <dl className="lsn-qa"><dt>Two replicas update one record. What can go wrong?</dt><dd>{`Lost update: B's stale write overwrote A's (final v${blind.final.version}, theme ${blind.final.theme}). Use a conditional update on version.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do you shut down a worker safely?</dt><dd>Stop admitting, drain in-flight work, release leases; and rely on leases/redelivery for crashes where no hook runs.</dd></dl>
      </>
    ),
    stage: at(5, <SessionMovie />),
    takeaway: 'External state + conditional writes + replaceable instances.',
  },
];

export default function LcStatelessServices({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
