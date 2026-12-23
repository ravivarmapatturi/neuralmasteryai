import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { EpsilonMovie, EstimateMovie, GreedyMovie, ProblemMovie } from '../three/learn/BandMovies1';
import { CurvesMovie, RegretMovie, ThompsonMovie, UcbMovie } from '../three/learn/BandMovies2';
import { AbMovie, BoardMovie, ContextMovie, DriftMovie } from '../three/learn/BandMovies3';
import {
  AB_REGRET, CTX, DR, CTX_BEST_AWARE, CTX_BEST_BLIND, DRIFT_TRACK, EPS, ETC, EST, GAP, GR5_MEAN, HE, HG, HT, HU, MEANS, NRUN, P, RG_SUM, STY, UCB_C, at, n2, n3, sharePct,
} from '../three/learn/bandStoryData';

const FLOW = ['Explore vs exploit', 'Estimate', 'Greedy', 'ε-greedy', 'UCB', 'Thompson', 'Regret', 'Curves', 'Context', 'Drift', 'A/B test', 'Check'];
const flow = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Bandits flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const g = P.greedy, e = P.eps01, u = P.ucb, ts = P.ts;
const m1 = (c: number[]) => at(c, 1000);
const ucbS = HU[3], ucbT = HU[9], cnt3 = HG.slice(0, 12).filter((s) => s.a === 2).length;
const hp = (s: (typeof HT)[number]) => s.abAfter!;
const sl = (c: number[]) => (at(c, 1000) - at(c, 500)) / 500;
const [Ta, Tb] = HT[99].abAfter![2], M3 = Ta / (Ta + Tb), S3 = Math.sqrt((Ta * Tb) / ((Ta + Tb) ** 2 * (Ta + Tb + 1)));
const mGap = (GAP[0] + GAP[1] + GAP[2]) / 3;

