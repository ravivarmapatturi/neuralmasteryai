import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DarkMovie, LossMovie, SizeMovie, SqMovie, TempMovie } from '../three/learn/KdMoviesA';
import { DataMovie, RunMovie, SweepMovie } from '../three/learn/KdMoviesB';
import { CostMovie, FrMovie, HidMovie, SeqMovie } from '../three/learn/KdMoviesC';
import {
  AS, BATCH, EX, CE_HARD, C_BREAK, C_GEN_H, C_SAVE, C_SERVE_S, C_SERVE_T, DEV_S, DEV_T, EX_L, GB, G_RAW, G_SCALED, H1, H4, HARD_BEST, HARD_BEST_STEP, H_MSE, H_MSE1, KL2, L_KD, L_SOFT, MAIN, MEM_S, MEM_T, M_FWD_C, M_FWD_D, M_REV_C, M_REV_D,
  NS, N_STUDENT, N_TEACHER, ORACLE, P1, P2, P4, P_S, P_T, Q_CE_SEQ, Q_KL_FULL, RATIO_DOG_CAR, SEEDS, STEP_S, STEP_T, TEACHER, TOK_S, TOK_T, TS, ci, f2, f3, nt, pc,
} from '../three/learn/kdStoryData';

const FLOW = ['Why shrink', 'Temperature', 'Dark knowledge', 'The loss', 'Why T²', 'The run', 'T and α', 'Data size', 'Hidden layer', 'Written answers', 'Two KLs', 'Cost', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Knowledge distillation flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>;
const d3 = (x: number) => f3(x).replace(/^0\./, '.');
const bestA = AS.reduce((a, r) => (r.nll < a.nll ? r : a));
const at0 = AS[0], at03 = AS.find((r) => r.alpha === 0.3) ?? AS[1], at07 = AS.find((r) => r.alpha === 0.7) ?? AS[3];

const STEPS: LessonStep[] = [
  {
    title: 'A big model, a small model, and a bill',
    body: (
      <>
        <p className="lsn-definition"><b>Knowledge distillation</b> trains a small <b>student</b> model to imitate a large <b>teacher</b>, so that you can serve the small one and keep much of what the big one knows.</p>
        <p><b>In plain words:</b> instead of making a new apprentice learn only from the answer key, let them watch a master work and copy how the master weighs the options.</p>
        <p>{`Start with the reason it is worth doing, in numbers. Take a teacher with ${f2(P_T / 1e9, 0)} billion weights and a student with ${f2(P_S / 1e9, 0)} billion, both stored at 2 bytes per weight. That is ${f2(MEM_T / GB, 0)} GB against ${f2(MEM_S / GB, 0)} GB. If one device holds 80 GB (an assumption), the student fits on ${DEV_S} device and the teacher needs ${DEV_T}. Generating text mostly means reading every weight once per step, so with an assumed 2 TB/s of memory bandwidth a teacher step takes ${f2(STEP_T * 1000, 0)} ms across its ${DEV_T} devices and a student step ${f2(STEP_S * 1000, 0)} ms on one. These are round example sizes, not a measurement of any particular model.`}</p>
        <p>{`The catch is quality. A small model trained alone on hard labels usually ends up worse than the big one, so the question of the lesson is what else the student can learn from. The second scene lists three things the teacher can hand over: its probabilities for every class, the activations inside its layers, and the text it writes. Each gets its own step, always starting with one small example worked by hand. The lesson on `}<L to="/lessons/lc-lora-and-peft">LoRA and PEFT</L>{` shrinks the cost of training instead of the model; the two ideas stack.`}</p>
      </>
    ),
    stage: at(0, <SizeMovie />),
    takeaway: `Student: ${f2(MEM_S / GB, 0)} GB on ${DEV_S} device, ${f2(STEP_S * 1000, 0)} ms a step; teacher: ${f2(MEM_T / GB, 0)} GB on ${DEV_T}, ${f2(STEP_T * 1000, 0)} ms.`,
  },
  {
    title: 'Softening a probability with a temperature',
    body: (
      <>
        <p className="lsn-definition">The <b>temperature</b> T is a number you divide the logits by before the softmax. T = 1 is the ordinary softmax; a larger T flattens the result.</p>
        <Tex block>{String.raw`p_i^{(T)} = \frac{e^{z_i / T}}{\sum_j e^{z_j / T}}`}</Tex>
        <p>{`The example is a five-word guess for "the small ___ purred": cat, kitten, dog, car, idea, with teacher logits 4.0, 3.2, 1.2, −1.0, −2.0 (the same ones as on the knowledge-distillation page). At T = 1 each logit goes through e^z, giving 54.60, 24.53, 3.32, 0.37, 0.14, which add up to 82.95; dividing gives ${P1.map(d3).join(', ')}. The teacher is nearly sure of cat and crushes the last two words to about a third of a percent.`}</p>
        <p>{`Now halve the logits first. At T = 2 they become 2.0, 1.6, 0.6, −0.5, −1.0, the exponentials add up to 15.14, and the chances are ${P2.map(d3).join(', ')}. The order has not changed and nothing was learned; the same belief is just spoken less loudly. At T = 4 it is ${P4.map(d3).join(', ')}. The second scene shows the whole dial: as T goes towards 0 the answer becomes the hard label, and as T grows it tends to one fifth each.`}</p>
      </>
    ),
    stage: at(1, <TempMovie />),
    takeaway: `Same logits, three softnesses: cat gets ${d3(P1[0])}, ${d3(P2[0])}, ${d3(P4[0])} at T = 1, 2, 4.`,
  },
  {
    title: 'What the wrong answers say',
    body: (
      <>
        <p className="lsn-definition"><b>Dark knowledge</b> is the information in how a teacher spreads probability over the wrong answers.</p>
        <p>{`A hard label for this row is "cat 1, everything else 0". It says that kitten, dog, car and idea are all equally wrong. The teacher says otherwise. Leave out cat and look at the other four at T = 1: kitten ${d3(P1[1])}, dog ${d3(P1[2])}, car ${d3(P1[3])}, idea ${d3(P1[4])}. Those four add up to ${d3(1 - P1[0])}; rescaled to add to one they become a small distribution of their own. Dog is ${f2(RATIO_DOG_CAR[0], 1)} times as likely as car at T = 1, ${f2(RATIO_DOG_CAR[1], 1)} times at T = 2 and ${f2(RATIO_DOG_CAR[2], 1)} times at T = 4, which is the temperature dial acting on exactly that ratio.`}</p>
        <p>{`Counted in bits, the ranking among the four wrong words carries ${f2(H1, 2)} bits at T = 1 out of a possible 2, and ${f2(H4, 2)} bits at T = 4, while a hard label carries none. The teacher is saying that a kitten is a near miss and an idea is nonsense, on every training row, including rows whose true word is something else entirely. That is what a student cannot get from labels, and why a higher temperature helps: at T = 1 the tail is so close to zero that the student's loss hardly notices it.`}</p>
      </>
    ),
    stage: at(2, <DarkMovie />),
    takeaway: `Wrong-word ranking: ${f2(H1, 2)} bits at T = 1, ${f2(H4, 2)} at T = 4, none in a hard label.`,
  },
  {
    title: 'The distillation loss, worked on one example',
    body: (
      <>
        <p className="lsn-definition">The <b>distillation loss</b> mixes two terms: the usual cross-entropy on the hard label, and a KL divergence between the teacher's and the student's softened distributions.</p>
        <Tex block>{String.raw`L = \alpha \cdot \mathrm{CE}\big(y,\, p_s\big) + (1-\alpha)\cdot T^2 \cdot \mathrm{KL}\big(p_t^{(T)} \,\|\, p_s^{(T)}\big)`}</Tex>
        <p>{`Here α weights the hard term. (Some write it the other way round, with α on the soft term; the lesson sticks to this one, and the sweep later shows which end works.) Take made-up student logits 1.0, 0.5, 0.0, 0.2, −0.5, a hard label of cat, T = 2 and α = 0.3. At T = 1 the student gives cat ${d3(Math.exp(-CE_HARD))}, so the hard term is −ln ${d3(Math.exp(-CE_HARD))} = ${f3(CE_HARD)}. At T = 2 the teacher says ${P2.map(d3).join(', ')} and the student says something much flatter; the KL, a sum of teacher chance times ln(teacher over student), comes to ${f3(KL2)}. Times T² = 4 that is ${f3(L_SOFT)}. The total is 0.3 × ${f3(CE_HARD)} + 0.7 × ${f3(L_SOFT)} = ${f3(L_KD)}.`}</p>
        <p>{`KL is zero only when the two distributions are equal, and it never goes negative as a whole, although single terms can: the second scene lists them word by word. The words where the teacher puts much more than the student, cat and kitten here, are where the cost sits. Cross-entropy and KL are covered in `}<L to="/lessons/lc-loss-functions">loss functions</L>{`; the KL here is the same quantity with the teacher in the role of the target.`}</p>
      </>
    ),
    stage: at(3, <LossMovie />),
    takeaway: `One example: hard term ${f3(CE_HARD)}, soft term ${f3(L_SOFT)}, loss ${f3(L_KD)}.`,
  },
  {
    title: 'Why the soft term is multiplied by T²',
    body: (
      <>
        <p>{`The gradient of the KL with respect to the student's logit i is (p_s,i − p_t,i) / T, with both probabilities taken at temperature T. Raising T has two effects: the two distributions get closer, so the difference shrinks, and the explicit 1/T divides again. Worked on the same pair of logit vectors, the size of that gradient vector is ${f3(G_RAW[0])} at T = 1, ${f3(G_RAW[1])} at T = 2, ${f3(G_RAW[2])} at T = 4 and ${f3(G_RAW[3])} at T = 8, a drop by a factor of ${f2(G_RAW[0] / G_RAW[3], 0)}. The hard term's gradient does not depend on T at all, so without a fix a high temperature would make the soft term nearly disappear from the sum.`}</p>
        <p>{`Multiplying the loss by T² multiplies the gradient by the same amount, and the sizes become ${G_SCALED.map(f3).join(', ')}. That is much closer to level than the raw numbers but it is not exactly flat: from T = 1 to T = 8 it still rises by a factor of ${f2(G_SCALED[3] / G_SCALED[0], 1)}. The 1/T² rule is a high-temperature approximation, derived on the knowledge-distillation page, and here the logits are not small compared with T. What T² buys is that α and T can be tuned without one of them silently switching the other off.`}</p>
      </>
    ),
    stage: at(4, <SqMovie />),
    takeaway: `Plain gradient size falls ${f2(G_RAW[0] / G_RAW[3], 0)}× from T = 1 to 8; with T² it changes ${f2(G_SCALED[3] / G_SCALED[0], 1)}×.`,
  },
  {
    title: 'A seeded run: hard labels against distillation',
    body: (
      <>
        <p className="lsn-definition">The <b>test loss</b> here is −ln of the chance the model gives the true class, averaged over rows. Lower is better; a model that assigns the right class 1 in 10 scores ln 10 = 2.30.</p>
        <p>{`To compare the two ways of teaching, there is a seeded world. A hidden "oracle" network defines the real chances of 10 classes for inputs of 20 numbers, and labels are sampled from those chances, so they are noisy: even the oracle gets only ${pc(ORACLE.acc, 1)} right. A teacher with 64 hidden units is trained on ${ci(N_TEACHER)} labelled rows (stopped early, at 40 steps: left to run to 400 it memorised the noise and scored worse than the distilled student). A student with 8 hidden units gets only ${N_STUDENT} rows, either with their labels or with the teacher's probabilities on the same rows. Every number is the mean of ${SEEDS} such worlds.`}</p>
        <p>{`By hand, on three test rows of one world, the first scene shows the chance each model gives the true class: on the first row the teacher gives ${d3(EX.teacher[0][EX.y[0]])}, the hard-label student ${d3(EX.hard[0][EX.y[0]])} and the distilled student ${d3(EX.kd[0][EX.y[0]])}; three rows are an illustration, not a result. Over all worlds the picture is the textbook one. The hard-label student ends at test loss ${f3(MAIN.hard.nll)} and accuracy ${pc(MAIN.hard.acc, 1)}, having fit its own rows to ${pc(MAIN.hard.trainAcc, 0)}: it memorised. The distilled student ends at ${f3(MAIN.kd.nll)} and ${pc(MAIN.kd.acc, 1)}, against the teacher's ${f3(TEACHER.nll)} and ${pc(TEACHER.acc, 1)}, and it beat the hard-label student in ${MAIN.kd.wins} of ${SEEDS} worlds. Some of the loss gap is overfitting, so check it fairly: the hard-label curve was at its best at step ${HARD_BEST_STEP} with ${f3(HARD_BEST)}, and even that is worse than the distilled student's end point. The distilled student also came close to the teacher but did not pass it. The seeded spread is about ±${f2(MAIN.kd.nllSd, 2)}.`}</p>
      </>
    ),
    stage: at(5, <RunMovie />),
    takeaway: `Test loss: hard ${f3(MAIN.hard.nll)}, distilled ${f3(MAIN.kd.nll)}, teacher ${f3(TEACHER.nll)}; accuracy ${pc(MAIN.hard.acc)} against ${pc(MAIN.kd.acc)}.`,
  },
  {
    title: 'Choosing T and α',
    body: (
      <>
        <p>{`On the one example of step 4 the nine combinations are in the first scene. With α = 1 the loss is the hard term alone, ${f3(EX_L[0][2])} whatever T is, since the teacher is ignored. With α = 0 it is the soft term alone and it grows with T: ${f3(EX_L[0][0])}, ${f3(EX_L[1][0])}, ${f3(EX_L[2][0])} at T = 1, 2, 4, partly because of T². A loss value only measures how far the student is from its targets; it is not a quality score, so the choice has to come from a held-out set.`}</p>
        <p>{`On the seeded runs, at α = 0.3, the test loss is ${TS.map((r) => `${f3(r.nll)} at T = ${r.T}`).join(', ')}. Going from 1 to 4 helps and beyond 4 nothing is distinguishable inside the ±${f2(MAIN.kd.nllSd, 2)} spread. The α sweep at T = 4 is more surprising: ${AS.map((r) => `${f3(r.nll)} at α = ${nt(r.alpha)}`).join(', ')}. In this world the best α was ${nt(bestA.alpha)}, no hard label at all, and every step towards the hard label made the student worse. Here the labels are noisy samples while the teacher's probabilities are a smoothed estimate, which is one reason; with clean labels the mix is often better, and this experiment does not test that. The common default of mixing both is a place to start the sweep, not a result.`}</p>
      </>
    ),
    stage: at(6, <SweepMovie />),
    takeaway: `T beyond 4 did not matter; α = ${nt(bestA.alpha)} was best (${f3(at0.nll)}), α = 0.3 gave ${f3(at03.nll)}, α = 0.7 ${f3(at07.nll)}.`,
  },
  {
    title: 'How much labelled data the student has',
    body: (
      <>
        <p>{`Why should soft targets help at all? A count gives a hint. Each of the ${N_STUDENT} labelled rows hands the student one number, a class id, on the hard route. The teacher hands over 10 chances for the same row, so ${N_STUDENT} rows carry ${ci(N_STUDENT * 10)} numbers, and ${ci(N_STUDENT * 9)} of them describe wrong classes. If that matters, the gap should be widest when rows are scarce and close as they become plentiful.`}</p>
        <p>{`That is what the runs show, with a caveat. With ${NS[0].n} rows the test loss is ${f3(NS[0].hard.nll)} for hard labels and ${f3(NS[0].kd.nll)} distilled (accuracy ${pc(NS[0].hard.acc, 0)} and ${pc(NS[0].kd.acc, 0)}); with ${NS[2].n} rows it is ${f3(NS[2].hard.nll)} and ${f3(NS[2].kd.nll)}; with ${NS[4].n} rows ${f3(NS[4].hard.nll)} and ${f3(NS[4].kd.nll)}. The gap narrows but has not closed at ${NS[4].n}: the hard-label student's loss is still ${f2(NS[4].hard.nll - NS[4].kd.nll, 2)} higher and its accuracy ${pc(NS[4].kd.acc - NS[4].hard.acc, 0)} lower. The caveat is that the teacher was trained on ${ci(N_TEACHER)} labelled rows. Distillation moves what the teacher learned from that larger set to the student; it does not create information from nothing, and without a good teacher there is nothing to move.`}</p>
      </>
    ),
    stage: at(7, <DataMovie />),
    takeaway: `Gap in test loss: ${f2(NS[0].hard.nll - NS[0].kd.nll, 2)} at ${NS[0].n} rows, ${f2(NS[2].hard.nll - NS[2].kd.nll, 2)} at ${NS[2].n}, ${f2(NS[4].hard.nll - NS[4].kd.nll, 2)} at ${NS[4].n}.`,
  },
  {
    title: 'Matching a hidden layer',
    body: (
      <>
        <p className="lsn-definition"><b>Hidden-state distillation</b> adds a loss that makes a student layer's activations resemble a teacher layer's, usually through a small learned projection when their sizes differ.</p>
        <p>{`One layer, worked by hand. The student's hidden vector has 2 numbers, (0.5, −1.0), the teacher's has 3, (0.8, −0.4, 0.2). A projection P with rows (1, 0), (0, 1), (1, 1) lifts the student's vector to (0.5, −1.0, −0.5). The difference from the teacher is (−0.3, −0.6, −0.7), so the mean squared error is (0.09 + 0.36 + 0.49) / 3 = ${f3(H_MSE)}. The gradient on the student vector is Pᵀ times 2/3 of the difference, (−0.667, −0.867); a step of 0.5 moves it to (0.833, −0.567), and the error drops to ${f3(H_MSE1)}. In a real network P is learned along with the student, and the gradient flows into every earlier layer.`}</p>
        <p>{`The second scene shows the usual pairing when the student is shallower: the student's 8 layers are compared with teacher layers 4, 8, ..., 32. On the seeded runs the effect is small: with hard labels the hidden-layer term changed the test loss from ${f3(MAIN.hard.nll)} to ${f3(MAIN.feat.nll)}, which is nothing, and it was better in ${MAIN.feat.wins} of ${SEEDS} worlds, no better than a coin. Together with soft targets it went from ${f3(MAIN.kd.nll)} to ${f3(MAIN.both.nll)}, inside the ±${f2(MAIN.kd.nllSd, 2)} spread. Here the student's 8 hidden units are matched to one 64-unit layer and the output probabilities already carry most of what there is to carry. Deeper students with many layers are where this term is usually tried.`}</p>
      </>
    ),
    stage: at(8, <HidMovie />),
    takeaway: `Hand example: MSE ${f3(H_MSE)} to ${f3(H_MSE1)} in one step. Seeded runs: no clear gain from the extra term.`,
  },
  {
    title: 'When only the written answer is available',
    body: (
      <>
        <p className="lsn-definition"><b>Sequence-level distillation</b> trains the student on text the teacher wrote, as ordinary next-word training, instead of on the teacher's probabilities.</p>
        <p>{`A four-word teacher answer, "The sky is blue". Suppose the student gives the true next word the chances 0.25, 0.10, 0.40, 0.05 (made up). The loss for each word is −ln p, which gives ${f3(-Math.log(0.25))}, ${f3(-Math.log(0.1))}, ${f3(-Math.log(0.4))}, ${f3(-Math.log(0.05))}, and the mean is ${f3(-(Math.log(0.25) + Math.log(0.1) + Math.log(0.4) + Math.log(0.05)) / 4)}. That is just the next-word loss from supervised fine-tuning, described in the `}<L to="/lessons/lc-lora-and-peft">LoRA and PEFT lesson</L>{`.`}</p>
        <p>{`What it throws away is visible at the last word. The teacher gave blue 0.6, clear 0.3, grey 0.1 and wrote "blue". Training on the written word alone costs −ln 0.2 = ${f3(Q_CE_SEQ)} for a student that gives blue 0.2, and says nothing about clear or grey. Using the full chances the cost would be a KL of ${f3(Q_KL_FULL)}, with all three words contributing. So the written route is poorer per example, but it works when you cannot see the teacher's probabilities, or when the two models use different vocabularies. It also works only as well as the filter: of 100,000 sampled answers a check might keep 62,000 (made up), and any wrong answer that passes is copied as faithfully as a right one.`}</p>
      </>
    ),
    stage: at(9, <SeqMovie />),
    takeaway: `Written answer keeps one word (cost ${f3(Q_CE_SEQ)}); the teacher's chances would carry all three (KL ${f3(Q_KL_FULL)}).`,
  },
  {
    title: 'Two directions of KL, and whose text to train on',
    body: (
      <>
        <p>{`KL is not symmetric, and for generative models the direction matters. Let the teacher have two good next words, (0.48, 0.04, 0.04, 0.44), and compare two students: C puts 0.90 on the first word, and D spreads evenly with 0.25 each. The forward direction, KL(teacher ‖ student), is ${f3(M_FWD_C)} for C and ${f3(M_FWD_D)} for D, so forward prefers D: it punishes any word the teacher likes that the student gives almost nothing. The reverse direction, KL(student ‖ teacher), is ${f3(M_REV_C)} for C and ${f3(M_REV_D)} for D, so reverse prefers C: it punishes the student for saying things the teacher would not, and does not mind dropping a mode. Forward covers everything and may write blurred text; reverse commits to what it does well and may leave out a valid style.`}</p>
        <p>{`The second scene is about whose text is used. Off-policy training uses a fixed set of teacher-written text. On-policy training lets the student write and the teacher scores each word, which means the student is corrected on prefixes it really produces. Suppose each student word is one the teacher could also have written with chance 0.95 (assumed). Over 5 words the whole answer stays on the teacher's path with chance ${f3(0.95 ** 5)}, over 20 words ${f3(0.95 ** 20)}, over 50 words ${f3(0.95 ** 50)}. Off-policy training has never seen what happens after a slip, which is the case on-policy rows are made of. The price is generating text from the student during training. The direction of the KL and the choice of text are separate decisions.`}</p>
      </>
    ),
    stage: at(10, <FrMovie />),
    takeaway: `Forward KL: C ${f3(M_FWD_C)}, D ${f3(M_FWD_D)}; reverse: C ${f3(M_REV_C)}, D ${f3(M_REV_D)}. They pick different students.`,
  },
  {
    title: 'What it costs, and when it pays',
    body: (
      <>
        <p>{`Distillation spends effort once to save it on every request. Say we make 100,000 prompts × 300 tokens = 30 million teacher tokens. With the sizes of step 1 and a batch of ${BATCH} sequences sharing each step, the teacher costs ${f2(TOK_T * 1000, 2)} device-milliseconds per token, so the data costs ${f2(C_GEN_H, 1)} device-hours. The student costs ${f2(TOK_S * 1000, 3)}: ${f2(TOK_T / TOK_S, 0)} times fewer device-seconds, because it is both faster and needs one device. Serving a billion tokens takes ${f2(C_SERVE_T, 0)} device-hours with the teacher and ${f2(C_SERVE_S, 0)} with the student, a saving of ${f2(C_SAVE, 0)}.`}</p>
        <p>{`The generation cost is paid back after ${ci(C_BREAK)} tokens of serving, so for a model that serves a billion tokens a day it is covered in under an hour. That count leaves out training the student, collecting prompts, and checking quality, and the memory-bound step model ignores compute-bound settings, so treat it as the shape of the argument, not a quote. The side that is not in the bill is quality: the student is measured on the work it will do, not on the loss it was trained to match. How to measure that, and how to serve the result, are in `}<L to="/lessons/lc-evaluation-and-serving">evaluation and serving</L>{`. Distillation shrinks the number of layers and widths; quantisation shrinks the bits per weight, and the two combine.`}</p>
      </>
    ),
    stage: at(11, <CostMovie />),
    takeaway: `Data ${f2(C_GEN_H, 1)} device-hours once; serving a billion tokens ${f2(C_SERVE_T, 0)} h against ${f2(C_SERVE_S, 0)} h.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is dark knowledge, and why does temperature expose it?</dt><dd>It is the teacher's ranking of the wrong answers. At T = 1 a confident teacher puts almost nothing on them (car {d3(P1[3])}, idea {d3(P1[4])}); dividing logits by T = 4 lifts them to {d3(P4[3])} and {d3(P4[4])} while keeping the order, so the student's loss can see them.</dd></dl>
        <dl className="lsn-qa"><dt>Write the distillation loss and say what each part does.</dt><dd>L = α·CE(y, p_s) + (1 − α)·T²·KL(p_t^T ‖ p_s^T). The first term fits the label, the second fits the teacher's softened distribution. Writing α on the other term is equally common; say which you mean.</dd></dl>
        <dl className="lsn-qa"><dt>Why multiply by T²?</dt><dd>The soft term's gradient shrinks as T grows (here from {f3(G_RAW[0])} to {f3(G_RAW[3])} between T = 1 and 8); T² brings it back to {f3(G_SCALED[3])}, so the soft and hard terms stay comparable. It is an approximation, not an exact cancellation.</dd></dl>
        <dl className="lsn-qa"><dt>Did distillation beat hard labels in your runs, and by how much?</dt><dd>Yes, in {MAIN.kd.wins} of {SEEDS} worlds: test loss {f3(MAIN.kd.nll)} against {f3(MAIN.hard.nll)}, accuracy {pc(MAIN.kd.acc, 1)} against {pc(MAIN.hard.acc, 1)}. Part of the loss gap was the hard student overfitting; its best point, {f3(HARD_BEST)}, was still worse. It did not pass the teacher ({f3(TEACHER.nll)}). The best α was {nt(bestA.alpha)} here, not the usual mix.</dd></dl>
        <dl className="lsn-qa"><dt>When can you not use logit distillation, and what do you do?</dt><dd>When you only get text, or the vocabularies differ. Sample teacher answers, filter them, and train the student on them as ordinary next-word loss. It keeps one word per position instead of the whole distribution.</dd></dl>
        <dl className="lsn-qa"><dt>Forward or reverse KL, on- or off-policy?</dt><dd>Forward KL covers all the teacher's modes (C {f3(M_FWD_C)} against D {f3(M_FWD_D)} in the example); reverse KL accepts dropping a mode (C {f3(M_REV_C)}, D {f3(M_REV_D)}). On-policy rows are written by the student and scored by the teacher, so they include the student's own mistakes, at the cost of generating during training.</dd></dl>
      </>
    ),
    stage: at(12, <SizeMovie />),
    takeaway: 'Soft targets at a temperature, T² on the soft term, sweep α and T, hidden layers and written answers as options, count the bill.',
  },
];

export default function LcKnowledgeDistillation({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
void H1; void P_T; void MEM_T; void KL2; void L_KD;
