import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ExplainedMovie, ProjectMovie, SweepMovie } from '../three/learn/PcaHouse3D';
import { AREA_RANGE, COV, PC, RECON_MSE } from '../three/learn/pcaHouses';

const f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const FLOW = ['Fewer numbers', 'Direction of most spread', 'Project', 'How much is kept', 'SVD & practice'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="PCA flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const deg = Math.round((PC.ang * 180) / Math.PI);

const STEPS: LessonStep[] = [
  {
    title: 'What PCA is: describe the data with fewer numbers',
    body: (
      <>
        <p className="lsn-definition"><b>Principal component analysis (PCA)</b> finds new axes, the <b>principal components</b>, ordered by how much of the data's variance lies along each. Keeping only the first few gives a lower-dimensional version of the data that loses as little information as possible.</p>
        <p>Our neighbourhood houses have two numbers each, size and price per m² (standardized). They are strongly related: bigger houses tend to be cheaper per m². When two numbers move together, one well-chosen combination can carry most of what both say.</p>
        <p>With 2 features that saves little; with 1,000 features (pixels, words, sensors) reducing to 20 makes models faster, plots possible, and noise smaller.</p>
      </>
    ),
    stage: at(0, <SweepMovie />),
    takeaway: 'PCA: new axes ordered by variance; keep the top few.',
  },
  {
    title: 'The direction with the most spread',
    body: (
      <>
        <p>{`Pick a direction and drop every house onto it at a right angle (the purple dots). Measure how spread out the dropped points are: their variance. The stage turns the direction from 0° to ${deg}°: along size alone the variance is 1.00; along the best direction it is ${f2(PC.l1)}.`}</p>
        <p>That best direction is the <b>first principal component</b>. It is the top <b>eigenvector</b> of the covariance matrix, exactly the "direction the matrix only stretches" from the linear algebra chapter, and its eigenvalue is the variance along it:</p>
        <Tex block>{String.raw`\Sigma = \begin{bmatrix} ${f2(COV[0][0])} & ${f2(COV[0][1])} \\ ${f2(COV[1][0])} & ${f2(COV[1][1])} \end{bmatrix},\qquad \Sigma\,\mathbf{u}_1 = ${f2(PC.l1)}\,\mathbf{u}_1`}</Tex>
      </>
    ),
    stage: at(1, <SweepMovie />),
    takeaway: 'PC1 = direction of maximum variance = top eigenvector of the covariance.',
  },
  {
    title: 'Project: two numbers become one',
    body: (
      <>
        <p>Keep, for each house, only its position along PC1. The stage slides every house onto that line. Each house is now described by one number instead of two.</p>
        <p>{`Colour the houses by their hidden neighbourhood: suburbs land between ${f2(AREA_RANGE[1].min)} and ${f2(AREA_RANGE[1].max)}, new towers between ${f2(AREA_RANGE[2].min)} and ${f2(AREA_RANGE[2].max)}, old town between ${f2(AREA_RANGE[0].min)} and ${f2(AREA_RANGE[0].max)}. Old town and new towers no longer overlap at all; suburbs and new towers overlap a little. One number keeps most of the structure.`}</p>
      </>
    ),
    stage: at(2, <ProjectMovie />),
    takeaway: 'Projection: keep each point\'s coordinate along the top components.',
  },
  {
    title: 'How much is kept',
    body: (
      <>
        <p>{`The two eigenvalues, ${f3(PC.l1)} and ${f3(PC.l2)}, add up to the total variance. PC1's share, the `}<b>explained variance ratio</b>{`, is ${(PC.explained * 100).toFixed(1)}%.`}</p>
        <p>{`What is lost is exactly the rest: rebuild each house from its PC1 coordinate alone and the average squared error is ${f3(RECON_MSE)}, the second eigenvalue. Maximising kept variance and minimising reconstruction error are the same goal.`}</p>
        <p>With many features, plot the explained variance per component (a <b>scree plot</b>) and keep enough components for, say, 95% of the variance.</p>
      </>
    ),
    stage: at(3, <ExplainedMovie />),
    takeaway: 'Explained variance = eigenvalue share; what you drop is the reconstruction error.',
  },
  {
    title: 'SVD, and using PCA well',
    body: (
      <>
        <p>In practice PCA is computed with the <b>singular value decomposition</b> of the centred data matrix, X = U Σ Vᵀ (turn, stretch, turn, from the linear algebra chapter). The rows of Vᵀ are the principal directions, and each eigenvalue is a singular value squared divided by n. It is more accurate than building the covariance matrix and scales to huge data with randomized SVD.</p>
        <ul>
          <li><b>Standardize first</b>: otherwise the feature with the biggest units dominates PC1.</li>
          <li>PCA only finds <b>straight</b> directions; curved structure needs kernel PCA, t-SNE or UMAP (next chapter).</li>
          <li>Components are mixtures of features: good for compression, harder to explain.</li>
        </ul>
        <dl className="lsn-qa"><dt>What is a principal component?</dt><dd>An eigenvector of the covariance matrix; the first one points along the maximum variance.</dd></dl>
        <dl className="lsn-qa"><dt>How do you choose the number of components?</dt><dd>Cumulative explained variance (for example 95%), a scree plot's elbow, or downstream performance.</dd></dl>
        <dl className="lsn-qa"><dt>PCA and SVD?</dt><dd>PCA's directions are the right singular vectors of the centred data matrix.</dd></dl>
      </>
    ),
    stage: at(4, <ExplainedMovie />),
    takeaway: 'Compute PCA via SVD; standardize first; linear only.',
  },
];

export default function LcPcaSvd({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
