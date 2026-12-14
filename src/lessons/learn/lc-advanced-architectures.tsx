import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { EDGES, GCN, GcnMovie, SMOOTH, SmoothMovie } from '../three/learn/GnnScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pc = (v: number) => `${(v * 100).toFixed(0)}%`;

const FLOW = ['Message passing', 'Karate GCN', 'Oversmoothing', 'Similarity', 'Rewards & multimodal', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="advanced architectures flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Message passing on graphs',
    body: (
      <>
        <p className="lsn-definition"><b>Graph neural networks (GNNs)</b> learn from graph-structured data by <b>message passing</b>: each node repeatedly updates its representation from its neighbours' representations, so predictions use both node features and the connections between nodes.</p>
        <p><b>In plain words:</b> a graph network lets every node repeatedly average in what its neighbours know, so nodes that are connected end up with similar descriptions.</p>
        <p>Molecules, social networks, road maps and purchase histories are graphs: no grid, no fixed order, any number of neighbours. Graph neural networks use <b>message passing</b>: each layer, every node aggregates its neighbours with an order-independent function and updates itself:</p>
        <Tex block>{String.raw`\mathbf h_v^{(k+1)} = \phi\Big(\mathbf h_v^{(k)},\; \bigoplus_{u\in\mathcal N(v)} \psi(\mathbf h_u^{(k)})\Big)`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>GCN</b>degree-normalised average, <Tex>{'H^{(k+1)} = \\sigma(\\hat A H^{(k)} W^{(k)})'}</Tex>.</li>
          <li style={def('#16a34a')}><b>GraphSAGE</b>samples neighbours, learns the aggregator: scales to huge graphs.</li>
          <li style={def('#dc2626')}><b>GAT</b>attention weights over neighbours.</li>
        </ul>
      </>
    ),
    stage: at(0, <GcnMovie />),
    takeaway: 'After k layers a node knows its k-hop neighbourhood.',
  },
  {
    title: 'A GCN, trained on the karate club',
    body: (
      <>
        <p>{`Zachary's karate club: 34 members, ${EDGES.length} friendships, recorded just before the club split in two. The stage trains a real two-layer GCN in your browser with Â = D^-1/2 (A + I) D^-1/2, no node features at all (X = I), and only the two leaders labelled.`}</p>
        <p>{`After 200 Adam steps it puts ${pc(GCN.graph.acc)} of the other 32 members on the right side. Remove the edges (Â = I) and the same model gets ${pc(GCN.none.acc)}: chance. Every bit of signal came from the graph.`}</p>
      </>
    ),
    stage: at(1, <GcnMovie />),
    takeaway: `Two labels + the graph structure: ${(GCN.graph.acc * 100).toFixed(0)}% vs ${(GCN.none.acc * 100).toFixed(0)}% without edges.`,
  },
  {
    title: 'Why GNNs stay shallow',
    body: (
      <>
        <p>Each layer averages a node with its neighbours. Repeat it and everything blurs into the same vector: <b>over-smoothing</b>.</p>
        <p>{`Measured on the karate graph with plain propagation: node representations are ${SMOOTH[1].toFixed(2)} as different as at the start after 1 layer, ${SMOOTH[3].toFixed(2)} after 4, ${SMOOTH[5].toFixed(2)} after 16 and ${SMOOTH[6].toFixed(3)} after 32.`}</p>
        <p>So GNNs typically use 2 to 4 layers, plus residual connections or normalisation. Long-range information also gets squeezed through narrow bottlenecks (over-squashing); graph transformers attend globally to get around it.</p>
      </>
    ),
    stage: at(2, <SmoothMovie />),
    takeaway: 'Deep message passing makes all nodes look alike; 2–4 layers is normal.',
  },
  {
    title: 'Similarity instead of classes',
    body: (
      <>
        <p>Face recognition has no fixed class list. <b>Metric learning</b> learns an embedding where distance means similarity, then compares new items to a gallery.</p>
        <ol className="lsn-steps">
          <li><b>Siamese</b> networks share weights and use a contrastive loss on pairs.</li>
          <li><b>Triplet</b> loss: anchor closer to positive than negative by a margin; needs hard negatives.</li>
          <li><b>ArcFace</b>: classify training identities with an angular margin, keep the embedding.</li>
        </ol>
        <p>The same idea powers RAG retrieval, image search and speaker verification.</p>
      </>
    ),
    stage: at(3, <GcnMovie />),
    takeaway: 'Learn distances, not labels, when the classes keep changing.',
  },
  {
    title: 'Rewards, self-supervision and multimodal models',
    body: (
      <>
        <p><b>RL networks</b>: DQN learns action values; policy gradients learn action probabilities; actor-critic uses both; PPO clips updates; GRPO (DeepSeek-R1) drops the critic and compares a group of samples.</p>
        <p><b>Self-supervised</b> learning makes labels from the data: predict a hidden part (next token, masked patches), agree across augmented views (SimCLR, DINO), or predict in embedding space (JEPA).</p>
        <p><b>Multimodal</b>: CLIP's dual encoders are trained with a softmax over in-batch captions, so bigger batches mean harder negatives; vision-language models project image patches into an LLM's token space.</p>
      </>
    ),
    stage: at(4, <SmoothMovie />),
    takeaway: 'Different data, same tools: message passing, contrastive losses, policy gradients.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does one GCN layer compute?</dt><dd>σ(Â H W) with Â = D^-1/2 (A + I) D^-1/2: a degree-normalised average over each node and its neighbours, then a shared linear map.</dd></dl>
        <dl className="lsn-qa"><dt>Why add self-loops?</dt><dd>So a node keeps its own features in the average instead of being replaced by its neighbours'.</dd></dl>
        <dl className="lsn-qa"><dt>What is over-smoothing?</dt><dd>Repeated averaging makes node embeddings converge; deep GNNs lose the ability to tell nodes apart.</dd></dl>
        <dl className="lsn-qa"><dt>How would you build face verification for unseen people?</dt><dd>Metric learning (triplet or ArcFace) to get embeddings, then threshold the distance between a new face and the enrolled one.</dd></dl>
        <dl className="lsn-qa"><dt>How is CLIP trained?</dt><dd>Image and text encoders with a symmetric InfoNCE loss over a batch of image-caption pairs.</dd></dl>
      </>
    ),
    stage: at(5, <GcnMovie />),
    takeaway: 'Graphs: message passing. Open sets: metric learning. No labels: self-supervision.',
  },
];

export default function AdvancedArchitecturesLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
