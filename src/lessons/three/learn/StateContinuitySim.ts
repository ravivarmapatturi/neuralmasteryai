/** Toy state-continuity mechanics: two-pass compaction, crash-safe writes, resuming from feature_list.json. */
export type Msg = { role: string; content: string; tool?: boolean };
export const est = (s: string) => Math.max(1, Math.floor(s.length / 4));
export const HISTORY: Msg[] = [
  { role: 'system', content: 'You are an autonomous Python harness agent working on feature_list.json' },
  { role: 'user', content: 'Run the test suite and fix test_attention.py' },
  { role: 'tool', content: "PASSED test_1\nPASSED test_2\nFAILED test_3 (AttributeError: 'NoneType' object has no attribute 'dim')\n".repeat(15), tool: true },
  { role: 'agent', content: 'I found the NoneType bug in forward(); patching line 42 now.' },
  { role: 'tool', content: 'PASSED test_1\nPASSED test_2\nPASSED test_3\n[100% passed in 1.4s]\n'.repeat(10), tool: true },
  { role: 'agent', content: 'All tests now pass. Updating feature_list.json.' },
];
const total = (m: Msg[]) => m.reduce((s, x) => s + est(x.content), 0);
/** The page's two-pass compactor. Returns token counts per message after each pass. */
export function compact(msgs = HISTORY, budget = 150) {
  const raw = msgs.map((m) => est(m.content));
  const cutoff = msgs.length - 2;
  const p1 = msgs.map((m, i) => (i > 0 && i < cutoff && m.tool ? { ...m, content: '[Historical tool trace pruned: FAILED test_3 (AttributeError)]' } : m));
  const p2 = total(p1) > budget ? p1.map((m) => (m.tool && m.content.length > 100 ? { ...m, content: '[Recent tool trace: 3 passed in 1.4s (100%)]' } : m)) : p1;
  return { budget, raw, pass1: p1.map((m) => est(m.content)), pass2: p2.map((m) => est(m.content)), totals: [total(msgs), total(p1), total(p2)] };
}
export const COMPACT = compact();

/** Crash mid-write: direct overwrite truncates the file; temp file + rename never exposes a partial file. */
export const STATE = {
  task: 'build-python-attention-kernel',
  checklist: [
    { id: 'qkv_projection', status: 'passed' }, { id: 'causal_masking', status: 'passed' },
    { id: 'flash_attention_kernel', status: 'in_progress' }, { id: 'fastapi_serving_endpoint', status: 'pending' },
  ],
};
export const mk = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export function crashTrials(atomic: boolean, n = 1000, seed = 21) {
  const r = mk(seed);
  const oldText = JSON.stringify(STATE, null, 2);
  const newState = { ...STATE, checklist: STATE.checklist.map((c) => (c.id === 'flash_attention_kernel' ? { ...c, status: 'passed' } : c)) };
  const newText = JSON.stringify(newState, null, 2);
  let corrupt = 0, old = 0, fresh = 0;
  for (let i = 0; i < n; i++) {
    const crashAt = Math.floor(r() * (newText.length + 10)); // bytes written before the crash; >= length means the write (and rename) finished
    let onDisk: string;
    if (!atomic) onDisk = crashAt >= newText.length ? newText : newText.slice(0, crashAt);
    else onDisk = crashAt >= newText.length ? newText : oldText; // temp file is partial, target untouched
    try { JSON.parse(onDisk); if (onDisk === newText) fresh++; else old++; } catch { corrupt++; }
  }
  return { n, corrupt, old, fresh };
}
export const CRASH = { direct: crashTrials(false), atomic: crashTrials(true) };

/** Resume: a restarted agent reads the file and picks the first unfinished item. */
export const nextTask = (s = STATE) => s.checklist.find((c) => c.status !== 'passed')!.id;
export const NEXT = nextTask();
