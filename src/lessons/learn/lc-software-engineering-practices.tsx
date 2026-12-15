import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DdminMovie, ObserverMovie, ProfileMovie, SuiteMovie } from '../three/learn/CsxSwePracticeScenes';
import { BIG_INPUT, VAL_LOSS, ddmin, runObservers, sampleProfile, stepTiming, suite } from '../three/learn/CsxSwePracticeSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const es = runObservers(true);
const pyr = suite('pyramid'), inv = suite('inverted');
const p40 = sampleProfile(7, 25), p400 = sampleProfile(7, 2.5);
const g0 = stepTiming(0), g1 = stepTiming(1), g4 = stepTiming(4);
const dd = ddmin(BIG_INPUT);
const pc = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;

const FLOW = ['Patterns', 'Test pyramid', 'Flaky tests', 'Profile first', 'GPU utilization', 'Debugging', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="software engineering practices flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Design patterns exist to reduce coupling',
    body: (
      <>
        <p className="lsn-definition"><b>Software engineering practices</b> are the habits that keep code correct and maintainable: design patterns for structure, automated tests for behaviour, profiling for performance, and minimal reproductions for debugging.</p>
        <p><b>In plain words:</b> good engineering habits keep code easy to change, catch bugs with many quick tests, and find slowness by measuring before changing anything.</p>
        <p>Strategy puts interchangeable algorithms behind one interface: SGD, Adam and AdamW all expose step(), so swapping one is a one-line change. Factory centralises creation: build_model(config) returns the right architecture, so a YAML value picks the model.</p>
        <p>{`Observer lets code subscribe to events without the source knowing who listens. In the movie, the loop only announces on_epoch_end. A logger prints, a checkpoint callback saves whenever validation loss improves, and adding an early-stopping subscriber ends the run at epoch ${es.stoppedAt} of ${VAL_LOSS.length}, after two epochs without beating ${es.best}. The loop did not change.`}</p>
        <ul className="lsn-defs">
          <li style={def('#a855f7')}><b>Decorator</b>Wraps behaviour around a function: @torch.no_grad().</li>
          <li style={def('#dc2626')}><b>Singleton</b>One global instance; useful for a connection pool, but hidden global state hurts tests.</li>
        </ul>
      </>
    ),
    stage: at(0, <ObserverMovie />),
    takeaway: 'A pattern is good when one piece can change without editing the others.',
  },
  {
    title: 'The testing pyramid: many fast, few slow',
    body: (
      <>
        <p>{`Unit tests take milliseconds, integration tests seconds, end-to-end tests tens of seconds. The pyramid (400 / 40 / 5) runs in ${Math.round(pyr.total)} s. Invert it (20 / 40 / 60) and one run takes ${Math.round(inv.total)} s, about ${Math.round(inv.total / 60)} minutes, so people stop running it.`}</p>
        <p>Test real branching logic and anything that broke before. Skip framework code you do not own and implementation details that break on harmless refactors.</p>
      </>
    ),
    stage: at(1, <SuiteMovie />),
    takeaway: 'Feedback speed decides whether tests get run.',
  },
  {
    title: 'Flaky tests compound',
    body: (
      <>
        <p>{`A test that fails at random is worse than none: it teaches the team to ignore red CI. Flakes multiply across a suite. With flake rates of 0.01% per unit test, 0.2% per integration test and 1% per end-to-end test, the pyramid goes red from flakes alone ${pc(pyr.pFlakyRed, 1)} of the time; the inverted suite ${pc(inv.pFlakyRed, 1)}.`}</p>
        <Tex block>{String.raw`P(\text{red}) = 1 - \prod_i (1 - f_i)^{n_i}`}</Tex>
        <p>Common ML causes: an unseeded RNG, wall-clock timing, exact float comparison. Seed, mock time, compare with a tolerance.</p>
      </>
    ),
    stage: at(2, <SuiteMovie />),
    takeaway: 'Every slow, flaky test multiplies the chance of a meaningless red build.',
  },
  {
    title: 'Profile before optimizing',
    body: (
      <>
        <p>{`A sampling profiler (py-spy) snapshots the stack periodically; an instrumenting profiler (cProfile) records every call. The flame graph draws each function as a bar whose width is its share of samples. With 40 samples, json.loads shows ${pc(p40.leaves[0].estShare)} against a true ${pc(p40.leaves[0].trueShare)}, but augment shows ${pc(p40.leaves[1].estShare, 1)} against ${pc(p40.leaves[1].trueShare)}. With 400 samples augment is ${pc(p400.leaves[1].estShare, 1)}.`}</p>
        <p>Either way the widest bar is JSON parsing inside data loading, not the model: the kind of answer nobody guesses.</p>
      </>
    ),
    stage: at(3, <ProfileMovie />),
    takeaway: 'Sampling is cheap and approximate; take enough samples before trusting small bars.',
  },
  {
    title: '40% GPU utilization usually means waiting',
    body: (
      <>
        <p>{`If each step loads a batch on the CPU for 60 ms and then computes for 40 ms, the GPU is busy ${pc(g0.util)} of the time. One prefetching worker overlaps loading with compute: step ${g1.step} ms, ${pc(g1.util)}. Four workers make loading faster than compute: step ${g4.step} ms, ${pc(g4.util)}.`}</p>
        <Tex block>{String.raw`t_{\text{step}} = \max\!\left(\tfrac{t_{\text{load}}}{w},\, t_{\text{gpu}}\right), \quad \text{util} = \frac{t_{\text{gpu}}}{t_{\text{step}}}`}</Tex>
      </>
    ),
    stage: at(4, <ProfileMovie />),
    takeaway: 'Profile the data path before buying a bigger GPU.',
  },
  {
    title: 'Debugging: reproduce, bisect, isolate',
    body: (
      <>
        <p>Reproduce first: a bug you cannot trigger on demand cannot be fixed with confidence. Bisect over commits (git bisect run with a failing test does it automatically). Then isolate: shrink the failing case until every remaining part is needed.</p>
        <p>{`The movie runs delta debugging on a 16-value input that crashes preprocessing. It keeps any half, or any complement, that still crashes. After ${dd.tests} test runs it is down to ${dd.minimal.length} values, a negative and a NaN: the bug needs both.`}</p>
        <ol className="lsn-steps">
          <li>Split the input into n chunks; keep a chunk that still fails.</li>
          <li>Else keep a complement that still fails.</li>
          <li>Else double n; stop when no single removal still fails.</li>
        </ol>
      </>
    ),
    stage: at(5, <DdminMovie />),
    takeaway: 'A minimal reproduction usually names the cause by itself.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How does Observer help a training framework?</dt><dd>Callbacks like checkpointing and early stopping plug in without the loop knowing about them.</dd></dl>
        <dl className="lsn-qa"><dt>Why not mostly end-to-end tests?</dt><dd>{`Slow (${Math.round(inv.total)} s vs ${Math.round(pyr.total)} s per run here) and flaky (${pc(inv.pFlakyRed)} vs ${pc(pyr.pFlakyRed)} random reds).`}</dd></dl>
        <dl className="lsn-qa"><dt>Sampling or instrumenting profiler in production?</dt><dd>Sampling: low overhead and attachable to a live process; accuracy grows with samples.</dd></dl>
        <dl className="lsn-qa"><dt>The GPU sits at 40%. First move?</dt><dd>{`Profile the input pipeline; overlapping loading with workers took utilization from ${pc(g0.util)} to ${pc(g4.util)} here.`}</dd></dl>
        <dl className="lsn-qa"><dt>200 commits, one regression: how many checks?</dt><dd>About 8 with git bisect, since 2^8 = 256.</dd></dl>
      </>
    ),
    stage: at(6, <ProfileMovie />),
    takeaway: 'Decouple, test at the right tier, measure, then reduce the bug.',
  },
];

export default function LcSoftwareEngineeringPractices({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
