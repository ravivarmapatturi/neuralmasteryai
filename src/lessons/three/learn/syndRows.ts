/**
 * The card rows of the synthetic-data story movies, as plain strings (so a script can check that none is longer than 70 characters).
 * Numbers: syndStoryData.ts. Scene order in every step: the arithmetic on one concrete example, then the picture, then the general view.
 */
import {
  A, B, CAND, CFG, COST, PARA, D1, D2, DUP_OF, EVOL, EXPAND, HAND, HUMAN_N, ITEMS, JM, JPARA, JUDGE, JUDGE_KEEP_RIGHT, JUDGE_KEEP_WRONG, JUDGE_PREC, KEPT_COST, LEAK, MIX_N, N_FLAG, N_KEPT, N_RIGHT, NG, NOJUDGE_PREC,
  OVL, OVL_MAX, OVL_TH, PAIRS, PASS_ALL, PASS_DEDUP, PASS_VER, PS, RS, SEED, SHRINK, SHRINK_THEORY, STAGE_D, SYN_N, TH_LIST, TOK_SHARE_REAL, ROW_SHARE_REAL, TR_MATCH, TR_N_MATCH, TR_N_STEPS, TR_STEPS,
  TRACES,  W0, W1, WRONG_IDX, atLeast, c, inter, keptAt, nz, pc, ngrams, toks, unionN, usd, BATCHES, EPOCH, EVAL_ITEMS,
} from './syndStoryData';

const f3 = (v: number) => nz(v, 3);
const opSym = (o: string) => ({ '+': '+', '-': '−', '*': '×', '/': '÷' })[o] as string;
const eq = (i: number) => { const it = ITEMS[i]; return `${it.a} ${opSym(it.op)} ${it.b}`; };

/* ================= 1. why synthetic data ================= */
export const r1h = [
  `budget ${usd(COST.budget)}; one human-written example costs ${usd(COST.human)} (assumed)`,
  `${usd(COST.budget)} / ${usd(COST.human)} = ${c(HUMAN_N)} human examples`,
  `one generated example costs ${usd(COST.gen)} (assumed)`,
  `${N_KEPT} of 12 survive the checks of step 3: keep rate ${pc(PASS_ALL, 1)}`,
  `cost per kept example = ${usd(COST.gen)} / ${f3(PASS_ALL)} = ${usd(KEPT_COST)}`,
  `${usd(COST.budget)} / ${usd(KEPT_COST)} = ${c(SYN_N)} kept examples`,
  `that is ${nz(SYN_N / HUMAN_N, 0)} times as many for the same money`,
];
export const r1p = [
  `${COST.cells} cells: 5 domains × 4 operations × 3 difficulty levels`,
  `human writers reach ${COST.humanCells} cells (assumed): ${pc(COST.humanCells / COST.cells, 0)}`,
  `${c(HUMAN_N)} / ${COST.humanCells} = ${c(HUMAN_N / COST.humanCells)} examples per reached cell, 0 elsewhere`,
  `a quota gives every cell ${c(Math.floor(SYN_N / COST.cells))} examples: ${COST.cells} of ${COST.cells}`,
  'coverage is what generation buys, not only volume',
];
export const r1g = [
  `break-even keep rate = ${usd(COST.gen)} / ${usd(COST.human)} = ${nz(COST.gen / COST.human, 3)}`,
  ...[0.9, 0.667, 0.3, 0.05].map((p) => `keep rate ${nz(p, 3)}: ${usd(COST.gen / p)} per kept example`),
  'the real cost is the checking, and what the generator cannot know',
  'a generator cannot teach what it does not already contain',
];

