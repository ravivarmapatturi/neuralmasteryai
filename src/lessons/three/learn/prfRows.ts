/**
 * The card rows of the prompt / RAG / fine-tune story movies, as plain strings (so a script can check that none is longer than 70 characters).
 * Numbers: prfStoryData.ts. First list of each step: the arithmetic on one concrete example. Second list: the general view.
 */
import {
  AX, CH, CH_COS, CH_DOT, CH_NORM, CH_RANK, CTX3, EV, EV_FAIL, EV_IF_BOTH, EV_IF_FACT, EV_IF_FMT, EV_PASS, FT, FT_AMORT, FT_HOURS, FT_LABEL, FT_ONE, FT_TOKENS, FT_TRAIN, GPU, GPU_CAP, GPU_MONTH, INDEX_M,
  K3, LAT, PATHS, PRICE, Q3, Q3_NORM, RAG_IN3, REL, RK, SH6, TOK, UPD, UPD_FT_COST, UPD_FT_H, UPD_FT_LABEL_H, UPD_FT_TRAIN_H, UPD_STALE, V_EX, BE_PF, BE_RB, READ3,
  apiCall, callIn, ci, cheapest, costIn, costOut, f2, f3, latOf, monthly, nt, pc, per1000, recallAt, u5, usd, EXS, EXL, NSS, NSL, M, RAG_PRICE, VOLS, PP, PR, PF, PB, EX, KLIST, KS_, EPS, EPL, RPS, RPL, SH_RES, SH_LIST, CHANCE,
} from './prfStoryData';

const d2 = (x: number) => f2(x, 2);
export const ms = (x: number) => `${ci(x)} ms`;
const vec = (a: number[]) => `(${a.join(', ')})`;

/* ================= 1. diagnose ================= */
export const r1h = [
  `${EV.n} test tickets; the assistant fails ${EV_FAIL} and passes ${EV_PASS}`,
  `failures tagged by hand: ${EV.fact} wrong fact, ${EV.format} wrong format, ${EV.other} other`,
  `fix the facts: ${EV_PASS} + ${EV.fact} = ${EV_IF_FACT} of ${EV.n} pass`,
  `fix the format: ${EV_PASS} + ${EV.format} = ${EV_IF_FMT} of ${EV.n} pass`,
  `fix both: ${EV_PASS} + ${EV.fact} + ${EV.format} = ${EV_IF_BOTH} of ${EV.n} pass`,
  `${EV.other} left: vague questions that neither lever fixes`,
];
export const r1g = [
  'three levers, three kinds of failure',
  'prompt: tell it better (rules, examples); minutes, no training',
  'RAG: hand it the facts at question time; an index to keep',
  'fine-tune: change the weights, for habits and format; weeks',
  'tag the failures first: the biggest tag picks the lever',
  'then price each lever per 1,000 queries, not per demo',
  'all prices, sizes and counts here are assumed, and labelled',
];

/* ================= 2. prompting ================= */
export const r2h = [
  `system ${TOK.sys} + 6 shots × ${TOK.shot} (= ${6 * TOK.shot}) + ticket ${TOK.ticket}`,
  `input = ${TOK.sys} + ${6 * TOK.shot} + ${TOK.ticket} = ${ci(callIn(SH6))} tokens`,
  `input cost = ${ci(callIn(SH6))} × $${PRICE.inp} / 1,000,000 = ${u5(costIn(callIn(SH6)))}`,
  `output cost = ${TOK.answer} × $${PRICE.out} / 1,000,000 = ${u5(costOut(TOK.answer))}`,
  `one call = ${u5(apiCall(callIn(SH6)))}`,
  `1,000 calls = ${usd(apiCall(callIn(SH6)) * 1000)}`,
];
const shotRow = (s: number) => `${s} shots: ${ci(callIn(s))} in, ${usd(apiCall(callIn(s)) * 1000)} per 1,000 calls`;
export const r2g = [
  'tokens = system + shots × 140 + ticket, paid on every call',
  shotRow(0), shotRow(6), shotRow(24), shotRow(96),
  'every shot is re-read and re-paid on every single call',
  'cheapest lever to try, the one whose bill grows with volume',
];

