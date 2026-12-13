import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { PcaEmbedMovie, TsneMovie } from '../three/learn/EmbedHouse3D';
import { FEATS, knnAgree, PCA_EXPLAINED, PCA2 } from '../three/learn/embedHouses';

const FLOW = ['Too many numbers to draw', 'PCA first', 't-SNE', 'Reading it safely', 'UMAP & ICA'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Embedding flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Drawing data that has too many numbers',
    body: (
      <>
        <p className="lsn-definition"><b>t-SNE</b> and <b>UMAP</b> are non-linear dimensionality-reduction methods for <b>visualisation</b>: they place high-dimensional points in 2-D so that points that are neighbours in the original space stay neighbours on the page. <b>ICA</b> is a different tool: it unmixes signals into statistically independent sources.</p>
        <p>{`Our neighbourhood houses now have ${FEATS.length} numbers each: ${FEATS.join(', ')}. You cannot plot 6 axes. To look at the data we must squash it to 2, and the question is what to keep.`}</p>
      </>
    ),
    stage: at(0, <PcaEmbedMovie />),
    takeaway: 'Many features, two screen axes: choose what the picture should preserve.',
  },
  {
    title: 'Try PCA first',
    body: (
      <>
        <p>{`PCA (previous chapter) keeps the two directions of greatest variance: ${Math.round(PCA_EXPLAINED * 100)}% of it here. Colour each house by its hidden neighbourhood: the three groups separate cleanly. For each house, ${Math.round(knnAgree(PCA2) * 100)}% of its 5 nearest neighbours in the picture are from its own neighbourhood.`}</p>
        <p>PCA is fast, exact and its axes mean something. When the structure lies along straight directions, as here, it is all you need. Always try it first.</p>
      </>
    ),
    stage: at(1, <PcaEmbedMovie />),
    takeaway: 'PCA: linear, fast, interpretable; often enough.',
  },
  {
    title: 't-SNE: keep the neighbours together',
    body: (
      <>
        <p>t-SNE asks a different question: which houses are each house's close neighbours in all 6 dimensions? It turns those closeness scores into probabilities, then moves 150 dots around the page until the closeness on the page matches. Neighbours attract, everyone else repels. The stage shows a real run, 400 steps from a random start.</p>
        <p>The main knob is <b>perplexity</b>, roughly how many neighbours each point pays attention to. With 5, the picture is built from very local neighbourhoods; with 30, from broader ones. Here both recover the three neighbourhoods, but the pictures look different.</p>
        <p>It is not designed for curved structure only: it shines when groups are tangled in ways no straight projection can untangle, like images of handwritten digits or word embeddings.</p>
      </>
    ),
    stage: at(2, <TsneMovie start={30} />),
    takeaway: 't-SNE matches neighbour probabilities; perplexity ≈ neighbours considered.',
  },
  {
    title: 'Reading a t-SNE plot safely',
    body: (
      <>
        <ul>
          <li><b>Cluster sizes mean nothing</b>: t-SNE expands dense groups and shrinks sparse ones.</li>
          <li><b>Distances between clusters mean little</b>: two groups far apart on the page are not necessarily far apart in the data.</li>
          <li><b>Runs differ</b>: a different random start or perplexity gives a different layout. Run several.</li>
          <li><b>Do not feed it to a model</b>: it is for looking; there is no reusable mapping for new points.</li>
        </ul>
        <p>Switch the perplexity on the stage: same data, different layout, same neighbourhoods. Trust what stays stable across runs.</p>
      </>
    ),
    stage: at(3, <TsneMovie start={5} />),
    takeaway: 'Trust neighbourhoods, not sizes or gaps; compare several runs.',
  },
  {
    title: 'UMAP, and ICA',
    body: (
      <>
        <p><b>UMAP</b> builds a nearest-neighbour graph and lays it out in 2-D. Same goal as t-SNE, but faster on large data, keeps more of the global arrangement, and can map new points, so it is also used as a preprocessing step. Its knobs: <code>n_neighbors</code> (like perplexity) and <code>min_dist</code> (how tightly points pack).</p>
        <p><b>ICA</b> solves a different problem: several sources are mixed together (two people talking into two microphones) and you want them back. It finds directions where the signals are as statistically independent and non-Gaussian as possible. Use it for separating signals (audio, EEG), not for drawing clusters.</p>
        <dl className="lsn-qa"><dt>PCA vs t-SNE?</dt><dd>PCA keeps global variance along straight axes and is reusable; t-SNE keeps local neighbourhoods for visualisation only.</dd></dl>
        <dl className="lsn-qa"><dt>What does perplexity control?</dt><dd>Roughly how many neighbours each point considers when building similarities.</dd></dl>
        <dl className="lsn-qa"><dt>What does ICA assume?</dt><dd>The observed signals are linear mixtures of independent, non-Gaussian sources.</dd></dl>
      </>
    ),
    stage: at(4, <TsneMovie start={30} />),
    takeaway: 'UMAP: faster, more global, reusable. ICA: unmix independent sources.',
  },
];

export default function LcIcaTsneUmap({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
