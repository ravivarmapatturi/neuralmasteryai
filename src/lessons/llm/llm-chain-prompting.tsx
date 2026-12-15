import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BAD_NAME, DecodeMovie, decode, FEATURES, PipelineMovie, runChain, totalTokens } from '../three/llm/ChainScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const raw = runChain(false);
const fixed = runChain(true);
const unc = decode(false);
const con = decode(true);
const pct = (v: number) => `${(v * 100).toFixed(0)}%`;

const FLOW = ['Chain', 'Error spread', 'Validate', 'Constrain', 'When to use', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="chain prompting flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'One big prompt vs a chain',
    body: (
      <>
        <p className="lsn-definition"><b>Prompt chaining</b> breaks a complex task into a sequence of smaller prompts, each with one job, where the output of one step becomes the input of the next, often with checks between steps.</p>
        <p><b>In plain words:</b> instead of one huge request, ask for one small thing at a time and check each answer before using it in the next request.</p>
        <p>We want three things for a new product: a <b>name</b>, a <b>slogan</b> and a short <b>description</b>, as JSON our website can load. The product: <i>{FEATURES}</i>.</p>
        <p>We could ask for everything in one prompt. <b>Chain prompting</b> splits the job instead: each call does one small task, and its output is pasted into the next call's prompt.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Call</b>One request to the model: a prompt in, text out.</li>
          <li style={def('#16a34a')}><b>Chain</b>Calls in a fixed order, each using earlier outputs.</li>
          <li style={def('#dc2626')}><b>Validator</b>Plain code that checks an output before it moves on.</li>
        </ul>
        <p>Why split? Each prompt is simpler, so the model makes fewer mistakes; each step can be checked and retried on its own; and you can use a cheaper model for easy steps.</p>
      </>
    ),
    stage: at(0, <PipelineMovie />),
    takeaway: 'A chain = small prompts whose outputs feed the next prompt.',
  },
  {
    title: 'An error early in the chain spreads',
    body: (
      <>
        <p>{`The first call asked for "one product name, 1-2 words, letters only". A chatty model replied "${BAD_NAME}". With no checks, that whole sentence is pasted into the slogan prompt and then into the JSON.`}</p>
        <p>{`Every later step inherits the mistake: the slogan check finds "${raw[1].check.why}", and the final JSON fails with "${raw[2].check.why}". We paid for ${raw.length} calls and ${totalTokens(raw)} tokens and got nothing usable.`}</p>
        <p>The validators shown are ordinary code (word counts, a regex, <code>JSON.parse</code>). They run on the real text in the picture.</p>
      </>
    ),
    stage: at(1, <PipelineMovie />),
    takeaway: 'Without checks, one bad output poisons every later step.',
  },
  {
    title: 'Validate between steps, retry on failure',
    body: (
      <>
        <p>Now we check each output before passing it on. The name fails ("not letters only"), so we call again, adding the error to the prompt: "Your last answer failed: not letters only. Reply with the name only." The retry returns "HydraGlow", and everything after passes.</p>
        <p>{`Cost: ${fixed.length} calls instead of ${raw.length}, yet the same ${totalTokens(fixed)} tokens in total (${totalTokens(raw)} without checks), because the later prompts now carry a short name instead of a sentence. And the result is usable.`}</p>
        <ol className="lsn-steps">
          <li>Call the model.</li>
          <li>Validate the output with code (schema, length, required words).</li>
          <li>On failure, retry with the error message, at most N times, then fall back or alert.</li>
          <li>Only valid output enters the next prompt.</li>
        </ol>
      </>
    ),
    stage: at(2, <PipelineMovie initialValidate />),
    takeaway: 'Check every step with code; retry with the error message.',
  },
  {
    title: 'Constrained decoding: invalid tokens get probability 0',
    body: (
      <>
        <p>Retries fix errors after they happen. <b>Constrained decoding</b> prevents them. At each step the model gives probabilities for every token. A grammar (here, the JSON schema <code>{'{"name": <letters-only string>}'}</code>) is turned into a state machine that knows which tokens may come next. All other tokens are masked out before picking:</p>
        <Tex block>{String.raw`p'(t) = \frac{p(t)\,\mathbb{1}[t \text{ allowed}]}{\sum_{u \text{ allowed}} p(u)}`}</Tex>
        <p>{`Our toy model, left alone, starts with "Sure" and produces ${unc.text}, which JSON.parse rejects. With the mask, the first step removes ${pct(con.steps[0].removed)} of the probability (including "Sure"), and the output is ${con.text}: valid by construction. At the name step the mask also removes "Hydra Glow 💧" because the schema allows letters only.`}</p>
        <p>This is how hosted structured-output APIs, llama.cpp grammars (GBNF), Outlines and XGrammar work.</p>
      </>
    ),
    stage: at(3, <DecodeMovie />),
    takeaway: 'A grammar mask makes invalid output impossible, not just unlikely.',
  },
  {
    title: 'When to chain, when to constrain',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Chain</b>The task has distinct sub-tasks, later steps need earlier results, or steps need different models or tools.</li>
          <li style={def('#16a34a')}><b>Constrain</b>A program reads the output: JSON, enum labels, SQL, function-call arguments.</li>
          <li style={def('#dc2626')}><b>Validate anyway</b>A grammar guarantees shape, not truth. A valid JSON can still contain a wrong price; content checks remain your job.</li>
        </ul>
        <p>One caution: a very tight grammar can push the model into tokens it finds unlikely, which can lower answer quality. Keep schemas simple and let free-text fields stay free.</p>
      </>
    ),
    stage: at(4, <DecodeMovie />),
    takeaway: 'Chain for structure of the task; constrain for structure of the output.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why split a task into a prompt chain?</dt><dd>Simpler prompts are more reliable, each step can be validated and retried, and steps can use different models, tools or temperatures.</dd></dl>
        <dl className="lsn-qa"><dt>What is the main risk of a chain?</dt><dd>Error propagation: a bad early output is fed into every later step. Add validators between steps.</dd></dl>
        <dl className="lsn-qa"><dt>How does constrained decoding work?</dt><dd>A grammar or JSON schema is compiled into a state machine; at each step, logits of tokens that would break the grammar are set to −∞ before sampling.</dd></dl>
        <dl className="lsn-qa"><dt>Does structured output guarantee correct answers?</dt><dd>No. It guarantees the format. The values can still be wrong, so semantic checks are still needed.</dd></dl>
        <dl className="lsn-qa"><dt>How do you handle a step that keeps failing validation?</dt><dd>Retry with the error message a limited number of times, then fall back (a default, a stronger model) or flag for a human.</dd></dl>
      </>
    ),
    stage: at(5, <PipelineMovie initialValidate />),
    takeaway: 'Chain, validate, constrain.',
  },
];

export default function ChainPrompting({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
