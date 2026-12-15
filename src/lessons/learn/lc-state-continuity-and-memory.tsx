import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { COMPACT, CompactMovie, CRASH, CrashMovie, NEXT, ResumeMovie } from '../three/learn/StateContinuityScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [raw, p1, p2] = COMPACT.totals;

const FLOW = ['Amnesia', 'State file', 'Compaction', 'Atomic writes', 'Rollback', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="state continuity and memory flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Agents wake up with amnesia',
    body: (
      <>
        <p className="lsn-definition"><b>State continuity</b> is an agent's ability to keep working coherently across long tasks and sessions. <b>Memory compaction</b> keeps the context within budget by summarizing older history into compact notes while preserving the facts and decisions still needed.</p>
        <p><b>In plain words:</b> the helper forgets everything between sessions, so we write its progress down in files it can read again.</p>
        <p>A real engineering task takes 15 to 40 tool calls over hours. If the process crashes, restarts or compacts its context, a naive agent starts with total amnesia: it re-inspects files it edited, redoes finished modules, or reverts its own work.</p>
        <ul className="lsn-defs">
          <li style={def('#dc2626')}><b>Semantic amnesia and compaction drift</b>Summaries lose details and drift further with each re-summary.</li>
          <li style={def('#f59e0b')}><b>Crash fragility</b>Preemption, evictions and timeouts kill processes mid-task.</li>
        </ul>
        <p>The fix: treat the filesystem as the ground truth, with externalized state files, plus disciplined compaction of the conversation.</p>
      </>
    ),
    stage: at(0, <ResumeMovie />),
    takeaway: 'Durable task state lives on disk, not in the context window.',
  },
  {
    title: 'feature_list.json: state outside the model',
    body: (
      <>
        <p>Anthropic's long-running agent work keeps a structured checklist in the repo: each item has an <code>id</code>, a <code>status</code> (passed, in_progress, pending), the <code>tests</code> that prove it, and a <code>last_pass_hash</code>.</p>
        <p>{`A fresh session reads the file and resumes at the first item not passed: here ${NEXT}. No summary can hallucinate progress, because "passed" is backed by a test.`}</p>
        <p>A summariser, by contrast, turns an intent to fix into "fixed", turns an exact traceback into "we fixed an index error", and over 50 turns summarises its own summaries until the user's constraints are gone.</p>
      </>
    ),
    stage: at(1, <ResumeMovie />),
    takeaway: 'Status backed by tests, in a file the next session reads first.',
  },
  {
    title: 'Two-pass compaction',
    body: (
      <>
        <p>The conversation still needs to fit. The page's compactor works in two deterministic passes against a budget:</p>
        <ol className="lsn-steps">
          <li>Replace tool traces older than the last two turns with a one-line marker that keeps the key fact (FAILED test_3, AttributeError).</li>
          <li>If still over budget, shorten long recent tool traces too.</li>
        </ol>
        <p>{`Running the page's six-turn history (tokens estimated as chars/4): ${raw} → ${p1} after pass 1 → ${p2} after pass 2, under the 150 budget. The page quotes 551 for the raw history; this exact replay measures ${raw}. The system prompt, user request and agent decisions are never touched.`}</p>
      </>
    ),
    stage: at(2, <CompactMovie />),
    takeaway: `${raw} → ${p1} → ${p2} tokens: prune old traces first, then recent ones.`,
  },
  {
    title: 'Atomic writes',
    body: (
      <>
        <p>An agent killed while overwriting <code>feature_list.json</code> leaves truncated JSON, and the next session cannot even parse its own state. Write a temp file in the same directory, <code>fsync</code>, then <code>os.replace</code>: a POSIX rename swaps the whole file at once.</p>
        <p>{`Stage: ${CRASH.direct.n} crashes at a random byte during the update. Direct overwrite: ${CRASH.direct.corrupt} unparseable files. Temp + rename: ${CRASH.atomic.corrupt} unparseable; ${CRASH.atomic.old} keep the previous state and ${CRASH.atomic.fresh} have the new one.`}</p>
      </>
    ),
    stage: at(3, <CrashMovie />),
    takeaway: 'Temp file + fsync + rename: the state file is always old or new, never broken.',
  },
  {
    title: 'Git worktrees and rollback',
    body: (
      <>
        <p>Each checklist item runs in its own <b>git worktree</b> on its own branch. If tests pass: commit, fast-forward merge, remove the worktree. If the agent fails or loops: <code>git worktree remove --force</code> and delete the branch.</p>
        <p>Failed experiments leave nothing in the main tree, and reset is one removal rather than a git reconciliation.</p>
      </>
    ),
    stage: at(4, <ResumeMovie />),
    takeaway: 'One worktree per task: merge on green, delete on failure.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>History is compacted by 70%. What stops repeated work?</dt><dd>An externalized, structured state file marking completed tasks with their tests, not a model summary.</dd></dl>
        <dl className="lsn-qa"><dt>Why are LLM summaries risky as memory?</dt><dd>They report intended fixes as done, lose exact errors, and drift when summaries are summarised.</dd></dl>
        <dl className="lsn-qa"><dt>How do you write state crash-safely?</dt><dd>Temp file in the same directory, flush and fsync, then atomic rename over the target.</dd></dl>
        <dl className="lsn-qa"><dt>What does pass 1 of the compactor keep?</dt><dd>Everything except old tool traces, which become markers holding the key fact.</dd></dl>
        <dl className="lsn-qa"><dt>Why one worktree per task?</dt><dd>Isolation: a failed attempt is deleted without touching the main tree.</dd></dl>
      </>
    ),
    stage: at(5, <CrashMovie />),
    takeaway: 'State on disk, atomic writes, deterministic compaction, isolated worktrees.',
  },
];

export default function StateContinuity({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
