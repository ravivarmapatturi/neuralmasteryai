import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CotMovie, CURVES, fullCount, NS, PS, SCCurveMovie, TREE, TreeMovie, VoteMovie, WRONG_SPLIT } from '../three/llm/ReasoningScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pct = (v: number) => `${(v * 100).toFixed(0)}%`;
const last = NS.length - 1;
const thoughts = TREE.levels.reduce((a, l) => a + l.generated, 0);

const FLOW = ['Trick question', 'Chain of thought', 'Vote', 'When it helps', 'Tree search', 'Test-time', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="reasoning flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'A question that tricks a direct answer',
    body: (
      <>
        <p className="lsn-definition"><b>Reasoning prompting</b> techniques make a model produce intermediate steps before its final answer: <b>chain-of-thought</b> (step-by-step reasoning), <b>self-consistency</b> (sample several chains, take the majority answer) and reasoning models trained to think before answering.</p>
        <p><b>In plain words:</b> a model gets things right more often when it is allowed to work the problem out on paper before it gives the final answer.</p>
        <p>"A bat and a ball cost $1.10 in total. The bat costs $1.00 more than the ball. How much is the ball?"</p>
        <p>The quick answer is $0.10. Check it: the bat would be $1.10, and together they cost $1.20. Wrong. People make this mistake, and so do language models asked to answer immediately.</p>
        <p>Why? A model produces one token at a time, and each token gets a fixed amount of computation. If the very next token must be the number, there is no room to work anything out. The most familiar-looking number wins.</p>
      </>
    ),
    stage: at(0, <CotMovie />),
    takeaway: 'Answering in one token gives the model no room to compute.',
  },
  {
    title: 'Chain-of-thought: write the steps first',
    body: (
      <>
        <p><b>Chain-of-thought (CoT)</b> prompting asks the model to write its reasoning before the answer, either with worked examples in the prompt (Wei et al., 2022) or just "Let's think step by step" (Kojima et al., 2022).</p>
        <p>Each written step becomes part of the context for the next token. Writing "2x = 0.10" makes "x = 0.05" an easy next step. The model gets more computation (more tokens) and a scratchpad to keep intermediate results.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Few-shot CoT</b>Examples in the prompt that show their steps.</li>
          <li style={def('#16a34a')}><b>Zero-shot CoT</b>Only an instruction like "think step by step".</li>
        </ul>
        <p>CoT helps most on multi-step maths and logic, and mainly in large models; small models often write plausible but wrong steps.</p>
      </>
    ),
    stage: at(1, <CotMovie initialCot />),
    takeaway: 'Reasoning tokens = extra computation + a scratchpad.',
  },
  {
    title: 'Self-consistency: sample several chains and vote',
    body: (
      <>
        <p>One chain can go wrong. <b>Self-consistency</b> (Wang et al., 2022) samples several chains at a temperature above 0, so they differ, reads only each chain's final answer, and returns the most common one.</p>
        <p>{`We simulate it with stated numbers: each chain is right ($0.05) with probability p = 0.5; a wrong chain says $0.10 ${pct(WRONG_SPLIT[0])} of the time, otherwise $0.15 or $0.01. Same seeds every time, so you see the same trials. Trial 2 shows the failure: the common mistake gets more votes than the truth.`}</p>
        <Tex block>{String.raw`\hat a = \arg\max_{a} \sum_{i=1}^{N} \mathbb{1}[\text{answer}_i = a]`}</Tex>
      </>
    ),
    stage: at(2, <VoteMovie />),
    takeaway: 'Sample N reasoning paths, majority-vote the final answers.',
  },
  {
    title: 'When voting helps, and when it hurts',
    body: (
      <>
        <p>{`Over 2,000 simulated questions per point: with p = 0.5, accuracy grows from ${pct(CURVES[1][0])} with one chain to ${pct(CURVES[1][last])} with ${NS[last]}. With p = 0.7 it reaches ${pct(CURVES[2][last])}.`}</p>
        <p>{`But with p = ${PS[0]}, voting makes things worse: ${pct(CURVES[0][0])} → ${pct(CURVES[0][last])}. The single wrong answer $0.10 now has probability ${((1 - PS[0]) * WRONG_SPLIT[0]).toFixed(2)} per chain, more than the right answer's ${PS[0]}, and voting amplifies whatever answer is most common.`}</p>
        <p>The rule: self-consistency helps when the right answer is the model's most likely answer, even if it is under 50%. It costs N times the tokens, so it suits hard, high-value questions with short, comparable final answers.</p>
      </>
    ),
    stage: at(3, <SCCurveMovie />),
    takeaway: 'Voting amplifies the most common answer, right or wrong.',
  },
  {
    title: 'Tree of thought: search, evaluate, prune',
    body: (
      <>
        <p>Some problems need trying and backtracking. <b>Tree of thought</b> (Yao et al., 2023) treats each intermediate step as a node. The model proposes several next steps, an evaluator (often the same model, asked "can this still work?") scores them, and the search expands only promising nodes.</p>
        <p>{`Our puzzle is Game of 24: combine 4, 7, 8, 8 with + − × / to make 24. Here the evaluator is an exact check, standing in for the model's judgement. The search generated ${thoughts} thoughts, kept at most 3 per level, and found ${TREE.solution.join(', ')}. Exploring every thought without pruning would be ${fullCount()} thoughts.`}</p>
        <p>The original paper reports GPT-4 solving 4% of Game-of-24 puzzles with CoT and 74% with tree of thought, at much higher cost per puzzle.</p>
      </>
    ),
    stage: at(4, <TreeMovie />),
    takeaway: 'Tree of thought = propose steps + evaluate + prune + backtrack.',
  },
  {
    title: 'Reasoning models and test-time compute',
    body: (
      <>
        <p>Models like OpenAI o1/o3 and DeepSeek-R1 are trained (largely with reinforcement learning on checkable problems) to produce long chains of thought by themselves, including checking and backtracking. You no longer need "think step by step"; you choose a reasoning effort or token budget.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Test-time compute</b>Spending more computation at answer time (more reasoning tokens, more samples, search) instead of a bigger model.</li>
          <li style={def('#dc2626')}><b>Cost</b>Reasoning tokens are billed and add latency, often thousands per answer.</li>
        </ul>
        <p>Practical rule: use direct answers for lookups and simple tasks, CoT or a reasoning model for multi-step problems, and self-consistency or search when correctness is worth N times the cost.</p>
      </>
    ),
    stage: at(5, <SCCurveMovie />),
    takeaway: 'More thinking at inference time buys accuracy, at a token price.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does chain-of-thought improve accuracy?</dt><dd>Each generated token adds computation, and written intermediate results become context, so a multi-step problem is solved one easy step at a time.</dd></dl>
        <dl className="lsn-qa"><dt>What is self-consistency?</dt><dd>Sample several CoT answers at temperature &gt; 0 and return the majority final answer. It needs answers that can be compared exactly.</dd></dl>
        <dl className="lsn-qa"><dt>When can self-consistency make things worse?</dt><dd>When one wrong answer is more likely than the right one; voting then locks in the wrong answer.</dd></dl>
        <dl className="lsn-qa"><dt>How is tree of thought different from CoT?</dt><dd>CoT follows one path; ToT explores many partial paths, scores them with an evaluator and prunes or backtracks, like beam or BFS search.</dd></dl>
        <dl className="lsn-qa"><dt>What is test-time compute scaling?</dt><dd>Improving accuracy by spending more inference compute (longer reasoning, more samples, search) rather than more parameters; reasoning models are trained to use it.</dd></dl>
      </>
    ),
    stage: at(6, <TreeMovie />),
    takeaway: 'CoT, voting and search all trade tokens for accuracy.',
  },
];

export default function Reasoning({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
