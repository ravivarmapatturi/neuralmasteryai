import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MISC_G_PATH, MISC_G_STAR, miscAggregate, miscWalkStats } from '../three/learn/MiscGraphMath';
import { MiscAggMovie, MiscWalkMovie } from '../three/learn/MiscGraphScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const SA = miscAggregate(MISC_G_PATH, 'sum'), SB = miscAggregate(MISC_G_STAR, 'sum');
const W05 = miscWalkStats(1, 0.5), W1 = miscWalkStats(1, 1), W2 = miscWalkStats(1, 2);
const pc = (v: number) => `${(v * 100).toFixed(1)}%`;

const FLOW = ['No node order', 'Mean loses counts', 'GIN (sum)', 'node2vec', 'Knowledge graphs', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="graph ml fundamentals flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The one constraint: no node order',
    body: (
      <>
        <p className="lsn-definition"><b>Graph machine learning</b> learns from data shaped as nodes and edges: node classification, link prediction and graph classification, using graph features, node embeddings (such as node2vec) or graph neural networks.</p>
        <p><b>In plain words:</b> graph models learn about a node by combining its neighbours, and the way you combine them (average or sum) decides which graphs the model can tell apart.</p>
        <p>A graph's node IDs are arbitrary. Relabel the nodes and the adjacency matrix scrambles, yet it is the same graph. Every graph model must give the same answer after a consistent relabelling, which is why CNNs and plain Transformers, built for grids and sequences, do not apply directly.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Node classification</b>Label each node: is this user a bot?</li>
          <li style={def('#ea580c')}><b>Link prediction</b>Score a missing edge: will these two users connect, will this drug hit this protein?</li>
          <li style={def('#16a34a')}><b>Graph classification</b>Label a whole graph, after pooling node states: is this molecule toxic?</li>
        </ul>
      </>
    ),
    stage: at(0, <MiscAggMovie start="mean" />),
    takeaway: 'Permutation invariance shapes every graph method; tasks are node, link or graph level.',
  },
  {
    title: 'Mean aggregation loses counts',
    body: (
      <>
        <p>Message passing updates each node from its neighbours with a symmetric function, so order cannot matter. GCN-style mean is symmetric but forgets how many neighbours there were.</p>
        <p>On the stage every node starts with feature 1. A path (centre has 2 neighbours) and a star (centre has 3) look different, but after one mean layer every node in both graphs is 2: the model cannot tell them apart.</p>
      </>
    ),
    stage: at(1, <MiscAggMovie start="mean" />),
    takeaway: 'Mean of (1,1) and (1,1,1) is the same 1; the structure is gone.',
  },
  {
    title: 'GIN: sum is as strong as the WL test',
    body: (
      <>
        <p>GIN uses a sum and an MLP, which makes it as expressive as the Weisfeiler-Lehman isomorphism test:</p>
        <Tex block>{String.raw`h_v^{(k)} = \text{MLP}^{(k)}\!\left((1+\epsilon^{(k)})\, h_v^{(k-1)} + \sum_{u \in \mathcal{N}(v)} h_u^{(k-1)}\right)`}</Tex>
        <p>{`With sum, the path's states become [${SA.h.join(', ')}] and the star's [${SB.h.join(', ')}]: the centres differ (3 vs 4), so the graphs separate. Reach for GIN when the structure itself (how many of which substructure) drives the label, as in molecules.`}</p>
      </>
    ),
    stage: at(2, <MiscAggMovie start="sum" />),
    takeaway: 'Sum keeps multiplicity; GIN = sum + MLP, WL-test power.',
  },
  {
    title: 'node2vec: walks become sentences',
    body: (
      <>
        <p>DeepWalk runs uniform random walks and trains word2vec skip-gram on them, node as word. node2vec biases each step by where the walk just came from: weight 1/p to go back, 1 to a neighbour of the previous node, 1/q to move further away.</p>
        <p>{`On two 5-node communities joined by one bridge, 2,000 real walks of 12 steps from node 0 spend ${pc(W05.cross)} of steps in the far community at q = 0.5, ${pc(W1.cross)} at q = 1 and ${pc(W2.cross)} at q = 2.`}</p>
        <p>Low q explores outward (DFS-like, structural roles such as bridges); high q circles locally (BFS-like, community membership).</p>
      </>
    ),
    stage: at(3, <MiscWalkMovie />),
    takeaway: 'p and q bias the walk; low q explores, high q stays home.',
  },
  {
    title: 'Knowledge graphs and Graph RAG',
    body: (
      <>
        <p>A knowledge graph stores facts as triples (subject, relation, object). TransE embeds them so that <Tex>{String.raw`\mathbf{h} + \mathbf{r} \approx \mathbf{t}`}</Tex>; predicting a missing fact means ranking candidate entities by distance to h + r.</p>
        <p>Graph RAG builds such a graph from documents (using NER for entities) and lets retrieval traverse relations, which helps multi-hop questions that chunk retrieval misses. node2vec-style embeddings are transductive: they do not cover unseen nodes, which inductive GNNs like GraphSAGE handle.</p>
      </>
    ),
    stage: at(4, <MiscWalkMovie />),
    takeaway: 'Triples + translation embeddings; Graph RAG is link prediction plus traversal.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why can't you feed an adjacency matrix to a CNN?</dt><dd>Its row order is arbitrary; a CNN's output would change under relabelling.</dd></dl>
        <dl className="lsn-qa"><dt>Why does GIN use sum, not mean?</dt><dd>Sum is injective on multisets of neighbour features; mean and max lose counts, so some different graphs collide.</dd></dl>
        <dl className="lsn-qa"><dt>What do p and q do in node2vec?</dt><dd>p penalises returning; q below 1 favours moving away (structural roles), above 1 favours staying local (communities).</dd></dl>
        <dl className="lsn-qa"><dt>node2vec vs GraphSAGE?</dt><dd>node2vec learns a fixed vector per seen node; GraphSAGE learns an aggregation function over features and generalises to new nodes.</dd></dl>
        <dl className="lsn-qa"><dt>How is link prediction framed?</dt><dd>Score candidate node pairs (dot product, MLP, or h + r vs t) and rank; not as node classification.</dd></dl>
      </>
    ),
    stage: at(5, <MiscAggMovie start="sum" />),
    takeaway: 'Invariance, sum aggregation, biased walks, triples.',
  },
];

export default function LcGraphMlFundamentals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
