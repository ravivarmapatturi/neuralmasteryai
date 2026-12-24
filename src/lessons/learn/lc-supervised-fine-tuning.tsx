import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BaseTunedMovie, TemplateMovie, AverageMovie, PackMovie } from '../three/learn/SftMoviesA';
import { MixMovie, ScheduleMovie, SoftmaxStepMovie, RunMovie } from '../three/learn/SftMoviesB';
import { QualityMovie, ForgetMovie, WinMovie, SheetMovie } from '../three/learn/SftMoviesC';
import {
  BASE0, BEST_E, CLOSED, FLOOR, GAP0, LRS, MAIN, MAX_E, QUAL, REPLAY, S1, S1_PROD, S1_RATIO, S1_START, S2_CONTENT, S2_N, S2_TPL, S2_TURNS, S3_EXMEAN, S3_SHARE_B, S3_TOKMEAN,
  S4_ALLOWED, S4_BINS, S4_CAUSAL, S4_LEAK, S4_PAD_BATCH, S4_SLOTS_BATCH, S4_SLOTS_FIXED, S4_SLOTS_PACK, S4_TOTAL, S4_WASTE_BATCH, S4_WASTE_FIXED, S4_WASTE_PACK, S5, S5_CAP, S5_CAPPED_EP, S5_EPOCHS, S5_TOK,
  S6, S6_SPE, S6_STEPS, S6_TOK, S6_WARM, S7_LOSS, S7_LOSSN, S7_P, S7_PN, SEEDS, SIZES, S9_CLEAN192, S9_EXACT, S9_NORM, VAL0, WIN, ci, ciOf, f2, f3, lrAt, needN, pc, rate, nOf, S11_EX, se, nt, type Tally,
} from '../three/learn/sftStoryData';

