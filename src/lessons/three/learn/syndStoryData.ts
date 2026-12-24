/**
 * Synthetic data for training: story data. Everything is arithmetic, a deterministic word-level computation, or read from a seeded script, computed here; no browser imports.
 * ASSUMED (chosen for the example, labelled in the lesson): the price of one human-written example ($1.50) and of one generated example ($0.003), the budget ($3,000),
 * the 60-cell topic grid and the 20 cells human writers reach, the judge that accepts 90% of right and 25% of wrong items, the 8 sampled reasoning answers to 23 × 14
 * (seven drawn by a seeded slip rule, one hand-set "lucky" one), the per-prompt success chances (0.8, 0.5, 0.2, 0.05), the row lengths of real (60 tokens) and synthetic (120 tokens) rows,
 * the eval items and the 0.5 overlap threshold, and the tiny toy world (4 classes, 4 features, class shares 0.4 / 0.3 / 0.2 / 0.1, 40 real rows, a generator fitted on 400 more).
 * COMPUTED: every cost, pass rate, Jaccard value, distinct-n, n-gram overlap, batch composition and share below, and every accuracy, spread and count read from syndRuns.json (gen-synd-runs.ts, seeded).
 */
import RUNS from './syndRuns.json';

export const R = RUNS;
export const nz = (v: number, d = 2) => {
  const t = (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d);
  return (t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t).replace('-', '−');
};
export const c = (v: number) => Math.round(v).toLocaleString('en-US');
export const pc = (v: number, d = 1) => `${nz(v * 100, d)}%`;
export const usd = (v: number) => '$' + (v < 1 ? nz(v, 4) : v < 100 ? v.toFixed(2) : c(v));
const rng = (seed: number) => { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Fisher–Yates shuffle, seeded */
export function shuffled<T>(a: readonly T[], seed: number): T[] { const u = rng(seed), b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

/* ---------- text helpers ---------- */
export const toks = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
export const wset = (s: string) => new Set(toks(s));
export const jac = (a: string, b: string) => { const x = wset(a), y = wset(b); let i = 0; x.forEach((w) => { if (y.has(w)) i++; }); return i / (x.size + y.size - i); };
export const inter = (a: string, b: string) => { const x = wset(a), y = wset(b); let i = 0; x.forEach((w) => { if (y.has(w)) i++; }); return i; };
export const unionN = (a: string, b: string) => wset(a).size + wset(b).size - inter(a, b);
export const ngrams = (t: string[], n: number) => t.slice(0, Math.max(0, t.length - n + 1)).map((_, i) => t.slice(i, i + n).join(' '));

/* ---------- 1. why: cost and coverage ---------- */
export const COST = { human: 1.5, gen: 0.003, budget: 3000, cells: 60, humanCells: 20 };
/* ---------- 3. the 12-item funnel ---------- */
export type Item = { q: string; a: number; b: number; op: '+' | '-' | '*' | '/'; ans: number };
export const ITEMS: Item[] = [
  { q: 'Ana has 12 apples and buys 7 more. How many?', a: 12, b: 7, op: '+', ans: 19 },
  { q: 'Ana has 12 apples and buys 7 more apples. How many now?', a: 12, b: 7, op: '+', ans: 19 },
  { q: 'A box holds 6 rows of 8 eggs. How many eggs?', a: 6, b: 8, op: '*', ans: 48 },
  { q: 'Ravi reads 15 pages a day for 4 days. Total pages?', a: 15, b: 4, op: '*', ans: 60 },
  { q: 'A train has 9 cars with 11 seats each. Seats?', a: 9, b: 11, op: '*', ans: 98 },
  { q: 'Mia had 40 stickers and gave away 13. Left?', a: 40, b: 13, op: '-', ans: 27 },
  { q: 'Mia had 40 stickers and gave away 13. How many are left?', a: 40, b: 13, op: '-', ans: 27 },
  { q: 'A shop sells 23 pens then 18 more. Pens sold?', a: 23, b: 18, op: '+', ans: 41 },
  { q: '56 cookies shared by 7 kids. Each gets?', a: 56, b: 7, op: '/', ans: 8 },
  { q: 'A farmer plants 14 rows of 5 trees. Trees?', a: 14, b: 5, op: '*', ans: 72 },
  { q: '90 km driven, then 35 km back. Distance from start?', a: 90, b: 35, op: '-', ans: 55 },
  { q: '81 marbles in 9 equal bags. Per bag?', a: 81, b: 9, op: '/', ans: 9 },
];
export const truth = (it: Item) => (it.op === '+' ? it.a + it.b : it.op === '-' ? it.a - it.b : it.op === '*' ? it.a * it.b : it.a / it.b);
export const OPSYM = { '+': '+', '-': '−', '*': '×', '/': '÷' } as const;
export const opS = (o: string) => OPSYM[o as keyof typeof OPSYM];
export const RIGHT = ITEMS.map((it) => truth(it) === it.ans);
export const N_RIGHT = RIGHT.filter(Boolean).length;
export const WRONG_IDX = RIGHT.flatMap((r, i) => (r ? [] : [i]));
export const VERIFIED = ITEMS.map((_, i) => i).filter((i) => RIGHT[i]);
export const JTH = 0.6;
/** greedy dedup in order: keep an item unless it is within JTH of one already kept */
export const KEPT: number[] = [];
export const DUP_OF: Record<number, { of: number; j: number }> = {};
VERIFIED.forEach((i) => {
  const hit = KEPT.find((k) => jac(ITEMS[k].q, ITEMS[i].q) >= JTH);
  if (hit === undefined) KEPT.push(i); else DUP_OF[i] = { of: hit, j: jac(ITEMS[hit].q, ITEMS[i].q) };
});
export const N_KEPT = KEPT.length;
export const PASS_VER = N_RIGHT / ITEMS.length;
export const PASS_DEDUP = N_KEPT / N_RIGHT;
export const PASS_ALL = N_KEPT / ITEMS.length;
export const KEPT_COST = COST.gen / PASS_ALL;
export const HUMAN_N = Math.floor(COST.budget / COST.human);
export const SYN_N = Math.floor(COST.budget / KEPT_COST);
/** a judge that does not run the numbers: accepts a right item with chance 0.9 and a wrong one with chance 0.25 (assumed) */
export const JUDGE = { accRight: 0.9, accWrong: 0.25 };
export const JUDGE_KEEP_RIGHT = N_RIGHT * JUDGE.accRight;
export const JUDGE_KEEP_WRONG = (ITEMS.length - N_RIGHT) * JUDGE.accWrong;
export const JUDGE_PREC = JUDGE_KEEP_RIGHT / (JUDGE_KEEP_RIGHT + JUDGE_KEEP_WRONG);
export const NOJUDGE_PREC = N_RIGHT / ITEMS.length;

/* ---------- 2. generation patterns on one seed ---------- */
export const SEED = { q: ITEMS[0].q, a: 12, b: 7, ans: 19 };
export const PARA = ['Ana owns 12 apples. She buys 7 more. How many does she have?', 'Ana started with 12 apples and bought 7 more. What is her total?', 'After 7 more apples, how many does Ana, who had 12, have?'];
/** the pool a self-instruct style step draws new tasks from: (domain, operation) pairs with numbers and wording */
export const POOL: Item[] = [ITEMS[2], ITEMS[3], ITEMS[5], ITEMS[8], ITEMS[10], ITEMS[11]];
export const POOL_PICK = shuffled(POOL.map((_, i) => i), 5).slice(0, 3);
/** evol-style steps: each adds one operation to the previous problem and the answer is recomputed */
export const EVOL = (() => {
  const steps = [
    { add: '', text: SEED.q, val: SEED.ans, ops: 1 },
    { add: 'then gives away 5', text: 'Ana has 12 apples and buys 7 more, then gives away 5. How many does she have?', val: SEED.ans - 5, ops: 2 },
    { add: 'then triples what is left', text: 'Ana has 12 apples and buys 7 more, then gives away 5, then triples what is left. How many?', val: (SEED.ans - 5) * 3, ops: 3 },
  ];
  return steps.map((s) => ({ ...s, words: toks(s.text).length }));
})();
export const GRID = [{ n: 'seed', d: 'apples', o: '+', s: 1 }];

/* ---------- 5. diversity: distinct-n ---------- */
export const distinct = (texts: string[], n: number) => { const all = texts.flatMap((t) => ngrams(toks(t), n)); return { total: all.length, uniq: new Set(all).size, v: new Set(all).size / all.length }; };
export const PARA_SET = [SEED.q, PARA[0], PARA[1]];
export const DIV_SET = [ITEMS[0].q, ITEMS[2].q, ITEMS[3].q];
export const D1 = { para: distinct(PARA_SET, 1), div: distinct(DIV_SET, 1) };
export const D2 = { para: distinct(PARA_SET, 2), div: distinct(DIV_SET, 2) };
export const STAGES = [{ name: 'all 12', idx: ITEMS.map((_, i) => i) }, { name: 'verified 10', idx: VERIFIED }, { name: 'deduped 8', idx: KEPT }];
export const STAGE_D = STAGES.map((s) => ({ name: s.name, d1: distinct(s.idx.map((i) => ITEMS[i].q), 1), d2: distinct(s.idx.map((i) => ITEMS[i].q), 2) }));

/* ---------- 6. rejection sampling of reasoning traces ---------- */
export const RS = { a: 23, b: 14, key: 322 };
export type Trace = { p10: number; p4: number; final: number; kind: 'ok' | 'slip' | 'lucky' };
export const TRACES: Trace[] = (() => {
  const u = rng(31), out: Trace[] = [];
  for (let i = 0; i < 8; i++) {
    if (i === 5) { out.push({ p10: 230, p4: 90, final: RS.key, kind: 'lucky' }); continue; }
    const s10 = u() < 0.2, s4 = u() < 0.4;
    const p10 = s10 ? 220 : RS.a * 10, p4 = s4 ? 82 : RS.a * 4;
    out.push({ p10, p4, final: p10 + p4, kind: s10 || s4 ? 'slip' : 'ok' });
  }
  return out;
})();
export const TR_MATCH = TRACES.map((t) => t.final === RS.key);
export const TR_STEPS = TRACES.map((t) => t.p10 === RS.a * 10 && t.p4 === RS.a * 4 && t.final === RS.key);
export const TR_N_MATCH = TR_MATCH.filter(Boolean).length;
export const TR_N_STEPS = TR_STEPS.filter(Boolean).length;
export const PS = [0.8, 0.5, 0.2, 0.05];
export const atLeast = (p: number, n: number) => 1 - (1 - p) ** n;

/* ---------- 7. mixing ratio by hand ---------- */
export const MIXES = [{ r: 1, s: 0 }, { r: 1, s: 1 }, { r: 1, s: 4 }, { r: 1, s: 16 }];
export const MIX_N = { real: 4, syn: 16, batch: 5, lenReal: 60, lenSyn: 120 };
export const EPOCH = shuffled([...Array(MIX_N.real).fill('R'), ...Array(MIX_N.syn).fill('S')] as string[], 17);
export const BATCHES = [0, 1, 2, 3].map((b) => EPOCH.slice(b * MIX_N.batch, (b + 1) * MIX_N.batch));
export const TOK_SHARE_REAL = (MIX_N.real * MIX_N.lenReal) / (MIX_N.real * MIX_N.lenReal + MIX_N.syn * MIX_N.lenSyn);
export const ROW_SHARE_REAL = MIX_N.real / (MIX_N.real + MIX_N.syn);

/* ---------- 8-10. the toy world ---------- */
export const CFG = R.cfg;
export const A = R.A as Record<string, { acc: number; se: number; rare: number }>;
export const B = R.B;
export const M_LIST = CFG.mList;
export const mixKey = (mult: number, m: number) => `mix_${mult}_${m}`;
export const ratioOf = (m: number) => (m === 0 ? '1 : 0' : `1 : ${m / CFG.nReal}`);
export const HAND = R.hand;
export const SHRINK = R.shrink;
export const SHRINK_THEORY = (g: number) => ((SHRINK.n - 1) / SHRINK.n) ** g;
export const LEAK = R.leak;
export const LEAK_MIX_PCT = LEAK.accAll;
export const last = <T,>(a: T[]) => a[a.length - 1];
export const POLS = ['replace', 'anchor', 'accumulate'] as const;
export const GAIN_REAL = A.mix_1_0.acc;
export const mx = (v: number[]) => v.reduce((a, b) => Math.max(a, b), -Infinity);

/* ---------- 11. contamination ---------- */
export const NG = 4;
export const EVAL_ITEMS = ['A box holds 6 rows of 8 eggs. How many eggs?', 'Tom has 14 marbles and loses 5. How many are left?', 'A bus carries 36 people and 4 buses run. How many people?'];
export const CAND = [
  'A box holds 6 rows of 8 eggs. How many eggs are inside?',
  'A crate holds 5 rows of 9 eggs. How many eggs?',
  'Tom has 14 marbles and loses 5. How many marbles are left?',
  'Sam has 20 marbles and loses 6. How many are left?',
  'A bus carries 36 people. How many people ride on 4 buses?',
  'Ravi reads 15 pages a day for 4 days. Total pages?',
];
export const OVL_TH = 0.5;
export const overlap = (cand: string, ev: string) => { const e = ngrams(toks(ev), NG), cs = new Set(ngrams(toks(cand), NG)); return { hit: e.filter((g) => cs.has(g)).length, tot: e.length, v: e.filter((g) => cs.has(g)).length / e.length }; };
export const OVL = CAND.map((cd) => EVAL_ITEMS.map((ev) => overlap(cd, ev)));
export const OVL_MAX = OVL.map((r) => Math.max(...r.map((o) => o.v)));
export const OVL_FLAG = OVL_MAX.map((v) => v >= OVL_TH);
export const N_FLAG = OVL_FLAG.filter(Boolean).length;

/* ---------- 4. the dedup threshold ---------- */
export const keptAt = (th: number) => { const k: number[] = []; VERIFIED.forEach((i) => { if (!k.some((j) => jac(ITEMS[j].q, ITEMS[i].q) >= th)) k.push(i); }); return k.length; };
export const TH_LIST = [0.3, 0.6, 0.8, 0.95];
export const PAIRS = (n: number) => (n * (n - 1)) / 2;
export const JM = VERIFIED.map((i) => VERIFIED.map((j) => jac(ITEMS[i].q, ITEMS[j].q)));
/** words of item 0 and item 1 for the by-hand picture */
export const W0 = [...wset(ITEMS[0].q)];
export const W1 = [...wset(ITEMS[1].q)];
export const JPARA = PARA.map((p) => jac(SEED.q, p));
export const EXPAND = POOL_PICK.map((i) => POOL[i]);
