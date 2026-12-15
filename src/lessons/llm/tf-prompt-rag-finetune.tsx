import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import {
  APPROACHES,
  CostBreakEvenMovie,
  DecisionInterviewMovie,
  DecisionMatrixMovie,
  DecisionRecapMovie,
  FailureModesMovie,
  FreshnessMovie,
  HybridStackMovie,
  LatencyMovie,
  TASK_ACCURACY,
  TaskAccuracyMovie,
  ThreeLeversMovie,
  costSummary,
  latencySummary,
} from '../three/llm/PromptRagFinetuneScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f2 = (v: number) => v.toFixed(2);
const pct = (v: number) => `${Math.round(v * 100)}%`;

const cPrompt = costSummary('prompt', 10000);
const cRag = costSummary('rag', 10000);
const cFt = costSummary('ft', 10000);
const cRagFt = costSummary('ragft', 10000);
const lPrompt = latencySummary('prompt');
const lRag = latencySummary('rag');
const lFt = latencySummary('ft');
const lPrompt32k = latencySummary('prompt', 32000);

const FLOW = ['Three levers', 'Accuracy', 'Freshness', 'Cost', 'Latency', 'Failures', 'Combine', 'Decide', 'Check', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="prompt rag finetune flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'One assistant, three levers you can pull',
    body: (
      <>
        <p className="lsn-definition"><b>Prompting</b>, <b>RAG</b> and <b>fine-tuning</b> are the three ways to adapt an LLM to a task: change the instructions in the prompt, supply retrieved knowledge at query time, or change the model's weights with additional training.</p>
        <p><b>In plain words:</b> to make a model better at your job you can write better instructions, hand it the right documents at question time, or train it further, and each fixes a different problem.</p>
        <p>Keep one production job on screen: a <b>Company Policy & Ticket Assistant</b> answering queries over 500 daily-updated internal documents and emitting strict JSON actions.</p>
        <p>When a base model falls short, you have three distinct levers. Toggle between them to see what actually moves:</p>
        <ul className="lsn-defs">
          <li style={def(APPROACHES.prompt.color)}><b>Prompting</b>Changes only the text fed to a frozen model (instructions, examples, schemas).</li>
          <li style={def(APPROACHES.rag.color)}><b>RAG</b>Retrieves relevant external chunks at query time and injects them into the prompt; weights stay frozen.</li>
          <li style={def(APPROACHES.ft.color)}><b>Fine-tuning</b>Updates model weights via gradient descent on curated training pairs.</li>
        </ul>
      </>
    ),
    stage: at(0, <ThreeLeversMovie />),
    takeaway: 'Prompting edits instructions, RAG supplies external memory, and fine-tuning reshapes model weights.',
  },
  {
    title: 'Accuracy depends on what is missing: knowledge vs behavior',
    body: (
      <>
        <p>Neither RAG nor fine-tuning is universally "more accurate" — each fixes a different failure mode. Switch between three illustrative task profiles from our assistant suite:</p>
        <p>On <b>yesterday's policy update</b>, RAG hits {pct(TASK_ACCURACY.fresh.scores.rag)} while fine-tuning scores {pct(TASK_ACCURACY.fresh.scores.ft)} because old rules sit frozen in weights. On <b>strict custom JSON & tone</b>, fine-tuning jumps to {pct(TASK_ACCURACY.schema.scores.ft)} by baking formatting habits directly into a small model's weights. On <b>general reasoning</b>, frontier prompting wins immediately ({pct(TASK_ACCURACY.general.scores.prompt)}).</p>
      </>
    ),
    stage: at(1, <TaskAccuracyMovie />),
    takeaway: 'RAG fixes missing or private knowledge; fine-tuning fixes format, behavior, and domain habits.',
  },
  {
    title: 'Freshness: what happens when a policy changes today?',
    body: (
      <>
        <p>Suppose Finance edits the refund window from 30 days to 14 days at 9:00 AM across 500 policy pages. Slide or click through elapsed time after the edit:</p>
        <p>Prompting cannot hold 500 full documents reliably in static instructions. <b>RAG</b> re-embeds the edited document in ~<b>{APPROACHES.rag.freshMin} minutes</b> and immediately cites 14 days. <b>Fine-tuning</b> keeps confidently outputting the stale 30-day rule until a new dataset is curated, trained, evaluated, and deployed (~<b>{APPROACHES.ft.freshMin / 60} hours</b>).</p>
      </>
    ),
    stage: at(2, <FreshnessMovie />),
    takeaway: 'Never fine-tune facts that change hourly or daily; retrieval indexes update in minutes with citations.',
  },
  {
    title: 'Cost math: upfront setup vs per-query tokens',
    body: (
      <>
        <p>Unit economics flip dramatically with traffic volume. Under our stated pricing assumptions, compare 30-day total spend (upfront setup + tokens):</p>
        <ol className="lsn-steps">
          <li><b>At 200 req/day:</b> Prompting costs only <b>${Math.round(costSummary('prompt', 200).totalMonth)}/mo</b> with $0 upfront, beating fine-tuning ($180 upfront).</li>
          <li><b>At 10,000 req/day:</b> Prompting's {APPROACHES.prompt.inTokens.toLocaleString()}-token frontier prompt costs <b>${Math.round(cPrompt.totalMonth).toLocaleString()}/mo</b> (${f2(cPrompt.per1k)}/1k). RAG drops to <b>${Math.round(cRag.totalMonth)}/mo</b>, and a fine-tuned 8B model with a short 220-token prompt costs just <b>${Math.round(cFt.totalMonth)}/mo</b> (${f2(cFt.per1k)}/1k).</li>
        </ol>
      </>
    ),
    stage: at(3, <CostBreakEvenMovie />),
    takeaway: 'Prompting wins at low volume ($0 upfront); fine-tuning an 8B model crushes per-query token costs at scale.',
  },
  {
    title: 'Latency anatomy: retrieval hop vs prompt prefill vs decode',
    body: (
      <>
        <p>Total response latency has three parts: <b>retrieval lookup</b>, <b>prefill</b> (reading input tokens), and <b>decode</b> (generating output tokens one by one).</p>
        <p>At standard lengths, fine-tuned 8B is fastest at <b>{(lFt.total / 1000).toFixed(2)}s</b> (no retrieval hop, short 220-token prompt, fast 8 ms/token decode), compared with RAG at <b>{(lRag.total / 1000).toFixed(2)}s</b> and frontier prompting at <b>{(lPrompt.total / 1000).toFixed(2)}s</b>. Toggle <b>Stuff 32k docs in prompt</b>: long-context prompting jumps to <b>{(lPrompt32k.total / 1000).toFixed(2)}s</b> because prefill scales with context length.</p>
      </>
    ),
    stage: at(4, <LatencyMovie />),
    takeaway: 'Long prompts slow down time-to-first-token; fine-tuned small models minimize both prefill and decode time.',
  },
  {
    title: 'Where each method breaks',
    body: (
      <>
        <p>Knowing the characteristic failure mode saves weeks of wasted tuning. Toggle through the three failure shapes:</p>
        <ul className="lsn-defs">
          <li style={def(APPROACHES.prompt.color)}><b>Prompting fails</b>Bloated few-shot prompts get brittle, hit attention drift in long contexts, and remain costly per call.</li>
          <li style={def(APPROACHES.rag.color)}><b>RAG fails</b>Bad chunking or missed retrieval leaves the generator guessing plausibly over missing evidence.</li>
          <li style={def(APPROACHES.ft.color)}><b>Fine-tuning fails</b>Hallucinates stale memorized facts, forgets general skills if pushed too hard, and breaks on dirty labels.</li>
        </ul>
      </>
    ),
    stage: at(5, <FailureModesMovie />),
    takeaway: 'Most RAG failures are retrieval failures; most fine-tuning failures are data quality or stale-fact misuse.',
  },
  {
    title: 'Combining them: RAG + Fine-tuning in production',
    body: (
      <>
        <p>In real systems, RAG and fine-tuning are rarely mutually exclusive. Click through adding each layer on our 10,000 req/day assistant:</p>
        <p>Start with <b>Prompting</b> to prove demand and collect an eval set. Add <b>RAG</b> so answers stay grounded in current 500-doc policies ({pct(TASK_ACCURACY.fresh.scores.rag)} fresh accuracy, ${Math.round(cRag.totalMonth)}/mo). Finally, <b>fine-tune an 8B model with LoRA</b> on top of retrieved chunks: monthly cost drops to <b>${Math.round(cRagFt.totalMonth)}/mo</b> (${f2(cRagFt.per1k)}/1k), latency drops to <b>{(latencySummary('ragft').total / 1000).toFixed(2)}s</b>, and schema adherence reaches {pct(TASK_ACCURACY.schema.scores.ragft)}.</p>
      </>
    ),
    stage: at(6, <HybridStackMovie />),
    takeaway: 'RAG + Fine-tuning lets RAG handle dynamic facts while LoRA handles domain format, citations, and 8B efficiency.',
  },
  {
    title: 'Decision matrix: test your own constraints',
    body: (
      <>
        <p>Toggle the three engineering switches below to see which architecture wins under your exact constraints:</p>
        <ol className="lsn-steps">
          <li><b>Daily changing docs?</b> Forces retrieval (RAG) unless the entire corpus fits cleanly in a tiny prompt.</li>
          <li><b>Strict custom JSON / tone / refusal rules?</b> Points toward fine-tuning when prompting falls short.</li>
          <li><b>High traffic volume (10k+/day)?</b> Fine-tuning a smaller 8B model amortizes training cost within days.</li>
        </ol>
      </>
    ),
    stage: at(7, <DecisionMatrixMovie />),
    takeaway: 'Choose by freshness lag, knowledge vs behavior gap, latency budget and monthly request volume.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa">
          <dt>How do you choose between prompting, RAG and fine-tuning?</dt>
          <dd>Follow the escalation ladder: start with prompting to build an evaluation set ($0 upfront). Add RAG when the model lacks private, large, or rapidly changing facts. Add fine-tuning when you need consistent custom formatting, domain behavior, or smaller-model latency and unit cost.</dd>
          <dt>Why can't we just stuff 100k tokens into a frontier prompt instead of building RAG?</dt>
          <dd>Long-context prompting pays high per-token input cost and slow prefill TTFT on every query ({(lPrompt32k.total / 1000).toFixed(2)}s even at 32k here), misses corpora larger than the window, and suffers lost-in-the-middle recall drops without structured citation grounding.</dd>
          <dt>Why is fine-tuning a poor way to teach a model new daily facts?</dt>
          <dd>Fine-tuning requires curating data, running training, evaluating and redeploying (an 8-hour lag in our example), leaves old facts entangled in weights with hallucination risk, and gives no source citations.</dd>
          <dt>When does fine-tuning clearly beat prompting on cost?</dt>
          <dd>At high request volumes where replacing a huge few-shot frontier prompt ({APPROACHES.prompt.inTokens} tokens at $3/$15 per M) with a fine-tuned small model ({APPROACHES.ft.inTokens} tokens at $0.20/$0.60 per M) saves thousands per month after paying off upfront training.</dd>
          <dt>When would you use RAG and fine-tuning together?</dt>
          <dd>Whenever you need both live/private facts and strict domain behavior or 8B unit economics: RAG retrieves the up-to-date context, and a LoRA-tuned small model learns to cite chunks, refuse unsupported claims, and emit exact schemas.</dd>
        </dl>
      </>
    ),
    stage: at(8, <DecisionInterviewMovie />),
    takeaway: 'Every interview answer anchors on knowledge vs behavior, freshness lag, break-even volume and latency.',
  },
  {
    title: 'Recap: the adaptation ladder',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>Step 1 — Prompting:</b> ship in hours for $0 upfront and build your golden evaluation set.</li>
          <li><b>Step 2 — + RAG:</b> attach live private knowledge with minute-level freshness and source citations.</li>
          <li><b>Step 3 — + Fine-tuning:</b> bake rigid schemas, domain style, or 8B speed/cost into weights.</li>
          <li><b>Step 4 — RAG + Fine-tuning:</b> combine both when production needs fresh facts AND disciplined output at scale.</li>
        </ol>
        <p>You now have the full map from raw data and loss curves to distributed clusters and adaptation strategy.</p>
      </>
    ),
    stage: at(9, <DecisionRecapMovie />),
    takeaway: 'Always start with prompting + evals, add RAG for knowledge, and fine-tune for behavior or unit cost.',
  },
];

export default function PromptRagFinetune({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
