import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ReconMovie, ScreeMovie, SweepMovie } from '../three/learn/PcaSvdScenes';
import { LAM, PX, reconErr, SCREE, TH1, TOTAL } from '../three/learn/pcaMath';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f2 = (v: number) => v.toFixed(2);
const pc = (v: number) => `${(v * 100).toFixed(0)}%`;

const STEPS: LessonStep[] = [
  {
    title: 'The direction of greatest variance',
    body: (
      <>
        <p className="lsn-definition"><b>Principal component analysis (PCA)</b> reduces dimensionality by projecting data onto the orthogonal directions of greatest variance (the principal components), computed from the singular value decomposition (<b>SVD</b>) of the centred data. <b>Kernel PCA</b> does this in a non-linear feature space.</p>
        <p>PCA looks for the unit direction u along which the centred data, once projected, varies the most:</p>
        <Tex block>{String.raw`\mathbf{u}_1 = \arg\max_{\lVert \mathbf{u} \rVert = 1} \mathbf{u}^\top \Sigma \mathbf{u}, \qquad \Sigma = \tfrac{1}{n-1} X^\top X`}</Tex>
        <p>{`A Lagrange multiplier turns this into Σu = λu: the answer is the top eigenvector, and the variance it captures is its eigenvalue. On the stage, sweeping the angle finds the peak ${f2(LAM[0])} at ${(TH1 * 180 / Math.PI).toFixed(0)}°, exactly λ₁ of the covariance matrix of these ${PX.length} points.`}</p>
      </>
    ),
    stage: <SweepMovie />,
    takeaway: 'PC1 = top eigenvector of the covariance; its eigenvalue = variance captured.',
  },
  {
    title: 'The same answer from reconstruction',
    body: (
      <>
        <p>Instead ask: which line, if every point is replaced by its projection, loses the least? Because total variance is fixed (Pythagoras), kept + lost = total:</p>
        <Tex block>{String.raw`\underbrace{\operatorname{tr}\Sigma}_{\text{total}} = \underbrace{\mathbf{u}^\top\Sigma\mathbf{u}}_{\text{kept}} + \underbrace{\tfrac{1}{n-1}\textstyle\sum_i \lVert \mathbf{x}_i - (\mathbf{u}^\top\mathbf{x}_i)\mathbf{u} \rVert^2}_{\text{lost}}`}</Tex>
        <p>{`Here total = ${f2(TOTAL)}. Keeping PC1 loses only ${f2(reconErr(TH1))}; keeping PC2 instead loses ${f2(reconErr(TH1 + Math.PI / 2))}. Maximum variance and minimum reconstruction error are the same problem.`}</p>
      </>
    ),
    stage: <ReconMovie />,
    takeaway: 'Max variance kept ⇔ min squared reconstruction error.',
  },
  {
    title: 'PCA is the SVD of the centred data',
    body: (
      <>
        <p>Write the centred data matrix as X = U S V<sup>⊤</sup>. Then</p>
        <Tex block>{String.raw`X^\top X = V S^2 V^\top \;\Rightarrow\; \text{PCs} = \text{columns of } V,\quad \lambda_i = \frac{s_i^2}{n-1},\quad \text{scores} = XV = US`}</Tex>
        <p>Libraries compute PCA with the SVD rather than forming X<sup>⊤</sup>X: it is more numerically stable (forming X<sup>⊤</sup>X squares the condition number) and randomized SVD handles large matrices fast.</p>
      </>
    ),
    stage: <SweepMovie />,
    takeaway: 'Right singular vectors = principal directions; λ = s²/(n−1).',
  },
  {
    title: 'How many components, and whose variance?',
    body: (
      <>
        <p>{`Six features generated from two hidden factors plus noise. Standardized, PC1 and PC2 explain ${pc(SCREE.std.ratio[0])} and ${pc(SCREE.std.ratio[1])}: ${pc(SCREE.std.cum[1])} together, then a flat tail of noise. Keep components up to a cumulative target (90–95%) or the elbow of the scree plot.`}</p>
        <p>{`Leave feature f6 in units 100× larger and PCA is fooled: PC1 "explains" ${pc(SCREE.raw.ratio[0])} and its loading on f6 is ${f2(SCREE.raw.pc1[5])}. PCA maximizes variance in whatever units you give it, so standardize features measured on different scales.`}</p>
      </>
    ),
    stage: <ScreeMovie />,
    takeaway: 'Choose k by cumulative explained variance; standardize mixed units first.',
  },
  {
    title: 'Beyond linear: kernel PCA and truncated SVD',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#9333ea')}><b>Kernel PCA</b>Do PCA in a feature space defined by a kernel (e.g. RBF), using only the n×n kernel matrix. It can unroll curved structure, but costs O(n²) memory and has no simple inverse map.</li>
          <li style={def('#2563eb')}><b>Truncated SVD</b>Keep the top k singular triplets of X without centring, so sparse matrices (TF-IDF, ratings) stay sparse. On TF-IDF it is called LSA.</li>
          <li style={def('#16a34a')}><b>Incremental / randomized</b>For data that does not fit in memory or very wide matrices.</li>
        </ul>
      </>
    ),
    stage: <ScreeMovie />,
    takeaway: 'Kernel PCA for curved structure; truncated SVD for sparse matrices.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is PC1?</dt><dd>The unit direction maximizing the variance of the projected centred data: the top eigenvector of the covariance matrix.</dd></dl>
        <dl className="lsn-qa"><dt>How are PCA and SVD related?</dt><dd>For centred X = USV<sup>⊤</sup>, the columns of V are the principal directions and λ<sub>i</sub> = s<sub>i</sub>²/(n − 1).</dd></dl>
        <dl className="lsn-qa"><dt>Why standardize before PCA?</dt><dd>PCA maximizes variance in the given units, so a feature with a large numeric range dominates PC1 regardless of its importance.</dd></dl>
        <dl className="lsn-qa"><dt>How do you pick the number of components?</dt><dd>Cumulative explained variance (e.g. 95%), the scree elbow, or downstream validation performance.</dd></dl>
        <dl className="lsn-qa"><dt>When use truncated SVD instead of PCA?</dt><dd>For large sparse matrices, where centring would destroy sparsity.</dd></dl>
      </>
    ),
    stage: <ReconMovie />,
    takeaway: 'Eigenvectors, reconstruction, SVD, scaling, k, kernels.',
  },
];

export default function LcPcaSvd({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
