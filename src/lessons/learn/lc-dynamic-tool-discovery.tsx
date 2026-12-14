import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MISC_PROMPTS, miscRoute, miscStatic, miscToolScores } from '../three/learn/MiscToolsMath';
import { MiscBloatMovie, MiscRouteMovie } from '../three/learn/MiscToolsScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const S200 = miscStatic(200), S10 = miscStatic(10);
const R0 = miscRoute(MISC_PROMPTS[0], 2, ['git_diff']), R1 = miscRoute(MISC_PROMPTS[1], 2);
const SC1 = miscToolScores(MISC_PROMPTS[1]);
const f3 = (v: number) => v.toFixed(3);

const FLOW = ['Tool bloat', 'Saturation', 'Routing', 'Hybrid retrieval', 'Schema pruning', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="dynamic tool discovery flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The cost of tool bloat',
    body: (
      <>
        <p className="lsn-definition"><b>Dynamic tool discovery</b> lets an agent find and load tools at run time, by searching a tool registry or an MCP server's tool list, instead of having every tool definition in its prompt from the start.</p>
        <p><b>In plain words:</b> instead of showing an agent every tool it could ever use, pick the few tools that fit the request and show only those, so the prompt stays small and the model chooses better.</p>
        <p>Every registered tool ships a JSON schema into the prompt on every turn. At about 250 tokens each:</p>
        <Tex block>{String.raw`200 \times 250 = 50{,}000 \text{ tokens/turn}, \qquad 15 \text{ turns} \Rightarrow 750{,}000`}</Tex>
        <p>{`That is $${S200.usd.toFixed(2)} per run at $3 per million input tokens and ${(S200.ctxFrac * 100).toFixed(0)}% of a 128K window spent on static overhead. Ten tools cost only ${S10.perTurn.toLocaleString('en-US')} tokens: below about 8 tools, static injection is the right call.`}</p>
      </>
    ),
    stage: at(0, <MiscBloatMovie />),
    takeaway: 'Schema tokens scale with catalog size × turns.',
  },
  {
    title: 'Saturation: more tools, worse choices',
    body: (
      <>
        <p>Cost is not the only problem. Benchmarks such as BFCL and ToolBench show selection accuracy falling non-linearly once a prompt holds more than 20 to 30 schemas: parameter names collide, near-duplicate docstrings compete, and attention drifts from the task to the catalog.</p>
        <p>Keep active schemas under about 15% of the usable input budget so the agent keeps room to read code and reason.</p>
      </>
    ),
    stage: at(1, <MiscBloatMovie />),
    takeaway: 'Past ~20-30 schemas, the model picks worse; cap schemas at ~15% of input.',
  },
  {
    title: 'Routing: score, then inject top k',
    body: (
      <>
        <p>A registry scores every tool's name, description and tags against the task and injects only the best few, always including pinned tools. The Learn page's router uses set overlap normalised like a cosine:</p>
        <Tex block>{String.raw`\text{score} = \frac{|T_{\text{task}} \cap T_{\text{tool}}|}{\sqrt{|T_{\text{task}}|}\,\sqrt{|T_{\text{tool}}|}}`}</Tex>
        <p>{`For "run unit test suite ... git diff", run_pytest scores ${f3(miscToolScores(MISC_PROMPTS[0])[1].score)} and is injected next to pinned git_diff: ${R0.cost} of ${R0.total} catalog tokens, a ${((1 - R0.cost / R0.total) * 100).toFixed(1)}% cut.`}</p>
      </>
    ),
    stage: at(2, <MiscRouteMovie />),
    takeaway: 'Top-k plus pinned tools; the rest stay dormant.',
  },
  {
    title: 'Why production uses hybrid retrieval',
    body: (
      <>
        <p>{`Switch the task to "upload ... and post an alert". The router picks ${R1.names.join(' and ')} correctly, but look at the hits: sql_query still scores ${f3(SC1[2].score)} from the word "on" alone. Raw overlap has no notion of rare vs common words.`}</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>BM25</b>IDF weighting so "pytest" counts and "on" does not; exact names match.</li>
          <li style={def('#a855f7')}><b>Dense embeddings</b>"check failing tests" finds run_pytest without shared words.</li>
          <li style={def('#16a34a')}><b>Meta-tool</b>A search_tools tool the agent calls when nothing injected fits.</li>
        </ul>
        <p>A gateway such as a dynamic MCP discovery layer runs hybrid BM25 + vector search with a relevance threshold and keeps whole servers (115 AWS tools) dormant until needed.</p>
      </>
    ),
    stage: at(3, <MiscRouteMovie />),
    takeaway: 'Lexical overlap is a baseline; BM25 + embeddings + a search meta-tool is the production shape.',
  },
  {
    title: 'Schema pruning',
    body: (
      <>
        <p>Even selected tools can be trimmed. Hide optional parameters with sensible defaults (cpu_quota, memory_mb) during ordinary steps and keep the required ones; the page's sandbox schema drops from about 380 to 110 tokens, over 70%, and validation errors from misused optional fields disappear.</p>
        <p>Do not prune or route for voice agents where 40 to 100 ms retrieval latency matters: precompute a static subset instead.</p>
      </>
    ),
    stage: at(4, <MiscRouteMovie />),
    takeaway: 'Required params only by default; expand on demand.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>When is static injection fine?</dt><dd>Small agents (under ~8 tools, under ~2,000 tokens) or latency-critical voice paths.</dd></dl>
        <dl className="lsn-qa"><dt>Why pin tools?</dt><dd>Some tools are always needed for the workflow (git_diff in a coding agent); routing must not drop them.</dd></dl>
        <dl className="lsn-qa"><dt>Weakness of plain token overlap?</dt><dd>Stopwords count as matches and synonyms do not; use BM25 IDF and dense embeddings.</dd></dl>
        <dl className="lsn-qa"><dt>What if routing misses the right tool?</dt><dd>Give the agent a search/meta-tool to query the registry itself.</dd></dl>
        <dl className="lsn-qa"><dt>200 tools × 250 tokens × 15 turns costs?</dt><dd>750,000 input tokens, about $2.25 at $3 per million.</dd></dl>
      </>
    ),
    stage: at(5, <MiscBloatMovie />),
    takeaway: 'Bloat math, top-k routing, hybrid retrieval, pruning.',
  },
];

export default function LcDynamicToolDiscovery({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
