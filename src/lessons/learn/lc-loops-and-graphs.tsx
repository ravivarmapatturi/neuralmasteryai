import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DAG, EdgesMovie, GRAPH_RUN, GraphRunMovie, RETRY, RetryMovie, SEQ } from '../three/learn/LoopsGraphsScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const r30 = RETRY[1], r50 = RETRY[2];

const FLOW = ['Loop vs graph', 'Node types', 'Real edges', 'Return unit', 'Gate actions', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="loops and graphs flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'A loop makes one unit correct; a graph coordinates units',
    body: (
      <>
        <p className="lsn-definition">An <b>agent graph</b> models an agent workflow as nodes (model calls, tools, checks) connected by edges, including loops and conditional branches, so control flow is explicit, inspectable and resumable, as in LangGraph.</p>
        <p><b>In plain words:</b> a loop keeps fixing one piece of work until it is right, and a graph decides which piece runs next.</p>
        <p>A <b>loop</b> is produce → check → correct → repeat, until a <i>real</i> pass/fail condition holds: a test, a schema, a citation that resolves. "Looks good" is not a check, and "no error was raised" is not evidence either.</p>
        <p>A <b>graph</b> sits above the loop. It decides which units of work exist, in what order they run, and which run in parallel. Loops live inside nodes; graphs live between them. A graph with no real loop inside its nodes just ships unverified work faster.</p>
      </>
    ),
    stage: at(0, <GraphRunMovie />),
    takeaway: 'Loop = one unit made correct by a real check. Graph = which units, what order, what runs in parallel.',
  },
  {
    title: 'Four node types, run for real',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Splitter</b>Cuts the task into units. Split along the wrong dimension and every node downstream inherits it.</li>
          <li style={def('#7c3aed')}><b>Worker</b>Does one unit from its own isolated context.</li>
          <li style={def('#64748b')}><b>Code node</b>Merge, rank, dedupe, diff: deterministic, no model call.</li>
          <li style={def('#f59e0b')}><b>Gate</b>A real pass/fail rule deciding whether a unit is accepted and, if not, where it goes.</li>
        </ul>
        <p>{`The stage replays the page's LangGraph run: three sections go out, the gate rule is "every section cites a source", pricing forgets its citation once. Total: ${GRAPH_RUN.calls} worker calls (overview ${GRAPH_RUN.attempts.overview}, pricing ${GRAPH_RUN.attempts.pricing}, risks ${GRAPH_RUN.attempts.risks}).`}</p>
      </>
    ),
    stage: at(1, <GraphRunMovie />),
    takeaway: 'Splitter, worker, code node, gate; the gate is a program-checkable rule.',
  },
  {
    title: 'Real edges vs fake edges',
    body: (
      <>
        <p>An arrow is a real edge only if you can name the variable or artifact that crosses it: the thing node B cannot start without. "Do X, then Y" written in that order is not an edge by itself.</p>
        <p>{`The stage schedules the same five tasks twice. Following the typed order, the run ends at t = ${SEQ.makespan}. Keeping only real edges (both summaries need the docs, the compare needs both summaries; the header needs nothing), it ends at t = ${DAG.makespan}: the length of the longest dependency chain.`}</p>
      </>
    ),
    stage: at(2, <EdgesMovie />),
    takeaway: `Remove fake edges: ${SEQ.makespan} → ${DAG.makespan} time units on this toy, same work.`,
  },
  {
    title: 'Return the unit, not the batch',
    body: (
      <>
        <p>On rejection there are two return paths. The <b>short correction edge</b> sends the failed unit back to its worker with the reason: it fixes this run. The <b>long learning edge</b> turns the lesson into a constraint in the splitter's brief: it fixes future runs.</p>
        <p>When one of several parallel units fails, send back only that unit. With failure rate p per attempt and n units:</p>
        <Tex block>{String.raw`E[\text{calls}]_{\text{unit}} = \frac{n}{1-p}, \qquad E[\text{calls}]_{\text{batch}} = \frac{n}{(1-p)^n}`}</Tex>
        <p>{`At p = 30% and n = 3 that is ${r30.unit.toFixed(2)} vs ${r30.batch.toFixed(2)} calls in simulation; at 50% it is ${r50.unit.toFixed(2)} vs ${r50.batch.toFixed(2)}. Batch retry grows exponentially because every redo is another chance for a unit that had passed to fail.`}</p>
      </>
    ),
    stage: at(3, <RetryMovie />),
    takeaway: 'Batch retry costs n/(1−p)^n; unit retry costs n/(1−p).',
  },
  {
    title: 'Gate on reversibility, not confidence',
    body: (
      <>
        <p>Self-reported confidence is the weakest gate signal: it is the one output the model itself controls, and wrong answers come with high confidence too. Gate on <b>blast radius</b> instead:</p>
        <ol className="lsn-steps">
          <li><b>Reversible and contained</b> (a draft, a local branch): a passing check is enough.</li>
          <li><b>Reversible but wide</b> (a shared branch, a staged deploy): deterministic checks and a clean trajectory.</li>
          <li><b>Hard to reverse</b> (a migration, a deletion, money): a human approves, and only here.</li>
        </ol>
        <p>Also know which graph you mean: LangGraph usually models one agent's internals (micro); a macro graph has whole agents as nodes. And every loop needs an exit bound: a maximum number of attempts, then escalate.</p>
      </>
    ),
    stage: at(4, <GraphRunMovie />),
    takeaway: 'Human approval belongs at the irreversible step only.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Loop vs graph in one line each?</dt><dd>A loop makes one unit pass a real check; a graph decides which units exist, their order and what runs in parallel.</dd></dl>
        <dl className="lsn-qa"><dt>How do you tell a real edge from a fake one?</dt><dd>Name the variable or artifact that crosses it. If you cannot, run the two steps in parallel.</dd></dl>
        <dl className="lsn-qa"><dt>Why return only the failed unit?</dt><dd>{`Expected calls are n/(1−p) instead of n/(1−p)^n; for 3 units at 30% failure, about ${r30.eu.toFixed(1)} vs ${r30.eb.toFixed(1)}, and batch retries may not converge.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why not gate on model confidence?</dt><dd>It is not independent of the model being checked. Use deterministic checks and gate by how reversible the action is.</dd></dl>
        <dl className="lsn-qa"><dt>Short vs long return edge?</dt><dd>Short sends the unit back with the reason (fixes this run); long feeds a constraint back to the splitter (fixes future runs).</dd></dl>
      </>
    ),
    stage: at(5, <RetryMovie />),
    takeaway: 'Real checks, real edges, unit retries, reversibility gates.',
  },
];

export default function LoopsAndGraphs({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
