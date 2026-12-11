import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DbscanMovie, DensityMovie, KdistMovie } from '../three/learn/DbscanScenes';
import { MIN_PTS, RUNS, V_RUNS } from '../three/learn/dbscanMath';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const [small, mid, big] = RUNS;
const [vs, vm, vb] = V_RUNS;

const STEPS: LessonStep[] = [
  {
    title: 'Density, defined',
    body: (
      <>
        <p className="lsn-definition"><b>DBSCAN</b> clusters points that sit in dense regions: a point with at least minPts neighbours within radius ε is a core point, clusters grow from core points, and isolated points are labelled noise. <b>HDBSCAN</b> removes the fixed ε by considering all densities.</p>
        <p>DBSCAN says a cluster is a dense region separated from others by sparse space. Two parameters define dense: a radius ε and a count min_samples.</p>
        <Tex block>{String.raw`N_\varepsilon(\mathbf{x}) = \{\mathbf{y} : \lVert \mathbf{x}-\mathbf{y} \rVert \le \varepsilon\}, \qquad \mathbf{x}\text{ is core} \iff |N_\varepsilon(\mathbf{x})| \ge \text{min\_samples}`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Core point</b>{`At least ${MIN_PTS} points (itself included) within ε.`}</li>
          <li style={def('#ea580c')}><b>Border point</b>Not core, but inside the ε-ball of a core point.</li>
          <li style={def('#94a3b8')}><b>Noise</b>Neither: labelled −1, belongs to no cluster.</li>
        </ul>
      </>
    ),
    stage: <DbscanMovie />,
    takeaway: 'Core = enough neighbours within ε; border = near a core; the rest is noise.',
  },
  {
    title: 'The algorithm and its cost',
    body: (
      <>
        <p>Pick an unvisited core point, start a cluster, and add everything density-reachable: every point in its ε-ball, then the ε-balls of any core points found, until the cluster stops growing. Repeat; whatever is never reached is noise.</p>
        <p>{`On two half-moons with 8 scattered noise points, ε = ${mid.eps} finds ${mid.nC} clusters and ${mid.noiseN} noise points, ARI ${mid.ari.toFixed(2)} against the truth: arbitrary shapes, no k needed.`}</p>
        <p>The cost is dominated by neighbourhood queries: about O(n log n) with a spatial index in low dimensions, O(n²) in the worst case or in high dimensions.</p>
      </>
    ),
    stage: <DbscanMovie />,
    takeaway: 'Grow clusters through chains of core points; no k, finds any shape.',
  },
  {
    title: 'Choosing ε and min_samples',
    body: (
      <>
        <p>{`ε decides everything. Too small (ε = ${small.eps}): ${small.nC} fragments and ${small.noiseN} noise points. Too large (ε = ${big.eps}): the moons fuse into ${big.nC} cluster, ARI ${big.ari.toFixed(2)}.`}</p>
        <ol className="lsn-steps">
          <li>min_samples: start near 2 × dimensions (at least 3 to 5); larger values smooth out noise.</li>
          <li>Plot each point's distance to its (min_samples − 1)-th neighbour, sorted.</li>
          <li>Set ε at the knee, where the curve shoots up: points beyond it are noise.</li>
        </ol>
      </>
    ),
    stage: <KdistMovie />,
    takeaway: 'min_samples ≈ 2·d; ε from the knee of the k-distance plot.',
  },
  {
    title: 'One radius is one density',
    body: (
      <>
        <p>{`A tight cluster next to a diffuse one. At ε = ${vs.eps} the tight one is found but the diffuse one dissolves into ${vs.noiseN} noise points. At ε = ${vb.eps} the two merge into ${vb.nC} cluster. Only a narrow band around ε = ${vm.eps} gets both (ARI ${vm.ari.toFixed(2)}), and on real data there may be no such band at all.`}</p>
        <p>A single ε is a single density threshold, so DBSCAN cannot handle clusters whose densities differ a lot.</p>
      </>
    ),
    stage: <DensityMovie />,
    takeaway: 'DBSCAN fails when clusters have very different densities.',
  },
  {
    title: 'HDBSCAN: every radius at once',
    body: (
      <>
        <p>HDBSCAN removes ε. It replaces distance with the mutual reachability distance, which pushes sparse points apart:</p>
        <Tex block>{String.raw`d_{\text{mreach}}(a,b) = \max\{\,\text{core}_k(a),\ \text{core}_k(b),\ d(a,b)\,\}`}</Tex>
        <ol className="lsn-steps">
          <li>Build the minimum spanning tree under d<sub>mreach</sub>: this is DBSCAN for every ε at once.</li>
          <li>Condense the hierarchy, dropping splits smaller than min_cluster_size.</li>
          <li>Keep the clusters that persist over the widest range of density (highest stability).</li>
        </ol>
        <p>Each cluster effectively gets its own radius, and the only main knob is min_cluster_size. It also gives soft membership probabilities and outlier scores.</p>
      </>
    ),
    stage: <DensityMovie />,
    takeaway: 'HDBSCAN = DBSCAN over all ε + keep the most stable clusters.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Core, border and noise points?</dt><dd>Core has at least min_samples neighbours within ε; border is in a core point's ε-ball but not core; noise is neither.</dd></dl>
        <dl className="lsn-qa"><dt>How do you pick ε?</dt><dd>Sort each point's distance to its (min_samples − 1)-th neighbour and choose ε at the knee of that curve.</dd></dl>
        <dl className="lsn-qa"><dt>When does DBSCAN fail?</dt><dd>When clusters have very different densities (one ε cannot fit both) and in high dimensions where distances concentrate.</dd></dl>
        <dl className="lsn-qa"><dt>DBSCAN vs k-means?</dt><dd>DBSCAN needs no k, finds arbitrary shapes and labels noise; k-means needs k, finds round clusters and assigns every point.</dd></dl>
        <dl className="lsn-qa"><dt>What does HDBSCAN add?</dt><dd>It builds the cluster hierarchy over all ε using mutual reachability distance and keeps the most stable clusters, so differing densities work and ε disappears.</dd></dl>
      </>
    ),
    stage: <DbscanMovie />,
    takeaway: 'Core/border/noise, k-distance knee, density limits, HDBSCAN stability.',
  },
];

export default function LcDbscanHdbscan({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
