import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { GatMovie, GcnLayerMovie, KarateMovie, MsgMovie } from '../three/learn/AdvMovies1';
import { AdvSmoothMovie, ArcMovie, MetricMovie, TripletMovie } from '../three/learn/AdvMovies2';
import { ContrastMovie, DqnMovie, GrpoMovie, PpoMovie } from '../three/learn/AdvMovies3';
import {
  ARC, AHAT, AX, AXW, BATCH_SIM, CHAIN, CON, DEG1, DQN, GAT, GRPO, H0, HAND1, HGCN, MINING, PPO, REACH, ROUNDS, SAGE, SAME_D, DIFF_D, SPREAD_PLAIN, SPREAD_RESID, TRI_ROWS, TRI_STEP, Z5,
} from '../three/learn/advArchStoryData';
import { GCN, SMOOTH } from '../three/learn/GnnScenes';

const FLOW = ['Message passing', 'GCN layer', 'Attention over neighbours', 'Karate club', 'Over-smoothing', 'Distance as similarity', 'Triplet loss', 'ArcFace', 'Q-learning', 'Clipped policy', 'Group advantages', 'Contrastive'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="advanced architectures flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const f2 = (v: number) => v.toFixed(2);
const v2 = (v: number[]) => `(${v.map(f2).join(', ')})`;
const h = HAND1(2), pc = (v: number) => `${(v * 100).toFixed(0)}%`;
const hr = TRI_ROWS[2], ts = TRI_STEP, ap = ARC.plain, aa = ARC.arc, pp = PPO, g = GRPO, c = CON, dq = DQN;
const nS = CHAIN.snaps.length;

const STEPS: LessonStep[] = [
  {
    title: 'Message passing: a node averages its neighbourhood',
    body: (
      <>
        <p className="lsn-definition">A <b>graph neural network</b> works on data that is a set of things and the links between them (atoms and bonds, people and friendships, roads and junctions) by <b>message passing</b>: every node repeatedly updates its own vector from the vectors of its neighbours. There is no grid and no fixed order, and a node can have any number of neighbours.</p>
        <p>{`Take five nodes A to E with one number each, ${H0.join(', ')}. Node C is linked to A, B and D. In one round it collects their numbers, adds its own, ${H0[2]} + ${h.vals.join(' + ')} = ${h.tot}, and divides by the four values it counted: ${h.tot} / ${h.n} = ${h.out}. Every other node does the same at the same moment, so after round one the five numbers are ${ROUNDS[1].map(f2).join(', ')} and after round two ${ROUNDS[2].map(f2).join(', ')}.`}</p>
        <p>The third scene shows what this buys. After one round A has heard from B and C; after two rounds from D as well; after three from E. So k rounds give a node the view of its k-hop neighbourhood. The only requirement on the rule is that the order of the neighbours must not matter, and a sum or an average has that property.</p>
        <Tex block>{String.raw`\mathbf h_v^{(k+1)} = \phi\Big(\mathbf h_v^{(k)},\; \bigoplus_{u\in\mathcal N(v)} \psi(\mathbf h_u^{(k)})\Big)`}</Tex>
      </>
    ),
    stage: at(0, <MsgMovie />),
    takeaway: 'Each round, every node averages itself and its neighbours; k rounds reach k hops.',
  },
  {
    title: 'The GCN layer: weights from degrees, then a learned matrix',
    body: (
      <>
        <p>{`A plain average treats every neighbour alike. The graph convolutional network (GCN) layer weights each neighbour by how connected both ends are. Add a self-loop to every node, count each node's links including itself (here A ${DEG1[0]}, B ${DEG1[1]}, C ${DEG1[2]}, D ${DEG1[3]}, E ${DEG1[4]}), and give the pair (i, j) the weight 1 / √(deg_i · deg_j). For C and A that is 1/√(${DEG1[2]}·${DEG1[0]}) = ${f2(AHAT[2][0])}, and C with itself is 1/${DEG1[2]} = ${f2(AHAT[2][2])}.`}</p>
        <p>{`Give each node a feature pair, say C = (1, 1). The weighted sum of C's four rows is Â X = ${v2(AX[2])}. Then a learned 2 × 2 matrix W mixes the two numbers, giving ${v2(AXW[2])}, and ReLU sets the negative one to zero: ${v2(HGCN[2])}. In the second scene the same thing is done for all five nodes in one go, which is why the layer is written as one matrix product.`}</p>
        <Tex block>{String.raw`H^{(k+1)} = \sigma\big(\hat A\,H^{(k)} W^{(k)}\big),\qquad \hat A = D^{-1/2}(A+I)D^{-1/2}`}</Tex>
      </>
    ),
    stage: at(1, <GcnLayerMovie />),
    takeaway: 'GCN = degree-normalised neighbour sum, then a shared linear map and ReLU.',
  },
  {
    title: 'Learning who to listen to: attention and sampling',
    body: (
      <>
        <p>{`The GCN weights are fixed by the graph. A graph attention layer lets node C decide from the features. It scores each candidate (A, B, itself and D), here e = LeakyReLU(0.5 · z_C − 0.3 · z_u). For A that is 0.5 · ${Z5[2]} − 0.3 · ${Z5[0]} = ${f2(GAT.raw[0])}; for D it is ${f2(GAT.raw[3])}, and the leaky step shrinks the negative to ${f2(GAT.e[3])}. Softmax turns the four scores into weights ${v2(GAT.w)}, and the output is the weighted sum of the z values, ${f2(GAT.out)}. The mean would give each one 0.25 and the GCN weights ${v2(GAT.gcnW)}; the attention weights come from the numbers themselves.`}</p>
        <p>{`On very large graphs even listing all neighbours is too expensive, so a sampling aggregator draws a fixed number of them. C has three neighbours with values 2, 6 and 8, and a full mean of ${f2(SAGE.full)}. Sampling two at random gave ${SAGE.draws.map((d) => f2(d.mean)).join(', ')} in five seeded draws, averaging ${f2(SAGE.avg)}. It is noisy but unbiased, and the cost no longer depends on how many neighbours a node has.`}</p>
        <p>These layers are cousins of the transformer's attention, which is a graph attention layer over a complete graph; the lesson on <a href="/lessons/lc-attention-transformers">attention and transformers</a> works the arithmetic for words. For models that avoid the full n-by-n grid, see <a href="/lessons/lc-linear-attention-and-state-space-models">linear attention and state-space models</a>.</p>
      </>
    ),
    stage: at(2, <GatMovie />),
    takeaway: 'Attention learns the neighbour weights; sampling caps the cost on huge graphs.',
  },
  {
    title: 'Two labels and a graph: the karate club',
    body: (
      <>
        <p>{`What can a GCN do with almost no labels? Back on the five nodes, label only A (blue) and E (red). After two layers of Â, how much of A's label has reached C? Sum over the middle nodes k of Â_Ck · Â_kA: 0.289 · 0.333 + 0.289 · 0.333 + 0.25 · 0.289 = ${REACH[2].a.toFixed(3)}. E's label can only come through D: 0.289 · 0.408 = ${REACH[2].e.toFixed(3)}. So C leans towards A, correctly, and nobody told it anything about C.`}</p>
        <p>{`The same idea on Zachary's karate club (34 members, a real friendship network recorded just before the club split in two). A real two-layer GCN is trained here in your browser with no node features at all and only the two leaders labelled, for 200 Adam steps. It puts ${pc(GCN.graph.acc)} of the other 32 members on the right side. Replace Â by the identity, which deletes the edges, and the same model gets ${pc(GCN.none.acc)}: chance. All of the signal came from the graph.`}</p>
      </>
    ),
    stage: at(3, <KarateMovie />),
    takeaway: `Two labels + the graph: ${pc(GCN.graph.acc)} of the rest correct; without edges ${pc(GCN.none.acc)}.`,
  },
  {
    title: 'Why graph networks stay shallow: over-smoothing',
    body: (
      <>
        <p>{`Each round is an average, and repeated averaging makes everything the same. On the five nodes the gap between the biggest and smallest value is ${f2(SPREAD_PLAIN[0])} at the start, ${f2(SPREAD_PLAIN[1])} after one round, ${f2(SPREAD_PLAIN[2])} after two and ${f2(SPREAD_PLAIN[6])} after six. Node A's first update is (2 + 6 + 4) / 3 = ${f2(ROUNDS[1][0])}: it already looks more like B and C than before. This blurring is called over-smoothing.`}</p>
        <p>{`A residual helps: let a node keep half of itself, h ← ½ h + ½ mean. The same measurement after six rounds is ${f2(SPREAD_RESID[6])} instead of ${f2(SPREAD_PLAIN[6])}, so the nodes stay distinguishable for longer. On the real karate graph the same effect, measured on plain propagation, leaves node representations ${f2(SMOOTH[1])} as different as at the start after 1 layer, ${f2(SMOOTH[3])} after 4, ${f2(SMOOTH[5])} after 16 and ${SMOOTH[6].toFixed(3)} after 32. That is why GNNs use two to four layers, residuals or normalisation, and why graph transformers, which let every node attend to every other, are used when information must travel far.`}</p>
      </>
    ),
    stage: at(4, <AdvSmoothMovie />),
    takeaway: 'Deep message passing makes nodes alike; 2 to 4 layers, residuals or global attention.',
  },
  {
    title: 'Distance instead of classes',
    body: (
      <>
        <p className="lsn-definition"><b>Metric learning</b> trains a network so that a distance between two embeddings means similarity. It is the tool when the list of classes is open: faces, speakers, products, passages for retrieval.</p>
        <p>{`Six enrolled photos of two people sit in a 2-number embedding. Two photos of Ana at (1.0, 2.0) and (1.3, 2.4) differ by (0.30, 0.40), so the distance is √(0.09 + 0.16) = ${f2(SAME_D)}. Ana's first photo and Ben's first at (3.5, 0.8) differ by (2.50, −1.20) and sit ${f2(DIFF_D)} apart. A new photo of Ana is within a threshold of 1.0 of her enrolled photos, so we say it is Ana; a stranger is more than 1.0 from every enrolled photo, so we say nobody. A person added tomorrow needs no retraining, only one more row in the gallery.`}</p>
        <p>The numbers in the gallery table are exact for these 2-number toy embeddings; real face embeddings have hundreds of numbers and the threshold is chosen on held-out pairs. The same recipe underlies image search, speaker verification and the retrieval step of RAG.</p>
      </>
    ),
    stage: at(5, <MetricMovie />),
    takeaway: 'Learn an embedding where close means same; compare to a gallery with a threshold.',
  },
  {
    title: 'Triplet loss: pull the positive in, push the negative out',
    body: (
      <>
        <p>{`How do we train such an embedding? Take an anchor, a positive (same person) and a negative (a different one) and demand that the positive be closer by at least a margin m = 1.0: loss = max(0, d(a,p) − d(a,n) + m). For a hard negative at (1.4, 2.3), d(a,p) = ${f2(hr.dap)}, d(a,n) = ${f2(hr.dan)}, and the loss is ${f2(hr.dap)} − ${f2(hr.dan)} + 1.0 = ${f2(hr.loss)}. For an easy negative far away it is exactly 0, and a semi-hard one gives ${f2(TRI_ROWS[1].loss)}.`}</p>
        <p>{`One gradient step moves the positive a little towards the anchor and the negative a little away: with step 0.3 the positive goes to (${f2(ts.p2[0])}, ${f2(ts.p2[1])}) and the negative to (${f2(ts.n2[0])}, ${f2(ts.n2[1])}), and the loss falls from ${f2(ts.before.loss)} to ${f2(ts.after.loss)}. The last scene is the catch: in a seeded toy sample of ${MINING.n} random negatives, ${pc(MINING.early)} still give a non-zero loss early on but only ${pc(MINING.late)} once the pair has tightened. Easy negatives stop teaching, which is why triplet training mines hard ones. (The contrastive loss on pairs, used by Siamese networks, is the same idea with a margin on each pair.)`}</p>
        <Tex block>{String.raw`\mathcal L = \max\big(0,\; d(a,p) - d(a,n) + m\big)`}</Tex>
      </>
    ),
    stage: at(6, <TripletMovie />),
    takeaway: 'Loss is zero once the positive beats the negative by the margin; hard negatives carry the signal.',
  },
  {
    title: 'ArcFace: classify with an angular margin',
    body: (
      <>
        <p>{`The other route trains a classifier over the training identities and keeps the embedding. ArcFace puts the face and each identity's weight on a circle and uses only angles. A face at 50° and identities at 20°, 90° and 160° have angles ${ARC.theta.map((x) => `${x}°`).join(', ')}, cosines ${v2(ARC.cos)}, and with a scale s = ${ARC.s} the logits ${v2(ap.z)}. Softmax gives p(identity 1) = ${f2(ap.p[0])} and a loss of ${f2(ap.loss)}.`}</p>
        <p>{`Now add a margin of 0.5 radian (about 28.6°) to the true identity's angle before taking the cosine: its logit drops from ${f2(ap.z[0])} to ${f2(aa.z[0])}, the probability to ${f2(aa.p[0])} and the loss rises to ${f2(aa.loss)}. The same face is no longer good enough, so training must pull it closer to its own identity until it beats the rest by a gap, which gives tight, well-separated clusters. The last scene sweeps the margin: loss ${ARC.sweep.map((r) => f2(r.loss)).join(', ')} for m = 0, 0.1, 0.3, 0.5. (Published ArcFace uses a scale around 64 and a margin of 0.5, quoted from memory; the scale 8 here only keeps the arithmetic readable.)`}</p>
      </>
    ),
    stage: at(7, <ArcMovie />),
    takeaway: 'An angular margin on the true class forces tight clusters; the classifier is thrown away.',
  },
  {
    title: 'Learning from rewards: the Q-learning update',
    body: (
      <>
        <p>{`Reinforcement learning has no labels, only rewards. A Q-network estimates the value of each action in a state, and the DQN update is a regression. Suppose Q(s, ·) = ${v2(dq.q)} and we took the middle action and got reward ${dq.rew}. In the next state the values are ${v2(dq.qn)}, best ${f2(dq.best)}. The target is r + γ · best = ${dq.rew} + ${dq.gamma} · ${f2(dq.best)} = ${f2(dq.target)}; the error is ${f2(dq.target)} − ${f2(dq.q[1])} = ${f2(dq.delta)}, the loss ½ · ${f2(dq.delta)}² = ${f2(dq.loss)}, and a step of ${dq.lr} moves the value to ${f2(dq.upd)}.`}</p>
        <p>{`Repeat it and value flows backwards from the reward. In a five-cell corridor with a reward at the right end, a seeded explorer learned the values of cells 1 to 4 over ${CHAIN.snaps[nS - 1].ep} walks, reaching ${CHAIN.snaps[nS - 1].v.slice(0, 4).map(f2).join(', ')} against the true ${CHAIN.best.slice(0, 4).map(f2).join(', ')}. Real deep Q-networks add a replay buffer and a slowly updated target network to keep this regression stable.`}</p>
      </>
    ),
    stage: at(8, <DqnMovie />),
    takeaway: 'Target = reward + γ × best next value; regress towards it and value spreads backwards.',
  },
  {
    title: 'Policy gradients and the PPO clip',
    body: (
      <>
        <p>{`Instead of values, a policy-gradient method learns the action probabilities directly. A policy over three actions with probabilities ${v2(pp.pi)} sampled the second one and the result was better than expected, advantage A = +${pp.adv}. One update with step ${pp.eta} nudges the logits by ${pp.eta} · A · (1[chosen] − π) and the probabilities become (${pp.pi1.map((x) => x.toFixed(3)).join(', ')}). The ratio new/old for the chosen action is ${pp.pi1[1].toFixed(3)} / ${f2(pp.pi[1])} = ${f2(pp.ratio)}.`}</p>
        <p>{`Proximal policy optimisation (PPO) maximises min(r · A, clip(r, 0.8, 1.2) · A). Here r · A = ${f2(pp.unclipped)} and the clipped value is ${f2(pp.clipped)}, the same, so the gradient still flows. Keep updating the same sample and the ratio climbs ${pp.hist.map((x) => f2(x.ratio)).join(', ')}; once it passes 1.2 the objective is flat and the gradient is zero, which stops one batch from dragging the policy too far. Actor-critic methods add a learned value to compute A.`}</p>
      </>
    ),
    stage: at(9, <PpoMovie />),
    takeaway: 'Policy gradient raises good actions; the clip stops the ratio drifting past 0.8 to 1.2.',
  },
  {
    title: 'GRPO: advantages from a group, no critic',
    body: (
      <>
        <p>{`The advantage normally needs a learned value network as large as the policy. Group-relative policy optimisation (GRPO) replaces it with a group: sample several answers to the same question, score them, and compare each with the group. Four answers scored ${g.rw.join(', ')} have mean ${f2(g.mean)}, deviations ${v2(g.dev)}, variance ${f2(g.vr)} and standard deviation ${f2(g.sd)}, so the advantages are ${v2(g.adv)}. The two perfect answers get pushed up, the zero is pushed down, and every token of an answer shares that answer's advantage; the clipped update from the last step then applies.`}</p>
        <p>{`The price is that a group where all answers score the same gives every advantage zero. If a question is passed 30% of the time, the share of such wasted groups is ${g.none.map((r) => `${r.v.toFixed(3)} at G = ${r.G}`).join(', ')}, exact from p^G + (1 − p)^G. So groups need enough samples to carry signal.`}</p>
      </>
    ),
    stage: at(10, <GrpoMovie />),
    takeaway: 'Judge each sampled answer against its own group: A = (reward − mean) / std, no critic.',
  },
  {
    title: 'Contrastive learning: SimCLR, CLIP and the interview check',
    body: (
      <>
        <p>{`Self-supervised learning makes its own labels. One family predicts a hidden part (the next token, masked image patches) or a target in embedding space (JEPA). Another is contrastive: two views of one thing must match, everything else in the batch must not. SimCLR uses two augmentations of one image; CLIP uses an image and its caption. The arithmetic is the same. Image 1 has cosines ${v2(c.cos[0])} with three captions; dividing by the temperature ${c.tau} gives ${v2(c.lg[0])}, softmax ${v2(c.rows[0].p)}, and the loss on the correct caption is −ln ${f2(c.rows[0].p[0])} = ${f2(c.rl[0])}.`}</p>
        <p>{`Do the same down each column too (text finding its image) and average: the symmetric loss for this batch is ${f2(c.total)}. A bigger batch means more negatives; in a seeded simulation, not a trained model, a good pair costs ${BATCH_SIM.map((r) => `${f2(r.loss)} at batch ${r.B}`).join(', ')}. Vision-language models go one step further and project image patches into a language model's token space; that part is only described here, not computed.`}</p>
        <dl className="lsn-qa"><dt>What does one GCN layer compute?</dt><dd>σ(Â H W): a degree-normalised average over each node and its neighbours, then a shared linear map.</dd></dl>
        <dl className="lsn-qa"><dt>What is over-smoothing and how do you limit it?</dt><dd>Repeated averaging makes node embeddings converge. Use few layers, residuals or normalisation, or global attention.</dd></dl>
        <dl className="lsn-qa"><dt>Face verification for people not in training?</dt><dd>Metric learning (triplet or ArcFace) to get embeddings, then threshold the distance to the enrolled face.</dd></dl>
        <dl className="lsn-qa"><dt>What does the PPO clip do?</dt><dd>It flattens the objective once the new/old probability ratio leaves 0.8 to 1.2, so the gradient vanishes and the policy cannot jump.</dd></dl>
        <dl className="lsn-qa"><dt>How does GRPO get an advantage without a critic?</dt><dd>It samples a group of answers and normalises each reward by the group mean and standard deviation.</dd></dl>
        <dl className="lsn-qa"><dt>How is CLIP trained?</dt><dd>A symmetric softmax loss over an image-by-caption similarity grid; the diagonal is the right answer.</dd></dl>
      </>
    ),
    stage: at(11, <ContrastMovie />),
    takeaway: 'Contrastive loss: the true pair must win a softmax against every other item in the batch.',
  },
];

export default function AdvancedArchitecturesLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
