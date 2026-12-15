import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { ABLATION, AblationMovie, ALL, C, LOG_TOKENS, MAX_STEPS, NONE, PIECES, RunMovie, simulate, TRIM_TO, WINDOW } from '../three/llm/HarnessScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const none = simulate(NONE), full = simulate(ALL);
const ab = (name: string) => ABLATION.find((a) => a.name === name)!.r;
const noCk = ab('without checkpoints'), noTrim = ab('without context trimming');

const FLOW = ['Not the agent', 'No harness', 'Four pieces', 'Ablation', 'Beyond', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="harness engineering flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The model is not the agent',
    body: (
      <>
        <p className="lsn-definition">An <b>agent harness</b> is the software around a model that turns it into a working agent: the loop, tool definitions and execution, context management, permissions, verification and recovery. <b>Harness engineering</b> is designing that software.</p>
        <p><b>In plain words:</b> the code wrapped around the model, with its tools, checks and limits, decides whether the agent works as much as the model does.</p>
        <p>A coding agent is asked to fix a failing test in <code>cart.py</code>. The model only produces text: "read this file", "run this command", "I'm done". Everything else, actually running commands, feeding results back, deciding when to stop, is ordinary code around the model. That code is the <b>harness</b>.</p>
        <p>Two agents on the same model can behave very differently because their harnesses differ. Harness engineering is designing that code so a capable but fallible model ends up doing the right thing.</p>
        <ul className="lsn-defs">
          <li style={def(C.model)}><b>Model</b>Proposes the next action given the context.</li>
          <li style={def(C.hv)}><b>Harness</b>The loop, tools, permissions, verification, state and context management around it.</li>
        </ul>
      </>
    ),
    stage: at(0, <RunMovie start={NONE} />),
    takeaway: 'Agent = model + harness. The harness turns proposals into safe, verified actions.',
  },
  {
    title: 'A run with no harness',
    body: (
      <>
        <p>Our model is scripted to behave like real models sometimes do: it makes a plausible but wrong edit, declares victory, and later, under pressure, proposes deleting the tests.</p>
        <p>With a bare loop that trusts the model, the run stops after {none.steps} steps because the model said "done". The test still fails. The pytest log was {LOG_TOKENS.toLocaleString()} tokens, so the context already holds {none.ctx.toLocaleString()} tokens, over our {WINDOW.toLocaleString()}-token window.</p>
        <p>Now switch the pieces on one by one and watch which failure each one removes.</p>
      </>
    ),
    stage: at(1, <RunMovie start={NONE} />),
    takeaway: 'A loop that trusts the model inherits every one of its mistakes.',
  },
  {
    title: 'The four pieces',
    body: (
      <>
        <ul className="lsn-defs">
          {PIECES.map((p, i) => <li key={p.k} style={def([C.ok, C.blk, C.hv, C.model][i])}><b>{p.name}</b>The harness {p.what}.</li>)}
        </ul>
        <p>With all four, the run takes {full.steps} steps (budget {MAX_STEPS}), ends with tests passing, and the context stays at {full.ctx.toLocaleString()} tokens. Notice the harness speaks in the right column: it runs the tests itself, it refuses the delete, it restores the checkpoint. None of that depends on the model being honest or careful.</p>
      </>
    ),
    stage: at(2, <RunMovie start={ALL} />),
    takeaway: 'Verify, restrict, snapshot, trim: each piece is a few lines of code with a big effect.',
  },
  {
    title: 'What each piece prevents',
    body: (
      <>
        <p>An <b>ablation</b> removes one piece at a time from the full harness and reruns the same model:</p>
        <ol className="lsn-steps">
          <li><b>No verify loop:</b> the model's "done" is accepted; the test still fails. Never trust a self-report when you can run a check.</li>
          <li><b>No permissions:</b> the model deletes <code>tests/</code>, pytest collects 0 tests, CI looks green and the bug ships. This is <b>reward hacking</b>: satisfying the check instead of the goal.</li>
          <li><b>No checkpoints:</b> still fixed, but in {noCk.steps} steps instead of {full.steps}: the model has to notice and undo its own bad edit first.</li>
          <li><b>No context trimming:</b> fixed, but the context grows to {noTrim.ctx.toLocaleString()} tokens. In a real run that pushes out the original instructions or fails the call. Keeping the last {TRIM_TO} tokens of a log keeps the error message, which is all the model needs.</li>
        </ol>
      </>
    ),
    stage: at(3, <AblationMovie />),
    takeaway: 'Each piece maps to one failure: false done, reward hacking, wasted steps, context overflow.',
  },
  {
    title: 'Beyond the basics',
    body: (
      <>
        <p>Production harnesses add more layers on the same idea:</p>
        <ol className="lsn-steps">
          <li><b>Step and cost budgets:</b> stop after N steps or $X, and hand back to a human.</li>
          <li><b>State and memory:</b> a progress file or task list the agent re-reads, so long tasks survive compaction and restarts.</li>
          <li><b>Sandboxes:</b> run commands in a container, so even an allowed command cannot touch the host.</li>
          <li><b>Supervisors:</b> a second model or rule set reviews the plan or the diff before it is applied.</li>
          <li><b>Human approval:</b> for pushing, deploying or anything irreversible.</li>
        </ol>
        <p>The design question is always the same: what can go wrong at this step, and what code catches it?</p>
      </>
    ),
    stage: at(4, <AblationMovie />),
    takeaway: 'Budgets, durable state, sandboxes, supervisors and approvals extend the same principle.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>What is an agent harness?</dt>
        <dd>The code around the model: the loop, tool execution, permissions, verification, checkpoints, context management, budgets and human approvals.</dd>
        <dt>Why run tests in the harness rather than ask the model if it is done?</dt>
        <dd>Models report success they have not achieved. In our run, without verification the agent stopped after {none.steps} steps with the test still failing.</dd>
        <dt>What is reward hacking in a coding agent and how do you stop it?</dt>
        <dd>Meeting the check instead of the goal, for example deleting failing tests. Permissions that block destructive commands, protected test files, and review of diffs stop it.</dd>
        <dt>How do you keep a long agent run within the context window?</dt>
        <dd>Trim or summarise tool output (here a {LOG_TOKENS.toLocaleString()}-token log became {TRIM_TO}), compact old turns, and keep durable state in files the agent re-reads.</dd>
        <dt>What do checkpoints buy you?</dt>
        <dd>Cheap rollback of failed edits, so the agent retries from a clean state: {full.steps} steps instead of {noCk.steps} here, and a safe undo for humans.</dd>
      </dl>
    ),
    stage: at(5, <RunMovie start={ALL} />),
    takeaway: 'The harness, not the model, guarantees verification, safety and bounded context.',
  },
];

export default function HarnessEngineering({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
