import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MODEL_ROUTING, ModelMovie, ROUTED, RouterMovie, SUP, SupervisorMovie, THRESHOLD } from '../three/learn/RoutingScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pc = (v: number) => `${(v * 100).toFixed(1)}%`;
const single = ROUTED.slice(0, 6);
const argmaxRight = single.filter((r) => r.best === r.expected).length;
const fallbacks = single.filter((r) => r.got === 'fallback').length;
const mixed = ROUTED[6];
const M = MODEL_ROUTING;

const FLOW = ['Who handles it', 'Routers', 'Multi-issue', 'Supervisor loop', 'Model routing', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="routing and supervisor flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Two patterns, one question: who handles this?',
    body: (
      <>
        <p className="lsn-definition"><b>Routing</b> sends each request to the most suitable model, prompt or agent based on its content. The <b>supervisor pattern</b> puts one coordinating agent in charge of several specialist agents: it delegates sub-tasks, collects results and decides what happens next.</p>
        <p><b>In plain words:</b> a front desk decides which helper should take each request, and a manager checks the work as it goes.</p>
        <p>Once a system has more than one specialist, something must decide who handles each request. The difference between the two patterns is whether anyone reads a result before the system answers.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Router</b>A preprocessing step: classify once, dispatch to one handler, return its answer. A receptionist.</li>
          <li style={def('#7c3aed')}><b>Supervisor</b>An agent whose tools are other agents: call one, read the result, decide whether to call another or finish. A project manager.</li>
        </ul>
        <p>A router is not a worse supervisor. It structurally cannot notice a request needs a second specialist, and that is exactly why it is cheap.</p>
      </>
    ),
    stage: at(0, <SupervisorMovie />),
    takeaway: 'Router: classify once. Supervisor: loop over specialists, reading each result.',
  },
  {
    title: 'Routers: rules, embeddings, or an LLM call',
    body: (
      <>
        <p>Three classifiers, in rising cost and flexibility: <b>rules</b> (keywords, form fields; free and brittle), <b>embedding similarity</b> (compare to example requests per route; no model call), and <b>an LLM call</b> with structured output. Whichever you use, add a <b>fallback</b> threshold below which a request goes to a general agent or a person.</p>
        <Tex block>{String.raw`\text{route}(x) = \arg\max_r \cos\big(e(x),\ \bar e_r\big), \quad \text{fallback if } \max < \tau`}</Tex>
        <p>{`The stage runs the page's three routes on toy character-trigram vectors, not a real sentence model. Honest result: the best-scoring route is right for ${argmaxRight} of 6 single-topic requests and ${fallbacks} fall below τ = ${THRESHOLD}. The page's MiniLM embeddings get all 6, including "subscription renewed" with no shared words: surface-form vectors are why semantic embeddings exist.`}</p>
      </>
    ),
    stage: at(1, <RouterMovie />),
    takeaway: 'Embedding routers need real semantic embeddings and a fallback threshold.',
  },
  {
    title: 'The multi-issue request',
    body: (
      <>
        <p>{`Request #7, "${mixed.text}", needs billing and technical. A router can only pick one: here billing (${mixed.scores.billing.toFixed(2)}) over technical (${mixed.scores.technical.toFixed(2)}); the page's MiniLM router picked technical. Either way, half the request is dropped silently, and the customer writes back.`}</p>
        <p>Two fixes: let the router return several routes and run each specialist, or use a supervisor.</p>
      </>
    ),
    stage: at(2, <RouterMovie />),
    takeaway: 'Single-label routing drops the second issue of a mixed request.',
  },
  {
    title: 'The supervisor loop, run',
    body: (
      <>
        <p>{`The stage replays the page's LangGraph supervisor. It runs ${SUP.supervisorCalls} times: before the first specialist, after billing, after technical. Each time it sees the findings so far. Both halves get answered: "${SUP.findings[0]}" and "${SUP.findings[1]}".`}</p>
        <p>{`The cost is visible: ${SUP.supervisorCalls} supervisor decisions plus 2 specialist calls, against one classification plus one specialist for a router. In a tool-calling supervisor each worker is a tool with a name and description; a handoff is the middle option, where the agent in charge transfers control and steps aside.`}</p>
      </>
    ),
    stage: at(3, <SupervisorMovie />),
    takeaway: `Supervisor = ${SUP.supervisorCalls} model decisions for a two-issue request; router = 1.`,
  },
  {
    title: 'Routing between models',
    body: (
      <>
        <p>The same idea one level down: <b>model routers</b> (RouteLLM) send easy requests to a cheap model, <b>cascades</b> (FrugalGPT) try the cheap model and escalate when a check rejects, and <b>effort settings</b> route within one reasoning model.</p>
        <p>{`Toy simulation: difficulty uniform in [0, 1]; the small model solves below 0.6, the big one below 0.95 at 15× the cost; the cascade's check catches 90% of small-model failures. All-big: ${pc(M.big.quality)} at cost ${M.big.cost.toFixed(1)}. All-small: ${pc(M.small.quality)} at 1. Cascade: ${pc(M.cascade.quality)} at ${M.cascade.cost.toFixed(2)}.`}</p>
        <p>The missing quality is the 10% of failures the check misses: a hard request sent to a small model fails quietly. Measure quality per route on an evaluation set.</p>
      </>
    ),
    stage: at(4, <ModelMovie />),
    takeaway: `Cascade: ${pc(M.cascade.quality)} quality at ${(M.cascade.cost / M.big.cost * 100).toFixed(0)}% of all-big cost on this toy.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Router vs supervisor?</dt><dd>A router classifies once and returns one handler's answer; a supervisor loops, reading each specialist's result before deciding the next step.</dd></dl>
        <dl className="lsn-qa"><dt>15% of messages contain two issues. What do you change?</dt><dd>Use a supervisor, or a multi-label router that runs every matched specialist. More examples or a higher threshold do not fix it.</dd></dl>
        <dl className="lsn-qa"><dt>Why add a fallback threshold?</dt><dd>Low-similarity requests should go to a general agent or a human instead of the wrong specialist.</dd></dl>
        <dl className="lsn-qa"><dt>How does a cascade save money?</dt><dd>Most requests are easy and stop at the cheap model; only rejected answers escalate to the strong model.</dd></dl>
        <dl className="lsn-qa"><dt>Should you default to a supervisor to be safe?</dt><dd>No. Every supervisor step is a model call; measure how often requests need several specialists first.</dd></dl>
      </>
    ),
    stage: at(5, <ModelMovie />),
    takeaway: 'Route cheaply, supervise when requests span specialists, cascade models.',
  },
];

export default function RoutingAndSupervisor({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
