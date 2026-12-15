import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AvailMovie, QueueMovie, StackMovie } from '../three/learn/CsxStackScenes';
import { availability, burst, trace } from '../three/learn/CsxStackSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const full = trace('full RAG answer'), hit = trace('cache hit');
const one = availability(false), two = availability(true);
const sync = burst('synchronous'), q = burst('queue');
const ml = full.hops.find((h) => h.name === 'AI / ML layer');

const FLOW = ['One request', 'Front + API', 'Backend', 'Data + AI', 'Infra + ops', 'Read the map', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="technology ecosystem map flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'One request, every layer',
    body: (
      <>
        <p className="lsn-definition">The <b>AI technology stack</b> is the set of layers a request passes through: application and UI, orchestration (agents, RAG), model APIs or self-hosted models, inference engines, data and vector stores, and the GPU and cloud infrastructure underneath.</p>
        <p><b>In plain words:</b> a single click on a website passes through many layers of software, and this map shows which tool lives at each layer.</p>
        <p>Every production system, AI or not, is built from the same stack: a frontend someone touches, a network that moves bytes, identity and auth, an API contract, backend logic and messaging, a data layer, analytics at scale, the AI/ML layer, the infrastructure that runs it all, and security and operations around everything.</p>
        <p>{`The movie sends one chat request down the stack with illustrative timings. A full RAG answer takes ${full.total} ms, and ${ml?.ms} ms of that is the model. The same question answered from a backend cache takes ${hit.total} ms: the data and model layers are never touched.`}</p>
      </>
    ),
    stage: at(0, <StackMovie />),
    takeaway: 'Each layer exists to get a request to the model and the answer back.',
  },
  {
    title: 'Frontend, network, identity, API',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#f472b6')}><b>Frontend</b>What the user sees: web, mobile, CLI, voice. Deliberately thin on this site.</li>
          <li style={def('#60a5fa')}><b>Network</b>The request/response cycle every layer above depends on.</li>
          <li style={def('#a78bfa')}><b>Identity & auth</b>Who is this (authentication) and what may they do (authorization): API keys, OAuth 2.0, JWTs.</li>
          <li style={def('#34d399')}><b>API layer</b>The contract: REST, GraphQL, gRPC, WebSockets or SSE for streaming tokens.</li>
        </ul>
        <p>These four together cost the full request 65 ms here, small next to the model but paid on every call, cached or not.</p>
      </>
    ),
    stage: at(1, <StackMovie />),
    takeaway: 'The top of the stack is cheap per request but never skipped.',
  },
  {
    title: 'Backend and messaging',
    body: (
      <>
        <p>{`At scale, services should not block on each other. A burst of 60 jobs in 3 seconds hits a worker that finishes 10 per second. Called synchronously with a 2-second client timeout, ${sync.done} finish and ${sync.failed} time out. Put a message queue in between and all ${q.done} finish; the backlog peaks at 30 and drains by second ${q.drainedAt}.`}</p>
        <Tex block>{String.raw`\text{backlog}_{t+1} = \text{backlog}_t + \text{arrivals}_t - \min(\text{capacity}, \cdot)`}</Tex>
        <p>Queues and pub/sub trade immediate answers for durability and smoothing, which suits embeddings, document ingestion and batch scoring.</p>
      </>
    ),
    stage: at(2, <QueueMovie />),
    takeaway: 'A queue turns a burst into a backlog instead of a wall of timeouts.',
  },
  {
    title: 'Data, big data, and the AI/ML layer',
    body: (
      <>
        <p>The data layer keeps state: relational for records and transactions, vector stores for semantic retrieval, graph and NoSQL for their shapes. Big data and analytics (Spark, warehouses, BI) handle scale one database was never built for. The AI/ML layer holds the models and the pipelines that train and serve them.</p>
        <p>{`In the trace, retrieval adds ${full.hops.find((h) => h.name === 'Data layer')?.ms} ms and generation ${ml?.ms} ms. That is why caching, retrieval latency and model choice dominate an AI system's speed, not the API framework.`}</p>
      </>
    ),
    stage: at(3, <StackMovie />),
    takeaway: 'Most of an AI request\'s time sits in retrieval and generation.',
  },
  {
    title: 'Infrastructure, security and operations',
    body: (
      <>
        <p>{`Every layer on the path must be up for the request to succeed, so availabilities multiply. Eight layers at 99.5% to 99.99% each give ${(one.total * 100).toFixed(2)}%, about ${one.downtimeHoursPerYear.toFixed(0)} hours of failed requests a year. Two independent replicas per layer raise it to ${(two.total * 100).toFixed(4)}%, about ${two.downtimeHoursPerYear.toFixed(2)} hours.`}</p>
        <Tex block>{String.raw`A_{\text{path}} = \prod_i A_i, \qquad A_{\text{2 replicas}} = 1 - (1 - A)^2`}</Tex>
        <p>Containers, orchestration, infrastructure-as-code and CI/CD make those replicas reproducible; observability, monitoring and deployment strategy catch the failures that remain. Platform engineering (Backstage, Crossplane) is the niche layer past this one.</p>
      </>
    ),
    stage: at(4, <AvailMovie />),
    takeaway: 'Serial layers multiply failure; redundancy is what infrastructure is for.',
  },
  {
    title: 'Reading the map',
    body: (
      <>
        <p>Not every system needs every layer at depth. A prototype RAG demo barely touches infrastructure-as-code; a first product may not need a queue yet. Use the map to see which layer a problem lives in and which page covers it, then add a layer when a number (a timeout rate, a downtime budget, a latency target) says you need it.</p>
      </>
    ),
    stage: at(5, <QueueMovie />),
    takeaway: 'Add layers when measurements demand them, not up front.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Where does a RAG request spend its time?</dt><dd>{`Mostly generation (${ml?.ms} of ${full.total} ms here), then retrieval; a cache hit skips both (${hit.total} ms).`}</dd></dl>
        <dl className="lsn-qa"><dt>Authentication vs authorization?</dt><dd>Who you are vs what you are allowed to do.</dd></dl>
        <dl className="lsn-qa"><dt>Why put a queue in front of a slow worker?</dt><dd>{`Bursts become backlog instead of timeouts: ${q.done}/60 vs ${sync.done}/60 completed here.`}</dd></dl>
        <dl className="lsn-qa"><dt>Eight serial dependencies at 99.5% to 99.99% each: system availability?</dt><dd>{`Roughly their product, ${(one.total * 100).toFixed(2)}% here; add replicas or remove dependencies from the hot path.`}</dd></dl>
        <dl className="lsn-qa"><dt>Which layer owns streaming tokens to the browser?</dt><dd>The API layer, with SSE or WebSockets.</dd></dl>
      </>
    ),
    stage: at(6, <AvailMovie />),
    takeaway: 'Trace the request, multiply the availabilities, queue the bursts.',
  },
];

export default function LcTechnologyEcosystemMap({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
