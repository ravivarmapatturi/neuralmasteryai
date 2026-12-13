import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { FamilyMovie, JudgeMovie, ScaleMovie } from '../three/learn/UnsupervisedScenes';
import { JUDGE, PC, SCALE_ARI } from '../three/learn/unsupervisedMath';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f2 = (v: number) => v.toFixed(2);

const FLOW = ['No labels', 'Four families', 'Judging results', 'Scaling pitfall', 'Which family', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="unsupervised learning flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'What there is to learn without labels',
    body: (
      <>
        <p className="lsn-definition"><b>Unsupervised learning</b> finds structure in data without labels: <b>clustering</b> groups similar points, <b>dimensionality reduction</b> compresses features while keeping the important variation, and <b>anomaly detection</b> flags unusual points.</p>
        <p><b>In plain words:</b> the data comes with no answers attached. Instead of learning to predict a label, the model looks for structure on its own: groups of similar points, the few directions that matter, or points that do not fit anywhere.</p>
        <p>Supervised learning sees pairs (x, y) and learns P(y | x). Unsupervised learning sees only x<sub>1</sub>, …, x<sub>n</sub>, drawn from some distribution p(x). Everything it can learn is a property of that distribution.</p>
        <Tex block>{String.raw`\text{data: } \mathbf{x}_1,\dots,\mathbf{x}_n \sim p(\mathbf{x}) \qquad \text{goal: describe } p(\mathbf{x})`}</Tex>
        <p>The stage shows one small cloud of 78 points with no labels. Switch the question you ask of it.</p>
      </>
    ),
    stage: at(0, <FamilyMovie />),
    takeaway: 'No labels: everything learnable is a property of p(x).',
  },
  {
    title: 'The four families',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Clustering</b>Is p(x) made of separate pieces? Groups points closer to each other than to the rest.</li>
          <li style={def('#9333ea')}><b>Dimensionality reduction</b>{`Does p(x) live near a lower-dimensional surface? Here one direction keeps ${(PC.share * 100).toFixed(0)}% of the variance.`}</li>
          <li style={def('#dc2626')}><b>Anomaly detection</b>Where is p(x) very small? Points in regions the data almost never visits.</li>
          <li style={def('#16a34a')}><b>Pattern mining</b>Which values occur together more than chance? Association rules and topic models.</li>
        </ul>
        <p>Density estimation ties them together: a Gaussian mixture estimates p(x) as a sum of bumps, each bump is a cluster, and low-density points are anomalies.</p>
      </>
    ),
    stage: at(1, <FamilyMovie />),
    takeaway: 'Clusters, low-dimensional structure, rare regions, co-occurrences.',
  },
  {
    title: 'Judging a result without labels',
    body: (
      <>
        <p>With no answer key, internal scores measure geometry. The silhouette of a point compares its mean distance to its own cluster (a) with the nearest other cluster (b):</p>
        <Tex block>{String.raw`s = \frac{b - a}{\max(a, b)}`}</Tex>
        <p>{`On two half-moons, k-means scores silhouette ${f2(JUDGE.km.sil)} but agrees with the true moons only at ARI ${f2(JUDGE.km.ari)}. DBSCAN finds the moons exactly (ARI ${f2(JUDGE.db.ari)}) yet scores a lower silhouette, ${f2(JUDGE.db.sil)}. Silhouette rewards round compact clusters, not correct ones.`}</p>
        <p>The Adjusted Rand Index needs labels: 0 for random agreement, 1 for perfect. Kleinberg showed no clustering method can be scale-invariant, rich and consistent at once, so judge against the purpose and check stability.</p>
      </>
    ),
    stage: at(2, <JudgeMovie />),
    takeaway: 'Higher silhouette is not the same as the right groups.',
  },
  {
    title: 'Pitfall: features on different scales',
    body: (
      <>
        <p>Every distance-based method adds squared differences across features. If income is measured in dollars and age in years, income dominates.</p>
        <p>{`In this toy, the real groups differ only in age. k-means on raw units splits by income noise: ARI ${f2(SCALE_ARI.raw)}. After standardizing each feature to mean 0 and variance 1, the same k-means recovers the groups: ARI ${f2(SCALE_ARI.std)}.`}</p>
        <ol className="lsn-steps">
          <li>Scale features (standardize, or a robust scaler with outliers).</li>
          <li>Reduce dimensions before clustering high-dimensional data.</li>
          <li>Remember no formula picks k for you.</li>
        </ol>
      </>
    ),
    stage: at(3, <ScaleMovie />),
    takeaway: 'Scale before any distance: raw units let the largest-range feature decide.',
  },
  {
    title: 'Which family for which question',
    body: (
      <>
        <p>Start from the question. "Which customers behave alike?" is clustering; "can 64 pixels be described by 10 numbers?" is dimensionality reduction; "which transactions look unusual?" is anomaly detection (isolation forest is a strong default); "what is bought together?" is pattern mining.</p>
        <p>Modern practice clusters and searches learned embeddings rather than raw features. Treat every pattern found as a hypothesis to check against domain evidence.</p>
      </>
    ),
    stage: at(4, <FamilyMovie />),
    takeaway: 'Pick the family from the question; treat the output as a hypothesis.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does unsupervised learning try to learn?</dt><dd>Properties of p(x): its groups, low-dimensional shape, low-density regions and co-occurrences.</dd></dl>
        <dl className="lsn-qa"><dt>Why can a high silhouette be misleading?</dt><dd>{`It rewards round, compact clusters. On half-moons k-means gets ${f2(JUDGE.km.sil)} silhouette but ARI ${f2(JUDGE.km.ari)}, while the correct DBSCAN split scores lower silhouette.`}</dd></dl>
        <dl className="lsn-qa"><dt>Silhouette vs ARI?</dt><dd>Silhouette is internal (no labels, geometry only); ARI is external (agreement with known labels, chance-corrected).</dd></dl>
        <dl className="lsn-qa"><dt>Why scale features before k-means?</dt><dd>Euclidean distance sums squared differences, so the feature with the largest numeric range dominates the clustering.</dd></dl>
        <dl className="lsn-qa"><dt>What does Kleinberg's theorem say?</dt><dd>No clustering function is simultaneously scale-invariant, rich and consistent, so there is no single correct clustering objective.</dd></dl>
      </>
    ),
    stage: at(5, <JudgeMovie />),
    takeaway: 'p(x), four families, silhouette vs ARI, scaling, Kleinberg.',
  },
];

export default function LcUnsupervisedLearning({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
