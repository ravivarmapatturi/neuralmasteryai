import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { FuzzMovie, LOAD, LoadMovie, LockMovie, NotebookMovie } from '../three/learn/OpsFoundationsScenes';
import { fuzz, install } from '../three/learn/OpsFoundationsSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const L = (u: number) => LOAD.find((x) => x.u === u)!;
const ms = (v: number) => `${v.toFixed(1)} ms`;
const F = fuzz(false);

const FLOW = ['Notebook limits', 'Package', 'Pins + locks', 'Testing', 'Load test', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="engineering foundations flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Why a notebook is not a system',
    body: (
      <>
        <p className="lsn-definition"><b>MLOps engineering foundations</b> are the software practices ML systems rely on: version control for code, data and models, reproducible environments (containers), automated testing, CI/CD, and infrastructure as code.</p>
        <p><b>In plain words:</b> turning a one-off experiment into tidy code that others can install, test and trust.</p>
        <p>A notebook keeps one namespace alive while you run cells in any order. The screen shows the result of the order <i>you</i> clicked, not of the file on disk. Run cell 2 twice by hand and the notebook shows y = 41; a scheduler that restarts and runs top to bottom gets y = 21.</p>
        <ul className="lsn-defs">
          <li style={def('#dc2626')}><b>Hidden state</b>Variables outlive the cell that set them.</li>
          <li style={def('#2563eb')}><b>No interface</b>Nothing says which inputs and outputs matter.</li>
          <li style={def('#7c3aed')}><b>Untestable, unreviewable</b>Inline logic cannot be imported into a test, and diffs are JSON.</li>
        </ul>
        <p>The fix: once code works, move it into a package and let notebooks import it.</p>
      </>
    ),
    stage: at(0, <NotebookMovie />),
    takeaway: 'Explore in notebooks; anything that runs again lives in a package.',
  },
  {
    title: 'A package with clear responsibilities',
    body: (
      <>
        <p>The conventional layout is <code>src/fraud_model/</code> with <code>config.py</code>, <code>features.py</code>, <code>scoring.py</code> and <code>train.py</code>, a <code>tests/</code> folder and <code>pyproject.toml</code> + <code>uv.lock</code>. The <code>src/</code> layout makes tests import the installed package, so packaging mistakes show up early.</p>
        <ol className="lsn-steps">
          <li>Feature functions are <b>pure</b>: inputs in, outputs out, no files, network or globals.</li>
          <li>Side effects live at the edges: scoring receives its feature client and model as arguments.</li>
          <li>Configuration is one typed object (pydantic-settings); <code>FRAUD_REGULARIZATION_C=abc</code> fails at startup, not an hour into training.</li>
        </ol>
      </>
    ),
    stage: at(1, <NotebookMovie />),
    takeaway: 'Pure features, side effects at the edges, one typed config object.',
  },
  {
    title: 'Ranges to declare, locks to install',
    body: (
      <>
        <p>{`pyproject.toml declares what the code works with: scikit-learn>=1.7. A resolver turns that range into the newest allowed release on the day you install. In this toy, installing in month 3, 6 and 10 gives ${install(3, false)}, ${install(6, false)} and ${install(10, false)}: three environments from one file.`}</p>
        <p>{`A lock file records the exact version and hash of every package, transitive ones included. Install from it and every month gives ${install(10, true)}. uv add updates both files; uv sync installs exactly the lock.`}</p>
      </>
    ),
    stage: at(2, <LockMovie />),
    takeaway: 'Ranges in pyproject.toml, exact versions + hashes in the lock; install from the lock.',
  },
  {
    title: 'Testing ML code: tables and properties',
    body: (
      <>
        <p>Most of an ML codebase is ordinary code, so it gets ordinary tests. A <b>parametrized test</b> runs one body over a table: <code>" $1,200.50 "</code> → 1200.5, <code>"0"</code> → 0.0, <code>"-42"</code> → None, <code>"N/A"</code> → None.</p>
        <p>{`A property-based test (Hypothesis) instead generates inputs and checks a rule. Here 200 generated floats hit risk_band: without a range check, ${F.silent} out-of-range inputs (NaN, ∞, 1.4…) silently get a band. With the check, all of them raise ValueError.`}</p>
        <p>For the model itself, test behaviour with tolerances: shapes, determinism under a fixed seed, and that a tiny dataset can be overfit.</p>
      </>
    ),
    stage: at(3, <FuzzMovie />),
    takeaway: 'Tables for known cases, properties for the inputs you did not think of.',
  },
  {
    title: 'Load testing the service',
    body: (
      <>
        <p>Unit tests say the code is correct; a load test says whether the service holds under concurrent traffic. The stage is a real event simulation of Locust-style users (think time 50–200 ms) against 2 workers.</p>
        <p>{`At 50 users: ${L(50).rps.toFixed(0)} req/s, p50 ${ms(L(50).p50)}, p99 ${ms(L(50).p99)}: the tail is ${(L(50).p99 / L(50).p50).toFixed(0)}× the median with zero errors. At 100 users the workers saturate: throughput only reaches ${L(100).rps.toFixed(0)} req/s while p50 jumps to ${ms(L(100).p50)}, because requests now queue.`}</p>
        <Tex block>{String.raw`\text{throughput} \le \frac{\text{workers}}{\text{mean service time}}`}</Tex>
      </>
    ),
    stage: at(4, <LoadMovie />),
    takeaway: 'Compare p99, not the average, against the latency budget; find the saturation point.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why move notebook code into a package?</dt><dd>Hidden state makes results depend on click order; a package has an interface, can be imported by tests, reviewed and versioned.</dd></dl>
        <dl className="lsn-qa"><dt>Ranges or pins in pyproject.toml?</dt><dd>Ranges to declare compatibility; the lock file pins exact versions and hashes for reproducible installs.</dd></dl>
        <dl className="lsn-qa"><dt>What does a property-based test add?</dt><dd>It generates many inputs (NaN, infinities, edges) and checks an invariant, catching cases no one wrote into the table.</dd></dl>
        <dl className="lsn-qa"><dt>What do you read from a load test?</dt><dd>Throughput, error rate and the latency distribution, especially p99 against the budget, and the user count where latency starts to queue.</dd></dl>
        <dl className="lsn-qa"><dt>Where do secrets go?</dt><dd>A secrets manager at runtime, never the config file in git.</dd></dl>
      </>
    ),
    stage: at(5, <LoadMovie />),
    takeaway: 'Package, typed config, lock, tests, load test.',
  },
];

export default function EngineeringFoundations({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
