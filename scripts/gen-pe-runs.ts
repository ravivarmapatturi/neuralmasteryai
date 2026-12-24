// Generates src/lessons/three/learn/peRuns.json (seeded toy "model" for the prompt-engineering lesson: accuracy as a logistic function of ticket difficulty and prompt features; a simulation, not a real model). Run: node scripts/gen-pe-runs.ts
import { writeFileSync } from 'node:fs';
import { makeTickets, run, correct, parts, ruleShare, base0, PARSE_P, FOLLOW_P, type Prompt } from '../src/lessons/three/learn/peSim.ts';
import { rng } from '../src/lessons/three/learn/bandSim.ts';

const N = 2000, SEED = 11;
const ts = makeTickets(N, SEED);
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const rd = (v: number, d = 5) => Number(v.toFixed(d));
const BAL = [0, 1, 2, 0, 1, 2, 0, 1];
/** the same prompt always gets the same draws, so every table that lists it shows the same count */
const saltOf = (p: Prompt) => [...JSON.stringify(p)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 100003, 7);
const go = (p: Prompt) => {
  const c = correct(ts, run(p, ts, SEED, saltOf(p)));
  return { c, correct: sum(c), byGold: [0, 1, 2].map((g) => sum(c.filter((_, i) => ts[i].gold === g))), hard: sum(c.filter((_, i) => ts[i].hard)), easy: sum(c.filter((_, i) => !ts[i].hard)), pmean: rd(sum(ts.map((t) => parts(p, t).p)) / N) };
};
const lite = (r: ReturnType<typeof go>) => { const { c: _c, ...rest } = r; return rest; };
const withBal = (k: number): Prompt => ({ ...base0, slot: 1, exLabels: BAL.slice(0, k) });
const out: Record<string, unknown> = { n: N, seed: SEED, gold: [0, 1, 2].map((g) => ts.filter((t) => t.gold === g).length), hard: ts.filter((t) => t.hard).length };
out.slots = [1, 2, 3, 4].map((slot) => ({ slot, share: rd(ruleShare(slot)), ...lite(go({ ...base0, slot })) }));
out.kCurve = [0, 1, 2, 4, 8].map((k) => ({ k, ...lite(go(withBal(k))) }));
out.balance = { skew: { ex: [1, 0, 0, 0], ...lite(go({ ...base0, slot: 1, exLabels: [1, 0, 0, 0] })) }, balanced: { ex: [0, 1, 2, 0], ...lite(go({ ...base0, slot: 1, exLabels: [0, 1, 2, 0] })) } };
out.order = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((o) => ({ order: o, ...lite(go({ ...base0, slot: 1, exLabels: o })) }));
const COTS = [0, 20, 40, 80, 160];
out.cot = COTS.map((L) => ({ L, ...lite(go({ ...withBal(4), cot: L })) }));
const VOTES = [1, 3, 5, 7, 9, 15];
out.vote = VOTES.map((v) => ({ n: v, ...lite(go({ ...withBal(4), cot: 40, votes: v })) }));
const LAD: [string, Prompt][] = [
  ['bare', base0], ['rule up front', { ...base0, slot: 1 }], ['+ 4 balanced examples', withBal(4)], ['+ 40 reasoning tokens', { ...withBal(4), cot: 40 }], ['+ vote of 5', { ...withBal(4), cot: 40, votes: 5 }],
];
out.ladder = LAD.map(([name, p]) => ({ name, ...lite(go(p)) }));
/* paired A/B: A = rule up front and 4 balanced examples, B = the same plus 40 reasoning tokens */
const A = go(withBal(4)), B = go({ ...withBal(4), cot: 40 });
out.ab = { A: A.c.join(''), B: B.c.join(''), aCorrect: A.correct, bCorrect: B.correct };
/* format and injection: chance counts drawn by a seeded generator (the chances themselves are assumed in peSim.ts) */
const draw = (n: number, p: number, seed: number) => { const r = rng(seed); let c = 0; for (let i = 0; i < n; i++) if (r() < p) c++; return c; };
out.parse = { n: 300, loose: draw(300, PARSE_P.loose, 501), schema: draw(300, PARSE_P.schema, 502) };
out.inject = { n: 200, bare: draw(200, FOLLOW_P.bare, 601), fenced: draw(200, FOLLOW_P.fenced, 602) };
writeFileSync(new URL('../src/lessons/three/learn/peRuns.json', import.meta.url), JSON.stringify(out));
console.log('ok', JSON.stringify({ slots: (out.slots as { correct: number }[]).map((s) => s.correct), ab: [A.correct, B.correct] }));