/* ================= 3. RAG retrieval ================= */
const o = CH_RANK;
const cr = (i: number) => `${CH[i].n} ${vec(CH[i].v)}: ${CH_DOT[i]} / (${d2(Q3_NORM)} × ${d2(CH_NORM[i])}) = ${d2(CH_COS[i])}`;
export const r3h = [
  `question ${vec(Q3)} over ${AX.join(', ')}; length ${d2(Q3_NORM)}`,
  `cosine = dot / (|question| × |chunk|)`,
  cr(o[0]), cr(o[1]), cr(o[2]),
  `the other three: ${d2(CH_COS[o[3]])}, ${d2(CH_COS[o[4]])}, ${d2(CH_COS[o[5]])}`,
  `top ${K3} are pasted in: ${K3} × ${TOK.chunk} = ${CTX3} tokens`,
];
export const r3g = [
  'question and chunk are both turned into a vector',
  'cosine = the angle between them; 1 means the same direction',
  'the top k are retrieved; the rest never reach the model',
  'real embeddings have hundreds of numbers; the sum is the same',
  'how such embeddings are trained: the embedding-model lesson',
  'keyword scoring (BM25) is the older, cheaper way to rank',
];

/* ================= 4. recall@k, context, grounding ================= */
export const r4h = [
  `rank of the right chunk for 8 questions: ${REL.join(', ')}`,
  `recall@1 = ${REL.filter((r) => r <= 1).length} / 8 = ${pc(recallAt(1))}`,
  `recall@2 = ${REL.filter((r) => r <= 2).length} / 8 = ${pc(recallAt(2))}; recall@3 = ${REL.filter((r) => r <= 3).length} / 8 = ${pc(recallAt(3), 1)}`,
  `recall@5 = ${REL.filter((r) => r <= 5).length} / 8 = ${pc(recallAt(5))}`,
  `k = 3: ${ci(callIn(SH6))} + ${CTX3} = ${ci(RAG_IN3)} in, ${u5(apiCall(RAG_IN3))} a call`,
  `reader spots it with chance 0.95 − 0.04 × 2 = ${d2(READ3)} (assumed)`,
  `grounded and right: ${f3(recallAt(3))} × ${d2(READ3)} = ${f3(recallAt(3) * READ3)}`,
];
export const r4g = [
  ...RK.map((k) => `k = ${k}: recall ${pc(recallAt(k))}, ${ci(callIn(SH6, k))} in, ${usd(RAG_PRICE(k) * 1000)} per 1,000`),
  'recall is the ceiling: the reader cannot use what is missing',
  'more chunks: more recall, more tokens, more distraction',
  'grounded = the claim can be found in the pasted chunk',
];

/* ================= 5. fine-tuning cost and data ================= */
export const r5h = [
  `${ci(FT.n)} examples × ${FT.tok} tokens × ${FT.epochs} passes = ${ci(FT_TOKENS)} tokens`,
  `${nt(FT_TOKENS / 1e6)}M tokens × $${FT.perM} / 1M = ${usd(FT_TRAIN)} to train`,
  `labelling: ${ci(FT.n)} × ${FT.minPer} min = ${d2(FT_HOURS)} h × $${FT.wage} = ${usd(FT_LABEL, 0)}`,
  `one-time = ${usd(FT_TRAIN, 0)} + ${usd(FT_LABEL, 0)} = ${usd(FT_ONE, 0)}`,
  `over 12 months: ${usd(FT_ONE, 0)} / 12 = ${usd(FT_AMORT)} a month`,
  `serving: $${d2(GPU.hourly)} × ${GPU.hours} h = ${usd(GPU_MONTH, 0)} a month`,
  `it serves ${GPU.qps} a s: ${GPU.qps} × 3,600 × ${GPU.hours} = ${ci(GPU_CAP)} a month`,
];
export const r5g = [
  `style: ${pc(NSS[0].sty.m)} right at ${NSL[0]} examples, ${pc(NSS[2].sty.m)} at ${NSL[2]}, ${pc(NSS[5].sty.m)} at ${NSL[5]}`,
  `facts: ${pc(EXS[0].old.m)} learned at ${EXL[0]} example each, ${pc(EXS[3].old.m)} at ${EXL[3]}, ${pc(EXS[4].old.m)} at ${EXL[4]}`,
  'toy runs: 8 seeded worlds, means (steps 9 and 10)',
  'the bill is mostly people writing examples, not GPU hours',
  'cheap training: LoRA, see the LoRA lesson; answers: SFT lesson',
  'you pay again every time the facts or the format change',
];

