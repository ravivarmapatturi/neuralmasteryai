import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BudgetMovie, TailMovie } from '../three/learn/Sd1FoundationsScenes';
import { BacklogMovie, ZoneMovie } from '../three/learn/Sd1Kit';
import { burnRate, minInstances, perSecond, tailHit, zoneLoss } from '../three/learn/Sd1Sim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

const FLOW = ['Requirements', 'Units', 'Failure capacity', 'Latency path', 'SLO budget', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="foundations flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Requirements set the boundary',
    body: (
      <>
        <p className="lsn-definition"><b>System design</b> is the process of defining the architecture, components, data and interfaces of a software system to meet functional requirements and qualities such as scalability, latency, availability and cost.</p>
        <p><b>In plain words:</b> before building, write down what the system must do, how busy it gets, and how often it may fail.</p>
        <p>Every design starts from an actor and an action: a visitor follows a short link, an owner revokes one. From the action we separate two kinds of requirement. A <b>correctness invariant</b> must never be broken (a revoked link must not redirect after its deadline). A <b>statistical objective</b> is allowed to miss sometimes (99.9% of redirects succeed).</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Invariant</b>A rule about every single outcome. One violation is a bug.</li>
          <li style={def('#c2410c')}><b>Objective</b>A rate over a population. "99.9% successful" means nothing until you say: of which requests, measured where, over what window.</li>
        </ul>
        <p>The stage shows why the population matters: a user request that fans out to many backend calls sees the backends' rare failures far more often than any one backend does.</p>
      </>
    ),
    stage: at(0, <TailMovie />),
    takeaway: 'Name the actor, the action and the population before quoting any percentage.',
  },
  {
    title: 'Traffic and storage need units',
    body: (
      <>
        <p>{`Capacity estimation turns daily activity into rates. 100 million redirects a day is ${perSecond(1e8).toFixed(0)} redirects/s on average; one million creates a day is ${perSecond(1e6).toFixed(2)} writes/s. The read path and the write path are two different problems.`}</p>
        <Tex block>{String.raw`\text{rate} = \frac{\text{events per day}}{86{,}400\ \text{s}}`}</Tex>
        <p>An average says nothing about the peak, so the design is sized for a named peak (6,000 redirects/s here) and for a named failure. The stage spreads instances over three zones and removes the biggest zone.</p>
      </>
    ),
    stage: at(1, <ZoneMovie />),
    takeaway: 'Every number carries units and an assumption; size for the peak, not the average.',
  },
  {
    title: 'Capacity must survive the failure you promise',
    body: (
      <>
        <p>{`Ten instances of 1,000 req/s split ${zoneLoss(10).zones.join('/')} are ${pct(zoneLoss(10).healthy)} busy when healthy. Lose the four-instance zone and the ${zoneLoss(10).survivors} survivors run at ${pct(zoneLoss(10).afterLoss)}: no room for any burst.`}</p>
        <p>{`With a 70% ceiling after failure the smallest count is ${minInstances()} (split ${zoneLoss(14).zones.join('/')}, ${zoneLoss(14).survivors} survivors at ${pct(zoneLoss(14).afterLoss)}). Thirteen is not enough: losing a five-instance zone leaves 8 at ${pct(zoneLoss(13).afterLoss)}. Integer placement decides the answer.`}</p>
        <p>When capacity is short for a while, work piles up. The second stage integrates arrivals minus completions while new instances start.</p>
      </>
    ),
    stage: at(2, <BacklogMovie />),
    takeaway: 'Provision so the survivors of the named failure stay under the target utilisation.',
  },
  {
    title: 'Latency is a distribution along a path',
    body: (
      <>
        <p>A deadline covers waiting, retries and useful work along the whole path. Sequential calls add; parallel calls finish when the slowest one does. If a request needs n parallel calls and each is slow with probability p:</p>
        <Tex block>{String.raw`P(\text{request is slow}) = 1 - (1-p)^{n}`}</Tex>
        <p>{`With p = 1% (each backend's own p99) and n = 100 that is ${pct(tailHit(0.01, 100))}: the backend's tail becomes the user's median. Even at p = 0.1% it is ${pct(tailHit(0.001, 100))}.`}</p>
      </>
    ),
    stage: at(3, <TailMovie />),
    takeaway: 'Fan-out turns a backend p99 into a common user experience.',
  },
  {
    title: 'SLOs turn reliability into a budget',
    body: (
      <>
        <p>A 99.9% objective allows 0.1% of requests in the window to fail: that allowance is the <b>error budget</b>. The <b>burn rate</b> is how fast you spend it:</p>
        <Tex block>{String.raw`\text{burn} = \frac{\text{observed failure rate}}{1 - \text{SLO}}`}</Tex>
        <p>{`A 2% failure rate against 99.9% burns at ${burnRate(0.02, 0.999).toFixed(0)}×, so a 30-day budget is gone in ${(30 / burnRate(0.02, 0.999)).toFixed(1)} days. Alert on burn rate, not on single errors.`}</p>
        <p>Finally, design reviews follow the user action end to end: a correct durable revocation does not by itself clear an old cache entry. The next lesson walks that trace.</p>
      </>
    ),
    stage: at(4, <BudgetMovie />),
    takeaway: 'Burn rate 20× means a month of budget is gone in 1.5 days.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Turn 100 million requests a day into a rate.</dt><dd>{`100,000,000 / 86,400 ≈ ${perSecond(1e8).toFixed(0)} per second on average; then pick and justify a peak multiplier.`}</dd></dl>
        <dl className="lsn-qa"><dt>Ten instances at 60% across three zones: safe?</dt><dd>No. Losing the 4-instance zone leaves 6 at 100%. With a 70% post-failure target you need 14 (5/5/4).</dd></dl>
        <dl className="lsn-qa"><dt>Why does a backend's p99 matter so much?</dt><dd>{`A request touching 100 backends hits at least one slow call ${pct(tailHit(0.01, 100))} of the time.`}</dd></dl>
        <dl className="lsn-qa"><dt>What is a 20× burn rate on a 99.9% SLO?</dt><dd>2% of requests failing; the 30-day error budget lasts 1.5 days.</dd></dl>
        <dl className="lsn-qa"><dt>Invariant vs objective?</dt><dd>An invariant must hold for every outcome (revoked links never redirect after the deadline); an objective is a rate over a defined population.</dd></dl>
      </>
    ),
    stage: at(5, <ZoneMovie />),
    takeaway: 'Units, failure reserve, tail amplification, burn rate.',
  },
];

export default function LcFoundations({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
