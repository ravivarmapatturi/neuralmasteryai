import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CanaryMovie, DRIFT, DagMovie, DriftMovie } from '../three/learn/OpsArchScenes';
import { canary, lineage } from '../three/learn/OpsArchSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const BAD = canary(0.03), GOOD = canary(0.01);
const badLast = BAD.at(-1)!, goodLast = GOOD.at(-1)!;
const retrains = DRIFT.filter((d) => d.retrain).map((d) => d.week);

const FLOW = ['Graph', 'Lineage', 'Platform', 'Canary', 'Retrain', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="mlops architecture and roadmap flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The end-to-end architecture is a graph',
    body: (
      <>
        <p className="lsn-definition"><b>MLOps</b> is the practice of deploying and maintaining machine-learning models in production reliably: automated pipelines for data, training and deployment, model registries, monitoring for drift and performance, and retraining.</p>
        <p><b>In plain words:</b> every step from raw data to a live model is connected, so you can trace and update it safely.</p>
        <p>Every MLOps page you have read is one stage of one pipeline: versioned data, features, a tracked training run, the model registry, CI checks, a canary, serving and monitoring. Each arrow means “this stage needs that output”.</p>
        <p>Because it is a directed acyclic graph, a run order always exists: Kahn’s algorithm repeatedly takes a stage whose inputs are all ready. That is what an orchestrator does for you.</p>
      </>
    ),
    stage: at(0, <DagMovie />),
    takeaway: 'Data → features → train → registry → CI → canary → serving → monitoring.',
  },
  {
    title: 'Lineage: what produced this prediction?',
    body: (
      <>
        <p>{`Walk the edges backwards from serving and you reach ${lineage(6).length} upstream stages. If each one records a version (data v7, train run 42, the CI run, the canary decision), any production prediction can be traced to the exact model, data and code that made it.`}</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Lineage</b>Model version + data version + code version + pipeline run, per prediction.</li>
          <li style={def('#2563eb')}><b>Why it matters</b>Debugging, audits, and the deletion requests covered in governance.</li>
        </ul>
      </>
    ),
    stage: at(1, <DagMovie />),
    takeaway: 'Record a version at every stage so lineage is a graph walk, not archaeology.',
  },
  {
    title: 'From MLOps to platform engineering',
    body: (
      <>
        <p>One team building one model needs the tools. Several teams need them built <i>once</i> and offered as self-service: a training platform, an inference platform, shared experiment and evaluation tracking, GPU orchestration, a developer interface, and organisation-wide governance, lineage, cost, secrets and observability.</p>
        <p>Kubeflow is the reference picture of that platform on Kubernetes. The signal you need it: the same pipeline being rebuilt by the third team.</p>
      </>
    ),
    stage: at(2, <DagMovie />),
    takeaway: 'Platforms pay off when many teams repeat the same pipeline.',
  },
  {
    title: 'Release safely: the canary',
    body: (
      <>
        <p>The release step sends 5% of traffic to the candidate and compares error rates with a two-proportion z-test every 2,000 requests:</p>
        <Tex block>{String.raw`z = \frac{\hat p_c - \hat p_b}{\sqrt{\hat p(1-\hat p)\left(\tfrac{1}{n_c}+\tfrac{1}{n_b}\right)}}`}</Tex>
        <p>{`A candidate with 3% errors is rolled back after ${badLast.req.toLocaleString('en-US')} requests (z = ${badLast.z.toFixed(2)}). A candidate equal to the baseline runs all ${goodLast.req.toLocaleString('en-US')} requests and is promoted (z = ${goodLast.z.toFixed(2)}). Note how slowly evidence arrives: early batches of the bad model looked fine, because 5% of 2,000 is only 100 requests.`}</p>
      </>
    ),
    stage: at(3, <CanaryMovie />),
    takeaway: 'A canary is a statistical test on a small traffic slice, with a rollback rule fixed in advance.',
  },
  {
    title: 'Close the loop: drift-triggered retraining',
    body: (
      <>
        <p>{`Capstone 2 is a DAG that checks drift on a schedule. Here a feature’s mean drifts 0.08 standard deviations a week; the Population Stability Index against the training data crosses 0.2 in week ${retrains[0]}, the pipeline retrains, resets the reference, and fires again in week ${retrains[1]}.`}</p>
        <Tex block>{String.raw`\mathrm{PSI} = \sum_i (q_i - p_i)\ln\frac{q_i}{p_i}`}</Tex>
        <p>The learning order follows the same graph: foundations, data, experimentation, serving v1, automation, scale, LLM serving, hardening. Learn Priority 1 (Git, tests, DVC, MLflow, Docker) before Kubernetes or FSDP.</p>
      </>
    ),
    stage: at(4, <DriftMovie />),
    takeaway: 'Monitoring feeds back into training; build the stack in priority order.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Sketch an end-to-end ML system.</dt><dd>Versioned data → features → tracked training → registry → CI → canary → serving → monitoring, with monitoring feeding retraining.</dd></dl>
        <dl className="lsn-qa"><dt>What is lineage and how do you get it?</dt><dd>The chain of versions behind a prediction; record a version at every stage so you can walk the graph backwards.</dd></dl>
        <dl className="lsn-qa"><dt>How does a canary decide?</dt><dd>Compare a metric on a small traffic slice with the baseline using a pre-set statistical rule; roll back if it is significantly worse.</dd></dl>
        <dl className="lsn-qa"><dt>When does a team need an ML platform?</dt><dd>When several teams rebuild the same training, serving and governance pieces; centralise them as self-service.</dd></dl>
        <dl className="lsn-qa"><dt>What would you learn first?</dt><dd>Engineering foundations, data versioning, MLflow and Docker; then serving, orchestration, CI/CD and one cloud.</dd></dl>
      </>
    ),
    stage: at(5, <CanaryMovie />),
    takeaway: 'Graph, lineage, canary, feedback loop, priority order.',
  },
];

export default function MlopsArchitecture({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
