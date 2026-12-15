import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { Sd2CanaryMovie, Sd2RollingMovie } from '../three/learn/Sd2DeployScenes';
import { canaryStream, noFailureSeen, PAGE, rolling } from '../three/learn/Sd2DeployModel';
import { sd2Pct } from '../three/learn/Sd2Util';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const C1 = canaryStream(0.01), C10 = canaryStream(0.1);
const R3 = rolling(10, 2, 1, 3), R8 = rolling(10, 2, 1, 8);

const FLOW = ['Pick strategy', 'Cohorts', 'Quiet canary', 'Capacity', 'Rollback', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="deployment strategies flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Match the strategy to the failure you need to limit',
    body: (
      <>
        <p className="lsn-definition"><b>Deployment strategies</b> control how a new version replaces the old one: <b>rolling</b> (replace instances gradually), <b>blue–green</b> (switch traffic between two full environments), <b>canary</b> (send a small share of traffic first) and feature flags, all designed to be reversible.</p>
        <p><b>In plain words:</b> release new code to a few users first, watch it, and keep a safe way back.</p>
        <ul className="lsn-defs">
          <li style={def('#64748b')}><b>Rolling</b>Replace instances gradually; old and new run together, so they must be compatible.</li>
          <li style={def('#2563eb')}><b>Blue/green</b>Prepare a second environment and switch traffic; a clean routing reversal if state is shared compatibly.</li>
          <li style={def('#d97706')}><b>Canary</b>Expose a controlled cohort, compare outcomes, then expand.</li>
          <li style={def('#7c3aed')}><b>Shadow</b>Copy work to the new path without making it authoritative; it must not repeat side effects.</li>
        </ul>
        <p>These are tools to combine, not maturity levels. Choose by the harm a bad change could do.</p>
      </>
    ),
    stage: at(0, <Sd2CanaryMovie />),
    takeaway: 'Pick exposure and reversal mechanisms from the actual risk.',
  },
  {
    title: 'Compare rates within cohorts',
    body: (
      <>
        <p>{`The page's numbers: canary ${PAGE.canBad}/${PAGE.canN} = 5% errors, baseline ${PAGE.baseBad}/${PAGE.baseN} = 0.1%, combined ${sd2Pct(PAGE.global, 2)}. A global alarm at 1% never fires.`}</p>
        <p>{`The stage simulates 10,000 requests. With 10% canary traffic the global rate is ${sd2Pct(C10.globalRate, 2)}; with 1% canary traffic it is ${sd2Pct(C1.globalRate, 2)} although the canary itself fails ${sd2Pct(C1.canRate, 1)}. The smaller the canary, the more the average hides it. Switch to the cohort view.`}</p>
        <Tex block>{String.raw`r_{\text{global}} = s\, r_{\text{canary}} + (1-s)\, r_{\text{base}}`}</Tex>
      </>
    ),
    stage: at(1, <Sd2CanaryMovie />),
    takeaway: 'Judge a canary against a comparable baseline cohort, never the fleet average.',
  },
  {
    title: 'A quiet canary is weak evidence',
    body: (
      <>
        <p>{`If the canary fails 5% of requests independently, the chance of seeing zero failures is ${sd2Pct(noFailureSeen(0.05, 20))} after 20 requests and ${sd2Pct(noFailureSeen(0.05, 100), 2)} after 100. Short, low-traffic canaries pass broken builds.`}</p>
        <p>Define stop and expand rules before the rollout, check that the canary sees representative traffic (routes, tenants, cold caches, old data), and compare latency and business invariants, not only error rates.</p>
      </>
    ),
    stage: at(2, <Sd2CanaryMovie />),
    takeaway: 'Zero errors on few requests proves little; decide evidence thresholds up front.',
  },
  {
    title: 'Capacity and readiness bound the transition',
    body: (
      <>
        <p>{`A Kubernetes RollingUpdate with 10 replicas, maxSurge 2 and maxUnavailable 1 runs at most ${Math.max(...R3.map((x) => x.total))} pods and keeps at least ${Math.min(...R3.map((x) => x.ready))} ready. With new pods ready 3 ticks after start the rollout takes ${R3.length} ticks; with an 8-tick startup it takes ${R8.length}.`}</p>
        <p>Readiness must mean “can serve this traffic”, not a fixed sleep. Old pods still drain in-flight work after they stop receiving new requests, so budget both phases.</p>
      </>
    ),
    stage: at(3, <Sd2RollingMovie />),
    takeaway: 'maxSurge and maxUnavailable bound capacity; real readiness bounds speed.',
  },
  {
    title: 'Rollback requires compatible state',
    body: (
      <>
        <p>Routing back to old code does not undo data the new code wrote. If v2 stores a new enum value v1 cannot read, rollback fails exactly when you need it. Use <b>expand/contract</b>:</p>
        <ol className="lsn-steps">
          <li>Expand: add the new column or format; both versions tolerate it.</li>
          <li>Deploy code that reads both and writes the new form; backfill old rows.</li>
          <li>Only after every reader (including queued jobs) is new: contract, remove the old form.</li>
        </ol>
        <p><code>kubectl rollout undo</code> restores a pod template, not database contents or sent emails.</p>
      </>
    ),
    stage: at(4, <Sd2RollingMovie />),
    takeaway: 'Expand first, contract last; a code rollback is not a data rollback.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Canary 5% errors, fleet 0.59%. Is the release healthy?</dt><dd>No. Compare the canary with a comparable baseline cohort (0.1%); the fleet average dilutes the canary by its traffic share.</dd></dl>
        <dl className="lsn-qa"><dt>Blue/green vs canary?</dt><dd>Blue/green switches all traffic between two full environments; canary exposes a small cohort first and expands on evidence.</dd></dl>
        <dl className="lsn-qa"><dt>What do maxSurge and maxUnavailable control?</dt><dd>How many extra pods may exist and how many may be not-ready during the rollout: the capacity envelope of the transition.</dd></dl>
        <dl className="lsn-qa"><dt>Why can a rollback fail?</dt><dd>The new version changed state (schema, enum, event format) the old version cannot read. Use expand/contract migrations.</dd></dl>
        <dl className="lsn-qa"><dt>What is the danger of a shadow deployment?</dt><dd>Duplicated side effects (charges, notifications) unless the shadow path's effects are isolated or suppressed.</dd></dl>
      </>
    ),
    stage: at(5, <Sd2CanaryMovie />),
    takeaway: 'Exposure, cohort evidence, capacity envelope, compatible state.',
  },
];

export default function LcDeploymentStrategies({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
