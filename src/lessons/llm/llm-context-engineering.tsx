import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  allocate, BudgetMovie, C, COMPACT_AT, CompactMovie, DOC_SCORES, DOC_TOKENS, historyCurve, KEEP_RECENT, MiddleMovie, reorderForEnds,
  SUMMARY_TOKENS, TOOL_COUNT, TOOL_TOKENS, TOTAL_WANTED, TURN_TOKENS, TURNS,
} from '../three/llm/ContextScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const k = (n: number) => n.toLocaleString();
const small = allocate(8000), mid = allocate(16000), big = allocate(32000);
const raw = historyCurve(false), cmp = historyCurve(true);
const saved = Math.round((1 - cmp.total / raw.total) * 100);
const order = reorderForEnds(DOC_SCORES).map((i) => i + 1).join(', ');

const FLOW = ['Turn 40', 'Budget', 'Compaction', 'Retrieval', 'Order', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="context engineering flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'A coding agent at turn 40',
    body: (
      <>
        <p className="lsn-definition"><b>Context engineering</b> is the practice of deciding what goes into a model's context window at each step (instructions, retrieved knowledge, tool results, memory and history) and in what form and order, within the token budget.</p>
        <p><b>In plain words:</b> the model can only read so much at once, so we choose what goes into that space, shorten old parts, and put key facts where they get noticed.</p>
        <p>A model only sees what is in its <b>context window</b>: the fixed number of tokens it reads on each call. A coding agent that has been working for {TURNS} turns has far more material than fits. Context engineering is the job of choosing what goes in, in what order, and what is left out.</p>
        <ul className="lsn-defs">
          <li style={def(C.sys)}><b>System prompt</b>The rules and role, written once by the developer. Here 1,200 tokens.</li>
          <li style={def(C.tools)}><b>Tool schemas</b>The description of each tool the agent may call. {TOOL_COUNT} tools × {TOOL_TOKENS} tokens = {k(TOOL_COUNT * TOOL_TOKENS)}.</li>
          <li style={def(C.recent)}><b>Recent turns</b>The user message and the last {KEEP_RECENT} turns, about {TURN_TOKENS} tokens each (message plus tool output).</li>
          <li style={def(C.docs)}><b>Retrieved docs</b>{DOC_SCORES.length} code or documentation chunks of {DOC_TOKENS} tokens, found by search, each with a similarity score.</li>
          <li style={def(C.old)}><b>Older history</b>Turns 1 to {TURNS - KEEP_RECENT}.</li>
          <li style={def(C.out)}><b>Answer reserve</b>Room left for the model's own reply, 2,000 tokens. The reply shares the same window.</li>
        </ul>
        <p>Add it all up and the agent would like to send {k(TOTAL_WANTED)} tokens.</p>
      </>
    ),
    stage: at(0, <BudgetMovie />),
    takeaway: 'The window is a budget. Every piece competes for it, including the answer.',
  },
  {
    title: 'A budget allocator, run for real',
    body: (
      <>
        <p>The simplest working policy is greedy: walk the pieces in priority order and keep each one if it still fits. Our order is: system prompt, answer reserve, user message and tools (pinned), then the recent turns newest first, then documents by similarity, then older turns newest first.</p>
        <ol className="lsn-steps">
          <li><b>8k window:</b> uses {k(small.used)} tokens. Pinned pieces take most of it, only {small.groups.find((g) => g.g === 'recent')!.kept / TURN_TOKENS} of the recent turns fit, and {small.docsKept} documents make it in.</li>
          <li><b>16k window:</b> uses {k(mid.used)}. All {mid.docsKept} documents fit, plus {mid.oldKept} of the {TURNS - KEEP_RECENT} older turns.</li>
          <li><b>32k window:</b> everything fits, {k(big.used)} tokens, every single call.</li>
        </ol>
        <p>Switch the window size and watch which colours turn grey. The policy, not the model, decides what the agent can remember.</p>
      </>
    ),
    stage: at(1, <BudgetMovie />),
    takeaway: 'Rank pieces, fill greedily, and know exactly what got dropped.',
  },
  {
    title: 'Compaction: stop the prompt growing',
    body: (
      <>
        <p>Without any policy, every turn appends about {TURN_TOKENS} tokens and the prompt grows forever. By turn {TURNS} one call sends {k(raw.last)} tokens.</p>
        <p><b>Compaction</b> means: when history passes a threshold ({k(COMPACT_AT)} tokens here), ask a model to summarise everything except the last {KEEP_RECENT} turns into a short note ({SUMMARY_TOKENS} tokens), and replace the old turns with that note.</p>
        <Tex block>{String.raw`\text{prompt}_t = \text{fixed} + \text{summary} + \text{recent turns}`}</Tex>
        <p>In our run that happens {cmp.compactions} times. Turn {TURNS} sends {k(cmp.last)} tokens instead of {k(raw.last)}, and over the whole session the agent sends {k(cmp.total)} tokens instead of {k(raw.total)}: {saved}% fewer. The cost is that the summary can lose a detail (a file name, a failed attempt) that matters later, so good agents also write key facts to a notes file they can re-read.</p>
      </>
    ),
    stage: at(2, <CompactMovie />),
    takeaway: 'Summarise old turns, keep recent ones verbatim, write durable facts to notes.',
  },
  {
    title: 'Retrieval vs history',
    body: (
      <>
        <p>History is what happened in this conversation. Retrieval is what the agent looks up right now, from code or docs. Both fight for the same tokens.</p>
        <p>In the 16k window the allocator put all {mid.docsKept} documents ahead of old turns, because a function the agent is about to edit is usually worth more than a chat line from turn 3. That is a choice, not a law: if the user said something important early on ("never touch the migrations folder"), it belongs in a pinned note, not in history that can be dropped.</p>
        <p>Rule of thumb: instructions and decisions go in pinned notes, facts about the world come from retrieval just in time, and history is kept short.</p>
      </>
    ),
    stage: at(3, <BudgetMovie />),
    takeaway: 'Pin decisions, retrieve facts just in time, keep raw history short.',
  },
  {
    title: 'Order matters: lost in the middle',
    body: (
      <>
        <p>Even when everything fits, the model does not read every position equally. Liu et al. (2023, "Lost in the Middle") put the one useful document at different positions among 20 and found a U shape: accuracy is highest when it is first, lower at the end, and worst in the middle. The curve on the left follows that shape; exact values vary by model, and newer long-context models show a flatter curve, but the effect has not disappeared.</p>
        <p>A cheap fix: put the strongest documents at the two ends. With our similarity scores the order becomes docs {order}, so the weakest ones sit in the middle. Toggle <b>Ends first</b> to see it.</p>
      </>
    ),
    stage: at(4, <MiddleMovie />),
    takeaway: 'Put the most important material at the start or the end, never buried in the middle.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>What is context engineering?</dt>
        <dd>Deciding what goes into the model's window on each call (system prompt, tools, history, retrieved data, room for the answer), in what order, and what gets dropped or summarised when it does not fit.</dd>
        <dt>Why not just use the biggest window?</dt>
        <dd>Every token is paid for and adds latency on every call (our 32k case sends {k(big.used)} tokens each turn), and long prompts dilute attention: material in the middle is used less reliably.</dd>
        <dt>How does compaction work and what can go wrong?</dt>
        <dd>Past a threshold, older turns are replaced by a model-written summary while recent turns stay verbatim. Here it cut tokens sent by {saved}%. The risk is losing a detail, so key facts are also written to a persistent notes file.</dd>
        <dt>Retrieved documents or conversation history: which wins?</dt>
        <dd>It depends on the task, but a common policy pins decisions and instructions, retrieves facts just in time, and trims raw history first.</dd>
        <dt>How would you order eight retrieved chunks?</dt>
        <dd>Strongest at the start and end, weakest in the middle ({order}), because of the lost-in-the-middle effect.</dd>
      </dl>
    ),
    stage: at(5, <CompactMovie />),
    takeaway: 'Budget, rank, compact, and order: that is context engineering.',
  },
];

export default function ContextEngineering({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
