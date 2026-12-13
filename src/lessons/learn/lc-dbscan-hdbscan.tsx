import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { DbMovie, KDistMovie } from '../three/learn/DbscanHouse3D';
import { MINPTS, RUNS } from '../three/learn/dbscanHouses';

const FLOW = ['Density, not centres', 'Core, border, noise', 'The ε knob', 'Choosing ε', 'HDBSCAN'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="DBSCAN flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [small, mid, big] = RUNS;

const STEPS: LessonStep[] = [
  {
    title: 'What DBSCAN is: clusters as crowded regions',
    body: (
      <>
        <p className="lsn-definition"><b>DBSCAN</b> (density-based spatial clustering of applications with noise) groups points that are packed closely together and marks points in sparse regions as <b>noise</b>. It needs no number of clusters up front, finds clusters of any shape, and flags outliers.</p>
        <p>k-means puts every house into some cluster, even a strange one. Our neighbourhood houses now include 6 odd properties: a tiny studio priced like a penthouse, a huge cheap farmhouse, and so on. They belong to no neighbourhood.</p>
        <p>{`DBSCAN with ε = ${mid.eps}: ${mid.clusters} clusters, and all ${mid.oddCaught} odd properties marked as noise (×).`}</p>
      </>
    ),
    stage: at(0, <DbMovie start={0.33} />),
    takeaway: 'Clusters = dense regions; sparse points = noise.',
  },
  {
    title: 'Core, border and noise points',
    body: (
      <>
        <p>Two settings: a radius <b>ε</b> (epsilon) and a minimum count <b>minPts</b> ({MINPTS} here). Every house is one of three kinds:</p>
        <ul>
          <li><b>Core</b> (filled dot): at least {MINPTS} houses within ε of it. It sits inside a crowd. The dashed circle shows ε around one core house.</li>
          <li><b>Border</b> (ring): not a core point itself, but within ε of one. The edge of a crowd.</li>
          <li><b>Noise</b> (×): neither. Alone.</li>
        </ul>
        <p>{`A cluster grows by hopping from core point to core point within ε, collecting their border points along the way. At ε = ${mid.eps}: ${mid.core} core, ${mid.border} border, ${mid.noise} noise.`}</p>
      </>
    ),
    stage: at(1, <DbMovie start={0.33} />),
    takeaway: 'Core: dense. Border: near a core. Noise: neither.',
  },
  {
    title: 'The ε knob, and how touchy it is',
    body: (
      <>
        <p>Try the three values on the stage:</p>
        <ul>
          <li>{`ε = ${small.eps}: too small. Only the densest spots qualify: ${small.clusters} fragments, and ${small.noise} houses called noise, ${small.realNoise} of them ordinary houses.`}</li>
          <li>{`ε = ${mid.eps}: ${mid.clusters} clusters, all 6 odd properties flagged; ${mid.realNoise} ordinary houses at the thin edges are flagged too.`}</li>
          <li>{`ε = ${big.eps}: too big. Neighbourhoods touch, so everything chains into ${big.clusters} cluster.`}</li>
        </ul>
        <p>On this data the good window is narrow: just above 0.33 the three neighbourhoods already merge. DBSCAN uses one ε for the whole map, so neighbourhoods of different density are hard to get right at once. Scale the features first, as always with distances.</p>
      </>
    ),
    stage: at(2, <DbMovie start={0.15} />),
    takeaway: 'Too small ε: fragments and noise; too big: everything merges.',
  },
  {
    title: 'Choosing ε: the k-distance plot',
    body: (
      <>
        <p>{`For every house, measure the distance to its ${MINPTS}th nearest neighbour, then sort those distances. Houses in crowds have small values (the flat part); outliers have large ones (the steep end). The `}<b>knee</b>, where the curve starts to shoot up, is a good starting ε.</p>
        <p>Here the curve rises gently through about 0.3 and turns steep after that; 0.33 sits just before the knee. It is a starting point to check by eye, not an exact answer.</p>
      </>
    ),
    stage: at(3, <KDistMovie />),
    takeaway: 'Sort the distances to the k-th neighbour; pick ε near the knee.',
  },
  {
    title: 'HDBSCAN: no single ε',
    body: (
      <>
        <p><b>HDBSCAN</b> removes the touchy ε. It effectively runs DBSCAN at every ε, builds a tree of how clusters split as ε shrinks (like the dendrogram in the last chapter), and keeps the clusters that stay stable over the widest range of ε. It handles clusters of different densities and only needs a minimum cluster size.</p>
        <ul>
          <li><b>Use DBSCAN/HDBSCAN</b> for odd shapes, unknown cluster count, and outlier detection (fraud, sensor faults, odd listings).</li>
          <li><b>Use k-means</b> for round, similar-sized clusters at very large scale.</li>
        </ul>
        <dl className="lsn-qa"><dt>What are DBSCAN's two parameters?</dt><dd>ε, the neighbourhood radius, and minPts, the number of points needed within it for a core point.</dd></dl>
        <dl className="lsn-qa"><dt>DBSCAN vs k-means?</dt><dd>DBSCAN: any shape, finds noise, no k, struggles with varying density. k-means: needs k, round clusters, assigns every point.</dd></dl>
        <dl className="lsn-qa"><dt>What does HDBSCAN add?</dt><dd>It replaces the single ε with a hierarchy over all densities and keeps the most stable clusters.</dd></dl>
      </>
    ),
    stage: at(4, <DbMovie start={0.6} />),
    takeaway: 'HDBSCAN: all ε at once, keeps the stable clusters.',
  },
];

export default function LcDbscanHdbscan({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
