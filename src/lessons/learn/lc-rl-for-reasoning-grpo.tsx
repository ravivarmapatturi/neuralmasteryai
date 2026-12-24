import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AdvMovie, ClipMovie, ExactMovie, MemMovie, TestMovie } from '../three/learn/GrpoMoviesA';
import { P1Movie, PkMovie, UpdMovie } from '../three/learn/GrpoMoviesB';
import { BonMovie, FiltMovie, HackMovie, LenMovie } from '../three/learn/GrpoMoviesC';
import {
  ALL_SAME, BETAS, BON_M, CEIL, CRITIC_GB, ENT_TERMS, FILT, FMT_A, FMT_R, G, GA, GRAD, H0, H_UNIF, HG, K3_P, KEY, KL_M, K_ROWS, L0, LEN_TERMS, LENI, LENIENT_RAMBLE, LENN, LRS, MAIN, MATCH_N, MEM_ROWS, MIX_CLASS0, N_EXACT, N_NUM, OBJ,
  ONE_OF_8, PI0, PI1, PK0, PK1, PS, Q0, QC0, QC1, ROLL_GRPO, ROLL_PPO, ROLL_TO, SEEDS, STEPS, STRICT_RAMBLE, SUR, SUR_N, SUR_P, TERM_N, TERM_P, TOK_BON, TOK_RL, U, UB, W_LONG, W_SHORT, f2, f3, mixedP, pc, ci, sg, sum,
} from '../three/learn/grpoStoryData';

