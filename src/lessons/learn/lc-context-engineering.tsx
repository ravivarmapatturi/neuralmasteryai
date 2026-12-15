import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CACHE, CacheMovie, SESSIONS, SessionMovie, SKILL_N, SkillsMovie } from '../three/learn/ContextEngScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const M = (v: number) => `${(v / 1e6).toFixed(2)}M`;
const { none, trim, compact } = SESSIONS;
const s50 = SKILL_N[2];

const FLOW = ['Fuller is worse', 'Four strategies', 'Compress', 'Skills', 'Isolate + cache', 'Check'];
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
    title: 'A fuller context is a worse context',
    body: (
      <>
        <p className="lsn-definition"><b>Context engineering</b> is the practice of deciding what information enters a model's context window at each step (instructions, retrieved knowledge, tool results, memory and history) and in what form and order, within the token budget.</p>
        <p><b>In plain words:</b> the model can only read so much at once, so we choose carefully what goes in front of it.</p>
        <p>Windows grew from 4K to hundreds of thousands of tokens, but "include everything" fails twice. <b>Context rot</b>: as tokens grow, the model's ability to find and use any one fact declines (lost in the middle, Liu et al. 2023). <b>Cost</b>: every call re-sends the whole context, so input grows with the square of the step count.</p>
        <p>The target is the <b>smallest set of high-signal tokens</b> that makes the right next step most likely.</p>
        <p>{`The stage: a 30-call session where each call reads a 5K file, on top of a 3K system prompt and 40 tools × 300 = 12K of tool definitions. Keeping everything reaches ${none.peak / 1000}K and sends ${M(none.total)} input tokens.`}</p>
      </>
    ),
    stage: at(0, <SessionMovie />),
    takeaway: 'Smallest high-signal context, not the largest that fits.',
  },
  {
    title: 'What is in the context, and four strategies',
    body: (
      <>
        <p>System prompt, tool definitions, conversation, tool results and retrieved knowledge. In long sessions <b>tool results dominate</b>; tool definitions are the quiet cost paid on every call.</p>
        <ul className="lsn-defs">
          <li style={def('#7c3aed')}><b>Write</b>Save outside the context: notes files, memory, scratchpads.</li>
          <li style={def('#2563eb')}><b>Select</b>Bring in only what this step needs: retrieval, just-in-time reads, one skill.</li>
          <li style={def('#16a34a')}><b>Compress</b>Keep the gist in fewer tokens: trimming, compaction, compact tool output.</li>
          <li style={def('#f59e0b')}><b>Isolate</b>Give a sub-task its own context: sub-agents, sandboxed code.</li>
        </ul>
      </>
    ),
    stage: at(1, <SessionMovie />),
    takeaway: 'Write, select, compress, isolate: a toolbox, used together.',
  },
  {
    title: 'Compress: trimming and compaction',
    body: (
      <>
        <p><b>Trimming</b> replaces old tool results with a short placeholder once the agent has acted on them. <b>Compaction</b> summarises the work so far near the limit (decisions, state, open bugs, exact paths and error messages) and continues from the summary.</p>
        <p>{`Same session: trimming everything older than 3 calls keeps the peak at ${(trim.peak / 1000).toFixed(1)}K and the total at ${M(trim.total)}. Compacting to a 4K summary at 60K does it ${compact.compactions} times: peak ${compact.peak / 1000}K, total ${M(compact.total)}. Keeping everything: ${M(none.total)}.`}</p>
        <p>Tune the compaction prompt for recall first (everything that might matter survives), then for precision.</p>
      </>
    ),
    stage: at(2, <SessionMovie />),
    takeaway: `30 calls: ${M(none.total)} kept, ${M(compact.total)} compacted, ${M(trim.total)} trimmed.`,
  },
  {
    title: 'Agent Skills: many procedures, loaded one at a time',
    body: (
      <>
        <p>A skill is a folder with a <code>SKILL.md</code>: frontmatter with a <code>name</code> and a <code>description</code> of what it does and when to use it, then instructions. <b>Progressive disclosure</b>: at startup only descriptions (~100 tokens each); the full body (under ~5K) when a task matches; extra files only if needed.</p>
        <p>{`The page measured three skills with tiktoken: 3,317 tokens for all bodies, 98 for the descriptions, 1,098 after loading release-notes. Scaled to 50: ${s50.always.toLocaleString('en-US')} always loaded vs ${s50.index.toLocaleString('en-US')}.`}</p>
        <p>The model matches by reading descriptions, so "Report helper" never fires for "put together the Q3 numbers deck". Skills are know-how; MCP connects external systems.</p>
      </>
    ),
    stage: at(3, <SkillsMovie />),
    takeaway: 'Descriptions decide activation: say what and when, in users\' words.',
  },
  {
    title: 'Isolate, and keep it cache-friendly',
    body: (
      <>
        <p>A <b>sub-agent</b> reads fifty files in its own context and returns 1–2K tokens. <b>Code execution</b> processes a 50,000-row table in a sandbox and returns only the answer.</p>
        <p>Providers bill a repeated prefix at about a tenth. Order the prompt stable first, changing last; append, do not rewrite; keep tool lists stable.</p>
        <Tex block>{String.raw`\text{billed} = 0.1 \cdot \text{cached prefix} + \text{new tokens}`}</Tex>
        <p>{`Toy: 20 calls, 15K stable prefix, 1.5K per turn. Stable-first bills ${(CACHE.stable.billed / 1000).toFixed(0)}K-token equivalents for ${(CACHE.stable.raw / 1000).toFixed(0)}K sent (${(CACHE.stable.ratio * 100).toFixed(1)}%). A timestamp at the top bills all ${(CACHE.broken.raw / 1000).toFixed(0)}K.`}</p>
      </>
    ),
    stage: at(4, <CacheMovie />),
    takeaway: `A date at the top of the prompt cost ${(1 / CACHE.stable.ratio).toFixed(1)}× here.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why not fill a 1M-token window?</dt><dd>Context rot lowers recall of any single fact, and every call re-sends everything, so cost and latency grow.</dd></dl>
        <dl className="lsn-qa"><dt>Trimming vs compaction?</dt><dd>Trimming drops stale tool results for placeholders; compaction rewrites the history as a summary near the limit.</dd></dl>
        <dl className="lsn-qa"><dt>A good skill never activates. Why?</dt><dd>The description does not say what it does or when to use it in users' words; the model matches on descriptions.</dd></dl>
        <dl className="lsn-qa"><dt>How do you keep the prompt cacheable?</dt><dd>Stable content first, variable content last, append rather than edit, keep the tool list fixed and ordered.</dd></dl>
        <dl className="lsn-qa"><dt>Name the four strategies.</dt><dd>Write, select, compress, isolate.</dd></dl>
      </>
    ),
    stage: at(5, <SkillsMovie />),
    takeaway: 'Smallest high-signal context; write, select, compress, isolate; cache the prefix.',
  },
];

export default function ContextEngineering({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