/* ================= 6. cost per 1,000 and break-even ================= */
export const r6h = [
  `prompt: ${ci(V_EX)} × ${u5(PP.per)} = ${usd(monthly(PP, V_EX))}`,
  `RAG: ${ci(V_EX)} × ${u5(PR.per)} + $${INDEX_M} = ${usd(monthly(PR, V_EX))}`,
  `fine-tuned: ${usd(GPU_MONTH, 0)} + ${usd(FT_AMORT)} = ${usd(monthly(PF, V_EX))}`,
  `RAG + fine-tuned: ${usd(monthly(PF, V_EX))} + $${INDEX_M} = ${usd(monthly(PB, V_EX))}`,
  `per 1,000: ${PATHS.map((p) => usd(per1000(p, V_EX))).join(', ')}`,
  `break-even: ${usd(PF.fixed)} / ${u5(PP.per)} = ${ci(BE_PF)} a month`,
  `with RAG: ${usd(PB.fixed - PR.fixed)} / ${u5(PR.per)} = ${ci(BE_RB)} a month`,
];
export const r6g = [
  'pay per token: cost grows straight with volume',
  'rent a GPU: cost is flat until the GPU is full',
  ...[VOLS[0], VOLS[2], VOLS[4]].map((v) => `${ci(v)} a month: cheapest is ${cheapest(v).short}, ${usd(monthly(cheapest(v), v), 0)}`),
  `one GPU is full at ${ci(GPU_CAP)} a month (assumed 2 a s)`,
  'every price here is assumed: redo this sum with yours',
];

/* ================= 7. latency ================= */
const lp = latOf(PP), lr = latOf(PR);
export const r7h = [
  `wait for the service: ${ms(lp.over)}`,
  `read ${ci(PP.inTok)} tokens at ${ci(LAT.api.prefill)} a s: ${ms(lp.read)}`,
  `first word: ${ci(lp.over)} + ${ci(lp.read)} = ${ms(lp.first)}`,
  `write ${TOK.answer} tokens × ${LAT.api.dec} ms = ${ms(lp.write)}`,
  `total: ${ci(lp.first)} + ${ci(lp.write)} = ${ms(lp.total)}`,
  `RAG: + ${LAT.retr} ms search, ${ci(lr.read)} ms reading: ${ms(lr.total)}`,
];
export const r7g = [
  ...PATHS.map((p) => `${p.short}: first word ${ms(latOf(p).first)}, total ${ms(latOf(p).total)}`),
  'writing the answer is most of the wait; it is token by token',
  'small model: faster per token (8 ms against 20, assumed)',
  'measure real latency at p95 on your own traffic (serving lesson)',
];

/* ================= 8. freshness ================= */
export const r8h = [
  `rule changes: refund window ${UPD.old} → ${UPD.now} days, on a Tuesday`,
  `prompt: edit one line, ${d2(UPD.promptEditH)} h, no training`,
  `RAG: re-embed one chunk (${TOK.chunk} tokens), ${d2(UPD.reindexH)} h, near $0`,
  `fine-tune: write ${UPD.newEx} examples ${d2(UPD_FT_LABEL_H)} h + train ${UPD_FT_TRAIN_H} h + deploy ${UPD.deployH} h = ${d2(UPD_FT_H)} h`,
  `cost: ${UPD.newEx} × ${FT.minPer} min × $${FT.wage}/h + ${usd(FT_TRAIN, 0)} = ${usd(UPD_FT_COST, 0)}`,
  `retrain weekly, ${UPD.daysLeft} stale days: ${UPD.daysLeft} × ${UPD.perDay} × ${nt(UPD.share)} = ${ci(UPD_STALE)} wrong`,
];
export const r8g = [
  'RAG: change the document, the next answer changes',
  'prompt: change the text; only what fits can be told',
  'fine-tune: change the data, train again, redeploy',
  'a fine-tuned model keeps answering with the old rule until then',
  'facts that change weekly belong in the index, not the weights',
  'habits that rarely change belong in the weights, not the index',
];

