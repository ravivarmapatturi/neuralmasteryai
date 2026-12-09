/** Pure toy mechanics for the plan-and-execute lesson. */
export const PLAN = ['search source A', 'search source B', 'fetch old-blog/post-42'];
const DEAD = 'fetch old-blog/post-42';
export function executeStep(step: string) { return step === DEAD ? { ok: false, reason: '404 Not Found' } : { ok: true, reason: '' }; }
export function replan(plan: string[], failed: number): string[] { return plan[failed].includes('old-blog') ? ['fetch archive.org/.../post-42'] : []; }
/** The page's orchestration loop: execute in order; on failure splice replacement steps right after. */
export function runPlan(plan = PLAN) {
  const steps = [...plan];
  const results: { step: string; ok: boolean; reason: string }[] = [];
  for (let i = 0; i < steps.length; i++) {
    const o = executeStep(steps[i]);
    results.push({ step: steps[i], ...o });
    if (!o.ok) steps.splice(i + 1, 0, ...replan(plan, i));
  }
  return { results, replans: results.filter((r) => !r.ok).length, completed: results[results.length - 1].ok };
}
export const TRACE = runPlan();

/**
 * Cost model (illustrative prices): ReAct calls the large model after every tool result, re-reading the
 * whole growing transcript. Plan-and-execute: one large planner call, one small-model call per step with a
 * short prompt, one large replanner/finish call.
 */
export const PRICE_BIG = 3, PRICE_SMALL = 0.25; // $ per million input tokens
export const SYS = 1500, OBS = 800, STEP_PROMPT = 400;
export function costs(n: number) {
  let reactTok = 0;
  for (let k = 0; k <= n; k++) reactTok += SYS + k * OBS; // n tool steps + final answer
  const react = { bigCalls: n + 1, smallCalls: 0, bigTok: reactTok, smallTok: 0 };
  const plannerTok = SYS, finishTok = SYS + n * OBS;
  const pe = { bigCalls: 2, smallCalls: n, bigTok: plannerTok + finishTok, smallTok: n * (STEP_PROMPT + OBS) };
  const usd = (c: typeof react) => (c.bigTok * PRICE_BIG + c.smallTok * PRICE_SMALL) / 1e6;
  return { n, react: { ...react, usd: usd(react) }, pe: { ...pe, usd: usd(pe) } };
}
export const COSTS = [3, 5, 10].map(costs);

/** Plan as a list vs plan as a DAG (LLMCompiler style): count execution waves. */
export const DAG_PLAN = [
  { id: 'search A', deps: [] as string[] },
  { id: 'search B', deps: [] as string[] },
  { id: 'search C', deps: [] as string[] },
  { id: 'compare', deps: ['search A', 'search B', 'search C'] },
  { id: 'write report', deps: ['compare'] },
];
export function waves(asGraph: boolean): string[][] {
  if (!asGraph) return DAG_PLAN.map((s) => [s.id]);
  const done = new Set<string>(), out: string[][] = [];
  while (done.size < DAG_PLAN.length) {
    const w = DAG_PLAN.filter((s) => !done.has(s.id) && s.deps.every((d) => done.has(d))).map((s) => s.id);
    w.forEach((x) => done.add(x)); out.push(w);
  }
  return out;
}
export const SERIAL_WAVES = waves(false), GRAPH_WAVES = waves(true);
