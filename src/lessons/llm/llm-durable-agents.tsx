import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Durable3D from '../three/llm/Durable3D';
import { AMOUNT, BackoffMovie, CrashMovie, HistoryMovie, OUT, STEPS as WF, backoff } from '../three/llm/DurableScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const hrs = (s: number) => (s / 3600).toFixed(2);
const b2 = backoff(2), b6 = backoff(6);

const FLOW = ['Crash', 'Naive restart', 'Event log', 'Double pay', 'Backoff', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="durable agents flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'A long agent run meets a crash',
    body: (
      <>
        <p className="lsn-definition">A <b>durable agent</b> is an agent whose execution is checkpointed by a workflow engine, so a long-running task survives crashes, restarts and waits: completed steps are recorded and not re-run, and the agent resumes from the last saved state.</p>
        <p><b>In plain words:</b> we write down every finished step so that after a crash the agent picks up where it stopped instead of doing (and paying for) everything again.</p>
        <p>A refund agent handles one ticket in {WF.length} steps: {WF.map((s, i) => `${i + 1}. ${s.name}`).join(', ')}. Step 3 waits for a person, often for an hour or more. Long runs like this <i>will</i> see crashes: deploys, out-of-memory kills, lost machines.</p>
        <p>Our crash is the nasty kind. During step 4, the payment provider pays the ${AMOUNT} refund, and then the worker dies before it can save "step 4 done".</p>
        <ul className="lsn-defs">
          <li style={def('#e11d48')}><b>Side effect</b>An action that changes the outside world: paying, emailing, writing a record. Running it twice does it twice.</li>
          <li style={def('#0ea5e9')}><b>Workflow</b>The ordered list of steps plus the code that decides what runs next.</li>
          <li style={def('#6366f1')}><b>Activity</b>One step that talks to the outside world (an API, a model, a person).</li>
        </ul>
      </>
    ),
    stage: at(0, <Durable3D />),
    extra: { label: 'Crash and restart', node: <CrashMovie start="restart" /> },
    takeaway: 'Long agent runs crash; the question is what happens to work already done.',
  },
  {
    title: 'Naive restart repeats everything',
    body: (
      <>
        <p>The simple fix, "run it again from the start", redoes every step. Play it: the customer is refunded <b>{OUT.restart.refunds} times (${OUT.restart.refunded})</b>, the manager is asked to approve {OUT.restart.humanAsks} times, the policy LLM is called {OUT.restart.llmCalls} times, and the ticket takes {hrs(OUT.restart.seconds)} hours instead of about 1.</p>
        <p>Read-only steps are harmless to repeat. Side effects and human steps are not.</p>
      </>
    ),
    stage: at(1, <CrashMovie start="restart" />),
    takeaway: 'Restarting from scratch repeats side effects and wastes human time.',
  },
  {
    title: 'Durable execution: an event log you replay',
    body: (
      <>
        <p>A <b>durable workflow engine</b> (Temporal, Restate, AWS Step Functions, LangGraph checkpoints) writes every completed step's result to an append-only <b>event history</b> in a database. When a new worker takes over, it re-runs the workflow code, but for every step already in the history it <b>replays</b> the saved result instead of calling the outside world.</p>
        <p>This only works if the workflow code is <b>deterministic</b>: same history in, same decisions out. Anything random or time-dependent, including LLM calls, must be an activity whose result is recorded, never called directly from the workflow logic.</p>
        <p>Drag through the history: steps 1–3 come back from the log, so the manager is asked {OUT.replay.humanAsks} time and the LLM is called {OUT.replay.llmCalls} time.</p>
      </>
    ),
    stage: at(2, <HistoryMovie />),
    takeaway: 'Record each step\'s result; on recovery, replay results instead of redoing work.',
  },
  {
    title: 'Replay alone still double-pays',
    body: (
      <>
        <p>Switch to "replay, no key". Steps 1–3 are skipped, but step 4 never reached the log, so the new worker must run it again. The provider has no way to know it is a repeat: <b>{OUT.replay.refunds} refunds, ${OUT.replay.refunded}</b>.</p>
        <p>The fix is an <b>idempotency key</b>: a unique ID for this step of this workflow, sent with the request. The provider stores it, and a second request with the same key returns the first result instead of paying again. Switch to "replay + idempotency key": {OUT.key.refunds} refund, ${OUT.key.refunded}, and the log records "duplicate ignored".</p>
        <p>Durable engines guarantee each activity runs <b>at least once</b>; idempotency is what turns that into "the effect happens once".</p>
      </>
    ),
    stage: at(3, <CrashMovie start="replay+key" />),
    takeaway: 'Replay skips finished steps; idempotency keys make the unfinished one safe to retry.',
  },
  {
    title: 'Retries with backoff, and timeouts',
    body: (
      <>
        <p>Not every failure is a crash. The email API times out now and then. Each activity gets a <b>timeout</b> and a <b>retry policy</b>: wait 1 s, then 2 s, then 4 s, doubling up to a cap.</p>
        <p>With 2 failures the email goes out on attempt {b2.attempts.length} after {b2.total} s of waiting. With 6 failures the policy gives up after {b6.attempts.length} attempts ({b6.total} s), and the workflow should escalate to a person rather than loop forever. Backoff spreads retries out so a struggling service can recover.</p>
      </>
    ),
    stage: at(4, <BackoffMovie />),
    takeaway: 'Timeouts detect failure, backoff paces retries, a maximum stops them.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>Why do long-running agents need durable execution?</dt>
        <dd>They outlive processes: human waits, retries and deploys mean crashes mid-run. Without a log, recovery means a restart that repeats side effects ({OUT.restart.refunds} refunds and {OUT.restart.humanAsks} approval requests here).</dd>
        <dt>How does replay work, and what does it require?</dt>
        <dd>Completed activity results are stored in an event history; a new worker re-executes workflow code and substitutes recorded results. The workflow code must be deterministic, so LLM calls, clocks and randomness live in recorded activities.</dd>
        <dt>Replay exists, so why still use idempotency keys?</dt>
        <dd>A step can succeed externally but crash before it is logged, so it is retried. The key lets the provider de-duplicate: {OUT.key.refunds} refund instead of {OUT.replay.refunds}.</dd>
        <dt>Where do human approvals fit?</dt>
        <dd>As a durable wait: the workflow sleeps on a signal (approve or reject) for hours or days without holding a process, and the approval is recorded so it is never asked twice.</dd>
      </dl>
    ),
    stage: at(5, <CrashMovie start="replay+key" />),
    takeaway: 'Event history + deterministic replay + idempotent activities + retries = crash-proof agents.',
  },
];

export default function DurableAgents({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