const FLOW = ['Base vs tuned', 'Chat template', 'Averaging', 'Packing', 'Mixture', 'Schedule', 'One step', 'The run', 'Quality', 'Forgetting', 'Win rate', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Supervised fine-tuning flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const LL = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/lessons/${to}`}>{children}</a>;
const d = (p: number) => nt(p).replace(/^0\./, '.');
const r3 = (v: number) => f3(v).replace(/^0/, '');
const ivl = (t: Tally) => { const [lo, hi] = ciOf(t); return `[${r3(lo)}, ${r3(hi)}]`; };
const c96 = SIZES.find((q) => q.n === 96)!, c384 = SIZES.find((q) => q.n === 384)!;

const STEPS: LessonStep[] = [
  {
    title: 'Base and tuned model, one prompt',
    body: (
      <>
        <p className="lsn-definition"><b>Supervised fine-tuning</b> (SFT) continues training a pretrained model on example conversations, with the same next-token loss as before, so that it answers like an assistant instead of just continuing text.</p>
        <p><b>In plain words:</b> the base model has read the library; SFT teaches it the habit of answering the person at the desk and then stopping.</p>
        <p>{`Take the prompt "${S1.prompt}" and the made-up chances in the table. A base model, trained only to continue web text, gives the first token "What" a ${d(S1.first[0].base)} chance (quiz pages list questions in a row) and gives an answer-starting token (The or Paris) ${d(S1_START.base)} in all. The tuned model gives those two ${d(S1_START.tuned)}. Then the whole answer "The capital is Paris." plus a stop token: multiplying the six chances gives ${S1_PROD.base.toExponential(2)} for the base model and ${f3(S1_PROD.tuned)} for the tuned one, about ${ci(S1_RATIO)} times as likely. Most of that gap sits in the last token, the stop: ${d(S1.pBase[5])} against ${d(S1.pTuned[5])}.`}</p>
        <p>{`The third scene is the point of the whole lesson. Given the sentence-style prefix "The capital of France is", the base model already puts ${d(S1.pPrefix)} on " Paris" (assumed): the fact is there. SFT does not add the fact; it moves three kinds of chances, how to start, what comes next and when to stop. The full page is `}<L to="training-fine-tuning/supervised-fine-tuning">Supervised fine-tuning</L>{`. The loss-masking idea (train only on the answer tokens) is worked on one example in `}<LL to="lc-lora-and-peft">LoRA and PEFT</LL>{`, so this lesson goes into everything around it.`}</p>
      </>
    ),
    stage: at(0, <BaseTunedMovie />),
    takeaway: `Answer start ${d(S1_START.base)} → ${d(S1_START.tuned)}; stop ${d(S1.pBase[5])} → ${d(S1.pTuned[5])}; the fact (${d(S1.pPrefix)}) was already known.`,
  },
  {
    title: 'The chat template: roles become tokens',
    body: (
      <>
        <p className="lsn-definition">A <b>chat template</b> is the fixed recipe that turns a list of messages (system, user, assistant) into one flat sequence of tokens, with <b>special tokens</b> that mark who speaks and where a turn ends.</p>
        <p>{`By hand: the conversation is system "Be brief.", user "Capital of France?", assistant "Paris.". With a tiny made-up vocabulary every word is one token, and each turn gets a role marker in front and an end marker behind. The system turn is marker + 3 + end = 5, the user turn is marker + 4 + end = 6, the assistant turn is marker + 2 + end = 4, plus one beginning-of-sequence token: ${S2_N} tokens for ${S2_CONTENT} words. The ids under the tokens are made up for the example; a real tokenizer has its own.`}</p>
        <p>{`The picture shows what is trained. Of the ${S2_N - 1} next-token predictions, only three have a target that belongs to the assistant: Paris, the full stop and the closing end marker. The assistant marker is read but never a target, because at serving time the program writes it, not the model. And the closing end marker is the only thing that teaches the model to stop, which is why dropping it is such a costly bug. The template tax also grows: every further user and assistant pair adds 6 words and 4 markers, so after 10 pairs ${S2_TURNS[3].over} of ${S2_TURNS[3].tokens} tokens (${pc(S2_TURNS[3].over / S2_TURNS[3].tokens, 1)}) are markers.`}</p>
        <p>The rule that follows is plain: serve with exactly the template you trained with, character for character. A different template at serving time puts the model in a situation it never practised.</p>
      </>
    ),
    stage: at(1, <TemplateMovie />),
    takeaway: `${S2_N} tokens for ${S2_CONTENT} words (${S2_TPL} markers); 3 trained positions, one of them the stop.`,
  },
  {
    title: 'Average the loss per token or per example?',
    body: (
      <>
        <p>{`Two answers, with made-up per-token losses (the −ln of the chance given to the right token). A has 3 tokens summing to 2.2, B has 8 tokens summing to 8.0. Averaging over all 11 tokens gives (2.2 + 8.0) / 11 = ${f3(S3_TOKMEAN)}. Averaging each answer first and then the two means gives (0.733 + 1.0) / 2 = ${f3(S3_EXMEAN)}. Same losses, two different numbers, and two different gradients.`}</p>
        <Tex block>{String.raw`\mathcal{L}_{\text{token}}=\frac{\sum_{\text{all answers}}\sum_t \ell_t}{\text{number of answer tokens}}\qquad \mathcal{L}_{\text{example}}=\frac{1}{N}\sum_i \frac{1}{n_i}\sum_t \ell_{i,t}`}</Tex>
        <p>{`What changes is the weight of one token. Under the token mean every token counts 1/11. Under the example mean a token of A counts 1/6 and a token of B counts 1/16, so a short answer's token weighs ${f2(1 / 6 / (1 / 16), 2)} times a long one's. The token mean is simply "more text, more say": B holds ${pc(S3_SHARE_B, 1)} of the total. Neither is wrong; they train different habits (the token mean favours long answers, the example mean pushes short ones harder).`}</p>
        <p>{`The third scene is the trap from gradient accumulation, seen again: if each answer is a micro-batch and you average the two micro-batch means, you silently get the example rule. To get the token rule, add the sums, add the counts, divide once. This is the same sums-and-counts fix described in `}<LL to="lc-distributed-training">distributed training</LL>{` and in `}<LL to="lc-pretraining-llms-from-scratch">pretraining from scratch</LL>{`.`}</p>
      </>
    ),
    stage: at(2, <AverageMovie />),
    takeaway: `Per token ${f3(S3_TOKMEAN)}, per example ${f3(S3_EXMEAN)}: same losses, different weights; add sums and counts, divide once.`,
  },
  {
    title: 'Padding, packing and the block mask',
    body: (
      <>
        <p>{`Eight training examples have lengths ${[5, 9, 3, 12, 7, 4, 10, 6].join(', ')}, ${S4_TOTAL} real tokens. A batch must be a rectangle, so shorter ones are padded. Padding to the longest (${S4_PAD_BATCH}) needs 8 × ${S4_PAD_BATCH} = ${S4_SLOTS_BATCH} slots, ${S4_WASTE_BATCH} of them padding (${pc(S4_WASTE_BATCH / S4_SLOTS_BATCH, 1)}). Padding every example to a fixed 16 needs ${S4_SLOTS_FIXED} slots and wastes ${S4_WASTE_FIXED} (${pc(S4_WASTE_FIXED / S4_SLOTS_FIXED, 1)}). A padded slot still passes through every layer.`}</p>
        <p>{`Packing puts several examples in one row. Sorting longest first and placing each in the first row with room (first-fit) gives ${S4_BINS.map((b) => b.items.map((q) => q.l).join(' + ')).join(', ')}: ${S4_BINS.length} rows of 16 = ${S4_SLOTS_PACK} slots, ${S4_WASTE_PACK} empty (${pc(S4_WASTE_PACK / S4_SLOTS_PACK, 1)}). The price is that a plain causal mask would let example 2 look at example 1. Take a packed row of three examples of lengths 4, 3 and 5. A plain causal mask allows 12 × 13 / 2 = ${S4_CAUSAL} pairs; a block mask allows 10 + 6 + 15 = ${S4_ALLOWED}, so ${S4_LEAK} pairs (the red cells) must be blocked. Position numbers restart at 0 inside each example, and the last token of an example gets no label, so it is never trained to predict the start of its neighbour.`}</p>
        <p>This is an exact, not approximate, change: with the block mask and per-example positions a packed row computes what the separate examples would. The saving is real compute; the cost is bookkeeping (and the averaging rule of the previous step now applies across a packed row).</p>
      </>
    ),
    stage: at(3, <PackMovie />),
    takeaway: `Padding wastes ${pc(S4_WASTE_BATCH / S4_SLOTS_BATCH, 1)} (to 12) or ${pc(S4_WASTE_FIXED / S4_SLOTS_FIXED, 1)} (to 16); packing ${pc(S4_WASTE_PACK / S4_SLOTS_PACK, 1)}; block mask blocks ${S4_LEAK} of ${S4_CAUSAL} pairs.`,
  },
  {
    title: 'The data mixture and sampling weights',
    body: (
      <>
        <p>{`An SFT set is rarely one source. Take four (sizes assumed): general chat, code, maths and safety examples. Tokens are examples × average length: ${S5.map((q) => `${q.name} ${ci(q.ex)} × ${q.avg} = ${f2(q.tok / 1e6, 1)} M`).join(', ')}; ${f2(S5_TOK / 1e6, 1)} M in all. Left alone, the safety data would be ${pc(S5[3].tok / S5_TOK, 1)} of what the model reads.`}</p>
        <p>{`So we choose weights instead, say ${S5.map((q) => d(q.w)).join(', ')}, and a budget of 40 M tokens. Each source then supplies weight × 40 M tokens, and the number of passes over it is that divided by its size: ${S5.map((q, i) => `${q.name} ${f2(S5_EPOCHS[i], 2)}`).join(', ')}. The small safety source would be read ${f2(S5_EPOCHS[3], 1)} times, which in the toy run of this lesson is firmly in memorising territory. A cap of ${S5_CAP} passes limits it to ${f2(S5[3].tok * S5_CAP / 1e6, 1)} M tokens, and the ${f2((S5[3].w * 40e6 - S5[3].tok * S5_CAP) / 1e6, 1)} M tokens freed are shared among the others in the ratio of their weights, which leaves the passes at ${S5_CAPPED_EP.map((v) => f2(v, 2)).join(', ')} for the four sources.`}</p>
        <p>The weights, the budget and the cap are choices, not facts; the arithmetic just makes their consequences visible before you spend the compute. The same bookkeeping applies to pretraining mixtures, covered in <LL to="lc-pretraining-llms-from-scratch">pretraining from scratch</LL>.</p>
      </>
    ),
    stage: at(4, <MixMovie />),
    takeaway: `Weights ${S5.map((q) => d(q.w)).join('/')} would read the safety set ${f2(S5_EPOCHS[3], 1)} times; capped at ${S5_CAP}.`,
  },
  {
    title: 'Epochs, batch and learning rate',
    body: (
      <>
        <p>{`Say 12,000 examples of about 400 tokens, a batch of ${S6.batch} sequences (micro-batch ${S6.micro} times ${S6.accum} accumulation steps) and ${S6.epochs} epochs (all assumed). One epoch is 12,000 / ${S6.batch} = ${S6_SPE} steps, the run is ${ci(S6_STEPS)} steps, each reading ${ci(S6.batch * S6.avgTok)} tokens, ${f2(S6_TOK / 1e6, 1)} M tokens in all. Warm-up of 5% is ${S6_WARM} steps.`}</p>
        <p>{`The learning rate climbs linearly to its peak, 2e-5, over those ${S6_WARM} steps (halfway up at step 28: 1.0e-5), then follows a cosine down to a floor of a tenth of the peak. At step 400 it is ${f2(lrAt(400) * 1e5, 2)}e-5, at step 800 ${f2(lrAt(800) * 1e5, 2)}e-5 and at the end ${f2(lrAt(S6_STEPS) * 1e5, 2)}e-5. The peak is about ${f2(S6.pretrainPeak / S6.peak, 0)} times below a typical pretraining peak (assumed 3e-4) because the goal is to nudge, not rebuild.`}</p>
        <p>{`The third scene shows why with the seeded toy world of the next steps: with the same 48 rows, a learning rate of ${LRS[0].lr} is still improving after ${MAX_E} epochs, ${LRS[2].lr} peaks around epoch ${LRS[2].best}, and ${LRS[4].lr} ends at ${f2(LRS[4].finVal, 2)}, far worse than the ${f2(VAL0, 2)} it started from. A batch twice as big halves the steps; a common rule of thumb (an assumption, not a law) scales the rate by the square root of the factor. Batch, accumulation and distributed layouts are worked in `}<LL to="lc-distributed-training">distributed training</LL>.</p>
      </>
    ),
    stage: at(5, <ScheduleMovie />),
    takeaway: `${ci(S6_STEPS)} steps, ${S6_WARM} warm-up, peak 2e-5 to 2e-6; toy lr ${LRS[0].lr} to ${LRS[4].lr} ends ${f2(LRS[0].finVal, 2)} to ${f2(LRS[4].finVal, 2)}.`,
  },
  {
    title: 'One softmax step, by hand, then the toy world',
    body: (
      <>
        <p>{`Before the seeded run, the smallest possible SFT step. Three tokens (Paris, Rome, Lyon), two features x = (1, 0.5), and a weight row for each token: Paris (0.2, 0.4), Rome (0.6, −0.2), Lyon (−0.4, 0.2). The scores are z = W x = 0.4, 0.5, −0.3; exponentials 1.492, 1.649, 0.741 sum to 3.881, so the chances are ${S7_P.map(d).join(', ')}. The right token is Paris: loss −ln ${d(S7_P[0])} = ${f3(S7_LOSS)}.`}</p>
        <p>{`The gradient of the loss for each row is (chance − target) × x, so Paris gets (${d(S7_P[0])} − 1) × x and the others their chance times x. With a step of 0.5 the Paris row grows toward x and the other rows move away from it. After one step the chance of Paris is ${d(S7_PN[0])} and the loss ${f3(S7_LOSSN)} (from ${f3(S7_LOSS)}). That is all SFT ever does; it just does it on billions of weights and many rows.`}</p>
        <p>{`The toy world of the next step has the same shape, with 8 tokens, 10 features and 80 weights. The pretrained weights are exactly the old-task distribution, so the old task starts at its floor, ${f3(FLOOR.base)}. The new "assistant" behaviour adds a rank-1 shift to the scores. On held-out contexts the starting loss on the new task is ${f3(VAL0)} against a best possible ${f3(FLOOR.sft)}: a gap of ${f3(GAP0)} nats for 48 sampled rows to close. All shuffling is Fisher-Yates with a seeded generator, and the data is built by `}<code>scripts/gen-sft-runs.ts</code>.</p>
      </>
    ),
    stage: at(6, <SoftmaxStepMovie />),
    takeaway: `Loss ${f3(S7_LOSS)} → ${f3(S7_LOSSN)} after one step; toy world: start ${f3(VAL0)}, floor ${f3(FLOOR.sft)}, old task ${f3(BASE0)}.`,
  },
  {
    title: 'The seeded run: loss on answer tokens, and overfitting',
    body: (
      <>
        <p>{`The run: 48 sampled answer tokens, batches of 8 (6 steps an epoch), Adam at 0.01, ${MAX_E} epochs, the mean of ${SEEDS} worlds. Train loss falls the whole way, ${f3(MAIN.tr[0])} to ${f3(MAIN.finTr)}. Held-out loss on the new task, measured exactly against the true distribution, falls to ${f3(MAIN.bestVal)} at epoch ${BEST_E} and then climbs back to ${f3(MAIN.finVal)}, worse than the ${f3(VAL0)} we started at. That is the textbook overfitting picture, and here it did show up clearly.`}</p>
        <p>{`Two honest notes. First, even at its best the run closes only ${pc(CLOSED(MAIN.bestVal), 0)} of the ${f3(GAP0)} gap: 48 rows is simply little data for 80 weights. Second, the best epoch is not the same in every world (${MAIN.perBest.join(', ')}), so a fixed epoch count is a compromise and the real remedy is to watch held-out loss. In the learning-rate sweep, ${LRS[1].lr} ends near its best (${f3(LRS[1].finVal)} against ${f3(LRS[1].bestVal)}), while ${LRS[3].lr} peaks at epoch ${LRS[3].best} and ${LRS[4].lr} never improves at all.`}</p>
        <p>This is a small model and a made-up task, so read the shape (train down, held-out down then up, step size moves the whole picture) and not the digits. The advice to use one to three epochs on <L to="training-fine-tuning/supervised-fine-tuning">the SFT page</L> is this curve in words.</p>
      </>
    ),
    stage: at(7, <RunMovie />),
    takeaway: `Train ${f3(MAIN.finTr)} but held-out ${f3(MAIN.finVal)} (best ${f3(MAIN.bestVal)} at epoch ${BEST_E}); closes ${pc(CLOSED(MAIN.bestVal), 0)} of the gap at best.`,
  },
  {
    title: 'Data quality against quantity: copies, noise, size',
    body: (
      <>
        <p>{`Start with ten scraped prompts (made up). Exact text matching finds ${S9_EXACT} distinct ones; lower-casing and dropping punctuation finds ${S9_NORM}. A near-copy rule, such as the share of words in common, sits in between: "How do I reverse a list?" and "...in Python?" share 6 of 8 words = 0.75, under an assumed threshold of 0.8, so both stay. Copies matter because a prompt repeated 4 times is trained on 4 times: 4 copies of 48 prompts behave like 4 passes over 48, which the previous run showed is already past its best.`}</p>
        <p>{`Now the runs. With the same recipe, 48 clean rows reach held-out ${f3(QUAL.clean48.bestVal)}, 192 clean rows ${f3(QUAL.clean192.bestVal)}, and 192 rows with 40% of the labels replaced by random tokens ${f3(QUAL.noisy192.bestVal)}. The result runs against the slogan "quality beats quantity": here four times as many rows, even with 40% noise, beat the small clean set. The arithmetic explains it: 0.6 × 192 = ${f2(S9_CLEAN192, 0)} clean rows are left, and clean 96 reached ${f3(c96.bestVal)}, close to the noisy set's ${f3(QUAL.noisy192.bestVal)}. Random noise acted like throwing 40% of the rows away.`}</p>
        <p>{`The honest limit is the kind of noise. Random wrong tokens are the mild kind; wrong-but-consistent answers (a wrong fact repeated, a style you do not want) are learned as faithfully as right ones. Where small curated sets shine in practice, the effect is about format and style, not facts; the toy cannot show that. Data size alone, clean: ${SIZES.map((q) => `${q.n} rows ${pc(CLOSED(q.bestVal), 0)}`).join(', ')} of the gap closed.`}</p>
      </>
    ),
    stage: at(8, <QualityMovie />),
    takeaway: `Clean 48: ${f3(QUAL.clean48.bestVal)}; noisy 192: ${f3(QUAL.noisy192.bestVal)}; clean 192: ${f3(QUAL.clean192.bestVal)}; here quantity beat 40% random noise.`,
  },
  {
    title: 'Catastrophic forgetting, and replay',
    body: (
      <>
        <p>{`SFT must not break what pretraining built, so measure it: keep a held-out set from the old task and report its loss next to the new one. In the toy world the old task starts at its floor, ${f3(BASE0)}, so it can only go up. At the best epoch (${BEST_E}) it is ${f3(MAIN.base[BEST_E])} (+${f3(MAIN.base[BEST_E] - BASE0)}) while the new task is ${f3(MAIN.val[BEST_E])}. After ${MAX_E} epochs it is ${f3(MAIN.finBase)}, +${f3(MAIN.finBase - BASE0)}, or ${pc((MAIN.finBase - BASE0) / BASE0, 1)} worse.`}</p>
        <p>{`The picture of the two curves makes the trade clear: the new task improves only for a few epochs while the old one never improves, so every extra epoch is paid for in old skill. Replay mixes rows in the old style into the SFT set. Giving every mix the same 48 optimiser steps, 0, 16, 48 and 144 replay rows (0%, 25%, 50%, 75% of the rows) leave the old-task loss at ${REPLAY.map((r) => f3(r.finBase)).join(', ')} and the new-task loss at ${REPLAY.map((r) => f3(r.finVal)).join(', ')}. Replay protects the old task and costs a little of the new one: a dial, not a cure.`}</p>
        <p>{`The general problem, and the other ways to fight it (regularisation toward the old weights, adapters, keeping the base frozen), have their own lesson: `}<LL to="lc-continual-learning">continual learning</LL>{`. Adapters in particular are worked in `}<LL to="lc-lora-and-peft">LoRA and PEFT</LL>.</p>
      </>
    ),
    stage: at(9, <ForgetMovie />),
    takeaway: `Old task ${f3(BASE0)} → ${f3(MAIN.base[BEST_E])} at epoch ${BEST_E}, ${f3(MAIN.finBase)} at ${MAX_E}; 75% replay: ${f3(REPLAY[3].finBase)} old, ${f3(REPLAY[3].finVal)} new.`,
  },
  {
    title: 'Did it follow instructions? A win rate with an interval',
    body: (
      <>
        <p>{`A common check: show a judge two answers to the same prompt and count which wins. By hand, with 20 prompts: ${S11_EX.win} wins, ${S11_EX.tie} ties and ${S11_EX.loss} losses. Counting ties as half, the win rate is (${S11_EX.win} + ${f2(S11_EX.tie / 2, 1)}) / 20 = ${f3(rate(S11_EX))}. The spread is √(p(1 − p)/n) = ${f3(se(S11_EX))}, so a 95% interval is ±1.96 times that, ${ivl(S11_EX)}. It holds 0.5: twenty prompts cannot tell.`}</p>
        <Tex block>{String.raw`\text{win rate}=\frac{W+T/2}{n},\qquad \text{half-width}=1.96\sqrt{\frac{p(1-p)}{n}}`}</Tex>
        <p>{`In the toy, the judge is a stand-in: each model samples one token per context and the winner is the token with the higher true chance. With 200 prompts, a model trained on 384 rows against the untrained one gives ${r3(rate(WIN.bigVsBase.first))} ${ivl(WIN.bigVsBase.first)}, inside the noise. With 2,000 prompts (10 worlds pooled) it is ${r3(rate(WIN.bigVsBase.pooled))} ${ivl(WIN.bigVsBase.pooled)}, a real but small edge. The 48-row model, at its best epoch, gets ${r3(rate(WIN.tunedVsBase.pooled))} ${ivl(WIN.tunedVsBase.pooled)}: not distinguishable from the base even with 2,000, matching its small held-out gain. And 30 epochs against 6 on the same rows scores ${r3(rate(WIN.overVsTuned.pooled))} ${ivl(WIN.overVsTuned.pooled)}: overfitting shows up as a loss.`}</p>
        <p>{`To resolve a gap of 2 points at about one half you need 1.96² × 0.25 / 0.02² = ${ci(needN(0.5, 0.02))} prompts; 5 points need ${ci(needN(0.5, 0.05))}. Ties carry no information, and pooling worlds treats prompts as independent, which is a little optimistic. The preference-based methods that follow SFT are in `}<LL to="lc-dpo-and-preference-optimization">DPO and preference optimisation</LL>{`, and making the tuned model smaller is in `}<LL to="lc-knowledge-distillation">knowledge distillation</LL>.</p>
      </>
    ),
    stage: at(10, <WinMovie />),
    takeaway: `20 prompts: ${f3(rate(S11_EX))} ${ivl(S11_EX)}; 384 rows, 2,000 prompts: ${r3(rate(WIN.bigVsBase.pooled))} ${ivl(WIN.bigVsBase.pooled)}; ±2 points needs ${ci(needN(0.5, 0.02))}.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does SFT change in a base model?</dt><dd>Mostly behaviour, not knowledge: how to start an answer ({d(S1_START.base)} → {d(S1_START.tuned)} in our example), what comes next, and when to stop ({d(S1.pBase[5])} → {d(S1.pTuned[5])}). Same next-token loss as pretraining.</dd></dl>
        <dl className="lsn-qa"><dt>Why must the chat template match at serving time?</dt><dd>Markers frame every turn ({S2_TPL} of {S2_N} tokens in a one-turn chat) and the closing end marker is the only stop signal. A different template puts the model in an unpractised situation.</dd></dl>
        <dl className="lsn-qa"><dt>Averaging per token or per example?</dt><dd>Per token gives {f3(S3_TOKMEAN)} and favours long answers ({pc(S3_SHARE_B, 0)} of the weight in our pair); per example gives {f3(S3_EXMEAN)}. Add sums and counts across micro-batches and divide once.</dd></dl>
        <dl className="lsn-qa"><dt>What does packing change, and what must you add?</dt><dd>Waste falls from {pc(S4_WASTE_BATCH / S4_SLOTS_BATCH, 1)} to {pc(S4_WASTE_PACK / S4_SLOTS_PACK, 1)} in our example, but you need a block mask (blocks {S4_LEAK} of {S4_CAUSAL} pairs), per-example positions and no label across boundaries.</dd></dl>
        <dl className="lsn-qa"><dt>How many epochs and at what learning rate?</dt><dd>A few epochs at a peak around 2e-5 with warm-up and cosine decay is the usual shape; in our toy the best epoch was {BEST_E} and ranged {Math.min(...MAIN.perBest)} to {Math.max(...MAIN.perBest)} across worlds, so stop on held-out loss.</dd></dl>
        <dl className="lsn-qa"><dt>Quality or quantity?</dt><dd>Both matter; in our toy 4× the rows with 40% random noise still beat the small clean set ({f3(QUAL.noisy192.bestVal)} against {f3(QUAL.clean48.bestVal)}), but consistent errors would not wash out. Always deduplicate first.</dd></dl>
        <dl className="lsn-qa"><dt>How do you check for forgetting?</dt><dd>Report a held-out old-task loss next to the new one ({f3(BASE0)} → {f3(MAIN.finBase)} after {MAX_E} epochs here) and consider replay; see <LL to="lc-continual-learning">continual learning</LL>.</dd></dl>
        <dl className="lsn-qa"><dt>Is a win rate of 0.54 real?</dt><dd>Only with its interval and n: half-width 1.96√(p(1−p)/n), about ±{f3(1.96 * Math.sqrt(0.25 / 2000))} at 2,000 prompts. Cheaper ways to adapt: <LL to="lc-lora-and-peft">LoRA</LL>; next stages: <LL to="lc-dpo-and-preference-optimization">DPO</LL>, <LL to="lc-knowledge-distillation">distillation</LL>.</dd></dl>
      </>
    ),
    stage: at(11, <SheetMovie />),
    takeaway: 'Template, mean, packing, mixture, schedule, run, quality, forgetting, win rate.',
  },
];

export default function LcSupervisedFineTuning({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
void S4_BINS; void S4_PAD_BATCH; void S4_SLOTS_FIXED; void S4_SLOTS_PACK; void S4_ALLOWED; void S4_TOTAL; void S4_WASTE_FIXED; void S5_CAPPED_EP; void S5_EPOCHS; void S4_LEAK; void S1_PROD; void S1_RATIO; void LRS; void nOf; void c384; void S2_TURNS;
