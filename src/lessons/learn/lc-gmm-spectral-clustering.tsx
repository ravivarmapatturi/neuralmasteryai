import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BicMovie, CompareMovie, CovMovie, DensityMovie, EigengapMovie, GmmStoryMovie, LlMovie, SpectralMovie } from '../three/learn/GmmStory';
import {
  ANOM_IDS, ANOM_THR, BEST_TYPE_BIC, BY_K, COMP_RAW, COMP_SHAPE, COMP_SIZES, COST, COV_NAME, cmp, EM_MATCH, EM_STATS, FIT, FOCUS, FOCUS_RAW, INIT_SHAPE,
  ITS, K, KM, KM_LL, KM_RADIUS, KM_SIZES, KM_WRONG, K_AIC, K_BIC, LL, N, NIT, NN_K, NSHOW, ODD, ODD_FACTOR, PROBE_ODD, PROBE_TYPICAL, RAW_RANGE, SAMPLES,
  SAMPLE_COUNTS, SCALE, SPEC, TRAIN_LD, TRUE_SIZES, TYPICAL, UNSURE, UNSURE_KM_WRONG, UNSURE_T, SURE_N, toRaw, typeOf,
} from '../three/learn/gmmStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['Definition', 'Points', 'k-means', 'Component', 'EM', 'Likelihood', 'Soft', 'Shapes', 'Choosing k', 'Density', 'Spectral', 'Eigengap', 'Compare'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Mixture and spectral flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const CN = ['blue', 'orange', 'green'];
const comp = (c: number) => `about ${Math.round(COMP_RAW[c].km)} km in ${Math.round(COMP_RAW[c].min)} minutes`;
const ratio = (c: number) => COMP_SHAPE[c].long / COMP_SHAPE[c].short;
const kmRaw = KM.cent.map((c) => toRaw(c));
const sp = (k: string) => SPEC[k];
const [moons, rings, blobs, trips] = [sp('moons'), sp('rings'), sp('blobs'), sp('trips')];
const mt = (k: string, m: 'kmeans' | 'gmm' | 'spectral') => pct(cmp(k).res[m].match);
const probs = (r: number[]) => r.map((p, c) => `${CN[c]} ${pct(p)}`).join(', ');
const type = typeOf;
const unsure3 = UNSURE.slice(0, 3).map((u) => pct(u.top)).join(', ');
const bicOf = (k: number) => BY_K.find((b) => b.k === k)!.bic;
const llOf = (k: number) => BY_K.find((b) => b.k === k)!.ll;
const gainFirst = LL[1] - LL[0], gainLast = LL[NIT - 1] - LL[NIT - 2];
const jump = (s: typeof blobs) => s.vals[s.k] - s.vals[s.k - 1];

