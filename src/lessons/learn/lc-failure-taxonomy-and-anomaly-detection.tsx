import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { EntropyMovie, TraceMovie, VictoryMovie } from '../three/learn/CsxSentinelScenes';
import { H_THRESHOLD, TEXTS, TRACES, repEntropy, sentinel, signature, victoryValid } from '../three/learn/CsxSentinelSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const ds = sentinel(TRACES['death spiral']), pp = sentinel(TRACES['ping-pong']), ok = sentinel(TRACES.healthy);
const sameSig = signature({ tool: 'edit_file', params: { path: 'auth.py', line: 42 } }) === signature({ tool: 'edit_file', params: { line: 42, path: 'auth.py' } });
const claims = [3500, 4500, 5500, 6500].map((t) => ({ t, ...victoryValid(TRACES.healthy, t) }));
const hN = repEntropy(TEXTS['normal reasoning']), hL = repEntropy(TEXTS['10-token loop']), hS = repEntropy(TEXTS['4-token stutter']);

const FLOW = ['Silent failure', 'Signatures', 'Loop detectors', 'Victory guard', 'Stuttering', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="failure taxonomy and anomaly detection flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Agents fail without crashing',
    body: (
      <>
        <p className="lsn-definition">An <b>agent failure taxonomy</b> classifies how agents go wrong, such as loops, tool misuse, premature completion or drift from the goal. <b>Anomaly detection</b> flags runs whose behaviour (steps, tokens, repeated actions) deviates from normal, so quiet failures are caught.</p>
        <p><b>In plain words:</b> an AI agent can go wrong without crashing, so we watch its steps for repeats, loops and claims of success it has not earned.</p>
        <p>A web service fails loudly: a 500, a timeout, a 401. An agent usually keeps running while it fails, burning tokens and touching systems. Three classes cover most of what observability audits find.</p>
        <ul className="lsn-defs">
          <li style={def('#dc2626')}><b>Direct failure loop</b>The same failing call, again and again, with an apology in between.</li>
          <li style={def('#f59e0b')}><b>Ping-pong oscillation</b>Two calls alternate (npm test, npm install, npm test…) without fixing the cause.</li>
          <li style={def('#7c3aed')}><b>Premature victory</b>"All tests pass" without having run them.</li>
        </ul>
      </>
    ),
    stage: at(0, <TraceMovie />),
    takeaway: 'The motor runs and the lights are green while the agent goes nowhere.',
  },
  {
    title: 'Canonical signatures',
    body: (
      <>
        <p>{`To compare calls, hash the tool name with its parameters serialised with sorted keys, so {path, line} and {line, path} match (${sameSig ? 'they do here' : 'mismatch'}). Keep the first 12 hex characters. The page uses SHA-256; this toy uses SHA-1, and any stable hash works for equality.`}</p>
        <Tex block>{String.raw`\sigma = \mathrm{H}\big(N \,\|\, \mathrm{Serialize}_{\text{sorted}}(P)\big)_{[0:12]}`}</Tex>
      </>
    ),
    stage: at(1, <TraceMovie />),
    takeaway: 'Equal behaviour must produce equal signatures, whatever the key order.',
  },
  {
    title: 'Loop and ping-pong detectors',
    body: (
      <>
        <p>{`The loop detector fires when the last K = 3 signatures are identical and all failed: in the death-spiral trace that is turn ${ds.turn}, after three "Permission denied" edits. The oscillation detector fires when σ_T = σ_{T−2}, σ_{T−1} = σ_{T−3} and the two differ: turn ${pp.turn} in the ping-pong trace.`}</p>
        <Tex block>{String.raw`\text{Osc}(T) = (\sigma_T = \sigma_{T-2}) \land (\sigma_{T-1} = \sigma_{T-3}) \land (\sigma_T \ne \sigma_{T-1})`}</Tex>
        <p>{`The healthy trace runs the same pytest call three times, ${ok.turn < 0 ? 'with no alert' : 'with an alert'}: different edits sit between the runs, so neither pattern matches. Detectors should catch stuck agents, not iterating ones.`}</p>
      </>
    ),
    stage: at(2, <TraceMovie />),
    takeaway: 'Exact windows on signatures catch both loop shapes cheaply.',
  },
  {
    title: 'The premature-victory guard',
    body: (
      <>
        <p>A task may move to COMPLETED only if the trace holds a test-runner span that ran after the most recent edit and exited 0.</p>
        <ol className="lsn-steps">
          {claims.map((c) => <li key={c.t}>{`Claim at ${c.t / 1000}s: ${c.valid ? 'accepted' : 'rejected'} (${c.reason}).`}</li>)}
        </ol>
        <Tex block>{String.raw`t_{\text{test}} > t_{\text{last edit}} \;\land\; \text{exit} = 0`}</Tex>
      </>
    ),
    stage: at(3, <VictoryMovie />),
    takeaway: 'A claim is checked against evidence in the trace, not against the model\'s words.',
  },
  {
    title: 'Semantic stuttering and repetition entropy',
    body: (
      <>
        <p>{`Under context pressure, generation can repeat a phrase. Measure the entropy of the 4-gram distribution of the reasoning stream. Forty tokens of normal reasoning give ${hN.distinct} distinct 4-grams and H = ${hN.H.toFixed(2)} bits; a "wait let me check" stutter gives ${hS.distinct} and H = ${hS.H.toFixed(2)}, under the ${H_THRESHOLD} threshold, so the stream is cancelled.`}</p>
        <Tex block>{String.raw`H_{\text{rep}} = -\sum_{g \in G_4} P(g) \log_2 P(g)`}</Tex>
        <p>{`Honest limit: a 10-token apology loop has ${hL.distinct} distinct 4-grams and H = ${hL.H.toFixed(2)}, above the threshold, so it is not flagged. A threshold tuned for short stutters misses longer loops; pair it with the signature detectors or a length-aware threshold.`}</p>
      </>
    ),
    stage: at(4, <EntropyMovie />),
    takeaway: 'Low n-gram entropy catches stutters; longer loops need other detectors.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why canonicalise parameters before hashing?</dt><dd>Key order differs between equivalent calls; sorting makes equal behaviour hash equally.</dd></dl>
        <dl className="lsn-qa"><dt>When does the loop breaker fire?</dt><dd>{`K identical signatures, all failed; turn ${ds.turn} in the death spiral.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do you stop "all tests pass" lies?</dt><dd>Require a fresh passing test span after the last edit before COMPLETED.</dd></dl>
        <dl className="lsn-qa"><dt>Does repetition entropy catch every loop?</dt><dd>{`No: a 10-token loop scored ${hL.H.toFixed(2)} bits, above ${H_THRESHOLD}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Repeated identical test runs: always a loop?</dt><dd>No; with edits in between it is iteration, which the detectors correctly allow.</dd></dl>
      </>
    ),
    stage: at(5, <VictoryMovie />),
    takeaway: 'Signatures, windows, evidence-checked claims and entropy, each with known blind spots.',
  },
];

export default function LcFailureTaxonomyAndAnomalyDetection({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
