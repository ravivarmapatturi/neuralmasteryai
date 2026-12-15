import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { CHEAP_FIRST, ENV_BYTES, EnvelopeMovie, EXPENSIVE_FIRST, FAULT_COUNTS, FunnelMovie, MUTATION, MutationMovie, RAW_BYTES } from '../three/learn/VerificationScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const fc = (f: string) => FAULT_COUNTS.find((x) => x.f === f)!.n;

const FLOW = ['Early victory', 'Funnel', 'Repro first', 'Mutation', 'Envelopes', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="verification loops flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Premature victory',
    body: (
      <>
        <p className="lsn-definition">A <b>verification loop</b> checks an agent's work before accepting it: deterministic checks (types, tests, linters), then model-based review, then outcome checks against the goal. Failures feed back into the agent as specific, fixable errors.</p>
        <p><b>In plain words:</b> never say a job is done until a real check has shown that it works.</p>
        <p>An agent finishes an edit and its next tokens say "everything works". The model has no way to know whether the code compiles, let alone runs. Chat-style training data ends tasks with confident success messages, and that habit carries over.</p>
        <p>Three failure modes follow: the <b>premature victory illusion</b>, <b>regression blindness</b> (fixing bug A breaks B and C), and <b>traceback flooding</b> (hundreds of log lines bury the one useful line). The fix is to separate the claim from the check: an independent, deterministic process decides.</p>
      </>
    ),
    stage: at(0, <FunnelMovie />),
    takeaway: 'The agent never marks its own work done; a deterministic verifier does.',
  },
  {
    title: 'The verification funnel',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#f59e0b')}><b>Layer 1: static</b>ruff and mypy --strict: syntax, undefined names, types. Illustrative ~0.2 s.</li>
          <li style={def('#dc2626')}><b>Layer 2: unit</b>pytest with short tracebacks and timeouts. ~2 s.</li>
          <li style={def('#7c3aed')}><b>Layer 3: behaviour</b>Smoke and contract probes against the real runtime. ~8 s.</li>
        </ul>
        <p>{`Toy run: 100 patches (${fc('syntax/type')} syntax/type faults, ${fc('logic')} logic, ${fc('contract')} contract, ${fc('none')} good), halting at the first failing layer. Cheap first: ${Math.round(CHEAP_FIRST.secs)} s. Expensive first: ${Math.round(EXPENSIVE_FIRST.secs)} s. The same ${CHEAP_FIRST.passed} patches pass either way; only the cost changes.`}</p>
      </>
    ),
    stage: at(1, <FunnelMovie />),
    takeaway: `Order by cost: ${Math.round(CHEAP_FIRST.secs)} s vs ${Math.round(EXPENSIVE_FIRST.secs)} s for the same verdicts.`,
  },
  {
    title: 'Repro first',
    body: (
      <>
        <p>Unguided agents edit code without confirming the bug exists. The <b>repro-first invariant</b> forces order:</p>
        <ol className="lsn-steps">
          <li><b>Reproduce</b>: the agent may only add <code>tests/repro/test_issue_&lt;id&gt;.py</code>; editing <code>src/</code> is forbidden.</li>
          <li><b>Confirm the failure</b>: the test must fail with the expected error. If it passes, the report is rejected.</li>
          <li><b>Resolve</b>: now edit <code>src/</code>; the repro test and every existing suite must pass together.</li>
        </ol>
        <p>Every fixed bug leaves a permanent regression test behind.</p>
      </>
    ),
    stage: at(2, <FunnelMovie />),
    takeaway: 'A failing test first, then the fix; the test stays.',
  },
  {
    title: 'Mutation testing defeats vacuous passes',
    body: (
      <>
        <p>An agent can write <code>assert True</code>, or assert on a mock that never touches the code. Mutation testing (mutmut) plants faults, flipping an operator or a constant, and re-runs the tests. A mutant that survives exposes a test that checks nothing there.</p>
        <p>{`The stage runs it on a bulk-discount price function with 5 mutants. Every suite passes the real code. Mutation scores: ${MUTATION.map((m) => `${m.suite} ${m.score}/5`).join(', ')}. Only the boundary test at q = 10 kills ">= → >" and "10 → 11".`}</p>
      </>
    ),
    stage: at(3, <MutationMovie />),
    takeaway: 'Passing tests can test nothing; surviving mutants prove it.',
  },
  {
    title: 'Structured diagnostic envelopes',
    body: (
      <>
        <p>When Layer 2 fails, raw test output floods the context. The harness parses it into a compact envelope: failing test, file and line, exception, and a next step.</p>
        <p>{`The page's worked example: the agent returned (q, k) instead of (q, k, v). Three regexes reduce the ${RAW_BYTES}-byte trace (this version of it) to a ${ENV_BYTES}-byte envelope holding test_qkv_projection, tests/unit/test_attention.py:18 and the ValueError.`}</p>
        <p>Common traps: flaky network tests causing endless retries (run units offline), hanging prompts (timeouts, closed stdin), and agents editing tests to force green (mount <code>tests/</code> read-only or require an empty <code>git diff tests/</code>).</p>
      </>
    ),
    stage: at(4, <EnvelopeMovie />),
    takeaway: `${RAW_BYTES} B of terminal noise → ${ENV_BYTES} B of signal.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why run static checks before unit tests?</dt><dd>They are far cheaper and catch syntax and type errors without spawning slow test runs.</dd></dl>
        <dl className="lsn-qa"><dt>What is the repro-first invariant?</dt><dd>Write a test that reproduces the bug and confirm it fails before any source edit; then fix until it and all suites pass.</dd></dl>
        <dl className="lsn-qa"><dt>How do you detect a vacuous test?</dt><dd>Mutation testing: if planted faults survive, the test is not checking that behaviour.</dd></dl>
        <dl className="lsn-qa"><dt>Why parse failures into an envelope?</dt><dd>It keeps the test, location and error and drops noise that dilutes the agent's attention and context.</dd></dl>
        <dl className="lsn-qa"><dt>An agent edits assertions to pass. Prevention?</dt><dd>Read-only tests directory or a check that the tests diff is empty.</dd></dl>
      </>
    ),
    stage: at(5, <MutationMovie />),
    takeaway: 'Cheap-first funnel, repro first, mutation testing, compact diagnostics.',
  },
];

export default function VerificationLoops({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
