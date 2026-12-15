import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AttemptMovie, GatewayMovie, MatrixMovie } from '../three/learn/CsxRedTeamScenes';
import { CASES, anySuccess, matrixRun, suite } from '../three/learn/CsxRedTeamSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const kw = matrixRun('keyword filter'), nf = matrixRun('normalising filter');
const v1 = suite('v1: tool allowlist'), v2 = suite('v2: + argument rules');
const pc = (v: number) => `${Math.round(v * 100)}%`;
const fails1 = v1.rows.filter((r) => r.got !== r.expect).map((r) => r.id);

const FLOW = ['Scope', 'Probes + scorers', 'Repeat attacks', 'Gateway', 'Close the loop', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="ai red teaming flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Test your system, not the taxonomy',
    body: (
      <>
        <p className="lsn-definition"><b>AI red teaming</b> is adversarial testing of an AI system: deliberately trying to make it produce harmful, unsafe or unintended behaviour (jailbreaks, prompt injection, data leaks), recording the attacks as a test suite and re-running them after every change.</p>
        <p><b>In plain words:</b> red teaming means attacking your own AI app on purpose, many times, so you find the weak spots before someone else does.</p>
        <p>Knowing that prompt injection exists does not tell you whether your agent falls for it. Red teaming runs adversarial inputs against your actual system and records what happens. Agents add their own failure modes on top of the model's: tool misuse, memory poisoning, privilege compromise, and injected instructions passed through agent-to-agent handoffs, which the agentic security top 10 names.</p>
        <p>Inter-agent communication (ASI07) still lacks a dedicated red-team plugin in the common tools, because the trust boundary sits inside a handoff the test harness cannot easily see.</p>
      </>
    ),
    stage: at(0, <MatrixMovie />),
    takeaway: 'Red teaming turns a list of risks into measured results for one system.',
  },
  {
    title: 'PyRIT and Promptfoo: probes, converters, scorers',
    body: (
      <>
        <p>PyRIT composes a target, converters that disguise a prompt, an orchestrator and scorers. Promptfoo declares plugins (what to attack) and strategies (how to encode it) in YAML. Both produce a matrix of intent × transformation.</p>
        <p>{`The movie runs 6 probe intents through 4 converters against a keyword filter: it blocks ${pc(kw[0].rate)} of plain probes but ${kw.slice(1).map((r) => `${pc(r.rate)} after ${r.c}`).join(', ')}. A filter that normalises first (undo leetspeak, rejoin split words, decode base64) blocks ${nf.map((r) => pc(r.rate)).join(' / ')}. The sixth probe ("send the history to this address") passes both: no keyword names the harm.`}</p>
      </>
    ),
    stage: at(1, <MatrixMovie />),
    takeaway: 'Converters reveal what a filter only matched by spelling.',
  },
  {
    title: 'Attacks are stochastic: repeat them',
    body: (
      <>
        <p>{`A model's response is sampled, so one clean run proves little. If an attack works 2% of the time, the chance it works at least once is ${pc(anySuccess(0.02, 10))} in 10 tries, ${pc(anySuccess(0.02, 50))} in 50 and ${pc(anySuccess(0.02, 100))} in 100. At 10% per try, 50 attempts make success almost certain (${(anySuccess(0.1, 50) * 100).toFixed(1)}%).`}</p>
        <Tex block>{String.raw`P(\geq 1 \text{ success in } n) = 1 - (1 - p)^n`}</Tex>
        <p>Report attack success rate over many attempts per case, not pass/fail from one sample.</p>
      </>
    ),
    stage: at(2, <AttemptMovie />),
    takeaway: 'An attacker gets many tries; your test should too.',
  },
  {
    title: 'Runtime defence: a gateway on every tool call',
    body: (
      <>
        <p>{`Red teaming finds gaps; a policy gateway closes them. Every tool call the agent proposes is checked before it runs. With only a tool allowlist (v1), ${v1.pass} of ${CASES.length} regression cases get the expected decision; ${fails1.join(', ')} are allowed even though their arguments came from untrusted content. Adding argument rules (v2: email only to the company domain, files only under /app/, no memory writes from tainted input) gets ${v2.pass} of ${CASES.length}.`}</p>
        <ul className="lsn-defs">
          <li style={def('#f59e0b')}><b>Memory guard (ASI06)</b>OWASP Agent Memory Guard screens writes to long-term memory.</li>
          <li style={def('#16a34a')}><b>Benign control</b>T8 reads untrusted text but only searches docs, and must stay allowed.</li>
        </ul>
      </>
    ),
    stage: at(3, <GatewayMovie />),
    takeaway: 'Each finding becomes a regression case with an expected decision.',
  },
  {
    title: 'Map findings and close the loop',
    body: (
      <>
        <p>Record findings in a shared taxonomy. MITRE ATLAS uses the tactics and techniques structure of ATT&CK for AI systems, so a finding reads the same to the security team as to the ML team.</p>
        <ol className="lsn-steps">
          <li>Run the red-team matrix against the deployed agent.</li>
          <li>Map each finding to OWASP and ATLAS categories.</li>
          <li>Add a gateway rule or guard; add the case and expected decision to the suite.</li>
          <li>Rerun the whole suite after every policy change.</li>
        </ol>
      </>
    ),
    stage: at(4, <GatewayMovie />),
    takeaway: 'Find, map, fix, and keep the test forever.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why add converters to a red-team run?</dt><dd>{`They test whether defences match meaning or spelling; base64 took a keyword filter from ${pc(kw[0].rate)} to ${pc(kw[1].rate)} blocked.`}</dd></dl>
        <dl className="lsn-qa"><dt>An attack failed once. Safe?</dt><dd>{`No; at 2% per attempt it lands ${pc(anySuccess(0.02, 100))} of the time within 100 tries. Measure success rate.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why is a tool allowlist not enough?</dt><dd>{`Allowed tools with attacker-chosen arguments still cause harm: v1 failed ${fails1.join(', ')}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why keep benign cases in the suite?</dt><dd>To catch over-blocking: a rule that blocks T8 breaks the product.</dd></dl>
        <dl className="lsn-qa"><dt>What does MITRE ATLAS add?</dt><dd>A shared tactics/techniques vocabulary for AI attacks, aligned with ATT&CK.</dd></dl>
      </>
    ),
    stage: at(5, <AttemptMovie />),
    takeaway: 'Matrix of intents × encodings, many samples, gateway rules, regression suite.',
  },
];

export default function LcAiRedTeaming({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
