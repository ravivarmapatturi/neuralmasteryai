import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { LittleMovie, StorageMovie, budgets } from '../three/learn/Sd1CapacityScenes';
import { BacklogMovie, ZoneMovie } from '../three/learn/Sd1Kit';
import { backlogPeak, drainSeconds, littleInFlight, minInstances, perSecond, zoneLoss } from '../three/learn/Sd1Sim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const fmt = (n: number) => n.toLocaleString('en-US');
const b = budgets(800, 365);

const FLOW = ['Operations', 'Storage vs network', 'Failure', 'Concurrency', 'Backlog', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="capacity estimation flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Convert user activity into operations',
    body: (
      <>
        <p className="lsn-definition"><b>Capacity estimation</b> (back-of-the-envelope calculation) estimates a system's load and resource needs from a few assumptions, such as requests per second, storage per day, bandwidth and number of servers, to guide design decisions before building.</p>
        <p><b>In plain words:</b> turn how many people use the system into how many machines, disks and network links you need.</p>
        <p>Daily active users are people, not requests. One million users following 100 links each is 100 million redirects a day. Divide by the 86,400 seconds in a day:</p>
        <Tex block>{String.raw`\frac{100{,}000{,}000}{86{,}400} \approx ${perSecond(1e8).toFixed(2)}\ \text{redirects/s}`}</Tex>
        <p>{`One million creates a day is ${perSecond(1e6).toFixed(2)} writes/s. The chosen peak of 6,000/s is ${(6000 / perSecond(1e8)).toFixed(2)}× the average; a 4× to 8× range gives ${fmt(Math.round(4 * perSecond(1e8)))}–${fmt(Math.round(8 * perSecond(1e8)))} req/s, and the design should scale across that range.`}</p>
      </>
    ),
    stage: at(0, <StorageMovie />),
    takeaway: 'Name the interval of your peak; a minute peak hides a one-second burst.',
  },
  {
    title: 'Keep storage and network budgets separate',
    body: (
      <>
        <p>{`At 500 logical bytes per link, a year of creates is ${b.logicalGB.toFixed(1)} GB; three copies make ${b.threeCopyGB.toFixed(1)} GB before indexes, logs and backups. At 800 bytes per redirect, the 6,000/s peak sends ${b.peakMBps.toFixed(1)} MB/s, which is ${b.peakMbps.toFixed(1)} Mbit/s.`}</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Storage</b>Grows with creates × bytes × retention. 30-day retention cuts it ~12×.</li>
          <li style={def('#f97316')}><b>Bandwidth</b>Grows with rate × bytes actually transferred. Double the response, double the bandwidth; storage does not move.</li>
          <li style={def('#64748b')}><b>Units</b>GB = 10⁹ bytes, GiB = 2³⁰; MB/s vs Mbit/s differ by 8. Keep bytes until the end.</li>
        </ul>
      </>
    ),
    stage: at(1, <StorageMovie />),
    takeaway: 'Storage follows retention; bandwidth follows rate × response size.',
  },
  {
    title: 'Provision for a named failure',
    body: (
      <>
        <p>{`A failure domain (a zone) can vanish at once. Ten instances split ${zoneLoss(10).zones.join('/')} run at ${pct(zoneLoss(10).healthy)}; losing the 4-instance zone puts the rest at ${pct(zoneLoss(10).afterLoss)}.`}</p>
        <Tex block>{String.raw`\text{survivors} \ge \frac{6000}{1000 \times 0.7} \approx 8.57 \Rightarrow 9`}</Tex>
        <p>{`Fourteen instances split ${zoneLoss(14).zones.join('/')} leave ${zoneLoss(14).survivors} survivors at ${pct(zoneLoss(14).afterLoss)}; thirteen (${zoneLoss(13).zones.join('/')}) leave 8 at ${pct(zoneLoss(13).afterLoss)}. Minimum: ${minInstances()}. The spare capacity in healthy mode is the cost of the promise, not waste.`}</p>
      </>
    ),
    stage: at(2, <ZoneMovie />),
    takeaway: 'Integer placement across zones, not division, gives the instance count.',
  },
  {
    title: 'Translate time into concurrency',
    body: (
      <>
        <p>Little's law relates averages in a stable system:</p>
        <Tex block>{String.raw`L = \lambda \cdot W`}</Tex>
        <p>{`At 6,000 req/s and 80 ms, ${fmt(littleInFlight(6000, 0.08))} requests are in flight. If a dependency slows to 800 ms at the same arrival rate, ${fmt(littleInFlight(6000, 0.8))} are in flight: ten times the sockets, memory and pool slots, even with idle CPUs.`}</p>
        <p>It does not say p99 concurrency equals rate × p99 latency, and it does not apply when arrivals exceed completions.</p>
      </>
    ),
    stage: at(3, <LittleMovie />),
    takeaway: 'Slow dependencies multiply concurrency, not CPU.',
  },
  {
    title: 'Transient overload: integrate the backlog',
    body: (
      <>
        <p>{`With 6,000 jobs/s arriving and 4,000/s completing for 90 s, the queue grows by ${fmt(backlogPeak(90))} jobs. Raising capacity to exactly 6,000/s stops growth but drains nothing; at 8,000/s the spare 2,000/s drains it in ${drainSeconds(90)} s. A 30 s startup gives a peak of only ${fmt(backlogPeak(30))}.`}</p>
        <p>Then validate the assumption that changes the design: the per-instance capacity must come from a load test with realistic cache misses, sizes and dependency latency.</p>
      </>
    ),
    stage: at(4, <BacklogMovie />),
    takeaway: 'Backlog = ∫(arrivals − completions) dt; draining needs spare capacity.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>100 M reads/day and 1 M writes/day: rates?</dt><dd>{`≈ ${perSecond(1e8).toFixed(0)} reads/s and ${perSecond(1e6).toFixed(2)} writes/s on average.`}</dd></dl>
        <dl className="lsn-qa"><dt>Annual storage for 1 M links/day at 500 B, 3 copies?</dt><dd>{`${b.logicalGB.toFixed(1)} GB logical, ${b.threeCopyGB.toFixed(1)} GB replicated, before overhead.`}</dd></dl>
        <dl className="lsn-qa"><dt>How many instances survive a zone loss at ≤70%?</dt><dd>{`${minInstances()} instances split 5/5/4 (9 survivors at ${pct(zoneLoss(14).afterLoss)}).`}</dd></dl>
        <dl className="lsn-qa"><dt>Latency goes from 80 to 800 ms. What changes?</dt><dd>{`In-flight requests go from ${littleInFlight(6000, 0.08)} to ${fmt(littleInFlight(6000, 0.8))}; pools and memory run out first.`}</dd></dl>
        <dl className="lsn-qa"><dt>Capacity lags demand by 90 s: backlog?</dt><dd>{`(6,000 − 4,000) × 90 = ${fmt(backlogPeak(90))} jobs; drains in ${drainSeconds(90)} s at 8,000/s.`}</dd></dl>
      </>
    ),
    stage: at(5, <BacklogMovie />),
    takeaway: 'Rates, bytes, failure reserve, concurrency, backlog.',
  },
];

export default function LcCapacityEstimation({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
