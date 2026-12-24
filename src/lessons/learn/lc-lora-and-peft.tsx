import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BaMovie, CountMovie, FullMovie, GradMovie } from '../three/learn/LoraMoviesA';
import { ForgetMovie, MergeMovie, RankMovie, RunMovie } from '../three/learn/LoraMoviesB';
import { LrMovie, MaskMovie, ModsMovie, QMovie } from '../three/learn/LoraMoviesC';
import {
  AD_ALL, AD_QV, B_TRAIN, BF16_7B, EX, FROZEN7, FULL7, G0, G1, GB, G_AFTER1, G_AFTER2, H_BREAK, H_D, H_FULL, H_KK, H_LORA, LR, LR_TRY, L_ALL, L_ALL_R3, L_LORA_MAT, L_QV, L_R, L_R_ALL, MAIN, MB, N_TR, P7, Q4_7B, Q_ERR, Q_SC,
  SEEDS, S_ALL, S_MASKED, T_FULL, T_HEAD, T_RANK, T_W1, ADAPT_MB, ci, f2, f3, pc, nt,
} from '../three/learn/loraStoryData';

const FLOW = ['Frozen or trained', "W' = W + BA", 'Counting', 'First steps', 'Merge', 'The run', 'Forgetting', 'Rank', 'Learning rate', 'Matrices', 'QLoRA', 'Loss mask', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="LoRA and parameter-efficient fine-tuning flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;

const STEPS: LessonStep[] = [
  {
    title: 'Train everything, or freeze it',
    body: (
      <>
        <p className="lsn-definition"><b>Fine-tuning</b> continues training a pretrained model on a new task. <b>Parameter-efficient fine-tuning</b> (PEFT) does it while changing only a small number of values and leaving the rest of the weights frozen.</p>
        <p><b>In plain words:</b> instead of reprinting a whole textbook for each class, you keep the book as it is and hand out a short errata sheet.</p>
        <p>{`Take the small network used all through this lesson: one ${32} × ${16} weight matrix W1 (${T_W1} weights) and an output head of ${T_HEAD}. Fine-tuning everything trains ${T_FULL} values. Training only the head trains ${T_HEAD} and leaves the ${T_W1} untouched. The cost is not only the count. A value that is trained needs its weight, its gradient and the optimiser's two running averages, about ${B_TRAIN} bytes in the usual mixed-precision recipe; a frozen value needs just its 2-byte weight. That is ${ci(T_FULL * B_TRAIN)} bytes against ${ci(T_W1 * 2 + T_HEAD * B_TRAIN)}.`}</p>
        <p>{`At 7 billion weights the same arithmetic gives ${f2(FULL7 / GB, 0)} GB to train everything, and ${f2(FROZEN7 / GB, 0)} GB for a frozen base. The rest of the lesson is about a way of training a small number of new values that can still change what the model does. The general training loop is in `}<L to="deep-learning/training-deep-networks">training deep networks</L>{` and the memory side of big runs in `}<L to="mlops/gpu-and-distributed-training">GPU and distributed training</L>.</p>
      </>
    ),
    stage: at(0, <FullMovie />),
    takeaway: `Everything: ${T_FULL} values, ${ci(T_FULL * B_TRAIN)} bytes. Frozen base: ${f2(FROZEN7 / GB, 0)} GB instead of ${f2(FULL7 / GB, 0)} GB at 7 billion.`,
  },
  {
    title: "A low-rank update: W' = W + BA",
    body: (
      <>
        <p className="lsn-definition"><b>LoRA</b> (low-rank adaptation) leaves a weight matrix W frozen and learns two thin matrices, B (d × r) and A (r × k), whose product BA is added to W. The number r is the <b>rank</b>.</p>
        <Tex block>{String.raw`W' = W + \frac{\alpha}{r}\, B A, \qquad B \in \mathbb{R}^{d\times r},\; A \in \mathbb{R}^{r\times k}`}</Tex>
        <p>{`Here it is on a matrix small enough to see. W is 4 × 6, so ${H_D * H_KK} weights. Let r = 1, B = (1, 2, 0, −1)ᵀ and A = (2, 0, 1, −1, 0, 3). Each entry of BA is one number from B times one from A: the first entry is 1 × 2 = 2, the third is 1 × 1 = 1, the fourth is 1 × −1 = −1. Row 2 is 2 times A, row 3 is 0 times A, row 4 is −1 times A. Adding BA to W row by row, (1, 0, 2, −1, 0, 1) + (2, 0, 1, −1, 0, 3) = (3, 0, 3, −2, 0, 4), and so on, gives the new matrix W'. Only B and A, ${H_D} + ${H_KK} = ${H_D + H_KK} numbers, were trained.`}</p>
        <p>{`The picture shows what the constraint means: every row of BA is the same row A scaled, so the update is rank 1, and with r = 2 it is a sum of two such pieces. The update cannot be an arbitrary ${H_D} × ${H_KK} change; it can only move the weights along r directions. That limit is the price and the saving, and the next steps measure both. Matrix rank itself is explained in `}<L to="mathematics-for-ai/linear-algebra">linear algebra</L>.</p>
      </>
    ),
    stage: at(1, <BaMovie />),
    takeaway: "Each row of BA is A times a number from B: rank 1, from 10 trained values instead of 24.",
  },
  {
    title: 'Counting the saving',
    body: (
      <>
        <p>{`The count is d · k for a full update and r · (d + k) for LoRA. On the 4 × 6 matrix: ${H_FULL} against ${H_LORA(1)} at r = 1, ${H_LORA(2)} at r = 2, and ${H_LORA(3)} at r = 3, which is more than the matrix has. The break-even is r = ${H_FULL} / ${H_D + H_KK} = ${f2(H_BREAK, 1)}: LoRA only saves while the rank stays below it. On a small matrix that is barely any room.`}</p>
        <p>{`Large matrices are different, because d · k grows with the product of the sides and r · (d + k) with their sum. The ${T_W1}-weight matrix of the run needs ${T_RANK.join(', ')} values at r = 1, 2, 4, 8. A 4096 × 4096 matrix has ${ci(4096 * 4096)} weights; at r = ${L_R} the update has ${L_R} × (4096 + 4096) = ${ci(L_LORA_MAT)}, which is ${pc(L_LORA_MAT / (4096 * 4096), 2)}. Adapting just q and v in 32 layers gives ${ci(L_QV)} values, ${pc(L_QV / P7, 2)} of a 7-billion-weight model. Those sizes are an example of a 7B-class model, not a measurement of a particular one.`}</p>
      </>
    ),
    stage: at(2, <CountMovie />),
    takeaway: `d·k = 24 against r(d + k) = 10, 20, 30; at 4096 × 4096 and r = 16 it is ${pc(L_LORA_MAT / (4096 * 4096), 2)}.`,
  },
  {
    title: 'The first steps: why B starts at zero',
    body: (
      <>
        <p>{`One training row, worked in full. W is 2 × 3, the input is x = (1, 2, −1), the target is y = (3, 1), the scale is α/r = 2 and the loss is ½ · |h − y|². A = (1, 1, 0.5), B = (0, 0). First Ax = 1 + 2 − 0.5 = ${nt(G0.ax)}. The output is h = Wx + 2 · B · (Ax) = (0, 2), because B is zero, so the loss is ${nt(G0.loss)} and the error e = h − y = (−3, 1).`}</p>
        <p>{`Only B and A receive gradients. For B it is 2 · e · (Ax) = (−15, 5). For A it is 2 · (Bᵀe) · xᵀ, and since B = 0 this is zero: A cannot move in step 1. With learning rate 0.02, B becomes (0.3, −0.1), the output becomes (1.5, 1.5) and the loss falls from ${nt(G0.loss)} to ${nt(G_AFTER1.loss)}. In step 2 Bᵀe = −0.5 is no longer zero, so A moves too, to (${G1.A1.map(nt).join(', ')}), B to (${G1.B1.map(nt).join(', ')}), and the loss is ${f3(G_AFTER2.loss)}.`}</p>
        <p>The pattern explains the usual start. If A and B were both zero, both gradients would be zero for ever. With B at zero and A random, the update BA is zero at the first step, so the model begins exactly as the pretrained one, yet B already has a gradient and learning starts at once. W received no gradient at any point, so it needs no optimiser state.</p>
      </>
    ),
    stage: at(3, <GradMovie />),
    takeaway: `Step 1 moves B only (loss ${nt(G0.loss)} to ${nt(G_AFTER1.loss)}); step 2 moves both (${f3(G_AFTER2.loss)}).`,
  },
  {
    title: 'The scale, and folding the adapter in',
    body: (
      <>
        <p>{`Take the result of step 1: B = (0.3, −0.1)ᵀ, A = (1, 1, 0.5), scale 2. Then BA has rows (0.3, 0.3, 0.15) and (−0.1, −0.1, −0.05); times the scale the update is ΔW = ((0.6, 0.6, 0.3), (−0.2, −0.2, −0.1)), and W' = W + ΔW = ((1.6, 0.6, 1.3), (−0.2, 0.8, −0.1)). Run the input through the two paths. The bypass gives Wx + 2 · B · (Ax) = (0, 2) + (1.5, −0.5) = (1.5, 1.5). The merged matrix gives W'x = (1.6 + 1.2 − 1.3, −0.2 + 1.6 + 0.1) = (1.5, 1.5). The same answer, so after training the adapter can be added into W once and the model runs at exactly its old speed.`}</p>
        <p>{`The factor α/r is a fixed constant that sets how strongly the adapter speaks. A common habit is to set α = 2r, so the scale stays 2 whatever rank you try (r = 1 with α = 2, r = 4 with α = 8, r = 16 with α = 32). The other use of the separation is to keep adapters apart: one frozen base of ${f2(FROZEN7 / GB, 0)} GB, and an adapter of ${ci(L_QV)} values in 16 bit is ${f2(ADAPT_MB(L_QV), 1)} MB, so three tasks cost ${f2(ADAPT_MB(L_QV) * 3, 1)} MB on top of the base and each request can pick its own.`}</p>
      </>
    ),
    stage: at(4, <MergeMovie />),
    takeaway: "Bypass (1.5, 1.5) = merged W'x (1.5, 1.5): fold it in, or keep adapters swappable.",
  },
  {
    title: 'A seeded fine-tuning run',
    body: (
      <>
        <p className="lsn-definition">The <b>loss</b> here is the mean squared error between what the model says and the target, averaged over rows. Lower is better.</p>
        <p>{`To see the methods side by side there is a small seeded world. A network with a 32 × 16 matrix W1 and a head is the pretrained model. Task B is the same function with W1 shifted by a change of rank 2. There are ${N_TR} noisy training rows and 400 clean test rows, and every number below is the mean of ${SEEDS} such worlds. By hand, on four test rows, the frozen model's squared errors are ${EX.rows.map((_, i) => f3((EX.frozen[i] - EX.yB[i]) ** 2)).join(', ')}; the loss is their mean, and over all rows and worlds it is ${f3(MAIN.frozen.teB[0])}.`}</p>
        <p>{`After 300 Adam steps the test loss on task B is ${f3(MAIN.full.finB)} for full fine-tuning, ${f3(MAIN.head.finB)} for the head alone, and ${f3(MAIN.r1.finB)}, ${f3(MAIN.r2.finB)}, ${f3(MAIN.r4.finB)}, ${f3(MAIN.r8.finB)} for LoRA at r = 1, 2, 4, 8. Every LoRA run starts at the frozen loss, because B is zero. Full fine-tuning drives the training loss to ${f3(MAIN.full.finTr)}: with 544 values and ${N_TR} rows it memorises, and its test loss is worse than LoRA's. That is the textbook picture, with a caveat: the spread across worlds is about ±${f2(MAIN.r2.finBsd, 2)}, so the gap between LoRA and full is clear but the gaps between the LoRA ranks are not.`}</p>
      </>
    ),
    stage: at(5, <RunMovie />),
    takeaway: `Test loss on B: frozen ${f3(MAIN.frozen.teB[0])}, full ${f3(MAIN.full.finB)}, LoRA r=2 ${f3(MAIN.r2.finB)}.`,
  },
  {
    title: 'Does LoRA forget less?',
    body: (
      <>
        <p>{`Task A is what the pretrained model already did, so its loss on A starts at 0. After a full fine-tune the same four test rows no longer give the task-A answers: on row 1 the target is ${f3(EX.yA[0])} and the tuned model says ${f3(EX.full[0])}, so the error is (${f3(EX.full[0])} − ${f3(EX.yA[0])})² = ${f3((EX.full[0] - EX.yA[0]) ** 2)}. A and B disagree by ${f3(MAIN.frozen.teB[0])} of loss on average, so a model that has learned B must be away from A.`}</p>
        <p>{`The honest result of these runs is that LoRA did not forget less. Loss on task A afterwards was ${f3(MAIN.full.finA)} for full fine-tuning and ${f3(MAIN.r1.finA)}, ${f3(MAIN.r2.finA)}, ${f3(MAIN.r8.finA)} for LoRA at r = 1, 2, 8: not lower. Only the head-only run, which moves least, stayed closer to A (${f3(MAIN.head.finA)}), and it also learned task B worst. A common claim is that low-rank updates protect old skills; in this tiny world there is no such protection, since the tasks conflict directly and the methods that fit B well all left A. Real tasks overlap less and models are much larger, so this does not settle the question there. How forgetting is measured and reduced is the subject of `}<L to="deep-learning/continual-learning">continual learning</L>.</p>
      </>
    ),
    stage: at(6, <ForgetMovie />),
    takeaway: `Task A loss after tuning: full ${f3(MAIN.full.finA)}, LoRA r=2 ${f3(MAIN.r2.finA)}: no free protection here.`,
  },
  {
    title: 'Choosing the rank',
    body: (
      <>
        <p>{`The shift in this world is rank 2 by construction, so a rank above 2 has nothing more to find. The test loss on B was ${f3(MAIN.r1.finB)} at r = 1 (${MAIN.r1.params} values), ${f3(MAIN.r2.finB)} at r = 2 (${MAIN.r2.params}), ${f3(MAIN.r4.finB)} at r = 4 (${MAIN.r4.params}) and ${f3(MAIN.r8.finB)} at r = 8 (${MAIN.r8.params}). Training loss fell the other way: ${f3(MAIN.r1.finTr)}, ${f3(MAIN.r2.finTr)}, ${f3(MAIN.r4.finTr)}, ${f3(MAIN.r8.finTr)}.`}</p>
        <p>{`So a higher rank fits the training rows better and does not help on new ones: with ${MAIN.r8.params} values and ${N_TR} noisy rows, the extra directions mostly fit noise. Note that r = 1 matched r = 2 even though the true shift has rank 2; with this much noise the second direction is hard to tell from noise, and the spread (±${f2(MAIN.r2.finBsd, 2)}) is as large as that gap. A real task has no known rank. The practical rule is to sweep a few values, keep the smallest rank that reaches the quality you need, and remember that extra rank costs memory and gives more room to overfit when data is small.`}</p>
      </>
    ),
    stage: at(7, <RankMovie />),
    takeaway: `Training loss falls with rank (${f3(MAIN.r1.finTr)} to ${f3(MAIN.r8.finTr)}); test loss does not.`,
  },
  {
    title: 'Choosing the learning rate',
    body: (
      <>
        <p>{`Back to the one row of step 4, with B = 0 and dB = (−15, 5). A step of 0.02 puts B at (0.3, −0.1) and the output at (1.5, 1.5), loss ${nt(LR_TRY[0].loss)}. A step of 0.04 puts B at (0.6, −0.2) and the output at (3, 1), exactly the target, loss ${nt(LR_TRY[1].loss)}. A step of 0.1 puts B at (1.5, −0.5) and the output at (7.5, −0.5), loss ${nt(LR_TRY[2].loss)}, worse than the 5 we began with: it jumped over the target. Too small crawls, too large overshoots.`}</p>
        <p>{`On the seeded run (LoRA r = 2, Adam), the test loss on B was ${LR.map((l) => `${f3(l.finB)} at ${l.lr}`).join(', ')}. At 0.001 the model was still learning after 300 steps (training loss ${f3(LR[0].finTr)}); from 0.01 to 0.1 the results sit inside the spread of the worlds; at 0.3 training itself got worse (${f3(LR[5].finTr)}), a sign of instability. LoRA is usually run at a higher rate than full fine-tuning, because the trained values start at zero and are few, but that is a habit to test, not a rule; the optimisers themselves are in `}<L to="deep-learning/optimizers">optimizers</L>.</p>
      </>
    ),
    stage: at(8, <LrMovie />),
    takeaway: `lr 0.02: loss 1.25; 0.04: 0; 0.1: ${nt(LR_TRY[2].loss)}. Runs: flat from 0.01 to 0.1, unstable at 0.3.`,
  },
  {
    title: 'Which matrices get an adapter',
    body: (
      <>
        <p>{`A transformer layer has seven large matrices: the attention query, key, value and output, and three in the feed-forward block. Sizes of a 7B-class model, used here as an example: the four attention matrices are 4096 × 4096, the three feed-forward ones 11008 × 4096. At r = 16 an attention adapter has 16 × (4096 + 4096) = ${ci(L_LORA_MAT)} values and a feed-forward one 16 × (11008 + 4096) = ${ci(16 * (11008 + 4096))}. One layer with adapters on q and v alone has ${ci(2 * L_LORA_MAT)}; with all seven, ${ci(4 * L_LORA_MAT + 3 * 16 * (11008 + 4096))}. Over 32 layers that is ${ci(L_QV)} against ${ci(L_ALL)}, ${f2(L_ALL / L_QV, 1)} times as many.`}</p>
        <p>{`The count is a budget, and where it is spent is a choice. The same budget of about ${f2(L_QV / 1e6, 1)} million values buys q and v at r = ${L_R}, or all seven matrices at r = ${L_R_ALL} (${ci(L_ALL_R3)}). One is wider and thin, the other narrow and deep, and which wins depends on the task; the cheap way to find out is to try both on a small slice of data. The attention matrices themselves are explained in `}<L to="deep-learning/attention-transformers">attention and transformers</L>.</p>
      </>
    ),
    stage: at(9, <ModsMovie />),
    takeaway: `Per layer: q,v ${ci(2 * L_LORA_MAT)}; all seven ${ci(L_ALL / 32)}. Same budget: q,v at r=16 or all seven at r=3.`,
  },
  {
    title: 'QLoRA: freeze the base in 4 bits',
    body: (
      <>
        <p className="lsn-definition"><b>QLoRA</b> stores the frozen base weights in 4 bits and trains LoRA adapters on top, so the largest block of memory shrinks by about four times.</p>
        <p>{`The rounding, by hand, with a simplified symmetric grid of 15 levels. Eight weights: 0.42, −0.13, 0.05, −0.91, 0.27, 0.66, −0.38, 0.09. The largest size is 0.91, so the scale is 0.91 / 7 = ${nt(Q_SC)}. Each weight divided by 0.13 and rounded gives 3, −1, 0, −7, 2, 5, −3, 1. Those eight small integers fit in 4 bits each, 4 bytes in all, plus one scale. Multiplying back gives 0.39, −0.13, 0, −0.91, 0.26, 0.65, −0.39, 0.13: every weight is off by at most ${f3(Q_SC / 2)}, and the largest error here is ${f2(Math.max(...Q_ERR), 2)}. Real 4-bit formats place their levels differently, so read this as the idea, not the exact scheme.`}</p>
        <p>{`Now the memory for 7 billion weights. In 16 bit the base is ${f2(BF16_7B / GB, 0)} GB. At half a byte each it is ${f2((P7 * 0.5) / GB, 1)} GB, and storing one 4-byte scale per ${64} weights adds ${f2((P7 * 4 / 64) / GB, 2)} GB, so the base is about ${f2(Q4_7B / GB, 2)} GB. The adapters stay in 16 bit and are the only trained part: ${ci(L_QV)} values at ${B_TRAIN} bytes is ${f2(AD_QV / MB, 0)} MB for q and v, or ${f2(AD_ALL / MB, 0)} MB for all seven. A run then needs about ${f2((Q4_7B + AD_QV) / GB, 2)} GB for weights and adapter state, against ${f2((BF16_7B + AD_QV) / GB, 1)} GB for LoRA on a 16-bit base. Activations and optimiser paging are not in that figure. The details of the method are on the `}<L to="training-fine-tuning/qlora">QLoRA page</L>.</p>
      </>
    ),
    stage: at(10, <QMovie />),
    takeaway: `4-bit base ${f2(Q4_7B / GB, 2)} GB plus ${f2(AD_QV / MB, 0)} MB of adapters, against ${f2(BF16_7B / GB, 0)} GB in 16 bit.`,
  },
  {
    title: 'What the adapter trains on',
    body: (
      <>
        <p className="lsn-definition"><b>Supervised fine-tuning</b> (SFT) trains on rows of prompt and answer. The loss is usually counted on the answer tokens only; the prompt tokens are <b>masked</b>.</p>
        <p>{`One row of 10 tokens: Q : 2 + 2 ? A : 4 <end>. The prompt is the first 8 tokens and the answer is "4" and the end token. Suppose the model gives the true next token the chances 0.20 and 0.50 (made-up numbers). The loss for a token is −ln p, so −ln 0.20 = ${f3(-Math.log(0.2))} and −ln 0.50 = ${f3(-Math.log(0.5))}. Masked, the row's loss is their mean: ${f3(S_MASKED)}. Unmasked, the 8 prompt tokens add ${f3(S_ALL * 10 - (-Math.log(0.2) - Math.log(0.5)))} and the mean over 10 tokens is ${f3(S_ALL)}. The lower number is not better; what changes is where the gradient comes from. With the mask, the adapter is trained to produce the answer given the prompt, and not to predict the prompt itself.`}</p>
        <p>{`The end token matters too: without it in the data, the model never learns when to stop. The same loss trains full fine-tuning, LoRA and QLoRA alike; only which values move differs. Training on pairs of better and worse answers is the next stage, in `}<L to="training-fine-tuning/dpo-and-preference-optimization">DPO</L>{`, and learning from a reward in `}<L to="reinforcement-learning/advanced-rl">advanced RL</L>{`. The data side is on the `}<L to="training-fine-tuning/supervised-fine-tuning">SFT page</L>.</p>
      </>
    ),
    stage: at(11, <MaskMovie />),
    takeaway: `Masked loss ${f3(S_MASKED)} against unmasked ${f3(S_ALL)}: the mask decides which tokens teach.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does LoRA do, and why is it cheaper?</dt><dd>It freezes W and learns B (d × r) and A (r × k), adding BA to W. A full update has d · k values, LoRA has r · (d + k): at 4096 × 4096 and r = 16 that is {ci(L_LORA_MAT)}, {pc(L_LORA_MAT / (4096 * 4096), 2)} of the matrix. Frozen weights need no gradient or optimiser state.</dd></dl>
        <dl className="lsn-qa"><dt>Why is B initialised to zero and A random?</dt><dd>Zero in B makes BA = 0, so training starts from the pretrained model. A random A keeps the gradient of B non-zero from step 1; if both were zero, both gradients would be zero for ever.</dd></dl>
        <dl className="lsn-qa"><dt>What is α/r and how do you deploy the adapter?</dt><dd>A fixed scale on the update; setting α = 2r keeps it at 2 for any rank. After training you can add (α/r)BA into W for no extra latency, or keep adapters separate and swap them per request on one shared base.</dd></dl>
        <dl className="lsn-qa"><dt>How do you pick the rank and the learning rate?</dt><dd>Sweep both. In the seeded runs training loss fell with rank ({f3(MAIN.r1.finTr)} to {f3(MAIN.r8.finTr)}) while test loss did not, and learning rates from 0.01 to 0.1 were level while 0.3 was unstable. Keep the smallest rank that works.</dd></dl>
        <dl className="lsn-qa"><dt>Does LoRA prevent forgetting?</dt><dd>Not by itself. In these runs LoRA left task A as far as full fine-tuning did ({f3(MAIN.r2.finA)} against {f3(MAIN.full.finA)}), because the tasks conflicted. It limits how the weights can move, which is not the same as protecting old skills.</dd></dl>
        <dl className="lsn-qa"><dt>What does QLoRA add, and what does SFT loss masking do?</dt><dd>QLoRA stores the frozen base in 4 bits ({f2(Q4_7B / GB, 1)} GB instead of {f2(BF16_7B / GB, 0)} GB at 7 billion) and trains 16-bit adapters on it. Masking counts the loss only on answer tokens, so the gradient teaches the answer given the prompt.</dd></dl>
      </>
    ),
    stage: at(12, <FullMovie />),
    takeaway: 'Frozen base, BA update, counts, B = 0 start, merge, rank and rate by sweep, QLoRA, loss mask.',
  },
];

export default function LcLoraAndPeft({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
void FROZEN7; void LR_TRY; void T_FULL; void FULL7;
