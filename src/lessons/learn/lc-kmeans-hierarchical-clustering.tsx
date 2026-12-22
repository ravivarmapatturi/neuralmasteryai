import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ChooseKMovie, ClusterStoryMovie, CutMovie, GrowMovie, InertiaMovie, InitMovie, LimitsMovie, LinkageMovie } from '../three/learn/ClusterStory';
import {
  AGREE, BAD_PURITY, BEST_INERTIA, BY_K, byK, CENT_RAW, COST, CUT_INFO, DROPS, FINAL_PURITY, FINAL_SIZES, INIT_IDS, INIT_STATS, K, K_ELBOW, K_SIL, LIMS, LIM_NOTES,
  LINK_INFO, N, NEWC, NEW_D, NEW_H, NEW_K, NIT, OUT_K3, RAW_RANGE, RAW_SHARE_SPEND, RUN, RUN_BAD, RUN_PP, SCALE, TOTAL_VAR, TREES,
} from '../three/learn/clusterStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['Definition', 'Scale', 'Points', 'Pick k', 'Assign & move', 'Inertia', 'Starts', 'Choosing k', 'Limits', 'Hierarchical', 'Linkage', 'Cut the tree', 'New customer'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Clustering flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const CN = ['blue', 'orange', 'green'];
const rupee = (s: number) => `₹${Math.round(s) * 100}`;
const centre = (c: number) => `${f1(CENT_RAW[c].visits)} visits a month and about ${rupee(CENT_RAW[c].spend)} spend`;
const iterList = RUN.iters.map((it, i) => `round ${i + 1}: ${f2(it.inertia)}`).join(', ');
const badSizes = [0, 1, 2].map((c) => RUN_BAD.assign.filter((a) => a === c).length);
const lim = (k: string) => LIMS.find((l) => l.key === k)!;
const [mo, si, ou] = [lim('moons'), lim('sizes'), lim('outliers')];
const link = (l: string) => LINK_INFO.find((x) => x.link === l)!;
const avg = TREES.average.merges;
const cut = (k: number) => CUT_INFO.find((c) => c.k === k)!;
const newHier = NEW_H.d.map((d) => f2(d)).join(', ');

