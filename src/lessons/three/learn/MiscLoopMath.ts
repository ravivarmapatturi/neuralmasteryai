/** Autonomous loop toys: a ping-pong worker under three supervisor guards, and self-grading vs a fresh evaluator. */
import { miscRng } from './MiscKit.ts';

/** FNV-1a 32-bit as an 8-hex fingerprint of (file, diff, error) */
export function miscHash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
const TURNS = [
  { file: 'router.py', diff: '+import handler', err: 'ImportError: cannot import name router' },
  { file: 'handler.py', diff: '+import router', err: 'ImportError: cannot import name handler' },
];
/** assumed cost of one worker turn: 60k input at $3/M + 2k output at $15/M */
export const MISC_TURN_USD = (60000 * 3 + 2000 * 15) / 1e6;
export type MiscGuard = 'cap' | 'cycle' | 'budget';
/** the worker alternates forever; return turns run, hashes and why it stopped */
export function miscRunLoop(guard: MiscGuard, maxIter = 15, budget = 2.5, repeat = 2) {
  const seen = new Map<string, number>();
  const log: { turn: number; file: string; hash: string; usd: number }[] = [];
  let usd = 0;
  for (let t = 1; t <= maxIter; t++) {
    if (guard === 'budget' && usd + MISC_TURN_USD > budget) return { log, usd, reason: `budget: next turn would pass $${budget.toFixed(2)}` };
    const s = TURNS[(t - 1) % 2];
    const hash = miscHash(`${s.file}|${s.diff}|${s.err}`);
    usd += MISC_TURN_USD;
    log.push({ turn: t, file: s.file, hash, usd });
    const c = (seen.get(hash) ?? 0) + 1; seen.set(hash, c);
    if (guard === 'cycle' && c >= repeat) return { log, usd, reason: `cycle: ${hash} seen ${c}×` };
  }
  return { log, usd, reason: `step cap ${maxIter} reached, still broken` };
}

/** each attempt is correct with prob pFix; self-grader approves after the first attempt (sycophancy stand-in),
 * evaluator runs the tests and rejects until correct or 5 attempts */
export function miscGrading(pFix = 0.6, tasks = 1000, seed = 11) {
  const r = miscRng(seed);
  let selfBugs = 0, evalBugs = 0, evalAttempts = 0, escalated = 0;
  for (let i = 0; i < tasks; i++) {
    if (r() >= pFix) selfBugs++;
    let ok = false, a = 0;
    while (!ok && a < 5) { a++; ok = r() < pFix; }
    evalAttempts += a; if (!ok) { escalated++; evalBugs += 0; }
  }
  return { selfBugRate: selfBugs / tasks, evalBugRate: evalBugs / tasks, evalMeanAttempts: evalAttempts / tasks, escalated: escalated / tasks };
}
