import LessonShell, { type LessonStep } from './LessonShell';
import { AddBalancerMovie, CrashMovie, LbFailMovie, OneServerMovie, PlaygroundMovie, PolicyMovie } from './three/LoadBalancingScenes';

const STEPS: LessonStep[] = [
  {
    title: 'One server, a ticket sale opens',
    body: (
      <>
        <p>A concert ticket sale opens and fans start clicking <b>Buy</b>. Every blue dot is one request travelling to our only server. The server can work on 2 requests at the same time, and each takes about half a second.</p>
        <p>So it can finish roughly 4 requests a second. Drag the fan rate above 4 and watch what happens: requests wait in a line at the door, the p95 wait (95% of requests wait less than this in line) climbs, and requests that wait too long time out as red crosses.</p>
      </>
    ),
    stage: <OneServerMovie />,
    takeaway: 'When requests arrive faster than one server can finish them, a queue forms and latency explodes.',
  },
  {
    title: 'Add servers behind one front door',
    body: (
      <>
        <p>Buying a bigger server has a ceiling. Instead we run three identical servers. But fans only know one address, so we put a <b>load balancer</b> in front: every request goes to it, and it forwards the request to one of the servers.</p>
        <p>Same 6 fans per second as before, but now 3 servers share them. The line vanishes and the wait drops to almost zero. The balancer here simply picks a server at random.</p>
      </>
    ),
    stage: <AddBalancerMovie />,
    takeaway: 'A load balancer is one address in front of many servers that forwards each request to one of them.',
  },
  {
    title: 'Round robin: take turns',
    body: (
      <>
        <p>Random is fair on average, but by chance two requests can land on the same server while another is idle. <b>Round robin</b> removes the luck: A, B, C, A, B, C… Watch the "served" counts stay equal.</p>
        <p>Switch between the rules and compare the counters. When every request costs the same, round robin is simple and nearly perfect.</p>
      </>
    ),
    stage: <PolicyMovie initial="round-robin" heavy={0} />,
    takeaway: 'Round robin gives each server the same number of requests.',
  },
  {
    title: 'The catch: not all requests cost the same',
    body: (
      <>
        <p>Real traffic is mixed. Checking a seat map is quick; paying with a card is slow. The big orange dots are heavy requests that take 6 times longer.</p>
        <p>Round robin still deals requests out in turn, because it only counts requests, not work. When a server happens to receive two heavy ones, it is full while light requests keep arriving behind them. Look for the red glow and the "waiting" count. Same number of requests per server, very different amounts of work.</p>
      </>
    ),
    stage: <PolicyMovie initial="round-robin" heavy={0.2} />,
    takeaway: 'Equal request counts are not equal load when request costs differ.',
  },
  {
    title: 'Least connections: look before you send',
    body: (
      <>
        <p>A smarter rule asks each time: which server has the fewest requests still open right now? A server stuck on heavy work has many open requests, so new ones go elsewhere.</p>
        <p>Switch to <b>least connections</b> and compare the waiting counts and the p95 wait with round robin. Busy servers get skipped automatically. Production balancers offer this, plus weighted versions for servers of different sizes.</p>
      </>
    ),
    stage: <PolicyMovie initial="least-conn" heavy={0.2} />,
    takeaway: 'Least connections adapts to uneven work by sending each request to the least busy server.',
  },
  {
    title: 'A server crashes: health checks',
    body: (
      <>
        <p>At 4 seconds server C crashes. The balancer does not know. It keeps sending C its share, and every one of those fans gets an error. The error rate jumps even though two healthy servers have spare capacity.</p>
        <p>Turn on <b>health checks</b>: the balancer pings every server on a schedule (the small diamonds). When C stops answering, it is removed from the pool and its wire goes red. After a short detection gap, errors stop. When C recovers and passes checks again, it rejoins.</p>
      </>
    ),
    stage: <CrashMovie />,
    takeaway: 'Health checks let the balancer stop sending traffic to servers that cannot answer.',
  },
  {
    title: 'The balancer itself is now the weak point',
    body: (
      <>
        <p>We removed the single server as a single point of failure, and created a new one: the balancer. When it dies at 4.5 seconds, all three healthy servers sit idle and 100% of requests fail.</p>
        <p>The fix is a <b>standby</b> balancer. It watches the active one, and when heartbeats stop, it takes over the same public address (a floating or virtual IP). Fans see a gap of about a second, then traffic flows again. Large systems go further and run many balancers behind DNS.</p>
      </>
    ),
    stage: <LbFailMovie />,
    takeaway: 'Make the balancer redundant too: an active/standby pair sharing one address.',
  },
  {
    title: 'Put it all together',
    body: (
      <>
        <p>Everything from this lesson is running: a rule for choosing servers, health checks and a pool you can resize. Push the fan rate up and raise the share of heavy requests, then find the fewest servers that keep the p95 wait under 500 ms with no errors.</p>
        <p>This is capacity planning in miniature: measure how much work each request costs, how much each server can do in parallel, and keep enough headroom for bursts and for one server failing.</p>
      </>
    ),
    stage: <PlaygroundMovie />,
    takeaway: 'Load balancing = one front door + a smart rule + health checks + no single point of failure.',
  },
];

export default function LoadBalancing({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
