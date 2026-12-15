import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { LogMovie, PytestMovie, ResolveMovie } from '../three/learn/OpsPyToolsScenes';
import { RECORDS, emitted, pytestRun, resolveNumpy } from '../three/learn/OpsPyToolsSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const C = resolveNumpy('compatible');
const P = { f: pytestRun('function'), m: pytestRun('module'), s: pytestRun('session') };

const FLOW = ['Pins + locks', 'venv + Ruff', 'pytest', 'Logging', 'pdb', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="packaging testing and tooling flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'pyproject.toml, pins and lockfiles',
    body: (
      <>
        <p className="lsn-definition"><b>Python packaging</b> turns code into installable distributions with declared dependencies (pyproject.toml, wheels); <b>testing</b> verifies behaviour automatically (pytest); <b>tooling</b> such as linters, formatters and type checkers keeps code consistent and catches errors early.</p>
        <p><b>In plain words:</b> the everyday tools that keep a Python project installable, tested and easy to debug.</p>
        <p><code>pyproject.toml</code> is the single file for metadata, dependencies and tool settings. Deployed applications pin exactly (<code>torch==2.4.0</code>); libraries declare ranges. A lockfile (<code>uv.lock</code>) records every transitive version and hash; <code>uv add</code> updates both and <code>uv sync</code> reproduces the environment.</p>
        <p>{`The resolver intersects every requirement on a package. Three requirements land on numpy: your project wants >=1.24, pandas needs >=1.26, an old plugin needs <2.1: the allowed set is ${C.allowed.join(' and ')}, and the newest, ${C.pick}, goes in the lock. Change pandas’s requirement to >=2.0 and the plugin’s to ~=1.26 (meaning >=1.26, <2) and nothing satisfies both: resolution fails before anything is installed.`}</p>
      </>
    ),
    stage: at(0, <ResolveMovie />),
    takeaway: 'Requirements intersect; the lock records the one answer.',
  },
  {
    title: 'Virtual environments and Ruff',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>venv</b>One isolated interpreter + site-packages per project, so two projects can need different NumPy versions. uv creates <code>.venv</code> automatically.</li>
          <li style={def('#7c3aed')}><b>Ruff</b>A linter and formatter in one fast tool, configured in <code>[tool.ruff]</code>: unused imports, undefined names, mutable default arguments, import order and formatting.</li>
          <li style={def('#16a34a')}><b>pre-commit + CI</b>Run Ruff and the type checker on every commit and pull request so style never reaches review.</li>
        </ul>
      </>
    ),
    stage: at(1, <ResolveMovie />),
    takeaway: 'Isolate per project; let tools, not reviewers, enforce style.',
  },
  {
    title: 'pytest: fixtures, scopes, parametrize',
    body: (
      <>
        <p>Fixtures inject setup into tests by name, can depend on other fixtures, and live in <code>conftest.py</code> when shared. <code>@pytest.mark.parametrize</code> turns one test body into one item per input.</p>
        <p>{`With 3 files, 6 tests and one test parametrized over 3 inputs there are ${P.f.items.length} items. A 2-second dataset fixture with scope="function" runs ${P.f.setups} times (${P.f.seconds.toFixed(1)} s); scope="module" runs ${P.m.setups} times (${P.m.seconds.toFixed(1)} s); scope="session" once (${P.s.seconds.toFixed(1)} s). Wider scopes are faster but share state, so only widen scope for read-only fixtures.`}</p>
      </>
    ),
    stage: at(2, <PytestMovie />),
    takeaway: 'Scope expensive read-only fixtures widely; parametrize instead of copy-pasting.',
  },
  {
    title: 'logging, not print',
    body: (
      <>
        <p>{`Unattended jobs need leveled, timestamped, configurable output. Named loggers (logging.getLogger(__name__)) tag each record with its module; levels filter without code changes. Of these ${RECORDS.length} training records, level=INFO emits ${emitted('INFO').length}, DEBUG all ${emitted('DEBUG').length}, WARNING only ${emitted('WARNING').length}.`}</p>
        <p>Configure once at the entry point (<code>basicConfig</code> or a dict config), log in libraries without configuring, and send JSON to the log pipeline in production.</p>
      </>
    ),
    stage: at(3, <LogMovie />),
    takeaway: 'Log with levels and logger names; configure only at the entry point.',
  },
  {
    title: 'Debugging with pdb',
    body: (
      <>
        <ol className="lsn-steps">
          <li><code>breakpoint()</code> drops into pdb at that line: <code>n</code> next, <code>s</code> step in, <code>c</code> continue, <code>p expr</code> print, <code>w</code> stack.</li>
          <li><code>python -m pdb script.py</code> or <code>pytest --pdb</code> opens a post-mortem debugger at the exception, with every local variable of the failing frame.</li>
          <li>Inspect tensor shapes and dtypes there instead of adding print statements and rerunning a long job.</li>
        </ol>
      </>
    ),
    stage: at(4, <PytestMovie />),
    takeaway: 'Post-mortem debugging beats rerunning with prints.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Pin or range?</dt><dd>Applications pin (and lock); libraries declare compatible ranges so they can coexist.</dd></dl>
        <dl className="lsn-qa"><dt>What does ~=1.26 mean?</dt><dd>Compatible release: at least 1.26 and below 2.</dd></dl>
        <dl className="lsn-qa"><dt>How do you share a fixture across files?</dt><dd>Put it in <code>conftest.py</code>; choose its scope by cost and whether it is safe to share.</dd></dl>
        <dl className="lsn-qa"><dt>Why logging over print?</dt><dd>Levels, timestamps, module names, handlers and runtime configuration.</dd></dl>
        <dl className="lsn-qa"><dt>A test fails deep in a pipeline. First move?</dt><dd><code>pytest --pdb</code> to land in the failing frame and inspect the state.</dd></dl>
      </>
    ),
    stage: at(5, <LogMovie />),
    takeaway: 'Locks, venvs, Ruff, pytest scopes, logging, pdb.',
  },
];

export default function PythonTooling({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
