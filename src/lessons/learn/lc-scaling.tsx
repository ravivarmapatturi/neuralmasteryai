import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BacklogMovie, BucketMovie } from '../three/learn/Sd1Kit';
import { BalanceMovie, BottleneckMovie } from '../three/learn/Sd1ScalingScenes';
import { BOUNDARY_TIMES, backlogPeak, balance, fixedWindow, throughputWithStore, tokenBucket } from '../three/learn/Sd1Sim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const okCount = (d: { ok: boolean }[]) => d.filter((x) => x.ok).length;

const FLOW = ['Grow', 'L4 vs L7', 'Proxies', 'Startup time', 'Admission', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="scaling flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Vertical and horizontal growth solve different limits',
    body: (
      <>
        <p className="lsn-definition"><b>Scaling</b> is increasing a system's capacity: <b>vertical scaling</b> uses bigger machines, <b>horizontal scaling</b> adds more machines behind a load balancer. <b>Traffic control</b> (rate limiting, queues, backpressure) protects the system when load exceeds capacity.</p>
        <p><b>In plain words:</b> when one machine gets too busy, you either buy a bigger one or share the work across many.</p>
        <p>Vertical scaling buys a bigger machine; horizontal scaling adds replicas. Both only help if the thing you grow is the thing that limits completions. Find the bottleneck first.</p>
        <p>{`In the stage each app replica completes 500 req/s, but every request also touches a shared store capped at 2,000/s. Four replicas give ${throughputWithStore(4)}/s; ten replicas still give ${throughputWithStore(10)}/s. The extra six only add queueing in front of the store.`}</p>
        <Tex block>{String.raw`\text{throughput} = \min(n \cdot c_{\text{app}},\; c_{\text{store}})`}</Tex>
      </>
    ),
    stage: at(0, <BottleneckMovie />),
    takeaway: 'Scale the constraint (lock, query, quota), not whatever is easiest to replicate.',
  },
  {
    title: 'L4 and L7 load balancing',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>L4</b>Balances connections (TCP). Cheap, protocol-agnostic, but a long-lived busy connection stays on one backend.</li>
          <li style={def('#16a34a')}><b>L7</b>Parses HTTP and routes each request. Sees paths and headers, can retry and route by content, costs more CPU.</li>
        </ul>
        <p>{`Four connections carry 100, 1, 1 and 1 req/s. Balanced by connection, each backend owns two, yet the loads are ${balance('connection').join(' vs ')} req/s. Balanced by request they are ${balance('request').join(' vs ')}.`}</p>
      </>
    ),
    stage: at(1, <BalanceMovie />),
    takeaway: 'Equal connection counts can still mean a 50× load imbalance.',
  },
  {
    title: 'Proxies, gateways and the edge',
    body: (
      <>
        <p>A reverse proxy or API gateway sits on a trust boundary. It terminates TLS, authenticates, and adds forwarding headers; backends must trust only headers the proxy set, or a client can forge <code>X-Forwarded-For</code>. A CDN adds a separate cache boundary: a cached response keeps serving until it expires or is purged, which is a freshness promise you have to state.</p>
        <p>Routing moves traffic; it does not create capacity. That is the next control.</p>
      </>
    ),
    stage: at(2, <BalanceMovie />),
    takeaway: 'Each hop is either a trust boundary or a cache boundary; name which.',
  },
  {
    title: 'Autoscaling cannot remove startup time',
    body: (
      <>
        <p>{`If capacity lags demand (4,000/s served, 6,000/s arriving) for 90 s, ${backlogPeak(90).toLocaleString('en-US')} jobs queue up. Matching arrivals afterwards stops the growth; only spare completions drain it. Cutting startup to 30 s cuts the peak to ${backlogPeak(30).toLocaleString('en-US')}.`}</p>
        <p>Baseline headroom, scheduled pre-scaling and bounded queues cover the delay; the autoscaler covers the trend.</p>
      </>
    ),
    stage: at(3, <BacklogMovie />),
    takeaway: 'Autoscaling follows demand with a delay; headroom pays for the delay.',
  },
  {
    title: 'Admission control protects useful work',
    body: (
      <>
        <p>When demand exceeds capacity, reject early and cheaply rather than accept work you will time out. A <b>token bucket</b> holds up to <i>b</i> tokens, refills at <i>r</i> per second, and each request spends one:</p>
        <Tex block>{String.raw`\text{tokens} \leftarrow \min\big(b,\ \text{tokens} + r\,\Delta t\big)`}</Tex>
        <p>{`Ten requests within 0.18 s across a window boundary: a fixed window of 5 per second admits ${okCount(fixedWindow(BOUNDARY_TIMES))}; a bucket with b = 5, r = 2/s admits ${okCount(tokenBucket(BOUNDARY_TIMES))}.`}</p>
      </>
    ),
    stage: at(4, <BucketMovie />),
    takeaway: 'Token bucket = explicit burst + sustained rate; fixed windows double at the boundary.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>You doubled replicas and throughput did not move. Why?</dt><dd>A shared dependency (database, lock, quota) is the bottleneck; more replicas just wait on it.</dd></dl>
        <dl className="lsn-qa"><dt>L4 vs L7?</dt><dd>L4 balances connections, L7 balances requests and can route by content. Long-lived connections (gRPC, HTTP/2) need L7 to spread load.</dd></dl>
        <dl className="lsn-qa"><dt>Why is autoscaling not enough for a sudden spike?</dt><dd>New capacity takes time to become useful; backlog builds meanwhile and needs spare capacity to drain.</dd></dl>
        <dl className="lsn-qa"><dt>Fixed window vs token bucket?</dt><dd>{`Fixed windows allow 2× at the boundary (${okCount(fixedWindow(BOUNDARY_TIMES))} of 10 here); a token bucket caps bursts at its capacity (${okCount(tokenBucket(BOUNDARY_TIMES))}).`}</dd></dl>
        <dl className="lsn-qa"><dt>Can a client spoof its IP through a proxy?</dt><dd>Only if backends trust forwarding headers from anyone; trust them only from your own proxy hop.</dd></dl>
      </>
    ),
    stage: at(5, <BottleneckMovie />),
    takeaway: 'Capacity, routing, freshness and admission are separate controls on one path.',
  },
];

export default function LcScaling({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