/* ================= 2. generation patterns ================= */
export const r2a = [
  `seed: "${SEED.q}"`,
  `answer: ${SEED.a} + ${SEED.b} = ${SEED.ans}`,
  'paraphrase: same numbers, new words',
  ...PARA.map((p, i) => `${i + 1}. ${p.length > 56 ? p.slice(0, 54) + '…' : p}`),
  `answers all ${SEED.ans}; word overlap with the seed ${JPARA.map((j) => f3(j)).join(', ')}`,
];
export const r2b = [
  'self-instruct: draw new tasks from a pool, seeded shuffle',
  ...EXPAND.map((it) => `${it.q.length > 40 ? it.q.slice(0, 38) + '…' : it.q}  ${it.a} ${opSym(it.op)} ${it.b} = ${it.ans}`),
  'the number, the domain and the operation all change',
  'each new item is a new cell of the topic grid',
];
export const r2c = [
  'evol: add one operation to the last problem, recompute',
  `level 1: ${SEED.a} + ${SEED.b} = ${EVOL[0].val} (${EVOL[0].ops} operation, ${EVOL[0].words} words)`,
  `level 2: ${EVOL[0].val} − 5 = ${EVOL[1].val} (${EVOL[1].ops} operations, ${EVOL[1].words} words)`,
  `level 3: ${EVOL[1].val} × 3 = ${EVOL[2].val} (${EVOL[2].ops} operations, ${EVOL[2].words} words)`,
  'difficulty here = number of operations',
];
export const r2g = [
  'paraphrase: wording changes, nothing else: cheap, low diversity',
  'self-instruct: topic and numbers change: breadth',
  'evol: the task gets harder: depth',
  'all three produce candidates, none of them proves correctness',
  'the answer in each row was recomputed by code, not copied',
  'next: the gates that decide which candidates survive',
];

/* ================= 3. verification ================= */
export const r3h = [
  `12 candidates from the generator; the checker recomputes each`,
  `#${WRONG_IDX[0] + 1}: ${eq(WRONG_IDX[0])} = ${ITEMS[WRONG_IDX[0]].a * ITEMS[WRONG_IDX[0]].b}, the generator wrote ${ITEMS[WRONG_IDX[0]].ans}: reject`,
  `#${WRONG_IDX[1] + 1}: ${eq(WRONG_IDX[1])} = ${ITEMS[WRONG_IDX[1]].a * ITEMS[WRONG_IDX[1]].b}, the generator wrote ${ITEMS[WRONG_IDX[1]].ans}: reject`,
  `the other ${N_RIGHT} match: pass rate ${N_RIGHT}/12 = ${pc(PASS_VER, 1)}`,
  'an execution check is exact: a wrong answer never passes',
];
export const r3p = [
  `a judge reads the item but does not compute (assumed)`,
  `accepts a right item ${pc(JUDGE.accRight, 0)}, a wrong one ${pc(JUDGE.accWrong, 0)}`,
  `right kept: ${N_RIGHT} × ${nz(JUDGE.accRight, 1)} = ${nz(JUDGE_KEEP_RIGHT, 1)}; wrong kept: 2 × ${nz(JUDGE.accWrong, 2)} = ${nz(JUDGE_KEEP_WRONG, 1)}`,
  `precision ${nz(JUDGE_KEEP_RIGHT, 1)} / ${nz(JUDGE_KEEP_RIGHT + JUDGE_KEEP_WRONG, 1)} = ${pc(JUDGE_PREC, 1)}`,
  `no filter: ${N_RIGHT}/12 = ${pc(NOJUDGE_PREC, 1)}; execution check: 100%`,
  `the judge also drops ${nz(N_RIGHT - JUDGE_KEEP_RIGHT, 1)} right item on average`,
];
export const r3g = [
  `generated 12 → verified ${N_RIGHT} → deduplicated ${N_KEPT}`,
  `stage pass rates ${pc(PASS_VER, 1)} and ${pc(PASS_DEDUP, 0)}, product ${pc(PASS_ALL, 1)}`,
  'strongest to weakest: execution, agreement of samples, judge',
  'agreement: sample k answers, keep if most of them match',
  'a judge needs checking against human labels first',
  'order the gates cheapest first; a gate saves the cost of the next',
];

