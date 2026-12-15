import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CacheMovie, IdemMovie, StormMovie } from '../three/learn/OpsPipelineScenes';
import { BACKOFF, DAY_ROWS, reruns, rowsAfterRuns, storm } from '../three/learn/OpsPipelineSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const S0 = storm(false), S1 = storm(true);
const nRerun = (c: Parameters<typeof reruns>[0]) => reruns(c).filter(Boolean).length;

const FLOW = ['Task graph', 'Idempotent', 'Retries', 'Cache + backfill', 'Triggers', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="pipeline orchestration flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'A pipeline is a graph of tasks',
    body: (
      <>
        <p className="lsn-definition"><b>Pipeline orchestration</b> schedules and runs multi-step data and ML workflows as a directed acyclic graph (DAG) of tasks, handling dependencies, retries, caching and monitoring, with tools such as Airflow, Prefect, Dagster or Kubeflow Pipelines.</p>
        <p><b>In plain words:</b> a pipeline is a list of jobs that run in the right order and can be safely re-run when one fails.</p>
        <p>An orchestrator (Airflow, Prefect, Dagster) runs a directed acyclic graph: extract → features → train → evaluate. It decides when each task may start, retries failures, records every run, and lets you rerun history.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Schedule</b>A cron expression or preset (<code>@daily</code>, <code>0 2 * * 1</code>), or an event such as a new file.</li>
          <li style={def('#7c3aed')}><b>Logical date</b>The period of data a run is about, not when it started. Rerun October 22 next month and it still processes October 22.</li>
        </ul>
      </>
    ),
    stage: at(0, <CacheMovie />),
    takeaway: 'Runs are tied to a logical date, so their meaning never depends on when they ran.',
  },
  {
    title: 'Idempotent tasks',
    body: (
      <>
        <p>{`An orchestrator will run the same task for the same date more than once: retries, manual reruns, backfills. With INSERT, three runs leave ${rowsAfterRuns(3, 'append').at(-1)} rows for a ${DAY_ROWS}-row day, and the model trains on triple-counted data. Overwriting the day’s partition leaves ${rowsAfterRuns(3, 'overwrite').at(-1)} every time.`}</p>
        <ol className="lsn-steps">
          <li>Write outputs to a location set by the logical date, and overwrite.</li>
          <li>Derive inputs from the logical date, never “the latest file”.</li>
          <li>Make side effects repeat-safe with an idempotency key.</li>
        </ol>
      </>
    ),
    stage: at(1, <IdemMovie />),
    takeaway: 'Running a task twice must give the same result as running it once.',
  },
  {
    title: 'Retries, backoff and jitter',
    body: (
      <>
        <p>Transient failures (timeouts, rate limits, reclaimed spot instances) succeed on a later try. Exponential backoff spaces the tries out:</p>
        <Tex block>{String.raw`\text{delay}_n = \min(d_{\max},\; d_0\cdot 2^{n})`}</Tex>
        <p>{`With d₀ = 30 s and a 300 s cap the waits are ${BACKOFF.join(', ')} s. But 200 tasks that failed together retry together: in the simulation the database admits 15 per second, so without jitter each wave of ${S0.peakAfterFirst} retries mostly fails again and ${S0.dead} tasks give up. With full jitter the peak is ${S1.peakAfterFirst} per second and all ${S1.ok} succeed.`}</p>
        <p>Do not retry deterministic failures: an evaluation below its AUC threshold fails identically four times and only delays the alert.</p>
      </>
    ),
    stage: at(2, <StormMovie />),
    takeaway: 'Backoff spaces retries out; jitter spreads them apart. Retry transient errors only.',
  },
  {
    title: 'Caching and backfills',
    body: (
      <>
        <p>{`Caching skips a task whose inputs did not change. A correct key covers code version, parameters and upstream data. Change the feature code and ${nRerun('feature code')} of 4 tasks rerun; change training parameters and only ${nRerun('train params')} rerun; new data reruns all ${nRerun('new data')}. Leave the code version out of the key and a bug fix silently reuses the stale result.`}</p>
        <p>A backfill is many ordinary runs for past logical dates. It is only correct if tasks are idempotent and read data by logical date; otherwise it writes 30 copies of today.</p>
      </>
    ),
    stage: at(3, <CacheMovie />),
    takeaway: 'Cache key = code + params + inputs; backfills need idempotent, date-driven tasks.',
  },
  {
    title: 'Triggering on data, choosing a tool',
    body: (
      <>
        <p>A 2am schedule assumes data arrives by 2am. If the export lands at 3am one night and 5am the next, a time trigger trains on partial data. Sensors and data-aware scheduling (Airflow assets, Dagster software-defined assets) start the run when the input exists.</p>
        <p>Airflow is the default for scheduled batch pipelines; Prefect for Python-native flows with dynamic logic; Dagster when you think in data assets; Kubeflow Pipelines when every step is a container on Kubernetes.</p>
      </>
    ),
    stage: at(4, <StormMovie />),
    takeaway: 'Trigger on data readiness when arrival times vary.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is the logical date?</dt><dd>The data period a run processes; it keeps reruns and backfills meaningful regardless of when they execute.</dd></dl>
        <dl className="lsn-qa"><dt>How do you make a task idempotent?</dt><dd>Overwrite a date-keyed output (or delete-then-insert in one transaction), read inputs by date, and key external side effects.</dd></dl>
        <dl className="lsn-qa"><dt>Why add jitter to backoff?</dt><dd>Tasks that failed together otherwise retry in synchronised waves and overload the recovering service again.</dd></dl>
        <dl className="lsn-qa"><dt>What goes into a cache key?</dt><dd>Code version, parameters and a fingerprint of the inputs; missing any one gives stale results.</dd></dl>
        <dl className="lsn-qa"><dt>Should a failed quality gate be retried?</dt><dd>No: it is deterministic. Fail fast and alert.</dd></dl>
      </>
    ),
    stage: at(5, <IdemMovie />),
    takeaway: 'Logical date, idempotency, backoff + jitter, cache keys, data triggers.',
  },
];

export default function PipelineOrchestration({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