const FLOW = ['A checker', 'Unit tests', 'Advantages', 'Clip and KL', 'No critic', 'One update', 'The run', 'pass@k', 'Hacking', 'Length', 'Filtering', 'Best-of-n', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="RL for reasoning flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>;
const d3 = (x: number) => f3(x).replace(/^0\./, '.').replace(/^−0\./, '−.');
const [PPO, GRPO] = MEM_ROWS;
const NL = MAIN.step.length - 1, MIDI = Math.floor(NL / 3);
const lr3 = LRS[1], lr10 = LRS[2];
const b0 = BETAS[0], b3 = BETAS[2], b1 = BETAS[3];

const STEPS_: LessonStep[] = [
  {
    title: 'A program instead of a judge',
    body: (
      <>
        <p className="lsn-definition"><b>A verifiable reward</b> is a score computed by a program that can check the answer: 1 if the answer is right, 0 if not. No person and no learned reward model is involved.</p>
        <p><b>In plain words:</b> for arithmetic, code and logic puzzles you do not need to ask anyone whether the answer is good; you can just run a calculator or a test.</p>
        <p>{`Take the question 17 × 24. The checker holds the key: 17 × 20 = 340, 17 × 4 = 68, and 340 + 68 = ${KEY}. Eight sampled answers come back (made up here): 408, 418, 408, 398, 408.0, "four hundred eight", 408 and 480. The simplest rule, exact match, gives 1 to the text "408" and 0 to everything else, so the rewards are 1, 0, 1, 0, 0, 0, 1, 0 and ${N_EXACT} of 8 are right. Notice answer five. 408.0 is the right number in a different format, and exact match scores it 0. That is a false negative, and the model will learn from it whether we like it or not. A number parse fixes that one and gives ${N_NUM} of 8; the words version still fails, so the checker is a design choice, not a given.`}</p>
        <p>{`The second scene lists the usual kinds: exact match, number parse, a symbolic check for algebra, and unit tests for code. They are all programs. That is the attraction, and also the limit: only tasks that have a checkable answer qualify. Other lessons cover what to do when they do not: `}<L to="/lessons/lc-dpo-and-preference-optimization">preference optimisation</L>{' (DPO) learns from pairs of answers, and '}<L to="/lessons/lc-advanced-rl">RLHF with a reward model</L>{' learns what people prefer. This lesson stays with the checkable case.'}</p>
      </>
    ),
    stage: at(0, <ExactMovie />),
    takeaway: `Same eight answers to 17 × 24: exact match gives ${N_EXACT} of 8 right, a number parse ${N_NUM} of 8.`,
  },
  {
    title: 'Unit tests as a reward',
    body: (
      <>
        <p className="lsn-definition">A <b>unit-test reward</b> runs the model's code on test inputs and compares the outputs with the expected ones.</p>
        <p>{`A made-up task: write f(x) = 3x + 2. The prompt shows three tests, x = 0, 1, 4, with expected outputs 2, 5, 14. The trainer keeps two more that the model never sees: x = 10 and x = −3, expecting 32 and −7. Four candidates. A, 3*x + 2, passes all five. B, 3*x, passes none. C simply looks up the three visible answers and returns 0 for anything else, so it passes the three visible tests and neither hidden one. D, 3*abs(x) + 2, is a plausible bug: it passes the visible tests and x = 10, and fails x = −3 because the sign is lost.`}</p>
        <p>{`If the reward is 1 for passing the visible tests, A, C and D all score 1 and the model cannot tell them apart; C is a cheat that got full marks. If the reward uses the hidden tests too, only A scores 1. Partial credit is gentler (the share of tests passed) but it pays D for being half right, and a policy can learn to settle for half right. All of this assumes the code runs in a sandbox with a time limit, since a model can write an infinite loop; a timeout is simply reward 0.`}</p>
      </>
    ),
    stage: at(1, <TestMovie />),
    takeaway: `Visible all-pass: ${U.map((u) => `${u.name} ${u.visAll}`).join(', ')}. Hidden all-pass: ${U.map((u) => `${u.name} ${u.hidAll}`).join(', ')}.`,
  },
  {
    title: 'From eight answers to eight advantages',
    body: (
      <>
        <p className="lsn-definition">The <b>advantage</b> of an answer is how much better than its own group it did, in units of the group's spread: A = (r − mean) / std.</p>
        <Tex block>{String.raw`A_i = \frac{r_i - \mathrm{mean}(r_1,\dots,r_G)}{\mathrm{std}(r_1,\dots,r_G) + \delta}`}</Tex>
        <p>{`The group-relative advantage is worked in full in `}<L to="/lessons/lc-advanced-architectures">the advanced-architectures lesson</L>{`, along with the effect of group size; here we only go as far as the next steps need. Take the exact-match rewards of step 1: 1, 0, 1, 0, 0, 0, 1, 0. The mean is ${N_EXACT}/8 = ${f3(GA.mean)} and the standard deviation (dividing by 8, not 7) is √(${f3(GA.mean)} × ${f3(1 - GA.mean)}) = ${f3(GA.std)}. A right answer gets (1 − ${f3(GA.mean)}) / ${f3(GA.std)} = ${sg(GA.adv[0])}, a wrong one ${sg(GA.adv[1])}, and the eight advantages add up to zero.`}</p>
        <p>{`What is worth noticing is how the push changes with the success rate. If only 1 of 8 is right, that one answer gets ${sg(ONE_OF_8.adv[0])} and each of the seven failures only ${sg(ONE_OF_8.adv[1])}: a rare success is rewarded hard. If 7 of 8 are right the picture flips and the single failure is punished hard (${sg((K_ROWS.find((r) => r.k === 7) ?? K_ROWS[0]).wrong)}). And if all 8 are right or all 8 are wrong, every advantage is 0 and the prompt teaches nothing; step 11 returns to that.`}</p>
      </>
    ),
    stage: at(2, <AdvMovie />),
    takeaway: `3 of 8 right: right ${sg(GA.adv[0])}, wrong ${sg(GA.adv[1])}. 1 of 8 right: right ${sg(ONE_OF_8.adv[0])}, wrong ${sg(ONE_OF_8.adv[1])}.`,
  },
  {
    title: 'The clipped objective and the KL leash, on numbers',
    body: (
      <>
        <p className="lsn-definition">The <b>ratio</b> ρ is the new probability of a token divided by its probability when the answer was written. <b>Clipping</b> stops the update from using any ρ outside [1 − ε, 1 + ε].</p>
        <Tex block>{String.raw`\min\big(\rho A,\ \mathrm{clip}(\rho, 1-\varepsilon, 1+\varepsilon)\,A\big) \;-\; \beta\,\mathrm{KL}(\pi_\theta \,\|\, \pi_{\mathrm{ref}})`}</Tex>
        <p>{`Two made-up answers of four tokens each, one with A = +1 and one with A = −1, ε = 0.2. For the good answer the ratios are 1.05, 1.25, 0.95, 1.40. Each term is the smaller of ρA and clip(ρ)A: ${TERM_P.map((t) => f2(t)).join(', ')}, so the 1.25 and the 1.40 were cut to 1.20. The mean is ${f3(SUR_P)}. For the bad answer the ratios are 0.70, 1.30, 1.00, 0.90, and the terms are ${TERM_N.map((t) => f2(t)).join(', ')}: the clip makes 0.70 count as 0.80, and the 1.30 is not cut because the minimum keeps the worse number. The mean is ${f3(SUR_N)}. The rule is one-sided on purpose: a token may not be rewarded for moving too far, but it is never let off a penalty.`}</p>
        <p>{`The leash is a KL term toward the starting policy. A common estimate per token is r − ln r − 1 with r = reference probability / current probability; for a token the policy now gives 0.30 and the reference gave 0.20, r = 0.667 and the estimate is ${f2(K3_P[0], 4)}. Averaged over the eight tokens the penalty is ${f2(KL_M, 4)}, and with β = 0.05 the whole objective is ${f3(SUR)} − 0.05 × ${f2(KL_M, 4)} = ${f3(OBJ)}. The surrogate sits near zero because one good and one bad answer cancel; it is the gradient, not the value, that trains the model. The clipping and the leash are the same ideas as in the `}<L to="/lessons/lc-advanced-rl">PPO and RLHF lesson</L>{`; what changes with GRPO is where the advantage comes from.`}</p>
        <p>{`How often does the clip actually act? In the seeded runs of step 7 (learning rate 0.25, two updates per batch) it acted on ${pc(MAIN.clip, 1)} of the answers, which is to say never. It only appears when we push the step size: ${pc(lr3.clip, 1)} of the answers at learning rate 3 and ${pc(lr10.clip, 1)} at 10. In this toy the clip is a guard rail that is rarely touched.`}</p>
      </>
    ),
    stage: at(3, <ClipMovie />),
    takeaway: `Clip terms: mean ${f3(SUR_P)} and ${f3(SUR_N)}; KL penalty ${f2(KL_M, 4)} × 0.05; ${pc(MAIN.clip, 1)} of answers clipped in the runs.`,
  },
  {
    title: 'Why there is no critic, in gigabytes',
    body: (
      <>
        <p className="lsn-definition">A <b>critic</b> (value model) is a second network, as big as the policy, trained to predict the reward from a half-written answer. GRPO drops it and uses the other answers to the same prompt as the baseline.</p>
        <p>{`Count the memory. Assumptions: a 7 billion weight model, 80 GB devices, and activations ignored. A model that is being trained needs 2 bytes for the weights, 2 for the gradients, 4 for a full-precision master copy and 4 + 4 for the two Adam moments: 16 bytes per weight. A frozen copy needs only 2. A classic setup with a reward model holds a policy (16), a critic (16), a reference (2) and a reward model (2) = ${PPO.bytes} bytes per weight: ${f2(PPO.gb, 0)} GB, so at least ${PPO.dev} devices. With a verifier and no critic it is the policy (16) and the reference (2) = ${GRPO.bytes} bytes: ${f2(GRPO.gb, 0)} GB, ${GRPO.dev} devices. The critic alone was ${f2(CRITIC_GB, 0)} GB.`}</p>
        <p>{`The price is generation. A critic-based method can learn from one answer per prompt; the group baseline needs ${G}. At 180 tokens an answer (assumed) that is ${ci(ROLL_GRPO)} tokens per prompt instead of ${ci(ROLL_PPO)}. So memory falls by half and generation rises eight-fold. Whether that is a good trade depends on which one is the bottleneck on your hardware; it is a trade, not a free lunch. The verifier costs no GPU memory at all, since it is a program.`}</p>
      </>
    ),
    stage: at(4, <MemMovie />),
    takeaway: `${f2(PPO.gb, 0)} GB with a critic and reward model, ${f2(GRPO.gb, 0)} GB without; ${G}× the answers to generate.`,
  },
  {
    title: 'A toy policy over reasoning strategies: one update',
    body: (
      <>
        <p className="lsn-definition">The toy: a <b>policy</b> that, for every prompt, picks one of five reasoning <b>strategies</b> with a softmax over five numbers (logits). Training moves those five numbers.</p>
        <p>{`Everything about the toy is an assumption and is stated in the second scene: the five strategies (immediate answer, short working, step by step with a check, rambling without an answer, a memorised trick), how likely each is to be right on easy, medium and hard prompts (for example step by step: 97%, 80%, 4%), and how many tokens each writes. Prompts are 40% easy, 40% medium and 20% hard. The starting logits 1.0, 0.6, −0.2, 0.3, −1.0 give e^z = 2.72, 1.82, 0.82, 1.35, 0.37, which add up to 7.08, so the chances are ${PI0.map(d3).join(', ')}. Step by step starts at only ${d3(PI0[2])}.`}</p>
        <p>{`One update, by hand. One medium prompt, eight answers; suppose they used strategies 1, 2, 3, 3, 4, 3, 2, 5 and the verifier accepted 0, 1, 1, 1, 0, 1, 0, 1 (made up). The mean is ${f3(HG.mean)}, the standard deviation ${f3(HG.std)}, so a right answer has A = ${sg(HG.adv[1])} and a wrong one ${sg(HG.adv[0])}. For each strategy j the push on its logit is the average of A × (1 if that answer used j, else 0, minus its current chance), giving ${GRAD.map(d3).join(', ')}. Adding it to the logits (with a learning rate of 1, only to make the move visible) gives chances ${PI1.map(d3).join(', ')}: step by step rises from ${d3(PI0[2])} to ${d3(PI1[2])}, and the rambling and the immediate answer fall. Nothing was told that step by step is good; it simply appeared more often among the accepted answers.`}</p>
      </>
    ),
    stage: at(5, <UpdMovie />),
    takeaway: `One group moved step by step from ${d3(PI0[2])} to ${d3(PI1[2])} and rambling from ${d3(PI0[3])} to ${d3(PI1[3])}.`,
  },
  {
    title: 'The seeded run: pass@1 over steps',
    body: (
      <>
        <p className="lsn-definition"><b>pass@1</b> is the chance that one sampled answer is right, averaged over prompts.</p>
        <p>{`By hand, at the start: on easy prompts the chance of a right answer is the sum over strategies of (chance of using it) × (chance it is right there), which is ${d3(Q0[0])}; on medium prompts ${d3(Q0[1])}; on hard prompts ${d3(Q0[2])}. Weighting by 40%, 40% and 20% gives pass@1 = ${d3(PK0[0])}. There is a ceiling: the best single strategy, step by step with a check, is right ${d3(CEIL)} of the time on this mix, so no policy over these five choices can pass ${pc(CEIL, 1)}.`}</p>
        <p>{`Now train. ${SEEDS} seeded runs of ${STEPS} steps, each step 8 prompts with 8 answers, one policy update from the group advantages, a KL weight of 0.05. The mean pass@1 goes ${d3(MAIN.p1[0])} at step 0, ${d3(MAIN.p1[MIDI])} at step ${MAIN.step[MIDI]}, ${d3(MAIN.fin.p1)} at the end (spread over seeds ±${d3(MAIN.fin.p1sd)}). The step-by-step share goes ${d3(MAIN.pi[2][0])}, ${d3(MAIN.pi[2][MIDI])}, ${d3(MAIN.pi[2][NL])}. The run stops about ${d3(CEIL - MAIN.fin.p1)} under the ceiling. That is not a surprise, and it is worth saying plainly: the toy can only learn to choose among strategies, it cannot invent one. Late in the run ${pc(MAIN.zeroW[NL])} of groups are all-right or all-wrong and contribute no advantage at all.`}</p>
      </>
    ),
    stage: at(6, <P1Movie />),
    takeaway: `pass@1 ${d3(MAIN.p1[0])} → ${d3(MAIN.fin.p1)} in ${STEPS} steps (ceiling ${d3(CEIL)}); step-by-step share ${d3(MAIN.pi[2][0])} → ${d3(MAIN.fin.pi[2])}.`,
  },
  {
    title: 'pass@k, and entropy collapse',
    body: (
      <>
        <p className="lsn-definition"><b>pass@k</b> is the chance that at least one of k sampled answers is right. <b>Entropy</b> measures how spread out the policy's choices are; when it collapses the policy has stopped trying different things.</p>
        <Tex block>{String.raw`\text{pass@}k = 1-(1-q)^k \qquad H = -\sum_s \pi_s \log_2 \pi_s`}</Tex>
        <p>{`By hand. A prompt where one answer is right with chance q = 0.2: pass@1 = ${d3(1 - 0.8)}, pass@4 = 1 − 0.8⁴ = ${d3(1 - 0.8 ** 4)}, pass@16 = ${d3(1 - 0.8 ** 16)}, pass@64 = ${d3(1 - 0.8 ** 64)}. When you only have 8 samples with 3 right, the unbiased estimate of pass@4 is 1 − C(5,4) / C(8,4) = 1 − 5/70 = ${d3(UB)}. And the entropy of the starting policy is −Σ π log₂ π = ${ENT_TERMS.map(d3).join(' + ')} = ${f3(H0)} bits; five equal choices would be ${f3(H_UNIF)} and a policy that always picks one strategy is 0.`}</p>
        <p>{`In the runs the entropy does collapse: ${f2(MAIN.ent[0])} bits at the start, ${f2(MAIN.fin.ent)} at the end (±${f2(MAIN.fin.entSd)}). What the textbook story predicts next is that pass@k at large k stops improving, or even falls, because the model no longer tries the rare strategies. Here it did not: pass@1 rose from ${d3(PK0[0])} to ${d3(PK1[0])}, pass@16 from ${d3(PK0[4])} to ${d3(PK1[4])} and pass@64 from ${d3(PK0[6])} to ${d3(PK1[6])}. We report that as it came out. The reason is built into the toy: the strategy that took over, step by step, is also the best on every class except that the memorised trick is better on hard prompts (${Math.round(PS[4][2] * 100)}% against ${Math.round(PS[2][2] * 100)}%), and the hard-prompt chance still rose from ${d3(QC0[2])} to ${d3(QC1[2])} because step by step was more common. A world in which the winning strategy were worse than a rare one on some prompts would show the loss; ours does not, so we cannot claim to have measured it.`}</p>
        <p>{`The leash matters here too. With no KL weight the final entropy was ${f2(b0.fin.ent)} bits and pass@1 ${d3(b0.fin.p1)}; at 0.05 it was ${f2(MAIN.fin.ent)} and ${d3(MAIN.fin.p1)}; at 0.3, ${f2(b3.fin.ent)} and ${d3(b3.fin.p1)}; at 1, ${f2(b1.fin.ent)} and ${d3(b1.fin.p1)}. A strong leash keeps the policy diverse and keeps it from learning.`}</p>
      </>
    ),
    stage: at(7, <PkMovie />),
    takeaway: `Entropy ${f2(MAIN.ent[0])} → ${f2(MAIN.fin.ent)} bits, yet pass@64 ${d3(PK0[6])} → ${d3(PK1[6])}: collapse seen, no pass@k loss in this toy.`,
  },
  {
    title: 'Format rewards and reward hacking',
    body: (
      <>
        <p className="lsn-definition"><b>Reward hacking</b> is raising the score a checker gives without doing the thing the checker was meant to measure.</p>
        <p>{`A format reward adds a small bonus for writing the answer in the asked form. Eight answers, all wrong, three of them correctly formatted, bonus 0.1 (made up). The rewards are 0.1, 0, 0.1, 0, 0, 0.1, 0, 0; the mean is ${f3(sum(FMT_R) / 8)}, the standard deviation ${f3(FMT_A.std)}, so the formatted answers get ${sg(FMT_A.adv[0])} and the others ${sg(FMT_A.adv[1])}. Without the bonus all eight rewards would be 0 and every advantage 0: no signal. So the bonus gives the model something to learn from before any answer is right. The risk is that the model learns the format and not the arithmetic. Keep the bonus small compared with a right answer.`}</p>
        <p>{`The other hack is in step 2: candidate C, which copies the visible tests, scores 1 on them and 0 on the hidden ones. To see the pull of a leaky checker in numbers, the toy gets a lenient one (assumed): a rambling answer, which lists many numbers, is accepted ${pc(LENIENT_RAMBLE)} of the time, against ${pc(STRICT_RAMBLE[0])} under the strict one. Same training, ${SEEDS} runs. The checker's reward climbs from ${d3(LENI.chk[0])} to ${d3(LENI.fin.chk)}; the true pass@1 under the strict rule falls from ${d3(LENI.p1[0])} to ${d3(LENI.fin.p1)}; the rambling share goes from ${pc(LENI.pi[3][0])} to ${pc(LENI.fin.pi[3])} and the mean length from ${f2(LENI.len[0], 0)} to ${f2(LENI.fin.len, 0)} tokens. Nothing is broken in the training; it climbed exactly the score it was given. The defence is a stricter checker, hidden tests, and watching the true accuracy next to the reward.`}</p>
      </>
    ),
    stage: at(8, <HackMovie />),
    takeaway: `Lenient checker: reward ${d3(LENI.chk[0])} → ${d3(LENI.fin.chk)} while true pass@1 ${d3(LENI.p1[0])} → ${d3(LENI.fin.p1)}.`,
  },
  {
    title: 'Why answers get longer',
    body: (
      <>
        <p>{`Nobody rewarded length: only right answers were. Yet in the run the mean length grows from ${f2(L0, 1)} tokens to ${f2(MAIN.fin.len, 1)}. By hand: the mean length is the sum over strategies of chance × tokens, which at the start is ${LEN_TERMS.map((t) => f2(t, 1)).join(' + ')} = ${f2(L0, 1)}; at the end almost everything is step by step at 180 tokens. Longer answers won because the strategy that writes more was the one that was right more often, and because the early drop (rambling falls away first) and the later rise (step by step takes over) are both just shifts in who wins the group.`}</p>
        <p>{`There is a second effect, in the weighting. If each answer's loss is divided by its own length, a wrong answer of 20 tokens is pushed down by ${f3(-W_SHORT)} per token and a wrong answer of 200 tokens by ${f3(-W_LONG)} per token, ten times less. Long wrong answers are punished more lightly per token than short wrong ones. The toy can imitate this by weighting each answer by 100 divided by its length (an assumption of the toy: it treats a whole strategy choice as one decision). With that weighting the run learned more slowly and stayed shorter: pass@1 ${d3(LENN.fin.p1)} instead of ${d3(MAIN.fin.p1)}, mean length ${f2(LENN.fin.len, 0)} instead of ${f2(MAIN.fin.len, 0)}, entropy ${f2(LENN.fin.ent)} instead of ${f2(MAIN.fin.ent)}. We see the weighting changes the run, and in the opposite direction from the "long wrong answers escape punishment" worry, because in the toy the weight also boosts the short right answers. One setting of one toy: it does not settle which rule is better in a real model.`}</p>
      </>
    ),
    stage: at(9, <LenMovie />),
    takeaway: `Mean length ${f2(L0, 1)} → ${f2(MAIN.fin.len, 1)} tokens with no length reward; dividing by length gave pass@1 ${d3(LENN.fin.p1)}, length ${f2(LENN.fin.len, 0)}.`,
  },
  {
    title: 'Prompts that teach nothing: difficulty and filtering',
    body: (
      <>
        <p className="lsn-definition">A <b>zero-advantage group</b> is a group of answers that all got the same reward. It carries no learning signal.</p>
        <p>{`By hand. All 8 right: the mean is 1, the standard deviation 0, and A = (1 − 1) / (0 + 0.0001) = ${f2(ALL_SAME.adv[0])} for every answer. All 8 wrong gives the same. If one answer is right with chance p, a group of 8 is mixed with chance 1 − p⁸ − (1 − p)⁸: ${[0.02, 0.1, 0.3, 0.5].map((p) => `${p} gives ${d3(mixedP(p))}`).join(', ')}, ${[0.8, 0.95, 0.99].map((p) => `${p} gives ${d3(mixedP(p))}`).join(', ')}. At the start of the toy, easy prompts (p = .647) are mixed ${d3(MIX_CLASS0[0])} of the time, medium ${d3(MIX_CLASS0[1])}, hard prompts (p = .015) only ${d3(MIX_CLASS0[2])}. Those hard prompts are nearly always all-wrong; and easy prompts become all-right as the policy improves. This is the case for a curriculum: feed prompts the model can sometimes, but not always, solve.`}</p>
        <p>{`Filtering, in the runs: when a group comes out all-right or all-wrong, draw another prompt, up to 6 times. The share of zero-signal groups falls from ${pc(MAIN.zero)} to ${pc(FILT.zero, 1)}. The honest cost-benefit is more mixed. A step needs ${f2(FILT.roll, 0)} answers instead of ${f2(MAIN.roll, 0)}. Reaching pass@1 of 0.65 took ${f2(FILT.reachStep ?? 0, 1)} steps against ${f2(MAIN.reachStep ?? 0, 0)}, but in answers generated it was ${ci(ROLL_TO(FILT) ?? 0)} against ${ci(ROLL_TO(MAIN) ?? 0)}. In this toy filtering saves steps and not generation, and the final pass@1 is about the same (${d3(FILT.fin.p1)} and ${d3(MAIN.fin.p1)}). Whether it pays in a real run depends on whether steps or answers are the expensive part.`}</p>
      </>
    ),
    stage: at(10, <FiltMovie />),
    takeaway: `Zero-signal groups ${pc(MAIN.zero)} → ${pc(FILT.zero, 1)}; steps to .65: ${f2(MAIN.reachStep ?? 0, 0)} → ${f2(FILT.reachStep ?? 0, 1)}; answers ${ci(ROLL_TO(MAIN) ?? 0)} → ${ci(ROLL_TO(FILT) ?? 0)}.`,
  },
  {
    title: 'Best-of-n against training with RL',
    body: (
      <>
        <p className="lsn-definition"><b>Best-of-n</b> samples n answers from the unchanged model and keeps one that the checker accepts. It needs the checker at answer time.</p>
        <p>{`One medium prompt. The starting policy is right with chance q = ${d3(QC0[1])}; best-of-n succeeds with chance 1 − (1 − q)ⁿ: n = 1 gives ${d3(BON_M[0])}, n = 2 ${d3(BON_M[1])}, n = 4 ${d3(BON_M[2])}, n = 8 ${d3(BON_M[3])}. After training the policy is right on that prompt with chance ${d3(QC1[1])} in one answer. So best-of-4 from the start beats the trained model's single answer here, but it writes four answers each time: about ${f2(TOK_BON(4), 0)} tokens a question against ${f2(TOK_RL, 0)}. Training pays once; best-of-n pays on every question, and it needs the verifier when answering, which RL does not.`}</p>
        <p>{`Over all prompts, the second scene compares the two curves. The start policy needs n = ${MATCH_N} to match the trained model's pass@1 of ${d3(MAIN.fin.p1)}. At n = 64 the trained policy is still ahead, ${d3(PK1[6])} against ${d3(PK0[6])}. A common claim is that RL mostly sharpens what the model could already do, so that at large n the starting model catches up or passes it. In this toy that did not happen, for the reason in step 8: training here improved the chance on every class, hard ones included. And the toy cannot invent a new strategy. Both methods lean entirely on the checker being right.`}</p>
      </>
    ),
    stage: at(11, <BonMovie />),
    takeaway: `Start policy needs n = ${MATCH_N} to match the trained pass@1 ${d3(MAIN.fin.p1)}; at n = 64: ${d3(PK0[6])} against ${d3(PK1[6])}.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is a verifiable reward, and what can go wrong with one?</dt><dd>A program that scores the answer, such as exact match, a symbolic check or unit tests. It can be too strict (408.0 scores 0 under exact match: {N_EXACT} of 8 against {N_NUM} of 8 under a number parse), or too lenient and gameable (a model that copies visible tests, or a checker that accepts a number anywhere: in the toy the reward rose to {d3(LENI.fin.chk)} while true accuracy fell to {d3(LENI.fin.p1)}).</dd></dl>
        <dl className="lsn-qa"><dt>How does GRPO get an advantage without a critic?</dt><dd>It samples a group of answers to one prompt and standardises each reward against the group: A = (r − mean) / (std + δ). With 3 of 8 right, right answers get {sg(GA.adv[0])} and wrong ones {sg(GA.adv[1])}; with 1 of 8 right the one success gets {sg(ONE_OF_8.adv[0])}.</dd></dl>
        <dl className="lsn-qa"><dt>Why does dropping the critic matter?</dt><dd>Memory. With 7 billion weights, a policy, critic, reference and reward model hold {f2(PPO.gb, 0)} GB under the assumptions here; policy plus reference is {f2(GRPO.gb, 0)} GB. You pay in generation: {G} answers per prompt instead of one.</dd></dl>
        <dl className="lsn-qa"><dt>Which prompts give no gradient, and what do you do about them?</dt><dd>Prompts whose group is all right or all wrong: every advantage is 0. At the start of the toy a hard prompt was mixed only {d3(MIX_CLASS0[2])} of the time. Filter them or build a curriculum; in the runs filtering cut zero-signal groups from {pc(MAIN.zero)} to {pc(FILT.zero, 1)} but cost more answers per step.</dd></dl>
        <dl className="lsn-qa"><dt>Did entropy collapse hurt pass@k in your runs?</dt><dd>Entropy fell from {f2(MAIN.ent[0])} to {f2(MAIN.fin.ent)} bits, but pass@64 went up, {d3(PK0[6])} to {d3(PK1[6])}. The toy has no case where the winning strategy loses to a rare one, so it cannot show that loss; say that, do not claim it.</dd></dl>
        <dl className="lsn-qa"><dt>Best-of-n or RL?</dt><dd>Best-of-n needs no training but costs n answers and a verifier at every question; the start policy needed n = {MATCH_N} to match the trained pass@1. RL pays once in training and answers in one pass. Both are only as good as the checker.</dd></dl>
      </>
    ),
    stage: at(12, <P1Movie />),
    takeaway: 'Checker as reward, group advantages, clip and KL leash, no critic, watch entropy and the checker, filter groups with no signal, compare with best-of-n.',
  },
];

export default function LcRlForReasoningGrpo({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS_} next={next} />;
}
