import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_TD3 } from '../three/learn/MsrAdvRlMath';
import { MsrOverMovie, MsrPpoMovie } from '../three/learn/MsrAdvRlScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const T = MSR_TD3;

const FLOW = ['Broken assumptions', 'DQN', 'PPO', 'SAC + TD3', 'Beyond online', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="advanced rl flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Each method fixes one broken assumption',
    body: (
      <>
        <p className="lsn-definition"><b>Deep RL algorithms</b> learn policies with neural networks: <b>DQN</b> learns action values, <b>policy-gradient</b> methods such as <b>PPO</b> directly improve the policy with clipped updates, and <b>actor–critic</b> methods combine a policy with a learned value baseline.</p>
        <p><b>In plain words:</b> each advanced method fixes one weak spot of basic trial-and-error learning, such as overconfidence or unstable steps.</p>
        <p>Tabular Q-learning assumes a small table, its own fresh data and a known reward. Advanced RL is a list of fixes for when those break: too many states (deep RL), continuous actions (actor-critic, SAC, TD3), expensive interaction (model-based, offline RL), no reward (imitation, inverse RL), and a reward that is a human preference (RLHF, GRPO).</p>
        <p>The first thing that breaks when you put a neural net in the Q-learning target is the max.</p>
      </>
    ),
    stage: at(0, <MsrOverMovie />),
    takeaway: 'Advanced RL = one fix per broken tabular assumption.',
  },
  {
    title: 'DQN and the overestimation bias',
    body: (
      <>
        <p>DQN fits a network to <Tex>{String.raw`r + \gamma \max_{a'} Q_{\bar\theta}(s', a')`}</Tex> with a replay buffer and a slowly-updated target network for stability. But the max of noisy estimates is biased upward:</p>
        <Tex block>{String.raw`\mathbb{E}\big[\max_a \hat Q(s,a)\big] \ge \max_a \mathbb{E}\big[\hat Q(s,a)\big]`}</Tex>
        <p>{`On the stage every one of 10 actions is truly worth 0 and the critic's error is N(0, 1). Over ${T.single.length} trials the max averages ${T.mSingle.toFixed(3)}, a bias of one and a half standard deviations, which bootstrapping then copies backwards.`}</p>
      </>
    ),
    stage: at(1, <MsrOverMovie />),
    takeaway: 'max over noisy Q = systematic overestimation.',
  },
  {
    title: 'Policy gradients, actor-critic and PPO',
    body: (
      <>
        <p>Policy gradients optimise the policy directly, <Tex>{String.raw`\nabla J = \mathbb{E}[\nabla \log \pi_\theta(a|s)\, A(s,a)]`}</Tex>, which handles continuous actions. Actor-critic uses a learned value as the baseline for the advantage A.</p>
        <p>PPO limits how far one update can move the policy, through the probability ratio r and a clip:</p>
        <Tex block>{String.raw`L^{\text{CLIP}} = \mathbb{E}\big[\min\big(r A,\; \text{clip}(r, 1-\epsilon, 1+\epsilon)\, A\big)\big]`}</Tex>
        <p>With ε = 0.2 and A = +1, the objective stops rising past r = 1.2: at r = 1.5 it is 1.2, not 1.5. With A = −1 it stops falling below r = 0.8. The min keeps it pessimistic, so being wrong in the other direction is never clipped away.</p>
      </>
    ),
    stage: at(2, <MsrPpoMovie />),
    takeaway: 'PPO: no gain for moving the ratio beyond 1 ± ε.',
  },
  {
    title: 'SAC and TD3 for continuous control',
    body: (
      <>
        <p>TD3 fixes the overestimation with twin critics: pick the action with one, value it with the minimum of both. {`On the same toy the clipped target averages ${T.mClip.toFixed(3)}, slightly pessimistic instead of +${T.mSingle.toFixed(2)}; using the second critic alone (double Q) gives ${T.mDbl.toFixed(3)}.`} It also delays actor updates and adds noise to the target action.</p>
        <p>SAC adds an entropy bonus to the reward, <Tex>{String.raw`r + \alpha\,\mathcal{H}(\pi(\cdot|s))`}</Tex>, so the policy stays stochastic, explores and is robust; it also uses clipped twin critics.</p>
      </>
    ),
    stage: at(3, <MsrOverMovie />),
    takeaway: 'TD3: min of twin critics; SAC: maximum entropy + twin critics.',
  },
  {
    title: 'Model-based, offline, imitation and RLHF',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Model-based / world models</b>Learn the dynamics, plan or train inside imagined rollouts; far fewer real interactions, but model errors get exploited.</li>
          <li style={def('#ea580c')}><b>Offline RL</b>Learn from a fixed dataset only. The max problem gets worse on actions the data never took, so CQL and IQL keep Q pessimistic off the data.</li>
          <li style={def('#16a34a')}><b>Imitation / inverse RL</b>Behaviour cloning copies expert actions (compounding errors; DAgger fixes them). Inverse RL recovers the reward that explains the expert.</li>
          <li style={def('#a855f7')}><b>RLHF, RLAIF, GRPO</b>The LLM is the policy, a reward model or verifier gives the reward, a KL penalty keeps it near the reference. GRPO drops the critic and uses group-relative advantages.</li>
        </ul>
      </>
    ),
    stage: at(4, <MsrPpoMovie />),
    takeaway: 'Each family attacks data cost, missing rewards or human-defined rewards.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does Q-learning with function approximation overestimate?</dt><dd>The max picks whichever action has the most positive noise; the bias then propagates through bootstrapped targets.</dd></dl>
        <dl className="lsn-qa"><dt>What are TD3's three tricks?</dt><dd>Clipped double-Q (min of twin critics), delayed policy updates, target policy smoothing noise.</dd></dl>
        <dl className="lsn-qa"><dt>What does PPO's clip prevent?</dt><dd>Large destructive policy updates; there is no gradient incentive to move the ratio beyond 1 ± ε in the advantage's direction.</dd></dl>
        <dl className="lsn-qa"><dt>Why is offline RL hard?</dt><dd>Q can be overestimated on out-of-distribution actions and there is no new data to correct it; methods add pessimism.</dd></dl>
        <dl className="lsn-qa"><dt>How does GRPO differ from PPO?</dt><dd>No value network: the advantage is each sample's reward relative to its group of samples for the same prompt.</dd></dl>
      </>
    ),
    stage: at(5, <MsrOverMovie />),
    takeaway: 'Overestimation, twin critics, clipping, offline pessimism.',
  },
];

export default function LcAdvancedRl({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
