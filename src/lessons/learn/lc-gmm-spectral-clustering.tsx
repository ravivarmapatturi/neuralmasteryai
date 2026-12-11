import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BicMovie, EmMovie, SpectralMovie } from '../three/learn/GmmScenes';
import { BIC, EM_ARI, EM_RUN, KM_ARI, RING_ARI } from '../three/learn/gmmMath';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f2 = (v: number) => v.toFixed(2);
const best = BIC.reduce((a, b) => (b.bic < a.bic ? b : a));

const STEPS: LessonStep[] = [
  {
    title: 'The mixture model',
    body: (
      <>
        <p className="lsn-definition">A <b>Gaussian mixture model (GMM)</b> clusters data by modelling it as a weighted sum of Gaussian distributions, fitted with expectation–maximization, so each point gets a probability of belonging to each cluster. <b>Spectral clustering</b> clusters the points using eigenvectors of a similarity graph, which finds non-convex shapes.</p>
        <p>A Gaussian mixture says each point was produced by first picking a component k with probability π<sub>k</sub>, then drawing from that component's Gaussian:</p>
        <Tex block>{String.raw`p(\mathbf{x}) = \sum_{k=1}^{K} \pi_k\, \mathcal{N}(\mathbf{x} \mid \boldsymbol{\mu}_k, \boldsymbol{\Sigma}_k)`}</Tex>
        <p>Each component has its own mean and full covariance, so clusters can be elongated, tilted and of different sizes. The result is a soft assignment: a probability for every cluster.</p>
      </>
    ),
    stage: <EmMovie />,
    takeaway: 'GMM = weighted sum of Gaussians; covariances let clusters be ellipses.',
  },
  {
    title: 'Fitting it: the EM algorithm',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>E-step</b>: responsibilities, the posterior that component k produced point i.</li>
          <li><b>M-step</b>: refit each π<sub>k</sub>, μ<sub>k</sub>, Σ<sub>k</sub> as responsibility-weighted averages.</li>
        </ol>
        <Tex block>{String.raw`r_{ik} = \frac{\pi_k \mathcal{N}(\mathbf{x}_i \mid \boldsymbol{\mu}_k, \boldsymbol{\Sigma}_k)}{\sum_j \pi_j \mathcal{N}(\mathbf{x}_i \mid \boldsymbol{\mu}_j, \boldsymbol{\Sigma}_j)}, \qquad \boldsymbol{\mu}_k = \frac{\sum_i r_{ik}\mathbf{x}_i}{\sum_i r_{ik}}`}</Tex>
        <p>{`Each round never lowers the log-likelihood. On the stage it climbs from ${EM_RUN[0].ll.toFixed(1)} to ${EM_RUN.at(-1)!.ll.toFixed(1)} over 60 iterations, with a long plateau before the ellipses finally separate the two stripes. k-means is the limit of EM with equal, shrinking spherical covariances and hard assignments.`}</p>
      </>
    ),
    stage: <EmMovie />,
    takeaway: 'E-step: soft assign; M-step: weighted refit; likelihood never decreases.',
  },
  {
    title: 'Why the shapes matter',
    body: (
      <>
        <p>{`The two thin parallel stripes are closer to each other across than along their length. k-means, which only measures distance to a centre, cuts them crosswise: ARI ${f2(KM_ARI)}. The GMM, with a tilted covariance per stripe, recovers all three groups: ARI ${f2(EM_ARI)}.`}</p>
        <ul className="lsn-defs">
          <li style={def('#dc2626')}><b>Singularities</b>A component can collapse onto one point (Σ → 0, likelihood → ∞). Add a small reg_covar to the diagonal.</li>
          <li style={def('#2563eb')}><b>Covariance type</b>full, tied, diag or spherical: fewer parameters when data is scarce.</li>
          <li style={def('#16a34a')}><b>Restarts</b>EM finds a local optimum, so initialise from k-means and use several restarts.</li>
        </ul>
      </>
    ),
    stage: <EmMovie />,
    takeaway: 'Full covariances capture elongated clusters k-means cuts in half.',
  },
  {
    title: 'Choosing k with BIC',
    body: (
      <>
        <p>Because a GMM is a probability model, k can be chosen with an information criterion that trades fit against parameter count p:</p>
        <Tex block>{String.raw`\text{BIC} = -2 \log L + p \log n`}</Tex>
        <p>{`Here BIC is lowest at k = ${best.k} (${best.bic.toFixed(0)}), the true number. Note the k = 4 fit reached a lower log-likelihood (${BIC[3].ll.toFixed(0)}) than k = 3 (${BIC[2].ll.toFixed(0)}): a single EM run can get stuck, which is why restarts matter.`}</p>
      </>
    ),
    stage: <BicMovie />,
    takeaway: 'Lowest BIC picks k; remember EM can stop at a local optimum.',
  },
  {
    title: 'Spectral clustering: cutting a graph',
    body: (
      <>
        <p>Some clusters are not blobs at all. Spectral clustering builds a similarity graph, w<sub>ij</sub> = exp(−‖x<sub>i</sub> − x<sub>j</sub>‖² / 2σ²), and looks for a cut that removes little edge weight while keeping both sides large (normalized cut).</p>
        <Tex block>{String.raw`L_{\text{sym}} = I - D^{-1/2} W D^{-1/2}`}</Tex>
        <ol className="lsn-steps">
          <li>Take the eigenvectors of the k smallest eigenvalues of the Laplacian.</li>
          <li>Use them as new coordinates for each point (rows normalized).</li>
          <li>Run k-means in that space.</li>
        </ol>
        <p>{`On two concentric rings, k-means scores ARI ${f2(RING_ARI.km)}; spectral clustering scores ${f2(RING_ARI.spec)}. The two smallest eigenvalues are ${RING_ARI.vals[0].toFixed(3)} and ${RING_ARI.vals[1].toFixed(3)}, nearly zero: two almost-disconnected components.`}</p>
      </>
    ),
    stage: <SpectralMovie />,
    takeaway: 'Similarity graph → Laplacian eigenvectors → k-means in that space.',
  },
  {
    title: 'Choosing among the clustering methods',
    body: (
      <>
        <p>k-means for round clusters at scale; GMM when clusters are elliptical or you need probabilities and BIC; DBSCAN/HDBSCAN for arbitrary shapes and noise; spectral for graph-shaped structure on up to tens of thousands of points (it needs an n×n affinity and an eigendecomposition); hierarchical when you want the whole tree.</p>
      </>
    ),
    stage: <SpectralMovie />,
    takeaway: 'Match the method to what a cluster means in your data.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What do the E and M steps do?</dt><dd>E computes responsibilities (posterior of each component per point); M refits weights, means and covariances as responsibility-weighted averages.</dd></dl>
        <dl className="lsn-qa"><dt>How is k-means related to a GMM?</dt><dd>It is the hard-assignment limit of EM with equal spherical covariances shrinking to zero.</dd></dl>
        <dl className="lsn-qa"><dt>Why can GMM likelihood blow up?</dt><dd>A component can collapse onto one point with zero variance; regularize the covariance diagonal.</dd></dl>
        <dl className="lsn-qa"><dt>How do you pick k for a GMM?</dt><dd>Fit several k and take the lowest BIC = −2 log L + p log n.</dd></dl>
        <dl className="lsn-qa"><dt>Why does spectral clustering separate concentric rings?</dt><dd>It clusters connectivity in a similarity graph, not distance to a centre; the Laplacian's small eigenvectors are near-constant on each connected ring.</dd></dl>
      </>
    ),
    stage: <BicMovie />,
    takeaway: 'Mixture, EM, singularities, BIC, spectral cut.',
  },
];

export default function LcGmmSpectral({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
