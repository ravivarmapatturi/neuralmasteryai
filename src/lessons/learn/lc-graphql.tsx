import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { Sd2AlignMovie, Sd2ResolverMovie } from '../three/learn/Sd2GraphqlScenes';
import { ALTERNATING, backendCalls, batchResult, DISTINCT, queryCost } from '../three/learn/Sd2GraphqlModel';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const n = (ids: number[], s: 'naive' | 'memo' | 'batch') => backendCalls(ids, s).length;
const zipWrong = batchResult(false).filter((v, i) => v !== batchResult(true)[i]).length;

const FLOW = ['Resolver tree', 'N+1', 'Batching', 'Nullability', 'Cost bounds', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="graphql flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'A selection set becomes a resolver tree',
    body: (
      <>
        <p className="lsn-definition"><b>GraphQL</b> is a query language for APIs in which clients ask for exactly the fields they need from a typed schema in one request; the server runs a <b>resolver</b> per field, so resolver work must be bounded (batching, depth limits) to avoid expensive queries.</p>
        <p><b>In plain words:</b> the client asks for exactly the fields it wants, and the server fetches each piece without doing extra trips.</p>
        <p>A client asks for <code>{'orders(first: 10) { id owner { name } }'}</code>. That is one HTTP request, but the server runs a tree of resolvers:</p>
        <ul className="lsn-defs">
          <li style={def('#4f46e5')}><b>Selection set</b>The fields requested at one point in the graph.</li>
          <li style={def('#c2410c')}><b>Resolver</b>The function that produces one field's value, using its parent, arguments, auth context or another service.</li>
        </ul>
        <p>The <code>orders</code> resolver returns 10 parents, and the <code>owner</code> resolver then runs once per order.</p>
      </>
    ),
    stage: at(0, <Sd2ResolverMovie />),
    takeaway: 'One request can mean many resolver calls; count the backend work.',
  },
  {
    title: 'The N+1 problem, measured',
    body: (
      <>
        <p>{`Ten orders whose owners alternate between users 1 and 2. A naive owner resolver makes 1 list call + 10 owner calls = ${n(ALTERNATING, 'naive')} backend calls. A request-scoped memo makes ${n(ALTERNATING, 'memo')}. A DataLoader batch collects all keys in one tick and makes ${n(ALTERNATING, 'batch')}.`}</p>
        <p>{`With 10 distinct owners, memoization saves nothing (${n(DISTINCT, 'memo')} calls) while batching still needs ${n(DISTINCT, 'batch')}.`}</p>
        <Tex block>{String.raw`\text{naive} = 1 + N, \quad \text{memo} = 1 + |\text{unique}|, \quad \text{batch} = 1 + 1`}</Tex>
      </>
    ),
    stage: at(1, <Sd2ResolverMovie />),
    takeaway: 'Batch per request: 11 calls become 2.',
  },
  {
    title: 'Batching changes work, not meaning',
    body: (
      <>
        <p>{`A batch function receives keys [2, 1, 2, 99] and must return exactly four results in that order, including null for the missing 99. The database returns rows in its own order. Zipping them positionally gives ${zipWrong} of 4 wrong owners; mapping rows by id gives the right answer.`}</p>
        <p>Scope loaders to the request and its authorization context: a global loader keyed only by <code>customer 7</code> can hand one tenant's record to another.</p>
      </>
    ),
    stage: at(2, <Sd2AlignMovie />),
    takeaway: 'Return one result per key, in key order; key loaders by tenant + id.',
  },
  {
    title: 'Nullability defines error propagation',
    body: (
      <>
        <p>GraphQL can return partial data plus an <code>errors</code> array. A failed nullable field becomes null and the rest survives; a failed non-null field propagates null up to the nearest nullable parent, possibly wiping a whole list.</p>
        <p>So a 200 status says little: clients and dashboards must read <code>data</code> and <code>errors</code>. Schema validation proves the query is well formed, not that the caller may see each object; authorize at the resource.</p>
      </>
    ),
    stage: at(3, <Sd2AlignMovie />),
    takeaway: 'Choose nullability from what clients need; 200 OK can still carry errors.',
  },
  {
    title: 'Bound cost before and during execution',
    body: (
      <>
        <p>{`Depth limits do not bound width. With one unit per list and per resolved object, orders(first:10) { owner } costs ${queryCost(10, 0, false)}. Nest owner { orders(first:10) } and it costs ${queryCost(10, 10, true)}; at first:100 on both levels it costs ${queryCost(100, 100, true).toLocaleString('en-US')} — still only depth 3.`}</p>
        <p>Enforce pagination limits on every connection, cap aliases, compute a cost estimate before running, and consider persisted (reviewed) operations. Cursors must carry ordering and tenant scope.</p>
      </>
    ),
    stage: at(4, <Sd2ResolverMovie />),
    takeaway: 'Limit cost (width × depth), not just depth.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is the N+1 problem in GraphQL?</dt><dd>A list resolver returns N parents and a child resolver makes one backend call per parent: 1 + N calls for one query.</dd></dl>
        <dl className="lsn-qa"><dt>How does DataLoader fix it?</dt><dd>It collects keys requested in the same tick, makes one batch call, and maps results back by key, with a per-request cache.</dd></dl>
        <dl className="lsn-qa"><dt>Why must a loader be request-scoped?</dt><dd>Its cache holds records fetched under one user's permissions; sharing it across requests can leak data between users or tenants.</dd></dl>
        <dl className="lsn-qa"><dt>Is a depth limit enough to protect the server?</dt><dd>No. Width (first: 1000), aliases and nested lists multiply cost; use a cost model and pagination limits.</dd></dl>
        <dl className="lsn-qa"><dt>Why is HTTP caching harder with GraphQL?</dt><dd>Many different queries share one endpoint (often POST); cache keys must include operation, variables and identity.</dd></dl>
      </>
    ),
    stage: at(5, <Sd2AlignMovie />),
    takeaway: 'Count resolver work, batch by key, scope by auth, bound cost.',
  },
];

export default function LcGraphql({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
