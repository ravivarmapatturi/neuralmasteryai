import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_CLIFF, MSR_VI } from '../three/learn/MsrRlFundMath';
import { MsrCliffMovie, MsrGridMovie } from '../three/learn/MsrRlFundScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const V = MSR_VI.hist;
const Q = MSR_CLIFF.q, S = MSR_CLIFF.sarsa;

const FLOW = ['Agent loop', 'Policy + value', 'Bellman', 'Q-learning', 'On vs off', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="rl fundamentals flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'One loop, four values',
    body: (
      <>
        <p className="lsn-definition"><b>Reinforcement learning (RL)</b> trains an <b>agent</b> to choose actions in an environment to maximize cumulative reward: at each step it observes a state, takes an action, receives a reward, and learns a <b>policy</b> (often via value estimates) from that experience.</p>
        <p><b>In plain words:</b> an agent learns by trying actions, getting rewards, and slowly working out which moves pay off in the long run.</p>
        <p>An agent sees a state, picks an action, the environment returns a reward and the next state, and the loop repeats. The goal is to maximise the discounted return</p>
        <Tex block>{String.raw`G_t = r_{t+1} + \gamma\, r_{t+2} + \gamma^2 r_{t+3} + \dots`}</Tex>
        <p>Formally this is a Markov decision process (S, A, P, R, γ): the next state depends only on the current state and action. The stage is the classic 4×3 gridworld: −0.04 per step, +1 goal, −1 pit, and moves that slip sideways 20% of the time.</p>
      </>
    ),
    stage: at(0, <MsrGridMovie />),
    takeaway: 'MDP = states, actions, transitions, rewards, discount; maximise the return.',
  },
  {
    title: 'Policies and value functions',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Policy π(a|s)</b>How the agent picks actions.</li>
          <li style={def('#16a34a')}><b>V^π(s)</b>Expected return starting in s and following π.</li>
          <li style={def('#ea580c')}><b>Q^π(s, a)</b>Expected return taking a in s, then following π. Acting greedily on Q needs no model.</li>
          <li style={def('#a855f7')}><b>V*, Q*</b>The best achievable values; acting greedily on Q* is optimal.</li>
        </ul>
      </>
    ),
    stage: at(1, <MsrGridMovie />),
    takeaway: 'V scores states, Q scores state-action pairs; greedy on Q* is optimal.',
  },
  {
    title: 'The Bellman equations and value iteration',
    body: (
      <>
        <p>Values satisfy a one-step recursion. The optimality version:</p>
        <Tex block>{String.raw`V^*(s) = \max_a \sum_{s'} P(s' \mid s, a)\,\big[R + \gamma\, V^*(s')\big]`}</Tex>
        <p>Value iteration turns it into an update applied to every state per sweep. {`The start cell's value goes ${V[1][0][0].toFixed(3)}, ${V[2][0][0].toFixed(3)}, ${V[5][0][0].toFixed(3)} (still only step costs) and turns positive once the goal's value has propagated back: ${V[10][0][0].toFixed(3)} at sweep 10, ${MSR_VI.V[0][0].toFixed(3)} at sweep 30.`}</p>
        <p>The greedy policy at the end routes around the pit: in the cell just below it, the best action is to walk away (W) and take the long way round, since heading north would land in −1 80% of the time.</p>
      </>
    ),
    stage: at(2, <MsrGridMovie />),
    takeaway: 'Bellman backup repeated to convergence = value iteration (needs the model P).',
  },
  {
    title: 'Q-learning and SARSA',
    body: (
      <>
        <p>Without the model, learn Q from sampled transitions with a temporal-difference update:</p>
        <Tex block>{String.raw`Q(s,a) \leftarrow Q(s,a) + \alpha\,\big[\,r + \gamma\,\textstyle\max_{a'} Q(s',a') - Q(s,a)\big]`}</Tex>
        <p>That is Q-learning. SARSA replaces the max with <Tex>{String.raw`Q(s', a')`}</Tex>, the action the agent actually takes next. Both are trained here with ε = 0.1, α = 0.5, γ = 1 for 500 episodes on a cliff walk.</p>
      </>
    ),
    stage: at(3, <MsrCliffMovie />),
    takeaway: 'TD update; Q-learning targets the max, SARSA the action taken.',
  },
  {
    title: 'On-policy vs off-policy, made concrete',
    body: (
      <>
        <p>{`Q-learning learns the value of the greedy policy, so its route hugs the cliff edge: ${Q.path.length - 1} steps, the shortest. SARSA learns the value of the ε-greedy policy it is actually running, which sometimes stumbles randomly; it prices that risk in and takes the ${S.path.length - 1}-step route along the top.`}</p>
        <p>{`While still exploring, the safe route wins: average return over the last 100 training episodes is ${Q.avgLast.toFixed(1)} for Q-learning (occasional falls cost −100) vs ${S.avgLast.toFixed(1)} for SARSA. Turn exploration off and Q-learning's route is better.`}</p>
        <p>Off-policy learning (Q-learning, DQN) can reuse old or other agents' data; on-policy (SARSA, PPO) must learn from its own current behaviour.</p>
      </>
    ),
    stage: at(4, <MsrCliffMovie />),
    takeaway: 'Off-policy learns the greedy target; on-policy learns what it actually does.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is the difference between V and Q?</dt><dd>V(s) values a state under a policy; Q(s, a) values taking action a first. Greedy control needs Q (or V plus a model).</dd></dl>
        <dl className="lsn-qa"><dt>Why is Q-learning off-policy?</dt><dd>Its target uses max over next actions, the greedy policy, regardless of which action the behaviour policy took.</dd></dl>
        <dl className="lsn-qa"><dt>What does γ control?</dt><dd>How much future reward counts; γ &lt; 1 keeps infinite sums finite and shortens the effective horizon to ~1/(1−γ).</dd></dl>
        <dl className="lsn-qa"><dt>Value iteration vs Q-learning?</dt><dd>Value iteration is planning with a known model; Q-learning learns from samples without one.</dd></dl>
        <dl className="lsn-qa"><dt>Why did SARSA choose the longer cliff path?</dt><dd>It evaluates the ε-greedy policy, so random steps near the edge carry a real −100 risk in its values.</dd></dl>
      </>
    ),
    stage: at(5, <MsrCliffMovie />),
    takeaway: 'MDP, V/Q, Bellman, TD control, on vs off policy.',
  },
];

export default function LcRlFundamentals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
