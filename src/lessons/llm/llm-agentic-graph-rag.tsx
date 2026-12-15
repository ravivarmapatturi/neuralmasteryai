import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { RagMap } from '../rag/RagStory';
import { AGENT, AgentMovie, bfs, COMMUNITIES, DOCS, GraphMovie, NODES, ONE_SHOT, QUESTION, TRIPLES } from '../three/llm/GraphRagScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const g = bfs();
const ids = (l: number[]) => l.map((i) => `D${i + 1}`).join(' and ');

const FLOW = ['Beyond search', 'Multi-hop', 'Agentic RAG', 'Graph', 'Communities', 'Which wins', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="agentic graph rag flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Beyond one search: agents and graphs',
    body: (
      <>
        <p className="lsn-definition"><b>Agentic RAG</b> lets a language-model agent control retrieval: it decides whether to search, what to search for, judges the results and searches again until it has enough evidence. <b>GraphRAG</b> builds a knowledge graph of entities and their relations from the documents, so multi-hop questions can be answered by following connections between facts.</p>
        <p><b>In plain words:</b> instead of one search, the system keeps searching until it has enough, or first draws a map of who is linked to what.</p>
        <p>Basic RAG retrieves <b>once</b>, with a fixed query, and hopes the top-k chunks contain everything. Two extensions break that limit.</p>
        <ul>
          <li><b>Agentic RAG</b> puts an LLM agent in charge of the highlighted search box. The agent decides <i>whether</i> to search, <i>what</i> to search for, checks whether the results are enough, and searches again if not.</li>
          <li><b>GraphRAG</b> changes indexing. Besides chunks, it extracts <b>entities</b> (people, companies, products) and the <b>relations</b> between them into a knowledge graph, so questions that hop across documents can follow edges instead of hoping one chunk mentions everything.</li>
        </ul>
        <p>Both cost more (extra LLM calls, a graph to build and maintain), so the last step compares when each one is worth it.</p>
      </>
    ),
    stage: at(0, <AgentMovie />),
    extra: { label: 'Pipeline map', node: <div className="rag-stage"><RagMap active="Search top-k" /></div> },
    takeaway: 'Agentic RAG makes retrieval a loop the LLM controls; GraphRAG adds an entity graph for multi-hop questions.',
  },
  {
    title: 'Multi-hop questions break one-shot retrieval',
    body: (
      <>
        <p>{`Eight short documents about (fictional) people and companies. The question: "${QUESTION}" Answering needs three facts from three documents: Asha Rao founded Lumen Labs (D1), Orbit Corp acquired Lumen Labs (D3), Orbit Corp is headquartered in Pune (D4).`}</p>
        <p>{`Plain RAG runs one BM25 search with the whole question. It retrieves ${ids(ONE_SHOT.top)}: "${DOCS[ONE_SHOT.top[0]]}" and "${DOCS[ONE_SHOT.top[1]]}". Both match "Asha Rao"; neither mentions Orbit Corp, because the question never names it. This is a multi-hop question: each fact tells you what to look up next.`}</p>
      </>
    ),
    stage: at(1, <AgentMovie />),
    takeaway: 'When the question does not name the entities in the answer, one search cannot find them.',
  },
  {
    title: 'Agentic RAG: retrieve, judge, retrieve again',
    body: (
      <>
        <p>In <b>agentic RAG</b> the LLM controls retrieval as a tool. Each turn it reads what it has, decides what is missing, writes a new search query, and stops when the evidence is enough (this is the ReAct pattern from the agents module, applied to search).</p>
        <ol className="lsn-steps">
          {AGENT.map((a, i) => <li key={i}>{`Search "${a.q.length > 60 ? `${a.q.slice(0, 58)}…` : a.q}" → ${ids(a.top)}. ${a.think}`}</li>)}
        </ol>
        <p>The retrieval scores are real BM25; the judging is a scripted stand-in for the LLM's reasoning. Cost: one LLM call and one search per hop, so latency grows with the number of hops, and a confused agent can loop. Cap the number of steps.</p>
      </>
    ),
    stage: at(2, <AgentMovie />),
    takeaway: 'An agent turns one hard search into several easy ones, at the cost of extra calls.',
  },
  {
    title: 'GraphRAG: build a knowledge graph first',
    body: (
      <>
        <p>{`GraphRAG moves the reasoning to indexing time. An LLM reads every chunk and extracts (subject, relation, object) triples; entities become nodes and relations become edges. Our 8 documents give ${TRIPLES.length} triples and ${NODES.length} entities.`}</p>
        <ul className="lsn-defs">
          <li style={def('#6d28d9')}><b>Entity</b>A node: a person, company, place or thing (Asha Rao, Orbit Corp, Pune).</li>
          <li style={def('#15803d')}><b>Relation</b>A labelled edge: founded, acquired, HQ in.</li>
          <li style={def('#b45309')}><b>Multi-hop traversal</b>Following edges from the entity the question names to the kind of entity it asks for.</li>
        </ul>
        <p>{`Breadth-first search from "Asha Rao" visits ${g.order.length} entities and stops at the first city: ${g.path.join(' → ')}, ${g.path.length - 1} hops. Each edge points back to the document it came from, so the answer is still cited.`}</p>
      </>
    ),
    stage: at(3, <GraphMovie />),
    takeaway: 'Extract triples once, then answer multi-hop questions by walking edges.',
  },
  {
    title: 'Communities and global questions',
    body: (
      <>
        <p>{`Microsoft's GraphRAG (Edge et al. 2024) also clusters the graph into communities (Leiden algorithm) and has an LLM write a summary for each. Our tiny graph splits into ${COMMUNITIES.length} communities (connected components): ${COMMUNITIES.map((c) => `{${c.slice(0, 3).join(', ')}${c.length > 3 ? ', …' : ''}}`).join(' and ')}.`}</p>
        <p>Community summaries answer <b>global</b> questions that no single chunk holds, such as "what are the main acquisition stories in this corpus?": map over the summaries, then combine. Vector RAG handles that badly because it only ever returns a few local chunks.</p>
      </>
    ),
    stage: at(4, <GraphMovie />),
    takeaway: 'Community summaries let GraphRAG answer whole-corpus questions.',
  },
  {
    title: 'When each approach wins',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#1d4ed8')}><b>Plain vector RAG</b>One fact, one chunk ("how soon must a manager approve?"). Cheapest, and the right default.</li>
          <li style={def('#6d28d9')}><b>Agentic RAG</b>Questions with an unknown number of steps, mixed tools (search, SQL, APIs), or a need to check and retry. Pays in latency and LLM calls.</li>
          <li style={def('#15803d')}><b>GraphRAG</b>Entity-heavy corpora (companies, people, products, legal or medical relations), repeated multi-hop and global questions. Pays up front: an LLM pass over every chunk, and the graph must be kept fresh.</li>
        </ul>
        <p>They combine: an agent can call graph traversal as one tool and vector search as another.</p>
      </>
    ),
    stage: at(5, <AgentMovie />),
    takeaway: 'Default to vector RAG; add an agent for multi-step work, a graph for relational corpora.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is a multi-hop question?</dt><dd>One whose answer needs facts from several documents, where each fact reveals what to look up next; the later entities are not in the question.</dd></dl>
        <dl className="lsn-qa"><dt>What makes RAG "agentic"?</dt><dd>The LLM decides whether, what and when to retrieve, inspects results, re-queries or uses other tools, and decides when to stop.</dd></dl>
        <dl className="lsn-qa"><dt>How is a GraphRAG index built?</dt><dd>LLM extracts entities and relations from each chunk, merges duplicate entities, builds a graph, clusters it into communities and writes community summaries.</dd></dl>
        <dl className="lsn-qa"><dt>What are GraphRAG's costs and risks?</dt><dd>Expensive indexing (an LLM call per chunk), extraction errors and duplicate entities, and re-indexing work when documents change.</dd></dl>
        <dl className="lsn-qa"><dt>How do you stop an agentic retriever from looping?</dt><dd>Step limits, a budget, de-duplicating queries, and a judge step that must state what is still missing before searching again.</dd></dl>
      </>
    ),
    stage: at(6, <GraphMovie />),
    takeaway: 'Multi-hop needs either iterative retrieval (agent) or precomputed relations (graph).',
  },
];

export default function AgenticGraphRag({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