type O = { m: number; sd: number };
const p0 = (o: O) => pc(o.m);
const pm = (o: O) => `${pc(o.m)} ±${f2(o.sd * 100, 0)}`;
const yn = (b: boolean) => (b ? 'right' : 'wrong');

/* ================= 9. the toy: knowledge task ================= */
const eo = EX.old, eu = EX.upd;
export const r9h = [
  `fact ${eo.f}: its own chunk scores ${d2(eo.top[0].s)} (rank ${eo.rank}); next ${d2(eo.top[1].s)}, ${d2(eo.top[2].s)}`,
  `chunk values in the top ${K3}: ${eo.top.map((t) => t.v).join(', ')}; the current value is ${eo.now}`,
  `RAG: the reader finds fact ${eo.f}'s chunk and answers ${eo.now}: ${yn(eo.top.some((t) => t.i === eo.f))}`,
  `untouched network guesses ${eo.base}: ${yn(eo.base === eo.now)} (chance 1 in 6)`,
  `fine-tuned network says ${eo.tuned}: ${yn(eo.tuned === eo.now)}, it saw this fact`,
  `changed fact ${eu.f}: trained as ${eu.old}, now ${eu.now}; tuned says ${eu.tuned}`,
  `so on changed facts the tuned network is wrong by design`,
];
export const r9g = [
  'right answers on 48 facts, mean of 8 worlds ± spread:',
  `prompt ${pm(M.kP)} (chance is ${pc(CHANCE, 1)})`,
  `RAG (k = ${K3}) ${pm(M.kR)}`,
  `fine-tune ${pm(M.kF)}: old facts ${p0(M.kFo)}, changed ${p0(M.kFu)}`,
  `RAG + fine-tune ${pm(M.kB)}: changed facts ${p0(M.kBu)}`,
  `RAG + FT beats RAG by ${f2((M.kB.m - M.kR.m) * 100, 1)} points: inside the spread`,
  'the fine-tune is capacity-limited: 48 facts, a small network',
];

/* ================= 10. the toy: style task ================= */
const st = EX.style, near = st.d.indexOf(Math.min(...st.d));
export const r10h = [
  `3 shots in the prompt carry labels ${st.labels.join(', ')}`,
  `squared distances to the new ticket: ${st.d.map((v) => f2(v, 1)).join(', ')}`,
  `nearest is shot ${near + 1}, so the prompt answers its label ${st.answer}`,
  `true label ${st.truth}: ${yn(st.answer === st.truth)}`,
  `fine-tuned network says ${st.tuned}: ${yn(st.tuned === st.truth)}`,
  `one ticket proves little; 300 tickets in 8 worlds:`,
  `3 shots ${p0(SH_RES[1])}; fine-tuned (400 examples) ${p0(M.sF)}`,
];
const si = (n: number) => SH_LIST.indexOf(n);
export const r10g = [
  `prompt: 0 shots ${p0(SH_RES[si(0)])}, 6 ${p0(SH_RES[si(6)])}, 24 ${p0(SH_RES[si(24)])}, 96 ${p0(SH_RES[si(96)])}`,
  `fine-tune: ${NSL[0]} examples ${p0(NSS[0].sty)}, ${NSL[2]} ${p0(NSS[2].sty)}, ${NSL[4]} ${p0(NSS[4].sty)}, ${NSL[5]} ${p0(NSS[5].sty)}`,
  `${NSL[2]} examples: ${p0(NSS[2].sty)}; 48 shots: ${p0(SH_RES[si(48)])}`,
  'few examples: prompt and fine-tune are close; more data favours tuning',
  `but more style data keeps fewer facts: ${p0(NSS[0].old)} → ${p0(NSS[5].old)}`,
  'the "prompt" here is a nearest-example rule, a weaker learner',
];

