import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CompareMovie, IcaStoryMovie, PerplexityMovie, PitfallMovie, RecoverMovie, TsneStoryMovie, UmapMovie } from '../three/learn/EmbedStory';
import {
  BLOBS, BLOB_SPEC, COMPARE, COST, CORR_X, EDGE_DEG, FOCUS_EFF, FOCUS_SAME, FOCUS_SIGMA, FOCUS_TOP5, GAP_MAP_REL, GAP_ORIG_REL, ICA_CORR, ISLANDS, KL_AFTER_EXAG, KL_END, KL_START,
  KURT, KURT_BEST, KURT_PERP, MIX, N, NOISE, PCA_CORR, PCA_VALS, PCA_VAR_KEPT, PERP, PERP_OPTS, PERP_SIGMA, PRES_START, QSAME_END, QSAME_START, RUN, RUNS_PERP, SAME_CLUSTER,
  SAME_CLUSTER_START, SAW_CYCLES, SEED_GAP_REL, SEED_PRES, SIZE_MAP, SIZE_ORIG, SIZE_RATIO_MAP, SIZE_RATIO_ORIG, S_PCA_VAR_KEPT, T, TAIL_D, TAIL_GAUSS, TAIL_RATIO, TAIL_T,
  THETA, TONE_CYCLES, TS_EXAG, TS_EXAG_ITERS, TS_ITERS, TS_LR, UM, UM_BIG_EDGE_CROSS, UM_FOCUS_SAME, UM_ISLANDS_MD, UM_ISLANDS_NNB, UM_LOSS_END, UM_LOSS_START, UM_MD, UM_NNB,
  UM_EPOCHS, UM_NEG, UM_SAME, KNN_K, PER_BLOB, Z_VAR,
} from '../three/learn/embedStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['Definition', 'Mixtures', 'Whiten', 'Rotate', 'Recover', 'Neighbours', 'Heavy tails', 'Iterate', 'Perplexity', 'Pitfalls', 'UMAP', 'Compare', 'Choose'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="ICA, t-SNE and UMAP flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const B = COMPARE.find((c) => c.ds.key === 'blobs')!, S = COMPARE.find((c) => c.ds.key === 'scurve')!;
const nnRun = (k: number) => UM_NNB[[5, 15, 40].indexOf(k)];
const mdRun = (m: number) => UM_MD[[0, 0.1, 0.5].indexOf(m)];

