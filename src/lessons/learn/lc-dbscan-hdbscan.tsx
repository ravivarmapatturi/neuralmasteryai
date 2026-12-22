import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DbscanStoryMovie, HierMovie, KDistMovie, MrdMovie, ParamMovie, VaryMovie } from '../three/learn/DbscanStory';
import {
  CLUSTER_SIZES, COMPLEXITY, DB, ELBOW_DB, EPS, EPS_NAME, EPS_SET, EPS_WINDOW, EX_COUNT, GRID_RES, GROUP_SIZES, HDB_MCS, HM, HM_MATCH, HV, HV_GOODLOST,
  HV_MATCH, HV_SIZES, HV_STRAY, KD_ABOVE, KD_AT_EPS, KD_MAIN, KM_CRESCENT_SPLIT, KM_MATCH, KM_SIZES, MINPTS, MP_SET, N, N_NOISE_TRUE, QUERY_INFO, VP, VT, V_BEST, V_DB,
  V_CORE_BY_GROUP, V_EPS, V_MST_CROSS, V_MST_MEDIAN, V_MST_TOP, V_PAIR, V_SIZES, V_STAB, WAVE_COUNT, WAVE_SIZES,
} from '../three/learn/dbscanStoryData';

const f2 = (v: number) => v.toFixed(2);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['Definition', 'Points', 'k-means fails', 'eps and minPts', 'Core, border, noise', 'Growth', 'Clusters', 'The two knobs', 'Choosing eps', 'Varying density', 'Core distance', 'Hierarchy', 'New ping'];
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
    title: 'Why k-means fails on this shape',
    body: (
      <>
        <p>{`Try the tool you already know. k-means with k = 3 (best of 25 starts) produces clusters of ${KM_SIZES.join(', ')} pings. Scored against the secret groups it matches only ${pct(KM_MATCH)}. The reason is built into the method: a k-means cluster is everything nearer to its centre than to any other centre, which is always a convex, roughly round cell.`}</p>
        <p>{`So it cuts straight across the crescents: the best single cluster holds only ${pct(KM_CRESCENT_SPLIT[0])} of the first road and ${pct(KM_CRESCENT_SPLIT[1])} of the second. It also had to give every one of the ${N_NOISE_TRUE} stray pings to some cluster, which drags the centres away from where the crowds really are. And we had to tell it k = 3 in advance.`}</p>
        <p>What we want instead is a rule that says a cluster is wherever pings are packed close together, however that region bends.</p>
      </>
    ),
    stage: at(2, <DbscanStoryMovie phase={2} />),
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
    stage: at(3, <DbscanStoryMovie phase={3} />),
    takeaway: 'eps = radius of the circle, minPts = pings needed inside it.',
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
    stage: at(4, <DbscanStoryMovie phase={4} />),
    takeaway: 'Core = crowded, border = near a core, noise = neither.',
  },
  {
    title: 'Growing a cluster, wave by wave',
    body: (
      <>
        <p>{`Now the clusters themselves. Take any core ping that has no cluster yet and start a new one. Add every ping in its circle. For each of those that is also core, add everything in their circles, and keep going. Border pings are added but do not spread further. This is a breadth-first search, and "reachable through a chain of crowded steps" is called being <b>density-reachable</b>.`}</p>
        <p>{`On the stage the first road is grown from its first core ping. Wave 0 is the start. The waves then add ${firstWaves} pings, and so on, for ${WAVE_COUNT[0]} waves in total, until a wave finds nothing new. The finished cluster holds ${CLUSTER_SIZES[0]} pings. Notice how the colour travels along the bend of the crescent: the cluster can be any shape, because growth follows the pings rather than a centre.`}</p>
      </>
    ),
    stage: at(5, <DbscanStoryMovie phase={5} />),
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
    stage: at(6, <DbscanStoryMovie phase={6} />),
    takeaway: 'Result: bent clusters found, strays flagged as noise, k never chosen.',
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
    stage: at(7, <ParamMovie />),
    takeaway: 'Too small an eps gives noise, too large gives one blob; minPts sets how strict "crowded" is.',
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
    stage: at(8, <KDistMovie />),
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
    stage: at(9, <VaryMovie />),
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
    stage: at(10, <MrdMovie />),
    takeaway: 'Each ping gets a core distance; mutual reachability is the largest of three numbers.',
  },
  {
    title: 'HDBSCAN part 2: the tree, the hierarchy and the stable clusters',
    body: (
      <>
        <p><b>Minimum spanning tree.</b>{` Treat every pair of pings as a possible link weighted by mutual reachability, and keep the lightest set of links that still connects all ${VP.length} pings (Prim's algorithm). That is ${HV.edges.length} links. Most are short (the middle one is ${f2(V_MST_MEDIAN)} km), but the longest three are ${V_MST_TOP.map(f2).join(', ')} km, and ${V_MST_CROSS} of the links join different real groups or strays.`}</p>
        <p><b>Hierarchy.</b>{` Now delete links from longest to shortest. This is the same as lowering ε through every value at once: the points fall apart into groups, which fall apart into smaller groups. The raw tree has a split for every single ping, so we condense it: a split only counts if both sides keep at least ${HDB_MCS} pings (the minimum cluster size). If one side is smaller, those few pings are said to fall off the cluster as noise and the cluster continues. The condensed tree here has just ${HV.cl.length} clusters.`}</p>
        <p><b>Stable clusters.</b>{` Each cluster gets a stability score: how long its pings stay together, measured as pings times the range of 1/distance over which the cluster exists. A cluster is replaced by its children only if the children add up to more stability than it has. For the pair of tight groups the combined cluster scores ${V_STAB[1].stab.toFixed(0)} while its two children together score ${V_STAB[1].childSum.toFixed(0)}, so the children win and the two tight groups stay separate. The spread-out group scores ${V_STAB[2].stab.toFixed(0)} and is kept whole. Result: ${HV.k} clusters of ${HV_SIZES.join(', ')} pings, a match of ${pct(HV_MATCH)} against ${pct(V_BEST.match)} for the best DBSCAN. ${HV_STRAY} of the ${nStrayV} strays were flagged as noise, with ${HV_GOODLOST} real pings lost.`}</p>
        <p>{`Back on the crescents data, the same code (minimum cluster size 10) finds ${HM.k} clusters with a match of ${pct(HM_MATCH)} and ${HM.nNoise} noise, without being told ε.`}</p>
        <p><b>What is simplified here.</b> This is a faithful but small implementation: minimum samples is set equal to minPts, the tree is built by a plain O(n²) algorithm instead of the fast spatial version, and we have no outlier scores, no soft cluster probabilities, and no ε floor option. Production libraries add all of those, but the pipeline above is the same.</p>
      </>
    ),
    stage: at(11, <HierMovie />),
    takeaway: 'HDBSCAN lowers eps through every value and keeps the clusters that stay together longest.',
  },
  {
    title: 'A new ping, cost, and what to remember',
    body: (
      <>
        <p>{`DBSCAN has no centres to compare with, so it has no predict step in the usual sense. A common rule: find the nearest core ping; if it is within ε, join its cluster, otherwise call the new ping noise. On the stage, new ping 1 is ${f2(Q[0].d)} km from its nearest core and joins ${Q[0].label >= 0 ? `cluster ${Q[0].label + 1}` : 'no cluster'}; ping 2 is ${f2(Q[1].d)} km from the nearest core, so it is ${Q[1].label >= 0 ? `in cluster ${Q[1].label + 1}` : 'noise'}; ping 3 is ${f2(Q[2].d)} km away and joins ${Q[2].label >= 0 ? `cluster ${Q[2].label + 1}` : 'nothing'}. If the data changes a lot, re-run the clustering. HDBSCAN libraries offer an approximate version of this lookup.`}</p>
        <p>{`Cost: finding every ping's neighbours naively means comparing all pairs, ${COMPLEXITY.naive} distance checks for ${N} pings, and that grows with the square of the data. A spatial index helps: with a grid of cells ε wide, a ping only compares with the nine cells around it. On this data that took ${COMPLEXITY.grid} checks over ${COMPLEXITY.cellsUsed} occupied cells, ${COMPLEXITY.ratio.toFixed(1)} times fewer, with exactly the same neighbours. With a tree-based index real libraries reach roughly n log n on low-dimensional data; in high dimensions indexes stop helping and distances all look alike.`}</p>
        <p><b>Pros of DBSCAN:</b> any cluster shape, no k, finds noise, two intuitive settings. <b>Cons:</b> one ε for the whole map (fails on varying density, as shown), touchy ε, distances need scaled features and degrade in many dimensions, and border pings can switch clusters depending on order. <b>HDBSCAN</b> fixes the density problem and has one friendlier setting (minimum cluster size) but costs more and is harder to explain.</p>
        <dl className="lsn-qa"><dt>What are DBSCAN's two parameters?</dt><dd>ε, the neighbourhood radius, and minPts, the number of points that must be inside it for a point to be core.</dd></dl>
        <dl className="lsn-qa"><dt>Core, border and noise points?</dt><dd>Core: at least minPts within ε. Border: not core, but within ε of a core point. Noise: neither.</dd></dl>
        <dl className="lsn-qa"><dt>DBSCAN versus k-means?</dt><dd>DBSCAN finds arbitrary shapes, flags outliers and needs no k, but struggles with varying density. k-means needs k, finds round clusters and assigns every point.</dd></dl>
        <dl className="lsn-qa"><dt>How do you choose ε?</dt><dd>Plot every point's distance to its k-th nearest neighbour (k = minPts), sorted, and start at the elbow. Then check a few nearby values.</dd></dl>
        <dl className="lsn-qa"><dt>Why does varying density break DBSCAN, and what does HDBSCAN change?</dt><dd>A single ε is too big for tight groups or too small for spread-out ones. HDBSCAN uses mutual reachability, builds a hierarchy over all ε and keeps the most stable clusters.</dd></dl>
        <dl className="lsn-qa"><dt>Does DBSCAN scale?</dt><dd>With a spatial index, close to n log n in low dimensions; without one, quadratic.</dd></dl>
      </>
    ),
    stage: at(12, <DbscanStoryMovie phase={7} />),
    takeaway: 'DBSCAN: crowds and noise with any shape; HDBSCAN when density varies.',
  },
];

export default function LcDbscanHdbscan({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
