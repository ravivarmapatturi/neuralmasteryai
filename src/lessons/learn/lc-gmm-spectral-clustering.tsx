import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BicMovie, EmMovie, UnsureMovie } from '../three/learn/GmmHouse3D';
import { BICS, GMM, MATCH, UNSURE } from '../three/learn/gmmHouses';

const FLOW = ['Soft clusters', 'EM', 'Unsure houses', 'Choosing k', 'Spectral'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="GMM flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const pctU = UNSURE.map((u) => `${Math.round(u.top * 100)}%`).join(', ');

const STEPS: LessonStep[] = [
  {
    title: 'What a Gaussian mixture model is',
    body: (
      <>
        <p className="lsn-definition">A <b>Gaussian mixture model (GMM)</b> describes the data as a blend of several Gaussian (bell-shaped, elliptical) clouds. Each point gets a <b>probability</b> of belonging to each cloud (soft clustering), and the clouds are fitted with the <b>expectation–maximisation (EM)</b> algorithm.</p>
        <p>k-means gives every house exactly one neighbourhood and assumes round clusters. A GMM lets each cluster be a tilted ellipse of any width, and says how sure it is: "80% old town, 20% new towers".</p>
        <Tex block>{String.raw`p(\mathbf{x}) = \sum_{k=1}^{K} \pi_k\, \mathcal{N}(\mathbf{x} \mid \boldsymbol\mu_k, \Sigma_k)`}</Tex>
        <p>Each cloud has a weight π (its share of the houses), a centre μ and a shape Σ (its covariance: how wide and how tilted).</p>
      </>
    ),
    stage: at(0, <EmMovie start={39} />),
    takeaway: 'GMM: elliptical clusters with soft, probabilistic membership.',
  },
  {
    title: 'EM: guess memberships, refit clouds, repeat',
    body: (
      <>
        <p>EM works like k-means with soft assignments. Start from three round clouds, then repeat:</p>
        <ol className="lsn-steps">
          <li><b>E-step</b>: for each house, compute the chance it came from each cloud (its colour blends accordingly).</li>
          <li><b>M-step</b>: refit each cloud's weight, centre and shape, counting every house by its chance.</li>
        </ol>
        <p>{`Each round can only raise the log-likelihood, how well the clouds explain the houses: ${GMM.hist[0].ll.toFixed(1)} after round 1, ${GMM.hist[3].ll.toFixed(1)} after round 4, ${GMM.last.ll.toFixed(1)} at the end. The final clusters match the hidden neighbourhoods for ${Math.round(MATCH * 100)}% of houses.`}</p>
      </>
    ),
    stage: at(1, <EmMovie start={0} />),
    takeaway: 'E: soft memberships. M: refit the Gaussians. Likelihood never drops.',
  },
  {
    title: 'Knowing when it is not sure',
    body: (
      <>
        <p>{`Most houses end up 99%+ in one neighbourhood. But ${UNSURE.length} houses sit between two clouds, and the model says so: its best guesses for them are only ${pctU}. They are drawn larger, with their top two chances.`}</p>
        <p>That honesty is useful: flag uncertain cases for a human, or use the probabilities downstream instead of a hard label. k-means would put each of them firmly in one cluster.</p>
      </>
    ),
    stage: at(2, <UnsureMovie />),
    takeaway: 'Soft membership exposes the borderline cases.',
  },
  {
    title: 'How many clouds? BIC',
    body: (
      <>
        <p>More clouds always fit better, so likelihood alone cannot choose k. The <b>Bayesian information criterion</b> adds a penalty for every parameter:</p>
        <Tex block>{String.raw`\text{BIC} = -2\log L + p\,\log n`}</Tex>
        <p>{`Lower is better. For k = 1 to 5 (best of three starts each): ${BICS.map((b) => b.bic.toFixed(0)).join(', ')}. The minimum is at k = 3: the three neighbourhoods.`}</p>
      </>
    ),
    stage: at(3, <BicMovie />),
    takeaway: 'BIC = misfit + complexity penalty; pick the lowest.',
  },
  {
    title: 'Spectral clustering: when clusters are not blobs',
    body: (
      <>
        <p>GMMs and k-means both expect compact clouds. Some groups are shaped like rings, moons or chains: two points can be in the same group yet far apart, connected only through neighbours.</p>
        <p><b>Spectral clustering</b> handles this by thinking in terms of a graph: connect each point to its near neighbours, then find the cut that separates the graph into well-connected pieces. Mathematically it takes the leading eigenvectors of the graph Laplacian (linear algebra chapter) as new coordinates and runs k-means there.</p>
        <p>Our neighbourhoods are compact blobs, so a GMM is the right tool for them; spectral clustering earns its keep on connected, non-convex shapes and on graph data like social networks.</p>
        <dl className="lsn-qa"><dt>GMM vs k-means?</dt><dd>k-means is a GMM with equal round clusters and hard assignments; a GMM has full covariances and soft probabilities.</dd></dl>
        <dl className="lsn-qa"><dt>What does EM guarantee?</dt><dd>The likelihood never decreases; it converges to a local optimum, so use several starts.</dd></dl>
        <dl className="lsn-qa"><dt>When spectral clustering?</dt><dd>Non-convex shapes or data already given as a similarity graph.</dd></dl>
      </>
    ),
    stage: at(4, <EmMovie start={39} />),
    takeaway: 'Spectral: cluster the similarity graph via Laplacian eigenvectors.',
  },
];

export default function LcGmmSpectralClustering({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
