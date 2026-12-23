import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DbscanStoryMovie, HierMovie, KDistMovie, MrdMovie, ParamMovie, VaryMovie } from '../three/learn/DbscanStory';
import { CmpMovie, CostMovie, CountMovie, DensMovie, McsMovie, MstMovie, OrderMovie, ReachMovie, ScaleMovie, SplitMovie, StabMovie, SweepMovie } from '../three/learn/DbscanMovies';
import {
  CMP, COST, DENS, DIMDATA, MCS_RES, MCS_SET, MST, PROFILE, REACH, REAL_AMBIGUOUS, SCALE, SPLITS, SPLIT_ONES, SPLIT_REAL, SWEEP, TOY_MID_NEIGH, TOY_MID_CORE_NEIGH,
} from '../three/learn/dbscanExtraData';
import {
  CLUSTER_SIZES, COMPLEXITY, DB, ELBOW_DB, EPS, EPS_NAME, EPS_SET, EPS_WINDOW, EX_COUNT, GRID_RES, GROUP_SIZES, HDB_MCS, HM, HM_MATCH, HV, HV_GOODLOST,
  HV_MATCH, HV_SIZES, HV_STRAY, KD_ABOVE, KD_AT_EPS, KD_MAIN, KM_CRESCENT_SPLIT, KM_MATCH, KM_SIZES, MINPTS, MP_SET, N, N_NOISE_TRUE, QUERY_INFO, VP, VT, V_BEST, V_DB,
  V_CORE_BY_GROUP, V_EPS, V_PAIR, V_SIZES, WAVE_COUNT, WAVE_SIZES,
} from '../three/learn/dbscanStoryData';

