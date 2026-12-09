/** Pure toy mechanics for routing and the supervisor pattern. */
export const ROUTES: Record<string, string[]> = {
  billing: ['I was charged twice', 'How do I update my card?', 'Can I get a refund for last month?'],
  technical: ['The app crashes when I upload a file', 'I get error 500 on login', 'Sync stopped working'],
  sales: ['Do you offer a team plan?', 'What does the enterprise tier include?', 'Can I get a demo?'],
};
export const TESTS: [string, string][] = [
  ['My invoice shows the wrong amount', 'billing'], ['Password reset email never arrives', 'technical'],
  ['Is there a discount for nonprofits?', 'sales'], ['Why was my subscription renewed?', 'billing'],
  ['The dashboard is blank in Safari', 'technical'], ['How many seats come with Business?', 'sales'],
  ['I was charged, and now the export button crashes', 'billing+technical'],
];
/** A toy embedding: normalised character-trigram counts (a stand-in for a sentence-embedding model). */
export function embed(text: string): Map<string, number> {
  const s = ` ${text.toLowerCase().replace(/[^a-z0-9 ]/g, '')} `;
  const m = new Map<string, number>();
  for (let i = 0; i + 3 <= s.length; i++) { const g = s.slice(i, i + 3); m.set(g, (m.get(g) ?? 0) + 1); }
  const n = Math.sqrt([...m.values()].reduce((a, b) => a + b * b, 0));
  m.forEach((v, k) => m.set(k, v / n));
  return m;
}
const dot = (a: Map<string, number>, b: Map<string, number>) => { let s = 0; a.forEach((v, k) => { s += v * (b.get(k) ?? 0); }); return s; };
const centroid = (xs: string[]) => {
  const c = new Map<string, number>();
  xs.map(embed).forEach((e) => e.forEach((v, k) => c.set(k, (c.get(k) ?? 0) + v / xs.length)));
  const n = Math.sqrt([...c.values()].reduce((a, b) => a + b * b, 0));
  c.forEach((v, k) => c.set(k, v / n));
  return c;
};
export const CENTROIDS = Object.fromEntries(Object.entries(ROUTES).map(([r, ex]) => [r, centroid(ex)]));
export const THRESHOLD = 0.1;
export function route(text: string) {
  const v = embed(text);
  const scores = Object.fromEntries(Object.keys(ROUTES).map((r) => [r, dot(v, CENTROIDS[r])])) as Record<string, number>;
  const best = Object.keys(scores).reduce((a, b) => (scores[a] >= scores[b] ? a : b));
  return { scores, best, got: scores[best] >= THRESHOLD ? best : 'fallback' };
}
export const ROUTED = TESTS.map(([text, expected]) => ({ text, expected, ...route(text) }));

/** The page's supervisor: re-decides after every specialist result. */
export function runSupervisor(request: string) {
  const findings: string[] = [], log: string[] = [];
  for (let guard = 0; guard < 6; guard++) {
    log.push('supervisor');
    const done = new Set(findings.map((f) => f.split(':')[0]));
    const t = request.toLowerCase();
    if (t.includes('charged') && !done.has('billing')) { log.push('billing'); findings.push('billing: duplicate charge of $49 refunded'); continue; }
    if (t.includes('crash') && !done.has('technical')) { log.push('technical'); findings.push('technical: export bug, fix in 2.4.1'); continue; }
    break;
  }
  return { log, findings, supervisorCalls: log.filter((x) => x === 'supervisor').length };
}
export const SUP = runSupervisor('I was charged, and now the export button crashes');

/** Model routing: all-big vs all-small vs cascade (small first, escalate when a check rejects). */
export const mk = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const COST_SMALL = 1, COST_BIG = 15;
export function modelRouting(n = 10000, seed = 9) {
  const r = mk(seed);
  const acc = { big: { ok: 0, cost: 0 }, small: { ok: 0, cost: 0 }, cascade: { ok: 0, cost: 0, escalated: 0 } };
  for (let i = 0; i < n; i++) {
    const d = r(); // difficulty
    const smallOk = d < 0.6, bigOk = d < 0.95;
    acc.big.cost += COST_BIG; acc.big.ok += +bigOk;
    acc.small.cost += COST_SMALL; acc.small.ok += +smallOk;
    acc.cascade.cost += COST_SMALL;
    const caught = !smallOk && r() < 0.9; // the check catches 90% of small-model failures
    if (caught) { acc.cascade.cost += COST_BIG; acc.cascade.escalated++; acc.cascade.ok += +bigOk; } else acc.cascade.ok += +smallOk;
  }
  const f = (o: { ok: number; cost: number }) => ({ quality: o.ok / n, cost: o.cost / n });
  return { big: f(acc.big), small: f(acc.small), cascade: { ...f(acc.cascade), escalated: acc.cascade.escalated / n } };
}
export const MODEL_ROUTING = modelRouting();