const STEPS: LessonStep[] = [
  {
    title: 'What clustering is',
    body: (
      <>
        <p className="lsn-definition"><b>Clustering</b> is unsupervised learning: there are no labels and no right answers, and the algorithm groups the examples so that members of a group are more alike than members of different groups. <b>k-means</b> finds k groups around k centres; <b>hierarchical clustering</b> builds a tree of nested groups.</p>
        <p><b>In plain words:</b> hand the computer a pile of customers with no group names and ask it to sort them into piles of similar people.</p>
        <p>{`Our data: ${N} customers of an online shop. For each we know only two numbers, how many times a month they visit (between ${RAW_RANGE.visits[0]} and ${RAW_RANGE.visits[1]}) and how much they spend a month, in hundreds of rupees (between ${RAW_RANGE.spend[0]} and ${RAW_RANGE.spend[1]}). There is no "right answer" column. Behind the scenes the numbers were drawn from three kinds of shopper, and we keep that secret from the algorithms purely so we can check their work at the end.`}</p>
      </>
    ),
    stage: at(0, <ClusterStoryMovie phase={0} />),
    takeaway: 'No labels: the groups must come from the numbers alone.',
  },
  {
    title: 'Scale the features first',
    body: (
      <>
        <p>{`Clustering is all about distances, so the two features must be on the same ruler. Visits vary by a dozen or so; spend varies by nearly a hundred. Left raw, spend would make up ${pct(RAW_SHARE_SPEND)} of the squared distance between a typical pair of customers and visits would hardly count.`}</p>
        <p>{`So we standardise: subtract the mean and divide by the spread. Visits have mean ${f1(SCALE.mv)} and spread ${f1(SCALE.sv)}; spend has mean ${f1(SCALE.ms)} and spread ${f1(SCALE.ss)}. A customer with 4 visits and ₹3200 becomes roughly ${f1((4 - SCALE.mv) / SCALE.sv)} and ${f1((32 - SCALE.ms) / SCALE.ss)}. From here on every distance is measured on these scaled numbers. There is no train and test split to protect, since there is nothing to predict, so all ${N} customers are used.`}</p>
      </>
    ),
    stage: at(1, <ClusterStoryMovie phase={1} />),
    takeaway: 'Standardise first, or the feature with the biggest numbers decides everything.',
  },
  {
    title: 'Customers become points',
    body: (
      <>
        <p>Each customer becomes a point: visits along the bottom, spend up the side. All grey, because nobody has told us who belongs with whom.</p>
        <p>Looking at it, you can probably see three loose blobs: occasional shoppers bottom left, regular shoppers in the middle right, big spenders at the top. They overlap a little at the edges. A person does this grouping by eye without thinking; the algorithm needs a recipe, and the simplest recipe is k-means.</p>
      </>
    ),
    stage: at(2, <ClusterStoryMovie phase={2} />),
    takeaway: 'Each example is a point in feature space; here nothing is coloured yet.',
  },
  {
    title: `Pick k = ${K} and drop ${K} starting centres`,
    body: (
      <>
        <p>{`k-means needs the number of groups k in advance. We choose k = ${K} for now (a later step shows how to choose it). The algorithm begins by dropping ${K} `}<b>centres</b>{` (also called centroids) on the plot. The usual start is to take ${K} customers picked at random and place a centre on each: here customers ${INIT_IDS.join(', ')}.`}</p>
        <p>This first guess is poor on purpose. Look at where they landed: two of the three starts sit in the same low-spend corner, so the centres are not yet near the three real groups. The next step fixes that, one round at a time.</p>
      </>
    ),
    stage: at(3, <ClusterStoryMovie phase={3} />),
    takeaway: 'Choose k, then place k starting centres, usually on random customers.',
  },
  {
    title: 'Assign, move, repeat',
    body: (
      <>
        <p>Now repeat two moves until nothing changes:</p>
        <ol className="lsn-steps">
          <li><b>Assign:</b> every customer joins the nearest centre, and takes its colour.</li>
          <li><b>Update:</b> every centre moves to the average position of its customers (dashed trails show the move).</li>
        </ol>
        <p>{`Round 1: all ${N} customers get a colour for the first time. Then the centres jump (the total movement of the three centres is ${f2(RUN.iters[0].moved)}), and in round 2 only ${RUN.iters[1].changed} customers change colour. Round 3 switches ${RUN.iters[2].changed}, round 4 switches ${RUN.iters[3].changed}, and in round ${NIT} nobody switches, so the centres would not move and the algorithm stops. It took ${NIT} rounds.`}</p>
        <p>{`The final groups hold ${FINAL_SIZES.join(', ')} customers (blue, orange, green). The orange group is the big spenders: about ${centre(1)}. The blue group is regular shoppers: ${centre(0)}. The green group is occasional shoppers: ${centre(2)}. Compared with the secret groups, ${pct(FINAL_PURITY)} of customers ended up with the people they were drawn with. Only now are the names ours; the algorithm just found piles.`}</p>
      </>
    ),
    stage: at(4, <ClusterStoryMovie phase={4} />),
    takeaway: 'k-means = assign to the nearest centre, move each centre to the mean, repeat until stable.',
  },
  {
    title: 'Inertia: the number being reduced',
    body: (
      <>
        <p>Each round has a score called <b>inertia</b>, the within-cluster sum of squares: for every customer take the squared distance to its own centre and add them all up.</p>
        <Tex block>{String.raw`\text{inertia}=\sum_{i=1}^{n}\lVert \mathbf{x}_i-\boldsymbol{\mu}_{c(i)}\rVert^{2}`}</Tex>
        <p>{`Pick a round on the stage. Inertia after each round: ${iterList}. It never goes up: assigning to the nearest centre can only shorten distances, and the mean is the point closest, in the squared sense, to its group. So the algorithm always stops, but only at a local optimum.`}</p>
        <p>{`For scale: with one single cluster the inertia is ${f1(TOTAL_VAR)}, which is simply ${N} customers times 2 scaled features. Three clusters bring it down to ${f2(RUN.inertia)}, leaving ${pct(RUN.inertia / TOTAL_VAR)} of the original spread inside the groups. Lower is tighter, but inertia alone cannot tell you the right k, as the next steps show.`}</p>
      </>
    ),
    stage: at(5, <InertiaMovie />),
    takeaway: 'Inertia = total squared distance to the centres; every round lowers it or leaves it.',
  },
  {
    title: 'Where you start matters: k-means++',
    body: (
      <>
        <p>{`k-means only finds a local optimum, so the start matters. We tried ${INIT_STATS.runs} random starts: ${INIT_STATS.randBest} of them reached the best inertia we know, ${f2(BEST_INERTIA)}, and the rest got stuck at ${INIT_STATS.distinct - 1} worse values. The unluckiest ended at inertia ${f2(RUN_BAD.inertia)} with groups of ${badSizes.join(', ')}: two centres started in the same corner, and one centre was left to cover two real groups. It matches the real groups for only ${pct(BAD_PURITY)} of customers, against ${pct(FINAL_PURITY)} for the good run. Switch between the starts on the stage.`}</p>
        <p><b>k-means++</b>{` picks starting centres on purpose: the first at random, each next one chosen with probability proportional to its squared distance from the centres already placed, so far-away customers are likely and nearby ones are not. Over the same ${INIT_STATS.runs} seeds, ${INIT_STATS.ppBest} k-means++ starts reached ${f2(BEST_INERTIA)}, and it needed fewer rounds on average (${f1(INIT_STATS.ppMeanIters)} against ${f1(INIT_STATS.randMeanIters)}). The sample k-means++ run took ${RUN_PP.iters.length} rounds. In practice use k-means++ and also run several starts, keeping the lowest inertia (scikit-learn: `}<code>n_init</code>{`).`}</p>
      </>
    ),
    stage: at(6, <InitMovie />),
    takeaway: 'A bad start gives a worse local optimum; k-means++ spreads the starts out.',
  },
  {
    title: 'Choosing k: elbow and silhouette',
    body: (
      <>
        <p>{`We chose k = ${K} because we could see it, but real data is rarely drawable. Run k-means for k = 1 to 8 (best of 20 starts each) and the inertia is ${BY_K.map((b) => f1(b.inertia)).join(', ')}.`}</p>
        <p>{`Inertia always falls as k grows (with k = ${N} every customer is a group and it is 0), so look for the `}<b>elbow</b>{`: where adding a cluster stops paying. Going from 1 to 2 clusters saves ${f1(DROPS[1])}, from 2 to 3 saves ${f1(DROPS[2])}, but from 3 to 4 only ${f1(DROPS[3])}, and later steps save about ${f1(DROPS[4])} or less. The elbow is at k = ${K_ELBOW}.`}</p>
        <p>{`A second opinion is the `}<b>silhouette score</b>{`. For each customer, a is the average distance to its own group and b the average distance to the nearest other group; the silhouette is (b − a) ÷ max(a, b), between −1 and 1, and we average it over all customers. Higher is better. For k = 2 to 5 it is ${[2, 3, 4, 5].map((k) => f2(byK(k).sil!)).join(', ')}: the highest is k = ${K_SIL}. Both agree here. When they disagree, or the curve has no clear elbow, use what you know about the problem: how many customer types can the business act on? Click through k = 2 to 5 on the stage to see each clustering.`}</p>
      </>
    ),
    stage: at(7, <ChooseKMovie />),
    takeaway: 'Look for the elbow in inertia and the peak in silhouette, then sanity-check.',
  },
  {
    title: 'Where k-means breaks',
    body: (
      <>
        <p>k-means assumes each group is a round-ish blob around its centre, of similar size, with no stray points. Three small extra datasets show what happens when that is false. Switch between them on the stage.</p>
        <ul>
          <li><b>Crescents.</b>{` Two curved groups of ${mo.truth.filter((t) => t === 0).length} points. k-means cuts straight across them: each cluster holds ${pct(LIM_NOTES.moonsMixed[0])} and ${pct(LIM_NOTES.moonsMixed[1])} of a crescent, and only ${pct(mo.purity)} of points match the real groups.`}</li>
          <li><b>Different sizes.</b>{` One big group of ${si.truth.filter((t) => t === 0).length} and one small of ${si.truth.filter((t) => t === 1).length}. Placing the centres to minimise squared distance prefers evening things out, so ${LIM_NOTES.sizesSmallOwn.pulled} of the ${LIM_NOTES.sizesSmallOwn.bigTotal} big-group points are pulled into the small group's cluster. Match with the real groups: ${pct(si.purity)}.`}</li>
          <li><b>Outliers.</b>{` Two clean groups of ${ou.truth.filter((t) => t === 0).length} plus 3 far-away points. With k = 2, ${LIM_NOTES.outSplit.separate ? 'the groups stay apart' : `one cluster is spent on the ${ou.sizes[1]} outliers and the two real groups are merged into a single cluster of ${ou.sizes[0]}`}. Using k = 3 does separate everything (${pct(OUT_K3.purity)} match) but only because we knew about the outliers.`}</li>
        </ul>
        <p>The mean is dragged by extreme points and distances treat all directions alike. Fixes: scale features, remove or cap outliers, use a different method (density-based clustering for odd shapes, Gaussian mixtures for different sizes and stretched groups), or hierarchical clustering with a suitable linkage.</p>
      </>
    ),
    stage: at(8, <LimitsMovie />),
    takeaway: 'k-means likes round, similar-size groups without outliers; otherwise reach for another method.',
  },
  {
    title: 'Hierarchical clustering: merge the closest, build a tree',
    body: (
      <>
        <p>{`A different recipe needs no k at all. Start with every customer as its own group (${N} groups). Find the two closest groups and merge them. Repeat until one group holds everyone. This bottom-up version is called `}<b>agglomerative</b>{` clustering. Drawing each merge as a join, at a height equal to the distance when it happened, gives a tree called a `}<b>dendrogram</b>{`.`}</p>
        <p>{`Here "distance between groups" is the average distance over all pairs (average linkage). Watch the stage: the first joins are tiny (${avg.slice(0, 3).map((m) => f2(m.h)).join(', ')}) because some customers are nearly identical, the join heights creep up, and the last two joins are far higher (${f2(avg[N - 3].h)} and ${f2(avg[N - 2].h)}). Those tall joins are where distinct groups finally meet. Hierarchical clustering is deterministic: no random start, same tree every time. The price is time and memory that grow with the square of the number of points.`}</p>
      </>
    ),
    stage: at(9, <GrowMovie />),
    takeaway: 'Start with singletons, keep merging the closest pair, record each join height.',
  },
  {
    title: 'Linkage: what counts as the distance between two groups',
    body: (
      <>
        <p>Once groups hold several points, "closest" needs a definition. Four common ones; pick each on the stage and compare the three-cluster cuts:</p>
        <ul>
          <li><b>Single:</b>{` the distance between the two closest members. It chains easily through thin bridges: its three clusters hold ${link('single').sizes.join(', ')} customers and match the real groups for ${pct(link('single').purity)}.`}</li>
          <li><b>Complete:</b>{` the distance between the two farthest members. Compact, even groups: sizes ${link('complete').sizes.join(', ')}, ${pct(link('complete').purity)} match.`}</li>
          <li><b>Average:</b>{` the mean over all pairs, a middle road: sizes ${link('average').sizes.join(', ')}, ${pct(link('average').purity)} match.`}</li>
          <li><b>Ward:</b>{` merge the pair that adds the least to the total within-group squared distance, the same quantity k-means minimises: sizes ${link('ward').sizes.join(', ')}, ${pct(link('ward').purity)} match.`}</li>
        </ul>
        <p>{`Single linkage has almost no gap between its third-last and second-last joins (${f3(link('single').jump)}), so its tree gives no clear place to cut, while the other three show a big step (${f2(link('complete').jump)}, ${f2(link('average').jump)} and ${f2(link('ward').jump)} for complete, average and Ward). As a default, Ward for round groups of similar spread, average or complete otherwise; single only when you expect long thin shapes.`}</p>
      </>
    ),
    stage: at(10, <LinkageMovie />),
    takeaway: 'Linkage = how to measure group-to-group distance; it changes the shape of the clusters.',
  },
  {
    title: 'Cut the tree to get k clusters',
    body: (
      <>
        <p>A dendrogram holds every clustering from 1 group to N. To get exactly k groups, draw a horizontal line across the tree and take the branches it crosses; everything joined below the line is one cluster. Slide the cut on the stage (average linkage).</p>
        <p>{`The best place to cut is across the longest stretch with no joins. Here the third-last join is at ${f2(avg[N - 4].h)} and the second-last at ${f2(avg[N - 3].h)}, a gap of ${f2(avg[N - 3].h - avg[N - 4].h)}, bigger than any other. Cutting in that gap, at ${f2(cut(3).cutH)}, gives 3 clusters of ${cut(3).sizes.join(', ')} customers, ${pct(cut(3).purity)} matching the real groups. Cut lower, at ${f2(cut(5).cutH)}, and you get 5 smaller groups of ${cut(5).sizes.join(', ')}; cut higher, at ${f2(cut(2).cutH)}, and two real groups are glued together (${cut(2).sizes.join(' and ')} customers, ${pct(cut(2).purity)} match).`}</p>
        <p>{`k-means with k = 3 and the average-linkage cut agree on whether a pair of customers belongs together for ${pct(AGREE)} of all pairs. Two very different recipes finding almost the same groups is a good sign the groups are real.`}</p>
      </>
    ),
    stage: at(11, <CutMovie />),
    takeaway: 'Cut the dendrogram where the longest gap is; the cut height decides k.',
  },
  {
    title: 'A new customer arrives, and what to remember',
    body: (
      <>
        <p>{`A new customer makes ${NEWC.visits} visits a month and spends ${rupee(NEWC.spend)}. Scale them with the same means and spreads, then measure the distance to each of the three centres: ${NEW_D.map((d, c) => `${CN[c]} ${f2(d)}`).join(', ')}. They join the ${CN[NEW_K]} group, the nearest. The centres do not move, so it is cheap: one distance per centre. With hierarchical clustering there is no centre to compare with; a new point has to be compared with the members. The average distance to the three average-linkage clusters is ${newHier}, so it would join the ${NEW_H.best === 0 ? 'first' : NEW_H.best === 1 ? 'second' : 'third'} cluster, and the tree itself would have to be rebuilt to include them.`}</p>
        <p>{`Cost: k-means measured ${COST.n} points against ${COST.k} centres for ${COST.iters} rounds, ${COST.ops} distances here; this grows linearly with the number of points, so it scales to millions. Hierarchical clustering compares every pair, so it handles thousands, not millions.`}</p>
        <p><b>Pros of k-means:</b> simple, fast, scales well, easy to explain. <b>Cons:</b> needs k, assumes round similar-size groups, sensitive to scale, outliers and the start. <b>Pros of hierarchical:</b> no k up front, a tree showing structure at every scale, deterministic. <b>Cons:</b> slow on big data, a merge can never be undone, and the answer depends on the linkage.</p>
        <dl className="lsn-qa"><dt>What does k-means minimise?</dt><dd>The within-cluster sum of squared distances, called inertia.</dd></dl>
        <dl className="lsn-qa"><dt>How do you choose k?</dt><dd>Plot inertia against k and look for the elbow, check the silhouette score, and ask which number of groups is useful for the business.</dd></dl>
        <dl className="lsn-qa"><dt>Why run k-means more than once?</dt><dd>It only finds a local optimum that depends on the start. Use k-means++ and several starts, keep the lowest inertia.</dd></dl>
        <dl className="lsn-qa"><dt>Why scale features before clustering?</dt><dd>Distances add up raw gaps, so a feature with big numbers would dominate the grouping.</dd></dl>
        <dl className="lsn-qa"><dt>When does k-means fail?</dt><dd>Non-round clusters, very different sizes, outliers, many irrelevant features.</dd></dl>
        <dl className="lsn-qa"><dt>How is hierarchical different, and what is linkage?</dt><dd>It builds a tree of merges instead of fixing k first; linkage (single, complete, average, Ward) defines the distance between groups and shapes the clusters.</dd></dl>
      </>
    ),
    stage: at(12, <ClusterStoryMovie phase={5} />),
    takeaway: 'A new point joins the nearest centre; choose k-means for speed, hierarchical for structure.',
  },
];

export default function LcKmeansHierarchicalClustering({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
