import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { PipeMovie, policy, PolicyMovie, RM, RmMovie } from '../three/llm/RlhfScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f2 = (v: number) => v.toFixed(2);
const p03 = policy(0.3), p3 = policy(3);

const FLOW = ['Pipeline', 'Reward model', 'KL policy', 'PPO', 'Reward hacking', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="rlhf flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Why imitation is not enough',
    body: (
      <>
        <p className="lsn-definition"><b>Reinforcement learning from human feedback (RLHF)</b> aligns a model with human preferences: people rank model outputs, a <b>reward model</b> is trained on those rankings, and the language model is optimized with reinforcement learning (typically PPO) to maximize the reward while a KL penalty keeps it close to the original model.</p>
        <p><b>In plain words:</b> people pick the better of two answers, a scoring model learns their taste, and the chat model is trained to earn high scores without drifting too far.</p>
        <p>SFT teaches a model to imitate good answers, but it never tells the model which of two plausible answers is <i>better</i>. Writing perfect demonstrations is slow; judging which of two answers is better is fast and consistent. <b>Reinforcement learning from human feedback (RLHF)</b> turns those judgements into a training signal.</p>
        <p>The InstructGPT/ChatGPT recipe has three stages: SFT, then a <b>reward model</b> trained on comparisons, then <b>reinforcement learning</b> (PPO) that pushes the model toward high-reward answers.</p>
      </>
    ),
    stage: at(0, <PipeMovie />),
    takeaway: 'RLHF = SFT → reward model from comparisons → RL against that reward.',
  },
  {
    title: 'Stage 2: a reward model from comparisons',
    body: (
      <>
        <p>Labellers see one prompt with two model answers and pick the better one. A reward model <Tex>{'r_\\phi'}</Tex> (usually the SFT model with a scalar head) is trained so the winner scores higher, using the Bradley–Terry loss:</p>
        <Tex block>{String.raw`\mathcal{L}_{RM} = -\log \sigma\!\left(r_\phi(x, y_w) - r_\phi(x, y_l)\right)`}</Tex>
        <p>{`Here the reward model sees three features per answer and learns from 8 comparisons. The real training on the stage takes the loss from ${f2(RM[0].L)} to ${f2(RM[RM.length - 1].L)}; it learns that helpfulness matters most and politeness second.`}</p>
      </>
    ),
    stage: at(1, <RmMovie />),
    takeaway: 'Bradley–Terry: maximise σ(r(winner) − r(loser)); only differences matter.',
  },
  {
    title: 'Stage 3: optimise the policy, but stay close',
    body: (
      <>
        <p>Now the language model (the <b>policy</b> π) is trained to produce high-reward answers. Pure reward maximisation would find weird text the reward model over-scores, so a KL penalty keeps it near the SFT model π<sub>ref</sub>:</p>
        <Tex block>{String.raw`\max_\pi \; \mathbb{E}_{y \sim \pi}\big[r(x,y)\big] - \beta\, \mathrm{KL}\!\left(\pi \,\|\, \pi_{\text{ref}}\right) \quad\Rightarrow\quad \pi^*(y) \propto \pi_{\text{ref}}(y)\, e^{r(x,y)/\beta}`}</Tex>
        <p>{`The stage computes that optimal policy exactly. With β = 3 it barely moves (KL ${f2(p3.kl)}); with β = 0.3 it puts ${Math.round(p03.pi[0] * 100)}% on the best answer (KL ${f2(p03.kl)}).`}</p>
      </>
    ),
    stage: at(2, <PolicyMovie />),
    takeaway: 'Maximise reward − β·KL; small β = aggressive, large β = conservative.',
  },
  {
    title: 'How PPO does it in practice',
    body: (
      <>
        <p>Real answers are long token sequences, so π* cannot be computed directly. PPO approximates it by repetition:</p>
        <ol className="lsn-steps">
          <li>Sample answers from the current policy for a batch of prompts.</li>
          <li>Score each with the reward model, subtracting β · log(π/π<sub>ref</sub>) per token.</li>
          <li>Estimate advantages with a value model (how much better than expected each token was).</li>
          <li>Update the policy with a clipped objective so one step never changes it too much.</li>
        </ol>
        <p>This needs four models in memory (policy, reference, reward, value) and is notoriously unstable, which motivated simpler methods: DPO (next lesson) and GRPO.</p>
      </>
    ),
    stage: at(3, <PipeMovie />),
    takeaway: 'PPO: sample, score, compute advantages, clipped update; four models, finicky.',
  },
  {
    title: 'Reward hacking',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#dc2626')}><b>Reward hacking</b>The policy finds outputs the reward model over-rates: longer answers, flattery, confident tone, list formatting. It is Goodhart's law: a measure that becomes a target stops being a good measure.</li>
          <li style={def('#c2410c')}><b>Sycophancy</b>Agreeing with the user because labellers tended to prefer agreeable answers.</li>
          <li style={def('#15803d')}><b>Defences</b>The KL penalty, early stopping on held-out human evals, length-controlled reward, refreshing preference data with new policy samples, ensembles of reward models.</li>
        </ul>
      </>
    ),
    stage: at(4, <PolicyMovie />),
    takeaway: 'The reward model is only a proxy; KL and fresh human evals stop the policy from gaming it.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Describe the three stages of RLHF.</dt><dd>SFT on demonstrations; a reward model trained with pairwise Bradley–Terry loss on human comparisons; RL (usually PPO) maximising reward minus a KL penalty to the SFT model.</dd></dl>
        <dl className="lsn-qa"><dt>Why collect comparisons rather than scores?</dt><dd>People rank two answers far more consistently than they assign absolute scores, and comparisons are faster.</dd></dl>
        <dl className="lsn-qa"><dt>What does the KL penalty do?</dt><dd>Keeps the policy close to the reference model so it stays fluent and does not exploit reward-model errors; β trades reward against drift.</dd></dl>
        <dl className="lsn-qa"><dt>Which models does PPO-based RLHF keep in memory?</dt><dd>Policy, frozen reference, reward model and value (critic) model.</dd></dl>
        <dl className="lsn-qa"><dt>What is reward hacking? Give an example.</dt><dd>The policy maximising flaws of the learned reward, e.g. producing ever longer answers because length correlated with preference.</dd></dl>
      </>
    ),
    stage: at(5, <RmMovie />),
    takeaway: 'Comparisons → reward model → PPO with KL; watch for reward hacking.',
  },
];

export default function Rlhf({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
