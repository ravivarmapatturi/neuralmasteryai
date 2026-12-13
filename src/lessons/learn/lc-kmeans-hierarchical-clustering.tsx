import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DendroMovie, ElbowMovie, LloydMovie, RawMovie } from '../three/learn/ClusterHouse3D';
import { ELBOW, purity, RUN_BAD, RUN_PP } from '../three/learn/clusterHouses';

const FLOW = ['No labels', 'k-means', 'Starting points', 'Choosing k', 'Hierarchical'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Clustering flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const last = <T,>(a: T[]) => a[a.length - 1];

const STEPS: LessonStep[] = [
  {
    title: 'Clustering: finding groups without answers',
    body: (
      <>
        <p className="lsn-definition"><b>Clustering</b> is unsupervised learning that groups examples so that members of a group are more similar to each other than to members of other groups, without any labels. <b>k-means</b> finds k groups around k centres; <b>hierarchical clustering</b> builds a tree of nested groups.</p>
        <p>Until now every example came with an answer (a price, sold fast or not). Here there is none. We have 150 houses described only by size and price per m². They actually come from three neighbourhoods, but the algorithm is not told that; we keep it secret to check the result.</p>
        <p>Looking at the plot, you can probably see groups. The question is how a computer finds them.</p>
      </>
    ),
    stage: at(0, <RawMovie />),
    takeaway: 'No labels: the structure must come from the features alone.',
  },
  {
    title: 'k-means: assign, move, repeat',
    body: (
      <>
        <p>Choose k = 3. Put 3 centres somewhere (diamonds), then repeat two steps until nothing changes (features are standardized first so size and price count equally):</p>
        <ol className="lsn-steps">
          <li><b>Assign</b>: each house joins its nearest centre (its colour).</li>
          <li><b>Update</b>: each centre moves to the average of its houses.</li>
        </ol>
        <p>Each round lowers the <b>inertia</b>, the sum of squared distances from houses to their centre:</p>
        <Tex block>{String.raw`\text{inertia} = \sum_{i} \lVert \mathbf{x}_i - \boldsymbol\mu_{c(i)} \rVert^2`}</Tex>
        <p>{`From a deliberately bad start (all three centres in the suburbs), inertia falls from ${RUN_BAD[0].inertia.toFixed(0)} to ${last(RUN_BAD).inertia.toFixed(1)} in ${RUN_BAD.length} rounds, and the final groups match the hidden neighbourhoods for ${Math.round(purity(last(RUN_BAD).assign) * 100)}% of houses.`}</p>
      </>
    ),
    stage: at(1, <LloydMovie start="bad" />),
    takeaway: 'k-means: assign to nearest centre, move centre to the mean, repeat.',
  },
  {
    title: 'Where to start: k-means++',
    body: (
      <>
        <p>{`k-means++ picks smarter starting centres: the first at random, each next one far from those already chosen (with probability proportional to the squared distance). Here it lands one centre in each neighbourhood and converges in ${RUN_PP.length} rounds instead of ${RUN_BAD.length}, reaching the same inertia, ${last(RUN_PP).inertia.toFixed(1)}.`}</p>
        <p>On these well-separated neighbourhoods every start we tried ends at the same answer. On messier data a bad start can leave k-means stuck in a worse solution (a local minimum). So libraries use k-means++ and run several starts, keeping the lowest inertia (<code>n_init</code> in scikit-learn).</p>
      </>
    ),
    stage: at(2, <LloydMovie start="pp" />),
    takeaway: 'k-means++ spreads the starting centres; run several starts.',
  },
  {
    title: 'How many clusters? The elbow',
    body: (
      <>
        <p>{`k-means needs k up front. Run it for k = 1 to 6 and plot the inertia: ${ELBOW.map((e) => e.inertia.toFixed(0)).join(', ')}.`}</p>
        <p>Inertia always falls with more clusters (with k = 150 it would be 0), so look for the <b>elbow</b>: where adding a cluster stops helping much. Here the drop is big up to k = 3 and small afterwards: three groups, matching the three neighbourhoods.</p>
        <p>The <b>silhouette score</b> (how much closer each point is to its own cluster than to the next) is a second opinion; domain knowledge is a third.</p>
      </>
    ),
    stage: at(3, <ElbowMovie />),
    takeaway: 'Plot inertia vs k; pick the elbow, then sanity-check.',
  },
  {
    title: 'Hierarchical clustering: a tree of merges',
    body: (
      <>
        <p>A different approach needs no k up front. Start with every house as its own group, then repeatedly merge the two closest groups (here: average distance between their members, <b>average linkage</b>). Drawing the merges as a tree gives a <b>dendrogram</b>; the height of each join is the distance at which it happened.</p>
        <p>On 12 of our houses (4 per neighbourhood), most houses join their neighbours low down, and the last two joins happen much higher: a big jump means a real gap. Cutting the tree below that jump gives 3 clusters. Look at the colours, though: 10 of the 12 houses end up with their own neighbourhood, but two blue houses sit closer to the green group and join it. Borderline points are where clustering and reality disagree.</p>
        <ul>
          <li><b>Single linkage</b> (closest members): finds long, chained shapes, but sensitive to noise.</li>
          <li><b>Complete linkage</b> (farthest members): compact groups.</li>
          <li><b>Ward</b>: merges that increase inertia least; behaves like k-means.</li>
        </ul>
        <dl className="lsn-qa"><dt>What does k-means minimise?</dt><dd>The within-cluster sum of squared distances (inertia).</dd></dl>
        <dl className="lsn-qa"><dt>Weaknesses of k-means?</dt><dd>Needs k, assumes round similar-sized clusters, sensitive to scale and starts.</dd></dl>
        <dl className="lsn-qa"><dt>Why hierarchical?</dt><dd>No k up front, and the dendrogram shows structure at every scale; but it is O(n²) memory or worse.</dd></dl>
      </>
    ),
    stage: at(4, <DendroMovie />),
    takeaway: 'Merge closest groups bottom-up; cut the dendrogram at a big jump.',
  },
];

export default function LcKmeansHierarchicalClustering({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
