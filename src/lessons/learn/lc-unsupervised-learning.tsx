import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { AnomMovie, EvalMovie, KmMovie, MethodMovie, NoLabelMovie, PcaMovie, RulesMovie, SemiMovie } from '../three/learn/IntroStory';
import { AngleMovie, CoocMovie, DensityMovie, ElbowMovie, NoiseMovie, ScaleMovie, StartMovie } from '../three/learn/UnsupMovies';
import { COOC, DENS, ELBOW, NOISE, SCALE, STARTS, SWEEP } from '../three/learn/unsupStoryData';
import { ALL, AMEN, BEST_K, BYK, ISO, KM, MASKED, METHODS, NALL, NC, PCA, RULES, SEMI, SPLIT, TYPE_NAMES, pct } from '../three/learn/introStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const FLOW = ['No labels', 'Clustering', 'Starts', 'Fewer dims', 'Best axis', 'Odd flats', 'Sparse spots', 'Together', 'Lift table', 'Judging', 'Elbow', 'Scale', 'Noise', 'Few labels', 'Four methods', 'Questions'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Unsupervised learning flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const runs = KM.demo.iters;
const roundList = runs.map((r, i) => `round ${i + 1}: ${r.inertia.toFixed(1)}`).join(', ');
const bk = (k: number) => BYK.find((b) => b.k === k)!;
const meth = (k: string) => METHODS.find((x) => x.key === k)!;
const [mk, mh, md, mg] = ['kmeans', 'hier', 'dbscan', 'gmm'].map(meth);
const topOdd = ISO.top.slice(0, 4);
const nextTwo = ISO.top.slice(4, 6);
const rule = (i: number) => RULES.top[i];
const dk = (k: number) => DENS.byK.find((b) => b.k === k)!;
const dAt = (k: number, m: number) => dk(k).at.find((a) => a.m === m)!;
const pc = (v: number) => `${Math.round(v * 100)}%`;
const caps = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const spreadRaw = KM.realCent.map((c) => `about ${Math.round(c[0])} sq m, ${f1(c[1])} km from the centre, ${Math.round(c[2])} years old`);

