import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { miscBatch, miscCacheLookup } from '../three/learn/MiscOpsMath';
import { MiscBatchMovie, MiscCacheMovie } from '../three/learn/MiscOpsScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const ST = miscBatch('static'), CO = miscBatch('continuous');
const C9 = miscCacheLookup(0.9), C993 = miscCacheLookup(0.993);

const FLOW = ['Pick a server', 'Continuous batching', 'Containers & CI/CD', 'Observe & cache', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="serving mlops flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Serving: pick the server by workload',
    body: (
      <>
        <p className="lsn-definition"><b>Model serving</b> exposes a trained model as a production API; <b>MLOps</b> is the practice of reliably building, deploying, monitoring and retraining ML models, with versioned data and models, CI/CD pipelines, and drift monitoring.</p>
        <p><b>In plain words:</b> serving a model well means keeping the GPU busy (batch requests as they arrive), shipping it like any software (containers, tests, staged rollout) and watching it in production.</p>
        <p>A model in a notebook is not a production system. The serving layer handles batching, versions and scale:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>vLLM</b>PagedAttention and continuous batching; the default for self-hosting open LLMs.</li>
          <li style={def('#ea580c')}><b>TorchServe</b>General PyTorch serving with batching and versioning for non-LLM models.</li>
          <li style={def('#a855f7')}><b>Triton</b>Many frameworks (PyTorch, TensorFlow, ONNX) and many models on shared GPUs.</li>
        </ul>
      </>
    ),
    stage: at(0, <MiscBatchMovie />),
    takeaway: 'LLMs → vLLM; mixed model zoo → Triton; plain PyTorch → TorchServe.',
  },
  {
    title: 'Why continuous batching wins',
    body: (
      <>
        <p>{`Eight requests needing ${'12, 3, 4, 9, 2, 6, 3, 5'} decode steps share 4 slots. Static batching runs the first four until the 12-step request finishes, then the next four: done at step ${ST.total}, mean latency ${ST.meanLatency.toFixed(1)} steps, slots busy ${(ST.util * 100).toFixed(0)}% of the time.`}</p>
        <p>{`Continuous batching admits a waiting request the step a slot frees: done at step ${CO.total}, mean latency ${CO.meanLatency.toFixed(1)}, utilisation ${(CO.util * 100).toFixed(0)}%. Same GPU, same requests; only the scheduler changed.`}</p>
      </>
    ),
    stage: at(1, <MiscBatchMovie />),
    takeaway: 'Schedule per decode step; short requests stop waiting for long ones.',
  },
  {
    title: 'Containers and CI/CD for models',
    body: (
      <>
        <p>Docker freezes the model with its exact runtime so it behaves the same on any cloud; Kubernetes orchestrates replicas. ML CI/CD adds model-specific stages to build-test-deploy:</p>
        <ol className="lsn-steps">
          <li>Retrain on a schedule or when enough new data arrives.</li>
          <li>Evaluation gate: the candidate must beat the current model on held-out metrics.</li>
          <li>Version data, code and model artifacts together; keep a rollback ready.</li>
          <li>Roll out gradually (canary, shadow) and watch live metrics.</li>
        </ol>
      </>
    ),
    stage: at(2, <MiscBatchMovie />),
    takeaway: 'Containerise, gate on evals, version everything, keep rollback.',
  },
  {
    title: 'Observability and semantic caching',
    body: (
      <>
        <p>LLM apps are not deterministic, so observe them: trace every prompt, tool call and response; track tokens and cost per request and user; sample live outputs for judge or human review.</p>
        <p>{`A semantic cache embeds each query and reuses an answer when cosine similarity clears a threshold. At 0.9, "how do refunds work" correctly hits the cached refund answer (${C9[0].sims[0].toFixed(3)}). But "don't cancel my order" scores ${C9[2].sims[1].toFixed(3)} against "cancel my order", higher than the true paraphrase, so it hits too: the opposite answer.`}</p>
        <p>{`Raising the threshold to 0.993 drops the good hit and keeps the bad one (${C993.filter((r) => r.hit).length} hit left). Hit rates run 40-70% on templated agent loops and 10-25% on long-tail chat.`}</p>
      </>
    ),
    stage: at(3, <MiscCacheMovie />),
    takeaway: 'Trace, cost and quality monitoring; semantic caches need intent checks, not just a threshold.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Static vs continuous batching?</dt><dd>Static waits for the whole batch to finish; continuous refills slots after every decode step, raising utilisation and cutting latency.</dd></dl>
        <dl className="lsn-qa"><dt>What makes ML CI/CD different?</dt><dd>Retraining triggers, evaluation gates against the current model, and data/model versioning alongside code.</dd></dl>
        <dl className="lsn-qa"><dt>What should LLM observability capture?</dt><dd>Full traces, token cost per request and user, and sampled quality reviews.</dd></dl>
        <dl className="lsn-qa"><dt>Main risk of semantic caching?</dt><dd>False hits on near-identical text with different meaning (negation, different user, stale policy); scope keys and verify.</dd></dl>
      </>
    ),
    stage: at(4, <MiscCacheMovie />),
    takeaway: 'Batching, gates, traces, careful caching.',
  },
];

export default function LcServingMlops({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
