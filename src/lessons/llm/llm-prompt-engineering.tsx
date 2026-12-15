import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import '../rag/rag.css';
import { CostMovie, costPerDay, DistMovie, IngredientsMovie, PARTS, PRICE, STATS } from '../three/llm/PromptEngScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const S = STATS;
const tok = (i: number) => S[i].tokens.toFixed(0);

const FLOW = ['Ingredients', 'Anatomy', 'Persona', 'Context', 'Format', 'Cost', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="prompt engineering flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'One task, five prompts',
    body: (
      <>
        <p className="lsn-definition"><b>Prompt engineering</b> is the practice of designing a model's input (instructions, context, examples and output format) so it reliably produces the desired output without changing the model's weights.</p>
        <p><b>In plain words:</b> a prompt is the note you hand the model, and writing it well means saying what you want, giving the facts it needs, and asking for the answer in a shape you can use.</p>
        <p>A <b>prompt</b> is all the text we send to a language model before it answers. Prompt engineering is choosing that text so the answer is right, in the shape we need, at a cost we can afford.</p>
        <p>We will use one task the whole way: sort 12 support tickets into <b>billing</b>, <b>bug</b> or <b>account</b>. We add one ingredient at a time and measure what changes.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Instruction</b>What to do: "Classify this ticket as billing, bug or account."</li>
          <li style={def('#0f766e')}><b>Data</b>The input itself: the ticket text.</li>
          <li style={def('#7c3aed')}><b>Persona</b>Who the model should act as: "You are a senior support agent."</li>
          <li style={def('#16a34a')}><b>Context</b>Facts the model needs: here, what each label means.</li>
          <li style={def('#b45309')}><b>Format</b>The exact shape of the answer: "one word".</li>
          <li style={def('#be185d')}><b>Audience and tone</b>Who reads the answer and how it should sound.</li>
        </ul>
        <p>So that every number here is real, the "model" in the pictures is a tiny transparent stand-in: it can only use evidence words that appear in the prompt. A real LLM is far stronger, but it reacts to the same ingredients in the same direction.</p>
      </>
    ),
    stage: at(0, <IngredientsMovie />),
    takeaway: 'A prompt is a set of ingredients; measure each one on the real task.',
  },
  {
    title: 'The parts of a prompt, defined',
    body: (
      <>
        <p>Before testing each ingredient, here is what each one is. A chat model receives a list of <b>messages</b>, each with a role, and the application assembles them from these parts.</p>
        <p>The next steps add the parts one at a time to the same task and measure what each one changes.</p>
      </>
    ),
    stage: at(1, (
      <div className="rag-stage">
        <div className="rag-head"><h3>Anatomy of a prompt</h3></div>
        <div className="rag-defs">
          {[
            ['System prompt', 'Standing instructions set by the developer: role, rules, tone, tools. Sent first, on every call.'],
            ['User message', 'The end user\'s request for this turn.'],
            ['Instruction', 'The task stated plainly: what to do, for whom, and what counts as done.'],
            ['Persona / role', 'Who the model should act as ("a support agent for…"). Shapes vocabulary and tone more than facts.'],
            ['Context', 'Facts the model needs and does not know: documents, data, retrieved chunks, conversation history.'],
            ['Examples (few-shot)', 'Worked input → output pairs that show the format and the decision boundary.'],
            ['Output format', 'The exact shape of the answer: JSON schema, a list, a length limit, a template.'],
            ['Constraints', 'What not to do: refuse out-of-scope requests, never invent figures, cite sources.'],
          ].map(([k, v], i) => (
            <div key={k} className="rag-def" style={{ '--c': `var(--rag-c${(i % 6) + 1})` } as CSSProperties}><b>{k}</b><p>{v}</p></div>
          ))}
        </div>
      </div>
    )),
    inMovie: false,
    takeaway: 'System prompt + user message, built from instruction, persona, context, examples, format and constraints.',
  },
  {
    title: 'Instruction alone, then a persona',
    body: (
      <>
        <p>{`With only the instruction and the ticket, the model knows the three label names and nothing else. Only one ticket contains a label word ("Delete my account"). For the rest it has no evidence and falls back to the first label it was shown, billing. Score: ${S[0].correct}/12.`}</p>
        <p>{`Adding a persona ("senior support agent") gives the model a voice but no new facts. Our score stays at ${S[1].correct}/12, while the prompt grows from ${tok(0)} to ${tok(1)} tokens. With real models a persona can help a little on style and domain wording, but it is rarely what fixes accuracy.`}</p>
        <p>Click the pills to add parts and watch the 12 ticket cards.</p>
      </>
    ),
    stage: at(2, <IngredientsMovie initialStage={1} />),
    takeaway: 'A persona sets the voice; it does not supply missing knowledge.',
  },
  {
    title: 'Context: the ingredient that changes the answer',
    body: (
      <>
        <p>Now we add short definitions of the labels:</p>
        <p><code>{PARTS[2].text.split('\n')[0]}</code></p>
        <p>{`The model can now find evidence: "refund", "payment" and "card" point to billing. Accuracy jumps to ${S[2].correct}/12. But one reply fails in a new way: for T11 "Login page shows a blank screen", the model sees evidence for two labels and answers in a sentence, "This could be bug or account." Our routing code cannot use that.`}</p>
        <p>Pick a ticket and a stage to see its label probabilities. Here they are the softmax of evidence counts:</p>
        <Tex block>{String.raw`p(\text{label}) = \frac{e^{1.2\,\cdot\,\text{evidence}}}{\sum_{\ell} e^{1.2\,\cdot\,\text{evidence}_\ell}}`}</Tex>
      </>
    ),
    stage: at(3, <DistMovie />),
    takeaway: 'Context adds knowledge the model lacks; that is where accuracy comes from.',
  },
  {
    title: 'Format: make the answer usable',
    body: (
      <>
        <p>{`"Answer with exactly one word: billing, bug or account." With this rule the model must commit to the label with the most evidence. Parsed replies go from ${S[2].parsed}/12 to ${S[3].parsed}/12 and accuracy reaches ${S[3].correct}/12.`}</p>
        <p>Format instructions matter whenever a program reads the output: one word, a JSON object, a fixed list. In production you also validate the reply and retry or fall back when it does not match (see the chain-prompting lesson for forcing JSON with constrained decoding).</p>
        <p>{`Last, audience and tone ("read by a routing script, be brief and neutral"). It changes nothing here (still ${S[4].correct}/12) because the format rule already made replies short. For a reply a customer reads, tone would matter a lot.`}</p>
        <p>An honest caveat: 12/12 is easy here because we wrote the definitions knowing the tickets. On real traffic, measure on tickets you did not look at while writing the prompt.</p>
      </>
    ),
    stage: at(4, <IngredientsMovie initialStage={3} />),
    takeaway: 'Format turns a correct idea into an answer a program can use.',
  },
  {
    title: 'Every token is paid for',
    body: (
      <>
        <p>{`The prompt is sent on every call. Our prompt grew from ${tok(0)} to ${tok(4)} tokens per ticket. At an example price of $${PRICE} per million input tokens and 100,000 tickets a day, that is $${costPerDay(S[0].tokens).toFixed(2)} vs $${costPerDay(S[4].tokens).toFixed(2)} per day.`}</p>
        <Tex block>{String.raw`\text{cost/day} = \text{tokens per call} \times \text{calls/day} \times \frac{\text{price}}{10^6}`}</Tex>
        <p>{`Small here, but prompts with long context run to thousands of tokens, and longer prompts also mean more latency. The rule: keep an ingredient only if it earns its tokens. Context moved accuracy from ${S[1].correct} to ${S[2].correct}; the tone line cost ${(S[4].tokens - S[3].tokens).toFixed(0)} tokens and moved nothing.`}</p>
        <p>Putting the fixed parts (persona, context, format) first and the ticket last also lets providers reuse a cached prefix across calls, which cuts the price of those tokens.</p>
      </>
    ),
    stage: at(5, <CostMovie />),
    takeaway: 'Measure accuracy per token; drop ingredients that do not pay.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What are the main parts of a prompt?</dt><dd>Instruction, input data, persona, context, output format, audience and tone. Most of the accuracy usually comes from instruction and context; format makes it usable.</dd></dl>
        <dl className="lsn-qa"><dt>How do you know a prompt change helped?</dt><dd>Run both prompts on a fixed labelled set and compare accuracy (and parse rate, cost, latency). Never judge from a few hand-picked examples.</dd></dl>
        <dl className="lsn-qa"><dt>The model's answers are right but your code keeps failing. Why?</dt><dd>The output format is not enforced. Specify it exactly, validate it, retry on failure, or use structured output / constrained decoding.</dd></dl>
        <dl className="lsn-qa"><dt>Why put the fixed instructions before the user input?</dt><dd>The shared prefix can be cached by the provider (cheaper and faster), and the model reads the rules before the data they apply to.</dd></dl>
        <dl className="lsn-qa"><dt>Does a persona improve accuracy?</dt><dd>Sometimes slightly, mainly on style and domain wording. It does not add missing facts; context does.</dd></dl>
      </>
    ),
    stage: at(6, <IngredientsMovie initialStage={4} />),
    takeaway: 'Ingredients, measured on a fixed set, priced per token.',
  },
];

export default function PromptEngineering({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
