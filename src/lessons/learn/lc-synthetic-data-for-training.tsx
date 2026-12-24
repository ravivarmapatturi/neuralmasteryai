import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DedupMovie, PatternsMovie, VerifyMovie, WhyMovie } from '../three/learn/SyndMoviesA';
import { DiversityMovie, MixMovie, RejectMovie, ToyRunMovie } from '../three/learn/SyndMoviesB';
import { CollapseMovie, ContamMovie, RareMovie, SheetMovie } from '../three/learn/SyndMoviesC';
import {
  A, B, CFG, COST, D1, D2, DUP_OF, EVOL, HAND, HUMAN_N, ITEMS, JPARA, JUDGE, JUDGE_KEEP_RIGHT, JUDGE_KEEP_WRONG, JUDGE_PREC, KEPT_COST, LEAK, MIX_N, N_FLAG, N_KEPT, N_RIGHT, NG, OVL, OVL_TH, PASS_ALL, PASS_DEDUP, PASS_VER, PS,
  ROW_SHARE_REAL, RS, SEED, SHRINK, SHRINK_THEORY, STAGE_D, SYN_N, TH_LIST, TOK_SHARE_REAL, TR_N_MATCH, TR_N_STEPS, atLeast, c, keptAt, nz, pc, toks, usd,
} from '../three/learn/syndStoryData';

