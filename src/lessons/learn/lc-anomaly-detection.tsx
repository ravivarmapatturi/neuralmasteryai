import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { IsoMovie, ScoreMovie, ZBoxMovie } from '../three/learn/AnomalyHouse3D';
import { AVG_PATH, DEMO_NORMAL, DEMO_ODD, EVALS, N_TREES } from '../three/learn/anomalyHouses';

const FLOW = ['What is unusual', 'One feature at a time', 'Distance to neighbours', 'Isolation Forest', 'Evaluating'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Anomaly detection flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const ev = (m: string) => EVALS.find((e) => e.m === m)!;

const STEPS: LessonStep[] = [
  {
    title: 'What anomaly detection is',
    body: (
      <>
        <p className="lsn-definition"><b>Anomaly detection</b> (outlier detection) finds the rare examples that do not fit the pattern of the rest: fraud, faulty sensors, broken listings. It is usually unsupervised: a model learns what "normal" looks like and gives every example an <b>anomaly score</b>.</p>
        <p><b>In plain words:</b> most houses look like their neighbours; a few do not. We want a number that says how unusual each one is, without ever being told which ones are wrong.</p>
        <p>Our data: the 150 neighbourhood houses plus 6 odd properties (a tiny studio at penthouse prices, a huge cheap farmhouse, and others). The 6 are drawn larger, but the methods never see that label; we only use it to check them.</p>
      </>
    ),
    stage: at(0, <ScoreMovie start="knn" />),
    takeaway: 'Learn "normal", score every point by how far it is from normal.',
  },
  {
    title: 'The simplest rule: one feature at a time',
    body: (
      <>
        <p>Flag any house whose size or price per m² is more than 2 standard deviations from the average (a <b>z-score</b> rule). It is easy to explain and is often a good first alarm.</p>
        <p>{`But it looks at each feature alone. One odd property has a normal size and a normal price per m², just never together: a 40 m² flat at ₹45k/m² (small flats are usually expensive per m²) sits inside the blue box. Ranking all houses by z-score, only ${ev('z').top6} of the top 6 are the real odd properties.`}</p>
      </>
    ),
    stage: at(1, <ZBoxMovie />),
    takeaway: 'Per-feature rules miss points that are only odd in combination.',
  },
  {
    title: 'Distance to the neighbours',
    body: (
      <>
        <p>Use both features at once: a normal house has close neighbours; an odd one is far from everyone. Score each house by the distance to its <b>5th nearest neighbour</b> (the k-NN distance).</p>
        <p>{`Now ${ev('knn').top6} of the top 6 are odd properties. Switch the method on the stage and compare the red colouring. Local Outlier Factor (LOF) refines this by comparing each point's density with its neighbours' density, which helps when normal regions differ in density.`}</p>
      </>
    ),
    stage: at(2, <ScoreMovie start="knn" />),
    takeaway: 'Far from your neighbours = unusual (k-NN distance, LOF).',
  },
  {
    title: 'Isolation Forest: odd points are easy to cut off',
    body: (
      <>
        <p>A different idea: keep cutting the space with random lines (random feature, random value) until a point sits alone. An odd point, out on its own, is separated after a few cuts; a point in a crowd needs many.</p>
        <p>{`Build ${N_TREES} random trees and average the number of cuts: the farmhouse needs ${AVG_PATH[DEMO_ODD].toFixed(1)} on average, an ordinary house ${AVG_PATH[DEMO_NORMAL].toFixed(1)}. Fewer cuts = higher score:`}</p>
        <Tex block>{String.raw`s(x) = 2^{-\,\overline{h}(x)/c(n)}`}</Tex>
        <p>{`h̄ is the average number of cuts and c(n) the expected number for a random point. Scores near 1 are anomalies, around 0.5 are normal. Here ${ev('iforest').top6} of the top 6 are odd. Isolation Forest is fast, needs no distance computations, and scales to large data.`}</p>
      </>
    ),
    stage: at(3, <IsoMovie start="odd" />),
    takeaway: 'Isolation Forest: few random cuts to isolate = anomaly.',
  },
  {
    title: 'Evaluating, and using it well',
    body: (
      <>
        <p>{`When some anomalies are known, check how well each score ranks them above normal points: AUC ${ev('z').auc.toFixed(3)} for z-score, ${ev('knn').auc.toFixed(3)} for k-NN distance, ${ev('iforest').auc.toFixed(3)} for Isolation Forest. Because anomalies are rare, also look at precision among the top few alerts: that is what a human reviewer sees.`}</p>
        <ul>
          <li>Pick a threshold from how many alerts a team can review, not a fixed number.</li>
          <li>Scale the features; distances and cuts depend on units.</li>
          <li>Normal changes over time (seasonality, new products): retrain on recent data.</li>
          <li>With labelled fraud, a supervised classifier usually wins; anomaly detection finds what you have not seen before.</li>
        </ul>
        <dl className="lsn-qa"><dt>Why can a z-score rule miss anomalies?</dt><dd>It checks features one at a time; a point can be normal in each but unusual in combination.</dd></dl>
        <dl className="lsn-qa"><dt>How does Isolation Forest score a point?</dt><dd>By the average number of random cuts needed to isolate it: fewer cuts, more anomalous.</dd></dl>
        <dl className="lsn-qa"><dt>How do you evaluate with few labels?</dt><dd>Precision among the top-k alerts, PR curves, and analyst feedback.</dd></dl>
      </>
    ),
    stage: at(4, <ScoreMovie start="iforest" />),
    takeaway: 'Rank by score; judge by precision of the top alerts.',
  },
];

export default function LcAnomalyDetection({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
