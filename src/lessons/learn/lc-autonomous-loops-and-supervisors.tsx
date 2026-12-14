import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MISC_TURN_USD, miscGrading, miscRunLoop } from '../three/learn/MiscLoopMath';
import { MiscGradeMovie, MiscLoopMovie } from '../three/learn/MiscLoopScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const CAP = miscRunLoop('cap'), CYC = miscRunLoop('cycle'), BUD = miscRunLoop('budget');
const G6 = miscGrading(0.6), G3 = miscGrading(0.3);
const pc = (v: number) => `${(v * 100).toFixed(1)}%`;

const FLOW = ['Loops fail', 'Circuit breaker', 'Budget governor', 'Plan-generate-evaluate', 'Deadlocks & GC', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="autonomous loops and supervisors flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Why unsupervised loops fail',
    body: (
      <>
        <p className="lsn-definition">An <b>autonomous loop</b> runs an agent repeatedly without a human approving each step. A <b>supervisor</b> monitors it and intervenes with budgets, step limits, circuit breakers and escalation to a human when the agent stalls, loops or exceeds its permissions.</p>
        <p><b>In plain words:</b> an agent left running alone can repeat itself forever or burn money, so a supervisor watches each turn and stops it when it cycles, overspends or stalls.</p>
        <p>An agent that runs until it thinks it is done fails in three repeatable ways:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Ping-pong</b>Fixing router.py breaks handler.py, fixing handler.py breaks router.py, forever.</li>
          <li style={def('#dc2626')}><b>Self-grading</b>The model that wrote a flawed patch is asked whether it verified it, and says yes.</li>
          <li style={def('#ea580c')}><b>Runaway cost</b>A tight tool loop fires hundreds of calls in minutes.</li>
        </ul>
        <p>{`With only a step cap, the stage's worker oscillates for all ${CAP.log.length} turns, spends $${CAP.usd.toFixed(2)} at an assumed $${MISC_TURN_USD.toFixed(2)} per turn, and ends still broken.`}</p>
      </>
    ),
    stage: at(0, <MiscLoopMovie start="cap" />),
    takeaway: 'A step cap bounds the damage but does not detect the loop.',
  },
  {
    title: 'Circuit breaker: fingerprint every turn',
    body: (
      <>
        <p>Hash what defines the state after each turn (file, diff and error) and halt when a hash repeats:</p>
        <Tex block>{String.raw`h_t = \text{hash}(\text{file}_t \,\|\, \text{diff}_t \,\|\, \text{error}_t), \qquad \text{halt if } \#\{s \le t: h_s = h_t\} \ge 2`}</Tex>
        <p>{`Turn 3 reproduces turn 1's fingerprint ${CYC.log[0].hash}, so the breaker trips after ${CYC.log.length} turns and $${CYC.usd.toFixed(2)}, saving ${CAP.log.length - CYC.log.length} wasted turns. The page uses SHA-256; the stage uses a 32-bit FNV hash for the same idea.`}</p>
        <p>Include the diff in the hash: two legitimate edits to the same file with the same unrelated error would otherwise look like a cycle.</p>
      </>
    ),
    stage: at(1, <MiscLoopMovie start="cycle" />),
    takeaway: 'Same state twice means a loop; stop and escalate.',
  },
  {
    title: 'Budget and rate governors',
    body: (
      <>
        <p>{`A dollar cap is the backstop for loops no fingerprint catches. With max_budget_usd = 2.50 the supervisor refuses turn ${BUD.log.length + 1}: ${BUD.log.length} turns, $${BUD.usd.toFixed(2)} spent.`}</p>
        <p>Production policies combine them: max 15 iterations per task, a 30-minute timeout, a $2.50 budget, token-per-hour limits (500K in, 40K out) with a cooldown, and a sandbox capped at 2 GB and 64 subprocesses. Halt on a repeat hash, an exhausted budget, or a full verification pass.</p>
      </>
    ),
    stage: at(2, <MiscLoopMovie start="budget" />),
    takeaway: 'Cap iterations, time, dollars and tokens; each catches a different runaway.',
  },
  {
    title: 'Planner, generator, evaluator',
    body: (
      <>
        <p>The supervisor triad separates roles. The <b>planner</b> writes a checklist and never writes code; the <b>generator</b> works one item in the sandbox; the <b>evaluator</b> starts with a fresh context, sees only the diff and the spec, and runs the checks.</p>
        <p>{`In a toy of 1,000 tasks where each attempt is right with probability 0.6 and the author always claims success, self-grading ships ${pc(G6.selfBugRate)} buggy patches. The fresh evaluator ships none, at ${G6.evalMeanAttempts.toFixed(2)} attempts per task, and escalates ${pc(G6.escalated)} after 5 rejections. A weaker worker (0.3) makes the gap ${pc(G3.selfBugRate)} vs 0%, with ${pc(G3.escalated)} escalated.`}</p>
      </>
    ),
    stage: at(3, <MiscGradeMovie />),
    takeaway: 'Fresh-context evaluator: retries instead of shipped bugs.',
  },
  {
    title: 'Deadlocks and garbage collection',
    body: (
      <>
        <p>Generator and evaluator can deadlock on cosmetic rejections. Add an escalation arbiter: after 3 rejections on non-functional criteria, run the formatter and hand off to a human. Keep the supervisor's own context small by storing summaries and hashes, not every worker trace.</p>
        <p>Background garbage-collection agents remove dead code, stale docs and drift between runs. Do not use any of this for requests that must answer in under 3 seconds.</p>
      </>
    ),
    stage: at(4, <MiscGradeMovie />),
    takeaway: 'Escalate disagreements; keep the supervisor lean.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why is a step cap alone not enough?</dt><dd>An oscillating agent burns every allowed turn and leaves the workspace broken.</dd></dl>
        <dl className="lsn-qa"><dt>What goes into the cycle fingerprint?</dt><dd>File, diff and error output, so legitimate re-edits do not collide.</dd></dl>
        <dl className="lsn-qa"><dt>Why a fresh-context evaluator?</dt><dd>The author's context biases it toward approving its own patch; a clean evaluator judges only the diff against the spec and the tests.</dd></dl>
        <dl className="lsn-qa"><dt>Name four halting conditions.</dt><dd>Repeat hash, iteration cap, time or dollar budget exhausted, verification passed.</dd></dl>
        <dl className="lsn-qa"><dt>How do you break evaluator deadlock?</dt><dd>An arbiter: auto-format, then escalate to a human after N rejections.</dd></dl>
      </>
    ),
    stage: at(5, <MiscLoopMovie start="cycle" />),
    takeaway: 'Fingerprints, budgets, triad roles, escalation.',
  },
];

export default function LcAutonomousLoopsAndSupervisors({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
