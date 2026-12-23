import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CollapseMovie, EStepMovie, EigenMovie, GraphMovie, HardMovie, MStepMovie, StartsMovie, ToyLaplacianMovie } from '../three/learn/GmmMovies';
import { COLLAPSE, EIG, SPIKE_CURVE, HARD, HONEST_LL, START_COUNT_BEST, START_LL, STARTS, TOY_VALS, eOf, gOf, mOf, toyOf } from '../three/learn/gmmExtraData';
import { BicMovie, CompareMovie, CovMovie, DensityMovie, EigengapMovie, GmmStoryMovie, LlMovie, SpectralMovie } from '../three/learn/GmmStory';
import {
  ANOM_IDS, ANOM_THR, BEST_TYPE_BIC, BY_K, COMP_RAW, COMP_SHAPE, COMP_SIZES, COST, COV_NAME, cmp, EM_MATCH, EM_STATS, FIT, FOCUS, FOCUS_RAW, INIT_SHAPE,
  ITS, K, KM, KM_LL, KM_RADIUS, KM_SIZES, KM_WRONG, K_AIC, K_BIC, LL, N, NIT, NN_K, NSHOW, ODD, ODD_FACTOR, PROBE_ODD, PROBE_TYPICAL, RAW_RANGE, SAMPLES,
  SAMPLE_COUNTS, SCALE, SPEC, TRAIN_LD, TRUE_SIZES, TYPICAL, UNSURE, UNSURE_KM_WRONG, UNSURE_T, SURE_N, toRaw, typeOf,
} from '../three/learn/gmmStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['Definition', 'Points', 'k-means', 'Component', 'EM', 'E-step', 'M-step', 'Limit', 'Likelihood', 'Starts', 'Soft', 'Collapse', 'Shapes', 'Choosing k', 'Density', 'Spectral', 'Graph', 'Laplacian', 'Eigenvectors', 'Eigengap', 'Compare'];
const at = (name: string, movie: ReactNode) => {
  const i = FLOW.indexOf(name);
  return (
    <div className="lsn-flow">
      <ol className="lsn-rail" aria-label="Mixture and spectral flow">
        {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
      </ol>
      {movie}
    </div>
  );
};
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

const eMid1 = eOf('first', 'mid'), eFoc1 = eOf('first', 'focus'), eFocL = eOf('last', 'focus'), eSureL = eOf('last', 'sure');
const km0 = (e: ReturnType<typeof eOf>) => `${Math.round(e.raw.km)} km in ${Math.round(e.raw.min)} minutes`;
const sci = (v: number) => v.toExponential(1).replace('e-', ' × 10^−');
const m1 = [0, 1, 2].map((c) => mOf(1, c)), mL = [0, 1, 2].map((c) => mOf(NIT, c));
const startMid = STARTS.median, startWorst = STARTS.worst, startBest = STARTS.best;
const [col0, col1, col2] = COLLAPSE;
const sdTxt = (v: number) => (v < 0.001 ? v.toExponential(0).replace('e-', ' × 10^−') : v.toFixed(3));
const gm = (d: string, g: string) => gOf(d, g);
const eigM = EIG.moons, eigR = EIG.rings;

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
    stage: at('Definition', <GmmStoryMovie phase={0} />),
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
    stage: at('Points', <GmmStoryMovie phase={1} />),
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
    stage: at('k-means', <GmmStoryMovie phase={2} />),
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
    stage: at('Component', <GmmStoryMovie phase={3} />),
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
    stage: at('EM', <GmmStoryMovie phase={4} />),
    takeaway: 'E-step: probabilities per trip. M-step: refit the Gaussians with those probabilities.',
  },
  {
    title: 'The E-step on one trip: weight times bell height',
    body: (
      <>
        <p>{`Step 4 described the E-step in one line. Here it is as plain arithmetic for a single trip. Take a trip of ${km0(eMid1)}; it sits near the edge between two routes. For each cloud we multiply two numbers: the cloud's weight (how much of the data it claims) and the height of its bell at the trip (high when the trip is close to the cloud's centre, measured in the cloud's own stretched units, low when far). Those are the first three bars on the stage.`}</p>
        <Tex block>{String.raw`a_{ik}=\pi_k\,\mathcal N(\mathbf x_i\mid\boldsymbol\mu_k,\Sigma_k),\qquad r_{ik}=\frac{a_{ik}}{a_{i1}+a_{i2}+a_{i3}}`}</Tex>
        <p>{`Early on, with three rough round clouds, the trip is ${eMid1.maha.map((m) => f1(m)).join(', ')} standard deviations from the ${CN.join(', ')} centres, so the bars are ${eMid1.part.map(sci).join(', ')}. The raw numbers are not probabilities because they do not add to 1, so we divide each by their sum (${sci(eMid1.tot)}). That gives the responsibilities ${probs(eMid1.resp)}, and the trip is painted with that mix of colours.`}</p>
        <p>{`Press the other trip and round pills. A clear trip (${km0(eSureL)}) ends up ${pct(Math.max(...eSureL.resp))} sure of one cloud, because the other two bells are almost flat there. The undecided trip (${km0(eFocL)}) moves from ${probs(eFoc1.resp)} in round 1 to ${probs(eFocL.resp)} once the clouds have settled, and it never becomes sure: two stretched clouds really do overlap at that spot. The E-step never decides anything for good; it just reports how the current clouds split each trip.`}</p>
      </>
    ),
    stage: at('E-step', <EStepMovie />),
    takeaway: 'E-step: weight × bell height for each cloud, then divide by the sum to get probabilities.',
  },
  {
    title: 'The M-step on one cloud: refit with fractional trips',
    body: (
      <>
        <p>{`The M-step uses those shares to refit one cloud at a time. For the ${CN[0]} cloud in round 1, ${m1[0].half} trips have more than half their weight in it, and ${m1[0].faint} more count a little. Each trip is counted by its share, which is what the dot sizes show. The shares add up to ${f2(m1[0].nk)}, as if the cloud owned ${f2(m1[0].nk)} trips, so its new weight is ${f2(m1[0].nk)} / ${N} = ${pct(m1[0].nw.w)}.`}</p>
        <Tex block>{String.raw`N_k=\sum_i r_{ik},\quad \pi_k=\frac{N_k}{n},\quad \boldsymbol\mu_k=\frac{1}{N_k}\sum_i r_{ik}\mathbf x_i,\quad \Sigma_k=\frac{1}{N_k}\sum_i r_{ik}(\mathbf x_i-\boldsymbol\mu_k)(\mathbf x_i-\boldsymbol\mu_k)^{\!\top}`}</Tex>
        <p>{`The new centre is the share-weighted average position, and the new covariance is the share-weighted spread around it. In round 1 the ${CN[0]} centre moves ${f2(m1[0].shift)} scaled units, from about ${Math.round(m1[0].rawOld.km)} km / ${Math.round(m1[0].rawOld.min)} min to ${Math.round(m1[0].rawNew.km)} km / ${Math.round(m1[0].rawNew.min)} min, and its ellipse stretches from ${f2(m1[0].oldShape.long)} to ${f2(m1[0].newShape.long)} long. The ${CN[2]} cloud, which started with the most trips, grows to a weight of ${pct(m1[2].nw.w)}. The other pills show later rounds. In the last round every cloud moves by less than ${f3(Math.max(...mL.map((m) => m.shift)) + 0.0005)} units, and the shares are almost all 0 or 1 (only ${mL.map((m) => m.faint).join(', ')} trips count a little): refitting no longer changes the answer, so EM stops.`}</p>
      </>
    ),
    stage: at('M-step', <MStepMovie />),
    takeaway: 'M-step: each trip counts in proportion to its share, and the cloud takes the weighted mean and spread.',
  },
  {
    title: 'k-means is a GMM whose clouds shrink to nothing',
    body: (
      <>
        <p>{`The relation to the last lesson can now be shown, not only claimed. Keep the three k-means centres and give every cloud the same round shape and equal weight, then shrink the radius. With a big radius (${f2(HARD[0].sd)}) the clouds overlap heavily: the average top probability is only ${pct(HARD[0].mean)} and ${HARD[0].unsure} of ${N} trips have no clear favourite. At radius ${f2(HARD[1].sd)} it is ${pct(HARD[1].mean)} with ${HARD[1].unsure} unsure trips, at ${f2(HARD[2].sd)} only ${HARD[2].unsure}, and at ${f2(HARD[4].sd)} none: every trip belongs 100% to its nearest centre.`}</p>
        <p>{`The hard label (the biggest probability) is the nearest centre at every radius, so it agrees with k-means for ${pct(HARD[0].agree)} of trips. What changes is how much each trip says about its second choice. k-means keeps the label and throws the doubt away; a mixture with real covariances keeps the doubt and also learns each cloud's shape and weight. Same family of models, with the shape and the softness left free.`}</p>
      </>
    ),
    stage: at('Limit', <HardMovie />),
    takeaway: 'Equal round clouds with radius shrinking to zero turn soft probabilities into k-means hard labels.',
  },
  {
    title: 'Log-likelihood climbs, then flattens',
    body: (
      <>
        <p>The score EM is improving is the <b>log-likelihood</b>: add up, over all trips, the log of how probable the model says each trip is. Higher means the clouds explain the trips better. Pick a round on the stage to see the ellipses at that moment.</p>
        <p>{`It starts at ${f1(LL[0])} for the three round clouds and reaches ${f1(LL[NIT - 1])} after ${NIT} rounds. The first round gains ${f1(gainFirst)}; the last gains only ${gainLast.toFixed(4)}, which is when we stop. ${EM_STATS.neverDown ? 'It never went down in any round: each E-step and M-step can only raise it or leave it.' : 'It rose in almost every round.'} Plain k-means, scored as three equal round clouds, reaches only ${f1(KM_LL)}, well below ${f1(FIT.ll)}.`}</p>
        <p>The flat end is good news, but it does not mean we found the best possible answer. EM only climbs from where it started, which the next two steps take apart.</p>
      </>
    ),
    stage: at('Likelihood', <LlMovie />),
    takeaway: 'EM never lowers the log-likelihood, stops when gains vanish, and needs several starts.',
  },
  {
    title: 'Random starts: EM finds different answers',
    body: (
      <>
        <p>{`EM climbs the log-likelihood from wherever it starts, so different starts can stop on different hills. We ran ${START_LL.length} starts (${K} round clouds on ${K} random trips each) with the same data and settings. Only ${START_COUNT_BEST} of them reached the best log-likelihood (${f1(Math.max(...START_LL))}); the rest stopped lower, down to ${f1(Math.min(...START_LL))}. The histogram on the stage shows how they spread, and the orange bar marks the start you select.`}</p>
        <p>{`The best start puts one cloud on each route and labels ${pct(startBest.match)} of trips correctly, after ${startBest.rounds} rounds. A middle start (${f1(startMid.ll)}) leaves one big cloud spread over most of the trips while the other two squeeze into a narrow strip, and only ${pct(startMid.match)} of trips land on their own route. The worst one (${f1(startWorst.ll)}, ${startWorst.rounds} rounds) is stuck in a similar way. The dashed grey ellipses are where each started and the coloured ones where it stopped, so you can see how an unlucky start ends in a lopsided answer that looks perfectly converged.`}</p>
        <p>In practice: run many starts (scikit-learn's n_init), begin from k-means centres instead of random ones, and keep the run with the highest log-likelihood. Judging by the final likelihood, not by how settled a single run looks, is what saves you.</p>
      </>
    ),
    stage: at('Starts', <StartsMovie />),
    takeaway: 'EM is a hill climb: one start in five found the best hill here, so run many and keep the highest likelihood.',
  },
  {
    title: 'Soft assignments: trips that sit between routes',
    body: (
      <>
        <p>{`Now compare how the two methods answer "which route is this trip on?". k-means says one name, firmly. The mixture gives three probabilities. Most trips are clear: ${SURE_N} of ${N} are at least ${pct(UNSURE_T)} sure. But ${UNSURE.length} trips lie where two streaks overlap, and the model says so: its best guess for the three least sure is only ${unsure3}. They are ringed and drawn larger on the stage, and their colours stay a blend.`}</p>
        <p>{`That honesty is useful. ${UNSURE_KM_WRONG} of those ${UNSURE.length} trips are the ones k-means got wrong, so a low top probability is a good flag to send a case to a human, collect more data, or carry the probabilities forward instead of a hard label. Overall the mixture's hard labels (the largest probability) are wrong for ${N - Math.round(EM_MATCH * N)} trips, against ${KM_WRONG.length} for k-means.`}</p>
      </>
    ),
    stage: at('Soft', <GmmStoryMovie phase={5} />),
    takeaway: 'Soft membership flags the borderline cases that a hard label hides.',
  },
  {
    title: 'Singular collapse: a cloud that shrinks onto one trip',
    body: (
      <>
        <p>{`There is a trap in maximum likelihood. Put a fourth cloud exactly on one trip (the amber one) and let it shrink. Its bell gets taller and thinner, and the density it assigns to that one trip grows without limit, while all the other trips lose almost nothing. The purple curve on the stage shows the log-likelihood as that cloud's standard deviation drops: it first hovers around the honest three-cloud score (${f1(HONEST_LL)}, the dashed red line), then climbs without end, to ${f1(SPIKE_CURVE[SPIKE_CURVE.length - 1].ll)} at a standard deviation of 10^−4.6.`}</p>
        <p>{`EM does it by itself if allowed. Start the fourth cloud on that trip and run EM with almost no floor on the variances (10^−9): after ${col0.iters} rounds the cloud owns one trip, has weight ${pct(col0.w)} and a standard deviation of ${sdTxt(col0.sd)}, and the log-likelihood is ${f1(col0.ll)}, above the honest ${f1(HONEST_LL)}. The model looks better on paper and is useless: it has memorised one trip.`}</p>
        <p>{`The cure is a covariance floor, a small number added to every variance so a cloud can never be thinner than the square root of the floor. With floor ${col1.reg.toExponential(0).replace('e-', ' × 10^−')} the spike still pays (${f1(col1.ll)}) because its sd can reach ${sdTxt(col1.sd)}. With floor ${col2.reg}, a sd of ${sdTxt(col2.sd)} is the narrowest allowed and the score falls to ${f1(col2.ll)}, below the honest fit, so the shortcut no longer pays. Other guards: drop clouds whose weight falls below a few trips' worth, use fewer components, or use tied covariance. Choosing k by BIC (two steps on) also pushes back, since the extra cloud must earn its parameters.`}</p>
      </>
    ),
    stage: at('Collapse', <CollapseMovie />),
    takeaway: 'Likelihood rewards a cloud collapsed onto one point; a covariance floor makes the shortcut unprofitable.',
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
    stage: at('Shapes', <CovMovie />),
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
    stage: at('Choosing k', <BicMovie />),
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
    stage: at('Density', <DensityMovie />),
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
    stage: at('Spectral', <SpectralMovie />),
    takeaway: 'Spectral: neighbour graph, Laplacian, eigenvectors as coordinates, then k-means.',
  },
  {
    title: 'Building the similarity graph: neighbours or a bell of distance',
    body: (
      <>
        <p>Everything in spectral clustering depends on the graph, so look at how it is built. There are two common recipes. In the <b>k-nearest-neighbour</b> graph every point is linked to its k closest points. In the <b>RBF graph</b> every pair gets a weight that fades smoothly with distance, exp(−distance² / 2σ²): close points are strongly linked, far points hardly at all, and σ (sigma) says what counts as close.</p>
        <p>{`Pick crescents and move through the recipes. With 2 neighbours the graph breaks into ${gm('moons', 'knn2').comps} pieces, and clustering gets ${pct(gm('moons', 'knn2').match)}. With 5 it is one connected graph with only ${gm('moons', 'knn5').cross} links between the crescents: ${pct(gm('moons', 'knn5').match)}. With 25, ${gm('moons', 'knn25').cross} of the ${gm('moons', 'knn25').edges.length} links jump across and the answer drops to ${pct(gm('moons', 'knn25').match)}. The RBF weights tell the same story: σ = 0.3 gives ${pct(gm('moons', 'rbf0.3').match)}, σ = 0.7 gives ${pct(gm('moons', 'rbf0.7').match)}, σ = 2 gives ${pct(gm('moons', 'rbf2').match)}, because a large σ makes distant crescent points look like neighbours (${pct(gm('moons', 'rbf2').crossShare)} of all link weight crosses).`}</p>
        <p>{`On the rings the safe range is wider: 2 or 5 neighbours both give ${pct(gm('rings', 'knn5').match)}, but with 25 neighbours the inner ring links to the outer one (${gm('rings', 'knn25').cross} cross links) and the answer falls to ${pct(gm('rings', 'knn25').match)}, no better than a coin. So the knob is a choice about scale: small enough that links stay inside a group, large enough that each group stays in one piece.`}</p>
      </>
    ),
    stage: at('Graph', <GraphMovie />),
    takeaway: 'k neighbours or σ sets what counts as near: too small splits groups into pieces, too large glues them together.',
  },
  {
    title: 'The Laplacian: a number for how much a graph disagrees with itself',
    body: (
      <>
        <p>{`Here is why eigenvectors of this matrix find groups, on a graph small enough to read: two triangles of three nodes joined by one bridge link. W has a 1 where two nodes are linked, D is the diagonal of link counts, and L = D − W is the matrix on the stage (diagonal: how many links a node has; −1 where linked). Put one number on every node and compute x^T L x. It equals the sum, over links, of the squared difference of the two numbers at each end.`}</p>
        <Tex block>{String.raw`\mathbf x^{\top}L\,\mathbf x=\sum_{(i,j)\in\text{links}}(x_i-x_j)^2`}</Tex>
        <p>{`So x^T L x is small when linked nodes carry similar numbers. All ones gives exactly ${f2(toyOf('bridge', 'ones').form)}. Left +1 and right −1 gives ${f2(toyOf('bridge', 'split').form)}: only the bridge link joins different numbers, so only it counts (once, as 2² = 4). Alternating signs gives ${f2(toyOf('bridge', 'zigzag').form)}, because every link disagrees. The best nonconstant choice is eigenvector 2, which smoothly slides from one triangle to the other with total ${f2(toyOf('bridge', 'fiedler').form)}, exactly the second eigenvalue (${f2(TOY_VALS.bridge[1])}).`}</p>
        <p>{`Now press "bridge removed". The graph is two separate pieces, the split vector costs ${f2(toyOf('cut', 'split').form)}, and the eigenvalues are ${TOY_VALS.cut.map((v) => f2(Math.max(0, v))).join(', ')}: two zeros, one for each piece. That is the whole idea: an eigenvalue at or near zero belongs to a vector that is flat inside each group and only changes where few links exist.`}</p>
      </>
    ),
    stage: at('Laplacian', <ToyLaplacianMovie />),
    takeaway: 'x^T L x adds up squared differences across links; near-zero eigenvectors are flat within groups.',
  },
  {
    title: 'The eigenvectors that pull rings apart',
    body: (
      <>
        <p>{`Now the same idea on the real datasets (normalised Laplacian, ${NN_K} neighbours). Pick the rings and press eigenvector 1, 2, 3, 4. Each point is coloured by its value on that eigenvector, and the strip on the right sorts the values along a line, coloured by the true ring. Eigenvectors 1 and 2 have eigenvalues ${f3(Math.max(0, eigR.byJ[0].val))} and ${f3(Math.max(0, eigR.byJ[1].val))}, because the graph has two pieces. On both, the two rings do not overlap: the ring averages are ${f3(eigR.byJ[1].m0)} and ${f3(eigR.byJ[1].m1)} on eigenvector 2, with a spread inside a ring of only ${f3(eigR.byJ[1].within)}. Eigenvectors 3 and 4 wiggle around each ring and mix both, so they say nothing about which ring a point is on.`}</p>
        <p>{`Crescents are a bit less clean because there is a leak of ${gm('moons', 'knn5').cross} links. Eigenvector 2 (eigenvalue ${f3(eigM.byJ[1].val)}) is the one that separates them, with averages ${f3(eigM.byJ[1].m0)} and ${f3(eigM.byJ[1].m1)} against a spread of ${f3(eigM.byJ[1].within)}${eigM.byJ[1].split ? ', and no overlap' : ''}; eigenvector 1 is nearly constant and carries almost nothing (its groups differ by ${f3(eigM.byJ[0].gap)}).`}</p>
        <p>{`The last pill plots every point at its coordinates on the first two eigenvectors (a rescaled version of these is what k-means actually sees). The curved crescents and the concentric rings have become compact clumps, and plain k-means in this plane is easy: ${pct(eigM.match)} on the crescents and ${pct(eigR.match)} on the rings, against ${pct(eigM.kmMatch)} and ${pct(eigR.kmMatch)} for k-means on the original points. The labels are then copied back to the original positions.`}</p>
      </>
    ),
    stage: at('Eigenvectors', <EigenMovie />),
    takeaway: 'Low-eigenvalue eigenvectors give each group its own value; k-means then sees compact clumps.',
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
    stage: at('Eigengap', <EigengapMovie />),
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
    stage: at('Compare', <CompareMovie />),
    takeaway: 'Pick the method by the shape of the groups: ellipses → GMM, chains and rings → spectral.',
  },
];

export default function LcGmmSpectralClustering({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
