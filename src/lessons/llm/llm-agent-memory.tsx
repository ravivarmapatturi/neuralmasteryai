import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Memory3D from '../three/llm/Memory3D';
import Tex from '../Tex';
import {
  ALL_TOK, BUDGET, K, PARAPHRASE_Q, PARAPHRASE_SCORE, PROBES, RecallMovie, SCORE, StrategyMovie, TURNS, WindowMovie, summaryMemory, vectorRecall, windowMemory,
} from '../three/llm/AgentMemoryScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const win = windowMemory();
const sum = summaryMemory();
const sc = Object.fromEntries(SCORE.map((s) => [s.st, s])) as Record<string, (typeof SCORE)[number]>;
const vecTok = sc.vector.tokens;
const para = vectorRecall(PARAPHRASE_Q);

const FLOW = ['Returning user', 'Window', 'Summary', 'Vector', 'What to keep', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="agent memory flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'A user who comes back',
    body: (
      <>
        <p className="lsn-definition"><b>Agent memory</b> is the information an agent keeps beyond the current prompt. <b>Short-term memory</b> is the conversation and working state in the context window; <b>long-term memory</b> is stored outside the model, such as summaries, user facts or past episodes, and retrieved when relevant.</p>
        <p><b>In plain words:</b> the model forgets everything between calls, so we decide what to keep, shrink old chat into notes, and look old facts up when needed.</p>
        <p>The agent loop re-sends history on every call, so "memory" inside one task is just the context. Across days it is different. A user talks to a food assistant over 3 sessions, {TURNS.length} messages in all ({ALL_TOK} tokens, counted as ≈ characters / 4).</p>
        <p>In session 1 they say they live in Pune and are allergic to peanuts. In session 2 they say they are a nurse on night shifts with a 3000-rupee weekly budget. Session 3 is about smoothies and running.</p>
        <p>Then they ask {PROBES.length} questions that each need one old fact. We give every strategy the same memory budget of {BUDGET} tokens and check which questions it can still answer.</p>
      </>
    ),
    stage: at(0, <Memory3D />),
    extra: { label: 'Context window', node: <WindowMovie /> },
    takeaway: 'Long-term memory is about what you choose to carry into a call you have not made yet.',
  },
  {
    title: 'Short-term memory: the window',
    body: (
      <>
        <p>The simplest memory is a <b>window</b>: send the most recent turns that fit, drop the rest. With {BUDGET} tokens it keeps the last {win.kept.length} of {TURNS.length} turns ({win.used} tokens), all from sessions 2 and 3.</p>
        <p>Result: {sc.window.hits} of {PROBES.length} questions answerable. Every key fact was said early. Drag the budget: the peanut allergy only reappears when the window holds almost the whole chat.</p>
        <p>Windows are fine for "what did I just say", and they are what every chat app does by default. They fail exactly on returning users.</p>
      </>
    ),
    stage: at(1, <StrategyMovie start="window" />),
    takeaway: 'A window remembers the recent, not the important.',
  },
  {
    title: 'Summary memory: compress as you go',
    body: (
      <>
        <p>At the end of each session a <b>summariser</b> (normally an LLM call) writes short notes about the user. Here it keeps statements about the user and drops filler words: "{sum.stages[0]}".</p>
        <p>After 3 sessions the notes are {sum.used} tokens and answer {sc.summary.hits} of {PROBES.length} questions. The miss is the oats question: "Thanks, the oats idea was great" was not a statement about the user, so the summariser threw it away. Nothing can recover it later.</p>
        <p>That is the general risk: a summary decides at write time what will matter, and when notes overflow the oldest ones are cut first.</p>
      </>
    ),
    stage: at(2, <StrategyMovie start="summary" />),
    takeaway: 'Summaries are cheap and compact, but they forget whatever the summariser did not think mattered.',
  },
  {
    title: 'Vector memory: store everything, recall by similarity',
    body: (
      <>
        <p><b>Vector memory</b> stores every turn and, for each new question, retrieves the {K} most similar turns. Here each text becomes a bag-of-words vector and similarity is the cosine:</p>
        <Tex block>{String.raw`\cos(q, d) = \frac{q \cdot d}{\lVert q \rVert\,\lVert d \rVert}`}</Tex>
        <p>It answers {sc.vector.hits} of {PROBES.length}, using only {vecTok.join(', ')} tokens per question, because it fetches just the relevant turns. Pick a question to see every score.</p>
        <p>Honest weakness: word overlap is fragile. "{PARAPHRASE_Q}" scores {PARAPHRASE_SCORE.toFixed(2)} against the allergy turn and retrieves "{TURNS[para.top[0]]}" instead. Real embedding models handle more paraphrases, but recall can still miss.</p>
      </>
    ),
    stage: at(3, <RecallMovie />),
    takeaway: 'Vector recall finds old details on demand, as long as the question resembles how the fact was said.',
  },
  {
    title: 'What to remember, and where',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#0ea5e9')}><b>Working memory</b>The current context window: the task, recent turns, tool results.</li>
          <li style={def('#f59e0b')}><b>Profile / semantic</b>Stable facts (allergy, city, job) as short notes, always sent. A summary is one way to build it.</li>
          <li style={def('#6366f1')}><b>Episodic</b>Past conversations in a vector store, retrieved when relevant.</li>
        </ul>
        <p>Production agents combine them: a short always-on profile for safety-critical facts like the allergy, plus retrieval for everything else. They also need rules for updating and deleting memories, because stale or wrong memories are worse than none.</p>
      </>
    ),
    stage: at(4, <StrategyMovie start="vector" />),
    takeaway: 'Pin critical facts in a profile; retrieve the long tail; let users correct and delete.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>Why can't you just keep the whole chat in context?</dt>
        <dd>Cost and latency grow with every turn, windows have hard limits, and models attend less reliably to the middle of very long contexts. Here a {BUDGET}-token window kept {win.kept.length} recent turns and answered {sc.window.hits} of {PROBES.length} questions.</dd>
        <dt>Summary vs vector memory?</dt>
        <dd>A summary is compact and always available but lossy at write time ({sc.summary.hits}/{PROBES.length}, lost the oats detail). Vector memory keeps everything and retrieves per query ({sc.vector.hits}/{PROBES.length}), but depends on similarity search finding the right turn.</dd>
        <dt>How would you store a safety-critical fact like an allergy?</dt>
        <dd>In a structured profile that is always injected, not only in a vector store, so retrieval misses cannot drop it.</dd>
        <dt>What can go wrong with long-term memory?</dt>
        <dd>Stale facts, wrong facts written by the model, privacy (users must be able to see and delete), and memory poisoning from untrusted content.</dd>
      </dl>
    ),
    stage: at(5, <StrategyMovie start="vector" />),
    takeaway: 'Window, summary, vector: know what each forgets.',
  },
];

export default function AgentMemory({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
