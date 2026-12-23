import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BaselineMovie, AcMovie, PgMovie, PpoMovie } from '../three/learn/ArlMovies2';
import { DqnMovie, FaMovie, OverMovie } from '../three/learn/ArlMovies1';
import { BoardMovie, DynaMovie, GaussMovie, OfflineMovie, RlhfMovie } from '../three/learn/ArlMovies3';
import {
  AC, AC_RES, CANDS, DQ, DQN_RES, DYNA_AT, DYNA_HAND, DYNA_NZ, DYNA_RES, EPS_CLIP, FA, FIT1, FIT2, G_ROUTE, GAMMA, GP, GP_AVG, GP_IT, GUESS, KL_ROWS, LOG, OFF_LOGGER, OFF_NAIVE, OFF_SAFE, OFF_ZERO, OV, OV_EXACT2, OV_GEN, OV_N,
  PG, PG_ALPHA, PG_B, PG_CK, PG_EXACT0, PG_NOB, PG_RUNS, PG_VAR, PPO_ADV, PPO_CLIP30, PPO_FREE, PPO_STOP, PPO_UP, RM, RMFIT, SPREAD, TARGET_A, VSTAR_SPAN, UNSEEN_CLIFF, f, f1, f3, pc,
} from '../three/learn/arlStoryData';

const FLOW = ['Tables break', 'DQN', 'Overestimation', 'Policy gradient', 'Baseline', 'Actor-critic', 'PPO clip', 'Continuous', 'Model-based', 'Offline', 'RLHF', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="advanced RL flow">
      {FLOW.map((x, k) => <li key={x} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{x}</li>)}
    </ol>
    {movie}
  </div>
);
const ck = (c: number[], t: number) => c[PG_CK.indexOf(t)];
const ppoLast = PPO_UP[PPO_STOP], hack = CANDS.findIndex((c) => c.name.startsWith('padded')), kl = (b: number) => KL_ROWS.find((r) => r.beta === b)!;
const goal20 = (i: number) => Math.round(AC_RES[i].goal * 20);

