import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { DiagMovie, PromptMovie, RecallMovie, RetrieveMovie } from '../three/learn/PrfMoviesA';
import { CostMovie, FreshMovie, FtMovie, LatMovie } from '../three/learn/PrfMoviesB';
import { BothMovie, DecideMovie, FailMovie, KnowMovie, StyleMovie } from '../three/learn/PrfMoviesC';
import {
  AX, BE_PF, BE_RB, CH, CH_COS, CH_DOT, CH_RANK, CTX3, EV, EV_FAIL, EV_IF_BOTH, EV_IF_FACT, EV_IF_FMT, EV_PASS, FT, FT_AMORT, FT_HOURS, FT_LABEL, FT_ONE, FT_TOKENS, FT_TRAIN, GPU, GPU_CAP, GPU_MONTH, INDEX_M, K3, PATHS, PP, PR, PF, PB,
  LAT, PRICE, Q3, Q3_NORM, RAG_IN3, READ3, REL, SH6, TOK, UPD, UPD_FT_COST, UPD_FT_H, UPD_STALE, V_EX, VOLS,
  CHANCE, EPL, EPS, EX, KLIST, KS_, M, NSL, NSS, RPL, SEEDS, SH_LIST, SH_RES, NF, NUPD,
  apiCall, callIn, cheapest, ci, costIn, costOut, f2, f3, latOf, monthly, per1000, pc, recallAt, u5, usd,
} from '../three/learn/prfStoryData';

