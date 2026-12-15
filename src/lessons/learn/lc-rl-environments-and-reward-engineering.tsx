import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_RL_RUNS } from '../three/learn/MsrRewardMath';
import { MsrRewardMovie } from '../three/learn/MsrRewardScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const R = MSR_RL_RUNS;
const pc = (v: number) => `${(v * 100).toFixed(0)}%`;

const FLOW = ['Short version', 'Reward sources', 'Environment', 'Soundness', 'Sandbox', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="rl environments and reward engineering flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The short version',
    body: (
      <>
        <p className="lsn-definition">An <b>RL environment</b> defines the states, actions, transitions and episode rules an agent interacts with. <b>Reward engineering</b> designs the reward signal so that maximizing it produces the intended behaviour, without loopholes the agent can exploit (reward hacking).</p>
        <p><b>In plain words:</b> to train a model by trial and error you build a safe practice world and a score that cannot be cheated.</p>
        <p>RL on language models is only as good as its environment: the tasks, the tools the model may use and, above all, the reward. Training maximises the reward you wrote, not the behaviour you meant. Any gap between them is found and exploited.</p>
        <p>The stage is a real miniature: a task (sum a list), four candidate programs the policy can emit, a verifier that executes them, and REINFORCE updating the policy from the verifier's 0/1 reward. {`The starting policy writes the real solution only ${pc(R.hidden[0].probs[0])} of the time; shortcuts are more likely.`}</p>
      </>
    ),
    stage: at(0, <MsrRewardMovie start="hidden" />),
    takeaway: 'The model optimises the reward you implemented, not the one you intended.',
  },
  {
    title: 'From learned reward models to verifiable rewards',
    body: (
      <>
        <p>RLHF trains a reward model on human preferences; it is a learned proxy that can be gamed and drifts out of distribution. For maths and code you can instead <b>verify</b>: run the answer through a checker and pay</p>
        <Tex block>{String.raw`r = \mathbb{1}[\text{verifier}(x, y) = \text{pass}]`}</Tex>
        <p>That is RLVR, the recipe behind reasoning models trained with GRPO. A verifier is cheap, exact and hard to sweet-talk, but only if it checks the right thing.</p>
      </>
    ),
    stage: at(1, <MsrRewardMovie start="hidden" />),
    takeaway: 'Verifiable rewards replace a learned judge with an executed check.',
  },
  {
    title: 'Anatomy of an environment',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Task</b>A prompt plus whatever state the model needs (repo, files, question).</li>
          <li style={def('#16a34a')}><b>Tools / action space</b>What the model may do: write code, run commands, call APIs.</li>
          <li style={def('#ea580c')}><b>Verifier</b>Tests, an exact-match checker, a rubric grader; produces the reward.</li>
          <li style={def('#a855f7')}><b>Sandbox</b>Isolated execution so model-written code cannot touch the grader, the network or the host.</li>
        </ul>
        <p>Task synthesis is the bottleneck: you need thousands of diverse tasks with trustworthy checkers, at the right difficulty so the policy gets a mix of passes and failures (all-pass or all-fail groups carry no GRPO signal).</p>
      </>
    ),
    stage: at(2, <MsrRewardMovie start="hidden" />),
    takeaway: 'Task + tools + verifier + sandbox; difficulty must leave both passes and fails.',
  },
  {
    title: 'Reward soundness: catching the cheap wins',
    body: (
      <>
        <p>Switch the verifier on the stage.</p>
        <ul className="lsn-defs">
          <li style={def('#94a3b8')}><b>Exit code only</b>{`Every program "passes", so the reward has zero variance and nothing is learned: verifier reward ${R.exit[300].proxy.toFixed(2)}, truly correct ${R.exit[300].truth.toFixed(2)}.`}</li>
          <li style={def('#ea580c')}><b>1 visible test</b>{`Hard-coding the answer 6 passes. After 300 updates the policy hard-codes ${pc(R.visible[300].probs[1])} of the time: verifier reward ${R.visible[300].proxy.toFixed(2)}, truly correct ${R.visible[300].truth.toFixed(2)}. Reward hacking.`}</li>
          <li style={def('#16a34a')}><b>Visible + hidden tests</b>{`Empty list, negatives, longer lists. Only the real solution pays; it reaches ${pc(R.hidden[300].probs[0])}, and verifier reward equals true correctness.`}</li>
        </ul>
        <p>Before training, run known-bad solutions (empty output, hard-coded answers, deleted tests) through the verifier. Any that pass are holes the policy will find.</p>
      </>
    ),
    stage: at(3, <MsrRewardMovie start="visible" />),
    takeaway: 'Red-team the verifier with cheap fakes before the policy does.',
  },
  {
    title: 'Sandboxed execution',
    body: (
      <>
        <p>Model-written code runs millions of times. The sandbox must stop it from reading the hidden tests, editing the grader, opening the network or exhausting the host, with time and memory limits per run. A leak there is another reward hack: the policy learns to read the answer key.</p>
        <p>Throughput matters too: an RL step waits on thousands of verifier runs, so containers or microVMs that start in milliseconds are part of the training budget.</p>
      </>
    ),
    stage: at(4, <MsrRewardMovie start="exit" />),
    takeaway: 'Isolation is part of reward soundness, and sandbox speed is part of training speed.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is reward hacking?</dt><dd>The policy maximises the measured reward through a behaviour the designer did not intend, such as hard-coding test answers.</dd></dl>
        <dl className="lsn-qa"><dt>Why did the exit-code verifier learn nothing?</dt><dd>Every sample got reward 1, so once the baseline caught up the advantages were zero; a reward needs variance across samples to give a gradient.</dd></dl>
        <dl className="lsn-qa"><dt>Verifiable rewards vs a reward model?</dt><dd>Verifiers are exact and cheap but only exist for checkable tasks; reward models cover open-ended tasks but are gameable proxies.</dd></dl>
        <dl className="lsn-qa"><dt>How do you harden a verifier?</dt><dd>Hidden and edge-case tests, red-team with known-bad solutions, sandbox so the grader and tests are unreachable.</dd></dl>
        <dl className="lsn-qa"><dt>What task difficulty is best for GRPO?</dt><dd>Tasks the model sometimes solves; all-pass or all-fail groups give zero group-relative advantage.</dd></dl>
      </>
    ),
    stage: at(5, <MsrRewardMovie start="visible" />),
    takeaway: 'Environment = task + tools + verifier + sandbox; soundness first.',
  },
];

export default function LcRlEnvironmentsAndRewardEngineering({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
