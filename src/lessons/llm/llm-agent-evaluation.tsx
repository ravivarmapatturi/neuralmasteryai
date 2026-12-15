import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import AgentEval3D from '../three/llm/AgentEval3D';
import Tex from '../Tex';
import { ADD, AGG, C0, USD_PER_M, DetailMovie, PASSES, PassMovie, RunsMovie, SCORES, TRIALS, passAt, passHat } from '../three/llm/AgentEvalScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pct = (v: number) => `${(v * 100).toFixed(0)}%`;
const s8 = SCORES[7], s1 = SCORES[0];

const FLOW = ['Ten runs', 'Outcome', 'Path', 'Efficiency', 'Reliability', 'LLM judge', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="agent evaluation flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Ten recorded runs',
    body: (
      <>
        <p className="lsn-definition"><b>Agent evaluation</b> measures whether an agent completes tasks correctly, safely and efficiently, by scoring the final outcome (task success) and the trajectory (the sequence of tool calls), plus cost, latency and failure modes, over a set of recorded or simulated runs.</p>
        <p><b>In plain words:</b> we test an agent by checking what it actually changed, how it got there, what it cost, and whether it works every time, not just once.</p>
        <p>A booking agent has three tools: search_flights, book_flight and send_confirmation. We run it on 10 test tasks ("book BLR→DEL on 10 December, confirm to user1@mail.test") and record everything: each tool call with its arguments, the final database, and the final message.</p>
        <p>An agent can fail in ways a chatbot cannot: wrong arguments, missing steps, extra steps, unknown tools, or claiming work it did not do. So we score both the <b>outcome</b> and the <b>path</b>.</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Task success</b>Is the right flight booked and the confirmation sent, checked in the database?</li>
          <li style={def('#6366f1')}><b>Trajectory</b>The sequence of tool calls. Compared with a <b>reference trajectory</b> written for the task.</li>
          <li style={def('#f59e0b')}><b>Efficiency</b>Steps, tokens and money spent per task.</li>
        </ul>
      </>
    ),
    stage: at(0, <AgentEval3D />),
    extra: { label: 'Runs', node: <RunsMovie start="state" /> },
    takeaway: 'Record every run: calls, arguments, final state, final message. Then score them.',
  },
  {
    title: 'Outcome: check the state, not the message',
    body: (
      <>
        <p>Checked against the database, <b>{AGG.success} of 10</b> tasks succeeded. Now switch to "trust the final message": {AGG.claims} of 10 runs say they booked the flight. {AGG.falseClaims} of those are false.</p>
        <p>Run 5 never sent the confirmation but said it did. Run 3 booked the wrong flight and reported success. Run 6 booked the return direction. A grader that reads only the final text would report {AGG.claims * 10}% success instead of {AGG.success * 10}%.</p>
        <p>Whenever the agent changes something real, success must be checked in that system: the database row, the file on disk, the test suite.</p>
      </>
    ),
    stage: at(1, <RunsMovie start="message" />),
    takeaway: 'Agents can say they succeeded without doing it; grade the final state.',
  },
  {
    title: 'Path: tool names and arguments',
    body: (
      <>
        <p>For each run we walk through its calls and match them in order against the reference: right tool name? right arguments? Drag through the runs.</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Name accuracy</b>{pct(AGG.nameAcc)} of reference calls were made with the right tool.</li>
          <li style={def('#dc2626')}><b>Argument accuracy</b>Only {pct(AGG.argAcc)} also had the right arguments. Run 3 used the wrong date, so every later call was wrong too.</li>
          <li style={def('#f59e0b')}><b>Exact match</b>{AGG.exact} of 10 runs followed the reference exactly.</li>
        </ul>
        <p>Exact match is too strict on its own: run 8 retried a failed search twice and still succeeded. Use it to spot waste, not to fail a run.</p>
      </>
    ),
    stage: at(2, <DetailMovie start={3} />),
    takeaway: 'Argument errors are the common failure; name matching alone hides them.',
  },
  {
    title: 'Efficiency: steps, tokens, cost',
    body: (
      <>
        <p>Each extra call re-reads the growing history, so tokens grow faster than calls (the agent-loop formula with a {C0.toLocaleString()}-token prompt and {ADD} tokens per turn). A clean run uses {s1.tokens.toLocaleString()} tokens; run 8 with two retries uses {s8.tokens.toLocaleString()}, {(s8.tokens / s1.tokens).toFixed(1)}× as much.</p>
        <p>Across the suite: {AGG.meanCalls.toFixed(1)} calls and {Math.round(AGG.meanTokens).toLocaleString()} tokens per task on average, ${AGG.totalUsd.toFixed(2)} for all 10 at an example ${USD_PER_M} per million input tokens. Track these per release: a prompt change that keeps success flat but doubles calls is a regression.</p>
      </>
    ),
    stage: at(3, <DetailMovie start={8} />),
    takeaway: 'Report cost and steps next to success; efficiency regressions are real regressions.',
  },
  {
    title: 'Reliability: pass@k vs pass^k',
    body: (
      <>
        <p>Agents are random, so one run per task is not enough. We run every task {TRIALS} times and count successes: {PASSES.join(', ')}. With c successes out of n trials, averaged over tasks:</p>
        <Tex block>{String.raw`\text{pass@}k = 1 - \frac{\binom{n-c}{k}}{\binom{n}{k}} \qquad \text{pass}^k = \frac{\binom{c}{k}}{\binom{n}{k}}`}</Tex>
        <p><b>pass@k</b> asks "does at least one of k tries work?" and rises with k: {passAt(1).toFixed(2)} → {passAt(4).toFixed(2)}. <b>pass^k</b> asks "do all k tries work?" and falls: {passHat(1).toFixed(2)} → {passHat(4).toFixed(2)}. A customer-facing agent runs the same kind of task again and again, so pass^k is the honest number.</p>
      </>
    ),
    stage: at(4, <PassMovie />),
    takeaway: 'pass@k flatters agents with retries; pass^k shows how often they work every time.',
  },
  {
    title: 'Where an LLM judge fits',
    body: (
      <>
        <p>Some things have no database to check: was the agent polite, did it ask before booking, was its explanation right? Here teams use an <b>LLM judge</b>: another model reads the full transcript and scores it against a written rubric.</p>
        <ol className="lsn-steps">
          <li>Use code checks first: state, tool names, arguments, counts.</li>
          <li>Use a judge only for what code cannot check, with a narrow rubric and pass/fail questions.</li>
          <li>Calibrate the judge on a few dozen human-labelled transcripts before trusting it.</li>
        </ol>
        <p>A judge that reads only the final message would make the same mistake as the message check above, so give it the trajectory and the final state too.</p>
      </>
    ),
    stage: at(5, <RunsMovie start="state" />),
    takeaway: 'Deterministic checks first; a calibrated judge for the rest.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>How do you evaluate an agent differently from a chatbot?</dt>
        <dd>Score the final state (did the booking happen), the trajectory (right tools, right arguments) and efficiency (steps, tokens, cost), over repeated trials. Here {AGG.success}/10 succeeded, but argument accuracy was only {pct(AGG.argAcc)}.</dd>
        <dt>Why not grade the final answer?</dt>
        <dd>Agents claim success they did not achieve: {AGG.falseClaims} of 10 runs here. Check the system of record instead.</dd>
        <dt>What is pass^k and why use it?</dt>
        <dd>The chance that all k independent tries succeed. It measures consistency: {passHat(1).toFixed(2)} at k = 1 but {passHat(4).toFixed(2)} at k = 4, while pass@4 is a flattering {passAt(4).toFixed(2)}.</dd>
        <dt>Should every run match the reference trajectory exactly?</dt>
        <dd>No. Valid paths vary (a retry after an error is fine). Use in-order matching of required calls, flag invalid or wasteful calls, and keep exact match as a diagnostic.</dd>
      </dl>
    ),
    stage: at(6, <PassMovie />),
    takeaway: 'State, path, cost, consistency: four numbers for every agent release.',
  },
];

export default function AgentEvaluation({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
