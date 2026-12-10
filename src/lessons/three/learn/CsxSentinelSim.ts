/** Agent failure sentinels: canonical signatures, loop and ping-pong detectors, the victory guard, and 4-gram repetition entropy. */
import { sha1 } from './CsxToolSim';

export interface Call { tool: string; params: Record<string, unknown>; exit: number; tMs: number }
/** Canonical signature: tool name + JSON with sorted keys, hashed, first 12 hex chars. */
export function canonical(params: Record<string, unknown>) {
  return JSON.stringify(Object.fromEntries(Object.keys(params).sort().map((k) => [k, params[k]])));
}
export const signature = (c: Pick<Call, 'tool' | 'params'>) => sha1(`${c.tool}|${canonical(c.params)}`).slice(0, 12);

export type TraceName = 'death spiral' | 'ping-pong' | 'healthy';
export const TRACES: Record<TraceName, Call[]> = {
  'death spiral': [
    { tool: 'read_file', params: { path: 'config/database.yml' }, exit: 0, tMs: 1000 },
    { tool: 'edit_file', params: { path: 'config/database.yml' }, exit: 13, tMs: 2000 },
    { tool: 'edit_file', params: { path: 'config/database.yml' }, exit: 13, tMs: 3000 },
    { tool: 'edit_file', params: { path: 'config/database.yml' }, exit: 13, tMs: 4000 },
    { tool: 'edit_file', params: { path: 'config/database.yml' }, exit: 13, tMs: 5000 },
    { tool: 'edit_file', params: { path: 'config/database.yml' }, exit: 13, tMs: 6000 },
  ],
  'ping-pong': [
    { tool: 'run_command', params: { cmd: 'npm test' }, exit: 1, tMs: 1000 },
    { tool: 'run_command', params: { cmd: 'npm install' }, exit: 0, tMs: 2000 },
    { tool: 'run_command', params: { cmd: 'npm test' }, exit: 1, tMs: 3000 },
    { tool: 'run_command', params: { cmd: 'npm install' }, exit: 0, tMs: 4000 },
    { tool: 'run_command', params: { cmd: 'npm test' }, exit: 1, tMs: 5000 },
    { tool: 'run_command', params: { cmd: 'npm install' }, exit: 0, tMs: 6000 },
  ],
  healthy: [
    { tool: 'read_file', params: { path: 'auth/session.py' }, exit: 0, tMs: 1000 },
    { tool: 'run_pytest', params: { target: 'tests/' }, exit: 1, tMs: 2000 },
    { tool: 'edit_file', params: { line: 42, path: 'auth/session.py' }, exit: 0, tMs: 3000 },
    { tool: 'run_pytest', params: { target: 'tests/' }, exit: 1, tMs: 4000 },
    { tool: 'edit_file', params: { path: 'auth/session.py', line: 57 }, exit: 0, tMs: 5000 },
    { tool: 'run_pytest', params: { target: 'tests/' }, exit: 0, tMs: 6000 },
  ],
};
/** Run both detectors turn by turn; return the first alert. */
export function sentinel(trace: Call[], K = 3) {
  const sigs = trace.map(signature);
  for (let T = 0; T < trace.length; T++) {
    if (T >= K - 1) {
      const loop = Array.from({ length: K }, (_, i) => sigs[T - i] === sigs[T] && trace[T - i].exit !== 0).every(Boolean);
      if (loop) return { sigs, turn: T + 1, kind: `direct failure loop: ${K} identical failing calls` };
    }
    if (T >= 3 && sigs[T] === sigs[T - 2] && sigs[T - 1] === sigs[T - 3] && sigs[T] !== sigs[T - 1]) return { sigs, turn: T + 1, kind: 'ping-pong: A, B, A, B' };
  }
  return { sigs, turn: -1, kind: 'no alert' };
}

/** Victory guard: a COMPLETED claim needs a test-runner span, after the last edit, with exit code 0. */
const TEST_TOOLS = ['run_pytest', 'npm_test', 'cargo_test'];
export function victoryValid(trace: Call[], claimAt: number) {
  const seen = trace.filter((c) => c.tMs <= claimAt);
  const lastEdit = Math.max(-1, ...seen.filter((c) => c.tool === 'edit_file').map((c) => c.tMs));
  const tests = seen.filter((c) => TEST_TOOLS.includes(c.tool));
  const fresh = tests.filter((c) => c.tMs > lastEdit);
  if (!tests.length) return { valid: false, reason: 'no test run in the trace' };
  if (!fresh.length) return { valid: false, reason: 'last test ran before the last edit' };
  const last = fresh[fresh.length - 1];
  return last.exit === 0 ? { valid: true, reason: 'fresh passing test after the last edit' } : { valid: false, reason: `latest fresh test exited ${last.exit}` };
}

/** 4-gram repetition entropy (bits). */
export function repEntropy(tokens: string[], n = 4) {
  const counts = new Map<string, number>();
  for (let i = 0; i + n <= tokens.length; i++) { const g = tokens.slice(i, i + n).join(' '); counts.set(g, (counts.get(g) ?? 0) + 1); }
  const total = [...counts.values()].reduce((s, v) => s + v, 0);
  const H = -[...counts.values()].reduce((s, c) => s + (c / total) * Math.log2(c / total), 0);
  return { H, distinct: counts.size, total, top: [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6) };
}
export type Text = 'normal reasoning' | '10-token loop' | '4-token stutter';
const NORMAL = 'the test fails because the session token expires before the refresh call so I will read the auth module then check where the expiry is set and compare it with the refresh interval in the config file before editing anything'.split(' ');
const LOOP10 = Array.from({ length: 4 }, () => 'I apologize let me try editing the file again now'.split(' ')).flat();
const STUTTER = Array.from({ length: 10 }, () => 'wait let me check'.split(' ')).flat();
export const TEXTS: Record<Text, string[]> = { 'normal reasoning': NORMAL, '10-token loop': LOOP10, '4-token stutter': STUTTER };
export const H_THRESHOLD = 2.1;
