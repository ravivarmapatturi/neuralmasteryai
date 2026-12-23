import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ExpMovie, LoopMovie, SelMovie, SimMovie } from '../three/learn/EflMoviesA';
import { ClipMovie, IpsMovie, NoiseMovie, PropMovie } from '../three/learn/EflMoviesB';
import { BubMovie, CostMovie, DivMovie, OpeMovie } from '../three/learn/EflMoviesC';
import {
  CAND_IPS, CLIP, D_GINI, E_COST, E_EPS, E_GREEDY, IPS, IPS2, IPS_CLIP, LOG_TOT, PR_OTHER, PR_TOP, SIM, SNIPS, STUDY, TRUTH, S_LOGGED, S_TRUE, X_RATE, BUB, BUB_MIX, f2, f3, pc,
} from '../three/learn/eflStoryData';

const FLOW = ['The loop', 'Simulation', 'Exposure', 'Selection', 'Propensity', 'IPS', 'Clipping', 'Noise', 'Evaluation', 'Exploration', 'Diversity', 'Bubbles', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="exploration and feedback loops flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const S20 = STUDY.n20, S200 = STUDY.n200;

const STEPS: LessonStep[] = [
  {
    title: 'A ranker that trains on its own clicks',
    body: (
      <>
        <p className="lsn-definition">A <b>feedback loop</b> in recommendation appears when a model is retrained on the clicks that its own lists produced. What it shows decides what it can learn, and what it learns decides what it shows next.</p>
        <p><b>In plain words:</b> a shop that only stocks what sold last week will never learn what else would have sold.</p>
        <p>Take four items, A to D, and a ranker that always shows the one with the most clicks so far. A starts with 12 clicks, C with 9. Each round it shows A to 100 people; A converts at 0.10, so ten more clicks arrive and A pulls further ahead. After three rounds A has 42 clicks and C still has 9. Yet C is the best item, at 0.15, and one showing would have lifted it to 24, past A&rsquo;s starting 12. The ranker never found out, because the only evidence it collects is about what it already shows.</p>
        <p>Everything below is this loop seen from different sides: how fast it freezes, what biases it puts into the log, how to correct the log, and how to buy fresh information on purpose. The click-and-reward machinery for choosing between options with unknown payoff is in <L to="reinforcement-learning/bandits">bandits</L>; the recommenders being trained are in <L to="search-ranking-recommendations/recommendation-foundations">recommendation foundations</L>.</p>
      </>
    ),
    stage: at(0, <LoopMovie />),
    takeaway: 'You only learn about what you show; the best item can stay at 9 clicks forever.',
  },
  {
    title: 'Simulating the loop',
    body: (
      <>
        <p>To see the loop run, here is a small seeded world: 20 items with hidden click rates between 0.02 and 0.14, a list of three slots that people look at with chances 1.0, 0.6 and 0.35, and 100 requests per round. Every item first gets a made-up history of 20 views. In the worked round, item 2 collected 4 clicks, items 8 and 18 collected 3 each, and the best item, number 4 at 0.14, got a single click by bad luck. The ranker sorts by clicks and shows 2, 8, 18. That list earns about 17 clicks per 100 requests (9 + 4.8 + 3.15), where the best three items would earn 26. Meanwhile the other 17 items earn nothing, so next round the list is the same.</p>
        <p>{`Across 200 seeded runs the picture is blunter than the textbook story. A ranker that sorts by click count does not drift gradually into concentration: it freezes at once. The Gini of exposure (0 is perfectly even, 1 is one item takes all) is ${f2(SIM.pop.gini[0])} after round 1 and ${f2(SIM.pop.gini[12])} after round 100, and only ${f2(SIM.pop.cov, 1)} items of 20 are ever shown. The best item sits in the top two in ${pc(SIM.pop.bestFinalTop)} of runs, which is luck of the first history and nothing else.`}</p>
        <p>{`Ranking by click rate instead (clicks over views, lightly smoothed) behaves better: shown items lose their lucky streak, unshown ones can overtake them, and the best item reaches the top two in ${pc(SIM.ctr.bestFinalTop)} of runs. Even so the Gini first falls to ${f2(Math.min(...SIM.ctr.gini))} and then climbs back to ${f2(SIM.ctr.gini[12])}: the loop reasserts itself. These are made-up rates and a stylised ranker, so read the shapes, not the decimals.`}</p>
      </>
    ),
    stage: at(1, <SimMovie />),
    takeaway: `Counts freeze the list in one round (Gini ${f2(SIM.pop.gini[0])}); rates repair part of it.`,
  },
  {
    title: 'Exposure bias: clicks follow position',
    body: (
      <>
        <p className="lsn-definition"><b>Exposure bias</b> is the gap between how often an item was looked at and how appealing it is. A click needs a look first, so the click log mixes appeal with position.</p>
        <p>{`Two items, X and Y, are equally appealing: 0.20 of the people who look at them click. X sits in slot 1, which people look at with chance 1.0, and Y in slot 3, looked at with chance 0.35 (made-up chances). Over 1000 requests X collects 200 clicks and Y 70. A model that reads raw click rates sees ${f3(X_RATE[0])} against ${f3(X_RATE[1])} and concludes X is about 2.9 times better, so it keeps X on top, which keeps earning X the clicks that justify it.`}</p>
        <p>The repair divides each item&rsquo;s clicks by how often it was looked at: 200 / 1000 = 0.20 and 70 / 350 = 0.20, equal again. That needs the look chance per slot, and the only clean way to measure it is to randomise positions for a small share of traffic, which is where exploration comes back in. How position enters ranking quality metrics is covered in <L to="search-ranking-recommendations/ranking-fundamentals">ranking fundamentals</L>.</p>
      </>
    ),
    stage: at(2, <ExpMovie />),
    takeaway: 'Raw clicks mix appeal with position; divide by the look chance to separate them.',
  },
  {
    title: 'Selection bias: the log is not a random sample',
    body: (
      <>
        <p className="lsn-definition"><b>Selection bias</b> means the people (or requests) in the log were chosen by the old system, so the log describes them and not everyone.</p>
        <p>{`Suppose fans, 40% of users, like item B at 0.30 while everyone else likes it at 0.05; item A is liked at 0.20 by all. The old policy showed B to 90% of fans and to only 10% of the others. Out of 1000 requests, 360 fans and 60 others saw B and produced 108 and 3 clicks. The logged rate of B is 111 / 420 = ${f3(S_LOGGED)}, which beats A. But across all users B’s rate is 0.4 × 0.30 + 0.6 × 0.05 = ${f3(S_TRUE)}, which loses to A. A model trained on the log would promote B to everyone and be disappointed.`}</p>
        <p>The fix is to weight each click by one over the chance it was shown: 108 / 0.9 + 3 / 0.1 = 150 weighted clicks over 1000 requests gives 0.150, exactly the true rate. Two things follow. The chance must be recorded when the list is served, and a chance of exactly zero cannot be repaired, because that group left no data at all. Both are the subject of the next steps.</p>
      </>
    ),
    stage: at(3, <SelMovie />),
    takeaway: `Logged B ${f3(S_LOGGED)} against truth ${f3(S_TRUE)}: who got shown it was not random.`,
  },
  {
    title: 'Logging propensities',
    body: (
      <>
        <p className="lsn-definition">A <b>propensity</b> is the probability, at the moment of serving, that the policy would show a given item. Logging it is what turns a biased log into something that can be corrected.</p>
        <p>{`Take a four-item ranker that shows its best item, B, but replaces 10% of requests with a uniformly random item (ε = 0.1). B is shown with chance 0.9 + 0.1 / 4 = ${f3(PR_TOP)}; each other item with chance 0.1 / 4 = ${f3(PR_OTHER)}. The four chances add to 1.000, a useful sanity check on any logged propensity column. A click on a rarely shown item then carries weight 1 / ${f3(PR_OTHER)} = 40, a click on B only 1.08.`}</p>
        <p>The chance must be written at serving time, next to the request, the slate with slots, the policy version and the click. Reconstructing it later from a changed model is unreliable. Note too that a fully deterministic policy gives chance 1 to what it showed and 0 to everything else: perfect logs of nothing but its own habits. A little randomness in serving is what makes the log useful for any other question.</p>
      </>
    ),
    stage: at(4, <PropMovie />),
    takeaway: `With ε = 0.1 over 4 items: B ${f3(PR_TOP)}, each other ${f3(PR_OTHER)}; write the chance down.`,
  },
  {
    title: 'Inverse propensity scoring by hand',
    body: (
      <>
        <p className="lsn-definition"><b>Inverse propensity scoring (IPS)</b> estimates how a different policy would have done, using only a log from the old one, by weighting each logged click with new chance over old chance.</p>
        <Tex block>{String.raw`\hat V(\pi_{\text{new}}) = \frac{1}{N}\sum_{t=1}^{N} \frac{\pi_{\text{new}}(a_t)}{\pi_{\text{old}}(a_t)}\, c_t`}</Tex>
        <p>{`A made-up log of ${LOG_TOT} requests: item A shown 11 times with 3 clicks, B 6 times with 2 clicks, C 3 times with 1 click. The old policy’s chances are 0.6, 0.3, 0.1; the new policy would use 0.2, 0.3, 0.5. Weights are 0.2 / 0.6 = 0.333, 0.3 / 0.3 = 1.000 and 0.5 / 0.1 = 5.000. Weighted clicks: 3 × 0.333 + 2 × 1 + 1 × 5 = 8, and 8 / ${LOG_TOT} = ${f3(IPS)}. The plain click rate of the log, 6 / 20 = 0.300, is something else: it describes the old policy.`}</p>
        <p>{`Why does it work? Take the expected weighted click for each item: old chance × weight × true rate. With made-up true rates 0.25, 0.30, 0.35 that is 0.6 × 0.333 × 0.25 = 0.050, 0.090 and 0.175, summing to ${f3(TRUTH)}. The old chances cancel against the denominators, leaving the new chances times the true rates. Averaged over many logs, IPS is exactly the new policy’s click rate.`}</p>
      </>
    ),
    stage: at(5, <IpsMovie />),
    takeaway: `IPS = 8 / 20 = ${f3(IPS)} against a made-up truth of ${f3(TRUTH)}; unbiased on average.`,
  },
  {
    title: 'Clipping and self-normalising',
    body: (
      <>
        <p>{`Look again at the sum: C’s single click carries weight 5, five of the eight weighted clicks. If C had been clicked zero times, the estimate would have been 0.15; with two clicks, 0.65. A few rare rows decide everything. Two common remedies tame this.`}</p>
        <p>{`Clipping caps each weight, here at ${CLIP}: C’s 5 becomes 3, the weighted clicks become 1 + 2 + 3 = 6, and the estimate is 6 / ${LOG_TOT} = ${f3(IPS_CLIP)}. Self-normalising keeps the weights but divides by their sum instead of by N: the sum is 11 × 0.333 + 6 × 1 + 3 × 5 = 24.667, so the estimate is 8 / 24.667 = ${f3(SNIPS)}. Plain IPS gave ${f3(IPS)}; the made-up truth is ${f3(TRUTH)}.`}</p>
        <p>{`Neither is free. Clipping changes the expectation: 0.6 × 0.333 × 0.25 + 0.3 × 1 × 0.30 + 0.1 × 3 × 0.35 = 0.245, below ${f3(TRUTH)}, so it is biased low in exchange for a smaller spread. Self-normalising is a weighted average of observed clicks, so it can never exceed the largest click rate observed, a property plain IPS lacks (it reached ${f2(S20.ips.max)} in one of 500 small logs).`}</p>
      </>
    ),
    stage: at(6, <ClipMovie />),
    takeaway: `Clipped ${f3(IPS_CLIP)}, SNIPS ${f3(SNIPS)}, plain ${f3(IPS)}: stability traded against bias.`,
  },
  {
    title: 'How noisy are these estimates?',
    body: (
      <>
        <p>{`One log is one draw of luck. Another 20-row log from the same policy, with A shown 12 times (4 clicks), B 6 times (1 click) and C twice (0 clicks), gives weighted clicks 4 × 0.333 + 1 + 0 = 2.333 and an IPS of ${f3(IPS2)}. The first log said ${f3(IPS)}, the truth is ${f3(TRUTH)}. Same method, same policy, and the answers differ by a factor of three.`}</p>
        <p>{`So generate many logs and measure the spread. In 500 seeded logs of 20 requests, plain IPS averages ${f3(S20.ips.mean)} (near the truth, as promised) but with a spread of ${f3(S20.ips.sd)}; clipping averages ${f3(S20.clipped.mean)} with ${f3(S20.clipped.sd)}; SNIPS ${f3(S20.snips.mean)} with ${f3(S20.snips.sd)}. Judged by typical error against the truth (RMSE), clipping is best on 20 rows: ${f3(S20.clipped.rmse)} against ${f3(S20.ips.rmse)}.`}</p>
        <p>{`With 200-row logs the ranking changes. IPS error falls to ${f3(S200.ips.rmse)} and SNIPS to ${f3(S200.snips.rmse)}, but clipping stays stuck near ${f3(S200.clipped.rmse)} because its bias does not shrink with more data. The honest summary: there is no best estimator, only a trade between bias and noise that depends on how much log you have and how small your smallest propensity is. The logs here are simulated from made-up rates.`}</p>
      </>
    ),
    stage: at(7, <NoiseMovie />),
    takeaway: `Two logs, ${f3(IPS2)} and ${f3(IPS)}; RMSE at 20 rows ${f3(S20.ips.rmse)} (IPS) vs ${f3(S20.clipped.rmse)} (clipped).`,
  },
  {
    title: 'Evaluating a new policy offline',
    body: (
      <>
        <p>{`Now use the estimator for its purpose: choosing between candidate policies without serving them. On the same 20-row log, a policy that always shows A has weight 1 / 0.6 = 1.667, so 3 clicks give 5 weighted clicks and ${f3(CAND_IPS[0])}. The mixed policy from before gives ${f3(CAND_IPS[1])}. A policy that always shows C has weight 10, so its one click becomes 10 weighted clicks and ${f3(CAND_IPS[2])}. The order from the estimates, C then the mix then A, matches the order of the made-up true rates 0.35, 0.315, 0.25.`}</p>
        <p>Do not take that match as a guarantee. The C estimate rests on a single click; a different log could reverse it, as the last step showed. The sensible use of an offline estimate is as a filter: score many candidate ideas cheaply, discard the clearly worse ones, and send the survivors to a live test on a slice of real traffic.</p>
        <p>One condition is non-negotiable, called overlap: the new policy may only choose actions the old one could have chosen. If it wants an item the old policy never showed, the chance in the denominator is zero and there is nothing to weight. That is exactly the reason the old policy has to keep some randomness in it.</p>
      </>
    ),
    stage: at(8, <OpeMovie />),
    takeaway: 'Offline estimates shortlist policies; overlap is required; the live test decides.',
  },
  {
    title: 'Exploring in production, and what it costs',
    body: (
      <>
        <p>{`Exploration is how the log gets its randomness. Take four items with click rates 0.20, 0.15, 0.10 and 0.05 (made up). Always showing the best yields ${f3(E_GREEDY)} clicks per request. If ${f2(E_EPS * 100, 0)}% of requests show a random item instead, the mixed rate is 0.9 × 0.200 + 0.1 × 0.125 = 0.1925, so exploring costs ${f3(E_COST)} clicks per request, 3.75% of the clicks. In return each item has a 0.025 chance of being shown, so every logged row can be reweighted.`}</p>
        <p>{`The seeded world makes the same point less comfortably. A random third slot on a click-count ranker cost clicks (${f3(SIM.slot.ctrLast20)} against ${f3(SIM.pop.ctrLast20)}) and gained nothing: the exploration clicks were too few to lift any item past the incumbents, because a count ranker does not compare items fairly. Pairing the random slot with a click-rate ranker did show all 20 items and put the best item on top at some point in ${pc(SIM.ctrslot.bestEverTop)} of runs against ${pc(SIM.ctr.bestEverTop)} without it, but its click rate over the last 20 rounds was ${f3(SIM.ctrslot.ctrLast20)} against ${f3(SIM.ctr.ctrLast20)}. In 100 rounds the exploration did not pay for itself in clicks. What it bought was coverage and a log that can be evaluated.`}</p>
        <p>There are other ways to explore. Thompson sampling draws a plausible rate for each item and shows the highest, exploring in proportion to doubt, so its cost shrinks as the model learns (worked in <L to="reinforcement-learning/bandits">bandits</L>). Randomised positions shuffle the slots for one or two percent of traffic, which is what measures the look chances from step 3. All three buy information with today&rsquo;s clicks.</p>
      </>
    ),
    stage: at(9, <CostMovie />),
    takeaway: `10% random costs ${f3(E_COST)} per request here; in the runs it paid in data, not in clicks.`,
  },
  {
    title: 'Measuring diversity: Gini and coverage',
    body: (
      <>
        <p className="lsn-definition"><b>Gini</b> of exposure measures how unevenly impressions are spread over items: 0 when every item gets the same, near 1 when one item gets almost all. <b>Coverage</b> is the share of the catalogue that gets a meaningful amount of exposure.</p>
        <p>{`Five items with 70, 15, 10, 3 and 2 impressions. Sort them: 2, 3, 10, 15, 70. For the i-th smallest value x, multiply by (2i − 5 − 1): that gives −4 × 2, −2 × 3, 0 × 10, 2 × 15 and 4 × 70, that is −8, −6, 0, 30, 280, summing to 296. Divide by n × total = 5 × 100: Gini = ${f3(D_GINI[0])}. With a 5% threshold (made up), three of five items have enough exposure, so coverage is 0.60. After exploring the counts are 40, 20, 15, 13, 12; the same arithmetic gives 126 / 500 = ${f3(D_GINI[1])} and coverage 1.00.`}</p>
        <p>{`In the seeded loop, after 100 rounds the Gini was ${f2(SIM.pop.gini[12])} for the count ranker, ${f2(SIM.ctr.gini[12])} for the rate ranker and ${f2(SIM.slot.gini[12])} for either ranker with a random slot, which also showed all 20 items. Gini says how evenly attention is spread, not whether the spread is useful, so read it next to the click rate and not instead of it.`}</p>
      </>
    ),
    stage: at(10, <DivMovie />),
    takeaway: `Gini ${f3(D_GINI[0])} before, ${f3(D_GINI[1])} after exploring; coverage 0.60 to 1.00.`,
  },
  {
    title: 'Filter bubbles',
    body: (
      <>
        <p className="lsn-definition">A <b>filter bubble</b> is the narrowing of what one user sees because the feed keeps reinforcing what they already clicked.</p>
        <p>{`A user likes science at 0.5, cooking at 0.3 and music at 0.2 (made-up appeal) and the feed starts at 40%, 40%, 20%. If the next feed simply follows the click shares, which are proportional to feed times appeal, round 1 gives 0.20, 0.12, 0.04, total 0.36, so the feed becomes ${BUB[1].map(f3).join(', ')}. Round 2 gives ${BUB[2].map(f3).join(', ')} and round 3 ${BUB[3].map(f3).join(', ')}. Music fell from 20% to ${pc(BUB[3][2], 1)} in three rounds even though the user never stopped liking it.`}</p>
        <p>{`Run it for 12 rounds and science is ${pc(BUB[12][0], 1)} of the feed. Forcing 20% of every feed to be spread evenly across topics stops the slide: the feed settles at ${BUB_MIX[12].map(f3).join(', ')}, all three topics stay visible, and science loses about a quarter of its share. This is a deliberately stylised model; real feeds blend many signals and users do wander, but the narrowing pressure is the same, and the repair is the same kind of thing as exploration: reserve part of the list for variety.`}</p>
      </>
    ),
    stage: at(11, <BubMovie />),
    takeaway: `Music 20% to ${pc(BUB[3][2], 1)} in 3 rounds; a 20% even floor holds it at ${pc(BUB_MIX[12][2], 1)}.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is a feedback loop in recommendation, and why is it a problem?</dt><dd>The model trains on clicks from its own lists, so what it shows decides what it learns. Unshown items collect no evidence and stay hidden, even when they are better, as item C stayed at 9 clicks while A climbed to 42.</dd></dl>
        <dl className="lsn-qa"><dt>Exposure bias versus selection bias?</dt><dd>Exposure bias is about position: clicks scale with how often a slot is looked at, so equal items look unequal. Selection bias is about who was shown what: the log covers the audience the old policy picked, so its click rate for an item need not hold for everyone.</dd></dl>
        <dl className="lsn-qa"><dt>Why log propensities?</dt><dd>The weight on every logged click is new chance over old chance. Without the old chance recorded at serving time you cannot reweight the log, and a deterministic policy gives chance 0 to everything it did not show.</dd></dl>
        <dl className="lsn-qa"><dt>Walk through IPS, and why is it noisy?</dt><dd>Weight each click by new chance over old chance and divide by N; in expectation that is the new policy&rsquo;s rate. Rare actions get large weights, so a few clicks decide the estimate: the same policy gave 0.117 and 0.400 on two small logs.</dd></dl>
        <dl className="lsn-qa"><dt>Clipping versus self-normalising?</dt><dd>Clipping caps the weights: smaller spread, but biased and the bias does not shrink with more data. Self-normalising divides by the sum of weights: slightly biased, never outside the observed click range. Choose by how much log you have and how small your smallest propensity is.</dd></dl>
        <dl className="lsn-qa"><dt>How do you explore without wrecking the product, and how do you know it worked?</dt><dd>Reserve a small share of slots or traffic (ε-greedy, Thompson sampling, randomised positions), log the chances, and track coverage and Gini next to click rate. Expect a short-term click cost; in our seeded runs it bought coverage and evaluable data, not extra clicks within 100 rounds. For the rankers being trained see <L to="search-ranking-recommendations/recommendation-foundations">recommendation foundations</L> and for choosing among uncertain options <L to="reinforcement-learning/bandits">bandits</L>.</dd></dl>
      </>
    ),
    stage: at(12, <LoopMovie />),
    takeaway: 'Loop, two biases, propensities, IPS and its noise, exploration cost, diversity, bubbles.',
  },
];

export default function LcExplorationFeedbackLoops({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
