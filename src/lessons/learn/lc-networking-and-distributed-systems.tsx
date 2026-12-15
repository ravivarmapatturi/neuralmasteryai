import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BalanceMovie, PhaseMovie, QuorumMovie, StragglerMovie } from '../three/learn/CsxNetScenes';
import { balance, requestPhases, syncStep } from '../three/learn/CsxNetSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const fc = requestPhases('fibre', false), fw = requestPhases('fibre', true);
const sc = requestPhases('satellite', false), sw = requestPhases('satellite', true);
const rr = balance('round-robin'), lc = balance('least-connections');
const ok = syncStep(false), bad = syncStep(true);
const ms = (v: number) => `${Math.round(v)} ms`;

const FLOW = ['HTTP', 'TCP & latency', 'DNS', 'Load balancing', 'CAP & quorum', 'Stragglers', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="networking and distributed systems flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'HTTP is a request and a response',
    body: (
      <>
        <p className="lsn-definition">A <b>distributed system</b> is a set of computers that coordinate over a network to act as one service. Its core problems are network latency (round trips), partial failure, and agreeing on shared state, often by <b>majority quorums</b>.</p>
        <p><b>In plain words:</b> every request crosses a network that is slow and can fail, so systems spread work across machines, agree by majority vote, and wait only as long as the slowest machine they depend on.</p>
        <p>A client sends a method, URL, headers and an optional body; the server answers with a status code, headers and a body. Every LLM API call is a POST like this. 2xx is success, 4xx is the client's fault (429 means rate limited, which every LLM integration must handle), 5xx is the server's.</p>
        <p>{`Before that exchange can start, the client resolves the name (DNS), opens a TCP connection and negotiates TLS. On a 20 ms round trip, a cold request takes ${ms(fc.total)} and a warm one on a kept-alive connection ${ms(fw.total)}.`}</p>
      </>
    ),
    stage: at(0, <PhaseMovie />),
    takeaway: 'A cold request pays for lookups and handshakes before any data moves.',
  },
  {
    title: 'TCP, UDP, latency and bandwidth',
    body: (
      <>
        <p>TCP guarantees delivery and order by retransmitting and reordering; HTTP and almost every API call run on it. UDP drops both guarantees for lower overhead (live audio and video).</p>
        <p>{`Latency is round-trip time; bandwidth is data per second. Switch to the satellite link: 10x the bandwidth, so the 50 KB body drops from ${ms(fc.phases[4].ms)} to ${ms(sc.phases[4].ms)}, yet the cold request takes ${ms(sc.total)} and even a warm one ${ms(sw.total)}, because every round trip costs 600 ms.`}</p>
        <Tex block>{String.raw`t \approx k \cdot \text{RTT} + t_{\text{server}} + \frac{\text{size}}{\text{bandwidth}}`}</Tex>
        <p>The same split explains TTFT (latency-bound) versus tokens per second (throughput-bound) in LLM serving.</p>
      </>
    ),
    stage: at(1, <PhaseMovie />),
    takeaway: 'Many small requests are latency-bound; more bandwidth does not help them.',
  },
  {
    title: 'DNS: the invisible first hop',
    body: (
      <>
        <p>DNS turns api.example.com into an IP address before a connection can open. It is invisible until it is slow (an extra round trip on every cold request) or stale (a cached record still pointing at a retired server).</p>
        <ul className="lsn-defs">
          <li style={def('#a855f7')}><b>TTL</b>How long resolvers may cache a record; short TTLs make failover faster and lookups more frequent.</li>
          <li style={def('#3b82f6')}><b>Connection reuse</b>Keep-alive and pooling skip DNS, TCP and TLS on later calls.</li>
        </ul>
      </>
    ),
    stage: at(2, <PhaseMovie />),
    takeaway: 'Reuse connections so lookups and handshakes are paid once.',
  },
  {
    title: 'Load balancing for uneven requests',
    body: (
      <>
        <p>Round-robin cycles through backends and works when requests cost about the same. LLM completions do not: a long answer holds a GPU for much longer than a short one.</p>
        <p>{`In the movie, ten requests arrive 10 ms apart, three of them long. Round-robin queues a long request behind another long one: worst latency ${rr.maxLatency} ms, mean ${rr.meanLatency.toFixed(1)} ms, ${rr.totalWait} ms spent queued. Least-connections sends each request to the backend with the fewest active ones: worst ${lc.maxLatency} ms, mean ${lc.meanLatency.toFixed(1)} ms, ${lc.totalWait} ms queued.`}</p>
        <p>Consistent hashing is the third option: the same key (a user, a prompt prefix) goes to the same backend so its warm cache keeps being reused.</p>
      </>
    ),
    stage: at(3, <BalanceMovie />),
    takeaway: 'Variable request cost favours least-connections; cache affinity favours hashing.',
  },
  {
    title: 'CAP and majority consensus',
    body: (
      <>
        <p>Networks do partition, so during a partition a data system chooses consistency (refuse writes it cannot replicate safely) or availability (answer anyway and reconcile later).</p>
        <p>Raft makes the consistent choice by requiring a majority to store a value before it counts as committed. With five replicas a majority is three, and two disjoint groups cannot both have three, so two sides can never commit conflicting values. The minority side is unavailable for writes until the partition heals.</p>
        <Tex block>{String.raw`q = \left\lfloor n/2 \right\rfloor + 1 = 3 \quad (n = 5)`}</Tex>
      </>
    ),
    stage: at(4, <QuorumMovie />),
    takeaway: 'Majority commit: safe on the big side, unavailable on the small side.',
  },
  {
    title: 'Why distributed training is hard: stragglers',
    body: (
      <>
        <p>{`In synchronous data parallelism every worker finishes a step before any starts the next, so the step time is the slowest worker. Healthy workers take 97 to 105 ms and the step is ${ok.step} ms. One flaky GPU at 310 ms makes the step ${bad.step} ms and leaves ${(bad.idle * 100).toFixed(1)}% of all GPU time idle, waiting.`}</p>
        <Tex block>{String.raw`t_{\text{step}} = \max_i t_i`}</Tex>
        <p>Add partial failure (one of a thousand workers dies) and partitions (both sides think the other crashed) and "did the job succeed" stops being yes or no.</p>
      </>
    ),
    stage: at(5, <StragglerMovie />),
    takeaway: 'Synchronous systems run at the speed of their slowest member.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>A client times out. Did the server do the work?</dt><dd>Unknown: it may have committed and lost the reply. Retry with an idempotency key and make the operation state queryable.</dd></dl>
        <dl className="lsn-qa"><dt>Why does a fat satellite link still feel slow?</dt><dd>{`Each round trip is 600 ms; a cold request needs four, ${ms(sc.total)} total, while the body is ${ms(sc.phases[4].ms)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Round-robin or least-connections for LLM serving?</dt><dd>{`Least-connections, because cost varies: worst latency ${lc.maxLatency} vs ${rr.maxLatency} ms here.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why does Raft need a majority?</dt><dd>Any two majorities overlap, so two partitions cannot both commit different values.</dd></dl>
        <dl className="lsn-qa"><dt>Why bound retries?</dt><dd>Unbounded retries amplify load on a struggling service; use attempts limits, backoff and jitter.</dd></dl>
      </>
    ),
    stage: at(6, <QuorumMovie />),
    takeaway: 'Count round trips, route by load, commit by majority, plan for partial failure.',
  },
];

export default function LcNetworkingAndDistributedSystems({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
