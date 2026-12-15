import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BucketMovie } from '../three/learn/Sd1Kit';
import { SprayMovie, perGateway } from '../three/learn/Sd1RateLimiterScenes';
import { BOUNDARY_TIMES, fixedWindow, sprayAdmitted, tokenBucket } from '../three/learn/Sd1Sim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const okCount = (d: { ok: boolean }[]) => d.filter((x) => x.ok).length;

const FLOW = ['Requirements', 'Algorithm', 'Gateway', 'Failure policy', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="rate limiter flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Requirements and estimates',
    body: (
      <>
        <p className="lsn-definition">A <b>rate limiter</b> caps how many requests a client may make in a time window to protect a service from overload and abuse, using algorithms such as token bucket, leaky bucket or sliding window; a <b>distributed</b> rate limiter shares counters across servers, often in Redis.</p>
        <p><b>In plain words:</b> count how many requests each user sends and turn away the extra ones before they overload the system.</p>
        <p>A gateway fleet sees 100,000 req/s across 100,000 active tenants. Each tenant may sustain 2 req/s with a burst of 5. Per-tenant limits protect fairness; an aggregate limit must still protect the backends.</p>
        <p>{`At 64 bytes of bucket state per key, 100,000 keys need ${(100000 * 64) / 1e6} MB. State is small; update rate and hot-key contention dominate.`}</p>
        <p>{`The classic mistake: give every gateway its own 2/s bucket. In the stage one tenant spreads 100 requests over 10 gateways; local buckets admit ${sprayAdmitted(10, false)} (${perGateway()[0]} per gateway), one owner admits ${sprayAdmitted(10, true)}.`}</p>
      </>
    ),
    stage: at(0, <SprayMovie />),
    takeaway: 'N independent buckets = N× the quota. One authority must own the key.',
  },
  {
    title: 'Algorithm and atomicity',
    body: (
      <>
        <p>Store two fields per key: token balance and last refill time. On each attempt, atomically:</p>
        <Tex block>{String.raw`\text{tokens} \leftarrow \min\big(5,\ \text{tokens} + 2\,(t - t_{\text{last}})\big);\quad \text{admit iff tokens} \ge 1`}</Tex>
        <p>{`Refill and spend must be one operation at the owner (a Lua script or transaction); read-then-write lets two gateways spend the same token. Around a window boundary a fixed window of 5/s admits ${okCount(fixedWindow(BOUNDARY_TIMES))} of 10 requests in 0.18 s; the token bucket admits ${okCount(tokenBucket(BOUNDARY_TIMES))}.`}</p>
        <ul className="lsn-defs">
          <li style={def('#f97316')}><b>Fixed window</b>Cheapest, but doubles at the boundary.</li>
          <li style={def('#2563eb')}><b>Sliding log / counter</b>Precise or approximate windows, more memory or update cost.</li>
          <li style={def('#16a34a')}><b>Token bucket</b>States burst and sustained rate directly.</li>
        </ul>
      </>
    ),
    stage: at(1, <BucketMovie />),
    takeaway: 'Atomic refill+spend at one owner; use the server\'s monotonic clock.',
  },
  {
    title: 'Gateway and ownership path',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Authenticate first, then build the key from tenant, route class and policy version.</li>
          <li>Ask the shard that owns the key; forward only admitted requests.</li>
          <li>Return HTTP 429 with retry information for a real quota denial; a limiter timeout is a different outcome.</li>
        </ol>
        <p>Keys are partitioned across limiter shards; a hot key stays on one shard unless you split its quota. Leasing tokens locally cuts store calls but strands unused tokens and can overshoot on failover. Policy changes need a version so old gateways stop applying the old capacity.</p>
      </>
    ),
    stage: at(2, <SprayMovie />),
    takeaway: 'Partition by key; version the policy; 429 only for real denials.',
  },
  {
    title: 'Failure policy and abuse resistance',
    body: (
      <>
        <p>When the limiter store is down, choose per operation: <b>fail open</b> for cheap cached reads, <b>fail closed</b> for logins and costly irreversible actions, or a bounded local fallback whose overshoot you have counted.</p>
        <p>A rate limiter is not a full overload controller: a 2 s request holds 100× the concurrency of a 20 ms request at the same rate. Pair it with concurrency limits, payload limits and bounded queues. Do not use tenant ID as an unbounded metric label.</p>
      </>
    ),
    stage: at(3, <BucketMovie />),
    takeaway: 'Fail open or closed by the cost of a wrong admit.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why not a bucket per gateway?</dt><dd>{`Each gateway grants its own burst: ${sprayAdmitted(10, false)} admitted vs ${sprayAdmitted(10, true)} with one owner in this run.`}</dd></dl>
        <dl className="lsn-qa"><dt>Token bucket state?</dt><dd>Balance and last-refill time per key, updated atomically.</dd></dl>
        <dl className="lsn-qa"><dt>Fixed window weakness?</dt><dd>{`Bursts straddle the boundary: ${okCount(fixedWindow(BOUNDARY_TIMES))} of 10 in 0.18 s with a 5/s limit.`}</dd></dl>
        <dl className="lsn-qa"><dt>Redis is down. Admit or reject?</dt><dd>Depends on the operation: open for cheap reads, closed for logins and payments, or a bounded local fallback.</dd></dl>
        <dl className="lsn-qa"><dt>How big is the state for 100k tenants?</dt><dd>About 6.4 MB at 64 B per key before overhead; throughput and hot keys are the real limits.</dd></dl>
      </>
    ),
    stage: at(4, <SprayMovie />),
    takeaway: 'Ownership, atomicity, failure policy.',
  },
];

export default function LcRateLimiter({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