/* ================= 4. dedup ================= */
export const r4h = [
  `#1 has ${W0.length} distinct words, #2 has ${W1.length}`,
  `shared words: ${inter(ITEMS[0].q, ITEMS[1].q)}; combined distinct: ${unionN(ITEMS[0].q, ITEMS[1].q)}`,
  `J = ${inter(ITEMS[0].q, ITEMS[1].q)} / ${unionN(ITEMS[0].q, ITEMS[1].q)} = ${f3(inter(ITEMS[0].q, ITEMS[1].q) / unionN(ITEMS[0].q, ITEMS[1].q))}`,
  `threshold 0.6: ${f3(DUP_OF[1].j)} is above it, drop #2`,
  `#7 against #6: ${inter(ITEMS[5].q, ITEMS[6].q)} / ${unionN(ITEMS[5].q, ITEMS[6].q)} = ${f3(DUP_OF[6].j)}, drop #7`,
  `${N_RIGHT} verified − 2 duplicates = ${N_KEPT} kept`,
];
export const r4p = [
  'every verified pair, J as a shade',
  `${N_RIGHT} items → ${PAIRS(N_RIGHT)} pairs to compare`,
  `two pairs are above 0.6: (#1, #2) and (#6, #7)`,
  `largest of the other ${PAIRS(N_RIGHT) - 2} pairs: ${f3(Math.max(...JM.flatMap((r, i) => r.map((v, j) => (i < j && !(JM[i][j] >= 0.6) ? v : 0)))))}`,
  'the first item of a pair is kept',
];
export const r4g = [
  `kept of ${N_RIGHT} at threshold ${TH_LIST.map((t) => `${t}: ${keptAt(t)}`).join(', ')}`,
  `at 1,000,000 items there are ${nz(PAIRS(1e6) / 1e11, 1)} × 10¹¹ pairs`,
  'so large corpora hash words into signatures (MinHash)',
  'near-equal signatures mark a likely duplicate, no pair loop',
  'embeddings catch same meaning in different words',
];

/* ================= 5. diversity ================= */
export const r5h = [
  `3 paraphrases of one problem: ${D1.para.total} words`,
  `${D1.para.uniq} distinct words: distinct-1 = ${D1.para.uniq} / ${D1.para.total} = ${f3(D1.para.v)}`,
  `${D2.para.total} word pairs, ${D2.para.uniq} distinct: distinct-2 = ${f3(D2.para.v)}`,
  `3 different problems: ${D1.div.total} words, ${D1.div.uniq} distinct = ${f3(D1.div.v)}`,
  `word pairs: ${D2.div.uniq} / ${D2.div.total} = ${f3(D2.div.v)}`,
];
export const r5p = [
  'distinct-n = distinct n-grams / all n-grams',
  `paraphrases: ${f3(D1.para.v)} and ${f3(D2.para.v)}`,
  `different problems: ${f3(D1.div.v)} and ${f3(D2.div.v)}`,
  'more repetition, lower value: it catches template collapse',
];
export const r5g = [
  ...STAGE_D.map((s) => `${s.name}: distinct-1 ${f3(s.d1.v)}, distinct-2 ${f3(s.d2.v)}`),
  'filtering and dedup raise diversity, they do not lower it',
  'it measures wording only: 5 problems on apples score high too',
  'pair it with a count of topic cells covered',
];

/* ================= 6. rejection sampling ================= */
const tr = TRACES;
export const r6h = [
  `prompt: ${RS.a} × ${RS.b}; key: ${RS.a} × 10 + ${RS.a} × 4 = 230 + 92 = ${RS.key}`,
  `8 sampled traces (seven by a seeded slip rule, one hand-set)`,
  `final answers: ${tr.map((t) => t.final).join(', ')}`,
  `answer matches the key: ${TR_N_MATCH} of 8 kept`,
  `trace 6 wrote ${tr[5].p4} for ${RS.a} × 4, then ${tr[5].final} anyway`,
  `step check (each product recomputed): ${TR_N_STEPS} of 8 kept`,
];
export const r6p = [
  'trace 1 to 8: both products, the sum, two checks',
  `answer check passes ${TR_MATCH.filter(Boolean).length}, step check ${TR_STEPS.filter(Boolean).length}`,
  'a right answer from wrong steps teaches a wrong habit',
  'check the steps when you can, the answer when you cannot',
];
export const r6g = [
  'success chance p per sample; samples per kept trace = 1 / p',
  ...PS.map((p) => `p = ${nz(p, 2)}: ${nz(1 / p, 1)} samples per kept, ≥ 1 kept in 8: ${pc(atLeast(p, 8), 1)}`),
  'hard prompts cost the most and are the ones worth having',
  'RL uses the same checker as a reward, not a filter',
];

