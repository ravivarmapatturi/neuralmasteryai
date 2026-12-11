import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { IcaMovie, KurtMovie, TsneMovie } from '../three/learn/IcaTsneScenes';
import { BEST_TH, GAPS, ICA_CORR, KURT_SRC, MIX_CORR } from '../three/learn/icaTsneMath';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f2 = (v: number) => v.toFixed(2);

const STEPS: LessonStep[] = [
  {
    title: 'ICA: the mixing model',
    body: (
      <>
        <p className="lsn-definition"><b>ICA</b> separates mixed signals into statistically independent sources. <b>t-SNE</b> and <b>UMAP</b> are non-linear dimensionality reduction methods that map high-dimensional data to 2D or 3D while preserving local neighbourhoods, mainly for visualization.</p>
        <p>Two people talk, two microphones each record a different blend. Independent Component Analysis assumes the observations are a linear mix of statistically independent sources and recovers them:</p>
        <Tex block>{String.raw`\mathbf{x} = A\,\mathbf{s}, \qquad \hat{\mathbf{s}} = W\mathbf{x}, \quad W \approx A^{-1}`}</Tex>
        <p>{`On the stage a sine and a sawtooth are mixed by A = [[1, 0.6], [0.5, 1]]. Each microphone still correlates ${f2(MIX_CORR[0])} and ${f2(MIX_CORR[1])} with its best-matching source: clearly mixed.`}</p>
      </>
    ),
    stage: <IcaMovie />,
    takeaway: 'ICA un-mixes x = As into independent sources.',
  },
  {
    title: 'ICA: non-Gaussianity points to the sources',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>Whiten</b>: centre and rotate/scale so the covariance is the identity. PCA does this, and it leaves only an unknown rotation.</li>
          <li><b>Rotate</b>: by the central limit theorem a sum of independent signals is more Gaussian than its parts, so choose the rotation whose outputs are least Gaussian (kurtosis or negentropy; FastICA does this with fixed-point updates).</li>
        </ol>
        <p>{`The sources have excess kurtosis ${f2(KURT_SRC[0])} and ${f2(KURT_SRC[1])} (sub-Gaussian). Scanning rotations finds a sharp peak at ${(BEST_TH * 180 / Math.PI).toFixed(0)}°, and the recovered signals correlate ${f2(ICA_CORR[0])} and ${f2(ICA_CORR[1])} with the true ones.`}</p>
        <p>ICA cannot recover the order, sign or scale of sources, and fails if more than one source is Gaussian.</p>
      </>
    ),
    stage: <KurtMovie />,
    takeaway: 'Whiten, then rotate to maximize non-Gaussianity; order/sign/scale are lost.',
  },
  {
    title: 't-SNE: matching neighbourhoods',
    body: (
      <>
        <p>t-SNE (t-distributed stochastic neighbor embedding) is for visualization. In high dimensions it turns distances into neighbour probabilities with a Gaussian whose width per point is set by the perplexity (an effective number of neighbours):</p>
        <Tex block>{String.raw`p_{j|i} \propto e^{-\lVert \mathbf{x}_i-\mathbf{x}_j\rVert^2 / 2\sigma_i^2}, \qquad q_{ij} \propto \big(1 + \lVert \mathbf{y}_i-\mathbf{y}_j\rVert^2\big)^{-1}`}</Tex>
        <p>It then moves 2-D points y by gradient descent to minimize KL(P ‖ Q). The heavy-tailed Student-t in 2-D lets moderately distant points sit far apart, avoiding the crowding problem. The stage runs the real optimisation with early exaggeration for the first 100 steps.</p>
      </>
    ),
    stage: <TsneMovie />,
    takeaway: 't-SNE matches neighbour probabilities: Gaussian in high-D, Student-t in 2-D.',
  },
  {
    title: 'How to read these plots',
    body: (
      <>
        <p>{`In 10-D the far clusters are ${GAPS.orig.ratio.toFixed(1)}× farther apart than the near pair. PCA keeps that (${GAPS.pca.ratio.toFixed(1)}×). t-SNE with perplexity 30 squeezes it to ${GAPS.tsne.ratio.toFixed(1)}×: it preserves who is next to whom, not how far.`}</p>
        <ul className="lsn-defs">
          <li style={def('#dc2626')}><b>Distances between clusters</b>Not meaningful in t-SNE; only partly in UMAP.</li>
          <li style={def('#ea580c')}><b>Cluster sizes</b>Not meaningful: t-SNE equalizes densities.</li>
          <li style={def('#2563eb')}><b>Perplexity / n_neighbors</b>Changes the picture; try several and different seeds.</li>
        </ul>
      </>
    ),
    stage: <TsneMovie />,
    takeaway: 't-SNE keeps neighbours, not distances or sizes.',
  },
  {
    title: 'UMAP',
    body: (
      <>
        <p>UMAP (Uniform Manifold Approximation and Projection) builds a weighted k-nearest-neighbour graph (n_neighbors), then optimizes a 2-D layout with a cross-entropy loss so the low-dimensional graph matches. It is much faster than exact t-SNE, keeps somewhat more global structure, and can transform new points.</p>
        <p>min_dist controls how tightly points pack. Use either for exploration and to embed for clustering with care; never treat the axes or gap sizes as measurements.</p>
      </>
    ),
    stage: <TsneMovie />,
    takeaway: 'UMAP: kNN graph + cross-entropy layout; faster, more global, has transform().',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>PCA vs ICA?</dt><dd>PCA finds uncorrelated directions of maximum variance; ICA finds statistically independent sources by maximizing non-Gaussianity after whitening.</dd></dl>
        <dl className="lsn-qa"><dt>Why does ICA need non-Gaussian sources?</dt><dd>After whitening, any rotation of Gaussian sources is still Gaussian with identity covariance, so the rotation is unidentifiable.</dd></dl>
        <dl className="lsn-qa"><dt>Why the Student-t in t-SNE's low-dimensional space?</dt><dd>Its heavy tails let moderately distant pairs be placed far apart, fixing the crowding problem.</dd></dl>
        <dl className="lsn-qa"><dt>Can you read cluster distances off a t-SNE plot?</dt><dd>{`No. Here a ${GAPS.orig.ratio.toFixed(1)}× gap ratio became ${GAPS.tsne.ratio.toFixed(1)}×. Only local neighbourhoods are preserved.`}</dd></dl>
        <dl className="lsn-qa"><dt>t-SNE vs UMAP in practice?</dt><dd>UMAP is faster, scales to millions, keeps more global structure and supports transform on new data; both are for visualization, not measurement.</dd></dl>
      </>
    ),
    stage: <IcaMovie />,
    takeaway: 'Mixing model, whitening, kurtosis, t-SNE KL, reading plots, UMAP.',
  },
];

export default function LcIcaTsneUmap({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
