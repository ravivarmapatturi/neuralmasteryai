/** The page's cost model: one agent with a growing context vs an orchestrator with fresh-context sub-agents. */
export const PROMPT = 4000, STEPS = 8, PER_STEP = 2500, SUMMARY = 800, STEP_SECONDS = 6;
export const runTokens = (prefix: number, steps: number) => { let s = 0; for (let i = 0; i < steps; i++) s += prefix + PER_STEP * i; return s; };
export function compare(k: number) {
  const singleIn = runTokens(PROMPT, k * STEPS);
  const singlePeak = PROMPT + PER_STEP * k * STEPS;
  const singleTime = k * STEPS * STEP_SECONDS;
  const subIn = k * runTokens(PROMPT, STEPS);
  const orchIn = 2 * (PROMPT + k * SUMMARY);
  const multiPeak = Math.max(PROMPT + PER_STEP * STEPS, PROMPT + k * SUMMARY);
  const multiTime = 2 * STEP_SECONDS + STEPS * STEP_SECONDS;
  return { k, single: { tokens: singleIn, peak: singlePeak, time: singleTime }, multi: { tokens: subIn + orchIn, peak: multiPeak, time: multiTime } };
}
export const KS = [1, 3, 10].map(compare);
/** Context size after each model call, for the growth animation. */
export const contextAt = (call: number) => PROMPT + PER_STEP * call;
/** Huang et al. (2024): performance drop with a faulty agent injected, by topology (reported numbers). */
export const TOPOLOGY_DROP = [{ name: 'hierarchical', drop: 23.6 }, { name: 'flat A', drop: 46.4 }, { name: 'flat B', drop: 49.8 }];
