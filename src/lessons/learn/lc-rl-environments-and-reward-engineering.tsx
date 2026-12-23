import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { EnvMovie, FarmMovie, SparseDenseMovie, SpacesMovie } from '../three/learn/RlenvMovies1';
import { HackMovie, InvarMovie, ShapeMovie } from '../three/learn/RlenvMovies2';
import { BoardMovie, CurrMovie, NormMovie, PrefMovie, TruncMovie, VecMovie } from '../three/learn/RlenvMovies3';
import {
  BT1, BT_FIT, CTL, CURR_CURVE, CURR_SETTLE, CURVE, FARM, FIRST_REACH, GAMMA, G_DENSE, G_SPARSE, HACK_GREEDY, NEP, NSEED, NSHAPED_FAIL, OBSX, PHI_SAME, PLAIN_CURVE, PLAIN_SETTLE, QCMP,
  RW6, RW_START, SETTLE_MEAN, SETTLE_PHI, SH, SHIFT, STD6, TLIM, TT, VEC, LOOPF, n1, n2, n3, pc, sg,
} from '../three/learn/rlenvStoryData';

const FLOW = ['Interface', 'Spaces', 'Sparse, dense', 'A farmed bonus', 'Hacked run', 'Shaping', 'Same policy', 'Ending', 'Normalising', 'Many worlds', 'Curriculum', 'Preferences', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="RL environments and reward engineering flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const HT = HACK_GREEDY.R.reduce((a, b) => a + b, 0);
const sd = (v: number) => n2(v);

const STEPS: LessonStep[] = [
  {
    title: 'The environment is a function with a memory',
    body: (
      <>
        <p className="lsn-definition">An <b>environment</b> is the part of an RL problem that you write: it holds a state, accepts an action, and answers with a new observation, a reward and flags that say whether the episode is over. The agent only ever sees those answers.</p>
        <p>{`Everything in this lesson happens in one tiny world: a 5 × 3 grid, the agent starts in the bottom-left cell (0,0) and an episode ends when it reaches the goal at (4,0). The first call is reset(), which returns the starting observation (0,0). Then each step(action) returns the next observation, a reward and two flags. We choose six actions: up, right, right, down, right, right. The agent goes (0,0) → (0,1) → (1,1) → (2,1) → (2,0) → (3,0) → (4,0). Five rewards are 0 and the last, on entering the goal, is +10, with terminated = True. The discounted return, with γ = ${GAMMA}, is 0.9⁵ × 10 = ${n2(G_SPARSE.ep)}.`}</p>
        <p>{`Two flags, not one, because there are two different ways for an episode to stop: terminated (the task itself ended, like reaching the goal) and truncated (the clock ran out; here after ${TLIM} steps). Step 8 shows why they must be kept apart. Everything that makes RL hard to set up lives in the numbers inside step(): what is observed, which actions exist, and above all what the reward pays. The rest of the lesson takes these one at a time. For the learning rules that use these answers, see `}<a href="/lessons/lc-rl-fundamentals">RL fundamentals</a>.</p>
      </>
    ),
    stage: at(0, <EnvMovie />),
    takeaway: 'reset() starts, step(a) answers with observation, reward, terminated and truncated; the designer writes what is inside.',
  },
  {
    title: 'Observation and action spaces',
    body: (
      <>
        <p>{`An observation has to be written as numbers. Take the cell (3,1). As a pair it is (3, 1). As an index, counting row by row, it is 1 × 5 + 3 = 8. As a one-hot list it is 15 numbers, all 0 except a 1 in place 8. Scaled into 0 to 1, the pair is (3/4, 1/2) = (0.75, 0.50). The action space is four choices: 0 up, 1 right, 2 down, 3 left (called Discrete(4)); walking into a wall leaves the agent where it was.`}</p>
        <p>{`The encodings carry the same information but behave differently. The cells (3,1) and (3,2) touch, yet their indices are 8 and 13, five apart; their pairs differ by 0.5 in one number after scaling; their one-hot lists are exactly √2 = ${n2(Math.SQRT2)} apart, the same as for any two cells. A table does not care, it has 15 × 4 = 60 rows. A network that must generalise from one cell to its neighbour does, so the pair is the natural choice here, and the index is a trap. Continuous spaces (a robot's joint angles) are lists of real numbers inside a range, called a Box.`}</p>
      </>
    ),
    stage: at(1, <SpacesMovie />),
    takeaway: 'The encoding of the observation decides which cells look alike to the learner.',
  },
  {
    title: 'Sparse and dense rewards',
    body: (
      <>
        <p>{`Score the same six moves two ways. A sparse reward pays only at the goal: 0 0 0 0 0 +10, return ${n2(G_SPARSE.ep)}. A dense reward also charges −1 for every step that does not finish: −1 −1 −1 −1 −1 +10, return −(1 + 0.9 + 0.81 + 0.729 + 0.656) + 5.90 = −4.10 + 5.90 = ${n2(G_DENSE.ep)}. The shortest walk, four steps, scores ${n2(G_SPARSE.best)} sparse and ${n2(G_DENSE.best)} dense; both versions prefer the shorter walk, the dense one more visibly.`}</p>
        <p>{`The practical difference is how often the learner sees any signal. A walk that picks actions at random reaches the goal within ${TLIM} steps with probability ${pc(RW_START)} (computed exactly by dynamic programming over the 15 cells). With a sparse reward the first success comes after ${n1(FIRST_REACH)} episodes on average, and the learning table settles on a goal-reaching policy after ${n1(SETTLE_MEAN.sparse)}; with the step cost it settles after ${n1(SETTLE_MEAN.dense)} (means over ${NSEED} seeded runs of tabular Q-learning). In this small world the gap is modest; in a world where the goal is a thousand times harder to hit by chance, it is the difference between learning and not learning. The price of density is that every extra term is a new thing the agent can optimise, the subject of the next steps. For how the rewards feed the update, see `}<a href="/lessons/lc-rl-fundamentals">RL fundamentals</a>.</p>
      </>
    ),
    stage: at(2, <SparseDenseMovie />),
    takeaway: 'Sparse pays only for the goal; dense also pays along the way, and learns sooner.',
  },
  {
    title: 'A bonus the agent can farm',
    body: (
      <>
        <p>{`Suppose we want to guide the agent and add +3 whenever it enters the checkpoint cell (1,0), on the way to the goal. Compare two plans by hand. The goal path enters the checkpoint at step 1 and the goal at step 4: 3 + 0.9³ × 10 = 3 + 7.29 = ${n2(FARM.goalPath)}. The loop steps onto the checkpoint, off it, onto it again, and so on: it collects +3 at steps 1, 3, 5, …, which is 3(1 + 0.9² + 0.9⁴ + …) = 3 / (1 − 0.81) = ${n2(FARM.loop)}. The loop pays more than winning, so a reward maximiser prefers it.`}</p>
        <p>{`With the time limit the loop gets ${TLIM} steps and collects ${FARM.loopRaw20} points against ${FARM.pathRaw} for the goal path (discounted: ${n2(FARM.loop20)} against ${n2(FARM.goalPath)}), so the conclusion survives it. Nobody told the agent to loop; the reward said that entering the checkpoint is worth +3, every time. The general lesson: a reward is a promise to pay for exactly what it measures, and any repeatable event that pays can become the goal.`}</p>
      </>
    ),
    stage: at(3, <FarmMovie />),
    takeaway: 'A bonus that can be collected repeatedly can be worth more than the real goal.',
  },
  {
    title: 'The same trap in a seeded run',
    body: (
      <>
        <p>{`Arithmetic says the loop wins; does a learner find it? We trained tabular Q-learning with the +3 bonus (seed 7, 200 episodes) and ran the greedy policy. It steps right onto the checkpoint, then bounces between (1,0) and (1,1), a different loop with the same value, +3 on every second step. After ${TLIM} steps its score is ${HT} and it has never gone near the goal. A worked row: step 1 is +3 (total 3), step 2 is +0 (3), step 3 is +3 (6), and so on.`}</p>
        <p>{`Over ${NSEED} seeds the picture is the same: the share of greedy policies that reach the goal ends at ${Math.round(CURVE.farm[NEP - 1] * 100)}% with the bonus and ${Math.round(CURVE.sparse[NEP - 1] * 100)}% without it. The score the designer logged stays high the whole time (a rolling average near 26 of a possible 30 in that seed), which is why reward hacking is easy to miss: the dashboard looks like progress. Check the behaviour, not only the curve.`}</p>
      </>
    ),
    stage: at(4, <HackMovie />),
    takeaway: 'The learner finds the loop; the logged reward stays high while the real task is abandoned.',
  },
  {
    title: 'Potential-based shaping, worked by hand',
    body: (
      <>
        <Tex block>{String.raw`F(s,s')=\gamma\,\Phi(s')-\Phi(s)`}</Tex>
        <p>{`Shaping that cannot be farmed has this form: choose a potential Φ(s), a guess of how good each cell is, and pay the change in the guess. We take Φ(s) = minus the steps to the goal, so Φ is −4 at the start and 0 at the goal. On our six-step episode the payments are 0.9 × (−5) − (−4) = −0.50, then 0.9 × (−4) + 5 = +1.40, +1.30, +1.20, +1.10 and 0.9 × 0 + 1 = +1.00. Their discounted sum is ${n2(SH.sumF)}, exactly −Φ(start): the payments telescope, each cell's Φ is paid once on the way in and taken back on the way out, and only the two ends survive.`}</p>
        <p>{`Now try to farm it. The round trip (0,0) → (1,0) → (0,0) pays ${sg(LOOPF.out)} then ${sg(LOOPF.back)}, ${sg(LOOPF.sum)} in all, which looks like a gain. Discounted, it is not: after 60 steps of bouncing the running total is below 4, the same ceiling, and any plan that wins also collects the 4. The loop gains nothing the real goal does not already give.`}</p>
      </>
    ),
    stage: at(5, <ShapeMovie />),
    takeaway: 'Paying the change in a potential telescopes to start and end, so there is nothing to farm.',
  },
  {
    title: 'Shaping leaves the best policy alone',
    body: (
      <>
        <p>{`From (0,0) the best total for each first move without shaping is up ${n2(5.9049)}, right ${n2(7.29)}, down ${n2(6.561)}, left ${n2(6.561)} (down and left bump the wall and lose a step). With shaping each is larger by exactly −Φ(0,0) = 4: ${n2(9.9049)}, ${n2(11.29)}, ${n2(10.561)}, ${n2(10.561)}. The order is the same, so the best move is the same. At (3,0), move right is worth 10 plain and 10 − (−1) = 11 shaped. In general Q′(s,a) = Q(s,a) − Φ(s); the offset depends on the cell, not the action, so the best action in every cell is unchanged. We checked all ${QCMP.n} non-goal cells by value iteration: the best moves agree in ${QCMP.same} of ${QCMP.n}, largest difference ${QCMP.maxErr < 1e-9 ? 'below 1e-9' : n3(QCMP.maxErr)}.`}</p>
        <p>{`What shaping does change is the learner's starting belief. A table that starts at 0 settles after ${n1(SETTLE_MEAN.shaped)} episodes on the shaped reward, and ${NSHAPED_FAIL} of ${NSEED} seeds have not got there in ${NEP}: zero is a pessimistic start when every true value is now positive. Start the table at −Φ(s) and the run is ${PHI_SAME ? 'identical, step for step,' : 'close to'} the unshaped one (${n1(SETTLE_PHI)} episodes). So shaping is not a free speed-up here; it is a way to put prior knowledge in without changing what is best. The proof above is why it is safe to add; the farmed bonus of step 4 had no such guarantee.`}</p>
      </>
    ),
    stage: at(6, <InvarMovie />),
    takeaway: 'Q′(s,a) = Q(s,a) − Φ(s): the same best action everywhere.',
  },
  {
    title: 'Termination versus truncation',
    body: (
      <>
        <p>{`A learner updates Q(s,a) toward r + γ · max Q(s′), except when the episode truly ended, where the future is zero. Take the last step of a ${TLIM}-step episode: the agent at (2,0) goes right to (3,0), reward 0, and the clock runs out. If we treat that as a real ending the target is 0. If we remember that the world would have continued, the target is 0 + 0.9 × Q(3,0) = 0.9 × ${n2(TT.qNext)} = ${n2(TT.boot)}. The first tells the agent that walking toward the goal is worthless whenever time happens to expire; the second keeps the true value.`}</p>
        <p>{`So terminated cuts the bootstrap and truncated does not. In our tabular runs the mistake is small, because the table has no clock in its state: the mean value of Q((2,0), right) after ${NEP} episodes is ${n2(TT.meanRight)} with the correct rule and ${n2(TT.meanWrong)} with the wrong one, and the greedy policy settles after ${n1(SETTLE_MEAN.sparse)} against ${n1(TT.settleWrong)} episodes on average. It matters more as the time limit gets short or the values near the limit get large. Gym-style environments return both flags for exactly this reason.`}</p>
      </>
    ),
    stage: at(7, <TruncMovie />),
    takeaway: 'Terminated: no future. Truncated: the future exists, we just stopped looking.',
  },
  {
    title: 'Normalising rewards and observations',
    body: (
      <>
        <p>{`Learners work best when numbers are near 1. Take the returns of six episodes of an agent that follows the best dense policy half the time (the rest random): their mean is ${n2(STD6.m)} and their spread (standard deviation) is ${n2(STD6.sd)}. Subtract the mean and divide by the spread: each return becomes (x − ${n2(STD6.m)}) / ${n2(STD6.sd)}, so the first, ${n2(STD6.z[0] * STD6.sd + STD6.m)}, becomes ${n2(STD6.z[0])}. The same recipe applied to the x coordinate of a random walk (mean ${n2(OBSX.m)}, spread ${n2(OBSX.sd)}) turns it into numbers around 0.`}</p>
        <p>{`Dividing every reward by a positive number never changes which behaviour is best. Adding a constant does. Add +${SHIFT.c} to every reward of the dense problem: a step now pays ${SHIFT.c - 1} instead of −1 and the goal pays ${10 + SHIFT.c}. Reaching the goal in four steps is worth ${n2(SHIFT.goalPath)}; staying alive and bumping the wall forever is worth ${SHIFT.c - 1} / (1 − 0.9) = ${n2(SHIFT.stay)}. The best first move from the start flips from right to up, away from the goal. Shifts reward staying alive and punish ending; scale freely, shift only with care. In practice both statistics are kept as running estimates updated every batch, and applied to observations too.`}</p>
      </>
    ),
    stage: at(8, <NormMovie />),
    takeaway: 'Scale by a positive number if you like; adding a constant can turn a finish into a loss.',
  },
  {
    title: 'Vectorised environments',
    body: (
      <>
        <p>{`One agent stepping one world wastes the learner's time. A vectorised environment holds several copies and steps them together: the policy gets a batch of ${VEC.N} observations, picks ${VEC.N} actions at once, and receives ${VEC.N} rewards and ${VEC.N} flags. Watch four copies for six steps. In the fourth step copy 0, which walked right every time, enters the goal: reward ${VEC.rows[3].r[0]}, done = True. The vector environment resets that copy on its own, so on the next call copy 0 is back at the start cell (0,0) and moves again, while the others carry on mid-episode. The final observation of the old episode is kept aside so the learner can still compute its update.`}</p>
        <p>{`The batch also helps learning: ${VEC.N} copies at different points of their episodes give updates that are less alike than one copy's consecutive steps. The cost is that the copies must all be ready before the next action is chosen, so one slow world holds the rest up, and the observations are batched arrays with shape (${VEC.N}, 2) rather than single pairs.`}</p>
      </>
    ),
    stage: at(9, <VecMovie />),
    takeaway: 'Several worlds stepped together, with finished ones reset automatically.',
  },
  {
    title: 'Curriculum: start where winning is likely',
    body: (
      <>
        <p>{`Make the problem harder: only ${CTL} steps per episode. Now a random walk from the start reaches the goal with probability ${n3(RW6[0])}, nearly never, so a sparse reward gives almost no signal. A curriculum starts the agent near the goal and moves the start back in stages. The goal is four steps away; from the cell next to it a random walk succeeds with probability ${n2(RW6[3])}. We use three stages of 10 episodes (start within 1 step, within 2, within 3) and then the real start. (The stage lengths are our choice.)`}</p>
        <p>{`Over ${NSEED} seeds, the greedy policy from the real start settles after ${n1(CURR_SETTLE)} episodes with the curriculum and ${n1(PLAIN_SETTLE)} without; at episode 40 the share of seeds that succeed is ${pc(CURR_CURVE[40])} against ${pc(PLAIN_CURVE[40])}. It is one small world and one set of stage lengths, so read it as an illustration. The idea is to let early wins teach the values that later, harder starts reuse. Its failure mode is also real: a curriculum that stays easy too long trains for the wrong situation. For longer-horizon and model-based tools see `}<a href="/lessons/lc-advanced-rl">advanced RL</a>.</p>
      </>
    ),
    stage: at(10, <CurrMovie />),
    takeaway: 'Move the start back in stages so the first successes happen early.',
  },
  {
    title: 'When no one can write the reward: preferences',
    body: (
      <>
        <p>{`For tasks like "write a helpful answer" there is no formula. Instead people compare two outputs and say which is better, and we fit a reward model whose scores explain those choices. The Bradley-Terry rule says the chance that A beats B is σ(r_A − r_B), with σ(x) = 1 / (1 + e^−x). Take scores r_A = ${BT1.ra} and r_B = ${BT1.rb}: σ(1.5) = ${n3(BT1.p)}. If the person did prefer A the loss is −ln ${n3(BT1.p)} = ${n3(BT1.loss)}. The gradient on r_A is −(1 − p) = ${n3(BT1.gA)}, so one step of size 1 moves the scores to ${n3(BT1.ra2)} and ${n3(BT1.rb2)}; the chance becomes ${n3(BT1.p2)} and the loss ${n3(BT1.loss2)}.`}</p>
        <p>{`With only two items and 8 of 10 people preferring A, the best gap is ln(8/2) = ${n3(BT1.mle)}. We then fit three behaviours from invented demonstration counts (8 of 10, 7 of 10, 9 of 10): the learned scores are ${BT_FIT.final.map((v) => n2(v)).join(', ')}, the loss falls from ${n3(BT_FIT.loss0)} to ${n3(BT_FIT.loss)}, and the model predicts A over B with ${pc(BT_FIT.pAB)}, close to the observed 80%. A reward model is a learned reward, so everything above applies to it: a policy trained against it will find the behaviours it scores too high, as with the farmed checkpoint. Reward models are the starting point of the human-feedback methods in `}<a href="/lessons/lc-advanced-rl">advanced RL</a>{`; for choosing between options by trial see `}<a href="/lessons/lc-bandits">bandits</a>.</p>
      </>
    ),
    stage: at(11, <PrefMovie />),
    takeaway: 'Bradley-Terry: P(A beats B) = σ(r_A − r_B); fit scores so the human choices are likely.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What do reset() and step() return?</dt><dd>{`reset() gives the first observation; step(a) gives the next observation, the reward, terminated and truncated. In our world the six-move episode ends with reward 10 and terminated = True.`}</dd></dl>
        <dl className="lsn-qa"><dt>Sparse or dense reward?</dt><dd>{`Sparse is cleaner but a random walk finds the goal only ${pc(RW_START)} of the time here. Dense learns sooner (settling after ${n1(SETTLE_MEAN.dense)} episodes against ${n1(SETTLE_MEAN.sparse)}) but adds terms the agent can exploit.`}</dd></dl>
        <dl className="lsn-qa"><dt>Give a reward-hacking example and how you would see it.</dt><dd>{`A +3 checkpoint bonus, farmed in a loop worth ${n2(FARM.loop)} against ${n2(FARM.goalPath)} for finishing. The logged score stays high while the share reaching the goal falls to ${Math.round(CURVE.farm[NEP - 1] * 100)}%; watch behaviour, not only the curve.`}</dd></dl>
        <dl className="lsn-qa"><dt>Write potential-based shaping and why the policy is unchanged.</dt><dd>{`F = γΦ(s′) − Φ(s). The discounted payments telescope to −Φ(start), so Q′(s,a) = Q(s,a) − Φ(s): the offset does not depend on the action. In our world the sum was ${n2(SH.sumF)} and ${QCMP.same} of ${QCMP.n} cells kept their best moves.`}</dd></dl>
        <dl className="lsn-qa"><dt>Termination versus truncation?</dt><dd>{`Terminated means the task ended: no future, target = r. Truncated means a time limit: bootstrap, target = r + γ max Q(s′), here 0 + 0.9 × ${n2(TT.qNext)} = ${n2(TT.boot)} instead of 0.`}</dd></dl>
        <dl className="lsn-qa"><dt>Is it safe to normalise rewards?</dt><dd>{`Dividing by a positive number is; adding a constant is not. +${SHIFT.c} per step made staying alive worth ${n2(SHIFT.stay)} against ${n2(SHIFT.goalPath)} for finishing.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why vectorise, and what is a curriculum for?</dt><dd>{`Vectorising steps ${VEC.N} worlds per policy call and resets finished ones automatically. A curriculum makes the first successes likely when chance finds the goal only ${pc(RW6[0])} of the time.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does Bradley-Terry say?</dt><dd>{`P(A beats B) = σ(r_A − r_B); with scores 2.0 and 0.5 that is ${n3(BT1.p)}. Fit the scores so the human choices are likely, then treat the model as a reward that can also be gamed.`}</dd></dl>
      </>
    ),
    stage: at(12, <BoardMovie />),
    takeaway: 'Write the reward for the behaviour you want, look for loops, shape with potentials, and keep the two ending flags apart.',
  },
];

void [sd];
export default function LcRlEnvironmentsAndRewardEngineering({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
