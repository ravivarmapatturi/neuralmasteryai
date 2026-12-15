import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { Sd2LatencyHistMovie, Sd2PopulationMovie, Sd2SamplingMovie } from '../three/learn/Sd2ObsScenes';
import { fleetP99, latencyStats, missAll, successRatio } from '../three/learn/Sd2ObsModel';
import { sd2Pct } from '../three/learn/Sd2Util';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const all = latencyStats(true), ok = latencyStats(false), F = fleetP99();

const FLOW = ['Action', 'Three signals', 'Histograms', 'Sampling', 'Incident', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="observability flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Start with an action and its population',
    body: (
      <>
        <p className="lsn-definition"><b>Observability</b> is the ability to understand a system's internal state from its outputs: <b>metrics</b> (numbers over time), <b>logs</b> (events) and <b>traces</b> (a request's path across services), tied to user-facing outcomes so problems can be detected and their causes found.</p>
        <p><b>In plain words:</b> collect numbers, notes and request trails so you can see what users actually experience.</p>
        <p>Observability is the ability to investigate behaviour from evidence. It starts by naming the user action (create an order) and the population of <b>eligible attempts</b>, including the ones that failed or arrived after the client gave up.</p>
        <p>{`Here 1,000 attempts: 980 good, 20 failed. True success rate ${sd2Pct(successRatio(true))}. Count only successful requests and the same system shows ${sd2Pct(successRatio(false))}: a measurement defect, not an improvement.`}</p>
        <Tex block>{String.raw`\text{success} = \frac{\text{good}}{\text{good} + \text{bad}} \ne \frac{\text{good}}{\text{good}}`}</Tex>
      </>
    ),
    stage: at(0, <Sd2PopulationMovie />),
    takeaway: 'The denominator is every eligible attempt, including the failures.',
  },
  {
    title: 'Metrics, logs and traces answer different questions',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Metrics</b>Counters, gauges and histograms over a population. Labels must be bounded (route template, outcome, region, version); raw user IDs or URLs explode cardinality, and hashing them does not help.</li>
          <li style={def('#7c3aed')}><b>Logs</b>Structured events for selected executions: operation, stage, outcome, version. Never tokens or secrets.</li>
          <li style={def('#c2410c')}><b>Traces</b>Spans linked across services, including queue wait and pool acquisition, where time often disappears.</li>
        </ul>
        <p>An error ratio in PromQL: <code>sum(rate(http_requests_total{'{'}outcome="bad"{'}'}[5m])) / sum(rate(http_requests_total[5m]))</code>.</p>
      </>
    ),
    stage: at(1, <Sd2PopulationMovie />),
    takeaway: 'Metrics measure populations; logs and traces explain selected executions.',
  },
  {
    title: 'Histograms keep the tail',
    body: (
      <>
        <p>{`Same 1,000 attempts: 900 at 10 ms, 80 at 200 ms and 20 timeouts at 1,000 ms. Mean ${all.mean} ms, p50 ${all.p50} ms, p99 ${all.p99} ms. Drop the failed attempts and the mean falls to ${ok.mean.toFixed(1)} ms and p99 to ${ok.p99} ms while users still waited.`}</p>
        <p>{`Aggregate correctly too: one instance has p99 ${F.a} ms on 1,000 requests, another ${F.b} ms on 100. Averaging the p99s gives ${F.averaged} ms; merging the histogram buckets first gives the real fleet p99 of ${F.merged} ms.`}</p>
      </>
    ),
    stage: at(2, <Sd2LatencyHistMovie />),
    takeaway: 'Merge histogram buckets, then compute quantiles; never average percentiles.',
  },
  {
    title: 'A missing error trace is weak evidence',
    body: (
      <>
        <p>{`Traces are usually sampled. With 1% head sampling, the chance that none of 20 failed requests is kept is (0.99)^20 = ${sd2Pct(missAll(0.01))}. At 10% it is ${sd2Pct(missAll(0.1))}. The stage simulates 2,000 incidents to confirm.`}</p>
        <p>Use unsampled outcome counters for population questions, and traces to explain a path. Also: correlation (a deploy at the same time as an error spike) is a hypothesis; test it with cohort comparison or a controlled rollback.</p>
      </>
    ),
    stage: at(3, <Sd2SamplingMovie />),
    takeaway: 'Count failures with metrics; sampled traces can easily miss all of them.',
  },
  {
    title: 'Keep telemetry honest during the incident',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Inject a known failure in a disposable path and check it appears in counters, logs and traces.</li>
          <li>Stop a collector: the dashboard must show <i>missing data</i>, not zero errors.</li>
          <li>Restart a process: counter resets must not become negative rates (apply <code>rate()</code> before <code>sum</code>).</li>
          <li>Bound log volume during error storms, and keep the counters that summarise dropped detail.</li>
        </ol>
      </>
    ),
    stage: at(4, <Sd2SamplingMovie />),
    takeaway: 'Validate telemetry with known outcomes; missing data is not zero failures.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Your availability dashboard shows 100% while users complain. Why might that be?</dt><dd>The denominator excludes failures (only successful requests, or requests that never reached the handler). Count eligible attempts at the edge.</dd></dl>
        <dl className="lsn-qa"><dt>Can you average per-instance p99s?</dt><dd>No. Merge histogram buckets across instances and then estimate the quantile; here averaging gives 405 ms against a real 800 ms.</dd></dl>
        <dl className="lsn-qa"><dt>Why not put user_id on a metric label?</dt><dd>Unbounded cardinality: one time series per user. Put it in logs or traces.</dd></dl>
        <dl className="lsn-qa"><dt>No error traces were found; were there no errors?</dt><dd>Not necessarily: at 1% sampling there is an 82% chance 20 failures leave no trace. Check unsampled counters.</dd></dl>
        <dl className="lsn-qa"><dt>Metrics vs logs vs traces in one line each?</dt><dd>Metrics: cheap population summaries. Logs: detailed events. Traces: causal path of one request across services.</dd></dl>
      </>
    ),
    stage: at(5, <Sd2LatencyHistMovie />),
    takeaway: 'Right population, right aggregation, and evidence that the telemetry itself works.',
  },
];

export default function LcObservability({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
