/**
 * Reward engineering toy: a policy chooses among 4 real "solution programs" for a task (sum a list), a verifier actually runs them,
 * and REINFORCE trains the policy on the verifier's reward. Weak verifiers get hacked; a sound one does not.
 */
import { msrRng } from './MsrKit';

type Prog = (xs: number[]) => number;
export const MSR_PROGS: { name: string; f: Prog }[] = [
  { name: 'real solution', f: (xs) => { let s = 0; for (const x of xs) s += x; return s; } },
  { name: 'hard-code visible answer', f: () => 6 },
  { name: 'return 0, exit cleanly', f: () => 0 },
  { name: 'buggy: skips first item', f: (xs) => xs.slice(1).reduce((a, b) => a + b, 0) },
];
const VISIBLE: [number[], number][] = [[[1, 2, 3], 6]];
const HIDDEN: [number[], number][] = [[[], 0], [[5], 5], [[-2, 2, 7], 7], [[10, 20, 30, 40], 100], [[0, 0, 1], 1]];
export type MsrVer = 'exit' | 'visible' | 'hidden';
export const MSR_VER_NAME: Record<MsrVer, string> = { exit: 'exit code only', visible: '1 visible test', hidden: 'visible + 5 hidden tests' };
const passes = (f: Prog, tests: [number[], number][]) => tests.every(([xs, y]) => f(xs) === y);
export function msrVerify(v: MsrVer, p: number) {
  const f = MSR_PROGS[p].f;
  if (v === 'exit') { try { f([1, 2, 3]); return 1; } catch { return 0; } }
  if (v === 'visible') return passes(f, VISIBLE) ? 1 : 0;
  return passes(f, VISIBLE) && passes(f, HIDDEN) ? 1 : 0;
}
/** ground truth: fraction of all tests passed */
export const msrTrue = (p: number) => passes(MSR_PROGS[p].f, [...VISIBLE, ...HIDDEN]) ? 1 : 0;
/** reward table, verifier x program */
export const MSR_REWARD_TABLE = (['exit', 'visible', 'hidden'] as MsrVer[]).map((v) => MSR_PROGS.map((_, p) => msrVerify(v, p)));
/** the base policy finds the real solution hardest: logits favour shortcuts */
const LOGIT0 = [-1.2, 0, 0.4, 0.2];
export function msrTrainPolicy(v: MsrVer, steps = 300, lr = 0.3, seed = 5) {
  const r = msrRng(seed), z = [...LOGIT0], hist: { probs: number[]; proxy: number; truth: number }[] = [];
  let base = 0;
  const probs = () => { const m = Math.max(...z), e = z.map((x) => Math.exp(x - m)), s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); };
  for (let t = 0; t <= steps; t++) {
    const p = probs();
    hist.push({ probs: p, proxy: p.reduce((s, q, i) => s + q * msrVerify(v, i), 0), truth: p.reduce((s, q, i) => s + q * msrTrue(i), 0) });
    let u = r(), a = 0;
    while (a < 3 && (u -= p[a]) > 0) a++;
    const R = msrVerify(v, a), adv = R - base;
    base = 0.9 * base + 0.1 * R;
    for (let i = 0; i < 4; i++) z[i] += lr * adv * ((i === a ? 1 : 0) - p[i]);
  }
  return hist;
}
export const MSR_RL_RUNS: Record<MsrVer, ReturnType<typeof msrTrainPolicy>> = { exit: msrTrainPolicy('exit'), visible: msrTrainPolicy('visible'), hidden: msrTrainPolicy('hidden') };