const STEPS: LessonStep[] = [
  {
    title: 'Three ways to find structure that PCA cannot',
    body: (
      <>
        <p className="lsn-definition"><b>ICA</b> (independent component analysis) un-mixes signals that were blended together and recovers the independent sources. <b>t-SNE</b> and <b>UMAP</b> draw a 2-D map of high-dimensional data so that points which were neighbours stay neighbours on the page.</p>
        <p><b>In plain words:</b> ICA answers "who was talking?", t-SNE and UMAP answer "who is standing next to whom?". PCA, the method before this lesson, only rotates and keeps the widest directions. These three look for something else.</p>
        <p>{`We start with sound. Two sources play at once: a sine tone (${TONE_CYCLES} cycles) and a sawtooth (${SAW_CYCLES} cycles), each recorded as ${T} samples. Two microphones sit at different spots, so each hears both, at different loudness: microphone 1 gets ${MIX[0][0]} of the tone and ${MIX[0][1]} of the saw, microphone 2 gets ${MIX[1][0]} and ${MIX[1][1]}, plus a whisper of noise (${NOISE}). All we get to keep are the two microphone tracks, and the job is to get the two sources back without knowing the mixing numbers.`}</p>
      </>
    ),
    stage: at(0, <IcaStoryMovie phase={0} />),
    takeaway: 'ICA: two mixed recordings in, two independent sources out, mixing numbers unknown.',
  },
  {
    title: 'Plot one microphone against the other',
    body: (
      <>
        <p>{`Make a scatter plot: for each of the ${T} moments, microphone 1 is the horizontal position and microphone 2 the vertical one. The two sources on their own form a plain square-like cloud, because knowing the tone tells you nothing about the saw. Mixing is a linear map, so it takes that square and shears it into a tilted parallelogram. The two sides of the parallelogram are the two source directions as the microphones hear them: the tone leans at ${f1(EDGE_DEG[0])} degrees, the saw at ${f1(EDGE_DEG[1])} degrees.`}</p>
        <p>{`The two microphones are strongly tied together (correlation ${f2(CORR_X)}), which is exactly because both contain both sources. To undo the mixing we must find those two tilted sides, using the shape of the cloud alone.`}</p>
      </>
    ),
    stage: at(1, <IcaStoryMovie phase={1} />),
    takeaway: 'Mixing turns a square cloud into a tilted parallelogram; un-mixing means finding its sides.',
  },
  {
    title: 'Whitening: the PCA step',
    body: (
      <>
        <p>{`The first move is whitening, which is PCA with one extra step. Find the two perpendicular axes of the cloud (the stage shows them), measure the spread along each (${f2(PCA_VALS[0])} and ${f2(PCA_VALS[1])} as variances), and divide each axis by its spread. Afterwards both directions have variance ${f2(Z_VAR[0])}, the correlation is zero, and the parallelogram has become a square again, turned by some unknown angle.`}</p>
        <Tex block>{String.raw`\mathbf z=\Lambda^{-1/2}V^{\top}(\mathbf x-\bar{\mathbf x})`}</Tex>
        <p>Whitening removed everything the microphones' correlation could tell us. What is left is only a rotation: the one angle that points the axes along the true sources. Second-order statistics (means, variances, correlations) cannot find it, because every rotation of a whitened cloud is still uncorrelated.</p>
      </>
    ),
    stage: at(2, <IcaStoryMovie phase={2} />),
    takeaway: 'Whitening leaves only one unknown: a rotation angle.',
  },
  {
    title: 'Search the rotation: maximise non-Gaussianity',
    body: (
      <>
        <p>{`Spin an axis through the whitened cloud and project every point onto it. Each projection is a candidate source track. The clue: a sum of independent signals looks more like a bell curve than each signal alone (this is the central limit theorem at work). So the true sources are the projections that look least like a bell. We measure "bell-ness" with the excess kurtosis, which is 0 for a Gaussian bell; the sine has ${f2(KURT.s1)} and the sawtooth ${f2(KURT.s2)}, while the mixtures sit closer to zero at ${f2(KURT.x1)} and ${f2(KURT.x2)}.`}</p>
        <Tex block>{String.raw`\mathrm{kurt}(y)=\frac{\mathbb E[y^{4}]}{\mathbb E[y^{2}]^{2}}-3`}</Tex>
        <p>{`The stage sweeps the angle from 0 to 180 degrees and draws the kurtosis as it goes. It is furthest from zero at ${THETA} degrees, where it reaches ${f2(KURT_BEST)}; the perpendicular axis, at ${THETA + 90 > 180 ? THETA - 90 : THETA + 90} degrees, scores ${f2(KURT_PERP)}. Those two axes are the recovered sources. The assumptions are the price: the sources must be independent and not Gaussian (a Gaussian source has kurtosis 0 and cannot be found this way), and there is one source per microphone.`}</p>
      </>
    ),
    stage: at(3, <IcaStoryMovie phase={3} />),
    takeaway: 'Mixtures look more bell-shaped than sources; rotate until the projections look least like a bell.',
  },
  {
    title: 'Recovered sources, and why PCA cannot do this',
    body: (
      <>
        <p>{`Project onto the two best axes and compare with the real tracks. The recovered tone matches the real tone with correlation ${f3(Math.abs(ICA_CORR.tone))} and the recovered saw matches with ${f3(Math.abs(ICA_CORR.saw))}. The leak of the wrong source into each track is only ${f2(Math.abs(ICA_CORR.crossTone))} and ${f2(Math.abs(ICA_CORR.crossSaw))}. Two things ICA can never tell you are the order of the tracks and their sign (a flipped wave is equally independent), and the loudness; we fixed order and sign here only to compare.`}</p>
        <p>{`Switch the stage to PCA. PCA also gives two uncorrelated tracks, but it picks its axes by the widest spread, which is set by the mixing, not by the sources. Its tracks correlate only ${f2(Math.abs(PCA_CORR.tone))} and ${f2(Math.abs(PCA_CORR.saw))} with the true ones, and each still carries ${f2(Math.abs(PCA_CORR.toneOnSaw))} and ${f2(Math.abs(PCA_CORR.sawOnTone))} of the other source. Uncorrelated is weaker than independent. ICA uses the extra information in the shape of the signals, and that is why it can finish what PCA starts.`}</p>
        <p>Typical uses: separating voices (the cocktail party problem), removing eye-blink artefacts from brain recordings, and splitting mixed sensor signals. In practice use FastICA, which maximises the same non-Gaussianity with a quick fixed-point update.</p>
      </>
    ),
    stage: at(4, <RecoverMovie />),
    takeaway: 'ICA recovers the sources (up to order and sign); PCA leaves them blended.',
  },
  {
    title: 't-SNE: how strongly is each point tied to its neighbours?',
    body: (
      <>
        <p>{`Now a different problem: draw data, not unmix it. Our data: ${N} points in 3-D, in three clusters of ${PER_BLOB} (labelled A, B and C). Cluster B is deliberately wide and sparse (its spread is ${BLOB_SPEC[1].sd}, against ${BLOB_SPEC[0].sd} for the others). The goal is a 2-D map where neighbours stay neighbours.`}</p>
        <p>{`t-SNE first measures neighbourhood in the original space. For one point i, put a Gaussian bell on it and give every other point j a weight that falls with distance. The ringed point on the stage has ${N - 1} possible neighbours; the bars show its weights, biggest first. The width of the bell is not fixed: it is searched separately for every point so that the number of effective neighbours equals the perplexity, here ${PERP}. For this point that gives a width of ${f2(FOCUS_SIGMA)} and ${f1(FOCUS_EFF)} effective neighbours. The ${PERP} closest points carry most of the weight, ${pct(FOCUS_SAME)} of it falls on its own cluster, and the top five alone hold ${pct(FOCUS_TOP5)}.`}</p>
        <Tex block>{String.raw`p_{j\mid i}=\frac{\exp(-\lVert x_i-x_j\rVert^{2}/2\sigma_i^{2})}{\sum_{k\ne i}\exp(-\lVert x_i-x_k\rVert^{2}/2\sigma_i^{2})},\qquad p_{ij}=\frac{p_{j\mid i}+p_{i\mid j}}{2n}`}</Tex>
        <p>The symmetrised p_ij averages the two directions so every point has some say, even an outlier nobody lists as a neighbour.</p>
      </>
    ),
    stage: at(5, <TsneStoryMovie phase={0} />),
    takeaway: 'p_ij: a Gaussian bell per point, its width tuned so that ~perplexity points count as neighbours.',
  },
  {
    title: 'On the page: a heavy-tailed bell, from a random start',
    body: (
      <>
        <p>{`Next the ${N} points get random places on a 2-D page. Only ${pct(PRES_START)} of each point's ${KNN_K} true nearest neighbours happen to be nearby at the start, no better than chance. The page needs its own weights q_ij, measured the same way but with a Student-t curve instead of a Gaussian:`}</p>
        <Tex block>{String.raw`q_{ij}=\frac{(1+\lVert y_i-y_j\rVert^{2})^{-1}}{\sum_{k\ne l}(1+\lVert y_k-y_l\rVert^{2})^{-1}}`}</Tex>
        <p>{`Why heavy tails? Squeezing a 3-D neighbourhood into 2-D leaves too little room, so moderately distant points must sit even further away. A Gaussian punishes distance too hard to allow that; the Student-t is much more forgiving. At distance ${TAIL_D} the Gaussian weight is ${f3(TAIL_GAUSS)} and the Student-t weight ${f3(TAIL_T)}, ${f1(TAIL_RATIO)} times larger. This gives clusters room to separate and fixes the "crowding problem". At the random start only ${pct(QSAME_START)} of the ringed point's page weight lies on its own cluster.`}</p>
      </>
    ),
    stage: at(6, <TsneStoryMovie phase={1} />),
    takeaway: 'q_ij uses a Student-t curve: far points are punished gently, so clusters can spread out.',
  },
  {
    title: 'Gradient descent on the mismatch (KL divergence)',
    body: (
      <>
        <p>{`The mismatch between the two sets of weights is the Kullback-Leibler divergence. t-SNE moves the dots by gradient descent to make it small. Every pair of dots pulls or pushes: if p_ij is larger than q_ij the pair is too far apart, so it attracts; if q_ij is larger the pair is too close, so it repels.`}</p>
        <Tex block>{String.raw`\mathrm{KL}(P\Vert Q)=\sum_{i\ne j}p_{ij}\ln\frac{p_{ij}}{q_{ij}},\qquad \frac{\partial\,\mathrm{KL}}{\partial y_i}=4\sum_j (p_{ij}-q_{ij})(y_i-y_j)(1+\lVert y_i-y_j\rVert^{2})^{-1}`}</Tex>
        <p>{`This is a real run of ${TS_ITERS} steps (learning rate ${TS_LR}, with momentum). For the first ${TS_EXAG_ITERS} steps the p_ij are multiplied by ${TS_EXAG}, called early exaggeration: neighbours stick together firmly and clusters form before details are fought over. Then the exaggeration is turned off. KL (always measured with the true p_ij) starts at ${f3(KL_START)}, is ${f3(KL_AFTER_EXAG)} when exaggeration ends and finishes at ${f3(KL_END)}. The ringed point's page weight on its own cluster rises from ${pct(QSAME_START)} to ${pct(QSAME_END)}, and ${pct(RUN.pres)} of every point's ${KNN_K} nearest neighbours are now neighbours on the page.`}</p>
      </>
    ),
    stage: at(7, <TsneStoryMovie phase={2} />),
    takeaway: 'Neighbours attract, others repel, until the page weights q match the real weights p.',
  },
  {
    title: 'Perplexity: how many neighbours each point listens to',
    body: (
      <>
        <p>{`Perplexity is the one knob that matters. Switch between ${PERP_OPTS.join(', ')} on the stage; each is a complete run from the same random start. With perplexity 5 the bell for the ringed point is narrow (${f2(PERP_SIGMA[0])}), against ${f2(PERP_SIGMA[1])} for 30 and ${f2(PERP_SIGMA[2])} for 50. The final KL is ${f3(RUNS_PERP[0].klFinal)}, ${f3(RUNS_PERP[1].klFinal)} and ${f3(RUNS_PERP[2].klFinal)}: smaller perplexity gets the lower number simply because it has less to explain, so KL cannot be compared across perplexities.`}</p>
        <p>{`The picture changes. With 5, each point only trusts its very nearest neighbours, so the clusters break into ${ISLANDS[0]} small islands on the page, though only 3 clusters exist; the stage counts islands as groups of points linked when closer than a tenth of the map width. With 30 and 50 the maps show ${ISLANDS[1]} and ${ISLANDS[2]} islands by the same count (clusters A and B lie close together on the page and touch). The share of map neighbours that really belong to the same cluster is ${pct(SAME_CLUSTER[0])}, ${pct(SAME_CLUSTER[1])} and ${pct(SAME_CLUSTER[2])} (a random start gives ${pct(SAME_CLUSTER_START)}). A rule of thumb is perplexity between 5 and 50, always below the number of points, and try more than one.`}</p>
      </>
    ),
    stage: at(8, <PerplexityMovie />),
    takeaway: 'Low perplexity shatters clusters into fragments, high perplexity blurs towards the global picture.',
  },
  {
    title: 'Pitfalls: what a t-SNE map does not tell you',
    body: (
      <>
        <p>{`Three things look meaningful but are not. Use the pills on the stage; all numbers are measured on this data.`}</p>
        <ul>
          <li><b>Cluster sizes.</b>{` In 3-D cluster B is ${f1(SIZE_RATIO_ORIG)} times wider than cluster A (average distance to the centre ${f2(SIZE_ORIG[1])} against ${f2(SIZE_ORIG[0])}). On the page it is only ${f1(SIZE_RATIO_MAP)} times wider (${f2(SIZE_MAP[1])} against ${f2(SIZE_MAP[0])}). t-SNE shrinks sparse clusters and spreads dense ones, because each point's bell adapts to its own density.`}</li>
          <li><b>Gaps between clusters.</b>{` In the data, A and B are ${pct(GAP_ORIG_REL[0])} as far apart as the widest pair; on the page their gap is only ${pct(GAP_MAP_REL[0])} of the widest. Far apart on the page means "not neighbours", not "twice as different".`}</li>
          <li><b>Repeat runs.</b>{` Three random starts give ${SEED_PRES.map(pct).join(', ')} of neighbours kept, similar quality, but the A-B gap changes to ${SEED_GAP_REL.map((g) => pct(g[0])).join(', ')} of the widest, and the clusters land in different places. Never read one run's layout as the truth.`}</li>
        </ul>
        <p>What you can trust is which points are near each other, repeated across several runs and perplexities. t-SNE also has no formula for placing a new point, so it is for looking, not for feeding a model.</p>
      </>
    ),
    stage: at(9, <PitfallMovie />),
    takeaway: 'Trust neighbourhoods; do not trust cluster sizes, gaps or one single run.',
  },
  {
    title: 'UMAP: neighbour graph, then pull and push',
    body: (
      <>
        <p><b>UMAP</b> reaches a similar picture by a graph route. Honest note: the stage runs a simplified UMAP written for this lesson. It keeps the real recipe (below) but starts from a random layout instead of the library's spectral start, samples repulsion points uniformly, and fits the curve by a grid search.</p>
        <ol className="lsn-steps">
          <li><b>Graph:</b>{` link every point to its n_neighbors nearest neighbours (here ${UM.nn}). The nearest one always gets weight 1; the others fade with distance at a rate set per point, so each point's weights sum to about log2(${UM.nn}). Links are then merged (a link is strong if either end lists it) into ${UM.nEdges} fuzzy links.`}</li>
          <li><b>Layout:</b>{` start with random places. Each round, linked pairs are pulled together in proportion to link strength, and for each link ${UM_NEG} random points are pushed away. The pull and push step shrinks over ${UM_EPOCHS} rounds.`}</li>
        </ol>
        <p>{`The ringed point has ${UM_FOCUS_SAME} links to its own cluster. Only ${UM_BIG_EDGE_CROSS} of the ${UM.nEdges} links join different clusters. The layout loss (a fuzzy cross-entropy between the graph and the page, computed over all pairs) falls from ${UM_LOSS_START.toFixed(0)} to ${UM_LOSS_END.toFixed(0)}, and ${pct(UM_SAME)} of page neighbours share a cluster.`}</p>
        <p>{`Two knobs. n_neighbors sets how wide a neighbourhood is: with 5 the graph has ${nnRun(5).nEdges} links and the map shows ${UM_ISLANDS_NNB[0]} islands, with 15 it has ${nnRun(15).nEdges} links and ${UM_ISLANDS_NNB[1]} islands, with 40 it has ${nnRun(40).nEdges} and ${UM_ISLANDS_NNB[2]} islands (neighbours kept ${pct(nnRun(5).pres)}, ${pct(nnRun(15).pres)}, ${pct(nnRun(40).pres)}). min_dist sets how tightly points may pack: the curve parameters are a ${f2(mdRun(0).a)} and b ${f2(mdRun(0).b)} at 0, ${f2(mdRun(0.1).a)} and ${f2(mdRun(0.1).b)} at 0.1, ${f2(mdRun(0.5).a)} and ${f2(mdRun(0.5).b)} at 0.5, and the pictures go from tight clumps to looser clouds (${UM_ISLANDS_MD.join(', ')} islands, similar quality: ${pct(mdRun(0).pres)}, ${pct(mdRun(0.1).pres)}, ${pct(mdRun(0.5).pres)} kept).`}</p>
      </>
    ),
    stage: at(10, <UmapMovie />),
    takeaway: 'UMAP: fuzzy neighbour graph, then attract linked points and repel random ones.',
  },
  {
    title: 'PCA, t-SNE and UMAP side by side',
    body: (
      <>
        <p>{`Squeeze the same 90 points to 2-D three ways and score each by neighbour preservation: the share of every point's ${KNN_K} nearest neighbours in 3-D that are still among its ${KNN_K} nearest on the page.`}</p>
        <ul>
          <li><b>{BLOBS.pts.length} points in 3 clusters:</b>{` PCA ${pct(B.pres.pca)}, t-SNE ${pct(B.pres.tsne)}, UMAP ${pct(B.pres.umap)}. Three round clouds lie almost flat, so PCA already keeps ${pct(PCA_VAR_KEPT)} of the spread in two axes and does about as well; the methods tie within what a single random run can change.`}</li>
          <li><b>S-curve sheet (a curled surface):</b>{` PCA ${pct(S.pres.pca)}, t-SNE ${pct(S.pres.tsne)}, UMAP ${pct(S.pres.umap)}. PCA keeps ${pct(S_PCA_VAR_KEPT)} of the spread but flattens the curl, so points from different folds land on top of each other. t-SNE unrolls it best here. Our simplified UMAP is not better than PCA in this small test, which is not a fair verdict on the real library with a spectral start, but is a reminder to measure rather than assume.`}</li>
        </ul>
        <p>{`Cost, as a rough count: PCA is one eigen-decomposition of a 3 × 3 matrix. t-SNE touches ${COST.tsnePairs} pairs on each of ${COST.tsneSteps} steps. UMAP touches only the ${COST.umapEdges} links (plus ${COST.umapNeg} random pushes per link) per round, which is why it scales to far larger data.`}</p>
      </>
    ),
    stage: at(11, <CompareMovie initial="scurve" />),
    takeaway: 'Straight structure: PCA is enough. Curled structure: neighbour methods keep what PCA flattens.',
  },
  {
    title: 'Which one should you reach for?',
    body: (
      <>
        <ul>
          <li><b>PCA:</b> first, always. Fast, exact, reusable for new points, axes can be explained. Use it as preprocessing for the others (50 components before t-SNE is common).</li>
          <li><b>ICA:</b> when you believe the data are mixtures of independent, non-Gaussian sources: audio, brain signals, mixed sensors. Not for drawing clusters.</li>
          <li><b>t-SNE:</b> for looking at clusters in embeddings or images. Slow beyond tens of thousands of points, no reusable mapping, and the pitfalls above apply.</li>
          <li><b>UMAP:</b> same use as t-SNE, but faster, usually keeps more of the large-scale layout, and can map new points. Its parameters change the picture just as perplexity does.</li>
        </ul>
        <dl className="lsn-qa"><dt>What does ICA assume?</dt><dd>The observed signals are a linear mix of independent, non-Gaussian sources, with as many recordings as sources. It cannot recover their order, sign or loudness.</dd></dl>
        <dl className="lsn-qa"><dt>Why whiten before ICA?</dt><dd>Whitening removes correlation and equalises variance, leaving only a rotation to find, which a search on non-Gaussianity can solve.</dd></dl>
        <dl className="lsn-qa"><dt>Why is PCA not enough to separate sources?</dt><dd>PCA only makes components uncorrelated. Independence is stronger and needs higher-order information such as kurtosis.</dd></dl>
        <dl className="lsn-qa"><dt>Why does t-SNE use a Student-t distribution on the page?</dt><dd>Its heavy tails let moderately distant points sit far apart, which solves the crowding problem of squeezing high dimensions into two.</dd></dl>
        <dl className="lsn-qa"><dt>What does perplexity control?</dt><dd>Roughly how many neighbours each point considers when building its p_ij. Low values split clusters, high values blur them.</dd></dl>
        <dl className="lsn-qa"><dt>Can you read cluster sizes and gaps off a t-SNE map?</dt><dd>No. Dense clusters expand, sparse ones shrink, and gaps between clusters are not distances. Compare several runs.</dd></dl>
        <dl className="lsn-qa"><dt>How is UMAP different from t-SNE?</dt><dd>It builds a fuzzy nearest-neighbour graph and lays it out with attraction and repulsion, which is faster, and it can transform new points.</dd></dl>
      </>
    ),
    stage: at(12, <CompareMovie initial="blobs" />),
    takeaway: 'PCA first; ICA for mixed signals; t-SNE or UMAP to look at neighbourhoods, never to measure distances.',
  },
];


export default function LcIcaTsneUmap({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
