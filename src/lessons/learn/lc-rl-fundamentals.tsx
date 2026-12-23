import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BellmanMovie, McTdMovie, PolicyIterMovie, ValueIterMovie } from '../three/learn/RlfMoviesB';
import { BridgeMovie, ExploreMovie, OnOffMovie, QSarsaMovie } from '../three/learn/RlfMoviesC';
import { LoopMovie, PolicyMovie, ReturnMovie, ValueMovie } from '../three/learn/RlfMoviesA';
import {
  ACT, CELL, CUR_EPS, CUR_Q, CUR_S, EG_DRAWS, EG_Q, G_BY_GAMMA, G_T, GROUP, LIVE, MCTD, MCTD_CURVE, MCTD_RUNS, OFF, PI, Q_EDGE, Q_RAND, RISK, ROUTE_Q, ROUTE_S, RUN_Q, SEEDS, START, TRAJ,
  V_BEH, V_EDGE, V_RAND, VI, n2, n3, nz, qOf, sid,
} from '../three/learn/rlfStoryData';

const FLOW = ['Loop', 'Return', 'Policy', 'V and Q', 'Bellman', 'Value iteration', 'Policy iteration', 'MC and TD', 'Q-learning, SARSA', 'Exploration', 'On and off policy', 'Next', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="RL fundamentals flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const U = RUN_Q.upd, qS = qOf(VI.V, START), qStar = qOf(VI.V, CELL);
const newQ = U.q + 0.5 * (U.target.q - U.q), newS = U.q + 0.5 * (U.target.sarsa - U.q);
const cross = MCTD_CURVE.mc.findIndex((m, e) => e > 0 && MCTD_CURVE.td[e] < m);
const bi = GROUP.eps.reduce((b, e, i) => (e.G > GROUP.eps[b].G ? i : b), 0), BE = GROUP.eps[bi];
const dlt = VI.hist.map((h, k) => (k ? Math.max(...h.map((v, s) => Math.abs(v - VI.hist[k - 1][s]))) : 0));

const STEPS: LessonStep[] = [
  {
    title: 'The loop: state, action, reward',
    body: (
      <>
        <p className="lsn-definition"><b>Reinforcement learning (RL)</b> trains an <b>agent</b> to choose actions in an <b>environment</b> so that the total reward it collects over time is as large as possible. At each step the agent sees a state, picks an action, and the environment answers with a reward and a new state.</p>
        <p><b>In plain words:</b> nobody tells the agent what the right move is. It tries things, gets numbers back, and has to work out which moves lead to more numbers later.</p>
        <p>{`Every picture in this lesson uses one tiny world: a grid of 5 columns and 3 rows, 15 cells. The agent starts in the bottom-left cell S at (0, 0). The bottom-right cell (4, 0) is the goal, worth +10. The three cells between them, (1, 0) to (3, 0), are a cliff: stepping on one costs −50. Both the goal and the cliff end the episode. Everything else pays 0, and walking into a wall leaves the agent where it is. That leaves ${LIVE.length} cells where a choice has to be made, and four moves in each.`}</p>
        <p>{`Here is one whole episode, written as the environment would see it. From S the agent goes up to (0, 1), then right four times along the row above the cliff to (4, 1), then down into the goal. That is ${TRAJ.A.length} moves and the rewards were (${TRAJ.R.join(', ')}). The agent was never told this was a good route. All it saw were states and those six numbers.`}</p>
      </>
    ),
    stage: at(0, <LoopMovie />),
    takeaway: 'State in, action out; the environment returns a reward and the next state; repeat until the episode ends.',
  },
  {
    title: 'Return and the discount γ',
    body: (
      <>
        <p>{`One reward at a time does not say much, so RL scores a whole stretch of the future with the return G: the rewards that follow, each shrunk by a discount γ for every step it is delayed. Take the route above with γ = 0.9. The goal reward of 10 arrives on the sixth step, so by the time we collect it, it has been shrunk by 0.9 five times: 0.9⁵ = 0.59049, and G₀ = 0.59049 × 10 = ${nz(G_T[0])}.`}</p>
        <Tex block>{String.raw`G_t = r_{t+1} + \gamma\, r_{t+2} + \gamma^2 r_{t+3} + \dots = r_{t+1} + \gamma\, G_{t+1}`}</Tex>
        <p>{`The second form is how you compute it in practice: start at the end, where G = 10, then each earlier return is the reward plus 0.9 times the next one, giving ${G_T.slice(1).reverse().map((g) => nz(g)).join(', ')} and finally ${nz(G_T[0])} at S. A reward is worth 0.9 less for each step it is delayed, which is why the shortest route to the goal is the best one even though every route ends in the same +10.`}</p>
        <p>{`γ is a dial for how far ahead the agent looks. The same route has G₀ = ${nz(G_BY_GAMMA[0].G0)} with γ = 0.5, ${nz(G_BY_GAMMA[1].G0)} with γ = 0.9 and ${nz(G_BY_GAMMA[2].G0)} with γ = 1. A rule of thumb is that the agent looks about 1/(1 − γ) steps ahead: 2 steps for γ = 0.5, 10 for γ = 0.9. With γ = 1 there is no horizon at all, which is only safe when episodes are guaranteed to end.`}</p>
      </>
    ),
    stage: at(1, <ReturnMovie />),
    takeaway: 'Return = rewards shrunk by γ per step of delay; G = r + γ·G_next, worked backwards from the end.',
  },
  {
    title: 'Policy: the agent’s rule for acting',
    body: (
      <>
        <p>{`A policy π is the rule the agent follows: for each state, which action to take, or with what probability to take each. At the cell (3, 1), just above the cliff, policy A is “always right”: π(right | s) = 1 and the other three are 0. Policy B is the random one: π(a | s) = ¼ for each of the four moves, and 4 × 0.25 = 1 as probabilities must.`}</p>
        <p>{`A policy is therefore just a table with one entry per state. Policy A, which follows the route of step 1, has an arrow in each of the ${LIVE.length} cells. Policy B has four equal arrows in every cell, and from S it jumps into the cliff a quarter of the time on the very first move. Everything that follows is about finding a better table: learning in RL means changing this table until the returns it produces are as large as possible.`}</p>
      </>
    ),
    stage: at(2, <PolicyMovie />),
    takeaway: 'A policy maps each state to an action (or a distribution over actions); learning means improving that table.',
  },
  {
    title: 'Value functions: V and Q',
    body: (
      <>
        <p>{`Given a policy, how good is each cell? The value V(s) is the return the agent can expect if it starts in s and follows the policy. For the edge route this is easy to compute by hand because nothing is random. From (4, 1) the policy goes down into the goal: V = 10. From (3, 1) it goes right, so V = 0 + 0.9 × 10 = 9; from (2, 1), 0.9 × 9 = 8.1; and so on back to S: V(0, 0) = ${nz(V_EDGE[START])}, the same number as the return in step 2. The row above is worth 0.9 times the row below, because the route steps down first.`}</p>
        <p>{`Q(s, a) is the finer question: how good is it to take action a first and then follow the policy? At (3, 1): Q(up) = 0.9 × ${nz(V_EDGE[sid(3, 2)])} = ${nz(Q_EDGE[0], 3)}, Q(right) = 0.9 × 10 = ${nz(Q_EDGE[1], 3)}, Q(left) = ${nz(Q_EDGE[3], 3)}, and Q(down) = −50 because down is the cliff. The policy chose right, so V(3, 1) = Q(right) = ${nz(V_EDGE[CELL])}; in general V is the policy-weighted average of Q.`}</p>
        <Tex block>{String.raw`V^\pi(s)=\sum_a \pi(a\mid s)\,Q^\pi(s,a)\qquad Q^\pi(s,a)=r+\gamma\,V^\pi(s')\ \text{(here, with no randomness in the moves)}`}</Tex>
        <p>Q is what makes control easy: if you know Q for every move, you pick the largest, and no model of the world is needed.</p>
      </>
    ),
    stage: at(3, <ValueMovie />),
    takeaway: 'V scores a state under a policy; Q scores a first move; pick the move with the largest Q.',
  },
  {
    title: 'The Bellman equation, on one cell',
    body: (
      <>
        <p>{`Values obey a one-step rule: the value of a cell is the average, over the policy’s moves, of the immediate reward plus γ times the value of where you land. Take the random policy and the cell (3, 1). Its four neighbours have values ${n3(V_RAND[sid(3, 2)])} (up), ${n3(V_RAND[sid(4, 1)])} (right) and ${n3(V_RAND[sid(2, 1)])} (left), and down is the cliff. The four terms are ${n3(Q_RAND[0])}, ${n3(Q_RAND[1])}, −50 and ${n3(Q_RAND[3])}; they sum to ${n3(Q_RAND.reduce((a, b) => a + b, 0))}, and a quarter of that is ${n3(V_RAND[CELL])}, the value in the solved table. The cell’s value is the cliff’s share, dragging an average of mostly ugly options down.`}</p>
        <Tex block>{String.raw`V^\pi(s)=\sum_a \pi(a\mid s)\,\big[r+\gamma V^\pi(s')\big]\qquad V^*(s)=\max_a\,\big[r+\gamma V^*(s')\big]`}</Tex>
        <p>{`If the agent plays only the best move instead of averaging, the same cell gives max(${qStar.map((v) => nz(v, 3)).join(', ')}) = ${nz(Math.max(...qStar), 3)}. That is the Bellman optimality equation, and V* means the value under the best possible policy. Both equations hold in every cell at once, which is what lets us solve for all the values together instead of simulating.`}</p>
      </>
    ),
    stage: at(4, <BellmanMovie />),
    takeaway: 'Bellman: a cell’s value = average (or max) over moves of reward + γ × value of the next cell.',
  },
  {
    title: 'Value iteration: sweep until nothing changes',
    body: (
      <>
        <p>{`Value iteration turns the optimality equation into a procedure: start with V = 0 everywhere, and in each sweep replace every cell’s value by the best one-step lookahead using the previous table. Sweep 1 gives (4, 1) the value 10, because moving down earns +10 and 0.9 × 0 on top; every other cell is still 0. Sweep 2 gives (3, 1) the value 0.9 × 10 = ${nz(VI.hist[2][sid(3, 1)])}. Sweep 3 reaches (2, 1) with ${nz(VI.hist[3][sid(2, 1)])}, sweep 4 reaches (1, 1) with ${nz(VI.hist[4][sid(1, 1)])}, sweep 5 reaches (0, 1) and sweep 6 reaches S with ${nz(VI.hist[6][START])}. Value flows backward from the goal, one cell per sweep.`}</p>
        <p>{`The largest change per sweep is ${dlt.slice(1).map((d) => nz(d, 3)).join(', ')}, and the last zero says the table is final. Reading off the policy is one more small step: at S the four Q values are ${qS.map((v) => nz(v, 3)).join(', ')}, so “up” wins (right is the cliff, and the two wall bumps cost a step), and at (3, 1) “right” wins. The best policy turns out to be the edge route we have been following all along.`}</p>
        <Tex block>{String.raw`V_{k+1}(s)=\max_a\,\big[r+\gamma\,V_k(s')\big]`}</Tex>
        <p>Value iteration needs the rules of the world (what each move does and pays), so it is planning, not learning. The next steps drop that requirement.</p>
      </>
    ),
    stage: at(5, <ValueIterMovie />),
    takeaway: 'Repeat the Bellman max-backup in every cell; value spreads backward from the goal until the table stops changing.',
  },
  {
    title: 'Policy iteration: evaluate, improve, repeat',
    body: (
      <>
        <p>{`Policy iteration reaches the same answer from the other side. Round 1 evaluates the random policy (the values you saw in step 5), then improves it: at every cell, switch to the move with the largest Q. At (3, 1) the Q values under the random policy are ${n3(Q_RAND[0])}, ${n3(Q_RAND[1])}, −50 and ${n3(Q_RAND[3])}, so the new rule is “right”. Do this in all ${LIVE.length} cells and you have a new policy.`}</p>
        <p>{`Then evaluate that policy and improve again. ${PI.map((r, k) => `Round ${k + 1} ${k === 0 ? 'changes every cell' : r.changed === 0 ? 'changes nothing, so it stops' : `changes ${r.changed} cell${r.changed > 1 ? 's' : ''}`}${Math.abs(r.V[START]) < 5e-4 ? ' (the policy going in still loops at the left wall, so V(S) = 0)' : k === PI.length - 1 ? ` (V(S) = ${n3(r.V[START])})` : ''}`).join('; ')}. A policy that no longer changes is the best policy, and it is the same arrows value iteration found. The two methods differ in the amount of evaluation they do between improvements: policy iteration evaluates fully, value iteration does a single sweep.`}</p>
      </>
    ),
    stage: at(6, <PolicyIterMovie />),
    takeaway: 'Evaluate the policy, make it greedy, repeat; stop when the policy stops changing.',
  },
  {
    title: 'Learning without a model: Monte Carlo and TD(0)',
    body: (
      <>
        <p>{`From here on the agent does not know the world’s rules; it only has experience. Two ways to estimate V from episodes. Monte Carlo waits until the episode ends, then moves each visited cell’s value a fraction α toward the return that actually followed. After one run of our route with α = 0.5 and V = 0 everywhere, V(0, 0) ← 0 + 0.5 × (${nz(G_T[0])} − 0) = ${nz(0.5 * G_T[0], 3)}, and every other cell on the route is updated too.`}</p>
        <p>{`TD(0) does not wait. After each step it moves V(s) toward r + γ V(s′), using its own current guess for the next cell. In the first episode every guess is still 0, so only the last step, which sees the real reward of 10, changes anything: V(4, 1) ← 0 + 0.5 × (10 + 0 − 0) = 5. Monte Carlo moved six cells, TD moved one. TD’s information then creeps one cell back per episode: after ${MCTD.tdFirst.length} repeats of this fixed route, TD has a value of ${nz(MCTD.tdFirst[MCTD.tdFirst.length - 1], 3)} at S while Monte Carlo is at ${nz(MCTD.mcFirst[MCTD.mcFirst.length - 1], 3)} (true: ${nz(G_T[0])}).`}</p>
        <Tex block>{String.raw`\text{MC: } V(s)\leftarrow V(s)+\alpha\,[\,G_t-V(s)\,]\qquad \text{TD(0): } V(s)\leftarrow V(s)+\alpha\,[\,r+\gamma V(s')-V(s)\,]`}</Tex>
        <p>{`That is on a route with no randomness. With the random policy, Monte Carlo’s targets are noisy whole-episode returns while TD’s are smoother but lean on a guess. Averaged over ${MCTD_RUNS} seeded runs with α = 0.1, the error of Monte Carlo is lower early (episode 20: ${n2(MCTD_CURVE.mc[20])} against ${n2(MCTD_CURVE.td[20])}) and TD is lower later (episode 200: ${n2(MCTD_CURVE.td[200])} against ${n2(MCTD_CURVE.mc[200])}${cross > 0 ? `, from about episode ${cross} on` : ''}). TD also works inside episodes that never end, which Monte Carlo cannot.`}</p>
      </>
    ),
    stage: at(7, <McTdMovie />),
    takeaway: 'Monte Carlo targets the full return; TD(0) targets r + γV(next), one step at a time.',
  },
  {
    title: 'Q-learning and SARSA: one update each',
    body: (
      <>
        <p>{`To act we need Q, not just V, and the TD idea carries over. Here is a real update from a seeded run (episode ${U.ep + 1}): the agent was at (${U.s % 5}, ${Math.floor(U.s / 5)}), took ${ACT[U.a]}, got r = ${U.r} and landed in (${U.s2 % 5}, ${Math.floor(U.s2 / 5)}), where the table currently reads (${U.qn.map((v) => nz(v, 3)).join(', ')}) for (up, right, down, left). Q(s, a) is ${nz(U.q, 3)}.`}</p>
        <p>{`Q-learning asks: what is the best I could do from the new cell? Its target is 0 + 0.9 × ${nz(Math.max(...U.qn), 3)} = ${nz(U.target.q, 3)}, so Q ← ${nz(U.q, 3)} + 0.5 × (${nz(U.target.q, 3)} − ${nz(U.q, 3)}) = ${nz(newQ, 3)}. SARSA asks: what did I actually do next? The agent’s next move, chosen with a little exploration, was ${ACT[U.a2]}, whose value is ${nz(U.qn[U.a2], 3)}, so its target is ${nz(U.target.sarsa, 3)} and Q ← ${nz(newS, 3)}. Same experience, very different lesson.`}</p>
        <Tex block>{String.raw`Q(s,a)\leftarrow Q(s,a)+\alpha\,\big[\,r+\gamma\max_{a'}Q(s',a')-Q(s,a)\,\big]\quad\text{(Q-learning; SARSA uses }Q(s',a')\text{ of the move actually taken)}`}</Tex>
        <p>The name SARSA is just the five things the update uses in a row: state, action, reward, next state, next action.</p>
      </>
    ),
    stage: at(8, <QSarsaMovie />),
    takeaway: 'Q-learning’s target is the max over next moves; SARSA’s is the next move actually taken.',
  },
  {
    title: 'Exploration: ε-greedy and the learning curve',
    body: (
      <>
        <p>{`The agent must also decide which move to try. Always taking the best-looking move (greedy) can lock it onto a mediocre route; always acting randomly never uses what it learned. ε-greedy mixes them: with probability ε pick a random move, otherwise the best one. At S the learned row is (${EG_Q.map((v) => nz(v, 2)).join(', ')}), so “up” is greedy. With ε = 0.1 it gets probability 1 − 0.1 + 0.1/4 = 0.925 and each other move 0.1/4 = 0.025, which sums to 1. In six seeded draws, ${EG_DRAWS.filter((d) => d.explore).length} fell below ε and were exploring moves.`}</p>
        <p>{`What does exploring cost? Training Q-learning for ${CUR_Q.sm.length} episodes, averaged over ${SEEDS} seeded runs, the return per episode during the last 50 episodes is ${CUR_EPS.map((c) => `${n2(c.avgLast)} for ε = ${c.eps}`).join(', ')}: more exploring means more falls into the cliff while learning. But the route each run finally learns is better with more exploring: the greedy route is worth ${CUR_EPS.map((c) => n2(c.greedyG0)).join(', ')} respectively (the best possible is ${nz(RISK.edge0[START])}), and the best route was found in ${CUR_EPS.map((c) => c.routes.row1).join(', ')} of ${SEEDS} runs. In practice ε starts high and is turned down over time.`}</p>
      </>
    ),
    stage: at(9, <ExploreMovie />),
    takeaway: 'ε-greedy trades reward now for information about better moves; a small ε that shrinks is the usual compromise.',
  },
  {
    title: 'On-policy against off-policy',
    body: (
      <>
        <p>{`Q-learning learns the value of the best policy while behaving with ε of randomness: it is off-policy. SARSA learns the value of the policy it is actually running, random slips included: on-policy. That sounds like a technicality until the cliff is near. Take the edge route with 10% of moves random. At (3, 1) the planned move right has probability ${nz(1 - 0.1 + 0.1 / 4, 3)} and each other move 0.025, one of which is the cliff, costing 0.025 × 50 = 1.25 on every visit. Over the whole route, the value of S is ${n3(RISK.edgeE[START])} on the edge and ${n3(RISK.safeE[START])} on the longer route along the top row, which is the opposite order from the no-slip values ${n3(RISK.edge0[START])} and ${n3(RISK.safe0[START])}.`}</p>
        <p>{`The learned routes show it. Q-learning takes the ${ROUTE_Q.steps}-step edge route (G = ${nz(ROUTE_Q.G0)}) in ${CUR_Q.routes.row1} of ${SEEDS} runs; SARSA takes a ${ROUTE_S.steps}-step safe route in ${SEEDS - CUR_S.routes.row1} of ${SEEDS} (G = ${nz(ROUTE_S.G0)}), and does better while it is still exploring (${n2(CUR_S.avgLast)} against ${n2(CUR_Q.avgLast)} in the last 50 episodes). Turn exploration off and the edge route is better.`}</p>
        <p>{`The practical gain of off-policy learning is that data can come from anywhere. Trained only on 2000 episodes of completely random moves, Q-learning’s greedy policy matches the best policy in ${OFF.q.agree} of ${LIVE.length} cells and its route is ${OFF.q.route.steps} steps long. SARSA on the same data learns about the random policy and matches in ${OFF.s.agree} of ${LIVE.length}.`}</p>
      </>
    ),
    stage: at(10, <OnOffMovie />),
    takeaway: 'Off-policy learns the best policy from any data; on-policy learns the policy it actually runs, risks included.',
  },
  {
    title: 'From tables to PPO and GRPO',
    body: (
      <>
        <p>{`A table with one entry per state cannot hold an image or a sentence, so real systems replace it with a neural network and often learn the policy directly. The quantity that carries over unchanged is the advantage: how much better than usual a particular outcome was. In the ε = 0.3 behaviour around the learned greedy route, one sampled episode from S took ${BE.len} steps to the goal, so G = 0.9^${BE.len - 1} × 10 = ${n3(BE.G)}. The exact value of S under that behaviour is ${n3(V_BEH[START])}, so the advantage is ${n3(BE.G)} − (${n3(V_BEH[START])}) = ${n3(BE.G - V_BEH[START])}: much better than typical, so make it likelier. PPO multiplies that advantage by a clipped probability ratio so each update stays small.`}</p>
        <p>{`Another way to get a baseline is to sample a group and compare within it. The four sampled returns from S were (${GROUP.eps.map((e) => nz(e.G, 3)).join(', ')}), with mean ${n3(GROUP.mean)} and standard deviation ${n3(GROUP.sd)}, giving normalised advantages (${GROUP.adv.map((a) => n2(a)).join(', ')}). That group-relative form is the idea behind GRPO, and it needs no separate value network.`}</p>
        <p>For the bandit case, where there is only one state, see <a href="/docs/reinforcement-learning/bandits">bandits</a>. The policy-gradient methods themselves are built out in <a href="/docs/reinforcement-learning/advanced-rl">advanced RL</a>, and the PPO and GRPO updates are worked step by step in <a href="/docs/deep-learning/advanced-architectures">advanced architectures</a>.</p>
      </>
    ),
    stage: at(11, <BridgeMovie />),
    takeaway: 'Advantage = how much better than expected; PPO and GRPO are two ways to estimate it and use it safely.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is the difference between V and Q?</dt><dd>{`V(s) is the expected return from a state under a policy; Q(s, a) is the same but after forcing action a first. In our world V(3, 1) = ${nz(V_EDGE[CELL])} for the edge route, while its four Q values are ${Q_EDGE.map((v) => nz(v, 3)).join(', ')}.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does γ control?</dt><dd>{`How much delayed reward counts. The same route has a return of ${nz(G_BY_GAMMA[0].G0)} at γ = 0.5 and ${nz(G_BY_GAMMA[1].G0)} at γ = 0.9; the effective horizon is about 1/(1 − γ) steps.`}</dd></dl>
        <dl className="lsn-qa"><dt>Value iteration or policy iteration?</dt><dd>{`Both need the world’s rules and reach the same policy. Value iteration did ${VI.sweeps} sweeps here; policy iteration did ${PI.length} rounds of full evaluation and improvement.`}</dd></dl>
        <dl className="lsn-qa"><dt>Monte Carlo against TD?</dt><dd>Monte Carlo targets the whole return (unbiased, noisy, needs episodes to end); TD(0) targets r + γV(next) (lower variance, uses a guess, learns every step).</dd></dl>
        <dl className="lsn-qa"><dt>Why is Q-learning off-policy and SARSA on-policy?</dt><dd>Q-learning’s target takes the max over next moves whatever was actually played; SARSA’s target uses the next move actually taken, so it learns about the exploring policy it runs.</dd></dl>
        <dl className="lsn-qa"><dt>Why explore at all?</dt><dd>{`A purely greedy agent can settle on a worse route. With ε = 0 the learned route was worth ${n2(CUR_EPS[0].greedyG0)} against ${n2(CUR_EPS[2].greedyG0)} at ε = 0.3 (best: ${nz(RISK.edge0[START])}), at the price of fewer falls while learning.`}</dd></dl>
      </>
    ),
    stage: at(12, <LoopMovie />),
    takeaway: 'MDP loop, return, V and Q, Bellman, DP planning, MC and TD, Q-learning and SARSA, ε-greedy, on and off policy.',
  },
];

export default function LcRlFundamentals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
