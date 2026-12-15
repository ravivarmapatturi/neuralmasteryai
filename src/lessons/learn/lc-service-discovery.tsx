import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { Sd2DiscoveryCacheMovie, Sd2DrainMovie } from '../three/learn/Sd2DiscoveryScenes';
import { drain, staleFailures } from '../three/learn/Sd2DiscoveryModel';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const D0 = drain(0), D5 = drain(5), D30 = drain(30), D90 = drain(90);

const FLOW = ['Name vs address', 'Stale caches', 'Readiness', 'Draining', 'Recovery', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="service discovery flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Logical identity vs network location',
    body: (
      <>
        <p className="lsn-definition"><b>Service discovery</b> is how services find the current network addresses of other services as instances start, stop and move, via a registry (such as Consul or etcd), DNS, or the platform (Kubernetes services), with health checks keeping the endpoint list fresh.</p>
        <p><b>In plain words:</b> services look each other up by name, and the address book must be kept fresh as machines come and go.</p>
        <p>Service discovery maps a stable name (<code>catalogue</code>) to the endpoints that can serve it right now. Instances restart, scale and move; callers keep the name.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Client-side</b>The client fetches the endpoint list and picks one (it can use request context, but every client has a cache).</li>
          <li style={def('#7c3aed')}><b>Server-side / proxy</b>A stable intermediary routes to eligible backends (it also caches and can fail).</li>
          <li style={def('#c2410c')}><b>DNS</b>A TTL is a hint: resolvers, runtimes and pooled connections can keep addresses longer.</li>
        </ul>
      </>
    ),
    stage: at(0, <Sd2DiscoveryCacheMovie />),
    takeaway: 'Names are stable; endpoint lists are snapshots with an age.',
  },
  {
    title: 'A registry delete does not reach every cache',
    body: (
      <>
        <p>{`A client caches [A, B, C] at time 0 and sends a request every 0.5 s round-robin. A stops and is removed from the registry at 5 s. With a 10 s cache, ${staleFailures(10)} requests still go to A before the refresh; with 30 s, ${staleFailures(30)}; with 60 s, ${staleFailures(60)} in the 40 s window, because the cache never refreshes.`}</p>
        <p>So clients need a freshness policy (TTL or watch), a fast reaction to connection errors, and safe retries that preserve the request's semantics.</p>
      </>
    ),
    stage: at(1, <Sd2DiscoveryCacheMovie />),
    takeaway: 'Staleness window ≈ cache age; plan for requests to dead endpoints.',
  },
  {
    title: 'Registration and readiness answer different questions',
    body: (
      <>
        <p>Being <b>registered</b> says where a process is. <b>Ready</b> says it can serve the promised traffic now (config loaded, caches warm, dependencies reachable). <b>Live</b> says whether to restart it. A liveness probe that fails on a shared dependency outage restarts the entire fleet.</p>
        <p>Heartbeats and leases detect silence, but silence does not prove the old process stopped. A registry is not a writer-election protocol: fence writers with the store's own consensus or epochs.</p>
      </>
    ),
    stage: at(2, <Sd2DiscoveryCacheMovie />),
    takeaway: 'Registered ≠ ready ≠ live; and none of them grants write authority.',
  },
  {
    title: 'Draining includes existing connections',
    body: (
      <>
        <p>{`Removing an endpoint stops new assignments, but work already accepted keeps running. In this simulation ${D0.inflight} of ${D0.reqs.length} requests are in flight at the drain moment. Killing the process at once cuts off ${D0.dropped}; a 5 s grace cuts ${D5.dropped}; 30 s still cuts ${D30.dropped}, the 60 s streams; only 90 s cuts ${D90.dropped}.`}</p>
        <p>Long-lived streams and WebSockets need a maximum age and a reconnect-with-cursor contract rather than an ever longer grace period.</p>
      </>
    ),
    stage: at(3, <Sd2DrainMovie />),
    takeaway: 'Not-ready first, wait for in-flight work, then terminate; streams need reconnect.',
  },
  {
    title: 'Inspect it, and bound recovery work',
    body: (
      <>
        <ol className="lsn-steps">
          <li><code>kubectl get endpointslices -l kubernetes.io/service-name=catalogue -o yaml</code> shows membership and readiness.</li>
          <li><code>getent hosts catalogue</code> from a test pod shows what name resolution returns.</li>
          <li>On a control-plane outage, keep last-known endpoints with an age limit instead of clearing the map.</li>
          <li>Refresh with backoff and jitter so every client does not hammer discovery at once.</li>
        </ol>
      </>
    ),
    stage: at(4, <Sd2DrainMovie />),
    takeaway: 'Keep last-known state with an age limit; refresh with jittered backoff.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>An instance was removed from the registry; why do clients still call it?</dt><dd>Their cached list, DNS cache or pooled connection is older than the removal. Staleness lasts up to the cache TTL.</dd></dl>
        <dl className="lsn-qa"><dt>Readiness vs liveness?</dt><dd>Readiness: should this instance get traffic now. Liveness: should it be restarted. Do not fail liveness on a shared dependency.</dd></dl>
        <dl className="lsn-qa"><dt>How do you shut down an instance without dropping requests?</dt><dd>Mark it not-ready, wait for routing to update and in-flight work to finish within a grace period, then terminate; streams reconnect with a cursor.</dd></dl>
        <dl className="lsn-qa"><dt>Client-side vs server-side discovery?</dt><dd>Client-side: the client picks from a list (fewer hops, logic in every client). Server-side: a proxy or load balancer picks (simpler clients, an extra hop).</dd></dl>
        <dl className="lsn-qa"><dt>What should a client do if discovery is down?</dt><dd>Use last-known endpoints within an age limit, and retry discovery with backoff and jitter.</dd></dl>
      </>
    ),
    stage: at(5, <Sd2DiscoveryCacheMovie />),
    takeaway: 'Freshness, readiness, draining, bounded recovery.',
  },
];

export default function LcServiceDiscovery({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
