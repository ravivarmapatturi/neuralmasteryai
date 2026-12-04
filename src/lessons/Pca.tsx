import LessonShell, { type LessonStep } from './LessonShell';
import { CentreMovie, EigenMovie, FeaturesMovie, ProjectMovie, ReconMovie, SpinMovie, SvdMovie } from './three/PcaScenes';

const STEPS: LessonStep[] = [
  {
    title: 'Every feature is one dimension',
    body: (
      <>
        <p>Say we record three numbers for each of 36 students: hours studied, practice tests taken and hours slept. Each number gets its own axis, so each student becomes one point in 3D space. With 50 features it would be a point in 50-dimensional space; we stay at 3 so you can see it.</p>
        <p>Look at the shape. The points do not fill a ball. They lie close to a thin tilted sheet, because students who study more also take more practice tests (and sleep a bit differently). When features move together like this we call them correlated, and it means the three numbers carry less than three numbers' worth of information.</p>
      </>
    ),
    stage: <FeaturesMovie />,
    takeaway: 'n features put each example in n-dimensional space; correlated features make the cloud flat or thin.',
  },
  {
    title: 'Step 1: centre the data',
    body: (
      <>
        <p>PCA looks for directions through the middle of the cloud, so first we move the middle to the origin. Compute the average of each feature (the mean vector μ) and subtract it from every row: <code>x − μ</code>.</p>
        <p>Nothing about the shape changes. Only the position does. Skipping this step makes the first direction point at the mean instead of along the spread.</p>
      </>
    ),
    stage: <CentreMovie />,
    takeaway: 'Subtract the mean from every feature so directions start at the cloud centre.',
  },
  {
    title: 'Step 2: find the direction of greatest spread',
    body: (
      <>
        <p>Pick any direction through the origin (a unit vector <code>d</code>). Project every point onto it: drop it straight onto the line, landing at the number <code>x · d</code>. Those landing spots are the red shadows.</p>
        <p>Some directions squash the shadows together; others spread them out. The spread is measured by their variance. PCA's first component, PC1, is the direction where that variance is as large as possible. Sweep the line or turn it yourself and watch the bar hit its maximum.</p>
      </>
    ),
    stage: <SpinMovie />,
    takeaway: 'PC1 is the unit direction whose projections have the largest variance.',
  },
  {
    title: 'Step 3: covariance and its eigenvectors',
    body: (
      <>
        <p>Searching by hand works for 3 features but not for 500. The covariance matrix Σ answers it directly: entry (i, j) says how features i and j vary together. The variance along any direction d is <code>dᵀ Σ d</code>, and it is maximised by the top eigenvector of Σ.</p>
        <p>So the principal components are the eigenvectors of Σ, sorted by eigenvalue. Each eigenvalue is the variance along its axis. Each next component is perpendicular to the ones before and takes the largest spread left over.</p>
      </>
    ),
    stage: <EigenMovie />,
    takeaway: 'Principal components = eigenvectors of the covariance matrix; eigenvalues = variance along each.',
  },
  {
    title: 'Step 4: project to fewer dimensions',
    body: (
      <>
        <p>Now reduce. Keep the first k components and describe every student only by their coordinates along those: <code>z = (x − μ)·[v₁ v₂]</code>. Geometrically each point drops straight onto the plane spanned by PC1 and PC2.</p>
        <p>Lay that plane flat and you have a 2D chart of 3D data. Because PC3 had very little spread, almost nothing moved far when we dropped the points: we lost little information.</p>
      </>
    ),
    stage: <ProjectMovie />,
    takeaway: 'Dimensionality reduction = keep the coordinates along the top k components.',
  },
  {
    title: 'SVD: the same answer without the covariance',
    body: (
      <>
        <p>In practice libraries do not build Σ. They factor the centred data matrix directly with the singular value decomposition: <code>X = U Σ Vᵀ</code>.</p>
        <p>The rows of <code>Vᵀ</code> are exactly the principal directions. The singular values σ measure stretch along them, and <code>λ = σ² / (n − 1)</code> turns them into the eigenvalues you saw. <code>X V</code> (or <code>U Σ</code>) gives the projected coordinates. This is more numerically stable and works when there are more features than rows.</p>
      </>
    ),
    stage: <SvdMovie />,
    takeaway: 'SVD of the centred data gives the principal directions (V) and their strength (σ) in one step.',
  },
  {
    title: 'How many components to keep',
    body: (
      <>
        <p>Rebuild each point from k components and compare with the original. The red stick is what was lost. Keep 1 and the sticks are visible; keep 2 and they almost vanish; keep 3 and the rebuild is exact.</p>
        <p>The bars show cumulative variance kept. A common rule is to keep enough components for 90 to 95%. Standardise features first when they use different units, otherwise the feature with the biggest numbers dominates PC1. PCA only finds straight directions; curved structure needs kernel PCA, t-SNE or UMAP.</p>
      </>
    ),
    stage: <ReconMovie />,
    takeaway: 'Choose k by the variance kept and the reconstruction error you can accept.',
  },
];

export default function Pca({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