const STEPS: LessonStep[] = [
  {
    title: 'Two ways to cluster what k-means cannot',
    body: (
      <>
        <p className="lsn-definition">A <b>Gaussian mixture model (GMM)</b> is soft clustering: it treats the data as a mix of Gaussian bells (tilted ellipses of any size) and gives every example a probability of belonging to each one. <b>Spectral clustering</b> is clustering through a graph: link each point to its neighbours, then use the eigenvectors of the graph's Laplacian matrix to see which points belong together.</p>
        <p><b>In plain words:</b> a GMM asks "which stretched cloud does this point most likely come from, and how sure am I?"; spectral clustering asks "which points are joined to each other through a chain of neighbours?".</p>
        <p>{`Our data: ${N} delivery trips. For each one we know only two numbers, the distance driven in kilometres (between ${RAW_RANGE.km[0]} and ${RAW_RANGE.km[1]}) and the minutes it took (between ${RAW_RANGE.min[0]} and ${RAW_RANGE.min[1]}). Behind the scenes the trips were drawn from three routes (a slow stop-and-go route, a regular one and a fast direct one). Each route is a long, tilted, narrow cloud, and neighbouring routes overlap a little at the edges. The algorithms never see the route names; we keep them only to score the answers.`}</p>
      </>
    ),
    stage: at(0, <GmmStoryMovie phase={0} />),
    takeaway: 'GMM: soft membership in tilted ellipses. Spectral: group points that are linked through neighbours.',
  },
  {
    title: 'Trips become points',
    body: (
      <>
        <p>{`Clustering depends on distances, so the two numbers must share one ruler: distance varies by a spread of about ${f1(SCALE.sk)} km, minutes by about ${f1(SCALE.sm)}. We subtract the mean (${f1(SCALE.mk)} km, ${f1(SCALE.mm)} minutes) and divide by the spread, then every trip becomes one point: distance across, minutes up. The axes on the plot are still written in km and minutes. There is nothing to predict, so no train and test split: all ${N} trips are used.`}</p>
        <p>The cloud looks like three slanted streaks lying roughly side by side: longer trips take longer, and each route has its own speed, which sets its slope. They touch where the streaks meet. A person sees three streaks at once; the next steps give the algorithms a recipe.</p>
      </>
    ),
    stage: at(1, <GmmStoryMovie phase={1} />),
    takeaway: 'Scale both features, then every trip is one point; all grey because no group is known.',
  },
  {
    title: 'k-means gives hard, round clusters',
    body: (
      <>
        <p>{`Start with the method from the last lesson. k-means with k = ${K} places ${K} centres and gives every trip to its nearest one, a hard yes or no. Its clusters are balls: points are as likely to be taken at any angle from the centre. The three clusters here have a typical radius of ${KM_RADIUS.map((r) => f2(r)).join(', ')} scaled units and hold ${KM_SIZES.join(', ')} trips (the hidden routes hold ${TRUE_SIZES.join(', ')} each).`}</p>
        <p>{`Watch the stage: first the hidden routes appear as colours, then k-means recolours. The routes are long and thin (each is roughly ${f1(Math.min(ratio(0), ratio(1), ratio(2)))} to ${f1(Math.max(ratio(0), ratio(1), ratio(2)))} times longer than wide), so a round cluster slices the streaks across instead of following them. ${KM_WRONG.length} of ${N} trips change colour (ringed in red): only ${pct(KM.match)} of trips land with their own route. The centres are at ${kmRaw.map((c) => `${Math.round(c.km)} km / ${Math.round(c.min)} min`).join(', ')}: sensible averages, wrong shapes.`}</p>
        <p>The fix is to let each cluster have its own size, stretch and tilt, and to let membership be a probability rather than a verdict. That is a Gaussian mixture.</p>
      </>
    ),
    stage: at(2, <GmmStoryMovie phase={2} />),
    takeaway: 'Round hard clusters cut across stretched groups; we need shape and probability.',
  },
  {
    title: 'One Gaussian component: mean, ellipse, weight',
    body: (
      <>
        <p>A <b>component</b> is one Gaussian bell over the two features. Three things describe it: a <b>mean</b> μ (the centre), a <b>covariance</b> Σ (how wide it is in each direction and how it tilts, drawn as an ellipse), and a <b>weight</b> π (what share of all the trips come from this bell). The solid ellipse marks one standard deviation, the dashed one two. The mixture is the weighted sum of all of them:</p>
        <Tex block>{String.raw`p(\mathbf{x})=\sum_{k=1}^{K}\pi_k\,\mathcal{N}(\mathbf{x}\mid \boldsymbol\mu_k,\Sigma_k),\qquad \sum_k \pi_k=1`}</Tex>
        <p>{`The stage shows the three components of the finished model, one by one (next steps show how they are found). The ${CN[0]} one is centred at ${comp(0)}, holds ${pct(FIT.params.w[0])} of the trips, and is ${f1(ratio(0))} times longer than wide, tilted ${Math.round(COMP_SHAPE[0].deg)} degrees. The ${CN[1]} one: ${comp(1)}, weight ${pct(FIT.params.w[1])}, ${f1(ratio(1))} times longer than wide. The ${CN[2]} one: ${comp(2)}, weight ${pct(FIT.params.w[2])}, ${f1(ratio(2))} times longer than wide. Because each one has its own tilt, a mixture can hug three different streaks. Each component fits ${COMP_SIZES.join(', ')} trips.`}</p>
      </>
    ),
    stage: at(3, <GmmStoryMovie phase={3} />),
    takeaway: 'Component = mean (centre) + covariance (ellipse) + weight (share of trips).',
  },
  {
    title: 'EM: guess, refit, repeat',
    body: (
      <>
        <p>{`We do not know which trip belongs to which bell, and without that we cannot fit the bells. Expectation-maximisation (EM) breaks the circle by alternating. Start with ${K} round clouds of equal weight on ${K} random trips (each with a spread of ${f2(INIT_SHAPE[0].long)}), then repeat:`}</p>
        <ol className="lsn-steps">
          <li><b>E-step:</b> for every trip, compute the probability that each cloud produced it. That is its <i>responsibility</i> for each cloud, and the trip's colour becomes the matching mix of blue, orange and green.</li>
          <li><b>M-step:</b> refit every cloud, counting each trip by its responsibility: new weight, new mean, new covariance. The ellipses morph.</li>
        </ol>
        <Tex block>{String.raw`r_{ik}=\frac{\pi_k\,\mathcal N(\mathbf x_i\mid\boldsymbol\mu_k,\Sigma_k)}{\sum_j \pi_j\,\mathcal N(\mathbf x_i\mid\boldsymbol\mu_j,\Sigma_j)},\quad \boldsymbol\mu_k=\frac{\sum_i r_{ik}\mathbf x_i}{\sum_i r_{ik}},\quad \pi_k=\frac{\sum_i r_{ik}}{n}`}</Tex>
        <p>{`The ringed trip (${Math.round(FOCUS_RAW.km)} km, ${Math.round(FOCUS_RAW.min)} minutes) sits between routes. In round 1 its probabilities are ${probs(ITS[0].resp[FOCUS])}; after round 2 they are ${probs(ITS[1].resp[FOCUS])}; at the end ${probs(FIT.resp[FOCUS])}. The stage plays the first ${NSHOW} rounds slowly, then fast-forwards. After ${NIT} rounds nothing changes and the model has settled on ${COMP_SIZES.join(', ')} trips per cloud, matching the hidden routes for ${pct(EM_MATCH)} of trips, against ${pct(KM.match)} for k-means.`}</p>
      </>
    ),
    stage: at(4, <GmmStoryMovie phase={4} />),
    takeaway: 'E-step: probabilities per trip. M-step: refit the Gaussians with those probabilities.',
  },
  {
    title: 'Log-likelihood climbs, then flattens',
    body: (
      <>
        <p>The score EM is improving is the <b>log-likelihood</b>: add up, over all trips, the log of how probable the model says each trip is. Higher means the clouds explain the trips better. Pick a round on the stage to see the ellipses at that moment.</p>
        <p>{`It starts at ${f1(LL[0])} for the three round clouds and reaches ${f1(LL[NIT - 1])} after ${NIT} rounds. The first round gains ${f1(gainFirst)}; the last gains only ${gainLast.toFixed(4)}, which is when we stop. ${EM_STATS.neverDown ? 'It never went down in any round: each E-step and M-step can only raise it or leave it.' : 'It rose in almost every round.'} Plain k-means, scored as three equal round clouds, reaches only ${f1(KM_LL)}, well below ${f1(FIT.ll)}.`}</p>
        <p>{`But EM only finds a local optimum, and the start matters. Of ${EM_STATS.runs} random starts, only ${EM_STATS.reachBest} reached the best log-likelihood we know (${f1(EM_STATS.bestLl)}); the worst stopped at ${f1(EM_STATS.worstLl)}. We showed one that reached the best. In practice run several starts and keep the best likelihood.`}</p>
      </>
    ),
    stage: at(5, <LlMovie />),
    takeaway: 'EM never lowers the log-likelihood, stops when gains vanish, and needs several starts.',
  },
  {
    title: 'Soft assignments: trips that sit between routes',
    body: (
      <>
        <p>{`Now compare how the two methods answer "which route is this trip on?". k-means says one name, firmly. The mixture gives three probabilities. Most trips are clear: ${SURE_N} of ${N} are at least ${pct(UNSURE_T)} sure. But ${UNSURE.length} trips lie where two streaks overlap, and the model says so: its best guess for the three least sure is only ${unsure3}. They are ringed and drawn larger on the stage, and their colours stay a blend.`}</p>
        <p>{`That honesty is useful. ${UNSURE_KM_WRONG} of those ${UNSURE.length} trips are the ones k-means got wrong, so a low top probability is a good flag to send a case to a human, collect more data, or carry the probabilities forward instead of a hard label. Overall the mixture's hard labels (the largest probability) are wrong for ${N - Math.round(EM_MATCH * N)} trips, against ${KM_WRONG.length} for k-means.`}</p>
      </>
    ),
    stage: at(6, <GmmStoryMovie phase={5} />),
    takeaway: 'Soft membership flags the borderline cases that a hard label hides.',
  },
  {
    title: 'Covariance types: how free is each ellipse?',
    body: (
      <>
        <p>The covariance Σ is the part that costs the most numbers, so libraries let you restrict it. Switch between the four options on the stage (same three-component model, best of 100 starts each).</p>
        <ul>
          <li><b>Spherical:</b>{` every cloud is a circle with its own size: ${type('spherical').nParams} numbers in total. Log-likelihood ${f1(type('spherical').ll)}, BIC ${f1(type('spherical').bic)}, route match ${pct(type('spherical').match)}. This is close to k-means.`}</li>
          <li><b>Diagonal:</b>{` ellipses, but only stretched along the two axes, never tilted: ${type('diag').nParams} numbers, log-likelihood ${f1(type('diag').ll)}, BIC ${f1(type('diag').bic)}, match ${pct(type('diag').match)}. Our routes are tilted, so it cannot follow them.`}</li>
          <li><b>Tied:</b>{` all clouds share one tilted ellipse: ${type('tied').nParams} numbers, log-likelihood ${f1(type('tied').ll)}, BIC ${f1(type('tied').bic)}, match ${pct(type('tied').match)}.`}</li>
          <li><b>Full:</b>{` every cloud has its own size, stretch and tilt: ${type('full').nParams} numbers, log-likelihood ${f1(type('full').ll)}, BIC ${f1(type('full').bic)}, match ${pct(type('full').match)}.`}</li>
        </ul>
        <p>{`More freedom always fits at least as well (look at the log-likelihoods rising from spherical to full), but costs more numbers to learn, which risks overfitting on small data. BIC, which charges for every number, prefers the ${COV_NAME[BEST_TYPE_BIC]} model here. The routes have different tilts, so full is the right choice for them. On a larger dataset with the same shape in every cloud, tied or diagonal would be cheaper.`}</p>
      </>
    ),
    stage: at(7, <CovMovie />),
    takeaway: 'Spherical, diagonal, tied, full: more freedom fits better but costs more parameters; BIC weighs the two.',
  },
  {
    title: 'Choosing k with BIC and AIC',
    body: (
      <>
        <p>More clouds always raise the log-likelihood (here from <b>{f1(llOf(1))}</b> with k = 1 up to {f1(llOf(6))} with k = 6), so likelihood alone would pick a cloud per trip. <b>BIC</b> and <b>AIC</b> subtract a penalty for the number of parameters p, so a new cloud must earn its place:</p>
        <Tex block>{String.raw`\mathrm{BIC}=-2\log L+p\,\ln n,\qquad \mathrm{AIC}=-2\log L+2p`}</Tex>
        <p>{`Lower is better. For k = 1 to 6 (full covariance, best of 100 starts each) the BIC is ${BY_K.map((b) => f1(b.bic)).join(', ')}. The minimum is at k = ${K_BIC}${K_BIC === K ? ', the three routes' : ''}. AIC, whose penalty is lighter (2 per number instead of ln ${N} = ${f2(Math.log(N))}), gives ${BY_K.map((b) => f1(b.aic)).join(', ')} and keeps falling until k = ${K_AIC}, so it overfits here.`}</p>
        <p>{`Click through k = 1 to 6 on the stage: with k = 2 one cloud has to cover two streaks (BIC ${f1(bicOf(2))}), with k = 4 an extra cloud splits a route in two (BIC ${f1(bicOf(4))}, against ${f1(bicOf(3))} for k = 3). When BIC and AIC disagree, trust BIC for a model you will explain, and always check the answer against what you know about the problem.`}</p>
      </>
    ),
    stage: at(8, <BicMovie />),
    takeaway: 'Pick k where BIC is lowest; AIC penalises less and tends to ask for more clouds.',
  },
  {
    title: 'A GMM is a density: anomalies and new samples',
    body: (
      <>
        <p>{`Because the model gives a probability density to every point of the plot, it also works as a landscape. Orange on the stage is where trips are common; white is where they almost never happen. Two uses follow.`}</p>
        <p><b>Anomaly score.</b>{` Score each trip by its log density, and flag the lowest. The ${ANOM_IDS.length} lowest of our ${N} trips (log density below ${f2(ANOM_THR)}) are ringed in red; the average over all trips is ${f2(TRAIN_LD)}. A new trip of ${TYPICAL.km} km in ${TYPICAL.min} minutes sits in the middle of the suburban streak with log density ${f2(PROBE_TYPICAL.ld)}. A strange trip of ${ODD.km} km in ${ODD.min} minutes scores ${f2(PROBE_ODD.ld)}, about ${ODD_FACTOR.toExponential(0).replace('e+', ' × 10^')} times less likely, and is ${PROBE_ODD.anomalous ? 'flagged' : 'not flagged'}.`}</p>
        <p><b>Generating new data.</b>{` Run the model backwards: pick a cloud with probability equal to its weight, then draw a point from that Gaussian. We drew ${SAMPLES.pts.length} brand-new trips: ${SAMPLE_COUNTS.join(', ')} from the three clouds, close to the weights ${FIT.params.w.map((w) => pct(w)).join(', ')}. They fall along the same streaks, which is the sign the model has captured the shape.`}</p>
      </>
    ),
    stage: at(9, <DensityMovie />),
    takeaway: 'A fitted GMM scores how unusual a point is and can generate new look-alike points.',
  },
  {
    title: 'Spectral clustering: when groups are chains, not clouds',
    body: (
      <>
        <p>{`Some groups are not clouds at all: a crescent, or one ring inside another. Two points on one ring are far apart in a straight line yet belong together because neighbours link them. Spectral clustering follows the links in four moves (pick the dataset on the stage; it plays through the whole pipeline):`}</p>
        <ol className="lsn-steps">
          <li><b>Graph:</b>{` join every point to its ${NN_K} nearest neighbours. Crescents: ${moons.edges.length} links, of which only ${moons.crossEdges} join the two crescents. Rings: ${rings.edges.length} links and ${rings.crossEdges} between the rings.`}</li>
          <li><b>Laplacian:</b>{` write the links as a matrix W, the number of links per point as D, and form L = D − W (the stage uses the normalised version). Its smallest eigenvalues count loosely-connected pieces: the rings graph falls into exactly ${rings.components} pieces and has ${rings.components} eigenvalues at zero (${f3(Math.abs(rings.vals[0]))}, ${f3(Math.abs(rings.vals[1]))}), the next one is ${f3(rings.vals[2])}.`}</li>
          <li><b>Eigenvectors:</b>{' '}take the first k eigenvectors as new coordinates. Points in the same piece land on top of each other, whatever their original shape.</li>
          <li><b>k-means:</b>{` cluster in the new space, then carry the labels back. Crescents: ${pct(moons.match)} match the real groups, against ${pct(moons.kmMatch)} for k-means on the raw points. Rings: ${pct(rings.match)} against ${pct(rings.kmMatch)}.`}</li>
        </ol>
        <Tex block>{String.raw`L=D-W,\qquad L_{\mathrm{sym}}=I-D^{-1/2}WD^{-1/2}`}</Tex>
        <p>The method needs no assumption of a bell shape. The price is the graph: the number of neighbours matters, and the matrix grows with the square of the number of points.</p>
      </>
    ),
    stage: at(10, <SpectralMovie />),
    takeaway: 'Spectral: neighbour graph, Laplacian, eigenvectors as coordinates, then k-means.',
  },
  {
    title: 'The eigengap: choosing k for spectral clustering',
    body: (
      <>
        <p>{`How many groups does the graph hold? Look at the smallest eigenvalues of the Laplacian, sorted. If the graph has k well-separated pieces, the first k eigenvalues are close to zero and the next one jumps up. The number of values before the biggest jump is the suggested k: the <b>eigengap</b> heuristic.`}</p>
        <p>{`Three clean blobs show it perfectly: the first three eigenvalues are ${blobs.vals.slice(0, 3).map((v) => f3(Math.max(0, v))).join(', ')}, then ${f3(blobs.vals[3])}, a jump of ${f3(jump(blobs))}, the largest gap, so k = ${blobs.gapK}. Our overlapping tilted routes give a staircase: ${trips.vals.slice(0, 6).map((v) => f3(Math.max(0, v))).join(', ')}. The rule would pick k = ${trips.gapK}, not the true ${K}, because the routes touch and the links between them are many (${trips.crossEdges} of ${trips.edges.length}). The crescents give ${moons.vals.slice(0, 4).map((v) => f3(Math.max(0, v))).join(', ')}: the second eigenvalue is almost zero, which signals two pieces, but the largest gap is later (rule: k = ${moons.gapK}).`}</p>
        <p>The heuristic is a guide, not a proof. It works when groups are well separated in the graph; with overlap or curved chains, combine it with what you know of the problem.</p>
      </>
    ),
    stage: at(11, <EigengapMovie />),
    takeaway: 'Count the near-zero Laplacian eigenvalues before the biggest jump; it works only on clean groups.',
  },
  {
    title: 'k-means, GMM and spectral side by side',
    body: (
      <>
        <p>Same data, three methods, scored by the share of points that land with their real group (after matching colours). Switch datasets on the stage.</p>
        <ul>
          <li><b>Tilted routes:</b>{` k-means ${mt('trips', 'kmeans')}, GMM ${mt('trips', 'gmm')}, spectral ${mt('trips', 'spectral')}. Stretched clouds are exactly what the GMM models; spectral clustering has trouble because the overlap puts ${trips.crossEdges} links between different routes.`}</li>
          <li><b>Crescents:</b>{` k-means ${mt('moons', 'kmeans')}, GMM ${mt('moons', 'gmm')}, spectral ${mt('moons', 'spectral')}. A crescent is not a bell, so both clouds-based methods slice across it; the graph follows the curve.`}</li>
          <li><b>Rings:</b>{` k-means ${mt('rings', 'kmeans')}, GMM ${mt('rings', 'gmm')}, spectral ${mt('rings', 'spectral')}. One ring sits inside the other, so both groups share the same centre and no bell can separate them.`}</li>
        </ul>
        <p><b>GMM pros:</b> soft probabilities, elliptical clusters of any size, a density for anomalies and sampling, BIC to choose k. <b>Cons:</b> assumes bell shapes, needs several starts, can collapse onto a single point, and the full covariance has many numbers to learn. <b>Spectral pros:</b> handles curved, chained, non-convex groups and graph data. <b>Cons:</b> needs a graph with sensible neighbour count, the matrix is n × n so it is slow beyond thousands of points (here ${COST.specOps} cells against about ${COST.gmmOps} cluster-point steps for the mixture), no natural way to place a new point.</p>
        <dl className="lsn-qa"><dt>How is a GMM different from k-means?</dt><dd>k-means is a GMM with equal round clouds and hard assignments. A GMM learns each cloud's size, tilt and weight, and gives probabilities.</dd></dl>
        <dl className="lsn-qa"><dt>What do the E-step and M-step do?</dt><dd>E: compute each point's probability of coming from each cloud with the current clouds. M: refit the clouds' weights, means and covariances using those probabilities.</dd></dl>
        <dl className="lsn-qa"><dt>Does EM always find the best answer?</dt><dd>No. The log-likelihood never decreases, but it reaches a local optimum that depends on the start. Run several starts and keep the best.</dd></dl>
        <dl className="lsn-qa"><dt>How do you choose the number of components?</dt><dd>Fit several k and pick the lowest BIC (AIC penalises less and often asks for more); then check it makes sense.</dd></dl>
        <dl className="lsn-qa"><dt>When would you use spectral clustering?</dt><dd>When groups are curved or chained rather than compact, or the data is already a graph. Build a neighbour graph, take Laplacian eigenvectors, run k-means on them.</dd></dl>
        <dl className="lsn-qa"><dt>How does the eigengap pick k?</dt><dd>Sort the Laplacian's eigenvalues and cut at the largest jump: the count before it is the number of well-separated pieces.</dd></dl>
      </>
    ),
    stage: at(12, <CompareMovie />),
    takeaway: 'Pick the method by the shape of the groups: ellipses → GMM, chains and rings → spectral.',
  },
];

export default function LcGmmSpectralClustering({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
