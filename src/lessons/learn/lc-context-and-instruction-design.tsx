import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CACHE_CASES, CacheMovie, COMPACT_12, CUM, MapMovie, NAIVE_12, RAW_BYTES, REDUCTION, SKEL_BYTES, TurnsMovie } from '../three/learn/InstructionDesignScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const n = (v: number) => v.toLocaleString('en-US');
const pct = (c: (typeof CACHE_CASES)[number]) => `${((c.billed / c.sent) * 100).toFixed(0)}%`;

const FLOW = ['Bigger windows', 'Map vs manual', 'Compaction', 'Cache alignment', 'AGENTS.md', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="context and instruction design flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Bigger windows, worse prompts',
    body: (
      <>
        <p className="lsn-definition"><b>Instruction architecture</b> is how an agent's guidance is organized: stable rules in a system prompt, task-specific instructions, and on-demand reference material loaded only when needed, so the model gets the right instructions without crowding its context.</p>
        <p><b>In plain words:</b> short, well-organised instructions help the model more than a huge pile of text.</p>
        <p>As windows grew from 8K to 200K+, teams started inlining whole repositories into the system prompt. Four problems follow:</p>
        <ul className="lsn-defs">
          <li style={def('#dc2626')}><b>Lost in the middle</b>Facts mid-context are used less reliably (Liu et al., 2023).</li>
          <li style={def('#f59e0b')}><b>Saturation</b>Near-full contexts bring weaker instruction adherence and early "done" claims.</li>
          <li style={def('#7c3aed')}><b>Quadratic cost</b>80K static tokens over 15 turns is 1.2M input tokens.</li>
          <li style={def('#2563eb')}><b>Contradiction</b>Old and new guidance side by side; the model cannot tell which is current.</li>
        </ul>
      </>
    ),
    stage: at(0, <TurnsMovie />),
    takeaway: 'Keep the workbench clean: give a map, fetch manuals on demand.',
  },
  {
    title: 'The map vs manual principle',
    body: (
      <>
        <p>The <b>map</b> is <code>AGENTS.md</code> at the root, under ~2,500 tokens: stack, build and test commands, the verification gate in order, negative invariants ("never weaken a test"). The <b>manuals</b> (API references, migration recipes, design tokens) live in modular files the agent reads only when it reaches that step.</p>
        <p>{`The same idea applies to code. The page reduces a sample Python file to class names, signatures and docstrings with Python's ast; the stage does it with a regex stand-in: ${n(RAW_BYTES)} bytes → ${SKEL_BYTES} bytes (${((1 - SKEL_BYTES / RAW_BYTES) * 100).toFixed(1)}% smaller). The skeleton matches the page's 364 bytes; the raw file measures ${n(RAW_BYTES)} here vs 1,394 on the page because of whitespace handling.`}</p>
      </>
    ),
    stage: at(1, <MapMovie />),
    takeaway: 'Map at startup, manuals on demand, signatures instead of whole files.',
  },
  {
    title: 'Dynamic compaction: the worked numbers',
    body: (
      <>
        <p>A 12-turn debugging session. Accumulating every raw turn (8.5K tokens each) on top of a 3.5K system prompt and 2.2K tool schemas:</p>
        <Tex block>{String.raw`3{,}500 + 2{,}200 + 12 \times 8{,}500 = 107{,}700`}</Tex>
        <p>{`That is ${((NAIVE_12 / 128000) * 100).toFixed(0)}% of a 128K window. Compacting to a 2.4K state file plus the last three turns at 3.2K gives ${n(COMPACT_12)}: ${(REDUCTION * 100).toFixed(1)}% less. Summed over all 12 calls the agent sends ${n(CUM.naive)} vs ${n(CUM.compacted)} input tokens.`}</p>
        <p>Practitioners report "context anxiety" past roughly 60–70% of the window: rushing to finish and skipping checks. Compaction keeps the run well below it.</p>
      </>
    ),
    stage: at(2, <TurnsMovie />),
    takeaway: `${n(NAIVE_12)} → ${n(COMPACT_12)} tokens at turn 12 (${(REDUCTION * 100).toFixed(1)}% less).`,
  },
  {
    title: 'Prefix cache alignment',
    body: (
      <>
        <p>Providers cache exact token prefixes. Two rules: a cache breakpoint needs at least <b>1,024 tokens</b> to activate, and <b>one changed byte</b> early in the prefix (a timestamp, a session id) invalidates everything after it on every turn.</p>
        <p>{`Toy: 15 calls, 3K new tokens per call, hits billed at 10%. An 800-token prefix cannot be cached: ${pct(CACHE_CASES[0])} of sent tokens billed. A stable 5,700-token system + tools prefix: ${pct(CACHE_CASES[1])}. The same prefix with a timestamp inside: ${pct(CACHE_CASES[2])}.`}</p>
        <p>Put stable content first, anything that changes last.</p>
      </>
    ),
    stage: at(3, <CacheMovie />),
    takeaway: 'Prefix ≥ 1,024 tokens, byte-stable; dynamic values at the end.',
  },
  {
    title: 'An AGENTS.md you can copy',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>System environment</b>: runtime, package manager, frameworks with versions, workspace root.</li>
          <li><b>Verification gate, in order</b>: ruff, mypy --strict, unit tests, integration tests.</li>
          <li><b>Negative invariants</b>: never commit on a failing layer, no wildcard imports, no bare except-pass, no edits outside the feature directory, never weaken a test.</li>
        </ol>
        <p>Short on purpose: it is read on every call, so every line costs tokens and attention. Everything else is a manual.</p>
      </>
    ),
    stage: at(4, <MapMovie />),
    takeaway: 'Environment, ordered gate, hard prohibitions; nothing more.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why not inline the whole repo?</dt><dd>Attention disperses over irrelevant tokens, cost grows every turn, and stale docs contradict current rules.</dd></dl>
        <dl className="lsn-qa"><dt>Map vs manual?</dt><dd>A short always-loaded AGENTS.md versus detailed procedures loaded only when the step needs them.</dd></dl>
        <dl className="lsn-qa"><dt>Compute the compacted context at turn 12.</dt><dd>3,500 + 2,200 + 2,400 + 3 × 3,200 = 17,700 tokens, versus 107,700 naive.</dd></dl>
        <dl className="lsn-qa"><dt>Your prompt cache never hits. Two likely causes?</dt><dd>The prefix is under 1,024 tokens, or something early in it changes per call, such as a timestamp.</dd></dl>
        <dl className="lsn-qa"><dt>How do you give an agent a large file cheaply?</dt><dd>A skeleton of classes and signatures (ast), then read the specific function when needed.</dd></dl>
      </>
    ),
    stage: at(5, <CacheMovie />),
    takeaway: 'Map first, compact to state, cache a stable prefix.',
  },
];

export default function ContextAndInstructionDesign({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
