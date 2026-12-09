/** A coding agent's loop on an in-memory repo: the page's discount bug, fixed with search/read/edit/run. */
export type Repo = Record<string, string>;
export const START: Repo = {
  'prices.js': 'function apply_discount(price, percent) {\n  return price - price * percent;\n}',
  'test_prices.js': 'assertEqual(apply_discount(200, 10), 180)',
};
const load = (src: string) => new Function(`${src}\nreturn apply_discount;`)() as (p: number, q: number) => number;
export function runTests(repo: Repo) {
  const got = load(repo['prices.js'])(200, 10);
  return got === 180 ? { code: 0, out: 'OK' } : { code: 1, out: `FAILED: ${got} != 180` };
}
export function grep(repo: Repo, pattern: string) { return Object.entries(repo).flatMap(([f, s]) => s.split('\n').map((l, i) => [f, i + 1, l] as const).filter(([, , l]) => l.includes(pattern)).map(([fl, n]) => `${fl}:${n}`)); }
export function edit(repo: Repo, path: string, oldS: string, newS: string): { repo: Repo; out: string } {
  const n = repo[path].split(oldS).length - 1;
  if (n !== 1) return { repo, out: `error: found ${n} times` };
  return { repo: { ...repo, [path]: repo[path].replace(oldS, newS) }, out: 'ok' };
}
export type Step = { tool: string; args: string; out: string };
export function runLoop(): Step[] {
  let repo = { ...START };
  const steps: Step[] = [];
  let r = runTests(repo); steps.push({ tool: 'run_tests', args: '', out: r.out });
  steps.push({ tool: 'grep', args: 'apply_discount', out: grep(repo, 'apply_discount').join(', ') });
  steps.push({ tool: 'read', args: 'prices.js', out: repo['prices.js'].split('\n')[1].trim() });
  let e = edit(repo, 'prices.js', 'price', 'price / 100'); steps.push({ tool: 'edit', args: '"price" → …', out: e.out }); // ambiguous: refused
  e = edit(repo, 'prices.js', 'price * percent', 'price * percent / 100'); repo = e.repo; steps.push({ tool: 'edit', args: '"price * percent" → "… / 100"', out: e.out });
  r = runTests(repo); steps.push({ tool: 'run_tests', args: '', out: r.out });
  return steps;
}
export const LOOP = runLoop();

/** Example test vs property test on two candidate fixes. */
export const FIXES = {
  correct: 'function apply_discount(price, percent) { return price - price * percent / 100; }',
  'hard-coded': 'function apply_discount(price, percent) { return price * 0.9; }',
};
export const mk = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export function check(name: keyof typeof FIXES, n = 40) {
  const f = load(FIXES[name]);
  const example = f(200, 10) === 180;
  const r = mk(17);
  const cases = Array.from({ length: n }, () => {
    const price = Math.round(r() * 1000), percent = Math.round(r() * 100);
    const want = price * (1 - percent / 100);
    return { price, percent, ok: Math.abs(f(price, percent) - want) < 1e-9 };
  });
  return { example, cases, passed: cases.filter((c) => c.ok).length };
}
export const CHECKS = { correct: check('correct'), 'hard-coded': check('hard-coded') };

/** Parallel attempts: chance at least one of k independent attempts passes. */
export const PASS_AT = [0.2, 0.4].map((p) => ({ p, rows: [1, 2, 4, 8].map((k) => ({ k, ok: 1 - Math.pow(1 - p, k) })) }));