const STEPS: LessonStep[] = [
  {
    title: 'When a table is not enough',
    body: (
      <>
        <p className="lsn-definition"><b>Deep reinforcement learning</b> replaces the lookup tables of basic RL with functions that have parameters, such as a linear model or a neural network, so that an agent can handle worlds with far too many states to list. Everything in this lesson is a fix for one assumption of the tabular methods in <a href="/docs/reinforcement-learning/rl-fundamentals">RL fundamentals</a> that stops holding.</p>
        <p>{`We keep the 5 by 3 cliff world from that lesson (γ = ${GAMMA}, goal +10, cliff −50) and start with the first broken assumption: one number per cell. Give each action a small set of weights instead, and score a cell by w · φ(s) with features φ = (1, x/4, y/2). Take the cell (3, 1) and the move right, with hand-picked weights w_right = (1, 6, 1). Then φ(s) = (1, 0.75, 0.5) and Q = ${f1(FA.q)}. The next cell (4, 1) has best value ${f1(FA.mx)}, so the target is 0 + ${GAMMA} × ${f1(FA.mx)} = ${f(FA.target)} and the error is δ = ${f(FA.delta)}. The weights move by α δ φ(s): a step of ${FA.alpha} × ${f(FA.delta)} along the features of the cell we just left.`}</p>
        <Tex block>{String.raw`w \leftarrow w + \alpha\,\big(r + \gamma \max_{a'} Q(s', a'; w) - Q(s, a; w)\big)\,\nabla_w Q(s, a; w)`}</Tex>
        <p>{`This is called semi-gradient because the target is treated as a constant even though it depends on w. The price of sharing weights is that one update changes many cells: after this single step Q(right) at (4, 1) rose from ${f1(FA.q2Before)} to ${f(FA.q2After)} although we never touched it, and every other cell moved too. That is the good news, since a visit teaches about neighbours, and the bad news, since a wrong update spreads. What the model can express depends on the features: the best straight-line fit to the true values V* misses by about ${f(FIT1.rmse)} (they span ${f1(VSTAR_SPAN)}), adding x², xy and y² brings the error down to ${f(FIT2.rmse, 3)}.`}</p>
      </>
    ),
    stage: at(0, <FaMovie />),
    takeaway: 'Replace the table by weights: one update moves many cells, and the features decide what is learnable.',
  },
  {
    title: 'DQN: a replay buffer and a target network',
    body: (
      <>
        <p>{`DQN is semi-gradient Q-learning with a neural network plus two stabilisers. The first is a replay buffer: every transition (s, a, r, s′) is stored, and each update trains on a random handful from the buffer rather than on the step just taken. In our run eight consecutive steps came from ${f1(SPREAD.cons)} episodes on average, eight random picks from ${f1(SPREAD.rand)}, so random batches look much closer to independent examples, which is what gradient descent assumes.`}</p>
        <p>{`The second is a target network: a frozen older copy w̄ of the weights that is used only to compute the target, and is refreshed every C steps. Work one stored transition: from (3, 1) the move right paid 0 and reached (4, 1). The online weights, which just took the update of the last step, give Q(s, right) = ${f(DQ.qOn)}. The frozen copy values the next cell at (${DQ.nextTg.map((v) => f1(v)).join(', ')}), so y = 0 + ${GAMMA} × ${f1(Math.max(...DQ.nextTg))} = ${f(DQ.yTg)}, and the error is ${f3(DQ.delta)}. Had the target come from the online weights it would have been ${f3(DQ.yOn)}: the goalpost moves every time we update, which is the instability the frozen copy removes.`}</p>
        <p>{`Do these tricks fix everything? On this tiny world, not really. We trained a linear model on Gaussian-bump features for 6000 steps in each of four variants, ${Math.round(DQN_RES[0].goal * 20)}, ${Math.round(DQN_RES[1].goal * 20)}, ${Math.round(DQN_RES[2].goal * 20)} and ${Math.round(DQN_RES[3].goal * 20)} of 20 seeded runs reached the goal with neither trick, replay, target network, or both. Replay helped a little, and with 20 runs that is not a large difference. In every variant the largest Q grew to ${f1(Math.min(...DQN_RES.map((r) => r.qmax)))} to ${f1(Math.max(...DQN_RES.map((r) => r.qmax)))} on average, while no state is worth more than 10. That inflation is the next step.`}</p>
      </>
    ),
    stage: at(1, <DqnMovie />),
    takeaway: 'Replay decorrelates the batch; the target network freezes the goalpost; neither stops Q from drifting upward here.',
  },
  {
    title: 'Overestimation and Double DQN',
    body: (
      <>
        <p>{`The target takes a max over noisy estimates, and a max of noise is biased upward even when the noise has mean zero. Picture a cell with three actions that are all truly worth 0. One network estimates (${OV.tgt.map((v) => f(v)).join(', ')}) and the max is ${f(Math.max(...OV.tgt))}, so the target is ${GAMMA} × ${f(Math.max(...OV.tgt))} = ${f3(OV.dqn)} when the truth is 0. The estimate gets copied backwards through every bootstrapped step, so errors pile up.`}</p>
        <p>{`Double DQN separates choosing from judging. The online network picks the action, here action ${OV.aStar + 1} with its estimate ${f(OV.onl[OV.aStar])}, and the target network supplies its value, ${f(OV.tgt[OV.aStar])}, giving ${GAMMA} × ${f(OV.tgt[OV.aStar])} = ${f3(OV.dbl)}. On this one draw it undershoots a little, which is expected: the point is the average, not any single draw.`}</p>
        <Tex block>{String.raw`y = r + \gamma\, Q_{\bar w}\big(s',\ \arg\max_{a'} Q_w(s', a')\big)`}</Tex>
        <p>{`Over ${OV_N} seeded trials with noise N(0, 1) the max of one network averages ${f(OV_GEN[0].single)} with 2 actions (exact: 1/√π = ${f3(OV_EXACT2)}), ${f(OV_GEN[1].single)} with 3, ${f(OV_GEN[2].single)} with 5 and ${f(OV_GEN[3].single)} with 10, so the bias grows with the number of actions. Choosing with one network and valuing with an independent one averages ${f(OV_GEN[0].dbl)}, ${f(OV_GEN[1].dbl)}, ${f(OV_GEN[2].dbl)} and ${f(OV_GEN[3].dbl)}. Continuous-control methods use the same idea with two critics and take the smaller of their values.`}</p>
      </>
    ),
    stage: at(2, <OverMovie />),
    takeaway: 'A max of noisy estimates is biased up; choose with one network, value with another.',
  },
  {
    title: 'Policy gradients: learn the policy itself',
    body: (
      <>
        <p>{`Value methods need a max over actions, which is awkward when there are thousands of actions or a continuum. Policy gradients skip the max: the policy itself has parameters, and we nudge them toward actions that led to a high return. To see the arithmetic on the smallest case, let the policy at S choose between two whole routes with logits θ = (0, 0), so π = (0.5, 0.5). The edge route returns G = ${f(G_ROUTE[0])} and the longer top route ${f(G_ROUTE[1])}. The seeded draw (seed ${PG.seed}) picks the top route.`}</p>
        <Tex block>{String.raw`\nabla_\theta J = \mathbb{E}\big[\nabla_\theta \log \pi_\theta(a)\; G\big], \qquad \nabla_\theta \log \pi(a) = e_a - \pi \ \text{ for a softmax}`}</Tex>
        <p>{`For the sampled action e_a − π = (−0.5, +0.5), and with α = ${PG_ALPHA} the update is Δθ = ${PG_ALPHA} × ${f(PG.G)} × (−0.5, +0.5) = (${f(PG.d[0], 3)}, +${f(PG.d[1], 3)}), which gives π = (${f(PG.pi2[0])}, ${f(PG.pi2[1])}). Notice what happened: the worse route became more likely, because its return was positive. We will fix that next.`}</p>
        <p>{`One sample is noisy, but the average is right. The push on the edge-route logit is +${f(G_ROUTE[0] * 0.5)} when the edge route is drawn and ${f(-G_ROUTE[1] * 0.5)} when the top route is, so the exact mean is ${f(PG_EXACT0)}; ${PG.NS1} seeded draws average ${f(PG.sampled[0])}. Over ${PG_RUNS} seeded runs of 300 updates the probability of the better route reaches ${f(ck(PG_NOB, 50))} after 50 updates, ${f(ck(PG_NOB, 100))} after 100 and ${f(ck(PG_NOB, 300))} after 300: it works, slowly.`}</p>
      </>
    ),
    stage: at(3, <PgMovie />),
    takeaway: 'Δθ = α G ∇log π(a): raise the probability of actions in proportion to the return they earned.',
  },
  {
    title: 'Baselines and the advantage',
    body: (
      <>
        <p>{`The problem in the last step was that both routes pay something, so every sampled action gets pushed up. Subtract a baseline b that does not depend on the action, and the expected gradient stays the same while the noise falls. The natural baseline is the average return V = ½ × ${f(G_ROUTE[0])} + ½ × ${f(G_ROUTE[1])} = ${f(PG.V)}, and the difference A = G − V is the advantage: how much better than usual this action was.`}</p>
        <p>{`Redo the same sample. A = ${f(PG.G)} − ${f(PG.V)} = ${f(PG.A)}, negative, so Δθ = ${PG_ALPHA} × (${f(PG.A)}) × (−0.5, +0.5) = (+${f(PG.d2[0], 3)}, ${f(PG.d2[1], 3)}): the top route is now pushed down, from 0.50 to ${f(PG.pi3[1])}, instead of up to ${f(PG.pi2[1])}.`}</p>
        <p>{`The exact spread of one gradient sample shows the gain. At π(edge) = 0.5 the mean push is ${f(PG_EXACT0)} either way, but the standard deviation is ${f(PG_VAR[1].none.sd)} without a baseline and ${f(PG_VAR[1].base.sd)} with it, because both draws now agree. At π = 0.2 it is ${f(PG_VAR[0].none.sd)} against ${f(PG_VAR[0].base.sd)}. In the learning runs the better route has probability ${f(ck(PG_B, 50))} after 50 updates against ${f(ck(PG_NOB, 50))}, and ${f(ck(PG_B, 300))} against ${f(ck(PG_NOB, 300))} after 300. Here each route always returns the same G, so this is the mild case; real returns are noisier and the gap is wider. The baseline is exact here and learned in practice.`}</p>
      </>
    ),
    stage: at(4, <BaselineMovie />),
    takeaway: 'Advantage = return minus a baseline: same expected gradient, much less noise.',
  },
  {
    title: 'Actor-critic: a learned baseline, one step at a time',
    body: (
      <>
        <p>{`Waiting for a whole episode to get G is slow and noisy. An actor-critic learns a value function, the critic, and uses it two ways: as the baseline, and to bootstrap, so that one step is enough. The one-step advantage is the TD error δ = r + γ V(s′) − V(s). With hand-picked critic values V(3, 1) = ${AC.Vs} and V(4, 1) = ${AC.Vs2}, the move right with r = 0 gives δ = 0 + ${GAMMA} × ${AC.Vs2} − ${AC.Vs} = ${f1(AC.delta)}: better than the critic expected.`}</p>
        <p>{`Both heads learn from that single number. The actor's logits move by α δ (e_a − π); with α = ${AC.alpha}, π(right) goes from ${f(AC.pi[1])} to ${f(AC.pi2[1])}. The critic moves V(s) by β δ, from ${AC.Vs} to ${f(AC.Vn)} with β = ${AC.beta}.`}</p>
        <p>{`On the cliff grid we ran three learners for 400 episodes, 20 seeds each, tabular and with the same step sizes. Plain REINFORCE, which uses the full return with no baseline, averaged ${f1(AC_RES[0].last)} over its last 50 episodes and its greedy route reached the goal in ${goal20(0)} of 20 runs, with ${Math.round(AC_RES[0].cliff * 20)} ending in the cliff. Adding a learned baseline gave ${f1(AC_RES[1].last)} and ${goal20(1)} of 20. The actor-critic gave ${f1(AC_RES[2].last)} and ${goal20(2)} of 20. With returns as large as −50 the full-return learners are noisy, and the one-step error is the steadier signal. These are small runs with one set of step sizes, so read the order, not the exact numbers.`}</p>
      </>
    ),
    stage: at(5, <AcMovie />),
    takeaway: 'The critic turns a whole-episode return into a one-step advantage δ = r + γV(s′) − V(s).',
  },
  {
    title: 'PPO: stop pushing once the policy has moved enough',
    body: (
      <>
        <p>{`A policy gradient is only valid near the policy that collected the data, yet we want several updates from each costly batch. PPO keeps the policy near the old one with a clipped ratio r = π_new(a)/π_old(a). The full objective, and the group-relative GRPO version, are worked in <a href="/docs/deep-learning/advanced-architectures">advanced architectures</a>; here we go one level deeper and watch the clip act on the two-route policy.`}</p>
        <Tex block>{String.raw`L = \min\big(r\,A,\ \operatorname{clip}(r,\,1-\epsilon,\,1+\epsilon)\,A\big)`}</Tex>
        <p>{`The edge route was sampled with advantage A = +${f(PPO_ADV)}, and ε = ${EPS_CLIP}. Starting from π_old = 0.50, three gradient steps give π = ${f3(PPO_UP[1].p)}, ${f3(PPO_UP[2].p)} and ${f3(ppoLast.p)}, so the ratio goes ${f3(PPO_UP[1].ratio)}, ${f3(PPO_UP[2].ratio)}, ${f3(ppoLast.ratio)}. The last one is above 1.2, so clip(r) = 1.2 and the objective is min(${f3(ppoLast.unclipped)}, ${f3(1.2 * PPO_ADV)}) = ${f3(ppoLast.clipped)}. That value is flat, so the gradient is zero and this sample stops pushing. For a sample with negative advantage the same happens when the ratio falls below 0.8.`}</p>
        <p>{`Run 30 steps on the same batch: without the clip the probability of the edge route reaches ${f(PPO_FREE[30].p)} (ratio ${f(PPO_FREE[30].ratio)}); with it, it stays at ${f(PPO_CLIP30[30].p)} (ratio ${f(PPO_CLIP30[30].ratio)}). The clip does not pull the policy back, it just removes the incentive to go further. Then new data are collected from the new policy.`}</p>
      </>
    ),
    stage: at(6, <PpoMovie />),
    takeaway: 'Clip the ratio: once an action has become 20% likelier (or less likely), its gradient is zero for this batch.',
  },
  {
    title: 'Continuous actions: a Gaussian policy',
    body: (
      <>
        <p>{`A max over actions is impossible when the action is a number such as a torque. A policy gradient needs no max: let the network output a mean μ and a spread σ and sample the action from N(μ, σ²). Take a one-step toy where the reward is −(a − ${TARGET_A})², so the best action is ${TARGET_A}. With μ = 0 and σ = 1 the seeded draw ε = ${f(GP.eps)} gives a = ${f(GP.a)} and a reward of ${f(GP.r)}. For a Gaussian the average reward is exactly −(${TARGET_A}² + 1²) = ${f(GP.b)}, which we use as the baseline, so A = ${f(GP.A)}.`}</p>
        <Tex block>{String.raw`\nabla_\mu \log \pi = \frac{a-\mu}{\sigma^2}, \qquad \nabla_{\log\sigma} \log \pi = \frac{(a-\mu)^2}{\sigma^2} - 1`}</Tex>
        <p>{`With α = ${GP.alpha}, μ moves by ${GP.alpha} × (${f(GP.A)}) × (${f(GP.gMu)}) = +${f(GP.mu2 - GP.mu, 3)}: the sampled action was below the best and scored worse than average, so the mean moves away from it, toward the target. And log σ moves from 0 to ${f(GP.ls2, 3)}.`}</p>
        <p>{`Averaged over 20 seeded runs of ${GP_IT} iterations with 16 actions each, μ reaches ${f(GP_AVG[GP_IT].mu)} and σ falls from 1 to ${f(GP_AVG[GP_IT].sig)}: the policy explores widely at first and commits as it learns, with no schedule of our own. Real actions are usually bounded, which is handled by squashing a Gaussian sample with tanh. SAC-style methods add an entropy bonus so that σ does not collapse too early.`}</p>
      </>
    ),
    stage: at(7, <GaussMovie />),
    takeaway: 'Output μ and σ, sample the action: the gradient of log N(a; μ, σ²) replaces the max.',
  },
  {
    title: 'Model-based RL: learn from imagined steps',
    body: (
      <>
        <p>{`Real steps can be expensive: a robot wears out, a simulator is slow. Model-based methods learn how the world responds, from stored transitions, and then practise on that model. The simplest form is Dyna-Q: after every real step, also replay a few stored transitions as if they were happening again.`}</p>
        <p>{`On the cliff grid, at real step ${DYNA_HAND.step} the agent moved ${['up', 'right', 'down', 'left'][DYNA_HAND.real.a]} from the start into the cliff, reward ${DYNA_HAND.real.r}. With α = 0.5, Q = 0 + 0.5 × (${DYNA_HAND.real.r} − 0) = ${f1(DYNA_HAND.real.qn)}. The model stores the step, then ${DYNA_HAND.plan.length} imagined replays follow. Most do nothing yet, because most stored steps are worth 0 → 0; the ones that do count update Q without a single new real step.`}</p>
        <p>{`Does it pay off? Over ${DYNA_RES[0].seeds} seeded runs (capped at ${DYNA_RES[0].cap} real steps) the median number of real steps until the greedy route is the best one was ${DYNA_RES[0].med} with no planning, ${DYNA_RES[1].med} with 5 imagined updates per step and ${DYNA_RES[2].med} with 20, and ${DYNA_RES[0].solved}, ${DYNA_RES[1].solved} and ${DYNA_RES[2].solved} of ${DYNA_RES[0].seeds} runs got there within the cap. So 5 imagined updates roughly halved the real data needed, and 20 added little over that in this small world. The same seed shows it directly: after ${DYNA_AT} real steps the run with no planning has a positive value in ${DYNA_NZ[0]} of 11 cells, the run with 20 imagined updates per step in ${DYNA_NZ[1]}. The catch is the model: here it is exact, but a learned model has errors and a planner will happily exploit them.`}</p>
      </>
    ),
    stage: at(8, <DynaMovie />),
    takeaway: 'Replay stored steps through a model: fewer real steps, as long as the model can be trusted.',
  },
  {
    title: 'Offline RL: learning from a log',
    body: (
      <>
        <p>{`Sometimes there is no environment to try things in, only a log of what someone else did. Offline RL learns from that log alone, and the hazard is the max: it ranges over actions the log never contains, and a network has to say something about them. We logged ${LOG.length} steps from a cautious policy that follows the edge route and never steps into the cliff, so ${UNSEEN_CLIFF} cliff moves are absent from the data.`}</p>
        <p>{`At the start cell the log contains up, left and down but never right. Fit Q on the logged actions and Q(S, up) comes out at ${f(OFF_SAFE.Q[0][0])} (${f(OFF_NAIVE.Q[0][0])} for the naive fit, because the guesses at nearby cells leak into it). For the unseen move right, a network could answer anything. Suppose it extrapolates optimistically, to ${GUESS} (our assumption, chosen to make the point). The naive max picks max(${f(OFF_NAIVE.Q[0][0])}, ${GUESS}) = ${GUESS}, so the learned policy walks into the cliff and earns ${f1(OFF_NAIVE.G0)}. Restrict the max to actions that appear in the log and it follows the edge route, return ${f(OFF_SAFE.G0, 3)}, the same as the logging policy (${f(OFF_LOGGER, 3)}).`}</p>
        <p>{`An honest caveat: with a guess of 0 for unseen moves the naive method also finds the edge route here (return ${f(OFF_ZERO.G0, 3)}), because every logged value is positive. The failure needs an optimistic extrapolation, which is exactly what a flexible network can produce. Offline methods therefore keep the policy, or the values, pessimistic away from the data.`}</p>
      </>
    ),
    stage: at(9, <OfflineMovie />),
    takeaway: 'Unseen actions get arbitrary values; a max over them is dangerous, so offline methods stay close to the data.',
  },
  {
    title: 'RLHF: when the reward is a human preference',
    body: (
      <>
        <p>{`Some rewards cannot be written down, such as which of two replies is better. Reinforcement learning from human feedback has three stages: fine-tune on good examples to get a reference policy, fit a reward model on pairs of replies where people said which they prefer, then run RL, usually PPO or GRPO as above, against that reward model with a penalty for drifting from the reference.`}</p>
        <p>{`Work the reward model on one pair. It scores the preferred reply A at ${RM.rc} and B at ${RM.rr}; the model's probability that A wins is σ(${RM.rc} − ${RM.rr}) = σ(${f1(RM.gap)}) = ${f3(RM.p)}, so the loss is −ln ${f3(RM.p)} = ${f3(RM.loss)}. For the RL stage, suppose the policy writes a reply y with probability ${RM.pi} where the reference gave ${RM.pref}. With β = ${RM.beta} the KL term is ${RM.beta} × ln(${RM.pi}/${RM.pref}) = ${f3(RM.beta * RM.lr)}, and the reward used for RL is ${RM.rc} − ${f3(RM.beta * RM.lr)} = ${f3(RM.shaped)}.`}</p>
        <p>{`A tiny reward model fitted to ${RMFIT.nTrain} seeded pairs, with features (helpfulness, length), picks the preferred reply ${pc(RMFIT.train)} of the time on its training pairs and ${pc(RMFIT.test)} on ${RMFIT.nTest} held-out ones. It is also easy to fool. Among four candidate replies we added a padded, vague one with length 12, far past the lengths it was trained on (at most ${f1(RMFIT.maxL)}); the linear model extrapolates and scores it ${f(RMFIT.w[0] * CANDS[hack].h + RMFIT.w[1] * CANDS[hack].l)}, above every honest reply. The best policy for reward minus β × KL has probability proportional to the reference times exp(score/β). At β = 10 it puts ${pc(kl(10).pi[hack])} on the padded reply (true value ${f(kl(10).trueQ)}); at β = 1, ${pc(kl(1).pi[hack])} (${f(kl(1).trueQ)}); at β = 0.05, ${pc(kl(0.05).pi[hack])} (${f(kl(0.05).trueQ)}). A small penalty trusts the reward model completely, and so inherits its mistakes.`}</p>
      </>
    ),
    stage: at(10, <RlhfMovie />),
    takeaway: 'Reward model from preferences, then RL with a KL leash: the leash is what limits reward hacking.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does a target network do?</dt><dd>{`It is a frozen older copy of the weights used only to compute y = r + γ max Q̄(s′, ·), so the target does not move with every update. In our example it gave ${f(DQ.yTg)} where the online weights would have given ${f3(DQ.yOn)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why does Q-learning overestimate, and how does Double DQN help?</dt><dd>{`A max over noisy estimates is biased upward: with 10 actions all worth 0 it averaged +${f(OV_GEN[3].single)} over ${OV_N} trials. Double DQN chooses the action with one network and values it with the other, which averaged ${f(OV_GEN[3].dbl)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Write the policy gradient and say why a baseline is allowed.</dt><dd>{`∇J = E[∇log π(a) · (G − b)]. Subtracting b leaves the expected gradient unchanged, because E[∇log π] = 0 when b does not depend on the action, and lowers its variance: ${f(PG_VAR[1].none.sd)} to ${f(PG_VAR[1].base.sd)} in our two-route example.`}</dd></dl>
        <dl className="lsn-qa"><dt>What makes it actor-critic?</dt><dd>A learned value function V supplies the one-step advantage δ = r + γV(s′) − V(s), which updates both the policy and V itself.</dd></dl>
        <dl className="lsn-qa"><dt>What does PPO's clip do, exactly?</dt><dd>{`It takes min(rA, clip(r, 0.8, 1.2)A). Once a good action's ratio passes 1.2 (or a bad one's falls below 0.8) the gradient is zero, so ${PPO_STOP} steps were enough here; it removes the incentive to move further, it does not pull the policy back.`}</dd></dl>
        <dl className="lsn-qa"><dt>How do you do RL with continuous actions?</dt><dd>Output the mean and spread of a Gaussian and sample, using ∇μ log π = (a − μ)/σ², or, in value-based methods, learn an actor that maximises Q (with twin critics to avoid overestimation).</dd></dl>
        <dl className="lsn-qa"><dt>Why is offline RL hard?</dt><dd>{`The max reaches actions the log never contains. With an optimistic guess of ${GUESS} for the unseen cliff move, our naive learner scored ${f1(OFF_NAIVE.G0)}; limiting the max to logged actions scored ${f(OFF_SAFE.G0)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does the KL term in RLHF do?</dt><dd>It keeps the policy near the reference, which limits how far it can exploit the reward model. See also <a href="/docs/reinforcement-learning/bandits">bandits</a> for the exploration side, and <a href="/docs/reinforcement-learning/rl-environments-and-reward-engineering">environments and reward engineering</a> for how rewards are designed.</dd></dl>
      </>
    ),
    stage: at(11, <BoardMovie />),
    takeaway: 'Function approximation, DQN and Double DQN, policy gradients with a baseline, actor-critic, PPO clip, Gaussian policies, Dyna, offline pessimism, RLHF.',
  },
];

export default function LcAdvancedRl({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
