import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MISC_STAGES, miscDetect, miscJudgeAcc } from '../three/learn/MiscOversightMath';
import { MiscDebateMovie, MiscStageMovie } from '../three/learn/MiscOversightScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pc = (v: number) => `${(v * 100).toFixed(1)}%`;

const FLOW = ['Weak evaluator', 'Debate', 'Weak point', 'Process & W2S', 'Staged deployment', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="scalable oversight and frontier safety flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'When the evaluator is not the expert',
    body: (
      <>
        <p className="lsn-definition"><b>Scalable oversight</b> is the problem of supervising AI systems on tasks too hard for humans to check directly, using methods such as debate, recursive decomposition and AI-assisted review. <b>Frontier safety</b> covers evaluating and controlling the most capable models.</p>
        <p><b>In plain words:</b> when a model knows more than the person checking it, we need tricks (debate, checking each step, careful staged release) so a weaker judge can still catch mistakes.</p>
        <p>RLHF assumes someone can judge whether an output is good. Scalable oversight asks what is left when checking an answer needs exactly the expertise the evaluator lacks. Each method moves the trust somewhere:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Debate</b>Trusts that truth is easier to argue for.</li>
          <li style={def('#16a34a')}><b>Process supervision</b>Trusts step-level checks over final answers.</li>
          <li style={def('#a855f7')}><b>Weak-to-strong</b>Trusts that a strong model generalises beyond weak labels.</li>
          <li style={def('#ea580c')}><b>Staged deployment</b>Trusts monitoring to catch what evaluation missed.</li>
        </ul>
      </>
    ),
    stage: at(0, <MiscDebateMovie />),
    takeaway: 'Know where the trust went; that is what to test.',
  },
  {
    title: 'Debate, simulated',
    body: (
      <>
        <p>A judge who cannot check facts compares two arguments each round and adds the observed strength difference to its log-odds, which is Bayes' rule for independent evidence:</p>
        <Tex block>{String.raw`\ell_k = \sum_{i=1}^{k} d_i, \quad d_i \sim \mathcal{N}(\text{edge}, \sigma^2) \;\Rightarrow\; P(\ell_k > 0) = \Phi\!\left(\frac{\text{edge}\sqrt{k}}{\sigma}\right)`}</Tex>
        <p>{`With the honest side ahead by +0.5 the judge is right ${pc(miscJudgeAcc(0.5, 1))} after one round and ${pc(miscJudgeAcc(0.5, 6))} after six. With +0.2 it creeps from ${pc(miscJudgeAcc(0.2, 1))} to ${pc(miscJudgeAcc(0.2, 6))}.`}</p>
      </>
    ),
    stage: at(1, <MiscDebateMovie startEdge={0.5} />),
    takeaway: 'More rounds help only as fast as √k × edge.',
  },
  {
    title: "Debate's weak point",
    body: (
      <>
        <p>{`Flip the edge to −0.2, a more persuasive dishonest debater, and the same honest updating drives accuracy down to ${pc(miscJudgeAcc(-0.2, 6))} after six rounds. Make arguments easier to compare (noise 0.3) and it gets worse: ${pc(miscJudgeAcc(-0.2, 6, 0.3))}, while +0.2 rises to ${pc(miscJudgeAcc(0.2, 6, 0.3))}. Clearer arguments amplify whichever side is more convincing.`}</p>
        <p>Khan et al. (2024) found debate with more persuasive models did lead judges to more truthful answers, which is the empirical case that the edge is usually positive.</p>
      </>
    ),
    stage: at(2, <MiscDebateMovie startEdge={-0.2} />),
    takeaway: 'Debate works only if truth argues better.',
  },
  {
    title: 'Process supervision and weak-to-strong',
    body: (
      <>
        <p>Outcome supervision grades the final answer; process supervision grades each step. Lightman et al. (2023) trained process reward models on PRM800K and beat outcome supervision on MATH. A right answer on flawed steps is the case oversight fears most.</p>
        <p>Recursive reward modelling lets AI assistants help humans grade; sandwiching tests it (non-experts plus AI vs experts). Burns et al. (2023) fine-tuned GPT-4 on GPT-2-level labels: it beat its supervisor and recovered part, not all, of the gap. Interpretability is the one tool that does not rely on the model's own words.</p>
      </>
    ),
    stage: at(3, <MiscDebateMovie startEdge={0.2} />),
    takeaway: 'Grade steps, assist the grader, and measure how much of the gap is recovered.',
  },
  {
    title: 'Staged deployment and safety frameworks',
    body: (
      <>
        <p>Release to growing audiences and watch. For an issue that appears once per n interactions at rate p:</p>
        <Tex block>{String.raw`P(\text{seen in } n) = 1 - (1-p)^n`}</Tex>
        <p>{`At 1 in 2,000: ${pc(miscDetect(1 / 2000, 50))} in ${MISC_STAGES[0].n} internal tries, ${pc(miscDetect(1 / 2000, 2000))} with trusted testers, near certain in a 50,000 limited release. At 1 in 200,000 even the limited release sees it only ${pc(miscDetect(1 / 200000, 50000))} of the time.`}</p>
        <p>Dangerous-capability evals tie thresholds to required safeguards in Anthropic's RSP, OpenAI's Preparedness Framework and DeepMind's Frontier Safety Framework; external red teams keep a lab from grading its own homework. Elicit with the best scaffolding before declaring a capability absent.</p>
      </>
    ),
    stage: at(4, <MiscStageMovie />),
    takeaway: 'Detection needs about 3/p interactions; rare issues reach release, so monitor after it.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is scalable oversight?</dt><dd>Supervising a model on tasks where it may out-perform its evaluator.</dd></dl>
        <dl className="lsn-qa"><dt>When does debate fail?</dt><dd>When the dishonest side's arguments look stronger; the judge then converges confidently on the wrong answer.</dd></dl>
        <dl className="lsn-qa"><dt>Process vs outcome supervision?</dt><dd>Grade each reasoning step vs only the final answer; process catches right answers built on flawed steps.</dd></dl>
        <dl className="lsn-qa"><dt>What did weak-to-strong show?</dt><dd>A strong model trained on weak labels beats the weak supervisor but does not reach strong-label performance.</dd></dl>
        <dl className="lsn-qa"><dt>Why can staged deployment miss issues?</dt><dd>An issue at 1 in 200,000 has about a 22% chance to appear in 50,000 interactions.</dd></dl>
      </>
    ),
    stage: at(5, <MiscStageMovie />),
    takeaway: 'Debate, process, weak-to-strong, staged release, frameworks.',
  },
];

export default function LcScalableOversightAndFrontierSafety({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
