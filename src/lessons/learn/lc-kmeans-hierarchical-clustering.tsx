import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CellsMovie, ChainMovie, CutStepMovie, FailMovie, GapMovie, HalfStepMovie, MiniBatchMovie, PlusPlusMovie } from '../three/learn/ClusterMovies';
import { CELLS, CELL_SWITCH, CHAIN, CUTSTEP, FAILS, GAP, GAP_B, HALF, MB, MB_ITERS, MB_N, PP_STATES } from '../three/learn/clusterExtraData';
import { ChooseKMovie, ClusterStoryMovie, CutMovie, GrowMovie, InertiaMovie, InitMovie, LimitsMovie, LinkageMovie } from '../three/learn/ClusterStory';
import {
  AGREE, BAD_PURITY, BEST_INERTIA, BY_K, byK, CENT_RAW, COST, CUT_INFO, DROPS, FINAL_PURITY, FINAL_SIZES, INIT_IDS, INIT_STATS, K, K_ELBOW, K_SIL, LIMS, LIM_NOTES,
  LINK_INFO, N, NEWC, NEW_D, NEW_H, NEW_K, NIT, OUT_K3, RAW_RANGE, RAW_SHARE_SPEND, RUN, RUN_BAD, RUN_PP, SCALE, TOTAL_VAR, TREES,
} from '../three/learn/clusterStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const pc0 = pct, pc1 = (v: number) => `${(v * 100).toFixed(1)}%`;
const FLOW = ['Definition', 'Scale', 'Points', 'Pick k', 'Assign & move', 'Cells', 'Inertia', 'Two halves', 'Starts', 'k-means++', 'Choosing k', 'Gap', 'Limits', 'More limits', 'Mini-batch', 'Hierarchical', 'Linkage', 'Chaining', 'Cut the tree', 'Cut staircase', 'New customer'];
const at = (name: string, movie: ReactNode) => {
  const i = FLOW.indexOf(name);
  return (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Clustering flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
  );
};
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
const [cStart, cR2, cFin, cK6] = CELLS;
const [pp2, pp2u, pp3, pp3u] = PP_STATES;
const fl = (k: string) => FAILS.find((x) => x.key === k)!;
const [fSpread, fStrip, fRing] = [fl('spread'), fl('stretched'), fl('rings')];
const chain = (l: string) => CHAIN.per.find((x) => x.link === l)!;
const mb = (b: number) => MB.rows.find((r) => r.b === b)!;
const cs = (l: 'single' | 'complete' | 'average' | 'ward') => CUTSTEP[l];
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
    stage: at('Definition', <ClusterStoryMovie phase={0} />),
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
    stage: at('Scale', <ClusterStoryMovie phase={1} />),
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
    stage: at('Points', <ClusterStoryMovie phase={2} />),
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
    stage: at('Pick k', <ClusterStoryMovie phase={3} />),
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
    stage: at('Assign & move', <ClusterStoryMovie phase={4} />),
    takeaway: 'k-means = assign to the nearest centre, move each centre to the mean, repeat until stable.',
  },
  {
    title: 'Every centre owns a territory',
    body: (
      <>
        <p>Here is a picture that makes the assign step obvious. Colour every spot on the plot by the centre it is nearest to, and the plane falls apart into coloured cells, one per centre (a Voronoi diagram). The border between two cells is a straight line that cuts the gap between those two centres exactly in half, at right angles. To assign a customer is simply to ask which cell it is standing in.</p>
        <p>{`The amber dot on the stage sits halfway between the two closest centres, so it is a perfect tie: ${f2(cFin.mid.d)} from each in the final picture. Switch between the pills and watch the borders slide. The starting centres already split the map, but unevenly: the blue cell covers ${pc0(cStart.share[0])} of the map, orange ${pc0(cStart.share[1])} and green only ${pc0(cStart.share[2])}. After one round the shares are ${cR2.share.map(pc0).join(', ')}, and at the end ${cFin.share.map(pc0).join(', ')}, three nearly equal territories holding ${cFin.counts.join(', ')} customers. ${CELL_SWITCH} of the ${N} customers ended up in a different cell from the one they started in.`}</p>
        <p>{`With k = 6 the same rule gives six smaller cells (${cK6.share.map(pc0).join(', ')} of the map). Because every border is a straight line, every cell is a convex, straight-edged region; keep that in mind for the step on where k-means breaks, since a convex cell can never wrap around a curved group.`}</p>
      </>
    ),
    stage: at('Cells', <CellsMovie />),
    takeaway: 'Assigning to the nearest centre is the same as asking which straight-edged cell a point lies in.',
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
    stage: at('Inertia', <InertiaMovie />),
    takeaway: 'Inertia = total squared distance to the centres; every round lowers it or leaves it.',
  },
  {
    title: 'Why inertia falls twice per round',
    body: (
      <>
        <p>The previous step said inertia never goes up. There are actually two separate reasons, one for each half of a round, and the stage shows both. Pick a round and watch the sticks: grey sticks run from each customer to its centre before the centres move, coloured sticks to where the centres land.</p>
        <p>{`Moving the centres cannot hurt because the mean is the best possible resting place for a group: no other point has a smaller total squared distance to the members. In round 1 the update takes the inertia from ${f2(HALF[0].afterAssign)} to ${f2(HALF[0].afterUpdate)}, a drop of ${f2(HALF[0].updateDrop)}. Re-assigning cannot hurt either because every customer picks the centre that is closest to it, which can only shorten its stick. The next assignment takes it from ${f2(HALF[0].afterUpdate)} to ${f2(HALF[0].nextAssign)}, another ${f2(HALF[0].assignDrop)}.`}</p>
        <p>{`The staircase on the stage chains those pieces together: A means "after assigning", U means "after moving the centres". Round 4 is a good example: the next assignment has just brought the inertia to ${f2(HALF[3].afterAssign)}, and the update alone takes it down to ${f2(HALF[3].afterUpdate)}. By round ${NIT} both halves change nothing (${f2(HALF[NIT - 1].afterAssign)} before and after), which is exactly the stopping rule: a staircase that can neither step down by assigning nor by moving has reached a local optimum.`}</p>
      </>
    ),
    stage: at('Two halves', <HalfStepMovie />),
    takeaway: 'Both halves of a round, assign and update, can only lower the inertia, so the staircase only goes down.',
  },
  {
    title: 'Where you start matters: k-means++',
    body: (
      <>
        <p>{`k-means only finds a local optimum, so the start matters. We tried ${INIT_STATS.runs} random starts: ${INIT_STATS.randBest} of them reached the best inertia we know, ${f2(BEST_INERTIA)}, and the rest got stuck at ${INIT_STATS.distinct - 1} worse values. The unluckiest ended at inertia ${f2(RUN_BAD.inertia)} with groups of ${badSizes.join(', ')}: two centres started in the same corner, and one centre was left to cover two real groups. It matches the real groups for only ${pct(BAD_PURITY)} of customers, against ${pct(FINAL_PURITY)} for the good run. Switch between the starts on the stage.`}</p>
        <p><b>k-means++</b>{` picks starting centres on purpose: the first at random, each next one chosen with probability proportional to its squared distance from the centres already placed, so far-away customers are likely and nearby ones are not. Over the same ${INIT_STATS.runs} seeds, ${INIT_STATS.ppBest} k-means++ starts reached ${f2(BEST_INERTIA)}, and it needed fewer rounds on average (${f1(INIT_STATS.ppMeanIters)} against ${f1(INIT_STATS.randMeanIters)}). The sample k-means++ run took ${RUN_PP.iters.length} rounds. In practice use k-means++ and also run several starts, keeping the lowest inertia (scikit-learn: `}<code>n_init</code>{`).`}</p>
      </>
    ),
    stage: at('Starts', <InitMovie />),
    takeaway: 'A bad start gives a worse local optimum; k-means++ spreads the starts out.',
  },
  {
    title: 'k-means++: the next centre is drawn by distance squared',
    body: (
      <>
        <p>Last step's fix, k-means++, deserves a close look because the whole trick is one probability. The first centre is a random customer. For each next centre, measure how far every customer is from its nearest chosen centre, square that distance, and draw the next centre with chance proportional to it. A customer sitting right on a centre has a squared distance close to zero and almost no chance; one far from all centres gets a large bar.</p>
        <p>{`Pick the second centre with k-means++ on the stage: the chance that the new centre lands in a real group that has no centre yet is ${pc1(pp2.pNewGroup)}. A plain random pick gives each customer the same ${pc1(1 / N)}, so the chance of landing in an uncovered group is only ${pc1(pp2u.pNewGroup)}, just the share of customers living there. For the third centre the gap widens: ${pc1(pp3.pNewGroup)} against ${pc1(pp3u.pNewGroup)}, because by then two groups are already covered and the squared distance pushes the draw towards the last one.`}</p>
        <p>{`It is still a draw, not a rule: the most likely customer (number ${pp3.maxId}) only has ${pc1(pp3.maxP)}, and the one actually picked (amber ring) had ${pc1(pp3.pChosen)}. That keeps k-means++ from always grabbing the most extreme point, which would waste a centre on an outlier.`}</p>
      </>
    ),
    stage: at('k-means++', <PlusPlusMovie />),
    takeaway: 'k-means++ draws each new centre with chance proportional to its squared distance from the centres already placed.',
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
    stage: at('Choosing k', <ChooseKMovie />),
    takeaway: 'Look for the elbow in inertia and the peak in silhouette, then sanity-check.',
  },
  {
    title: 'The gap statistic: compare against no structure',
    body: (
      <>
        <p>{`The elbow and the silhouette both need a human eye. The gap statistic turns the question into a measurement: how much tighter are our clusters than the clusters k-means finds in data that has no groups at all? We take ${GAP_B} clouds of ${N} points scattered uniformly over the same area, run k-means on each for every k, and average the log of their inertia (dashed line on the stage). The gap at k is that dashed value minus our own (solid line).`}</p>
        <p>{`Our data pulls away from the dashed line as soon as k reaches 3: the gap is ${GAP.gap[2].toFixed(2)} at k = 3 against ${GAP.gap[1].toFixed(2)} at k = 2 and ${GAP.gap[0].toFixed(2)} at k = 1. Beyond 3 the gap only wanders between ${Math.min(...GAP.gap.slice(3)).toFixed(2)} and ${Math.max(...GAP.gap.slice(3)).toFixed(2)}, so the extra clusters add no structure that a random cloud would not also gain. The black whisker on each bar is one spread of the random clouds.`}</p>
        <p>{`Which k to take? The biggest gap is at k = ${GAP.argmax} (${GAP.gap[GAP.argmax - 1].toFixed(2)}), but that is only ${(GAP.gap[GAP.argmax - 1] - GAP.gap[2]).toFixed(2)} above k = 3, less than the whisker. The standard rule takes the smallest k whose gap is within one spread of the next one, here k = ${GAP.pick}: the simpler model, unless a bigger one is clearly better.`}</p>
      </>
    ),
    stage: at('Gap', <GapMovie />),
    takeaway: 'The gap statistic asks how much tighter our clusters are than clusters found in random data, and picks the smallest k that is nearly as good as the next.',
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
    stage: at('Limits', <LimitsMovie />),
    takeaway: 'k-means likes round, similar-size groups without outliers; otherwise reach for another method.',
  },
  {
    title: 'More ways k-means breaks',
    body: (
      <>
        <p>The last step showed crescents, a big group beside a small one, and outliers. Three more failures come from the same root cause: k-means describes every group as a round ball around a mean, with the same spread.</p>
        <ul>
          <li><b>Different spread.</b>{` A tight group of ${fSpread.truth.filter((t) => t === 0).length} beside an equally big loose one. The border sits halfway between the two means, but the tight group ends a short way from its mean while the loose group reaches far on both sides, so the tight cluster swallows the loose group's nearest points: clusters of ${fSpread.sizes.join(' and ')} instead of 24 and 24, ${pc0(fSpread.purity)} match.`}</li>
          <li><b>Stretched groups.</b>{` Two long strips, one above the other. The means are almost at the same left-to-right position, so the best round split is left against right, cutting both strips: ${pc0(fStrip.purity)} match, hardly better than guessing.`}</li>
          <li><b>One group inside another.</b>{` A small ring surrounded by a big ring has the same mean, the centre. Straight borders cannot separate them: ${pc0(fRing.purity)} match.`}</li>
        </ul>
        <p>{`The bottom line on the stage shows what a different recipe does. Single linkage, which follows chains of nearby points, separates the rings perfectly (${pc0(fRing.single)}) but is no help on the strips (${pc0(fStrip.single)}) and does worse on the uneven spread (${pc0(fSpread.single)}), where it cuts off a single stray point. There is no recipe that wins everywhere; the point is to check what shape of cluster you expect before choosing.`}</p>
      </>
    ),
    stage: at('More limits', <FailMovie />),
    takeaway: 'Different spread, stretched groups and nested groups all break the round-ball assumption.',
  },
  {
    title: 'Mini-batch k-means: cheaper steps for big data',
    body: (
      <>
        <p>{`Each full round of k-means measures every customer against every centre. With ${MB_N.toLocaleString()} customers and 3 centres, one round is ${(MB_N * 3).toLocaleString()} distances, and our run needed about ${MB.fullIters.toFixed(0)} rounds: ${Math.round(MB.fullOps).toLocaleString()} distances in all. `}<b>Mini-batch k-means</b>{` takes a small random handful of customers at each step, assigns just those, and nudges each centre towards the handful's customers by a step of 1 ÷ (how many customers that centre has seen so far). A centre is always the running average of what it has met.`}</p>
        <p>{`Pick a batch size on the stage; each dashed trail is a centre walking to its place, and black rings mark where full k-means ended. We ran ${MB_ITERS} steps and averaged over ${MB.seeds} seeds, comparing each against the full run from the same starting centres. Batches of 10 customers cost ${mb(10).ops.toLocaleString()} distances, ${Math.round(mb(10).saving)} times fewer, and ended with inertia ${pc1(mb(10).worse)} above full k-means on average. Batches of 200 cost ${mb(200).ops.toLocaleString()} (${mb(200).saving.toFixed(1)}× fewer) at ${pc1(mb(200).worse)} above. Batches of 1000 cost ${mb(1000).ops.toLocaleString()}, only ${mb(1000).saving.toFixed(1)}× fewer, and the quality is no better.`}</p>
        <p>{`It is not free: the worst seed with batches of 50 ended ${pc0(mb(50).worst)} above the full result because a poor start was never repaired by the small, noisy batches. Mini-batch is the tool for data too big to sweep many times; on small data like our 30 customers there is nothing to save.`}</p>
      </>
    ),
    stage: at('Mini-batch', <MiniBatchMovie />),
    takeaway: 'Mini-batch k-means trades a little inertia for a large cut in distance computations.',
  },
  {
    title: 'Hierarchical clustering: merge the closest, build a tree',
    body: (
      <>
        <p>{`A different recipe needs no k at all. Start with every customer as its own group (${N} groups). Find the two closest groups and merge them. Repeat until one group holds everyone. This bottom-up version is called `}<b>agglomerative</b>{` clustering. Drawing each merge as a join, at a height equal to the distance when it happened, gives a tree called a `}<b>dendrogram</b>{`.`}</p>
        <p>{`Here "distance between groups" is the average distance over all pairs (average linkage). Watch the stage: the first joins are tiny (${avg.slice(0, 3).map((m) => f2(m.h)).join(', ')}) because some customers are nearly identical, the join heights creep up, and the last two joins are far higher (${f2(avg[N - 3].h)} and ${f2(avg[N - 2].h)}). Those tall joins are where distinct groups finally meet. Hierarchical clustering is deterministic: no random start, same tree every time. The price is time and memory that grow with the square of the number of points.`}</p>
      </>
    ),
    stage: at('Hierarchical', <GrowMovie />),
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
    stage: at('Linkage', <LinkageMovie />),
    takeaway: 'Linkage = how to measure group-to-group distance; it changes the shape of the clusters.',
  },
  {
    title: 'Single linkage chains through bridges',
    body: (
      <>
        <p>{`Single linkage joins two groups when their closest members are close, so a thin line of points between two blobs is enough to join them. Here are two blobs of 14 customers with a thin bridge of ${CHAIN.nBridge} points between them and one stray point. Cut each tree into two clusters and compare the pills.`}</p>
        <p>{`Single linkage ends up with clusters of ${chain('single').sizes.join(' and ')}: the last big gap it finds is the stray point, not the empty space between the blobs, so the blobs stay glued together through the bridge. The bridge points are 0.5 apart, as close as neighbours within a blob, so it has no reason to cut there. Complete, average and Ward get the two blobs right (${chain('complete').sizes.join(' and ')}, ${chain('average').sizes.join(' and ')}, ${chain('ward').sizes.join(' and ')} points) because they judge a join by all the members, not just the closest pair, and a bridge point is far from the other blob's other members.`}</p>
        <p>{`On the bars: the last two joins of single linkage are ${chain('single').heights[4].toFixed(2)} and ${chain('single').heights[5].toFixed(2)}, and its cleanest gap belongs to the stray. For Ward the last join is ${chain('ward').heights[5].toFixed(2)}, ${chain('ward').lastGap.toFixed(1)} above the one before: an unmistakable two-blob signal. The price of single linkage's chaining is also its strength, since on clean data (no bridge, no stray) it separates the two blobs with ${pc0(chain('single').cleanPurity)}, and on the rings of the previous step it was the only recipe that worked.`}</p>
      </>
    ),
    stage: at('Chaining', <ChainMovie />),
    takeaway: 'Single linkage follows chains of close points, so a thin bridge or stray noise can glue or isolate the wrong things.',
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
    stage: at('Cut the tree', <CutMovie />),
    takeaway: 'Cut the dendrogram where the longest gap is; the cut height decides k.',
  },
  {
    title: 'The cut height decides the count: reading the staircase',
    body: (
      <>
        <p>{`Slide a horizontal line up a dendrogram and the number of clusters falls by one every time the line passes a join. Plotted against the cut height that is a staircase from ${N} clusters down to 1, and the stage sweeps the cut upward for you. The width of each step is the stretch of heights over which that cluster count survives. A wide step means the clusters are far apart relative to how tight they are; a narrow one means the count changes with a tiny nudge.`}</p>
        <p>{`For average linkage, 3 clusters survive over a stretch of ${cs('average').life[1].life.toFixed(2)} in height, from ${cs('average').life[1].lo.toFixed(2)} to ${cs('average').life[1].hi.toFixed(2)}, ${cs('average').ratio.toFixed(1)} times the next longest stretch. For complete linkage the three-cluster step is ${cs('complete').life[1].life.toFixed(2)} long (${cs('complete').ratio.toFixed(1)} times the next), and for Ward ${cs('ward').life[1].life.toFixed(2)} (${cs('ward').ratio.toFixed(1)} times). Heights are on different scales for each linkage, so compare ratios, not raw widths.`}</p>
        <p>{`Single linkage is the odd one: its longest stretch is k = ${cs('single').best} (${cs('single').life[0].life.toFixed(2)}), and the three-cluster step is only ${cs('single').life[1].life.toFixed(3)} wide. Its tree offers no clear place to cut for three groups, matching the chaining you saw on the bridge. A longest step is a hint, not a proof: confirm that the clusters it gives mean something.`}</p>
      </>
    ),
    stage: at('Cut staircase', <CutStepMovie />),
    takeaway: 'The best cut sits on the widest step of the clusters-versus-height staircase.',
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
    stage: at('New customer', <ClusterStoryMovie phase={5} />),
    takeaway: 'A new point joins the nearest centre; choose k-means for speed, hierarchical for structure.',
  },
];

export default function LcKmeansHierarchicalClustering({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
