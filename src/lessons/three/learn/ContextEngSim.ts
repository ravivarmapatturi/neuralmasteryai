/** Toy context-engineering mechanics: compress strategies over a session, skills disclosure, prompt caching. */
export const SYSTEM = 3000, TOOLS = 40 * 300, RESULT = 5000, PLACEHOLDER = 60, KEEP = 3, LIMIT = 60000, SUMMARY = 4000, CALLS = 30;
export type Strategy = 'none' | 'trim' | 'compact';
/** Context size at each call. Each call adds one 5K tool result (a file read). */
export function session(s: Strategy) {
  let results: number[] = [];
  let summary = 0;
  const ctx: number[] = [];
  let compactions = 0;
  for (let c = 0; c < CALLS; c++) {
    results.push(RESULT);
    if (s === 'trim') results = results.map((r, i) => (i < results.length - KEEP ? PLACEHOLDER : r));
    let size = SYSTEM + TOOLS + summary + results.reduce((a, b) => a + b, 0);
    if (s === 'compact' && size > LIMIT) { summary = SUMMARY; results = [RESULT]; compactions++; size = SYSTEM + TOOLS + summary + RESULT; }
    ctx.push(size);
  }
  return { ctx, total: ctx.reduce((a, b) => a + b, 0), peak: Math.max(...ctx), compactions };
}
export const SESSIONS = { none: session('none'), trim: session('trim'), compact: session('compact') };

/** Skills: the page's tiktoken counts for three skills, scaled to N skills. */
export const ALL3 = 3317, INDEX3 = 98, AFTER_LOAD = 1098;
export const skillTokens = (n: number) => ({ always: Math.round((n * ALL3) / 3), index: Math.round((n * INDEX3) / 3), loaded: Math.round((n * INDEX3) / 3) + (AFTER_LOAD - INDEX3) });
export const SKILL_N = [3, 20, 50].map((n) => ({ n, ...skillTokens(n) }));

/** Prompt caching over a session: cached prefix billed at 10%. A timestamp at the top breaks every hit. */
export const CACHE_PRICE = 0.1, PREFIX = SYSTEM + TOOLS, TURN = 1500;
export function cacheCost(stableFirst: boolean, calls = 20) {
  let billed = 0, raw = 0, history = 0;
  for (let c = 0; c < calls; c++) {
    const size = PREFIX + history + TURN;
    const cached = stableFirst && c > 0 ? PREFIX + history : 0; // everything before this turn was seen last call
    billed += cached * CACHE_PRICE + (size - cached);
    raw += size;
    history += TURN;
  }
  return { billed, raw, ratio: billed / raw };
}
export const CACHE = { stable: cacheCost(true), broken: cacheCost(false) };
