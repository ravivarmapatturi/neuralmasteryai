import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AvailMovie, BreakerMovie, FlakyMovie } from '../three/learn/OpsReliabilityScenes';
import { PATHS, breaker, downMinPerMonth, flakyTrial } from '../three/learn/OpsReliabilitySim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const N = flakyTrial('no timeout'), T = flakyTrial('1 s timeout'), R = flakyTrial('1 s timeout + 3 attempts');
const pc = (v: number) => `${(v * 100).toFixed(0)}%`;
const B0 = breaker(false), B1 = breaker(true);
const down = (i: number) => downMinPerMonth(PATHS[i].a).toFixed(0);

const FLOW = ['Weak chains', 'Timeouts', 'Retry storms', 'Breakers', 'Degrade', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="production reliability flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Reliable parts make unreliable systems',
    body: (
      <>
        <p className="lsn-definition"><b>Production reliability</b> keeps an ML service meeting its targets: service-level objectives (SLOs), redundancy, timeouts and retries, fallbacks to a simpler model, graceful degradation, monitoring and alerting, and incident response.</p>
        <p><b>In plain words:</b> a system made of many good parts can still break, so we plan for parts failing.</p>
        <p>A request that needs every dependency is only as available as their product; a redundant pair fails only if both fail:</p>
        <Tex block>{String.raw`A_{\text{serial}} = \prod_i A_i, \qquad A_{\text{redundant}} = 1-\prod_i (1-A_i)`}</Tex>
        <p>{`An API at 99.9% is down ${down(0)} minutes a month. Add a feature store, a model server (99.9% each) and an LLM provider (99.5%) and it is ${(PATHS[1].a * 100).toFixed(2)}%: ${down(1)} minutes. A fallback LLM provider brings it back to ${down(2)} minutes.`}</p>
      </>
    ),
    stage: at(0, <AvailMovie />),
    takeaway: 'Every serial dependency multiplies in; redundancy on the weakest link pays most.',
  },
  {
    title: 'Timeouts: never wait forever',
    body: (
      <>
        <p>{`Against a dependency where 18% of calls hang for 10 s: with no timeout, ${pc(N.success)} eventually succeed but the worst request takes ${Math.round(N.worst).toLocaleString('en-US')} ms and holds a worker all that time. A 1 s timeout caps the worst case at ${Math.round(T.worst)} ms but success drops to ${pc(T.success)}. A 1 s timeout with 3 jittered attempts gives ${pc(R.success)} success, worst case ${Math.round(R.worst).toLocaleString('en-US')} ms.`}</p>
        <p>Set timeouts from the latency budget: if the request must finish in 2 s and the model call is one of three steps, its timeout is well under 2 s. Many HTTP clients default to no timeout.</p>
      </>
    ),
    stage: at(1, <FlakyMovie />),
    takeaway: 'Timeout from the budget, cap attempts at ~3, back off with jitter.',
  },
  {
    title: 'Retry storms',
    body: (
      <>
        <p>Retries multiply load exactly when a dependency is struggling. Three layers each retrying 3 times turn one user request into 27 calls at the bottom. Rules:</p>
        <ol className="lsn-steps">
          <li>Retry at one layer only, usually the one closest to the failure.</li>
          <li>Use a retry budget (for example, retries ≤ 10% of requests).</li>
          <li>Retry only transient errors (timeouts, 503, 429 with Retry-After).</li>
          <li>Stop calling what is clearly broken: the circuit breaker.</li>
        </ol>
      </>
    ),
    stage: at(2, <FlakyMovie />),
    takeaway: 'Retries at every layer multiply; budget them.',
  },
  {
    title: 'Circuit breakers',
    body: (
      <>
        <p>A breaker is <b>closed</b> while calls succeed, <b>opens</b> after a run of failures and fails calls instantly, then after a cool-down lets one <b>half-open</b> trial through to decide.</p>
        <p>{`Here a dependency is down for 30 s at 10 calls/s and each failing call burns a 0.5 s timeout. Without a breaker ${B0.depCalls} calls hit it and callers waste ${B0.wastedS.toFixed(0)} s. With a breaker (5 failures, 5 s cool-down) only ${B1.depCalls} calls reach it, ${B1.fastFails} fail instantly, and only ${B1.wastedS.toFixed(0)} s are wasted, while the dependency gets room to recover.`}</p>
      </>
    ),
    stage: at(3, <BreakerMovie />),
    takeaway: 'Fail fast while a dependency is down; probe with one call to recover.',
  },
  {
    title: 'Degrade, shed, and recover',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Graceful degradation</b>Do less, not nothing: cached or popular recommendations, a smaller model, a rule-based score, a clear “try later”.</li>
          <li style={def('#d97706')}><b>Backpressure & load shedding</b>Bound queues; reject excess early with 429/503 so admitted requests stay fast; shed low-priority traffic first.</li>
          <li style={def('#2563eb')}><b>Idempotency & locks</b>Idempotency keys make retried writes safe; leases with fencing tokens stop two workers doing the same job.</li>
          <li style={def('#7c3aed')}><b>Rollback</b>Keep the previous model and config deployable in one step; rehearse it.</li>
        </ul>
      </>
    ),
    stage: at(4, <AvailMovie />),
    takeaway: 'Plan the fallback, bound the queue, make writes idempotent, rehearse rollback.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Four dependencies at 99.9, 99.9, 99.9 and 99.5%: availability?</dt><dd>Their product, about 99.2%, roughly 345 minutes down per month.</dd></dl>
        <dl className="lsn-qa"><dt>How do you pick a timeout?</dt><dd>From the end-to-end latency budget minus other steps, near the dependency’s high percentile, never infinite.</dd></dl>
        <dl className="lsn-qa"><dt>Why jitter?</dt><dd>Clients that failed together otherwise retry together and re-overload the service.</dd></dl>
        <dl className="lsn-qa"><dt>Explain a circuit breaker’s states.</dt><dd>Closed passes calls; open fails fast after a failure threshold; half-open sends one trial after a cool-down and closes on success.</dd></dl>
        <dl className="lsn-qa"><dt>LLM provider is down. What does the user see?</dt><dd>A degraded answer: fallback provider or smaller model, cached result, or a clear retry message, never a hung request.</dd></dl>
      </>
    ),
    stage: at(5, <BreakerMovie />),
    takeaway: 'Multiply availabilities, time out, retry carefully, break the circuit, degrade.',
  },
];

export default function ProductionReliability({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