/* ================= 7. mixing ratio ================= */
const fmtB = (b: string[]) => b.join(' ');
export const r7h = [
  `one epoch: ${MIX_N.real} real rows R, ${MIX_N.syn} synthetic rows S, ratio 1 : ${MIX_N.syn / MIX_N.real}`,
  `Fisher–Yates shuffle, seed 17: ${EPOCH.join('')}`,
  `batches of ${MIX_N.batch}: ${BATCHES.map(fmtB).join(' | ')}`,
  `real rows per batch: ${BATCHES.map((b) => b.filter((x) => x === 'R').length).join(', ')}`,
  'the average is 1 per batch, but single batches vary a lot',
];
export const r7p = [
  `real rows are ${pc(ROW_SHARE_REAL, 0)} of the rows`,
  `synthetic rows are twice as long (${MIX_N.lenSyn} vs ${MIX_N.lenReal} tokens, assumed)`,
  `real tokens: ${MIX_N.real} × ${MIX_N.lenReal} = ${MIX_N.real * MIX_N.lenReal}; synthetic: ${MIX_N.syn} × ${MIX_N.lenSyn} = ${MIX_N.syn * MIX_N.lenSyn}`,
  `real share of tokens ${pc(TOK_SHARE_REAL, 1)}, not ${pc(ROW_SHARE_REAL, 0)}`,
];
export const r7g = [
  'ratio sets how often the model sees each kind of row',
  'real rows set the target; synthetic rows add coverage',
  'a typical start is mostly synthetic with a real anchor',
  'then measure on real held-out rows, never on synthetic ones',
  'the next two steps measure it on a seeded toy world',
];

/* ================= 8. toy run A ================= */
const nTest = CFG.nTest;
const ok = (k: string) => Math.round(A[k].acc * nTest);
export const r8h = [
  `${CFG.C} classes, ${CFG.F} features, shares ${CFG.prior.join(' / ')}; ${c(nTest)} test rows`,
  `student: ${CFG.F}-${CFG.hidden}-${CFG.C} network on ${CFG.nReal} real rows`,
  `${pc(A.mix_1_0.acc, 2)} × ${c(nTest)} = ${c(ok('mix_1_0'))} right (mean of ${CFG.seedsA} seeds)`,
  `add 160 synthetic rows (1 : 4): ${pc(A.mix_1_160.acc, 2)} = ${c(ok('mix_1_160'))} right`,
  `${c(ok('mix_1_160') - ok('mix_1_0'))} more rows right out of ${c(nTest)}`,
  `reference: 400 real rows give ${pc(A.real400.acc, 2)}; the best possible is ${pc(A.bayes.acc, 2)}`,
];
export const r8p = [
  `x-axis: synthetic rows added to ${CFG.nReal} real (ratio 1 : 0 to 1 : 32)`,
  `unbiased generator: ${pc(A.mix_1_0.acc, 1)} → ${pc(A.mix_1_1280.acc, 1)}`,
  `spread × 0.6: ${pc(A['mix_0.6_1280'].acc, 1)}; spread × 0.3: ${pc(A['mix_0.3_1280'].acc, 1)}`,
  `400 real rows: ${pc(A.real400.acc, 1)}; best possible ${pc(A.bayes.acc, 1)}`,
  'the first synthetic rows help most, then it flattens',
  `the narrowed generators plateau lower: bias costs accuracy`,
];
export const r8g = [
  `at 1 : 32 (accuracy, recall of the rare class):`,
  `real rows only: ${pc(A.mix_1_0.acc, 1)}, ${pc(A.mix_1_0.rare, 0)}`,
  `spread × 1: ${pc(A.mix_1_1280.acc, 1)}, ${pc(A.mix_1_1280.rare, 0)}`,
  `spread × 0.6: ${pc(A['mix_0.6_1280'].acc, 1)}, ${pc(A['mix_0.6_1280'].rare, 0)}`,
  `spread × 0.3: ${pc(A['mix_0.3_1280'].acc, 1)}, ${pc(A['mix_0.3_1280'].rare, 0)}`,
  `synthetic only, 640 rows: ${pc(A.only_1_640.acc, 1)} (spread × 1)`,
  'the generator was fitted on 400 other real rows',
  'narrowing cost 1 to 2 points overall but raised rare recall',
];