const STEPS: LessonStep[] = [
  {
    title: 'Explore or exploit: the problem in three pulls',
    body: (
      <>
        <p className="lsn-definition">A <b>multi-armed bandit</b> is the simplest reinforcement-learning problem: you repeatedly choose one of several options (arms), see a reward for that choice only, and want the largest total reward. The tension is <b>exploration</b> (trying an arm to learn about it) against <b>exploitation</b> (pulling the arm that looks best so far). It is RL with a single state, so no action changes what comes next. For the full RL setting see <a href="/docs/reinforcement-learning/rl-fundamentals">RL fundamentals</a>.</p>
        <p>{`Our whole lesson uses one bandit with three arms, say three headlines, each of which pays 1 (a click) or 0. Their true click rates are ${n2(MEANS[0])}, ${n2(MEANS[1])} and ${n2(MEANS[2])}, and nobody tells the learner. We pull each arm once and get ${HG[0].r}, ${HG[1].r} and ${HG[2].r}. The estimate is now Q = (1, 0, 0) and a greedy learner would pick arm 1 again. That is a mistake: arm 1 is the worst arm and arm 3, the best, just had an unlucky draw.`}</p>
        <p>{`Why three pulls say so little: one pull of an arm with click rate μ has spread √(μ(1−μ)), which is ${n2(Math.sqrt(0.21))} for arm 1 and ${n2(Math.sqrt(0.24))} for arm 3, as large as the gaps we want to measure. Every wrong pull has a price, the gap Δ = 0.6 − μ: ${n2(GAP[0])} for arm 1 and ${n2(GAP[1])} for arm 2, so 100 pulls of arm 1 lose ${n2(GAP[0] * 100, 0)} clicks. Learning is not free, and not learning is not free either.`}</p>
      </>
    ),
    stage: flow(0, <ProblemMovie />),
    takeaway: 'Few pulls are noisy; each wrong pull costs its gap Δ.',
  },
  {
    title: 'Estimating an arm: sample average and the incremental update',
    body: (
      <>
        <p>{`Take arm 3 and its first five pulls, which pay ${EST.map((r) => r.r).join(', ')}. The sample average after five pulls is (${EST.map((r) => r.r).join(' + ')}) / 5 = ${n2(EST[4].avg)}. The same number comes out without keeping the list, with the incremental rule Q ← Q + (r − Q) / n: after pull 1, Q = 0 + (0−0)/1 = 0; after pull 2, Q = 0 + (1−0)/2 = 0.5; after pull 3, 0.5 + (1−0.5)/3 = ${n2(EST[2].Q)}; after pull 4, ${n2(EST[2].Q)} + (0−${n2(EST[2].Q)})/4 = ${n2(EST[3].Q)}; after pull 5, ${n2(EST[3].Q)} + (0−${n2(EST[3].Q)})/5 = ${n2(EST[4].Q)}. Only Q and the count n are stored.`}</p>
        <Tex block>{String.raw`Q_{n} = Q_{n-1} + \frac{1}{n}\,(r_n - Q_{n-1})`}</Tex>
        <p>{`More pulls make the estimate steadier. Its typical error is √(0.6 × 0.4 / n): ${n2(Math.sqrt(0.24 / 5))} at n = 5, ${n2(Math.sqrt(0.24 / 100))} at n = 100, so four times the data halves the error. Write the rule as Q ← Q + α (r − Q). With α = 1/n every reward weighs the same, 0.1 each over ten pulls. With a constant α = 0.1 the newest weighs 0.1, the oldest of ten only ${n3(0.1 * 0.9 ** 9)}, and ${n3(0.9 ** 10)} of the weight still sits on the starting value. A constant step forgets; we need that again in the non-stationary step.`}</p>
      </>
    ),
    stage: flow(1, <EstimateMovie />),
    takeaway: 'Q ← Q + (r − Q)/n is the sample average without the list; a constant α forgets the past.',
  },
  {
    title: 'Greedy: always pull the best-looking arm',
    body: (
      <>
        <p>{`Greedy pulls the arm with the largest Q, after one pull of each. Run it on the same luck (stream seed 7). After the first three pulls Q = (1, 0, 0), so pull 4 is arm 1, which pays ${HG[3].r} and keeps Q₁ = ${n2(HG[3].Q[0])}. Pull 5 is arm 1 again and Q₁ becomes ${n2(HG[4].Q[0])}, pull 6 ${n2(HG[5].Q[0])}, and so on. Arm 3 is out of sight: in 12 pulls it was pulled ${cnt3} time. Its estimate stays 0, and no amount of waiting corrects it, because estimates change only for arms that are pulled.`}</p>
        <p>{`This is a property of greedy, not bad luck in one run. We played ${NRUN} runs of 1000 pulls with fixed seeds and counted the runs in which the best arm received fewer than 10% of the pulls: ${sharePct(g.stuck)}% of them. Averaged over all runs greedy gave arm 3 only ${sharePct(g.share[2])}% of its pulls, and its regret at 1000 pulls is ${n2(m1(g.mean), 1)}, the worst of the four methods we try. Greedy exploits an estimate that it never gives itself the chance to improve.`}</p>
      </>
    ),
    stage: flow(2, <GreedyMovie />),
    takeaway: 'Greedy can lock onto a worse arm because only pulled arms change their estimate.',
  },
  {
    title: 'ε-greedy: explore a little, on purpose',
    body: (
      <>
        <p>{`ε-greedy adds one rule: draw a random number u; if u < ε pull a random arm, otherwise pull the greedy one. With ε = ${EPS} and the same arm luck, the run explores at t = ${HE.filter((s) => s.explore).map((s) => s.t).join(' and ')} of the first 10 pulls (u = ${HE.filter((s) => s.explore).map((s) => n2(s.u!)).join(' and ')}, both below ${EPS}), the exploring pull at t = ${HE.find((s) => s.explore)!.t} goes to arm ${HE.find((s) => s.explore)!.a + 1}. That one random pull gives arm 3 a second reward (Q₃ = ${n2(HE.find((s) => s.explore)!.Q[2])}), enough to start it on the way.`}</p>
        <p>{`Over ${NRUN} seeded runs ε = ${EPS} gives regret ${n2(m1(e.mean), 1)} at 1000 pulls against ${n2(m1(g.mean), 1)} for greedy, and only ${sharePct(e.stuck)}% of its runs get stuck. The size of ε matters: ε = 0.01 gives ${n2(m1(P.eps001.mean), 1)} and ε = 0.3 gives ${n2(m1(P.eps03.mean), 1)}. It also carries a built-in cost. A random arm has a mean gap of (${n2(GAP[0])} + ${n2(GAP[1])} + 0)/3 = ${n3(mGap)}, so exploring a fraction ε of the time loses about ε × ${n3(mGap)} = ${n3(EPS * mGap)} per pull, ${n2(EPS * mGap * 1000, 1)} over 1000 pulls, however well it has learned. From t = 500 to 1000 its curve rose by ${n2(m1(e.mean) - at(e.mean, 500), 1)} more: regret grows linearly for ever.`}</p>
      </>
    ),
    stage: flow(3, <EpsilonMovie />),
    takeaway: 'ε-greedy fixes lock-in with random pulls, but pays ε × mean gap per pull for ever.',
  },
  {
    title: 'UCB: an optimism bonus, worked by hand',
    body: (
      <>
        <p>{`Instead of exploring at random, UCB (upper confidence bound) adds a bonus for being unsure: score = Q + c √(ln t / n), with c = ${UCB_C}. At t = 4, each arm has n = 1, and ln 4 = ${n3(Math.log(4))}, so the bonus is √${n3(Math.log(4))} = ${n2(ucbS.score![1])} for every arm. The scores are ${ucbS.score!.map((v) => n2(v)).join(', ')}, and arm 1, with Q = 1, wins. At t = 10 the counts are n = (${ucbT.nb.join(', ')}) and ln 10 = ${n3(Math.log(10))}. The scores are ${ucbT.score!.map((v) => n2(v)).join(', ')}: arm ${ucbT.a + 1} wins because the arms pulled least carry the biggest bonuses.`}</p>
        <Tex block>{String.raw`a_t = \arg\max_a \left[\, Q_a + c\sqrt{\tfrac{\ln t}{n_a}} \,\right]`}</Tex>
        <p>{`The bonus shrinks as n grows (ln t grows slowly, n grows fast), so a good arm is chosen more and more by its Q while a doubtful arm still gets looked at now and then. Over ${NRUN} seeded runs UCB was never stuck (${sharePct(u.stuck)}% of runs), with regret ${n2(m1(u.mean), 1)} at 1000 pulls. Honest comparison: ε = 0.1 reaches ${n2(m1(e.mean), 1)}, slightly better at this horizon (another c would move this). Between pulls 500 and 1000 the two curves rise at almost the same rate (${n3(sl(u.mean))} and ${n3(sl(e.mean))} per pull), so at this horizon neither has pulled away. The theory is that UCB's regret grows only like ln t, so its slope keeps falling, while a fixed ε keeps paying about ${n3(EPS * mGap)} per pull for exploring; that difference would show on a longer run, which we did not run. The value of c is a tuning knob.`}</p>
      </>
    ),
    stage: flow(4, <UcbMovie />),
    takeaway: 'UCB explores where uncertainty is large; the bonus c√(ln t / n) melts as n grows.',
  },
  {
    title: 'Thompson sampling: Beta posteriors updated by hand',
    body: (
      <>
        <p>{`Thompson sampling keeps, for each arm, a belief about its click rate: Beta(α, β), where α − 1 counts clicks and β − 1 counts non-clicks. Every arm starts at Beta(1, 1), which says "any rate is equally likely". Each round it draws one random rate from each belief and pulls the arm with the largest draw. At t = 1 the draws were ${HT[0].samp!.map((v) => n2(v)).join(', ')} (random, seeded), so arm ${HT[0].a + 1} is pulled; its reward is ${HT[0].r}, so its belief moves to Beta(${hp(HT[0])[HT[0].a].join(', ')}). The update is just α += r, β += 1 − r. After four pulls the means α/(α+β) are ${hp(HT[3]).map(([a, b]) => n2(a / (a + b))).join(', ')}.`}</p>
        <p>{`Beliefs narrow with data, and they are only as good as the luck behind them. After 100 pulls of this seeded run arm 3 is Beta(${hp(HT[99])[2].join(', ')}), mean ${n2(M3)} and spread ${n3(S3)}: its true 0.6 is ${n2((0.6 - M3) / S3, 1)} spreads away, because the first draws on arm 3 were poor. Arm 2 is Beta(${hp(HT[99])[1].join(', ')}), a narrow hump near its true 0.5, so this run settles on arm 2. A wide belief sometimes draws high and gets tried; a narrow low belief rarely does. That is the whole exploration rule, and no ε or c is needed. Over ${NRUN} seeded runs such unlucky starts are rare (stuck in ${sharePct(ts.stuck)}% of them): regret ${n2(m1(ts.mean), 1)} at 1000 pulls against ${n2(m1(u.mean), 1)} for UCB and ${n2(m1(e.mean), 1)} for ε = 0.1, the lowest here, with arm 3 getting ${sharePct(ts.share[2])}% of the pulls.`}</p>
      </>
    ),
    stage: flow(5, <ThompsonMovie />),
    takeaway: 'Thompson: sample a rate from each Beta belief, pull the highest, update α, β.',
  },
  {
    title: 'Regret: what we are minimising',
    body: (
      <>
        <p>{`Regret is the reward you gave up by not always pulling the best arm. Each pull costs μ* − μ(arm). In the greedy run from step 3 the first seven pulls cost ${HG.slice(0, 7).map((s) => n2(GAP[s.a])).join(', ')}, so after seven pulls R = ${n2(HG.slice(0, 7).reduce((a, s) => a + GAP[s.a], 0))}. After 12 pulls R = ${n2(RG_SUM)}, and the same total comes out grouped by arm: ${GAP.map((d, a) => `${n2(d)} × ${HG.filter((s) => s.a === a).length}`).join(' + ')} = ${n2(RG_SUM)}. Here regret is measured with the true means (pseudo-regret), not with the random rewards.`}</p>
        <Tex block>{String.raw`R_T = \sum_{t=1}^{T}\left(\mu^* - \mu_{a_t}\right) = \sum_a \Delta_a\, n_a(T)`}</Tex>
        <p>{`One run is mostly luck. Five greedy runs at 1000 pulls ended at ${g.runs.map((c) => n2(at(c, 1000), 1)).join(', ')}: the lucky ones barely lost anything, the stuck ones lost about 0.3 × 1000 × the stuck share. Over all ${NRUN} runs the mean is ${n2(m1(g.mean), 1)}, and the identity holds on average too: 0.3 × ${n2(g.share[0] * 1000, 0)} + 0.1 × ${n2(g.share[1] * 1000, 0)} = ${n2(m1(g.mean), 1)}. A good algorithm is one whose regret curve flattens: it stops paying for wrong pulls.`}</p>
      </>
    ),
    stage: flow(6, <RegretMovie />),
    takeaway: 'R_T = Σ Δ_a · n_a(T): every wrong pull adds its gap; compare averages, not single runs.',
  },
  {
    title: 'Regret curves over many seeded runs',
    body: (
      <>
        <p>{`How is a point on an averaged curve made? Take greedy at t = 100 and five seeded runs: their regrets are ${GR5_MEAN ? '' : ''}${P.greedy.runs.map((c) => n2(at(c, 100), 1)).join(', ')}. The sum is ${n2(P.greedy.runs.reduce((s, c) => s + at(c, 100), 0), 1)} and the mean is ${n2(GR5_MEAN, 1)}. Doing this for ${NRUN} runs at each of 100 time points gives a curve (the 200 run average at t = 100 is ${n2(at(g.mean, 100), 1)}). Every policy meets the same arm luck run by run, so the comparison is fair.`}</p>
        <p>{`Read the four curves. At t = 100 the regrets are ${(['greedy', 'eps01', 'ucb', 'ts'] as const).map((k) => n2(at(P[k].mean, 100), 1)).join(', ')} for greedy, ε = 0.1, UCB and Thompson; at t = 1000 they are ${(['greedy', 'eps01', 'ucb', 'ts'] as const).map((k) => n2(m1(P[k].mean), 1)).join(', ')}. Greedy is a straight line (lock-in), ε = 0.1 a slightly less steep line, UCB and Thompson bend. The thin lines in the last scene show the middle 80% of runs: Thompson's 10th to 90th percentile at 1000 pulls is ${n2(m1(ts.p10), 1)} to ${n2(m1(ts.p90), 1)}, ε = 0.1's is ${n2(m1(e.p10), 1)} to ${n2(m1(e.p90), 1)}. Report the spread as well as the mean.`}</p>
      </>
    ),
    stage: flow(7, <CurvesMovie />),
    takeaway: 'Average over seeded runs and look at the spread; bending curves mean the policy learns.',
  },
  {
    title: 'Contextual bandits: the best arm depends on who is asking',
    body: (
      <>
        <p>{`So far the best arm was the same for everybody. A contextual bandit sees features x before each pull, and the best arm can change with them. Take one article and two user types as one-hot contexts: fan x = (1, 0), cook x = (0, 1). Suppose we have seen fan r = ${CTX.obs[0].r}, fan r = ${CTX.obs[1].r}, cook r = ${CTX.obs[2].r}. LinUCB keeps A = I + Σ x xᵀ = diag(${CTX.A.join(', ')}) and b = Σ r x = (${CTX.b.join(', ')}), then θ = A⁻¹b = (${n2(CTX.th[0])}, ${n2(CTX.th[1])}). The score of a new user is xᵀθ + α √(xᵀA⁻¹x) with α = ${CTX.alpha}: for a fan ${n2(CTX.fan.mean)} + √(1/${CTX.A[0]}) = ${n2(CTX.fan.total)}, for a cook ${n2(CTX.cook.mean)} + √(1/${CTX.A[1]}) = ${n2(CTX.cook.total)}. The cook has been seen less, so gets the larger bonus.`}</p>
        <Tex block>{String.raw`a_t = \arg\max_a\; \mathbf{x}_t^{\top}\hat{\boldsymbol\theta}_a + \alpha\sqrt{\mathbf{x}_t^{\top} A_a^{-1} \mathbf{x}_t}`}</Tex>
        <p>{`Why bother: in an illustrative two-user world (fans prefer article 1 at ${n2(0.6)}, cooks article 3 at ${n2(0.6)}, half and half) the best single article gives only ${n2(CTX_BEST_BLIND)} per round, while choosing per user gives ${n2(CTX_BEST_AWARE)}. That is ${n2(CTX_BEST_AWARE - CTX_BEST_BLIND)} lost per round, ${n2((CTX_BEST_AWARE - CTX_BEST_BLIND) * 1000, 0)} clicks in 1000 rounds, for ignoring context. (These context means are design numbers for the example.) With one-hot contexts A is diagonal; with real features it is a full matrix and A⁻¹ comes from a linear solve. The problem is still one step: your pull does not change the next context.`}</p>
      </>
    ),
    stage: flow(8, <ContextMovie />),
    takeaway: 'LinUCB: a linear reward model per arm, with an uncertainty bonus from A⁻¹.',
  },
  {
    title: 'When the world changes: a constant step size',
    body: (
      <>
        <p>{`Click rates drift: a headline gets stale. Suppose arm 3 paid 0.6 for 100 pulls (stylised: Q = 0.6 exactly) and then its mean drops to 0.2, and the next three pulls pay 0, 0, 0. With the sample average 1/n, Q goes to ${n3(STY[0].avg)}, ${n3(STY[1].avg)}, ${n3(STY[2].avg)}: with 100 old rewards in the average, three new ones barely register. With a constant step α = 0.1 it goes to ${n3(STY[0].con)}, ${n3(STY[1].con)}, ${n3(STY[2].con)}, already moving toward the truth 0.2.`}</p>
        <p>{`On a seeded arm whose mean falls from 0.6 to 0.2 at pull ${DRIFT_TRACK.CH}, fifty pulls later the sample average still says ${n2(DRIFT_TRACK.avg[199])} and the constant step says ${n2(DRIFT_TRACK.con[199])}; at pull 300 they say ${n2(DRIFT_TRACK.avg[299])} and ${n2(DRIFT_TRACK.con[299])}. For a whole bandit we let the best and worst arms trade places at t = 500 and ran ε-greedy over ${NRUN} seeded runs, with regret measured against the best arm of the moment. The 1/n step ends at ${n2(at(DR.one_over_n, 1000), 1)} and the constant 0.1 step at ${n2(at(DR.alpha01, 1000), 1)}; at t = 500, before the change, they stand at ${n2(at(DR.one_over_n, 500), 1)} and ${n2(at(DR.alpha01, 500), 1)}. So the constant step recovers far faster after the change. When the world is stable use 1/n; when it drifts use a constant α, and keep exploring.`}</p>
      </>
    ),
    stage: flow(9, <DriftMovie />),
    takeaway: 'A constant step size lets estimates follow a world that changes.',
  },
  {
    title: 'A/B tests versus bandits',
    body: (
      <>
        <p>{`An A/B test splits traffic evenly for a fixed time and then picks a winner. In our bandit, 1000 pulls split ${'333, 333, 334'} lose ${n2(GAP[0], 1)} × 333 + ${n2(GAP[1], 1)} × 333 + 0 × 334 = ${n2(GAP[0] * 333, 1)} + ${n2(GAP[1] * 333, 1)} = ${n2(AB_REGRET, 1)}, because two thirds of the traffic goes to worse arms the whole time. A shorter test helps: test 100 pulls of each arm (cost (0.3 + 0.1 + 0) × 100 = ${n2(ETC.test, 0)}), commit to the winner for the remaining 700. But with only 100 pulls each the winner was wrong in ${sharePct(ETC.wrong)}% of ${ETC.N} seeded trials, and a wrong winner keeps losing for 700 pulls; the average regret is ${n2(ETC.regret, 1)}.`}</p>
        <p>{`A bandit adapts instead: ${n2(m1(ts.mean), 1)} for Thompson, ${n2(m1(u.mean), 1)} for UCB and ${n2(m1(e.mean), 1)} for ε = 0.1 over the same 1000 pulls. The even split loses ${n3(mGap)} per pull the whole time, which is why its line is straight. The price: because traffic is no longer even, a bandit's final tallies are a biased, hard-to-test comparison, so it suits many options, short-lived choices and cheap mistakes; an A/B test suits a decision you must be able to defend with a clean statistical test. Offline, a new policy can also be scored from logs of an old one by inverse propensity scoring, which needs the logged probability of each choice.`}</p>
      </>
    ),
    stage: flow(10, <AbMovie />),
    takeaway: 'A/B tests buy a clean comparison at the price of regret; bandits earn while they learn.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does greedy fail?</dt><dd>{`Only pulled arms update. An unlucky early draw on the best arm is never corrected: greedy locked out arm 3 in ${sharePct(g.stuck)}% of ${NRUN} runs.`}</dd></dl>
        <dl className="lsn-qa"><dt>Write the incremental update.</dt><dd>{`Q ← Q + (r − Q)/n. After rewards ${EST.map((r) => r.r).join(', ')} it gives ${n2(EST[4].Q)}, the same as the average. A constant step α replaces 1/n to forget old data.`}</dd></dl>
        <dl className="lsn-qa"><dt>What is the UCB score, and what does c do?</dt><dd>{`Q + c√(ln t / n). Larger c explores more. At t = 4 with n = 1 and c = ${UCB_C} the bonus is ${n2(ucbS.score![1])}.`}</dd></dl>
        <dl className="lsn-qa"><dt>How does Thompson sampling explore?</dt><dd>It draws a rate from each arm's Beta(α, β) belief and pulls the highest. Wide beliefs sometimes draw high, so uncertain arms get tried; each reward updates α += r, β += 1 − r.</dd></dl>
        <dl className="lsn-qa"><dt>Define regret and its growth for fixed ε.</dt><dd>{`R_T = Σ Δ_a n_a(T). A fixed ε explores for ever and loses about ε × mean gap = ${n3(EPS * mGap)} per pull, so regret is linear; UCB and Thompson bend toward logarithmic.`}</dd></dl>
        <dl className="lsn-qa"><dt>Bandit versus contextual bandit versus full RL?</dt><dd>A bandit has one state; a contextual bandit sees features before each choice (LinUCB); full RL lets actions change future states, so credit must be assigned over time.</dd></dl>
        <dl className="lsn-qa"><dt>When pick a bandit over an A/B test?</dt><dd>{`When mistakes are costly during the test (even split lost ${n2(AB_REGRET, 0)} here against about ${n2(m1(ts.mean), 0)}) and you can accept biased tallies; use A/B when you need a clean, defensible comparison. See also `}<a href="/docs/search-ranking-recommendations/exploration-feedback-loops">exploration and feedback loops</a>{'.'}</dd></dl>
      </>
    ),
    stage: flow(11, <BoardMovie />),
    takeaway: 'Estimate, explore (ε, UCB, Thompson), measure regret, add context, forget when the world drifts.',
  },
];

void HU; void CTX; void ETC;
export default function LcBandits({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