const FLOW = ['Why', 'Patterns', 'Verify', 'Dedup', 'Diversity', 'Rejection', 'Mix ratio', 'Toy run', 'Collapse', 'Rare class', 'Leakage', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Synthetic data flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>;
const f3 = (v: number) => nz(v, 3);
const a = (k: string) => A[k];

const STEPS: LessonStep[] = [
  {
    title: 'What a kept example costs, and what the money cannot buy',
    body: (
      <>
        <p className="lsn-definition"><b>Synthetic data</b> is training data written by a model instead of a person: questions, answers, reasoning steps or preference pairs that a generator produces and a pipeline filters. It is only useful for the part of the job that a model can do reliably and a program can check.</p>
        <p>{`Start with money. Say (assumed) you have ${usd(COST.budget)} and a person writes one example for ${usd(COST.human)}. That buys ${c(HUMAN_N)} examples. A generator costs ${usd(COST.gen)} per sample (also assumed), but not every sample is worth keeping. In the 12-item run of step 3, ${N_KEPT} of 12 survive the checks, a keep rate of ${pc(PASS_ALL, 1)}, so one kept example costs ${usd(COST.gen)} / ${f3(PASS_ALL)} = ${usd(KEPT_COST)}. The same budget now buys ${c(SYN_N)} kept examples, ${nz(SYN_N / HUMAN_N, 0)} times as many.`}</p>
        <p>{`Volume is only half of it. Suppose the data should cover ${COST.cells} topic cells (5 domains, 4 operations, 3 difficulty levels) and writers, being human, reach ${COST.humanCells} of them (assumed). The ${c(HUMAN_N)} examples pile up as ${c(HUMAN_N / COST.humanCells)} per reached cell and nothing elsewhere. A generator can be given a quota, so each of the ${COST.cells} cells gets about ${c(Math.floor(SYN_N / COST.cells))}. The third scene shows how low the keep rate can fall before hand-writing wins again: only when it drops under ${nz(COST.gen / COST.human, 3)}. The real costs are elsewhere: the checking that sets the keep rate, and the fact that a generator cannot teach what it does not already contain. The following steps are those checks, one at a time; the lessons on `}<L to="/lessons/lc-supervised-fine-tuning">supervised fine-tuning</L>{' and '}<L to="/lessons/lc-knowledge-distillation">knowledge distillation</L>{' cover what to do with the rows once you have them.'}</p>
      </>
    ),
    stage: at(0, <WhyMovie />),
    takeaway: `Same ${usd(COST.budget)}: ${c(HUMAN_N)} written, ${c(SYN_N)} kept at ${usd(KEPT_COST)} each, and ${COST.cells} of ${COST.cells} cells covered.`,
  },
  {
    title: 'Three ways to turn one seed into many candidates',
    body: (
      <>
        <p>{`Take one seed problem: "${SEED.q}" The answer is ${SEED.a} + ${SEED.b} = ${SEED.ans}. The simplest pattern is a paraphrase: keep the numbers, change the words. Three rewordings all still have the answer ${SEED.ans}, and their word overlap with the seed is ${JPARA.map(f3).join(', ')}. They look different and teach almost the same thing, so paraphrase buys wording diversity only.`}</p>
        <p>{`The second pattern expands the topic. Draw new tasks from a pool of other problems with a seeded shuffle, and you get eggs in rows, stickers given away, marbles in bags, each with its own numbers and operation. The third makes the same problem harder, one operation at a time: ${SEED.a} + ${SEED.b} = ${EVOL[0].val}; then subtract 5 to get ${EVOL[1].val}; then triple it to get ${EVOL[2].val}. The difficulty here is the number of operations, 1, 2 and 3, and the wording grows from ${EVOL[0].words} to ${EVOL[2].words} words.`}</p>
        <p>{`Every answer in these rows was recomputed by code from the numbers, not copied from the generator, which matters in the next step. A real generator is a language model, so it writes the wording and sometimes the wrong answer; here the arithmetic is code so you can check each line by hand. The scenes end with a table: paraphrase changes words, expansion changes words and topic, evolution changes words and the number of steps. None of them proves a candidate correct.`}</p>
      </>
    ),
    stage: at(1, <PatternsMovie />),
    takeaway: `One seed (${SEED.ans}): paraphrase keeps ${SEED.ans}, expansion changes the topic, evolution climbs ${EVOL.map((e) => e.val).join(' → ')}.`,
  },
  {
    title: 'Verification: only a check, not a generator, says it is right',
    body: (
      <>
        <p>{`Twelve candidates came out of the generator, each with the answer it claims. An execution check recomputes the answer from the numbers. Item 5 says 9 × 11 = 98; the code gets 99, so it is rejected. Item 10 says 14 × 5 = 72; the code gets 70, rejected. The other ${N_RIGHT} match. The pass rate is ${N_RIGHT}/12 = ${pc(PASS_VER, 1)}, and the check cannot be fooled, because it does not read the item, it runs it.`}</p>
        <p>{`Not everything can be run. Open-ended answers need a judge, a model that reads the item and says keep or drop. Suppose (assumed) a judge accepts ${pc(JUDGE.accRight, 0)} of right items and ${pc(JUDGE.accWrong, 0)} of wrong ones. On these 12 it keeps on average ${nz(JUDGE_KEEP_RIGHT, 1)} right and ${nz(JUDGE_KEEP_WRONG, 1)} wrong, so ${pc(JUDGE_PREC, 1)} of what it keeps is right, against ${pc(PASS_VER, 1)} with no filter and 100% with execution. It also throws away about one right item. A judge is better than nothing and worse than a program, and before you trust one you compare it with human labels on a sample.`}</p>
        <p>{`A middle option is agreement: sample several answers to the same question and keep the item only if most agree. The pass rates multiply down the pipeline. Generated 12, verified ${N_RIGHT}, then step 4 leaves ${N_KEPT}: ${pc(PASS_VER, 1)} × ${pc(PASS_DEDUP, 0)} = ${pc(PASS_ALL, 1)}. Put the cheapest gate first; each gate saves the cost of every gate after it. For code the check is a test suite, and for maths a symbolic or numeric comparison, as in the `}<L to="/lessons/lc-rl-for-reasoning-grpo">reinforcement-learning lesson</L>{'.'}</p>
      </>
    ),
    stage: at(2, <VerifyMovie />),
    takeaway: `${N_RIGHT} of 12 pass the execution check (${pc(PASS_VER, 1)}); a judge's kept set is ${pc(JUDGE_PREC, 1)} right.`,
  },
  {
    title: 'Near-duplicates, by hand with Jaccard',
    body: (
      <>
        <Tex block>{String.raw`J(A,B)=\frac{|A\cap B|}{|A\cup B|}`}</Tex>
        <p>{`Jaccard similarity compares the sets of distinct words of two items. Item 1 has 10 distinct words. Item 2 is the same question with "apples" repeated and "now" added: 11 distinct words, 10 of them shared. So J = 10 / 11 = ${f3(DUP_OF[1].j)}. With a threshold of 0.6, that is a duplicate and the second one goes. Items 6 and 7 share 9 of 12 distinct words: J = ${f3(DUP_OF[6].j)}, also dropped. ${N_RIGHT} verified minus 2 duplicates leaves ${N_KEPT}.`}</p>
        <p>{`The second scene shows all ${N_RIGHT * (N_RIGHT - 1) / 2} pairs of the verified items as a grid; only those two pairs are dark, and the biggest of the others is far below the threshold. The threshold is a choice: on these items 0.3 keeps ${keptAt(0.3)}, 0.6 keeps ${keptAt(0.6)}, and 0.95 keeps ${keptAt(0.95)}. A low threshold throws away items that merely share common words; a high one lets rewordings through.`}</p>
        <p>{`Comparing every pair stops working at scale: a million items make about 5 × 10¹¹ pairs. Large pipelines instead hash each item's words into a short signature (MinHash) so that similar items get similar signatures, and compare signatures. To catch the same meaning in different words they compare embeddings instead. The principle stays the one you just did by hand: define similarity, pick a threshold, keep the first of each close group.`}</p>
      </>
    ),
    stage: at(3, <DedupMovie />),
    takeaway: `J(#1, #2) = 10 / 11 = ${f3(DUP_OF[1].j)}; ${N_RIGHT} verified → ${N_KEPT} distinct at 0.6, ${TH_LIST.map((t) => keptAt(t)).join(', ')} at ${TH_LIST.join(', ')}.`,
  },
  {
    title: 'Measuring variety: distinct-n',
    body: (
      <>
        <p>{`Deduplication removes pairs that are too close. It does not tell you how varied the whole set is. A simple measure is distinct-n: the number of different n-word windows divided by the number of all windows. Take 3 paraphrases of one problem: ${D1.para.total} words, ${D1.para.uniq} of them different, so distinct-1 = ${D1.para.uniq} / ${D1.para.total} = ${f3(D1.para.v)}. Three different problems: ${D1.div.total} words, ${D1.div.uniq} different, ${f3(D1.div.v)}. For word pairs it is ${f3(D2.para.v)} against ${f3(D2.div.v)}.`}</p>
        <p>{`A set where every item opens "Ana has 12 apples and" scores low, and a collapse onto one template shows up as a falling number long before anyone reads the rows. Along the 12-item funnel the value rises: ${STAGE_D.map((s) => `${s.name}: ${f3(s.d1.v)}`).join(', ')} for distinct-1, because filtering and dedup remove repeated wording.`}</p>
        <p>The limit is that it measures wording only. Five problems all about apples, with five different sentence shapes, score well and are still one topic. So pair it with a count of how many topic cells are covered, and look at a sample by eye. Diversity is also something to ask for in the prompts (different personas, domains, constraints) rather than to hope for from sampling temperature.</p>
      </>
    ),
    stage: at(4, <DiversityMovie />),
    takeaway: `distinct-1: ${f3(D1.para.v)} for paraphrases, ${f3(D1.div.v)} for different problems; the funnel lifts it from ${f3(STAGE_D[0].d1.v)} to ${f3(STAGE_D[2].d1.v)}.`,
  },
  {
    title: 'Rejection sampling: sample many reasoning traces, keep the checked ones',
    body: (
      <>
        <p>{`For reasoning, the data is the whole worked solution, not just the answer. Ask a model to solve ${RS.a} × ${RS.b} eight times (assumed here: seven traces from a seeded slip rule and one made up). The key is ${RS.a} × 10 + ${RS.a} × 4 = 230 + 92 = ${RS.key}. The final answers come back as the table shows, and ${TR_N_MATCH} of 8 match the key. That is rejection sampling: sample, check, keep only what passes.`}</p>
        <p>{`Look closer at trace 6. It wrote 90 for ${RS.a} × 4 and then ${RS.key} anyway. The final answer is right, the working is wrong, and training on it teaches a wrong habit that happens to land well. A step check, which recomputes each product, keeps ${TR_N_STEPS} of 8. Check the steps when you can write a checker for them, and the answer when you cannot.`}</p>
        <p>{`The cost depends on how often the model succeeds. If a prompt has success chance p, you need 1 / p samples per kept trace and the chance of at least one keeper in 8 is 1 − (1 − p)^8: ${PS.map((p) => `p = ${nz(p, 2)} gives ${pc(atLeast(p, 8), 1)}`).join(', ')}. The hard prompts are the valuable ones and the expensive ones. The same checker used as a reward instead of a filter is what the lesson on `}<L to="/lessons/lc-rl-for-reasoning-grpo">reinforcement learning for reasoning</L>{' builds on; and the pairs this produces (a kept trace against a rejected one) are the raw material of '}<L to="/lessons/lc-dpo-and-preference-optimization">preference optimisation</L>{'.'}</p>
      </>
    ),
    stage: at(5, <RejectMovie />),
    takeaway: `${TR_N_MATCH} of 8 traces have the right answer, ${TR_N_STEPS} of 8 have right steps; at p = 0.05, 8 samples still keep one ${pc(atLeast(0.05, 8), 0)} of the time.`,
  },
  {
    title: 'The mixing ratio, worked on one epoch',
    body: (
      <>
        <p>{`A ratio of real to synthetic rows sounds abstract, so cut an epoch of ${MIX_N.real + MIX_N.syn} rows. ${MIX_N.real} are real and ${MIX_N.syn} synthetic, a ratio of 1 : ${MIX_N.syn / MIX_N.real}. Shuffle them with a seeded Fisher–Yates shuffle and cut the result into batches of ${MIX_N.batch}: the batches hold 1, 0, 0 and 3 real rows. The average is one per batch, and single batches are far from it, which is why small real shares make noisy training signals.`}</p>
        <p>{`Rows are not the right unit either. Suppose (assumed) synthetic rows are twice as long as real ones, ${MIX_N.lenSyn} against ${MIX_N.lenReal} tokens. Real rows are ${pc(ROW_SHARE_REAL, 0)} of the rows, but real tokens are ${MIX_N.real * MIX_N.lenReal} of ${MIX_N.real * MIX_N.lenReal + MIX_N.syn * MIX_N.lenSyn}, a share of ${pc(TOK_SHARE_REAL, 1)}. What the model sees is closer to the token share.`}</p>
        <p>{`The ratio has no universal best value. Real rows set the target; synthetic rows add coverage and volume. What decides it is a measurement on held-out real data, never on synthetic rows, because a model can be good at the generator's style and bad at the world. The next step measures exactly that on a seeded toy world, so you can see how much each added block of synthetic rows is worth. For how mixture weights enter a real fine-tuning run, see the `}<L to="/lessons/lc-supervised-fine-tuning">supervised fine-tuning lesson</L>{'.'}</p>
      </>
    ),
    stage: at(6, <MixMovie />),
    takeaway: `Ratio 1 : 4 is ${pc(ROW_SHARE_REAL, 0)} of rows but ${pc(TOK_SHARE_REAL, 1)} of tokens when synthetic rows are twice as long.`,
  },
  {
    title: 'A seeded toy run: do synthetic rows help, and what does bias cost?',
    body: (
      <>
        <p>{`The toy world is small enough to run honestly. There are ${CFG.C} classes of ${CFG.F} numbers each, drawn from overlapping Gaussians, with class shares ${CFG.prior.join(', ')} (the last is the rare class). A ${CFG.F}-${CFG.hidden}-${CFG.C} network is trained on only ${CFG.nReal} real rows. The generator is a Gaussian fitted to ${CFG.nTeach} other real rows, so it knows the world better than the student does, which is the situation of a strong model writing data for a weak one. Everything is averaged over ${CFG.seedsA} seeds and scored on ${c(CFG.nTest)} fresh real test rows.`}</p>
        <p>{`Real rows only: ${pc(a('mix_1_0').acc, 2)}, which is ${c(Math.round(a('mix_1_0').acc * CFG.nTest))} of ${c(CFG.nTest)} right. Add 160 synthetic rows (ratio 1 : 4): ${pc(a('mix_1_160').acc, 2)}, ${c(Math.round(a('mix_1_160').acc * CFG.nTest) - Math.round(a('mix_1_0').acc * CFG.nTest))} more right. At 1 : 32 an unbiased generator reaches ${pc(a('mix_1_1280').acc, 2)}, level with ${pc(a('real400').acc, 2)} for 400 real rows and close to the best possible ${pc(a('bayes').acc, 2)}. The first synthetic rows help most and the curve flattens. Even 640 synthetic rows with no real ones give ${pc(a('only_1_640').acc, 2)}.`}</p>
        <p>{`Now bias the generator on purpose by narrowing its spread, as sampling at a low temperature does. Spread × 0.6 ends at ${pc(a('mix_0.6_1280').acc, 2)} and spread × 0.3 at ${pc(a('mix_0.3_1280').acc, 2)}, one to two points lower than unbiased. This is the honest result, and it is mixed: overall accuracy is slightly worse, but recall of the rare class is higher, ${pc(a('mix_0.6_1280').rare, 0)} against ${pc(a('mix_1_1280').rare, 0)} (a plausible reason is that narrower classes overlap less, though this run does not test it). Do not read that as bias being good. It is a reminder that a synthetic bias moves some metrics up and others down, so you need the per-group numbers, not one headline score. This toy has an unusually friendly generator; a generator that is wrong about the world would not help like this.`}</p>
      </>
    ),
    stage: at(7, <ToyRunMovie />),
    takeaway: `${CFG.nReal} real rows: ${pc(a('mix_1_0').acc, 1)}; + 1,280 synthetic: ${pc(a('mix_1_1280').acc, 1)}; narrowed to × 0.3: ${pc(a('mix_0.3_1280').acc, 1)}.`,
  },
  {
    title: 'Training on your own outputs, generation after generation',
    body: (
      <>
        <p>{`What if the generator is itself the product of the last round? Take one class and one feature with true spread 1, and fit a Gaussian to ${HAND.n} samples, dividing by n as a maximum-likelihood fit does. Generation 1 gives mean ${nz(HAND.gens[0].mean, 3)} and spread ${nz(HAND.gens[0].sd, 3)}. Draw ${HAND.n} new rows from that fit and refit: spread ${nz(HAND.gens[1].sd, 3)}. Then ${nz(HAND.gens[2].sd, 3)} and ${nz(HAND.gens[3].sd, 3)}. One run wanders. On average the variance shrinks by a factor (n − 1) / n each generation, because a sample's spread around its own mean is a little smaller than around the true mean. With n = ${SHRINK.n}, ${nz(SHRINK.n - 1, 0)}/${SHRINK.n} to the power 30 is ${nz(SHRINK_THEORY(30), 3)}; averaging ${c(4000)} simulated chains gives ${nz(SHRINK.v[30], 3)}.`}</p>
        <p>{`In the toy world, the model is the fitted Gaussian itself, starting from ${CFG.nTeach} real rows, and each generation trains on ${CFG.nGen} rows sampled from the previous one. Three policies, ${CFG.seedsB} seeds each. Replacing the data every time: the mean spread falls from ${nz(B.replace.sd[0], 2)} to ${nz(B.replace.sd[10], 2)} by generation 10 and ${nz(B.replace.sd[30], 2)} by generation 30. Mixing in ${CFG.nFresh} fresh real rows of ${CFG.nGen} each time: ${nz(B.anchor.sd[30], 2)}, a floor rather than a slide. Keeping every row ever made plus the original ${CFG.nTeach}: ${nz(B.accumulate.sd[30], 2)}, almost no change.`}</p>
        <p>{`Accuracy follows. Replace: ${pc(B.replace.acc[0], 0)} at generation 0, ${pc(B.replace.acc[1], 0)} after one step, ${pc(B.replace.acc[10], 0)} at generation 10 and ${pc(B.replace.acc[30], 0)} at 30. Fresh real rows: ${pc(B.anchor.acc[1], 0)} after the first step and ${pc(B.anchor.acc[30], 0)} at 30. Accumulate: ${pc(B.accumulate.acc[30], 0)}. Two honest remarks. Most of the damage for the 25%-fresh policy happens in step one, because ${CFG.nTeach} rows became ${CFG.nGen}; fresh data stops the slide but cannot undo a bad first reduction. And accumulating works here partly because the original ${CFG.nTeach} real rows keep dominating the pool, a condition that real pipelines may not meet.`}</p>
      </>
    ),
    stage: at(8, <CollapseMovie />),
    takeaway: `Spread at generation 30: replace ${nz(B.replace.sd[30], 2)}, 25% fresh real ${nz(B.anchor.sd[30], 2)}, accumulate ${nz(B.accumulate.sd[30], 2)}; accuracy ${pc(B.replace.acc[30], 0)}, ${pc(B.anchor.acc[30], 0)}, ${pc(B.accumulate.acc[30], 0)}.`,
  },
  {
    title: 'Tails go first: the rare class disappears',
    body: (
      <>
        <p>{`Accuracy hides what is lost first. The rare class has a share of 0.1, so ${CFG.nGen} rows per generation contain 4 of it on average. The chance that a generation has none is 0.9^${CFG.nGen} = ${nz(0.9 ** CFG.nGen, 4)}, about 1.5%. Over ${CFG.gens} generations, if the share stayed at 0.1, the chance of ever missing it would be 1 − (1 − ${nz(0.9 ** CFG.nGen, 4)})^${CFG.gens} = ${pc(1 - (1 - 0.9 ** CFG.nGen) ** CFG.gens, 0)}. And once a class is missing from the training rows, the fitted model gives it probability 0 and never produces it again.`}</p>
        <p>{`The measured result is worse than that arithmetic, because the share also drifts from generation to generation, and a small share drifts toward zero more easily. With replacement, the rare class is absent in ${B.replace.absent[10]} of ${CFG.seedsB} runs by generation 10 and in ${B.replace.absent[30]} by generation 30, and the average run has only ${nz(B.replace.alive[30], 2)} of the 4 classes left. With fresh real rows it is absent in only ${B.anchor.absent[30]} of ${CFG.seedsB} at generation 30, because a missed class comes back with the next real rows. Accumulating, none: ${B.accumulate.absent[30]}.`}</p>
        <p>{`Another view is how many real test rows the model could hardly produce, meaning some feature more than 3 fitted spreads from the model's mean for the row's class. At generation 0 that is ${pc(B.replace.tail[0], 1)}. Replace: ${pc(B.replace.tail[10], 0)} at generation 10, ${pc(B.replace.tail[30], 0)} at 30. Fresh real: ${pc(B.anchor.tail[30], 0)}. Accumulate: ${pc(B.accumulate.tail[30], 1)}. Rare-class recall under replacement falls from ${pc(B.replace.rareRecall[0], 0)} to ${pc(B.replace.rareRecall[30], 0)}. So watch the tails (rare classes, long inputs, unusual styles), not just the average, and keep a real anchor in every round, as the lessons on `}<L to="/lessons/lc-knowledge-distillation">distillation</L>{' and '}<L to="/lessons/lc-supervised-fine-tuning">fine-tuning</L>{' assume.'}</p>
      </>
    ),
    stage: at(9, <RareMovie />),
    takeaway: `Rare class absent by generation 30: replace ${B.replace.absent[30]}/${CFG.seedsB}, fresh real ${B.anchor.absent[30]}/${CFG.seedsB}, accumulate ${B.accumulate.absent[30]}/${CFG.seedsB}.`,
  },
  {
    title: 'Contamination: synthetic rows that copy the exam',
    body: (
      <>
        <p>{`A generator trained on public text can reproduce a test question almost word for word. To catch it, compare windows of words. Take the eval item "${ITEMS[2].q}" It has ${toks(ITEMS[2].q).length} words, so ${OVL[0][0].tot} windows of ${NG} words (a short window for the example; real checks use longer ones). Candidate 1 reads "A box holds 6 rows of 8 eggs. How many eggs are inside?" and contains all ${OVL[0][0].hit} of them: overlap ${OVL[0][0].hit} / ${OVL[0][0].tot} = ${nz(OVL[0][0].v, 2)}. With a threshold of ${OVL_TH} (assumed) it is flagged and removed. Candidate 3, a one-word rewrite of another eval item, has overlap ${nz(OVL[2][1].v, 2)} and goes too; the other four are well below. ${N_FLAG} of 6 are flagged.`}</p>
        <p>{`Why bother? Because the damage is local. In the toy world ${LEAK.nLeak} of ${LEAK.nEval} eval rows were copied into the training rows of a small network (mean of ${LEAK.seeds} seeds). On the copies it scores ${pc(LEAK.accLeaked, 1)}; on the rest, ${pc(LEAK.accClean, 1)}. The blended score is ${pc(LEAK.accAll, 1)}, while the same network trained without the copies scores ${pc(LEAK.accCleanNoLeak, 1)} on those clean rows. The difference between the blend and the clean score looks like a real gain and teaches nothing.`}</p>
        <p>The checks to run are mechanical. Compare against every eval set, not only the one you care about today. Count paraphrases as leaks, so use embedding similarity as well as word windows. Run the check on the final training set, after mixing, since a leak can come in with any source. And record the threshold you used with the result, so that a score can be read later with the right amount of doubt. This is the same bug as the leaked validation rows in the lesson on debugging training runs, entering by a different door.</p>
      </>
    ),
    stage: at(10, <ContamMovie />),
    takeaway: `Overlap ${OVL[0][0].hit}/${OVL[0][0].tot} = 1 flags a copy; copies score ${pc(LEAK.accLeaked, 0)}, the rest ${pc(LEAK.accClean, 0)}, blended ${pc(LEAK.accAll, 1)}.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does a generator not need to be right to be useful?</dt><dd>It does not, if a program checks it. Ours produced {N_RIGHT} right answers in 12; the execution check kept those and rejected the two wrong ones, and cost per kept example was still {usd(KEPT_COST)}.</dd></dl>
        <dl className="lsn-qa"><dt>Execution check, agreement or judge: which first?</dt><dd>The one that is exact and cheapest. A judge in our example kept {pc(JUDGE_PREC, 1)} right; execution keeps 100%.</dd></dl>
        <dl className="lsn-qa"><dt>Compute Jaccard for two items by hand.</dt><dd>Shared distinct words over all distinct words: 10 / 11 = {f3(DUP_OF[1].j)} for our first pair, so at 0.6 it is a duplicate.</dd></dl>
        <dl className="lsn-qa"><dt>What is distinct-n and when does it mislead?</dt><dd>Different n-word windows over all windows ({f3(D1.para.v)} for paraphrases, {f3(D1.div.v)} for varied problems). It sees wording only, so topic coverage needs its own count.</dd></dl>
        <dl className="lsn-qa"><dt>Right answer, wrong steps: keep it?</dt><dd>No, if you can check steps: {TR_N_MATCH} of 8 had the right answer, {TR_N_STEPS} of 8 right steps.</dd></dl>
        <dl className="lsn-qa"><dt>What happens when each model trains only on the last one's outputs?</dt><dd>Spread {nz(B.replace.sd[0], 2)} → {nz(B.replace.sd[30], 2)} in {CFG.gens} generations, and the rare class gone in {B.replace.absent[30]} of {CFG.seedsB} runs. Keep real rows in every round.</dd></dl>
        <dl className="lsn-qa"><dt>Do biased synthetic rows always hurt?</dt><dd>Not always, and not uniformly: spread × 0.6 lost about a point overall and raised rare-class recall in our toy. Measure per group.</dd></dl>
        <dl className="lsn-qa"><dt>How do you check an eval is clean?</dt><dd>Overlap of word windows and embedding similarity with every eval set; copies scored {pc(LEAK.accLeaked, 0)} against {pc(LEAK.accClean, 0)} for the rest in our toy.</dd></dl>
      </>
    ),
    stage: at(11, <SheetMovie />),
    takeaway: 'Cost per kept example, verification, Jaccard, distinct-n, rejection sampling, mixing ratio, bias, collapse, rare class, contamination.',
  },
];

export default function LcSyntheticDataForTraining({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