/* ================= 9. collapse by generation ================= */
const hg = HAND.gens;
export const r9h = [
  `one class, one feature, n = ${HAND.n} rows per generation, true spread 1`,
  `gen 1 rows: ${hg[0].xs.map((x) => nz(x, 2)).join(', ')}`,
  `mean ${nz(hg[0].mean, 3)}, spread ${nz(hg[0].sd, 3)} (divide by n)`,
  `gen 2 rows, drawn from that fit: ${hg[1].xs.map((x) => nz(x, 2)).join(', ')}`,
  `mean ${nz(hg[1].mean, 3)}, spread ${nz(hg[1].sd, 3)}`,
  `gen 3: spread ${nz(hg[2].sd, 3)}; gen 4: ${nz(hg[3].sd, 3)}`,
  'one run wanders; the average shrinks by (n − 1) / n per generation',
];
export const r9p = [
  `${CFG.seedsB} seeds, ${CFG.gens} generations, ${CFG.nGen} rows per generation`,
  `replace: spread ${nz(B.replace.sd[0], 2)} → ${nz(B.replace.sd[10], 2)} → ${nz(B.replace.sd[30], 2)} at generation 0, 10, 30`,
  `25% fresh real rows: ${nz(B.anchor.sd[30], 2)} at generation 30`,
  `accumulate all rows: ${nz(B.accumulate.sd[30], 2)} at generation 30`,
  `one class with n = ${SHRINK.n}: variance ${nz(SHRINK.v[30], 3)} at 30; (15/16)^30 = ${nz(SHRINK_THEORY(30), 3)}`,
];
export const r9g = [
  'accuracy of the fitted model on real test rows:',
  `replace: ${pc(B.replace.acc[0], 0)} → ${pc(B.replace.acc[1], 0)} → ${pc(B.replace.acc[10], 0)} → ${pc(B.replace.acc[30], 0)} (gen 0, 1, 10, 30)`,
  `25% fresh real: ${pc(B.anchor.acc[0], 0)} → ${pc(B.anchor.acc[1], 0)} → ${pc(B.anchor.acc[10], 0)} → ${pc(B.anchor.acc[30], 0)}`,
  `accumulate: ${pc(B.accumulate.acc[0], 0)} → ${pc(B.accumulate.acc[1], 0)} → ${pc(B.accumulate.acc[10], 0)} → ${pc(B.accumulate.acc[30], 0)}`,
  'the first generation alone costs most: 400 rows became 40',
  'fresh real rows stop the fall but not the first drop',
];

/* ================= 10. tail loss ================= */
const pAbs = 0.9 ** CFG.nGen;
export const r10h = [
  `rare class: share 0.1, ${CFG.nGen} rows per generation, 4 expected`,
  `chance none of ${CFG.nGen} rows is rare = 0.9^${CFG.nGen} = ${nz(pAbs, 4)}`,
  `over ${CFG.gens} generations: 1 − (1 − ${nz(pAbs, 4)})^${CFG.gens} = ${pc(1 - (1 - pAbs) ** CFG.gens, 0)}`,
  'once absent, the model never produces it again',
  `measured, replace: absent in ${B.replace.absent[10]} of ${CFG.seedsB} runs by generation 10`,
  `and ${B.replace.absent[30]} of ${CFG.seedsB} by generation 30`,
  'the share drifts as well, so loss is faster than 0.9^40 says',
];
export const r10p = [
  `runs (of ${CFG.seedsB}) where the rare class is absent`,
  `replace: ${B.replace.absent[1]}, ${B.replace.absent[5]}, ${B.replace.absent[10]}, ${B.replace.absent[20]}, ${B.replace.absent[30]} at 1, 5, 10, 20, 30`,
  `25% fresh real rows: ${B.anchor.absent[1]}, ${B.anchor.absent[5]}, ${B.anchor.absent[10]}, ${B.anchor.absent[20]}, ${B.anchor.absent[30]}`,
  `accumulate: ${B.accumulate.absent[30]} at generation 30`,
  'fresh real rows bring the class back after a miss',
];
export const r10g = [
  'real test rows the model can hardly produce (> 3 spreads out):',
  `replace: ${pc(B.replace.tail[0], 1)} → ${pc(B.replace.tail[10], 0)} → ${pc(B.replace.tail[30], 0)} (gen 0, 10, 30)`,
  `25% fresh real: ${pc(B.anchor.tail[0], 1)} → ${pc(B.anchor.tail[10], 0)} → ${pc(B.anchor.tail[30], 0)}`,
  `accumulate: ${pc(B.accumulate.tail[0], 1)} → ${pc(B.accumulate.tail[10], 1)} → ${pc(B.accumulate.tail[30], 1)}`,
  `classes still alive at gen 30, replace: ${nz(B.replace.alive[30], 2)} of 4`,
  'rare recall, replace: ' + `${pc(B.replace.rareRecall[0], 0)} → ${pc(B.replace.rareRecall[30], 0)}`,
  'tails and rare classes go first, headline accuracy hides it',
];