const STEPS: LessonStep[] = [
  {
    title: 'What is left when the labels go',
    body: (
      <>
        <p className="lsn-definition"><b>Unsupervised learning</b> finds structure in data that comes with no answers attached. With only inputs x and no target y, it can group similar examples (<b>clustering</b>), compress many features into a few (<b>dimensionality reduction</b>), spot examples that do not fit (<b>anomaly detection</b>) and find things that occur together (<b>association rules</b>).</p>
        <p><b>In plain words:</b> nobody tells the computer what to look for, so it looks for shape in the data itself: crowds, directions along which things vary, loners and habits.</p>
        <p>{`We reuse the flats from the supervised lesson, but now with the price and the sold-fast column removed. What is left for each of the ${NALL} flats is five numbers: size, distance from the centre, age, floor and monthly upkeep. ${ALL.filter((f) => f.odd).length} of the flats are deliberately odd (we planted them), and the data was built from three kinds of flat, which the algorithms are never told about. The hidden kinds are kept aside only to check the answers afterwards.`}</p>
        <p>Without a target there is nothing to score a prediction against, so "right" is harder to define. That makes unsupervised results hypotheses to check, not facts. This page is a map: three jobs, one way to judge them, a bridge to labelled learning, and links to every deep lesson.</p>
      </>
    ),
    stage: at(0, <NoLabelMovie />),
    takeaway: 'No labels: only the structure of the inputs themselves can be learned.',
  },
  {
    title: 'Job one: clustering',
    body: (
      <>
        <p>{`Clustering sorts the flats into groups of similar ones. k-means, the classic method, asks for the number of groups k up front. We take k = 3, drop three random flats as starting centres and repeat two moves: every flat joins its nearest centre, then every centre moves to the average of its group.`}</p>
        <p>{`Use the round buttons on the stage. Here the total squared distance from flats to their centres goes: ${roundList}. It can only go down or stay the same, and in round ${runs.length} no flat changes group, so the loop stops. Clustering uses all five numbers (after putting them on a common scale); the plot shows two of them. The four planted odd flats are left out of this step, because a few extreme points drag the centres around; the anomaly step below finds them.`}</p>
        <p>{`The final groups hold ${KM.sizes.join(', ')} flats. Their centres are ${spreadRaw[0]}; ${spreadRaw[1]}; and ${spreadRaw[2]}. In other words, small central flats, middling ones, and large outer ones. Scoring against the hidden kinds, ${pct(KM.purity)} of flats land with the majority kind of their group.`}</p>
        <p>Deep lessons: <a href="/lessons/lc-kmeans-hierarchical-clustering">k-means and hierarchical clustering</a>, <a href="/lessons/lc-dbscan-hdbscan">DBSCAN and HDBSCAN</a> for odd shapes and noise, <a href="/lessons/lc-gmm-spectral-clustering">Gaussian mixtures and spectral clustering</a> for soft and non-round groups.</p>
      </>
    ),
    stage: at(1, <KmMovie />),
    takeaway: 'k-means = assign each flat to the nearest centre, move centres to the mean, repeat.',
  },
  {
    title: 'k-means from different starting points',
    body: (
      <>
        <p>{`k-means starts from random centres, so where it starts can change where it stops. We ran the same k = 3 clustering from ${STARTS.n} different random starts. The final total squared distance is not one number: it takes ${STARTS.distinct} different values, from ${STARTS.bestRun.inertia.toFixed(2)} (the best) to ${STARTS.worstRun.inertia.toFixed(2)} (the worst), and only ${STARTS.atBest} of the ${STARTS.n} starts reached the best one.`}</p>
        <p>{`Each start settles at a point where assigning and moving no longer changes anything, but that point is a local one, not necessarily the best. Press the three start buttons to see where each ends up in the size and distance plane. On these flats the damage is small, since the three kinds overlap only gently and every start lands close by; on trickier data the gaps can be large. The two usual defences are to run many starts and keep the lowest total (what we did for the scores in this lesson), and to spread the starting centres apart on purpose (k-means++ starts give ${STARTS.plusplus.toFixed(2)} here).`}</p>
        <p>See <a href="/lessons/lc-kmeans-hierarchical-clustering">k-means and hierarchical clustering</a> for the full algorithm.</p>
      </>
    ),
    stage: at(2, <StartMovie />),
    takeaway: 'Different starts can stop in different places: run several and keep the lowest total.',
  },
  {
    title: 'Job two: fewer dimensions',
    body: (
      <>
        <p>{`Five numbers per flat is hard to look at. Principal component analysis (PCA) finds new axes, each a blend of the original features, ordered by how much variation they carry. The first direction carries ${pct(PCA.ratio[0])} of all the variation, the second ${pct(PCA.ratio[1])}, the third ${pct(PCA.ratio[2])}, the fourth ${pct(PCA.ratio[3])} and the fifth ${pct(PCA.ratio[4])}.`}</p>
        <p>{`So two numbers instead of five keep ${pct(PCA.cum[1])} of the variation, and three keep ${pct(PCA.cum[2])}. Rebuild the five original numbers from just one direction and the typical squared error is ${f3(PCA.recon[0])} in units of spread squared; with two it is ${f3(PCA.recon[1])}; with three, ${f3(PCA.recon[2])}. The flats are coloured by their k-means group, and the map separates them well: the first direction is mostly "how big and far out", because size, distance and upkeep rise together.`}</p>
        <p>Use the buttons on the stage to see what each number of kept directions costs. Deep lessons: <a href="/lessons/lc-pca-svd">PCA and SVD</a>, and <a href="/lessons/lc-ica-tsne-umap">ICA, t-SNE and UMAP</a> for non-linear maps made for plotting.</p>
      </>
    ),
    stage: at(3, <PcaMovie />),
    takeaway: 'PCA keeps the directions that carry the most variation and drops the rest.',
  },
  {
    title: 'Finding the best axis: PCA as a turning line',
    body: (
      <>
        <p>{`Here is PCA with nothing hidden. Take just two features, size and distance (standardised, correlation ${f2(SWEEP.corr)}), and lay a line through the cloud. Drop every flat straight onto the line (the red segments); the purple dots are what is kept, and the red lengths are what is lost. Turning the line changes both.`}</p>
        <p>{`Along the size axis alone the kept share of the variation is ${pc(SWEEP.keepSize)}, along the distance axis ${pc(SWEEP.keepDist)}. Turn the line to ${SWEEP.theta1.toFixed(0)} degrees, the diagonal along which size and distance rise together, and the kept share peaks at ${pc(SWEEP.keep1)}; the lost share is ${pc(1 - SWEEP.keep1)}. The perpendicular direction, at 135 degrees, keeps only ${pc(SWEEP.lam2 / SWEEP.tot)}. The curve on the right shows the share kept at every angle; its top is the first principal component and its bottom is the last.`}</p>
        <p>{`With all five features the same idea gives the numbers of the last step: the first direction keeps ${pct(PCA.ratio[0])}. Kept plus lost always adds up to 100%, so the axis that keeps the most is also the one with the shortest drops. Maths and the SVD view are in <a href="/lessons/lc-pca-svd">PCA and SVD</a>.`}</p>
      </>
    ),
    stage: at(4, <AngleMovie />),
    takeaway: 'The first principal component is the turning line that keeps the most variance and drops the shortest distances.',
  },
  {
    title: 'Job three: finding the odd flats',
    body: (
      <>
        <p>{`Anomaly detection ranks examples by how unusual they are. An isolation forest builds ${ISO.nTrees} trees, each from ${ISO.psi} random flats, cutting on a random feature at a random value. An odd flat sits far from the crowd, so a few cuts leave it alone; an ordinary one needs many. The average depth turns into a score, where about 0.5 is ordinary and higher is stranger.`}</p>
        <p>{`The top four scores are ${topOdd.map((t) => `flat ${t.i} (${f2(t.s)})`).join(', ')}, and ${ISO.caught} of those four are the flats we planted: very large flats in the old centre, and tiny ones far out. The next highest, flats ${nextTwo.map((t) => t.i).join(' and ')}, score only ${f2(nextTwo[0].s)} and ${f2(nextTwo[1].s)}, so there is a clear gap: the highest ordinary flat scores ${f2(ISO.maxNormal)}, the lowest planted one ${f2(ISO.minOdd)}.`}</p>
        <p>In real data there is no list of planted flats, so the question is where to draw the line; that is a choice about cost (how many false alarms can you afford to check?). The <a href="/lessons/lc-anomaly-detection">anomaly detection lesson</a> compares more methods.</p>
      </>
    ),
    stage: at(5, <AnomMovie />),
    takeaway: 'An isolation forest scores a point by how few random cuts it takes to isolate it.',
  },
  {
    title: 'Low density: flats with no close neighbours',
    body: (
      <>
        <p>{`Isolation forests are one way to find odd flats. A plainer idea is density: an ordinary flat has other flats close by, an odd one is alone. Score every flat by its average distance to its k nearest neighbours (all five standardised numbers), then flag the highest scores. A typical flat scores about ${f2(dk(5).medianScore)} with k = 5.`}</p>
        <p>{`The choice of k matters. With k = 5, flagging the top 4 catches ${dAt(5, 4).caught} of the 4 planted flats with ${dAt(5, 4).falseAlarms} false alarms. With k = 1 the same top 4 catches only ${dAt(1, 4).caught}: the two huge flats sit next to each other, so each one's single nearest neighbour is the other, and they hide each other (this is called masking). Use the buttons to move the cut: flag 10 with k = 5 and ${dAt(5, 10).falseAlarms} ordinary flats are flagged along with the planted ones.`}</p>
        <p>The cut is a cost decision, as in the last step. For more methods (local outlier factor, one-class models) see the <a href="/lessons/lc-anomaly-detection">anomaly detection lesson</a>.</p>
      </>
    ),
    stage: at(6, <DensityMovie />),
    takeaway: 'Anomaly = few close neighbours; too small a k lets two odd flats hide each other.',
  },
  {
    title: 'A glance at association rules',
    body: (
      <>
        <p>{`Each flat also has a checklist of amenities: ${AMEN.join(', ')}. Association rule mining asks which ones tend to come together. A rule "A → B" has three numbers. Support is how many flats have both (out of ${RULES.n}). Confidence is how many of the flats with A also have B. Lift is confidence divided by how common B is anyway, so a lift above 1 means the pair shows up together more than chance.`}</p>
        <p>{`The strongest rule here is ${AMEN[rule(0).a]} → ${AMEN[rule(0).b]}: support ${f2(rule(0).support)}, confidence ${f2(rule(0).conf)}, lift ${f2(rule(0).lift)}. ${caps(AMEN[rule(1).a])} → ${AMEN[rule(1).b]} comes next with confidence ${f2(rule(1).conf)}: ${pct(rule(1).conf)} of flats with a ${AMEN[rule(1).a]} also have ${AMEN[rule(1).b]}. All lifts are modest, between ${f2(rule(4).lift)} and ${f2(rule(0).lift)}, a reminder that frequent items look linked just because they are common; lift is the honest check.`}</p>
        <p>The same idea runs shopping-basket analysis and some recommendation tricks. See <a href="/lessons/lc-association-rules">association rules</a>, and for the neighbouring ideas <a href="/lessons/lc-topic-modeling">topic modelling</a> (themes in text) and <a href="/lessons/lc-recommender-systems">recommender systems</a>.</p>
      </>
    ),
    stage: at(7, <RulesMovie />),
    takeaway: 'Support, confidence and lift: how often, how reliable, and how much better than chance.',
  },
  {
    title: 'Reading the co-occurrence table',
    body: (
      <>
        <p>{`The rules step showed the top five rules. Here is the whole table behind them, for all ${COOC.n} flats and six amenities. Switch between the three views. Count: how many flats have both. Confidence: given the row amenity, how often the column amenity is there too. Lift: that confidence divided by how common the column amenity is anyway.`}</p>
        <p>{`Count and confidence mostly show which amenities are popular. Lift removes that: the highest lift is ${AMEN[COOC.hi.a]} to ${AMEN[COOC.hi.b]} at ${f2(COOC.hi.v)}, and the lowest is ${AMEN[COOC.lo.a]} to ${AMEN[COOC.lo.b]} at ${f2(COOC.lo.v)}, so flats with a ${AMEN[COOC.lo.a]} are less likely than average to have ${AMEN[COOC.lo.b]}. A rule with lift near 1 tells you nothing even when its confidence looks high.`}</p>
        <p>{`The minimum support you set decides how many rules you must read: ${COOC.rulesAt.map((r) => `${pc(r.sup)} leaves ${r.rules}`).join(', ')}; only ${COOC.rulesAt[0].liftOver} of them have a lift of 1.2 or more. In a shop with thousands of items this table is far too big to write out, which is why <a href="/lessons/lc-association-rules">Apriori and FP-growth</a> only count the frequent sets.`}</p>
      </>
    ),
    stage: at(8, <CoocMovie />),
    takeaway: 'Count and confidence follow popularity; lift is the check that a pair really goes together.',
  },
  {
    title: 'Judging results without labels',
    body: (
      <>
        <p>{`With no answer key we judge a clustering by its shape. The silhouette score compares, for each flat, how close it is to its own group with how close it is to the nearest other group; it runs from −1 to 1 and higher means tighter, better separated groups. Over the ${NC} ordinary flats: k = 2 gives ${f2(bk(2).sil)}, k = 3 gives ${f2(bk(3).sil)}, k = 4 gives ${f2(bk(4).sil)}, k = 5 gives ${f2(bk(5).sil)} and k = 6 gives ${f2(bk(6).sil)}.`}</p>
        <p>{`The silhouette prefers k = ${BEST_K}, although the flats were built from ${TYPE_NAMES.length} kinds (${TYPE_NAMES.join(', ')}); the kinds overlap, so two groups look cleaner than three. Neither answer is wrong. The score measures geometry, not meaning, so use it as one clue, together with whether the groups are useful for the decision you face. The total squared distance always falls as k grows (${f1(bk(2).inertia)} at k = 2 down to ${f1(bk(6).inertia)} at k = 6), so it cannot choose k alone.`}</p>
        <p>{`For dimensionality reduction the label-free check is reconstruction error: rebuild the data from the compressed version and see how far off it is. The lower bars on the stage fall from ${f2(PCA.recon[0])} with one direction kept to ${f2(PCA.recon[1])}, ${f2(PCA.recon[2])}, ${f3(PCA.recon[3])} and ${f3(PCA.recon[4])}. Look for the point where adding another direction stops helping. If hidden labels do exist, you can also compare the groups with them afterwards, as we do with the flat kinds.`}</p>
      </>
    ),
    stage: at(9, <EvalMovie />),
    takeaway: 'Silhouette for groups, reconstruction error for compression; both are clues, not verdicts.',
  },
  {
    title: 'The elbow and the silhouette plot',
    body: (
      <>
        <p>{`Two label-free checks, side by side. On the left, the total squared distance if we use k groups: ${ELBOW.inertias.map((v, i) => `${f1(v)} for k = ${i + 1}`).join(', ')}. It always falls; what matters is how much each extra group buys. Going from one group to two cuts ${pc(ELBOW.rel[0])}, from two to three another ${pc(ELBOW.rel[1])}, but from three to four only ${pc(ELBOW.rel[2])}. The bend after k = 3 is the elbow.`}</p>
        <p>{`On the right, one bar per flat: how well it sits in its own group, from −1 to 1. Wide bars are well placed, short or negative ones sit near a border. At k = 2 the mean is ${f2(ELBOW.rows[0].sil)} with ${ELBOW.rows[0].negative} flats below zero; at k = 3 it is ${f2(ELBOW.rows[1].sil)} with ${ELBOW.rows[1].negative}. Step through k and watch how many bars shrink or cross zero as groups are forced apart.`}</p>
        <p>{`The two clues disagree a little: the elbow says 3, the mean silhouette says ${BEST_K}. When clues disagree, pick by what the groups will be used for.`}</p>
      </>
    ),
    stage: at(10, <ElbowMovie />),
    takeaway: 'Elbow: when extra groups stop paying. Silhouette plot: which individual flats are on a border.',
  },
  {
    title: 'Pitfall: features on different scales',
    body: (
      <>
        <p>{`Clustering adds squared differences across features, so a feature measured in big numbers outvotes the rest. On the raw numbers, size alone supplies ${pc(SCALE.share[0])} of the squared distances and upkeep ${pc(SCALE.share[4])}; distance to the centre, age and floor together supply ${pc(SCALE.share[1] + SCALE.share[2] + SCALE.share[3])}. The groups are then really just size bands.`}</p>
        <p>{`Standardising each feature to spread 1 gives every feature an equal 20%. Compare the two on the stage. Against the hidden kinds, the raw version agrees for ${pc(SCALE.rawPurity)} of flats and the standardised version for ${pc(SCALE.scaledPurity)}; silhouette (measured on the standardised numbers for both) is ${f2(SCALE.rawSil)} against ${f2(SCALE.scaledSil)}. The two groupings treat ${pc(SCALE.pairAgree)} of flat pairs alike, so the damage here is moderate because size is also the feature that best separates the kinds; if upkeep had been in rupees instead of hundreds, it would have taken over.`}</p>
        <p>The fix costs one line: standardise first (or choose a distance that does it for you). The <a href="/lessons/lc-data-preprocessing">data preprocessing lesson</a> covers scalers.</p>
      </>
    ),
    stage: at(11, <ScaleMovie />),
    takeaway: 'Standardise before clustering, or the largest numbers choose the groups.',
  },
  {
    title: 'Pitfall: clusters that are not real',
    body: (
      <>
        <p>{`k-means always returns k groups. We drew ${NOISE.pts.length} random flats with every number uniform between the real minimum and maximum, so no groups exist at all, and asked for three. It returned three tidy-looking groups, explaining ${pc(NOISE.explainedNoise)} of the spread; the real flats at k = 3 explain ${pc(NOISE.explainedReal)}.`}</p>
        <p>{`The silhouette tells them apart, but it is not zero on noise. Over ${NOISE.many.length} noise datasets the k = 3 silhouette ran from ${f2(NOISE.manyMin)} to ${f2(NOISE.manyMax)} (mean ${f2(NOISE.manyMean)}); the real flats score ${f2(NOISE.realSil)}, higher than ${NOISE.many.length - NOISE.beatCount} of the ${NOISE.many.length}. So a silhouette of 0.2 is no evidence of structure, and one should compare against a noise baseline like this strip, check that groups survive resampling, and ask whether they mean something.`}</p>
        <p>{`Switch between the two data sets and change k: on noise the silhouette stays near ${f2(NOISE.byK[1].sil)} for every k, with no k standing out, where the real flats have a clear best. The same warning applies to dimensionality reduction maps: <a href="/lessons/lc-ica-tsne-umap">t-SNE and UMAP</a> will draw clumps from noise too.`}</p>
      </>
    ),
    stage: at(12, <NoiseMovie />),
    takeaway: 'A clustering of noise looks like a clustering; always compare against a noise baseline.',
  },
  {
    title: 'Between the two: a few labels',
    body: (
      <>
        <p>{`Real projects often sit in the middle: labels exist but are expensive. Suppose only ${SEMI.nLab} flats are labelled with "sold fast" (${SEMI.positives} of them yes) and ${SEMI.nUnlab} are not. This is <b>semi-supervised learning</b>: use the labels you have plus the shape of the unlabelled data.`}</p>
        <p>{`Two simple ways to do it, switchable on the stage. Copy the label of the nearest labelled flat: ${pct(SEMI.nnAcc)} of the ${SEMI.nUnlab} unlabelled flats are guessed correctly. Or cluster all flats into ${SEMI.clusters} groups first and let each group take the majority label of its labelled members (nearest labelled flat when a group has none; ${SEMI.covered} of the ${SEMI.clusters} groups contain a label): ${pct(SEMI.clAcc)}. For comparison, the best model from the supervised lesson, trained on ${SPLIT.train} labels, scored ${pct(SEMI.fullVal)} on held-back flats.`}</p>
        <p><b>Self-supervised learning</b>{` goes one step further: make the labels from the data itself. Hide one column, say the size, and predict it from the other four columns on ${MASKED.n} flats. On other flats the prediction explains ${pct(MASKED.r2)} of the variation in size (a typical miss of ${f1(MASKED.rmse)} square metres), with no human label involved. Large language models and image models are trained on exactly this kind of hidden-part prediction, at far larger scale.`}</p>
      </>
    ),
    stage: at(13, <SemiMovie />),
    takeaway: 'A few labels plus lots of structure beat the labels alone; self-supervision makes labels from the data.',
  },
  {
    title: 'The tour: four ways to group the same flats',
    body: (
      <>
        <p>{`Different clustering methods make different assumptions, and the results differ on the same flats, drawn on the PCA map. Switch between them on the stage.`}</p>
        <ul>
          <li>{`${mk.name}: ${mk.groups} groups, ${pct(mk.purity)} agreement with the hidden kinds, silhouette ${f2(mk.sil)}. ${caps(mk.lesson)}. `}<a href="/lessons/lc-kmeans-hierarchical-clustering">Lesson</a>.</li>
          <li>{`${mh.name}: ${mh.groups} groups, ${pct(mh.purity)} agreement. ${caps(mh.lesson)}; it is sensitive to how flats are chained together. `}<a href="/lessons/lc-kmeans-hierarchical-clustering">Same lesson</a>.</li>
          <li>{`${md.name}: ${md.groups} groups and ${md.noise} flats left as noise, ${pct(md.purity)} agreement among the rest. ${caps(md.lesson)}; the three kinds of flat touch, so density alone fragments them. `}<a href="/lessons/lc-dbscan-hdbscan">Lesson</a>.</li>
          <li>{`${mg.name}: ${mg.groups} groups, ${pct(mg.purity)} agreement, silhouette ${f2(mg.sil)}. ${caps(mg.lesson)}. `}<a href="/lessons/lc-gmm-spectral-clustering">Lesson</a>.</li>
        </ul>
        <p>The other jobs have their own lessons too: <a href="/lessons/lc-pca-svd">PCA and SVD</a> and <a href="/lessons/lc-ica-tsne-umap">ICA, t-SNE and UMAP</a> for reduction, <a href="/lessons/lc-anomaly-detection">anomaly detection</a>, <a href="/lessons/lc-association-rules">association rules</a>, <a href="/lessons/lc-topic-modeling">topic modelling</a> and <a href="/lessons/lc-recommender-systems">recommender systems</a>. If you do have labels, go back to <a href="/lessons/lc-supervised-learning">supervised learning</a>.</p>
      </>
    ),
    stage: at(14, <MethodMovie />),
    takeaway: 'Same data, four methods, four answers: pick the method whose assumptions match the shape of your data.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does unsupervised learning learn?</dt><dd>Properties of the input data alone: groups, low-dimensional shape, unusual points and co-occurrences.</dd></dl>
        <dl className="lsn-qa"><dt>How do you pick k for k-means?</dt><dd>{`Use several clues: the elbow in total squared distance, the silhouette, and usefulness. Here the silhouette preferred k = ${BEST_K} (${f2(bk(BEST_K).sil)}) over k = 3 (${f2(bk(3).sil)}) although there were three kinds of flat.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why scale features first?</dt><dd>Distances add squared differences, so a feature with a large range, like size in square metres next to floor number, would dominate. We standardised all five numbers.</dd></dl>
        <dl className="lsn-qa"><dt>How much does PCA lose?</dt><dd>{`Keeping 2 of 5 directions retains ${pct(PCA.cum[1])} of the variation; the rebuild error is ${f3(PCA.recon[1])}. Choose the number kept from the curve, not a rule of thumb.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why did k-means fail on the planted odd flats?</dt><dd>Means are pulled by extreme points, so a few far-out flats distort the centres. Find and set aside anomalies first, or use a method that tolerates noise such as DBSCAN.</dd></dl>
        <dl className="lsn-qa"><dt>What is lift in a rule?</dt><dd>{`Confidence divided by how common the result is anyway. ${caps(AMEN[rule(0).a])} → ${AMEN[rule(0).b]} has confidence ${f2(rule(0).conf)} but lift only ${f2(rule(0).lift)}, because ${AMEN[rule(0).b]} is already common.`}</dd></dl>
        <dl className="lsn-qa"><dt>Supervised, semi-supervised or self-supervised?</dt><dd>Supervised needs a label for every example, semi-supervised a few, self-supervised makes its own from the data, as in hiding a column and predicting it.</dd></dl>
      </>
    ),
    stage: at(15, <EvalMovie />),
    takeaway: 'Groups, directions, odd points and co-occurrences; judge with shape, and treat results as hypotheses.',
  },
];

export default function LcUnsupervisedLearning({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
