import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CmpMovie, G, GroupMovie, RUN, TrainMovie } from '../three/llm/GrpoScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const first = RUN[0], last = RUN[RUN.length - 1];
const f2 = (v: number) => v.toFixed(2);

const FLOW = ['Checkable reward', 'Group', 'Objective', 'Emergence', 'vs PPO', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="grpo reasoning flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Rewarding answers you can check',
    body: (
      <>
        <p className="lsn-definition"><b>GRPO (Group Relative Policy Optimization)</b> is a reinforcement-learning method that samples a group of answers per prompt, scores them (often with a verifiable reward such as a correct final answer), and pushes the model toward answers that beat the group's average, without training a separate value model.</p>
        <p><b>In plain words:</b> the model tries several answers to the same question, and the ones that beat the group's average get made more likely next time.</p>
        <p>For maths, code and logic puzzles you do not need a learned reward model: a program can check the final answer or run the tests. This is <b>RL with verifiable rewards (RLVR)</b>: reward 1 if the answer is right, 0 otherwise.</p>
        <p>A verifiable reward cannot be flattered or gamed the way a reward model can, so the model is free to try anything that gets the answer right, including thinking longer.</p>
      </>
    ),
    stage: at(0, <GroupMovie />),
    takeaway: 'Verifiable reward: a checker, not a learned model, decides if the answer is right.',
  },
  {
    title: 'GRPO: compare answers within a group',
    body: (
      <>
        <p><b>Group Relative Policy Optimization</b> (DeepSeekMath, 2024) samples a group of G answers to the same prompt and scores each one against the others:</p>
        <Tex block>{String.raw`A_i = \frac{r_i - \operatorname{mean}(r_1,\dots,r_G)}{\operatorname{std}(r_1,\dots,r_G)}`}</Tex>
        <p>{`Answers better than the group average get a positive advantage and become more likely; worse ones become less likely. On the stage, G = ${G}: at step 0 the group's mean reward is ${f2(first.mean)}. Switch to later steps to see how the group changes.`}</p>
      </>
    ),
    stage: at(1, <GroupMovie />),
    takeaway: 'Advantage = reward normalised by the group mean and std; no critic needed.',
  },
  {
    title: 'The objective',
    body: (
      <>
        <p>GRPO uses PPO's clipped update with the group advantage, plus a KL penalty to a reference model:</p>
        <Tex block>{String.raw`\mathcal{J} = \mathbb{E}\Big[\tfrac{1}{G}\sum_i \min\big(\rho_i A_i,\ \operatorname{clip}(\rho_i, 1-\epsilon, 1+\epsilon) A_i\big)\Big] - \beta\, \mathrm{KL}(\pi_\theta \,\|\, \pi_{\text{ref}}), \quad \rho_i = \frac{\pi_\theta(y_i)}{\pi_{\text{old}}(y_i)}`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#7c3aed')}><b>ρ (ratio)</b>How much more likely the answer is under the new policy than the one that sampled it.</li>
          <li style={def('#c2410c')}><b>clip</b>Stops any single update from changing the policy too much (ε ≈ 0.2).</li>
          <li style={def('#2563eb')}><b>KL term</b>Keeps the model near its starting point so language stays fluent.</li>
        </ul>
      </>
    ),
    stage: at(2, <CmpMovie />),
    takeaway: 'PPO-style clipped objective with group advantages and a KL anchor.',
  },
  {
    title: 'Reasoning emerges',
    body: (
      <>
        <p>{`Our toy policy chooses between four ways of answering. Only correctness is rewarded, never length. Over 60 real GRPO steps, accuracy rises from ${f2(first.acc)} to ${f2(last.acc)} and the mean answer length grows from ${Math.round(first.len)} to ${Math.round(last.len)} tokens, because careful step-by-step answers win their groups more often.`}</p>
        <p>DeepSeek-R1-Zero showed the same effect at scale: with only a correctness and format reward, response length grew from hundreds to thousands of tokens and the model started checking and revising its own work ("aha moments"). Rambling that never reaches an answer is punished just as hard as guessing.</p>
      </>
    ),
    stage: at(3, <TrainMovie />),
    takeaway: 'Rewarding only correct final answers teaches the model to think longer and check itself.',
  },
  {
    title: 'GRPO vs PPO, and pitfalls',
    body: (
      <>
        <p>GRPO drops the value model and, with verifiable rewards, the reward model too: two large models instead of four. The cost is sampling many answers per prompt.</p>
        <ul className="lsn-defs">
          <li style={def('#dc2626')}><b>All-same groups</b>If all G answers are right (or all wrong), every advantage is 0 and nothing is learned. Pick prompts of the right difficulty.</li>
          <li style={def('#c2410c')}><b>Length bias</b>Averaging over tokens can favour long wrong answers; variants such as Dr. GRPO and DAPO fix the normalisation.</li>
          <li style={def('#7c3aed')}><b>Reward hacking</b>Weak checkers get exploited (e.g. tests that can be special-cased); make verifiers strict.</li>
        </ul>
      </>
    ),
    stage: at(4, <CmpMovie />),
    takeaway: 'GRPO: no critic, cheap memory; needs mid-difficulty prompts and strict verifiers.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How does GRPO compute advantages?</dt><dd>Sample G responses per prompt, compute rewards, and normalise each reward by the group's mean and standard deviation; no learned value model.</dd></dl>
        <dl className="lsn-qa"><dt>Why is GRPO cheaper than PPO?</dt><dd>It removes the critic (often as large as the policy); with verifiable rewards it also needs no reward model, leaving the policy and a reference.</dd></dl>
        <dl className="lsn-qa"><dt>What happens if every answer in a group is correct?</dt><dd>All advantages are zero, so that prompt gives no learning signal; curricula filter out too-easy and too-hard prompts.</dd></dl>
        <dl className="lsn-qa"><dt>How did DeepSeek-R1 get long chain-of-thought?</dt><dd>RL (GRPO) with rule-based correctness and format rewards; longer reasoning and self-verification emerged because they increased correctness.</dd></dl>
        <dl className="lsn-qa"><dt>What is RLVR?</dt><dd>Reinforcement learning with verifiable rewards: answers are scored by programs (answer match, unit tests) instead of a learned reward model.</dd></dl>
      </>
    ),
    stage: at(5, <TrainMovie />),
    takeaway: 'Group-normalised advantages, no critic, verifiable rewards, emergent reasoning.',
  },
];

export default function GrpoReasoning({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
