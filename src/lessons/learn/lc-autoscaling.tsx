import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { HpaMovie, timeToReady } from '../three/learn/Sd1AutoscalingScenes';
import { BacklogMovie } from '../three/learn/Sd1Kit';
import { backlogPeak, drainSeconds, hpaDesired, hpaRun } from '../three/learn/Sd1Sim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const fmt = (n: number) => n.toLocaleString('en-US');
const first = hpaRun(60)[0];

const FLOW = ['Lead time', 'Backlog', 'Signal', 'Bounds', 'Real policy', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="autoscaling flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Count time until useful capacity',
    body: (
      <>
        <p className="lsn-definition"><b>Autoscaling</b> automatically adds or removes service instances based on a metric such as CPU, queue length or request rate. It must account for <b>startup delay</b>: new instances take time to become ready, so scaling must start before capacity runs out.</p>
        <p><b>In plain words:</b> add or remove machines automatically as work goes up and down, remembering new ones take time to start.</p>
        <p>A scale-up is a chain: metric collected, aggregated, read by the controller, desired replicas updated, pod scheduled, image pulled, process started, caches warmed, readiness passed. Only then does capacity exist.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Time to useful capacity</b>From the demand change to sustained safe completions on the new instances. Track its distribution, not the best case.</li>
          <li style={def('#c2410c')}><b>Readiness</b>Open too early and the new pod fails requests; open too late and capacity sits idle.</li>
        </ul>
      </>
    ),
    stage: at(0, <BacklogMovie />),
    takeaway: 'Autoscaling covers trends; baseline headroom covers the startup delay.',
  },
  {
    title: 'Integrate arrivals minus completions',
    body: (
      <>
        <Tex block>{String.raw`Q(t) = \int_0^{t} \big(\lambda(s) - \mu(s)\big)\,ds`}</Tex>
        <p>{`6,000 arrivals/s against 4,000 completions/s adds 2,000 jobs every second. After a 90 s delay the queue holds ${fmt(backlogPeak(90))}. When capacity reaches 8,000/s the spare 2,000/s drains it in ${drainSeconds(90)} s. Startup of 30 s gives ${fmt(backlogPeak(30))} instead.`}</p>
        <p>The model assumes constant arrivals and job cost; it counts jobs, not p99 wait.</p>
      </>
    ),
    stage: at(1, <BacklogMovie />),
    takeaway: 'Peak backlog scales linearly with startup delay.',
  },
  {
    title: 'Select a signal that tracks the constraint',
    body: (
      <>
        <p>CPU works for compute-bound, uniform requests. It misses a service blocked on I/O or a connection pool. Queue workers are better driven by backlog per worker or the age of the oldest job. Latency is closest to the user but noisy, and may come from a dependency more replicas cannot fix.</p>
        <p>{`CPU also saturates. In the stage demand needs 9 replicas at 60%, but the 4 existing pods report 100%, not 135%, so the first recommendation is only ${first.desired}. A second round is needed after the new pods report.`}</p>
      </>
    ),
    stage: at(2, <HpaMovie />),
    takeaway: 'A capped metric under-reports demand; expect several controller rounds.',
  },
  {
    title: 'Bound the controller',
    body: (
      <>
        <p>Kubernetes HPA's basic rule:</p>
        <Tex block>{String.raw`\text{desired} = \left\lceil \text{current} \times \frac{\text{current metric}}{\text{target metric}} \right\rceil`}</Tex>
        <p>{`Four replicas at 90% CPU against a 60% target → ${hpaDesired(4, 90, 60)}. In the run, 9 replicas are ready at t = ${timeToReady(60)} s with a 60 s startup and t = ${timeToReady(10)} s with a 10 s startup.`}</p>
        <p>Set a minimum (startup coverage, failure reserve) and a maximum (cost, dependency quotas) and alert when you sit at the maximum. Limit scale-up steps if warmups stampede a shared store; give scale-down a stabilisation window so a short dip does not remove capacity you need again, which otherwise causes oscillation.</p>
      </>
    ),
    stage: at(3, <HpaMovie />),
    takeaway: 'min/max, step limits and scale-down stabilisation stop flapping.',
  },
  {
    title: 'Inspect a real HPA policy',
    body: (
      <>
        <p>An <code>autoscaling/v2</code> HPA for a <code>workers</code> Deployment: <code>minReplicas: 3</code>, <code>maxReplicas: 12</code>, CPU target 60%, and a <code>behavior.scaleDown.stabilizationWindowSeconds</code>. It needs a working metrics pipeline and CPU requests on the containers, or utilisation means nothing.</p>
        <p>When not to rely on reactive scaling: interactive work with no queue slack, known events (pre-scale on a schedule), and hard dependency limits that more replicas cannot lift.</p>
      </>
    ),
    stage: at(4, <HpaMovie />),
    takeaway: 'Check metrics pipeline, CPU requests, limits and behaviour before trusting an HPA.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does traffic still fail with autoscaling on?</dt><dd>New capacity arrives after metric, scheduling and startup delay; backlog builds meanwhile.</dd></dl>
        <dl className="lsn-qa"><dt>Backlog after 90 s at 6,000 in / 4,000 out?</dt><dd>{`${fmt(backlogPeak(90))} jobs; it drains only with spare capacity (${drainSeconds(90)} s at 8,000/s).`}</dd></dl>
        <dl className="lsn-qa"><dt>HPA: 4 replicas at 90% CPU, target 60%?</dt><dd>{`ceil(4 × 90/60) = ${hpaDesired(4, 90, 60)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Which signal for queue workers?</dt><dd>Backlog per worker or oldest-job age, not CPU.</dd></dl>
        <dl className="lsn-qa"><dt>What causes autoscaler flapping?</dt><dd>Delayed metrics plus fast scale-down; fix with stabilisation windows and step limits.</dd></dl>
      </>
    ),
    stage: at(5, <BacklogMovie />),
    takeaway: 'Delay, backlog, signal, bounds.',
  },
];

export default function LcAutoscaling({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