/* ================= 11. contamination ================= */
const e1 = ngrams(toks(EVAL_ITEMS[0]), NG);
export const r11h = [
  `eval item: "${EVAL_ITEMS[0].slice(0, 44)}"`,
  `${toks(EVAL_ITEMS[0]).length} words give ${e1.length} word ${NG}-grams (windows of ${NG})`,
  `candidate 1 contains ${OVL[0][0].hit} of them`,
  `overlap = ${OVL[0][0].hit} / ${OVL[0][0].tot} = ${nz(OVL[0][0].v, 2)}`,
  `threshold ${OVL_TH} (assumed): flagged, remove it`,
  `${NG}-grams are short here; real checks use longer windows`,
];
export const r11p = [
  'overlap of each candidate with its closest eval item:',
  ...CAND.map((_, i) => `candidate ${i + 1}: ${nz(OVL_MAX[i], 2)}${OVL_MAX[i] >= OVL_TH ? '  flagged' : ''}`),
  `${N_FLAG} of ${CAND.length} flagged`,
];
export const r11g = [
  `${LEAK.nLeak} of ${LEAK.nEval} eval rows copied into training (${LEAK.seeds} seeds):`,
  `accuracy on the copies ${pc(LEAK.accLeaked, 1)}, on the rest ${pc(LEAK.accClean, 1)}`,
  `blended score ${pc(LEAK.accAll, 1)}; the same net with no copies: ${pc(LEAK.accCleanNoLeak, 1)}`,
  'the inflation is local to the copies, so the blend looks fine',
  'check against every eval set before training, not after',
  'near-copies count too: paraphrases of an eval item leak it',
];

/* ================= 12. sheet ================= */
export const r12 = [
  `cost per kept example: ${usd(KEPT_COST)} against ${usd(COST.human)} written by hand`,
  `12 generated → ${N_RIGHT} correct → ${N_KEPT} distinct: ${pc(PASS_ALL, 1)}`,
  `Jaccard of #1 and #2 = 10 / 11 = ${f3(DUP_OF[1].j)}`,
  `student ${pc(A.mix_1_0.acc, 1)} → ${pc(A.mix_1_160.acc, 1)} with 160 synthetic rows`,
  `replace loop, spread ${nz(B.replace.sd[0], 2)} → ${nz(B.replace.sd[30], 2)} in ${CFG.gens} generations`,
  `copies of eval rows: ${pc(LEAK.accLeaked, 0)} on them, ${pc(LEAK.accClean, 0)} on the rest`,
];
export const ALL_ROWS = { r1h, r1p, r1g, r2a, r2b, r2c, r2g, r3h, r3p, r3g, r4h, r4p, r4g, r5h, r5p, r5g, r6h, r6p, r6g, r7h, r7p, r7g, r8h, r8p, r8g, r9h, r9p, r9g, r10h, r10p, r10g, r11h, r11p, r11g, r12 };
