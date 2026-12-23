import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ProbMovie, GradeMovie, BiasMovie, CiMovie } from '../three/learn/EvsMoviesA';
import { PairMovie, DecodeMovie, BoundMovie, KvMovie } from '../three/learn/EvsMoviesB';
import { BatchMovie, PageMovie, SpecMovie, QuantMovie, SheetMovie } from '../three/learn/EvsMoviesC';
import {
  ACC, ANSWER_P, BAT_CT, BAT_ST, BAT_WORK, BIG, BOOT50, COMPOUND, CORPUS, EXPS_SUM, FORMATS, G, JB, JB_ACC, JB_RUN, KV_CTX, KV_TOK, LOSS_PARIS, NUC, N_FOR_1PT, N_FOR_3PT, PAIR1000, PAIR50, PG_BIG, P_SYD, P_T1, P_T05,
  P_T2, Q4_MAX, Q8_MAX, SHARE_SAVED_B, SP_ALPHA, SP_K, SP_SIM, SP_TRACE, TOK_S_1, T_READ, JB_FAIR, PG_POOL, unpairedSe, accCi, c, gb, nz, pairCi, pairDiff, pairSe, pc, specSpeed, specTokens, util,
} from '../three/learn/evsStoryData';

const FLOW = ['Not truth', 'Graders', 'Judge bias', 'One score', 'Pairs', 'One token', 'Memory-bound', 'KV cache', 'Batching', 'Paging', 'Speculation', 'Quantising', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="LLM evaluation and serving flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const sg = (v: number, d = 3) => (v >= 0 ? '+' : '−') + nz(Math.abs(v), d);
const ci50 = pairCi(PAIR50), ci1k = pairCi(PAIR1000);

const STEPS: LessonStep[] = [
  {
    title: 'A likely answer is not a true answer',
    body: (
      <>
        <p className="lsn-definition"><b>LLM evaluation</b> measures how good a language-model application is on fixed test cases, graded by code, by another model or by people. <b>LLM serving</b> is running that model for many users at an acceptable speed and price. The two halves meet in one fact: the model is graded on what it writes, and costs money for every token it writes.</p>
        <p>{`Start with the smallest language model there is, one that only counts. Its whole training text is eight lines about a capital city: ${CORPUS.sydney} say "sydney" and ${CORPUS.canberra} say "canberra". Asked what follows "the capital of australia is", it answers with the share of lines: sydney ${CORPUS.sydney} / 8 = ${nz(P_SYD, 2)}, canberra ${CORPUS.canberra} / 8 = ${nz(1 - P_SYD, 2)}. After "sydney" every line continues the same way, so each later word has chance 1, and the chance of the whole answer is the product of the steps, ${nz(ANSWER_P, 2)}. Nothing in that arithmetic touched an atlas.`}</p>
        <p>A real model is the same idea at scale: it learns which text tends to follow which, from far more text and with a far richer notion of context. What it maximises is the chance of the next word, so a common mistake can beat a rare truth. The chance of a whole answer is the product of its steps, and a long answer has many steps to go wrong:</p>
        <Tex block>{String.raw`P(x_{1:T}) = \prod_{t=1}^{T} P(x_t \mid x_{<t})`}</Tex>
        <p>{`If each word were fine ${pc(0.97, 0)} of the time, a 10-word reply would be clean ${pc(COMPOUND[1].p, 1)} of the time and a 100-word reply only ${pc(COMPOUND[3].p, 1)} (those per-word chances are assumed; the powers are exact). That is why evaluation looks at the finished answer against something outside the model, and why the rest of the lesson has two halves: how far to trust a score, and how to make generation fast enough to afford. The attention machinery that produces the chances is in `}<L to="deep-learning/attention-transformers">attention and transformers</L>{`; the text pipelines that came before it are in `}<L to="nlp/classical-nlp">classical NLP</L>{`.`}</p>
      </>
    ),
    stage: at(0, <ProbMovie />),
    takeaway: `Likely is not true: ${CORPUS.sydney}/8 lines said sydney, so the model says sydney (${nz(ANSWER_P, 2)}).`,
  },
  {
    title: 'Grading one answer: code, a judge, people',
    body: (
      <>
        <p>A test case is a question plus a way to grade the answer. Take "when is the meeting?" with reference answer "Tuesday" and six replies (made up for this page): "Tuesday", "It's on Tuesday", "tuesday.", "Tuesday at 3pm", "Wednesday", "Not Tuesday, Monday". People mark the first four right and the last two wrong.</p>
        <p>{`The cheapest grader is exact match against the reference. It passes only the first reply, ${G.exact} of ${G.n}, and so marks ${G.exactFalseNeg} correct answers wrong: it agrees with the people on ${G.exactAgree} of ${G.n}. Loosen it to "the text contains Tuesday" and it passes ${G.contains} of ${G.n}, including "Not Tuesday, Monday", so it now agrees on ${G.containsAgree} of ${G.n}. Each check is exact and free, and each has a blind spot you can name.`}</p>
        <p>{`For meaning, use a model as a judge, with a written rubric ("right day, nothing invented"). On these six (the judge's verdicts are assumed) it passes the first three, fails the last two, and also fails "Tuesday at 3pm" because the time is unsupported; people were happy with that one. Agreement ${G.judgeAgree} of ${G.n}. People remain the reference: the judge is itself something you test against a sample of human marks. Use code where a rule exists (exact answers, unit tests, schema checks), a judge for what rules cannot say, people to check the judge. Six answers is a demonstration, far too few to rank graders.`}</p>
      </>
    ),
    stage: at(1, <GradeMovie />),
    takeaway: `Agreement with people on six answers: exact ${G.exactAgree}/6, contains ${G.containsAgree}/6, judge ${G.judgeAgree}/6.`,
  },
  {
    title: 'A judge that likes whichever answer comes first',
    body: (
      <>
        <p>{`A model judge can be tilted. The test is cheap: show it the same two answers, X and Y, in both orders. A fair judge names the same winner twice. Say our judge adds half a point to whoever is shown first (assumed, with noise on top). In the first six of ${JB.n} seeded pairs, pair 1 has Y truly better and both orders say Y, so the pair counts. Pairs 3 and 5 are different: in each, the first answer wins in both orders, so the verdict follows the position, not the content. Four of the six pairs agree.`}</p>
        <p>{`Over all ${JB.n} pairs the first slot wins ${pc(JB_RUN.firstRate, 1)} of verdicts; with the bonus removed it is ${pc(JB_FAIR.firstRate, 1)}, about the coin flip it should be. Only ${JB_RUN.consistent} of ${JB.n} pairs get the same winner in both orders, against ${JB_FAIR.consistent} for the unbiased judge, whose disagreements come from noise alone. The fix is the swap rule: judge every pair twice, count a win only when both orders agree, report the share that disagreed, and randomise order. Among the ${JB_RUN.consistent} agreeing pairs the named winner is truly the better answer ${pc(JB_ACC, 1)} of the time. Judges also favour longer answers and answers from their own model family; the same kind of test, lengthening an answer without adding content, exposes those.`}</p>
      </>
    ),
    stage: at(2, <BiasMovie />),
    takeaway: `A first-slot bonus: first wins ${pc(JB_RUN.firstRate, 0)}; only ${JB_RUN.consistent}/${JB.n} pairs survive a swap.`,
  },
  {
    title: 'How far to trust one accuracy',
    body: (
      <>
        <p>{`Version 2 of your prompt gets ${ACC.v2} of ${ACC.n} test questions right, version 1 gets ${ACC.v1}. Is v2 better? The score is a sample, so it comes with an interval. For an accuracy p on n questions the standard error is`}</p>
        <Tex block>{String.raw`\text{SE} = \sqrt{\frac{p(1-p)}{n}}`}</Tex>
        <p>{`Here p = 0.70, n = 50, so SE = sqrt(0.7 × 0.3 / 50) = ${nz(Math.sqrt(0.21 / 50), 4)}. A 95% interval is 1.96 standard errors either side: 1.96 × ${nz(Math.sqrt(0.21 / 50), 4)} = ${nz(accCi(0.7, 50), 3)}, so v2 is 0.70 ± 0.127, anywhere from 0.573 to 0.827. v1 at 0.68 sits inside almost all of that range. A 2-point gap on 50 questions tells you nothing.`}</p>
        <p>{`The width falls as one over the square root of n: ±${nz(accCi(0.7, 100) * 100, 1)} points at 100 questions, ±${nz(accCi(0.7, 400) * 100, 1)} at 400, ±${nz(accCi(0.7, 900) * 100, 1)} at 900. Turn it around to size a test set: for a half-width h you need n = 1.96² × p(1−p) / h², which is ${c(N_FOR_3PT)} questions for ±3 points and ${c(N_FOR_1PT)} for ±1. Fifty well-chosen questions are still worth having, because they catch a collapse; they cannot confirm a small gain.`}</p>
      </>
    ),
    stage: at(3, <CiMovie />),
    takeaway: `±12.7 points at 50 questions; ±3 needs ${c(N_FOR_3PT)}, ±1 needs ${c(N_FOR_1PT)}.`,
  },
  {
    title: 'Compare in pairs, and let the bootstrap draw the interval',
    body: (
      <>
        <p>{`When both versions answer the same questions, use that. Put each of the ${PAIR50.n} questions in one of four cells (counts assumed): both right ${PAIR50.both}, only v2 right ${PAIR50.only2}, only v1 right ${PAIR50.only1}, neither ${PAIR50.none}. The ${PAIR50.both + PAIR50.none} questions both versions treat alike cannot change the difference; only the ${PAIR50.only2 + PAIR50.only1} questions where they differ matter. Score each question d = +1 (v2 wins), −1 (v1 wins) or 0. The mean is (${PAIR50.only2} − ${PAIR50.only1}) / ${PAIR50.n} = ${nz(pairDiff(PAIR50), 2)}, the spread is 11/50 − 0.02² = 0.2196, and SE = sqrt(0.2196 / 50) = ${nz(pairSe(PAIR50), 4)}. The interval is 0.02 ± ${nz(1.96 * pairSe(PAIR50), 3)}, from ${sg(ci50[0])} to ${sg(ci50[1])}: still wide, and honestly so.`}</p>
        <p>{`The bootstrap gets the same answer without a formula. Draw 50 of the d values with replacement and average them; one resample gave +${BOOT50.first[0].plus} and −${BOOT50.first[0].minus}, mean ${sg(BOOT50.first[0].diff, 2)}, the next ${sg(BOOT50.first[1].diff, 2)}, the next ${sg(BOOT50.first[2].diff, 2)}. Repeat 4,000 times (seeded), sort, and cut 2.5% off each end: ${sg(BOOT50.lo, 2)} to ${sg(BOOT50.hi, 2)}. With ${c(PAIR1000.n)} pairs (counts assumed: ${PAIR1000.both} / ${PAIR1000.only2} / ${PAIR1000.only1} / ${PAIR1000.none}) the gain is ${sg(pairDiff(PAIR1000))}, SE ${nz(pairSe(PAIR1000), 4)}, interval ${sg(ci1k[0])} to ${sg(ci1k[1])}, which excludes zero. Pairing is what makes this affordable: treating the two scores as unrelated would use a standard error of ${nz(unpairedSe(PAIR1000), 4)}, not ${nz(pairSe(PAIR1000), 4)}, because the shared easy and hard questions would be counted as noise.`}</p>
      </>
    ),
    stage: at(4, <PairMovie />),
    takeaway: `50 pairs: ${sg(ci50[0], 2)} to ${sg(ci50[1], 2)}; 1,000 pairs: ${sg(ci1k[0], 2)} to ${sg(ci1k[1], 2)}.`,
  },
  {
    title: 'One token: scores, softmax, temperature, sampling',
    body: (
      <>
        <p>{`Now the generating side. After the prompt "The capital of France is" the network ends in one score (a logit) per word in its vocabulary. Five of them (assumed): Paris 4.0, Lyon 2.5, the 2.0, a 1.0, Berlin 0.5. Softmax turns scores into chances: take e to the power of each score (${nz(Math.exp(4), 2)}, ${nz(Math.exp(2.5), 2)}, ${nz(Math.exp(2), 2)}, ${nz(Math.exp(1), 2)}, ${nz(Math.exp(0.5), 2)}), add them (${nz(EXPS_SUM, 2)}) and divide. Paris gets ${nz(P_T1[0], 3)}, Lyon ${nz(P_T1[1], 3)}, "the" ${nz(P_T1[2], 3)}.`}</p>
        <Tex block>{String.raw`p_i = \frac{e^{z_i / T}}{\sum_j e^{z_j / T}}`}</Tex>
        <p>{`Temperature T divides the scores first. At T = 0.5 the scores become 8, 5, 4, 2, 1 and Paris takes ${pc(P_T05[0], 1)}; at T = 2 they become 2, 1.25, 1, 0.5, 0.25 and Paris falls to ${pc(P_T2[0], 1)}. Greedy decoding always takes the top word. Top-k keeps the k biggest and renormalises: with k = 2, ${nz(P_T1[0], 3)} + ${nz(P_T1[1], 3)} = 0.850, so Paris becomes 0.818 and Lyon 0.182. Top-p keeps words until their running total reaches 0.9: ${NUC.map((q) => nz(q.cum, 3)).join(', ')}, so three words stay, and unlike top-k it keeps fewer words when the model is sure and more when it is not.`}</p>
        <p>{`Training uses the same chances. If the true next word is Paris the loss is −ln ${nz(P_T1[0], 3)} = ${nz(LOSS_PARIS, 3)}; if it were Lyon, ${nz(-Math.log(P_T1[1]), 3)}. The exponential of the average loss is the perplexity, here ${nz(Math.exp(LOSS_PARIS), 2)}: the model is as unsure as a choice among about 1.44 equally likely words. Perplexity matters when training a model and says little about whether your application is useful.`}</p>
      </>
    ),
    stage: at(5, <DecodeMovie />),
    takeaway: `Softmax: e^z / ${nz(EXPS_SUM, 2)}. Temperature reshapes it, top-k and top-p cut the tail, loss = −ln p(truth).`,
  },
  {
    title: 'Why one token costs a read of every weight',
    body: (
      <>
        <p>{`Generation is a loop: choose a token, append it, run the network again. Take a model with 8 billion weights stored in 2 bytes each (16 GB) on a card with 80 GB of memory that reads 3.35 TB/s and does 1,000 TFLOP/s (round figures, assumed). Each new token needs every weight once, so a step takes at least 16e9 bytes / 3.35e12 bytes per second = ${nz(T_READ * 1000, 2)} ms, which is ${nz(TOK_S_1, 0)} tokens a second at best. The arithmetic itself is about 2 × 8e9 = 16 GFLOP, which the chip does in 0.016 ms. Reading takes about 300 times longer than computing.`}</p>
        <p>{`That is what memory-bound means, and it points to the cure: if each read of the weights serves several requests at once, the cost is shared. A batch of 8 makes ${c(8 * TOK_S_1)} tokens a second in total, 64 makes ${c(64 * TOK_S_1)}, each user still seeing ${nz(TOK_S_1, 0)}. The chip does b FLOPs for every byte it reads at batch b and can afford 1,000e12 / 3.35e12 = 299, so the maths only becomes the limit past a batch of about 300. Something else stops us first, and it is the next step.`}</p>
      </>
    ),
    stage: at(6, <BoundMovie />),
    takeaway: `${nz(T_READ * 1000, 2)} ms to read 16 GB, 0.016 ms to compute: ${nz(TOK_S_1, 0)} tokens/s per stream, shared by batching.`,
  },
  {
    title: 'The KV cache: 128 KiB a token, and the batch it limits',
    body: (
      <>
        <p>{`Attention needs, for every earlier token, a key and a value (see the attention lesson). Recomputing them for the whole prefix at each step is wasteful: writing 4 tokens that way projects 1 + 2 + 3 + 4 = 10 token-states, and writing 100 projects ${c(5050)}, against 100 if the keys and values are kept. So we keep them. That is the KV cache, and it costs memory.`}</p>
        <p>{`Count the bytes for the assumed model shape (32 layers, 8 key/value heads of 128 numbers). One layer keeps a key and a value of 8 × 128 = 1,024 numbers each, 2,048 together. Over 32 layers that is 65,536 numbers, at 2 bytes each ${c(KV_TOK)} bytes, 128 KiB for every token.`}</p>
        <Tex block>{String.raw`\text{bytes per token} = 2 \times \text{layers} \times \text{KV heads} \times d_{\text{head}} \times \text{bytes}`}</Tex>
        <p>{`A 4,096-token conversation holds ${nz(KV_CTX[0].bytes / 2 ** 30, 2)} GiB, a 32,768-token one ${nz(KV_CTX[1].bytes / 2 ** 30, 1)} GiB, a 131,072-token one ${nz(KV_CTX[2].bytes / 2 ** 30, 1)} GiB, as large as the weights. With 80 − 16 = 64 GB left, ${KV_CTX[0].fit} conversations of 4K fit together, ${KV_CTX[1].fit} of 32K, ${KV_CTX[2].fit} of 128K. The batch is capped by memory long before the chip runs out of arithmetic.`}</p>
      </>
    ),
    stage: at(7, <KvMovie />),
    takeaway: `128 KiB per token: ${KV_CTX[0].fit} conversations of 4K fit in 64 GB, but only ${KV_CTX[2].fit} of 128K.`,
  },
  {
    title: 'Continuous batching: refill the slot the moment it frees',
    body: (
      <>
        <p>{`Six requests wait, wanting 4, 12, 5, 9, 3 and 7 tokens, and the server has three slots (assumed). Static batching takes the first three, 4, 12, 5, and cannot start anything new until the 12 is done: 12 steps. The next group, 9, 3, 7, takes 9: ${BAT_ST.steps} steps in all. Continuous batching checks after every step: when the 4 finishes at step 4, the fourth request takes the slot at once, and the busiest lane finishes at step ${BAT_CT.steps}.`}</p>
        <p>{`The work is 4 + 12 + 5 + 9 + 3 + 7 = ${BAT_WORK} token-steps either way. Static uses ${BAT_WORK} / (${BAT_ST.steps} × 3) = ${pc(util(BAT_ST.steps, 3, BAT_WORK), 1)} of the slot-steps; continuous ${BAT_WORK} / (${BAT_CT.steps} × 3) = ${pc(util(BAT_CT.steps, 3, BAT_WORK), 1)}. On 64 seeded requests with lengths from 4 to ${BIG.max} and 8 slots, static needs ${c(BIG.st.steps)} steps (${pc(util(BIG.st.steps, 8, BIG.work), 1)} used) and continuous ${c(BIG.ct.steps)} (${pc(util(BIG.ct.steps, 8, BIG.work), 1)}). The more uneven the lengths, the bigger the gain. Long prompts add a second job, prefill, which engines slice into chunks so one big prompt does not stall everyone else's next token.`}</p>
      </>
    ),
    stage: at(8, <BatchMovie />),
    takeaway: `${BAT_ST.steps} steps static against ${BAT_CT.steps} continuous for the same ${BAT_WORK} tokens.`,
  },
  {
    title: 'Paged KV memory: blocks, not maximum-length slabs',
    body: (
      <>
        <p>{`If every conversation is given a contiguous slab sized for the longest allowed one, 4,096 tokens, most of it sits empty. Paged attention cuts memory into small blocks instead, 16 tokens each, so a block is 16 × 128 KiB = 2 MiB, and gives a conversation blocks as it grows, tracked in a table. A 37-token conversation takes ceil(37 / 16) = 3 blocks, 48 slots with 11 unused, rather than 4,096 slots with 4,059 unused. Conversations of 180, 700 and 1,500 tokens take 12, 44 and 94 blocks and waste 12, 4 and 4 slots: under one block each.`}</p>
        <p>{`Scale it up. The 64 GB pool holds ${c(PG_POOL)} blocks. Reserving 4,096 tokens each fits ${PG_BIG.fitRes} conversations. For 300 seeded conversations averaging ${nz(PG_BIG.mean, 0)} tokens (${nz(PG_BIG.meanBlocks, 1)} blocks), paging fits about ${PG_BIG.fitPaged}, ${nz(PG_BIG.fitPaged / PG_BIG.fitRes, 1)} times more, and wasted memory falls from ${pc(PG_BIG.wasteRes, 1)} to ${pc(PG_BIG.wastePaged, 1)}. Blocks can also be shared: 50 requests starting with the same 512-token system prompt need its 32 blocks once, not 1,600 times, saving ${gb(SHARE_SAVED_B, 2)} GB, because the keys depend only on the tokens before them.`}</p>
      </>
    ),
    stage: at(9, <PageMovie />),
    takeaway: `${PG_BIG.fitRes} reserved conversations become about ${PG_BIG.fitPaged} paged; a shared prefix is stored once.`,
  },
  {
    title: 'Speculative decoding: guess cheaply, verify in one pass',
    body: (
      <>
        <p>{`A small draft model can guess tokens fast; the big model can check several guesses in one pass, because checking is parallel while generating is not. Take four possible tokens A to D. The big model's chances are p = 0.5, 0.3, 0.15, 0.05 and the draft's q = 0.4, 0.4, 0.1, 0.1 (assumed). The draft proposes a token x with chance q(x); keep it with chance min(1, p/q), which is 1, 0.75, 1, 0.5. The kept mass is q × keep = 0.4, 0.3, 0.1, 0.05, so a guess survives with chance α = ${nz(SP_ALPHA, 2)}. When one is rejected (chance 0.15) redraw from what the big model wanted more than the draft did: max(0, p − q) = 0.1, 0, 0.05, 0, divided by 0.15. Final chance of A is 0.4 + 0.15 × 0.667 = 0.5, of B 0.3, of C 0.15, of D 0.05: exactly p. The output has the big model's distribution; only the speed changes.`}</p>
        <p>{`One seeded pass: guesses D (ratio 0.50, draw 0.50, kept), A (always kept), B (ratio 0.75, draw 0.83, rejected); the redraw gave A. Two kept plus the fix is ${SP_TRACE.kept + 1} tokens from one big pass. If all k = ${SP_K} guesses are kept, a fifth token comes free. The expected count is`}</p>
        <Tex block>{String.raw`E[\text{tokens per pass}] = \frac{1-\alpha^{k+1}}{1-\alpha}`}</Tex>
        <p>{`For α = 0.85, k = 4: (1 − ${nz(SP_ALPHA ** 5, 4)}) / 0.15 = ${nz(specTokens(SP_ALPHA, SP_K), 3)}; 20,000 simulated passes gave ${nz(SP_SIM.mean, 3)}. A pass costs 1 + 4 × 0.1 = 1.4 big passes if each draft step costs a tenth (assumed), so the speed-up is ${nz(specTokens(SP_ALPHA, SP_K), 2)} / 1.4 = ${nz(specSpeed(SP_ALPHA, SP_K), 2)} times. A draft that agrees less (α = 0.5) gives only ${nz(specSpeed(0.5, SP_K), 2)} times.`}</p>
      </>
    ),
    stage: at(10, <SpecMovie />),
    takeaway: `α = 0.85, k = 4: ${nz(specTokens(SP_ALPHA, SP_K), 2)} tokens a pass, ${nz(specSpeed(SP_ALPHA, SP_K), 2)}× faster, output unchanged.`,
  },
  {
    title: 'Quantising: fewer bytes per weight, more speed and room',
    body: (
      <>
        <p>{`Since decoding waits on reading weights, smaller weights are faster. Round them to a grid. Take a group of six weights (assumed): 0.30, −0.52, 0.11, 0.47, −0.08, 0.23. The largest magnitude is 0.52. For 8-bit numbers (−127 to 127) the step is 0.52 / 127 = 0.00409, so 0.30 / 0.00409 = 73.3, stored as 73 and read back as 73 × 0.00409 = 0.2989, off by 0.0011. For 4-bit (−7 to 7) the step is 0.52 / 7 = 0.0743: 0.30 / 0.0743 = 4.04, stored as 4, read back 0.2971. Over the group the worst error is ${nz(Q8_MAX, 4)} at 8 bits and ${nz(Q4_MAX, 4)} at 4 bits (the weight 0.11 rounds to 0.0743).`}</p>
        <p>{`Each group of 128 also stores one 16-bit scale, so the cost is 8 + 16/128 = ${nz(FORMATS[1].bits, 3)} and 4 + 16/128 = ${nz(FORMATS[2].bits, 3)} bits per weight. For 8 billion weights: ${gb(FORMATS[0].bytes, 0)} GB, ${gb(FORMATS[1].bytes, 2)} GB, ${gb(FORMATS[2].bytes, 2)} GB, and reading speeds of ${c(FORMATS[0].tokS)}, ${c(FORMATS[1].tokS)} and ${c(FORMATS[2].tokS)} tokens a second per stream. The freed memory holds more caches: ${FORMATS[0].fit4k}, ${FORMATS[1].fit4k} and ${FORMATS[2].fit4k} conversations of 4K. What these numbers cannot say is how much quality you lose; that you measure on your own test set, with the intervals from steps 4 and 5, and small models usually lose more than large ones.`}</p>
      </>
    ),
    stage: at(11, <QuantMovie />),
    takeaway: `16 → ${nz(FORMATS[2].bits, 2)} bits a weight: ${c(FORMATS[0].tokS)} → ${c(FORMATS[2].tokS)} tokens/s; measure the quality cost.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why can a model be fluent and wrong?</dt><dd>It is trained to make the next token likely given the text, and the chance of an answer is a product of those steps. In our eight-line corpus sydney won 6 to 2 with chance 0.75, and nothing in the arithmetic checked a fact. Check against retrieval, tools or a verifier, outside the model.</dd></dl>
        <dl className="lsn-qa"><dt>Your test set gives ±9 points at 100 questions. How many for ±3?</dt><dd>Width falls as one over the square root of n, so three times narrower needs nine times more, about 900. For p = 0.7 the formula gives {c(N_FOR_3PT)}.</dd></dl>
        <dl className="lsn-qa"><dt>How do you test an LLM judge for position bias?</dt><dd>Judge every pair in both orders and count how often the winner changes. Ours agreed on {JB_RUN.consistent} of {JB.n} pairs; keep only agreeing pairs and report the rest.</dd></dl>
        <dl className="lsn-qa"><dt>Why is decoding memory-bound, and what does batching do?</dt><dd>Each token reads all 16 GB of weights ({nz(T_READ * 1000, 2)} ms) for about 16 GFLOP of work (0.016 ms). Batching shares one read between requests, until the maths limit near batch 300 or, sooner, until the KV caches fill memory.</dd></dl>
        <dl className="lsn-qa"><dt>KV cache size for a 128K context?</dt><dd>2 × layers × KV heads × head size × bytes: 128 KiB a token here, {nz(KV_CTX[2].bytes / 2 ** 30, 1)} GiB for 131,072 tokens, as large as the weights.</dd></dl>
        <dl className="lsn-qa"><dt>Does speculative decoding change quality?</dt><dd>No. Keep a guess with chance min(1, p/q) and redraw rejections from max(0, p − q): the final chances equal p exactly. It only changes speed: {nz(specSpeed(SP_ALPHA, SP_K), 2)}× at α = 0.85, k = 4.</dd></dl>
        <dl className="lsn-qa"><dt>What does paged attention fix?</dt><dd>Wasted KV memory. Blocks of 16 tokens are given out on demand, so waste is under one block per conversation ({pc(PG_BIG.wastePaged, 1)} against {pc(PG_BIG.wasteRes, 1)}), and shared prefixes share blocks. Related: <L to="mlops/llm-inference-optimization">LLM inference optimisation</L> and <L to="ml-system-design/llm-capacity-estimation">capacity estimation</L>.</dd></dl>
      </>
    ),
    stage: at(12, <SheetMovie />),
    takeaway: 'Interval first, then bytes per token, fit, batch, pages, guesses, bits.',
  },
];

export default function LcEvaluationAndServing({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