const FLOW = ['Diagnose', 'Prompting', 'Retrieval', 'Recall@k', 'Fine-tune cost', 'Break-even', 'Latency', 'Freshness', 'Knowledge', 'Style', 'Together', 'Failure modes', 'Decide'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Prompt, RAG or fine-tune flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const LL = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/lessons/${to}`}>{children}</a>;
const d2 = (x: number) => f2(x, 2);

const STEPS: LessonStep[] = [
  {
    title: 'Which kind of failure is it?',
    body: (
      <>
        <p className="lsn-definition"><b>Error analysis</b> means reading the answers a system got wrong and tagging each one with the reason, before choosing how to fix anything. Prompting, RAG and fine-tuning are three levers, and each one fixes a different reason.</p>
        <p><b>In plain words:</b> do not ask which method is best; ask what went wrong, and pick the cheapest lever that touches that.</p>
        <p>{`Our running case is a made-up support assistant that answers customer tickets. We test it on ${EV.n} tickets and it fails ${EV_FAIL}, so ${EV_PASS} pass. Reading the ${EV_FAIL} failures we tag ${EV.fact} as a wrong fact (it quoted a refund window that is not ours), ${EV.format} as a wrong format (a reply in the wrong template), and ${EV.other} as something else (a question too vague to answer). Now the arithmetic of what each lever could buy: if a lever fixed every wrong fact, ${EV_PASS} + ${EV.fact} = ${EV_IF_FACT} of ${EV.n} would pass; fixing every wrong format gives ${EV_PASS} + ${EV.format} = ${EV_IF_FMT}; fixing both gives ${EV_IF_BOTH}. The ${EV.other} left over are no lever's job. Every count in this lesson is made up and labelled as assumed; what carries over is the method.`}</p>
        <p>{`The second scene draws the pairing: a wrong fact points at retrieval, a wrong format points at a better prompt first and fine-tuning if that is not enough, a vague question needs the question rewritten. The next seven steps put a price, a delay and an update time on each lever; steps 9 to 12 then run a seeded toy to see how they behave together, and step 13 turns it all into a decision tree. How the prompt side works in detail is in `}<L to="llms-genai/prompt-engineering">Prompt Engineering</L>{'; the full chapter this lesson accompanies is '}<L to="training-fine-tuning/prompt-rag-or-fine-tune">Prompting, RAG or Fine-tuning? Choosing</L>.</p>
      </>
    ),
    stage: at(0, <DiagMovie />),
    takeaway: `${EV_FAIL} failures: ${EV.fact} facts (to ${EV_IF_FACT}), ${EV.format} formats (to ${EV_IF_FMT}), both to ${EV_IF_BOTH} of ${EV.n}.`,
  },
  {
    title: 'Prompting: what one call costs',
    body: (
      <>
        <p className="lsn-definition">A <b>prompt</b> is everything the model reads before it answers: instructions, worked examples (<b>shots</b>) and the ticket itself. You pay for those tokens on every call.</p>
        <p><b>In plain words:</b> the examples are not remembered between calls, so they are re-sent and re-billed every single time.</p>
        <p>{`Take one call. We assume (made up) a system prompt of ${TOK.sys} tokens, six worked examples of ${TOK.shot} tokens each, a ticket of ${TOK.ticket} tokens and an answer of ${TOK.answer} tokens, on a hosted model that charges $${PRICE.inp} per million tokens read and $${PRICE.out} per million written. Input is ${TOK.sys} + ${6 * TOK.shot} + ${TOK.ticket} = ${ci(callIn(SH6))} tokens, which costs ${ci(callIn(SH6))} × 3 / 1,000,000 = ${u5(costIn(callIn(SH6)))}. The answer costs ${TOK.answer} × 12 / 1,000,000 = ${u5(costOut(TOK.answer))}. One call is ${u5(apiCall(callIn(SH6)))}, so a thousand calls cost ${usd(apiCall(callIn(SH6)) * 1000)}.`}</p>
        <p>{`The second scene changes only the number of shots. With none, 1,000 calls cost ${usd(apiCall(callIn(0)) * 1000)}; with 96 they cost ${usd(apiCall(callIn(96)) * 1000)}. Examples are the cheapest thing to try (minutes, no training) and are what teaches a format, but the bill grows with every one you add and with every call you make. Step 10 measures how much a shot actually buys. Keeping a prompt compact is the same job as keeping a context small; `}<LL to="lc-evaluation-and-serving">the serving lesson</LL>{' shows how to measure what a call really costs.'}</p>
      </>
    ),
    stage: at(1, <PromptMovie />),
    takeaway: `${ci(callIn(SH6))} tokens in, ${TOK.answer} out: ${u5(apiCall(callIn(SH6)))} a call, ${usd(apiCall(callIn(SH6)) * 1000)} per 1,000.`,
  },
  {
    title: 'RAG: finding the right chunks',
    body: (
      <>
        <p className="lsn-definition"><b>Retrieval-augmented generation (RAG)</b> looks the facts up at question time: the question and every document chunk are turned into vectors, the chunks closest to the question are pasted into the prompt, and the model answers from them.</p>
        <p><b>In plain words:</b> instead of hoping the model remembers your policy, hand it the right page just before it answers.</p>
        <p>{`To see how "closest" is computed, shrink the vectors to three numbers, one per topic (${AX.join(', ')}); the scores are made up. The question "my parcel is late, can I get money back?" is ${'('}${Q3.join(', ')}${')'}, with length √8 = ${d2(Q3_NORM)}. The cosine of two vectors is their dot product divided by the product of their lengths. The chunk "${CH[CH_RANK[0]].n}" has dot product ${CH_DOT[CH_RANK[0]]} and cosine ${d2(CH_COS[CH_RANK[0]])}; "${CH[CH_RANK[1]].n}" scores ${d2(CH_COS[CH_RANK[1]])}; "${CH[CH_RANK[2]].n}" ${d2(CH_COS[CH_RANK[2]])}. The other three score ${d2(CH_COS[CH_RANK[3]])}, ${d2(CH_COS[CH_RANK[4]])} and ${d2(CH_COS[CH_RANK[5]])}. The top ${K3} are pasted in, ${K3} × ${TOK.chunk} = ${CTX3} extra tokens.`}</p>
        <p>{'The picture draws the billing and shipping parts as arrows from the origin: the question and the best chunk point almost the same way. Real embeddings have hundreds of numbers instead of three and are learned, not typed (see '}<LL to="lc-training-embedding-models">training embedding models</LL>{'), but the ranking sum is the same. An older way to rank is by shared words, covered in '}<LL to="lc-bm25">BM25</LL>{'; the full retrieval chapter is '}<L to="llms-genai/rag">RAG</L>.</p>
      </>
    ),
    stage: at(2, <RetrieveMovie />),
    takeaway: `Cosine = dot / (|q| × |c|): best chunk ${d2(CH_COS[CH_RANK[0]])}, then ${d2(CH_COS[CH_RANK[1]])}, ${d2(CH_COS[CH_RANK[2]])}; top ${K3} add ${CTX3} tokens.`,
  },
  {
    title: 'Recall@k, context tokens and grounding',
    body: (
      <>
        <p className="lsn-definition"><b>Recall@k</b> is the share of questions whose right chunk is among the k retrieved. It is the ceiling of RAG: the model cannot use a chunk it was not given.</p>
        <p><b>In plain words:</b> before judging the answer, ask whether the page that holds it even reached the model.</p>
        <p>{`A test of eight questions (made up) records the rank the right chunk got: ${REL.join(', ')}. With k = 1 only the four rank-1 questions succeed, 4 / 8 = ${pc(recallAt(1))}; with k = 2, 6 / 8 = ${pc(recallAt(2))}; with k = 3, 7 / 8 = ${pc(recallAt(3), 1)}; with k = 5 all eight, ${pc(recallAt(5))}. Taking k = 3 adds ${CTX3} tokens, so a call reads ${callIn(SH6)} + ${CTX3} = ${ci(RAG_IN3)} and costs ${u5(apiCall(RAG_IN3))}.`}</p>
        <p>{`Having the chunk is not the same as using it. A grounded answer is one whose claim can be found in the pasted chunk. We will assume (this is an assumption, not a measurement) that the reader spots the right chunk among k with chance 0.95 − 0.04 × (k − 1), so ${d2(READ3)} at k = 3, and that more chunks distract it a little. Then about ${f3(recallAt(3))} × ${d2(READ3)} = ${f3(recallAt(3) * READ3)} of the answers are both right and grounded. Larger k raises recall, tokens and distraction together, which is why there is a best k and not "as many as fit".`}</p>
      </>
    ),
    stage: at(3, <RecallMovie />),
    takeaway: `Ranks ${REL.join(', ')}: recall@1 ${pc(recallAt(1))}, @3 ${pc(recallAt(3), 1)}, @5 ${pc(recallAt(5))}; k = 3 costs ${CTX3} tokens.`,
  },
  {
    title: 'Fine-tuning: what it costs and how much data it needs',
    body: (
      <>
        <p className="lsn-definition"><b>Fine-tuning</b> continues training the model on your own examples so the change is in its weights and the prompt can be short. How the weights are trained is in <LL to="lc-supervised-fine-tuning">supervised fine-tuning</LL>, and the cheap way to do it is in <LL to="lc-lora-and-peft">LoRA and PEFT</LL>; here we only price it.</p>
        <p><b>In plain words:</b> prompting pays a little on every call, fine-tuning pays a lot once, and then a different bill to keep running.</p>
        <p>{`Assume (made up) ${ci(FT.n)} labelled examples of ${FT.tok} tokens, trained for ${FT.epochs} passes: ${ci(FT.n)} × ${FT.tok} × ${FT.epochs} = ${ci(FT_TOKENS)} tokens. At $${FT.perM} per million that is ${usd(FT_TRAIN)}. Writing the examples is the real expense: ${ci(FT.n)} × ${FT.minPer} minutes = ${d2(FT_HOURS)} hours, at $${FT.wage} an hour ${usd(FT_LABEL, 0)}. The one-time cost is ${usd(FT_ONE, 0)}; spread over 12 months it is ${usd(FT_AMORT)} a month. Serving a small model means renting a GPU: $${d2(GPU.hourly)} × ${GPU.hours} hours = ${usd(GPU_MONTH, 0)} a month, which at an assumed ${GPU.qps} queries a second serves ${GPU.qps} × 3,600 × ${GPU.hours} = ${ci(GPU_CAP)} queries a month.`}</p>
        <p>{'The second scene is from the seeded toy of steps 9 and 10 (8 worlds, means): how well the fine-tuned model does as its training set grows. Style is a rule that a few hundred examples pin down; memorising 48 separate facts needs examples of each fact. The toy numbers are not a forecast for a real model, only the shape: more data helps, with diminishing returns, and you pay for it in people.'}</p>
      </>
    ),
    stage: at(4, <FtMovie />),
    takeaway: `${ci(FT_TOKENS)} tokens = ${usd(FT_TRAIN)} to train, ${usd(FT_LABEL, 0)} to label; ${usd(GPU_MONTH, 0)} a month to serve.`,
  },
  {
    title: 'Cost per 1,000 queries and the break-even volume',
    body: (
      <>
        <p className="lsn-definition"><b>Break-even volume</b> is the number of queries a month at which a fixed monthly cost (rent) becomes cheaper than a cost that grows with every query (tokens).</p>
        <p><b>In plain words:</b> a bus pass beats single tickets only if you ride enough; the question is how many rides.</p>
        <p>{`Four paths, every price assumed. Prompt with 6 shots: ${u5(PP.per)} a call and nothing fixed. RAG with 6 shots and 3 chunks: ${u5(PR.per)} a call plus $${INDEX_M} a month for the index. A fine-tuned small model: no per-call token bill, a fixed ${usd(GPU_MONTH, 0)} + ${usd(FT_AMORT)} = ${usd(PF.fixed)}. RAG plus fine-tuning: ${usd(PF.fixed)} + $${INDEX_M} = ${usd(PB.fixed)}. At ${ci(V_EX)} queries a month the bills are ${usd(monthly(PP, V_EX), 0)}, ${usd(monthly(PR, V_EX), 0)}, ${usd(monthly(PF, V_EX))} and ${usd(monthly(PB, V_EX))}, which is ${PATHS.map((p) => usd(per1000(p, V_EX))).join(', ')} per 1,000. The break-even of prompting against fine-tuning is the fixed ${usd(PF.fixed)} divided by the ${u5(PP.per)} saved per call: ${ci(BE_PF)} queries a month. For RAG against RAG plus fine-tuning it is ${ci(BE_RB)}.`}</p>
        <p>{`The picture is the same sum as lines: the token-priced paths start low and climb, the rented paths start high and stay flat. At ${ci(VOLS[0])} queries a month the cheapest is ${cheapest(VOLS[0]).short}; at ${ci(VOLS[2])} it is ${cheapest(VOLS[2]).short}; at ${ci(VOLS[4])} it is ${cheapest(VOLS[4]).short}. Both the crossing point and the capacity limit (one GPU is full at ${ci(GPU_CAP)}) depend on prices you have not checked. Treat the output as the method, then redo it with your own quotes.`}</p>
      </>
    ),
    stage: at(5, <CostMovie />),
    takeaway: `At ${ci(V_EX)} a month: ${PATHS.map((p) => `${p.short} ${usd(monthly(p, V_EX), 0)}`).join(', ')}. Prompt vs fine-tune break-even ${ci(BE_PF)}.`,
  },
  {
    title: 'The latency budget',
    body: (
      <>
        <p className="lsn-definition">A <b>latency budget</b> adds up where the time of one answer goes: waiting for the service, searching, reading the prompt, then writing the answer one token at a time.</p>
        <p><b>In plain words:</b> a longer prompt makes the model read longer; a bigger model writes slower; retrieval adds a stop on the way.</p>
        <p>{`Prompted call, with assumed speeds for a large hosted model: ${LAT.api.over} ms wait, reading at ${ci(LAT.api.prefill)} tokens a second, writing at ${LAT.api.dec} ms a token. Reading ${ci(PP.inTok)} tokens takes ${ci(latOf(PP).read)} ms, so the first word appears after ${LAT.api.over} + ${ci(latOf(PP).read)} = ${ci(latOf(PP).first)} ms. Writing ${TOK.answer} tokens takes ${TOK.answer} × ${LAT.api.dec} = ${ci(latOf(PP).write)} ms. Total ${ci(latOf(PP).total)} ms. RAG adds a ${LAT.retr} ms search and ${CTX3} more tokens to read, ${ci(latOf(PR).total)} ms in all.`}</p>
        <p>{`The four paths side by side show where fine-tuning helps: the prompt is short (${ci(PF.inTok)} tokens, no examples) and the small model writes at an assumed 8 ms a token, so ${ci(latOf(PF).total)} ms in all, with RAG added ${ci(latOf(PB).total)} ms. Writing the answer is most of the wait in every path, so the biggest levers are a shorter answer and a faster model, not a shorter prompt alone. These speeds are assumptions; in practice measure the 95th-percentile latency on your own traffic, as the serving lesson explains: `}<LL to="lc-evaluation-and-serving">evaluation and serving</LL>.</p>
      </>
    ),
    stage: at(6, <LatMovie />),
    takeaway: `Total: ${PATHS.map((p) => `${p.short} ${ci(latOf(p).total)} ms`).join(', ')}.`,
  },
  {
    title: 'Freshness: when the facts change',
    body: (
      <>
        <p className="lsn-definition"><b>Freshness</b> is how quickly a changed fact reaches the answers. Each lever stores knowledge somewhere different, so each updates differently.</p>
        <p><b>In plain words:</b> a fact in a prompt or an index is a line you edit; a fact in the weights is something the model has to be taught again.</p>
        <p>{`Say the refund window changes from ${UPD.old} to ${UPD.now} days on a Tuesday. Prompt: edit one line, about ${UPD.promptEditH} hours. RAG: re-embed the one changed chunk (${TOK.chunk} tokens, close to free), index refresh about ${UPD.reindexH} hours. Fine-tuning: write ${UPD.newEx} new examples (${d2((UPD.newEx * FT.minPer) / 60)} hours), train (1 hour), evaluate and deploy (${UPD.deployH} hours), so ${d2(UPD_FT_H)} hours and ${UPD.newEx} × ${FT.minPer} minutes × $${FT.wage} an hour + ${usd(FT_TRAIN, 0)} = ${usd(UPD_FT_COST, 0)}. And until it is retrained the old model keeps quoting the old rule: with 200 queries a day, 6% on that rule and 4 days to the next weekly retrain, that is 4 × 200 × 0.06 = ${ci(UPD_STALE)} wrong answers.`}</p>
        <p>{`The second scene is the toy of step 9 on the 12 facts that changed after the fine-tune data was written. A prompt has no way to know them; a fine-tuned model learned the old values; RAG reads the current value from the index. Put what changes weekly in the index and what rarely changes (tone, format, house style) in the weights. The retrieval chapter has more on keeping an index current: `}<L to="llms-genai/rag">RAG</L>.</p>
      </>
    ),
    stage: at(7, <FreshMovie />),
    takeaway: `Update time: prompt ${UPD.promptEditH} h, RAG ${UPD.reindexH} h, fine-tune ${d2(UPD_FT_H)} h; ${ci(UPD_STALE)} stale answers while waiting.`,
  },
  {
    title: 'The toy, part one: a knowledge task',
    body: (
      <>
        <p className="lsn-definition">A <b>seeded toy experiment</b> runs the same small world many times with different random seeds and reports the mean and the spread, so one lucky run cannot pass for a result.</p>
        <p><b>In plain words:</b> we build a tiny assistant we can actually train, then try each lever on it and count.</p>
        <p>{`The world: ${NF} facts, each with a made-up key vector and one of 6 values; a small neural network pretrained on a general task; and questions that are a fact's key plus noise. ${NUPD} facts changed value after the fine-tuning data was written. Prompting leaves the network as it is. RAG retrieves with a real cosine ranking, then a reader that is an assumption, not a measurement: it spots the right chunk among k with chance 0.95 − 0.04 × (k − 1), and if the top chunk is weak (cosine under 0.55) it falls back on the network's own answer. Fine-tuning trains every weight on 8 noisy questions per fact with the old value.`}</p>
        <p>{`Follow one question about fact ${EX.old.f}. Its own chunk is first with cosine ${d2(EX.old.top[0].s)}, only just ahead of ${d2(EX.old.top[1].s)} and ${d2(EX.old.top[2].s)}; the three chunks hold values ${EX.old.top.map((t) => t.v).join(', ')} and the current value is ${EX.old.now}. RAG answers ${EX.old.now}. The untouched network guesses ${EX.old.base}. The tuned network says ${EX.old.tuned}. Over all questions and ${SEEDS} worlds the picture is: prompt ${pc(M.kP.m)} (chance is ${pc(CHANCE, 1)}), RAG ${pc(M.kR.m)}, fine-tune ${pc(M.kF.m)} (${pc(M.kFo.m)} on unchanged facts, ${pc(M.kFu.m)} on changed ones), RAG plus fine-tune ${pc(M.kB.m)}. Two honest remarks. Fine-tuning learns these facts only partly in this small network, so it is a weak way to store them. And RAG plus fine-tune beats RAG by only ${f2((M.kB.m - M.kR.m) * 100, 1)} points, inside the spread of about ${f2(M.kB.sd * 100, 0)}: for facts the index does the work.`}</p>
      </>
    ),
    stage: at(8, <KnowMovie />),
    takeaway: `Facts, ${SEEDS} worlds: prompt ${pc(M.kP.m)}, RAG ${pc(M.kR.m)}, fine-tune ${pc(M.kF.m)} (changed facts ${pc(M.kFu.m)}), both ${pc(M.kB.m)}.`,
  },
  {
    title: 'The toy, part two: a style task',
    body: (
      <>
        <p className="lsn-definition">A <b>style (or format) task</b> is one where the right answer follows a rule the model must apply to new inputs, not a fact it must remember.</p>
        <p><b>In plain words:</b> not "what is our refund window" but "which of six reply templates fits this ticket".</p>
        <p>{`In the toy a hidden rule maps a ticket's 12 numbers to one of 6 templates, with 8% of the training labels flipped. With the prompt, the model sees worked examples and answers with the label of the nearest one (an assumed, simple stand-in for in-context learning). Take 3 shots with labels ${EX.style.labels.join(', ')}. Their squared distances to the new ticket are ${EX.style.d.map((v) => f2(v, 1)).join(', ')}, so the first is nearest and the prompt answers ${EX.style.answer}. The true label is ${EX.style.truth}, so it is wrong. The fine-tuned network says ${EX.style.tuned}: also wrong. One ticket proves nothing; over 300 tickets in ${SEEDS} worlds, 3 shots are right ${pc(SH_RES[1].m)} of the time and the network fine-tuned on 400 examples ${pc(M.sF.m)}.`}</p>
        <p>{`The second scene sweeps the number of examples. Prompt: ${SH_LIST.map((n, i) => `${n} shots ${pc(SH_RES[i].m)}`).join(', ')}. Fine-tune: ${NSL.map((n, i) => `${n} examples ${pc(NSS[i].sty.m)}`).join(', ')}. With very few examples the prompt is as good or better; by about ${NSL[2]} examples the tuned network equals 48 shots (${pc(NSS[2].sty.m)} against ${pc(SH_RES[5].m)}) and it keeps climbing, with no token bill per call. Note what does not show: no method here reaches the rule's ceiling, and a trained network learns the rule from 400 examples while sharing its capacity with the facts, so adding style examples slowly costs facts (${pc(NSS[0].old.m)} to ${pc(NSS[5].old.m)}). The prompt is a weak learner by construction, so the gap to a real language model's few-shot behaviour may be smaller.`}</p>
      </>
    ),
    stage: at(9, <StyleMovie />),
    takeaway: `Style: 6 shots ${pc(SH_RES[2].m)}, 96 shots ${pc(SH_RES[6].m)}; fine-tuned ${pc(NSS[2].sty.m)} at ${NSL[2]} examples, ${pc(M.sF.m)} at ${NSL[4]}.`,
  },
  {
    title: 'Both needs at once',
    body: (
      <>
        <p className="lsn-definition">A real ticket needs <b>both</b> the right fact and the right format, so the share of fully good answers is the product of the two shares, if the needs are independent.</p>
        <p><b>In plain words:</b> a correct fact in the wrong template still fails, and so does a perfect template around a wrong fact.</p>
        <p>{`Multiply what steps 9 and 10 measured. Prompt: ${f3(M.kP.m)} × ${f3(M.sP.m)} = ${f3(M.bP.m)}. RAG with 6 shots: ${f3(M.kR.m)} × ${f3(M.sR.m)} = ${f3(M.bR.m)}. Fine-tune alone: ${f3(M.kF.m)} × ${f3(M.sF.m)} = ${f3(M.bF.m)}. RAG with a fine-tuned model: ${f3(M.kB.m)} × ${f3(M.sF.m)} = ${f3(M.bB.m)}. Independence is an assumption we made to keep the sum honest. Each single lever leaves one factor low: the prompt has neither, RAG fixes the facts but not the format, fine-tuning improves the format but cannot hold facts. Only the combination gets both, at ${f2(M.bB.m / M.bR.m, 1)} times RAG alone.`}</p>
        <p>{`The scoreboard adds what steps 6 and 7 priced. At ${ci(V_EX)} queries a month RAG plus the fine-tuned small model has the best quality, ${usd(per1000(PATHS[3], V_EX))} per 1,000 queries and ${ci(latOf(PATHS[3]).total)} ms an answer, against ${usd(per1000(PATHS[1], V_EX))} and ${ci(latOf(PATHS[1]).total)} ms for RAG on a large hosted model. What it costs is setup: ${usd(FT_ONE, 0)} to build the tuning set and train, a GPU to run, an index to keep. Where the volume is low, none of that pays back (step 6).`}</p>
      </>
    ),
    stage: at(10, <BothMovie />),
    takeaway: `Fact × format: prompt ${pc(M.bP.m)}, RAG ${pc(M.bR.m)}, fine-tune ${pc(M.bF.m)}, RAG + fine-tune ${pc(M.bB.m)}.`,
  },
  {
    title: 'How each lever fails',
    body: (
      <>
        <p className="lsn-definition">Each lever has its own characteristic failure: <b>a retrieval miss</b> (the right chunk is not retrieved), <b>a confident wrong answer</b> (the model trusts a wrong chunk or invents one) and <b>forgetting</b> (fine-tuning damages what the model could already do).</p>
        <p><b>In plain words:</b> know how it breaks before you ship it.</p>
        <p>{`Retrieval first, on 1,000 questions at k = ${K3}. The right chunk is in the top ${K3} for ${Math.round(KS_[KLIST.indexOf(K3)].recall.m * 1000)}; ${1000 - Math.round(KS_[KLIST.indexOf(K3)].recall.m * 1000)} miss. In ${Math.round(KS_[KLIST.indexOf(K3)].cw.m * 1000)} of those the top chunk still looks sure of itself and the reader answers from the wrong chunk: a grounded-looking mistake, the closest this toy gets to hallucination. In ${Math.round(KS_[KLIST.indexOf(K3)].fb.m * 1000)} the top chunk is weak and the reader falls back on the network's own guess. A bigger k raises recall (${KLIST.map((k, i) => `${pc(KS_[i].recall.m)} at ${k}`).join(', ')}) but the right answers stop growing and dip at the end (${KLIST.map((k, i) => `${pc(KS_[i].ra.m)} at ${k}`).join(', ')}), because of the assumed distraction.`}</p>
        <p>{`Forgetting second. The same network scored ${pc(M.gBase.m)} on its general task before. After the fine-tuning of steps 9 and 10 it scores ${pc(M.gFt.m)}, a loss of ${f2((M.gBase.m - M.gFt.m) * 100, 1)} points, near chance. That is much harsher than in a real model and comes from a tiny network sharing every weight; treat the size of the drop as a toy effect and the existence of it as the lesson. Mixing 1,000 general examples into the tuning data brings it back to ${pc(M.gRp.m)}, at a price: style falls from ${pc(M.sF.m)} to ${pc(M.sRp.m)}. More passes do not repair it (${EPL.map((e, i) => `${e} passes ${pc(EPS[i].g.m)}`).join(', ')}). RAG never touches the weights, so it forgets nothing; that is one more reason to keep facts out of them. Adapters change far fewer numbers and are measured against forgetting in `}<LL to="lc-lora-and-peft">the LoRA lesson</LL>.</p>
      </>
    ),
    stage: at(11, <FailMovie />),
    takeaway: `k = ${K3}: ${Math.round(KS_[KLIST.indexOf(K3)].cw.m * 1000)} of 1,000 confidently wrong. Forgetting: ${pc(M.gBase.m)} → ${pc(M.gFt.m)}, ${pc(M.gRp.m)} with a mix of ${RPL[2]}.`,
  },
  {
    title: 'Deciding, and a check',
    body: (
      <>
        <p>{`Back to the ${EV.n} test tickets. ${EV.fact} wrong facts, and the rules change weekly: those go in an index, because an index updates in ${UPD.reindexH} hours and a fine-tune in ${d2(UPD_FT_H)}. ${EV.format} wrong formats: six shots reach only ${pc(M.sP.m)} of style in the toy, so teaching the habit by prompt is not enough. Volume is ${ci(V_EX)} queries a month, past the break-even of ${ci(BE_PF)}, and the fine-tuned small model also answers faster (${ci(latOf(PATHS[3]).total)} ms against ${ci(latOf(PATHS[1]).total)}). The tree ends at RAG with a fine-tuned small model, ${usd(monthly(PATHS[3], V_EX), 0)} a month against ${usd(monthly(PATHS[1], V_EX), 0)} for RAG on a large model and ${usd(monthly(PATHS[0], V_EX), 0)} for prompting alone. At ${ci(VOLS[0])} queries a month the same tree ends elsewhere: RAG on the hosted model with no GPU, ${usd(monthly(PR, VOLS[0]), 0)} a month (plain prompting is cheaper at ${usd(monthly(PP, VOLS[0]), 0)} but fixes no wrong fact). That is the decision: not a ranking of methods, but a walk down the failure tags with a price on each branch.`}</p>
        <dl className="lsn-qa"><dt>Do I always try the prompt first?</dt><dd>Yes, because it costs minutes and sets the baseline every other lever must beat. Compare any fine-tune with your best prompt plus retrieval, not with an empty prompt.</dd></dl>
        <dl className="lsn-qa"><dt>When is fine-tuning for facts a good idea?</dt><dd>Rarely. In the toy it held only {pc(M.kFo.m)} of unchanged facts and {pc(M.kFu.m)} of changed ones, while the index held {pc(M.kR.m)}. Use the weights for habits, format and speed.</dd></dl>
        <dl className="lsn-qa"><dt>Does RAG plus fine-tune always beat RAG?</dt><dd>On facts it did not here ({pc(M.kB.m)} against {pc(M.kR.m)}); its advantage was style, {pc(M.sB.m)} against {pc(M.sR.m)}. If your format is already fine, the extra GPU and labelling are not worth it.</dd></dl>
        <dl className="lsn-qa"><dt>How much of this can I trust?</dt><dd>The arithmetic is exact; every price, size and speed is assumed. The toy runs are real training runs over {SEEDS} seeded worlds, but the reader rule, the nearest-example prompt and the independence of fact and format are assumptions, so use them for the shape, then measure your own system with <LL to="lc-evaluation-and-serving">proper evaluation</LL>.</dd></dl>
      </>
    ),
    stage: at(12, <DecideMovie />),
    takeaway: 'Tag the failures, price each lever, pick the cheapest that fixes them, and recheck when volume or rules change.',
  },
];

export default function LcPromptRagOrFineTune({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
