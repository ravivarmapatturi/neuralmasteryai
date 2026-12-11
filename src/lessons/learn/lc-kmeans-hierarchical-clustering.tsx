import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DendroMovie, ElbowMovie, LloydMovie } from '../three/learn/KmeansScenes';
import { ELBOW, RUN_BAD, RUN_PP, TREES } from '../three/learn/kmeansMath';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f1 = (v: number) => v.toFixed(1);
const f2 = (v: number) => v.toFixed(2);
const bad = RUN_BAD.at(-1)!.inertia, good = RUN_PP.at(-1)!.inertia;
const e = (k: number) => ELBOW[k - 1];

const STEPS: LessonStep[] = [
  {
    title: 'What k-means minimizes',
    body: (
      <>
        <p className="lsn-definition"><b>K-means</b> partitions data into k clusters by repeatedly assigning each point to the nearest centroid and moving each centroid to the mean of its points. <b>Hierarchical clustering</b> builds a tree of clusters by repeatedly merging the closest groups.</p>
        <p>k-means picks k centroids μ<sub>1</sub>, …, μ<sub>k</sub> and assigns each point to one of them, to minimize the within-cluster sum of squares (the inertia):</p>
        <Tex block>{String.raw`J = \sum_{i=1}^{n} \lVert \mathbf{x}_i - \boldsymbol{\mu}_{c(i)} \rVert^2`}</Tex>
        <p>A cluster is "the points closest to a centre", so k-means finds round, similar-sized groups and needs k in advance.</p>
      </>
    ),
    stage: <LloydMovie />,
    takeaway: 'k-means = minimize squared distance to the assigned centroid.',
  },
  {
    title: "Lloyd's algorithm, and why it converges",
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>Assign</b>: each point goes to its nearest centroid. For fixed centroids this is the best possible assignment.</li>
          <li><b>Update</b>: each centroid moves to the mean of its points. For fixed assignments the mean minimizes the squared distance.</li>
        </ol>
        <p>Neither step can raise J, and there are finitely many assignments, so the loop stops. Each iteration costs O(nkd).</p>
        <p>{`On the stage, k-means++ seeding converges to inertia ${f1(good)} in ${RUN_PP.length} assignment rounds.`}</p>
      </>
    ),
    stage: <LloydMovie />,
    takeaway: 'Assign, then average; J never increases, so it converges.',
  },
  {
    title: 'Local optima and k-means++',
    body: (
      <>
        <p>{`"Converges" means a local optimum. Start with two centroids in the top-left blob and one between the others: Lloyd stops at inertia ${f1(bad)}, ${(bad / good).toFixed(1)}× worse than the ${f1(good)} that a good start reaches. One true blob is split, two are merged, and no single step can fix it.`}</p>
        <p><b>k-means++</b> chooses the first centre at random, then each next centre with probability proportional to D(x)², the squared distance to the nearest centre already chosen. Spread-out starts avoid most bad optima; running n_init restarts and keeping the lowest inertia fixes the rest.</p>
      </>
    ),
    stage: <LloydMovie />,
    takeaway: 'Lloyd finds a local optimum; k-means++ plus restarts finds a good one.',
  },
  {
    title: 'Choosing k',
    body: (
      <>
        <p>{`Inertia always falls as k grows (zero at k = n), so it cannot choose k alone. Here it drops from ${e(1).inertia.toFixed(0)} (k=1) to ${e(2).inertia.toFixed(0)} (k=2) to ${e(3).inertia.toFixed(0)} (k=3), then only to ${e(4).inertia.toFixed(0)} at k=4: the elbow is at 3.`}</p>
        <p>{`The silhouette peaks at k = 3 (${f2(e(3).sil)}) against ${f2(e(2).sil)} at k = 2 and ${f2(e(4).sil)} at k = 4. On real data the elbow is often vague and the criteria disagree; the gap statistic and BIC (with a mixture model) are further aids.`}</p>
      </>
    ),
    stage: <ElbowMovie />,
    takeaway: 'Elbow + silhouette, then sanity-check with the use case.',
  },
  {
    title: 'Hierarchical clustering: build the whole tree',
    body: (
      <>
        <p>Agglomerative clustering starts with every point alone and repeatedly merges the two closest clusters. The merge heights form a dendrogram; cutting it at a height gives any number of clusters. The linkage defines "closest":</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Single</b>{`Closest pair of points. Follows chains; here its last merge is at ${f2(TREES.single.at(-1)!.h)}, barely above the rest.`}</li>
          <li style={def('#ea580c')}><b>Complete</b>{`Farthest pair. Compact clusters; last merge at ${f2(TREES.complete.at(-1)!.h)}.`}</li>
          <li style={def('#16a34a')}><b>Ward</b>{`Merge that least increases total within-cluster variance (k-means' objective); last merge at ${f2(TREES.ward.at(-1)!.h)}, a clear three-group cut.`}</li>
        </ul>
        <p>Cost: O(n²) memory for the distance matrix, so it suits thousands of points, not millions.</p>
      </>
    ),
    stage: <DendroMovie />,
    takeaway: 'Merge closest clusters; linkage decides what closest means.',
  },
  {
    title: 'k-means or hierarchical?',
    body: (
      <>
        <p>k-means scales to millions of points (MiniBatchKMeans further) but needs k and prefers round clusters. Hierarchical gives the whole tree, works with any distance, and lets you choose k after looking, at quadratic cost. A common pattern: k-means to a few hundred micro-clusters, then hierarchical on the centroids.</p>
      </>
    ),
    stage: <DendroMovie />,
    takeaway: 'Large n → k-means; need a hierarchy or custom distance → agglomerative.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does Lloyd's algorithm converge?</dt><dd>Both steps never increase J and there are finitely many assignments, so it must stop, though only at a local optimum.</dd></dl>
        <dl className="lsn-qa"><dt>How does k-means++ seed?</dt><dd>First centre uniformly at random; each next centre sampled with probability proportional to D(x)², the squared distance to the nearest chosen centre.</dd></dl>
        <dl className="lsn-qa"><dt>Two runs give inertia 2,160 and 3,145. Meaning?</dt><dd>The second stopped at a worse local optimum; keep the lower one or run more restarts.</dd></dl>
        <dl className="lsn-qa"><dt>Why can't inertia pick k?</dt><dd>It always decreases with k and is zero at k = n; use the elbow, silhouette, gap statistic or BIC.</dd></dl>
        <dl className="lsn-qa"><dt>Single vs Ward linkage?</dt><dd>Single uses the closest pair and chains through bridges; Ward merges to minimize the variance increase and gives compact, k-means-like clusters.</dd></dl>
      </>
    ),
    stage: <ElbowMovie />,
    takeaway: 'Objective, Lloyd, k-means++, choosing k, linkages.',
  },
];

export default function LcKmeansHierarchical({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