/* ================= 11. both at once ================= */
const both = [['prompt', M.kP, M.sP, M.bP], ['RAG', M.kR, M.sR, M.bR], ['fine-tune', M.kF, M.sF, M.bF], ['RAG + FT', M.kB, M.sB, M.bB]] as const;
export const r11h = [
  'a good answer needs the right fact and the right format',
  ...both.map(([n, k, sy, b]) => `${n}: ${f3(k.m)} × ${f3(sy.m)} = ${f3(b.m)}`),
  'the product assumes the two needs are independent',
  `RAG + FT is ${f2(M.bB.m / M.bR.m, 1)} times RAG alone, ${f2(M.bB.m / M.bF.m, 1)} times fine-tune alone`,
];
export const r11g = [
  ...PATHS.map((p, i) => `${p.short}: ${pc(both[i][3].m)} both, ${usd(per1000(p, V_EX))} per 1,000, ${ms(latOf(p).total)}`),
  'cost at 500,000 a month; latency per answer (assumed speeds)',
  'RAG + FT wins here on quality and latency, loses on setup',
  'its gain over RAG comes from style, not facts',
];

/* ================= 12. failure modes ================= */
const k3 = KS_[KLIST.indexOf(K3)];
const n1000 = (x: number) => Math.round(x * 1000);
const miss = n1000(1 - k3.recall.m), cw = n1000(k3.cw.m), fb = n1000(k3.fb.m);
export const r12h = [
  `k = ${K3}: the right chunk is in the top ${K3} for ${n1000(k3.recall.m)} of 1,000 questions`,
  `miss: 1,000 − ${n1000(k3.recall.m)} = ${miss} questions`,
  `the top chunk looks sure: ${cw} confidently wrong answers`,
  `the top chunk is weak: ${fb} fall back to the network's guess`,
  `the other ${miss - cw - fb} are right by luck`,
  'a confident wrong answer looks grounded and is not',
];
export const r12f = [
  `general task before fine-tuning: ${p0(M.gBase)} right`,
  `after tuning on facts and style: ${p0(M.gFt)}`,
  `lost ${f2((M.gBase.m - M.gFt.m) * 100, 1)} points; chance is ${pc(CHANCE, 1)}`,
  `with 1,000 general examples mixed in: ${p0(M.gRp)}`,
  `price of the mix: style ${p0(M.sF)} → ${p0(M.sRp)}, facts ${p0(M.kFo)} → ${p0(M.kRp)}`,
  'forgetting is the cost of changing every weight',
];
export const r12g = [
  ...EPL.map((e, i) => `${e} passes: general ${p0(EPS[i].g)}; with a mix ${p0(EPS[i].gr)}`),
  `mix of ${RPL[1]} examples: ${p0(RPS[1].g)}; of ${RPL[2]}: ${p0(RPS[2].g)}`,
  'more passes do not bring it back: the damage is early',
  'adapters (LoRA) change fewer numbers; its lesson measures that',
  'RAG leaves the weights alone, so nothing here is forgotten',
];

/* ================= 13. the decision ================= */
export const r13h = [
  `${EV.fact} wrong facts, and rules change weekly: put them in an index`,
  `${EV.format} wrong formats: 6 shots reach only ${p0(M.sP)} of style in the toy`,
  `volume ${ci(V_EX)} > break-even ${ci(BE_PF)}: rent beats tokens`,
  `latency: ${ms(latOf(PB).total)} against ${ms(latOf(PR).total)} for RAG with a big model`,
  `choose RAG + a fine-tuned small model: ${usd(monthly(PB, V_EX), 0)} a month`,
  `against ${usd(monthly(PR, V_EX), 0)} for RAG with shots, ${usd(monthly(PP, V_EX), 0)} for prompting`,
];
export const r13g = [
  'wrong facts, changing or private: retrieval',
  'wrong format or habit: prompt first, then fine-tune',
  'still short, or past break-even volume: fine-tune a small model',
  'both needs: RAG for the facts, fine-tune for the habit',
  'check each choice against the failure tags, not a belief',
  'recheck when volume, prices or the rules change',
];
