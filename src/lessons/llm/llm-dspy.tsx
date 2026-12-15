import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BEST, CompareMovie, COMPILED, DEV, HAND, INSTRUCTIONS, OPT, OptMovie, ProgramMovie, score, TEST, TRAIN } from '../three/llm/DspyScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pct = (v: number) => `${(v * 100).toFixed(0)}%`;
const noDemos = score(TEST, BEST.instr, []);

const FLOW = ['Program', 'Data', 'Optimize', 'Compare', 'When to use', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="dspy flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Prompts as parameters',
    body: (
      <>
        <p className="lsn-definition"><b>DSPy</b> is a framework that treats prompts as programs: you declare what each step takes and returns (a signature) and a metric, and an optimizer searches over instructions and few-shot examples to maximize the metric on a development set.</p>
        <p><b>In plain words:</b> instead of rewriting a prompt by hand, you give a computer a score to chase and let it try many prompts and keep the best one.</p>
        <p>Hand-tuning prompts is guesswork: change a word, eyeball a few outputs, repeat. When the model or the task changes, you start over.</p>
        <p><b>DSPy</b> (Khattab et al., Stanford) treats a prompt like the weights of a model. You write the program and a way to score it; an <b>optimizer</b> searches for the instruction and examples that score best on your data. This is called <b>compiling</b> the program.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Signature</b>What goes in and out, e.g. <code>message -&gt; label</code>.</li>
          <li style={def('#16a34a')}><b>Module</b>A strategy that turns the signature into a prompt, e.g. <code>Predict</code> or <code>ChainOfThought</code>.</li>
          <li style={def('#b45309')}><b>Metric</b>A function scoring one output against the gold answer.</li>
          <li style={def('#be185d')}><b>Optimizer</b>Tries prompt candidates and keeps the best by metric (e.g. BootstrapFewShot, MIPROv2).</li>
        </ul>
      </>
    ),
    stage: at(0, <ProgramMovie />),
    takeaway: 'Write program + metric; let the optimizer write the prompt.',
  },
  {
    title: 'Our task and data',
    body: (
      <>
        <p>{`Customer messages, three labels: refund, shipping, product. We have ${TRAIN.length} labelled training examples (the pool demos come from), ${DEV.length} dev examples (used to score candidates) and ${TEST.length} test examples the optimizer never sees.`}</p>
        <p>As in the earlier prompting lessons, the "LM" here is a small transparent model so we can run the whole loop: it uses label hints written in the instruction and word overlap with the demos. A real DSPy run calls a real LM for every candidate, but the loop is the same.</p>
        <p>{`The hand-written prompt "${INSTRUCTIONS[1].text}" with no examples scores ${pct(HAND.dev)} on dev: most messages never contain a label word.`}</p>
        <p>In real DSPy the program is a few lines: <code>{'dspy.Predict("message -> label")'}</code>, a metric function, and <code>{'optimizer.compile(program, trainset=train)'}</code>.</p>
      </>
    ),
    stage: at(1, <ProgramMovie />),
    takeaway: 'Three splits: train for demos, dev for choosing, test for the honest score.',
  },
  {
    title: 'The optimizer loop',
    body: (
      <>
        <p>{`Our optimizer is random search, the core of DSPy's BootstrapFewShotWithRandomSearch: ${OPT.trials.length} candidates, each with one of 3 instructions and 3 demos sampled from the training set. Each candidate runs on all ${DEV.length} dev messages and gets the average metric:`}</p>
        <Tex block>{String.raw`\text{prompt}^* = \arg\max_{(\text{instr},\,\text{demos})} \frac{1}{|D_{dev}|}\sum_{(x,y)\in D_{dev}} \text{metric}\big(\text{LM}(x;\ \text{instr},\text{demos}),\,y\big)`}</Tex>
        <p>{`The green line is best-so-far. It reaches ${pct(BEST.dev)} at candidate ${OPT.bestIdx + 1}, with instruction ${BEST.instr + 1} (the one that defines each label). Real optimizers are smarter: BootstrapFewShot keeps only demos the program itself got right (including its reasoning traces), and MIPROv2 also asks an LM to propose instructions and uses Bayesian search over the combinations.`}</p>
      </>
    ),
    stage: at(2, <OptMovie />),
    takeaway: 'Candidates in, dev scores out, best one kept.',
  },
  {
    title: 'Compiled vs hand-written, honestly',
    body: (
      <>
        <p>{`On dev, compiled ${pct(COMPILED.dev)} vs hand-written ${pct(HAND.dev)}. But the optimizer picked the candidate with the highest dev score, so the dev number is optimistic. On the held-out test set: compiled ${pct(COMPILED.test)} vs hand-written ${pct(HAND.test)}. A real gain, smaller than dev suggested.`}</p>
        <p>{`One more honest detail: the same winning instruction with no demos scores ${pct(noDemos)} on test. One chosen demo ("What colour options does the lamp have") pulls "Can I get a refund for the lamp" toward product. With only ${DEV.length} dev examples, the search cannot tell such demos apart from helpful ones.`}</p>
        <p>Lessons: use a dev set large enough to separate candidates (DSPy guides suggest hundreds when possible), always report a test score, and re-compile when the model changes instead of re-tuning by hand.</p>
      </>
    ),
    stage: at(3, <CompareMovie />),
    takeaway: 'Optimise on dev, report on test; small dev sets overfit.',
  },
  {
    title: 'When to use it',
    body: (
      <>
        <ol className="lsn-steps">
          <li>You have a metric you trust (exact match, F1, an LLM judge).</li>
          <li>You have at least a few dozen labelled examples.</li>
          <li>The pipeline has several LM steps whose prompts interact (retrieve → reason → answer).</li>
          <li>You switch models often and want prompts regenerated, not rewritten.</li>
        </ol>
        <p>Costs: every candidate is a full dev-set run, so compiling uses many LM calls. Without a good metric, the optimizer will happily maximise the wrong thing.</p>
      </>
    ),
    stage: at(4, <OptMovie />),
    takeaway: 'Metric + data + many calls = prompts you no longer hand-tune.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does DSPy optimize?</dt><dd>The prompt parameters of each module, mainly the instruction text and the few-shot demonstrations, to maximise a user-defined metric on training/dev data. Some optimizers can also fine-tune weights.</dd></dl>
        <dl className="lsn-qa"><dt>What are signatures and modules?</dt><dd>A signature declares inputs and outputs (<code>question -&gt; answer</code>); a module (Predict, ChainOfThought, ReAct) is a prompting strategy that implements a signature.</dd></dl>
        <dl className="lsn-qa"><dt>How does BootstrapFewShot pick demos?</dt><dd>It runs the program on training examples, keeps the traces whose outputs pass the metric, and uses them as demonstrations; the random-search variant tries several such sets and keeps the best on dev.</dd></dl>
        <dl className="lsn-qa"><dt>Why can the compiled prompt disappoint in production?</dt><dd>It was selected on a small dev set and may overfit it; also the metric may not reflect what users care about. Always evaluate on held-out data.</dd></dl>
        <dl className="lsn-qa"><dt>Prompt optimisation vs fine-tuning?</dt><dd>Prompt optimisation needs little data and no training infrastructure and works with API models; fine-tuning changes weights, can go further, but needs more data and compute.</dd></dl>
      </>
    ),
    stage: at(5, <CompareMovie />),
    takeaway: 'Signature, module, metric, optimizer, held-out test.',
  },
];

export default function Dspy({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
