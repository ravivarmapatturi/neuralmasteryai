import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CostMovie, GrowthMovie, KS, TopologyMovie } from '../three/learn/SingleMultiScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const M = (v: number) => `${(v / 1e6).toFixed(2)}M`;
const [k1, k3, k10] = KS;

const STEPS: LessonStep[] = [
  {
    title: 'The default is one agent',
    body: (
      <>
        <p className="lsn-definition">A <b>single-agent</b> system has one model loop with all the tools; a <b>multi-agent</b> system splits the work across several agents with separate roles and contexts that communicate. Multi-agent buys parallelism and specialization at the cost of coordination overhead and more failure points.</p>
        <p>A single agent with good tools handles more than most designs credit it with:</p>
        <ul className="lsn-defs">
          <li style={def('#7c3aed')}><b>It has all the context</b>Every decision sees the full history; nothing is lost at a handoff.</li>
          <li style={def('#2563eb')}><b>Its decisions are consistent</b>Multi-agent systems fail most often on conflicting assumptions; one agent cannot disagree with itself.</li>
          <li style={def('#16a34a')}><b>It is easier to debug</b>One trace, one loop, one prompt to fix.</li>
        </ul>
        <p>Cognition puts it as: share full context, and remember that actions carry implicit decisions. Every agent you add is a place where context is cut.</p>
      </>
    ),
    stage: <GrowthMovie />,
    takeaway: 'Start with one agent; every split is a place where context is cut.',
  },
  {
    title: 'Three real reasons to split',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>Context overload</b>: more material than one window holds; a sub-agent reads fifty pages and returns one.</li>
          <li><b>Parallelism</b>: independent subtasks, such as researching ten companies, when wall-clock time matters.</li>
          <li><b>Different tools or permissions</b>: the code-running role gets a sandbox the email-reading role must never have.</li>
        </ol>
        <p>The stage shows why the first one bites. Every call re-sends the whole history, so one agent doing k subtasks of 8 calls each keeps growing; each sub-agent starts fresh.</p>
        <Tex block>{String.raw`\text{tokens}_{\text{single}} = \sum_{i=0}^{8k-1} (P + 2500\,i) \;\propto\; k^2`}</Tex>
      </>
    ),
    stage: <GrowthMovie />,
    takeaway: 'Split for context overload, parallelism, or per-role permissions; otherwise do not.',
  },
  {
    title: 'The cost model, both sides',
    body: (
      <>
        <p>{`The page's model (4K prompt, 8 calls per subtask at 2.5K each, 800-token summaries, 6 s per call). One subtask: one agent ${M(k1.single.tokens)} tokens in ${k1.single.time}s; orchestrator plus sub-agent ${M(k1.multi.tokens)} in ${k1.multi.time}s. Splitting only adds cost.`}</p>
        <p>{`Three subtasks: ${M(k3.single.tokens)} vs ${M(k3.multi.tokens)}. Ten: ${M(k10.single.tokens)} tokens, ${k10.single.peak / 1000}K peak context and ${k10.single.time}s for one agent, against ${M(k10.multi.tokens)}, ${k10.multi.peak / 1000}K and ${k10.multi.time}s.`}</p>
        <p>Two caveats: the model assumes truly independent subtasks with no overlap, and Anthropic measured its real multi-agent research system at about 15× the tokens of a chat. Overlap and coordination eat the gain.</p>
      </>
    ),
    stage: <CostMovie />,
    takeaway: `k=10: ${M(k10.single.tokens)} vs ${M(k10.multi.tokens)} tokens, ${k10.single.time}s vs ${k10.multi.time}s; k=1: splitting loses.`,
  },
  {
    title: 'How multi-agent systems fail',
    body: (
      <>
        <p>Cemri et al. (2025) sorted failures from about 150 traces into three groups: <b>specification</b> (agents ignore roles, repeat steps, miss that the task is done), <b>misalignment</b> (ignore or withhold information, mismatched assumptions) and <b>verification</b> (no check, a shallow check, stopping early).</p>
        <p>Structure matters. Huang et al. (2024) injected faulty agents: a hierarchical system with an orchestrator over workers dropped 23.6%, flatter ones 46.4% and 49.8%.</p>
        <p>Fixes: detailed briefs (goal, output format, tools, what not to do), effort limits per sub-agent, a final verification of the integrated result.</p>
      </>
    ),
    stage: <TopologyMovie />,
    takeaway: 'Specification, misalignment, verification; hierarchies degrade least.',
  },
  {
    title: 'Every handoff is a trust boundary',
    body: (
      <>
        <p>One agent's output becomes another's input, usually trusted because "they are all our agents". If a research sub-agent reads a web page with injected instructions, its report carries them straight into the orchestrator.</p>
        <p>Treat handoffs like tool results: untrusted data. Sub-agents reading untrusted content return structured, narrow outputs; the orchestrator's prompt says reports are data, not instructions; sensitive tools stay with roles that never read untrusted content.</p>
      </>
    ),
    stage: <TopologyMovie />,
    takeaway: 'Sub-agent reports are data, not instructions.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Fix one bug: reader, editor, tester agents?</dt><dd>Probably not: the steps are sequential and coupled, so handoffs lose context and decisions.</dd></dl>
        <dl className="lsn-qa"><dt>Why does one agent's token use grow quadratically?</dt><dd>Each call re-sends the growing history, so total input is a sum over a linearly growing context.</dd></dl>
        <dl className="lsn-qa"><dt>Three reasons to split?</dt><dd>Context overload, parallel independent subtasks, different tools or permissions per role.</dd></dl>
        <dl className="lsn-qa"><dt>Which topology tolerates a faulty agent best?</dt><dd>Hierarchical: 23.6% drop vs 46.4–49.8% for flatter ones in Huang et al.</dd></dl>
        <dl className="lsn-qa"><dt>Do Cognition and Anthropic disagree?</dt><dd>Mostly not: both say context is the problem; Anthropic names tasks with shared context or many dependencies, including most coding, as a poor fit.</dd></dl>
      </>
    ),
    stage: <CostMovie />,
    takeaway: 'One agent by default; split for overload, parallelism or permissions.',
  },
];

export default function SingleVsMultiAgent({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
