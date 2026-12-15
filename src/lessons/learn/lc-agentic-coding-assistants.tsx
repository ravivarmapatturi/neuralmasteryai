import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CHECKS, LOOP, LoopMovie, PASS_AT, ParallelMovie, PropertyMovie } from '../three/learn/CodingAgentScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const hc = CHECKS['hard-coded'];
const p20 = PASS_AT[0].rows;

const FLOW = ['Core loop', 'Loop run', 'Search + tools', 'Verify', 'Parallel fixes', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="agentic coding assistants flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The core loop',
    body: (
      <>
        <p className="lsn-definition">An <b>agentic coding assistant</b> is a coding agent that works on a real repository: it reads files, plans changes, edits code, runs commands and tests, and iterates on the results, rather than only suggesting completions.</p>
        <p><b>In plain words:</b> a coding helper reads the code, makes a change, runs the tests, and tries again until they pass.</p>
        <p>A coding agent (Claude Code, Cursor, Gemini CLI, Codex) runs the loop from Loops and Graphs on a real repository: gather context, act, verify, repeat. The difference from a chat assistant that suggests code: it runs the check itself and keeps going until the check passes.</p>
        <p>A new colleague does not read every file first. They run the failing test, search for the function it names, open that file, change it, and run the test again.</p>
      </>
    ),
    stage: at(0, <LoopMovie />),
    takeaway: 'Gather context, act, verify against real repository state, repeat.',
  },
  {
    title: 'The loop, run',
    body: (
      <>
        <p>{`The stage runs it on an in-memory repo with the page's bug: a discount function that forgets to divide the percentage by 100. The first test run prints "${LOOP[0].out}": the assertion message is the clue.`}</p>
        <ol className="lsn-steps">
          {LOOP.map((s, i) => <li key={i}><code>{`${s.tool}(${s.args})`}</code> → {s.out}</li>)}
        </ol>
        <p>The edit tool replaces an exact string and refuses one that matches more than once, as real edit tools do. The agent stops only when the test passes.</p>
      </>
    ),
    stage: at(1, <LoopMovie />),
    takeaway: 'Start from the failing test; exact, unique edits; stop on a real pass.',
  },
  {
    title: 'Context by search, and a short tool palette',
    body: (
      <>
        <p>Coding agents mostly gather context the way a developer does: grep for the test's name, read the file it exercises, check callers. Not necessarily a pre-built semantic index.</p>
        <ul className="lsn-defs">
          <li style={def('#7c3aed')}><b>Read</b>Open a file.</li>
          <li style={def('#f59e0b')}><b>Edit / write</b>Exact replacement or a new file.</li>
          <li style={def('#16a34a')}><b>Run</b>A shell command: tests, builds, linters.</li>
          <li style={def('#2563eb')}><b>Search</b>grep and glob across the repo.</li>
        </ul>
        <p>Two safety models: <b>gate before</b> (permission prompts, allow-listed commands) and <b>undo after</b> (checkpoints you roll back). Persistent project context lives in files like <code>CLAUDE.md</code>, read every session.</p>
      </>
    ),
    stage: at(2, <LoopMovie />),
    takeaway: 'Read, edit, run, search; gate-before or checkpoint-after.',
  },
  {
    title: 'Verifying beyond the example test',
    body: (
      <>
        <p>{`Spec-driven development reviews the spec, then checks the code mechanically. A fixed example can be gamed: "price * 0.9" passes 200, 10 → 180, yet the property f(p, q) = p·(1 − q/100) holds on only ${hc.passed} of ${hc.cases.length} random inputs. The correct fix holds on ${CHECKS.correct.passed} of ${CHECKS.correct.cases.length}.`}</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Executable specs</b>Acceptance tests written before the agent implements.</li>
          <li style={def('#2563eb')}><b>Property tests</b>Hypothesis or fast-check check a general rule on many inputs.</li>
          <li style={def('#7c3aed')}><b>An independent critic</b>A second model with no stake in the first one's answer.</li>
          <li style={def('#f59e0b')}><b>Types and static analysis</b>The cheap deterministic first pass.</li>
        </ul>
      </>
    ),
    stage: at(3, <PropertyMovie />),
    takeaway: `A hard-coded fix passes the example and fails ${hc.cases.length - hc.passed}/${hc.cases.length} property checks.`,
  },
  {
    title: 'Self-correction, in parallel',
    body: (
      <>
        <p>If the test is still red, the agent goes back to gathering context with the new output, not random variations of the same fix. Agents can also run several independent attempts and keep one that passes:</p>
        <Tex block>{String.raw`P(\geq 1 \text{ pass}) = 1 - (1-p)^k`}</Tex>
        <p>{`With a 20% single-attempt rate: ${(p20[0].ok * 100).toFixed(0)}% with one attempt, ${(p20[2].ok * 100).toFixed(0)}% with four, ${(p20[3].ok * 100).toFixed(0)}% with eight. This only works because the tests decide which attempt to keep.`}</p>
        <p>Vibe coding (Karpathy, Feb 2025) accepts output without reading it; fine for throwaways. Spec-driven work is the disciplined middle for code that matters.</p>
      </>
    ),
    stage: at(4, <ParallelMovie />),
    takeaway: 'Parallel attempts multiply success only when a real check picks the winner.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>"All tests pass." What gives the most confidence?</dt><dd>A test written before the fix that failed then and passes now, with the full suite still green.</dd></dl>
        <dl className="lsn-qa"><dt>Why should edits match exactly once?</dt><dd>An ambiguous replacement could change the wrong occurrence; refusing forces the agent to give more context.</dd></dl>
        <dl className="lsn-qa"><dt>Do coding agents need a semantic index?</dt><dd>Not necessarily: most gather context with grep, glob and file reads, like a developer.</dd></dl>
        <dl className="lsn-qa"><dt>Why add property tests?</dt><dd>An example can be satisfied by a wrong or hard-coded fix; a property checks the rule on many inputs.</dd></dl>
        <dl className="lsn-qa"><dt>Gate-before vs undo-after?</dt><dd>Prompts stop risky actions before they run at the cost of pauses; checkpoints let the agent run and roll back.</dd></dl>
      </>
    ),
    stage: at(5, <PropertyMovie />),
    takeaway: 'Failing test first, exact edits, real checks, independent verification.',
  },
];

export default function AgenticCodingAssistants({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