const f2 = (v: number) => v.toFixed(2);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const fmt = (v: number) => v.toLocaleString('en-US');
const FLOW = ['Definition', 'Points', 'Crowded map', 'k-means fails', 'eps and minPts', 'Counts', 'Core, border, noise', 'One-way reach', 'Growth', 'Clusters', 'Scan order', 'Two knobs', 'eps sweep', 'Units', 'Choosing eps', 'Varying density', 'Core distance', 'Tree', 'Splits', 'Hierarchy', 'Stability', 'Min size', 'Versus k-means', 'New ping', 'Cost', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="DBSCAN flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const G = (a: number, b: number) => GRID_RES[a][b];
const [small, good, big] = [G(0, 1), G(1, 1), G(2, 1)];
const mp3 = G(1, 0), mp12 = G(1, 2);
const nStrayV = VT.filter((v) => v < 0).length;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const coreTight = mean(V_CORE_BY_GROUP.slice(0, 2)), coreSparse = V_CORE_BY_GROUP[2];
const bigRatio = Math.max(...HV.core) / Math.min(...HV.core);
const wave0 = WAVE_SIZES(0);
const firstWaves = wave0.slice(0, 4).join(', ');
const [pair1, pair2] = V_PAIR;
const Q = QUERY_INFO;

const [dm3, dm5, dm12] = DENS;
const S5 = SWEEP[1], S3 = SWEEP[0], S12 = SWEEP[2];
const [mRaw, mMr] = [MST.raw, MST.mr];
const [, scRaw, scRawBest, scZ] = SCALE.modes;
const cmpM = CMP[0], cmpR = CMP[1], cmpB = CMP[2];
const mcsV = MCS_RES[0], mcsC = MCS_RES[1];
const C0 = COST[0], C4 = COST[COST.length - 1];
const [D2, D10, , D200] = DIMDATA;
const hSplit = (m: number) => SPLIT_REAL(m);
const sp1 = PROFILE[1], sp2 = PROFILE[2];
const ambig = REAL_AMBIGUOUS[1];

const STEPS: LessonStep[] = [
  {
    title: 'What DBSCAN is: clusters as crowded regions',
    body: (
      <>
        <p className="lsn-definition"><b>Density-based clustering</b> treats a cluster as a crowded region of the map and everything in a sparse region as <b>noise</b>. <b>DBSCAN</b> is the classic version: you never say how many clusters you want, clusters can have any shape, and the stray points are left unlabelled instead of being forced into a group.</p>
        <p><b>In plain words:</b> look at a night-time satellite picture. Cities are clusters of lights, and a lone farmhouse is not part of any city. DBSCAN finds the cities and leaves the farmhouses alone.</p>
        <p>{`Our data: ${N} GPS pings from delivery bikes, each described by two numbers, how far east and how far north of the depot it was, in kilometres. Nobody tells the algorithm which ping belongs to which road. Behind the scenes the pings were drawn along two curved roads (${GROUP_SIZES[0]} and ${GROUP_SIZES[1]} pings), around one market square (${GROUP_SIZES[2]} pings), plus ${N_NOISE_TRUE} stray pings scattered about. We keep that secret from the algorithms only so we can score them at the end.`}</p>
      </>
    ),
    stage: at(0, <DbscanStoryMovie phase={0} />),
    takeaway: 'Clusters = crowded regions; sparse points = noise; no k needed.',
  },
  {
    title: 'The pings become points on a map',
    body: (
      <>
        <p>Each ping becomes a point: kilometres east along the bottom, kilometres north up the side. All grey, because no group has been named yet.</p>
        <p>A person sees this at once: two curved bands that hug each other, a round crowd below them, and a handful of lonely dots. The two bands are the tricky part. They are not round, and they curl around each other, so one band's centre lies nowhere near its own pings. Any method that thinks in terms of centres is about to struggle.</p>
        <p>Distances will decide everything here, so if the two features were on very different scales we would standardise them first, exactly as in the k-means chapter. Both are kilometres here, so they already share a ruler.</p>
      </>
    ),
    stage: at(1, <DbscanStoryMovie phase={1} />),
    takeaway: 'Same data, no labels: a person sees crowds and strays, the method needs a recipe.',
  },
  {
    title: 'Crowded regions as a map',
    body: (
      <>
        <p>{`The idea of a crowded region can be drawn. Pick any spot on the map, draw a circle of radius ε = ${EPS} km around it and count the pings inside. Do that for every spot and colour the result: the darker the blue, the more pings fit in the circle there. Spots where the count reaches minPts form the crowded region.`}</p>
        <p>{`With minPts = ${MINPTS} the crowded region covers ${f2(dm5.area)} km² of the 25 km² map, and ${dm5.nIn} of the ${N} pings sit inside it. None of the ${N_NOISE_TRUE} strays do. Lower the bar to ${MP_SET[0]} and the region swells to ${f2(dm3.area)} km² and ${dm3.nIn} pings; raise it to ${MP_SET[2]} and only ${f2(dm12.area)} km² survives, with ${dm12.nIn} pings in it. The roads and the square are never in danger of being cut away completely; the bar only decides how far each crowd reaches into its thin edges.`}</p>
        <p>The blue pings are exactly what the next steps will call core pings. A ping is core when the spot it stands on is in the crowded region. DBSCAN never builds this map explicitly; it is just a way to see what its two settings mean.</p>
      </>
    ),
    stage: at(2, <DensMovie />),
    takeaway: 'A crowd is where an eps circle holds at least minPts pings; the blue region is the set of core pings.',
  },
  {
    title: 'Why k-means fails on this shape',
    body: (
      <>
        <p>{`Try the tool you already know. k-means with k = 3 (best of 25 starts) produces clusters of ${KM_SIZES.join(', ')} pings. Scored against the secret groups it matches only ${pct(KM_MATCH)}. The reason is built into the method: a k-means cluster is everything nearer to its centre than to any other centre, which is always a convex, roughly round cell.`}</p>
        <p>{`So it cuts straight across the crescents: the best single cluster holds only ${pct(KM_CRESCENT_SPLIT[0])} of the first road and ${pct(KM_CRESCENT_SPLIT[1])} of the second. It also had to give every one of the ${N_NOISE_TRUE} stray pings to some cluster, which drags the centres away from where the crowds really are. And we had to tell it k = 3 in advance.`}</p>
        <p>What we want instead is a rule that says a cluster is wherever pings are packed close together, however that region bends.</p>
      </>
    ),
    stage: at(3, <DbscanStoryMovie phase={2} />),
    takeaway: 'k-means draws round cells around centres; bent clusters and strays break it.',
  },
  {
    title: 'The eps circle and minPts: what "crowded" means',
    body: (
      <>
        <p>DBSCAN needs two settings and nothing else.</p>
        <ul>
          <li><b>eps (ε):</b> the radius of a circle drawn around a ping. Everything inside is its <b>ε-neighbourhood</b>.</li>
          <li><b>minPts:</b> how many pings the circle must hold for the spot to count as crowded. The ping itself counts.</li>
        </ul>
        <p>{`We use ε = ${EPS} km and minPts = ${MINPTS}. Watch three examples on the stage. The first circle, on the market square, holds ${EX_COUNT[0]} pings, which is at least ${MINPTS}: crowded. The second sits at the thin edge of a crowd and holds only ${EX_COUNT[1]}: not crowded by itself, but a crowded ping (drawn in blue) lies inside its circle. The third is a stray with ${EX_COUNT[2]} in its circle and no crowded ping nearby.`}</p>
        <p>Both settings are in plain units you can reason about: ε is a distance on the map, minPts is a head count.</p>
      </>
    ),
    stage: at(4, <DbscanStoryMovie phase={3} />),
    takeaway: 'eps = radius of the circle, minPts = pings needed inside it.',
  },
  {
    title: 'Counting neighbours against minPts',
    body: (
      <>
        <p>{`Each ping gets one number: how many pings, itself included, lie inside its circle. The bars on the stage sort all ${N} pings by that number while the map fills in ping by ping, from west to east. The red line is minPts; everything on its right is core by count.`}</p>
        <p>{`At ε = ${EPS_SET[0]} km the circles are tiny: the counts bunch up at 1 to 3, none reaches 11, and only ${GRID_RES[0][1].nCore} of ${N} pings clear minPts = ${MINPTS}. At ε = ${EPS_SET[1]} km most pings hold 5 to 9 neighbours, the dense square and the bends hold 14 to 28, a few lonely ones hold 1 to 3, and ${GRID_RES[1][1].nCore} pings are core. At ε = ${EPS_SET[2]} km almost nobody is lonely, ${GRID_RES[2][1].nCore} pings are core, and the bars say the circle has grown larger than the gaps between the crowds.`}</p>
        <p>{`Change minPts and the red line moves, not the bars. With ε = ${EPS_SET[1]} the line at ${MP_SET[0]} gives ${GRID_RES[1][0].nCore} core pings, at ${MP_SET[1]} gives ${GRID_RES[1][1].nCore}, and at ${MP_SET[2]} gives ${GRID_RES[1][2].nCore}. The histogram is the evidence behind the colouring: the pings stranded on its left are the ones the next step will call border or noise.`}</p>
      </>
    ),
    stage: at(5, <CountMovie />),
    takeaway: 'eps sets the counts, minPts draws the line; a clear valley in the counts means the settings separate crowds from strays.',
  },
  {
    title: 'Core, border and noise',
    body: (
      <>
        <p>Putting those two settings together gives every ping one of three roles:</p>
        <ul>
          <li><b>Core</b> (blue): its circle holds at least minPts pings. It is inside a crowd.</li>
          <li><b>Border</b> (amber): its own circle is too empty, but it lies within ε of a core ping. It is on the edge of a crowd.</li>
          <li><b>Noise</b> (red): neither. It belongs to no crowd.</li>
        </ul>
        <p>{`The classification sweeps across the map on the stage. The totals: ${DB.nCore} core, ${DB.nBorder} border and ${DB.nNoise} noise, adding up to ${N}. Almost everything is core, because crowds are mostly made of crowded pings; the border pings are the few at the edges of the crowds, and the ${DB.nNoise} noise pings include all ${DB.strayCaught} strays plus ${DB.goodLost} ordinary road pings that sit too far from any crowded ping.`}</p>
        <p>Only core pings can pass membership on to their neighbours. A border ping can be adopted into a cluster but it cannot recruit others. That asymmetry is what stops clusters from leaking out through a single loosely attached point.</p>
      </>
    ),
    stage: at(6, <DbscanStoryMovie phase={4} />),
    takeaway: 'Core = crowded, border = near a core, noise = neither.',
  },
  {
    title: 'Reach is one-way, connection is two-way',
    body: (
      <>
        <p>{`Two small ideas make the growth rule precise. A ping B is <b>directly density-reachable</b> from A if B is inside A's circle and A is a core ping. Look at the first view on the stage. The blue core ping's circle holds ${REACH.reachedFromOwner} pings, including the amber border ping, so it reaches it. The border ping's own circle holds only ${REACH.countBorder} pings, fewer than the ${MINPTS} needed, so it cannot reach anyone onwards. The relation runs from core to border and never back.`}</p>
        <p>{`Because of that, two pings can be in the same cluster without either reaching the other. They are <b>density-connected</b> when some core ping reaches both through a chain. The second view picks the two border pings of one cluster that are farthest apart along the cluster: ${REACH.hops} core-to-core steps link them, so they are connected through ${REACH.hops + 1} core pings, even though neither is core and neither reaches the other.`}</p>
        <p>A cluster, in DBSCAN's definition, is a maximal set of density-connected pings. That is all the waves in the next step are doing.</p>
      </>
    ),
    stage: at(7, <ReachMovie />),
    takeaway: 'Core pings reach border pings, never the reverse; a cluster is everything density-connected through core chains.',
  },
  {
    title: 'Growing a cluster, wave by wave',
    body: (
      <>
        <p>{`Now the clusters themselves. Take any core ping that has no cluster yet and start a new one. Add every ping in its circle. For each of those that is also core, add everything in their circles, and keep going. Border pings are added but do not spread further. This is a breadth-first search, and "reachable through a chain of crowded steps" is called being <b>density-reachable</b>.`}</p>
        <p>{`On the stage the first road is grown from its first core ping. Wave 0 is the start. The waves then add ${firstWaves} pings, and so on, for ${WAVE_COUNT[0]} waves in total, until a wave finds nothing new. The finished cluster holds ${CLUSTER_SIZES[0]} pings. Notice how the colour travels along the bend of the crescent: the cluster can be any shape, because growth follows the pings rather than a centre.`}</p>
      </>
    ),
    stage: at(8, <DbscanStoryMovie phase={5} />),
    takeaway: 'Start at a core ping, keep adding what its crowded neighbours reach, stop when nothing is new.',
  },
  {
    title: 'The finished clusters, with noise left alone',
    body: (
      <>
        <p>{`Repeat for every core ping not yet claimed. The second road takes ${WAVE_COUNT[1]} waves and the market square only ${WAVE_COUNT[2]}, because it is compact. The result: ${DB.k} clusters of ${CLUSTER_SIZES.join(', ')} pings, and ${DB.nNoise} pings called noise (the grey rings).`}</p>
        <p>{`Scored against the secret groups, ${pct(DB.match)} of the road and square pings land with the right cluster, against ${pct(KM_MATCH)} for k-means. All ${DB.strayCaught} of the ${N_NOISE_TRUE} strays were flagged as noise. The ${DB.goodLost} ordinary pings that are also called noise are the honest cost: they are real road pings that sit too far from any crowded ping for this ε.`}</p>
        <p>We never said "three". The number of clusters came out of the data.</p>
      </>
    ),
    stage: at(9, <DbscanStoryMovie phase={6} />),
    takeaway: 'Result: bent clusters found, strays flagged as noise, k never chosen.',
  },
  {
    title: 'When a border ping has two possible homes',
    body: (
      <>
        <p>{`DBSCAN is deterministic about core pings but not about border pings that touch two clusters. A tiny toy shows why: two groups of six pings on a line and one ping exactly between them. Its circle (ε = 0.5 km, minPts 4) holds only ${TOY_MID_NEIGH} pings, so it is not core, yet ${TOY_MID_CORE_NEIGH} core pings, one from each group, lie inside. It is a border ping of both.`}</p>
        <p>Run the scan twice. If the left group is processed first, it grows, finds the middle ping and takes it. When the right group is processed, the ping is already labelled. Reverse the order and the right group takes it. The cores and the cluster shapes are identical in both runs; only the one border ping changes sides.</p>
        <p>{`On our real pings this almost never matters. With the lesson's settings no border ping touches two clusters (${REAL_AMBIGUOUS[0].ambiguous} of ${REAL_AMBIGUOUS[0].nBorder}). It starts to happen when ε is cramped: at ε = ${ambig.eps} km, ${ambig.ambiguous} of the ${ambig.nBorder} border pings sit between clusters. Core and noise labels never depend on order, only these shared border pings do.`}</p>
      </>
    ),
    stage: at(10, <OrderMovie />),
    takeaway: 'Core and noise labels are order-free; a border ping touching two clusters goes to whichever is scanned first.',
  },
  {
    title: 'The two knobs and how touchy they are',
    body: (
      <>
        <p>Switch settings on the stage; the table at the left lists the clusters and noise for every pair.</p>
        <ul>
          <li><b>{`ε = ${EPS_SET[0]} (${EPS_NAME[0]}):`}</b>{` with minPts ${MINPTS} just ${small.k} cluster and ${small.nNoise} of ${N} pings are called noise. Almost nobody is crowded enough. Match: ${pct(small.match)}.`}</li>
          <li><b>{`ε = ${EPS_SET[1]} (${EPS_NAME[1]}):`}</b>{` ${good.k} clusters, ${good.nNoise} noise, match ${pct(good.match)}.`}</li>
          <li><b>{`ε = ${EPS_SET[2]} (${EPS_NAME[2]}):`}</b>{` every circle is huge, the crowds touch, and everything chains into ${big.k} cluster with ${big.nNoise} noise. Match: ${pct(big.match)}.`}</li>
        </ul>
        <p>{`minPts matters too. At ε = ${EPS_SET[1]}, minPts = ${MP_SET[0]} gives ${mp3.k} clusters and ${mp3.nNoise} noise (match ${pct(mp3.match)}): a low bar lets small bunches of strays qualify. minPts = ${MP_SET[2]} gives ${mp12.k} cluster and ${mp12.nNoise} noise: almost nothing is crowded enough. A common starting rule is minPts of at least the number of features plus one, and larger for noisy data; for 2-D data, 4 or 5 is typical.`}</p>
        <p>{`The good window for ε is narrow here. Sweeping ε in steps of 0.01 km, the best result is reached only from ${EPS_WINDOW.lo} to ${EPS_WINDOW.hi} km (${EPS_WINDOW.count} of the values tried); a bit lower the roads break apart, a bit higher they merge with the square. Scale features first when units differ.`}</p>
      </>
    ),
    stage: at(11, <ParamMovie />),
    takeaway: 'Too small an eps gives noise, too large gives one blob; minPts sets how strict "crowded" is.',
  },
  {
    title: 'Sweeping eps from small to large',
    body: (
      <>
        <p>{`Slide through every ε from 0.05 to 1.20 km in steps of 0.01 and watch the map and the curves move together. At the start every circle is tiny: most pings are noise, a few islands form, and the cluster count is high (up to ${S5.maxK} clusters at minPts ${MINPTS}). Slowly the noise share falls, the islands join into the three real groups and the match reaches ${pct(S5.bestMatch)}. Then the roads touch the square and the clusters merge.`}</p>
        <p>{`The amber bar marks where the three-cluster answer is best: ${f2(S5.lo)} to ${f2(S5.hi)} km, ${S5.count} of the 116 values tried, at minPts ${MINPTS}. With minPts ${MP_SET[0]} the best match reaches ${pct(S3.bestMatch)}, in a window of ${f2(S3.lo)} to ${f2(S3.hi)} km. With minPts ${MP_SET[2]} the window collapses to ${S12.count} values (${f2(S12.lo)} to ${f2(S12.hi)} km) and the best match is ${pct(S12.bestMatch)}: a strict bar leaves little room.`}</p>
        <p>The shape to remember is a hill. Too small a value shatters, too large a value glues, and a plateau in between is where you want to sit. Scrub the slider to see exactly where each break happens.</p>
      </>
    ),
    stage: at(12, <SweepMovie />),
    takeaway: 'Cluster count and noise move with eps in three phases: shatter, plateau, merge; minPts narrows or widens the plateau.',
  },
  {
    title: 'Units: eps is one number for every axis',
    body: (
      <>
        <p>{`A circle only makes sense if both axes share a ruler. Take the same ${N} pings but record north in metres instead of kilometres. East stays in km. Every ping is the same place on the ground, yet at ε = ${EPS} the neighbourhood is now ${EPS} km wide east-west and only ${(EPS / 1000).toExponential(1)} km tall north-south: a flat sliver. The result is ${scRaw.k} clusters and ${scRaw.noise} of ${N} pings called noise, a match of ${pct(scRaw.match)}.`}</p>
        <p>{`Searching every ε in a fine geometric grid from 0.02 up to about 7 000 does not rescue it: the best value, ${Math.round(scRawBest.eps)}, gives ${scRawBest.k} clusters with ${scRawBest.noise} noise and a match of ${pct(scRawBest.match)}. It must be huge because north now spreads over ${Math.round(SCALE.sy * 1000)} units while east spreads over ${f2(SCALE.sx)}, so north dominates every distance.`}</p>
        <p>{`The fix is the one from the k-means chapter: standardise. Divide each axis by its own spread (${f2(SCALE.sx)} km east, ${f2(SCALE.sy)} km north). The neighbourhood on the map is then nearly round again (${f2(scZ.ax)} by ${f2(scZ.ay)} km), and at ε = ${f2(scZ.eps)} in standardised units DBSCAN matches ${pct(scZ.match)} of the pings with ${scZ.noise} noise. Mixed units, such as price and distance, are the most common way a first DBSCAN run goes wrong.`}</p>
      </>
    ),
    stage: at(13, <ScaleMovie />),
    takeaway: 'Put every feature on a comparable scale first; otherwise eps only listens to the largest axis.',
  },
  {
    title: 'Choosing eps with the k-distance plot',
    body: (
      <>
        <p>{`Guessing ε is no fun. A good starting point comes from the data: for every ping, measure the distance to its ${MINPTS}th nearest ping (it counts itself as the first, so that is the same circle size minPts uses). Sort those distances and plot them. Pings in crowds have small values, so the left of the curve is flat; strays have large values, so the right end shoots up.`}</p>
        <p>{`The elbow, where the curve turns upward, marks the distance at which pings stop being crowded. We find it as the point farthest from the straight line joining the two ends of the curve. With minPts ${MINPTS} it is at ${f2(KD_MAIN.elbow)} km, and ${KD_ABOVE(MINPTS)} of ${N} pings lie above it. Running DBSCAN at exactly that value gives ${ELBOW_DB.k} clusters and a match of ${pct(ELBOW_DB.match)}, so the elbow is a good place to start looking, but it is not the final answer: we used ε = ${EPS} km, slightly above it, which is inside the good window found earlier. Look at the plot, then try a few values around it.`}</p>
        <p>{`The same pings under a different minPts shift the curve: try the pills. Larger minPts pushes the whole curve up, so the elbow moves to a larger ε. The rule of thumb is to settle minPts first and then read ε off the plot. At ε = ${EPS}, ${KD_AT_EPS} of ${N} pings are within it, which matches the ${DB.nCore} core pings counted earlier.`}</p>
      </>
    ),
    stage: at(14, <KDistMovie />),
    takeaway: 'Sort each ping\'s distance to its k-th neighbour; the elbow is a good eps to try first.',
  },
  {
    title: 'The failure case: crowds of different density',
    body: (
      <>
        <p>{`DBSCAN uses one ε for the whole map, and that is its weak spot. A second dataset: two very tight groups of ${V_SIZES[0]} pings sitting close side by side, and one spread-out group of ${V_SIZES[2]} pings, plus ${nStrayV} strays (${VP.length} pings in all).`}</p>
        <ul>
          <li>{`ε = ${V_EPS[0]}: ${V_DB[0].k} clusters, ${V_DB[0].nNoise} noise. The tight groups stay apart, but the spread-out group is mostly shredded into noise and fragments. Match ${pct(V_DB[0].match)}.`}</li>
          <li>{`ε = ${V_EPS[1]}: ${V_DB[1].k} clusters, ${V_DB[1].nNoise} noise. Now most of the spread-out group is found (in two pieces), but the two tight groups have merged into one. Match ${pct(V_DB[1].match)}.`}</li>
          <li>{`ε = ${V_EPS[2]}: ${V_DB[2].k} clusters, ${V_DB[2].nNoise} noise. The two tight groups are one cluster, the spread-out group is one cluster, and two strays are swallowed by it. Match ${pct(V_DB[2].match)}.`}</li>
        </ul>
        <p>{`We swept every ε from 0.05 to 1.20 in steps of 0.01 (minPts ${MINPTS}). The best single value is ${V_BEST.eps} km with a match of only ${pct(V_BEST.match)}, and it gives ${V_BEST.k} clusters, not 3. No single radius is right for both densities. The next steps fix this.`}</p>
      </>
    ),
    stage: at(15, <VaryMovie />),
    takeaway: 'One eps cannot suit tight and spread-out crowds at once.',
  },
  {
    title: 'HDBSCAN part 1: core distance and mutual reachability',
    body: (
      <>
        <p>{`HDBSCAN (the H is for hierarchical) removes ε. Its first idea is to give every ping its own density scale, the <b>core distance</b>: the distance to its ${MINPTS}th nearest ping, counting itself. On our second dataset the pings in the tight groups have an average core distance of ${f2(coreTight)} km; in the spread-out group it is ${f2(coreSparse)} km, and the extremes differ by a factor of ${Math.round(bigRatio)}.`}</p>
        <p>{`The second idea is the <b>mutual reachability distance</b> between two pings a and b: the largest of three numbers, their ordinary distance and the two core distances.`}</p>
        <Tex block>{String.raw`d_{\text{mreach}}(a,b)=\max\{\,\text{core}(a),\ \text{core}(b),\ d(a,b)\,\}`}</Tex>
        <p>{`Inside a tight group the ordinary distance wins: the green pair on the stage is ${f2(pair1.d)} km apart and its mutual reachability is ${f2(pair1.mr)}. In the spread-out group two pings only ${f2(pair2.d)} km apart get a mutual reachability of ${f2(pair2.mr)}, because their core distances (${f2(pair2.ca)} and ${f2(pair2.cb)}) are larger. In effect, thin regions are stretched so a lone ping cannot pretend to be close to a neighbour, while tight groups keep their true distances.`}</p>
      </>
    ),
    stage: at(16, <MrdMovie />),
    takeaway: 'Each ping gets a core distance; mutual reachability is the largest of three numbers.',
  },
  {
    title: 'HDBSCAN part 2: the minimum spanning tree',
    body: (
      <>
        <p>{`Treat every pair of pings as a possible link weighted by mutual reachability, and keep the lightest set of links that still connects all ${VP.length} pings. That is a <b>minimum spanning tree</b>, ${HV.edges.length} links in all. Prim's algorithm grows it: start at one ping and always add the lightest link that leaves the tree built so far. The stage replays that walk.`}</p>
        <p>{`On plain distance (first view) the median link is ${f2(mRaw.median)} km, and the longest three are ${mRaw.top.map(f2).join(', ')} km. On mutual reachability (second view) the median is ${f2(mMr.median)} km and the longest three are ${mMr.top.map(f2).join(', ')} km, because thin areas are stretched. In both trees only ${mMr.nCross} link joins two different real groups, and it weighs ${f2(mMr.crossMin)} km, about ${(mMr.crossMin / mMr.withinMedian).toFixed(1)} times the median link inside a group (${f2(mMr.withinMedian)} km). The ${nStrayV} strays attach through ${mMr.nStray} links, the longest ${f2(mMr.strayMax)} km. The tree already contains the whole clustering: cut the heaviest links and the groups fall apart.`}</p>
      </>
    ),
    stage: at(17, <MstMovie />),
    takeaway: 'The lightest connecting tree on mutual reachability has long links exactly where one crowd ends and another starts.',
  },
  {
    title: 'HDBSCAN part 3: which splits count',
    body: (
      <>
        <p>{`Delete the tree's links from heaviest to lightest and the pings fall into groups. That sequence is ${SPLITS.length} splits. Most of them are boring: ${SPLIT_ONES} of ${SPLITS.length} just peel one ping off a big group (bar height 1 on the stage). A real cluster split needs both pieces to be big.`}</p>
        <p>{`That is what the minimum cluster size decides. At ${MCS_SET[1]}, only ${hSplit(MCS_SET[1])} of the ${SPLITS.length} splits leave both sides with ${MCS_SET[1]} pings or more, giving a condensed tree of ${1 + 2 * hSplit(MCS_SET[1])} clusters. At ${MCS_SET[0]}, ${hSplit(MCS_SET[0])} do; at ${MCS_SET[3]}, only ${hSplit(MCS_SET[3])}; at ${MCS_SET[4]}, ${hSplit(MCS_SET[4])}. Pings that peel off a cluster are not forgotten: they are recorded as leaving that cluster at that scale, and a ping that never joins any surviving cluster ends as noise.`}</p>
      </>
    ),
    stage: at(18, <SplitMovie />),
    takeaway: 'A split counts only if both pieces keep the minimum cluster size; the rest is peeling, not splitting.',
  },
  {
    title: 'HDBSCAN part 4: the condensed tree and the winners',
    body: (
      <>
        <p>{`Lower the scale from large to small and the pings divide into groups of groups. The stage walks through four views: the tree of links, the condensed hierarchy (minimum cluster size ${HDB_MCS}), the clusters it keeps, and for comparison the best single-ε DBSCAN. The condensed tree here has ${HV.cl.length} clusters: the whole set, one split at the largest gap into ${HV.cl[2].size} and ${HV.cl[1].size} pings, and then the bigger side splitting into two groups of ${HV.cl[3].size} and ${HV.cl[4].size}.`}</p>
        <p>{`Result: ${HV.k} clusters of ${HV_SIZES.join(', ')} pings, a match of ${pct(HV_MATCH)} against ${pct(V_BEST.match)} for the best DBSCAN. ${HV_STRAY} of the ${nStrayV} strays were flagged as noise, with ${HV_GOODLOST} real pings lost. Back on the crescents data the same code (minimum cluster size 10) finds ${HM.k} clusters with a match of ${pct(HM_MATCH)} and ${HM.nNoise} noise, without being told ε.`}</p>
        <p><b>What is simplified here.</b> This is a faithful but small implementation: minimum samples is set equal to minPts, the tree is built by a plain O(n²) algorithm instead of the fast spatial version, and we have no outlier scores, no soft cluster probabilities, and no ε floor option. Production libraries add all of those, but the pipeline above is the same.</p>
      </>
    ),
    stage: at(19, <HierMovie />),
    takeaway: 'Condensed tree: only splits with two big sides remain; the final clusters are chosen from it.',
  },
  {
    title: 'HDBSCAN part 5: stability picks the clusters',
    body: (
      <>
        <p>{`Which clusters of the condensed tree do we keep? Give each one a stability score: for every ping, how long it stays in the cluster, measured on the scale 1 / distance; add them up. That is the area under the "pings still together" curve on the stage: tall means many pings, wide means they stay together down to a tight scale.`}</p>
        <p>{`Pick cluster 1, the group that later splits in two. Its own area is ${sp1.stab.toFixed(0)}. Its two children together reach ${sp1.childSum.toFixed(0)}, far more, so the children replace it: the two tight groups stay separate. Cluster 2, the spread-out group, has no children and an area of ${sp2.stab.toFixed(0)}, so it is kept. The rule is local and simple: a cluster is replaced by its descendants only if they add up to more stability than it has.`}</p>
        <p>Notice what this does that a single ε cannot. The tight groups are kept at a scale where the spread-out group would already be shredded, and the spread-out group is kept at the larger scale where it holds together, all from one run.</p>
      </>
    ),
    stage: at(20, <StabMovie />),
    takeaway: 'Stability is an area; a cluster survives unless its children together are more stable.',
  },
  {
    title: 'The minimum cluster size knob',
    body: (
      <>
        <p>{`HDBSCAN's main setting is the minimum cluster size: the smallest group you are willing to call a cluster. On the varying-density pings it barely matters across a wide range: sizes ${MCS_SET[0]}, ${MCS_SET[1]} and ${MCS_SET[2]} all give ${mcsV[0].k} clusters and ${mcsV[0].noise} noise (match ${pct(mcsV[0].match)}), even though the condensed tree has ${mcsV[0].nCond} clusters at ${MCS_SET[0]} and only ${mcsV[1].nCond} at ${MCS_SET[1]}. Small values add detail to the tree but the winners are the same.`}</p>
        <p>{`It matters when it crosses a real group size. The tight groups hold ${HV.cl[3].size} pings each. At ${MCS_SET[3]} they are too small to count on their own, so they are absorbed into one cluster: ${mcsV[3].k} clusters, match ${pct(mcsV[3].match)}. At ${MCS_SET[4]} even the biggest side is too small to split and nothing survives: ${mcsV[4].k} clusters and every ping noise. The crescents data tells the same story: ${mcsC[0].k} clusters for sizes ${MCS_SET[0]} to ${MCS_SET[2]}, then ${mcsC[3].k} at ${MCS_SET[3]} and ${mcsC[4].k} at ${MCS_SET[4]}.`}</p>
        <p>Choose it as a business number: the smallest group of pings that would be worth acting on, such as a depot, a market or a road. That is far easier to reason about than a radius.</p>
      </>
    ),
    stage: at(21, <McsMovie />),
    takeaway: 'Anything between tiny and the smallest real group gives the same answer; above that, real groups vanish.',
  },
  {
    title: 'Against k-means on moons, rings and blobs',
    body: (
      <>
        <p>{`Three fresh datasets, each with a few strays: two interlocking moons (${cmpM.n} pings), two concentric rings (${cmpR.n}) and three round blobs (${cmpB.n}). k-means gets the true k. DBSCAN gets ε from the elbow of its k-distance plot (minPts ${MINPTS}), no hand tuning. HDBSCAN gets minimum size 10.`}</p>
        <p>{`On the moons, k-means matches ${pct(cmpM.km.match)}, DBSCAN ${pct(cmpM.db.match)} and HDBSCAN ${pct(cmpM.hd.match)}. On the rings, k-means manages ${pct(cmpR.km.match)}, about half the pings, because the inner ring has no separate centre; DBSCAN ${pct(cmpR.db.match)} and HDBSCAN ${pct(cmpR.hd.match)}. On the blobs, k-means is perfect (${pct(cmpB.km.match)}), DBSCAN ${pct(cmpB.db.match)} and HDBSCAN ${pct(cmpB.hd.match)}.`}</p>
        <p>So the honest summary is not that density methods always win. For round, similar-sized groups, k-means is fast, simple and just as accurate. When groups bend, nest or come with strays, the density methods are the right tool; and when density varies, HDBSCAN is the safer one.</p>
      </>
    ),
    stage: at(22, <CmpMovie />),
    takeaway: 'Density methods follow any shape and flag strays; k-means is just as good when the groups really are round blobs.',
  },
  {
    title: 'A new ping',
    body: (
      <>
        <p>{`DBSCAN has no centres to compare with, so it has no predict step in the usual sense. A common rule: find the nearest core ping; if it is within ε, join its cluster, otherwise call the new ping noise. On the stage, new ping 1 is ${f2(Q[0].d)} km from its nearest core and joins ${Q[0].label >= 0 ? `cluster ${Q[0].label + 1}` : 'no cluster'}; ping 2 is ${f2(Q[1].d)} km from the nearest core, so it is ${Q[1].label >= 0 ? `in cluster ${Q[1].label + 1}` : 'noise'}; ping 3 is ${f2(Q[2].d)} km away and joins ${Q[2].label >= 0 ? `cluster ${Q[2].label + 1}` : 'nothing'}. If the data changes a lot, re-run the clustering. HDBSCAN libraries offer an approximate version of this lookup.`}</p>
      </>
    ),
    stage: at(23, <DbscanStoryMovie phase={7} />),
    takeaway: 'New ping: nearest core within eps joins its cluster, otherwise noise.',
  },
  {
    title: 'Cost: more pings and more features',
    body: (
      <>
        <p>{`Finding every ping's neighbours naively means comparing all pairs, ${COMPLEXITY.naive} distance checks for our ${N} pings, and that grows with the square of the data. A spatial index helps: with a grid of cells ε wide, a ping only compares with the nine cells around it. On our pings that took ${COMPLEXITY.grid} checks, ${COMPLEXITY.ratio.toFixed(1)} times fewer, with exactly the same neighbours.`}</p>
        <p>{`The first view repeats the experiment on the same shapes with more pings, from ${C0.n} to ${C4.n}. Comparing all pairs goes from ${fmt(C0.naive)} to ${fmt(C4.naive)} checks, while the grid goes from ${fmt(C0.grid)} to ${fmt(C4.grid)}: about ${C4.ratio.toFixed(1)} times fewer at every size, and the neighbours found are identical each time. Real libraries use tree-based indexes for roughly n log n.`}</p>
        <p>{`The second view shows why indexes and distances stop helping with many features. We drew ${N} random pings with ${DIMDATA.map((d) => d.d).join(', ')} features and looked at all pairwise distances relative to their average. With 2 features they spread over ±${pct(D2.spread)}; with 200 they bunch within ±${pct(D200.spread)}. The farthest ping is ${D2.contrast.toFixed(0)} times as far as the nearest in 2 features and only ${D200.contrast.toFixed(2)} times further in 200. When everything is about equally far, "inside a circle" stops separating anything, and a grid would need ${fmt(D10.cellsToScan)} cells to search around one ping already at 10 features. This is why DBSCAN is a low-dimensional method, or one run after a reduction such as PCA.`}</p>
      </>
    ),
    stage: at(24, <CostMovie />),
    takeaway: 'A grid keeps the cost near-linear in pings; with many features, distances lose meaning.',
  },
  {
    title: 'What to remember',
    body: (
      <>
        <p><b>Pros of DBSCAN:</b> any cluster shape, no k, finds noise, two intuitive settings. <b>Cons:</b> one ε for the whole map (fails on varying density, as shown), touchy ε, distances need scaled features and degrade in many dimensions, and border pings can switch clusters depending on order. <b>HDBSCAN</b> fixes the density problem and has one friendlier setting (minimum cluster size) but costs more and is harder to explain.</p>
        <dl className="lsn-qa"><dt>What are DBSCAN's two parameters?</dt><dd>ε, the neighbourhood radius, and minPts, the number of points that must be inside it for a point to be core.</dd></dl>
        <dl className="lsn-qa"><dt>Core, border and noise points?</dt><dd>Core: at least minPts within ε. Border: not core, but within ε of a core point. Noise: neither.</dd></dl>
        <dl className="lsn-qa"><dt>DBSCAN versus k-means?</dt><dd>DBSCAN finds arbitrary shapes, flags outliers and needs no k, but struggles with varying density. k-means needs k, finds round clusters and assigns every point.</dd></dl>
        <dl className="lsn-qa"><dt>How do you choose ε?</dt><dd>Plot every point's distance to its k-th nearest neighbour (k = minPts), sorted, and start at the elbow. Then check a few nearby values, after scaling the features.</dd></dl>
        <dl className="lsn-qa"><dt>Why does varying density break DBSCAN, and what does HDBSCAN change?</dt><dd>A single ε is too big for tight groups or too small for spread-out ones. HDBSCAN uses mutual reachability, builds a hierarchy over all ε and keeps the most stable clusters.</dd></dl>
        <dl className="lsn-qa"><dt>Does DBSCAN scale?</dt><dd>With a spatial index, close to n log n in low dimensions; without one, quadratic. In high dimensions, distances lose meaning.</dd></dl>
      </>
    ),
    stage: at(25, <DbscanStoryMovie phase={6} />),
    takeaway: 'DBSCAN: crowds and noise with any shape; HDBSCAN when density varies.',
  },
];

export default function LcDbscanHdbscan({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
