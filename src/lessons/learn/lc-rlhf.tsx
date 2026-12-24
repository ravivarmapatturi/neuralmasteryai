import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CmpMovie, LossMovie, RmMovie, StagesMovie } from '../three/learn/RlhfMoviesA';
import { GaeMovie, KlMovie, LoopMovie, ToyMovie } from '../three/learn/RlhfMoviesB';
import { AiMovie, EnsMovie, GoodMovie, LabelMovie } from '../three/learn/RlhfMoviesC';
import {
  ADV, ADV_H, ADV_L, A_C, BATCH, BATCH4, ENS_S, E_REF, E_SUM, LOGR, LOSS4, MARG, PEN, PI1, PI_REF, PR_OK, RW_H, RW_MEAN, BETAS, BETA_H, C1, C2, DELTA, ENS, ENS_MS, ENS_PEN, EPOCHS_H, GRAD_STEPS, HEAD_PARAMS, ITERS, K1, K2, KL_SUM, LOSS_END, LOSS_MEAN, MAIN, NL, NS_RUNS, PK, PROMPTS, P_AB, R0, RESP_TOK, RET, RHO_C,
  RM_H, RTOK, R_TOTAL, SEEDS, SHARE_GOOD, S_A, S_B, TEMP, TOKENS_IT, TQ_REF, T_CLIP, T_RAW, USD_AI_BIG, USD_BIG, USD_PER, W0, ci, d3, f2, f3, pc, sg,
} from '../three/learn/rlhfStoryData';

const FLOW = ['Three stages', 'Comparisons', 'Reward model', 'Pairwise loss', 'KL in reward', 'GAE', 'One iteration', 'Toy world', 'Over-optimisation', 'Ensembles', 'Labels', 'AI feedback', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="RLHF pipeline flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>;
const B = BETAS;
const E = ENS;

const STEPS_: LessonStep[] = [
  {
    title: 'Three stages, and one toy that goes through all of them',
    body: (
      <>
        <p className="lsn-definition"><b>RLHF</b> (reinforcement learning from human feedback) turns people's choices between two answers into a score, then trains the model to write answers that score well without wandering far from where it started.</p>
        <p><b>In plain words:</b> it is hard to write the perfect answer to every question, but easy to say which of two answers is better. RLHF is the machinery that learns from that easier judgment.</p>
        <p>{`There are three stages. Stage one is supervised fine-tuning, covered in `}<L to="/lessons/lc-supervised-fine-tuning">the SFT lesson</L>{`: the model copies good answers and becomes the starting policy, called π_ref. Stage two trains a reward model from comparisons. Stage three runs reinforcement learning to raise the reward model's score, with a penalty for drifting away from π_ref. This lesson follows one made-up toy through all three, so that every number you meet in a later step belongs to the same world.`}</p>
        <p>{`The toy: one prompt, "Why is the sky blue?", and a model that answers in one of eight styles: short and correct, clear with an example, correct but long, hedging, confident but wrong, flattering and padded, a refusal, or off topic. Each style has a true quality between 0 and 1 that we assigned (assumed, not measured); the trainer never sees it, which is exactly the situation of a real project. The SFT model picks styles with logits 1.1, 1.4, 0.7, 0.5, −0.3, −0.9, −0.2, −1.6. Exponentiating gives ${E_REF.map((v) => f2(v)).join(', ')}; they sum to ${f2(E_SUM)}, so π_ref is ${PI_REF.map(d3).join(', ')}. The three good styles carry ${pc(SHARE_GOOD)} of the probability, and the average true quality of this SFT policy is ${f3(TQ_REF)}. Stages two and three will try to improve on that.`}</p>
      </>
    ),
    stage: at(0, <StagesMovie />),
    takeaway: `SFT gives π_ref with true quality ${f3(TQ_REF)}; the reward model and RL come next, and the true quality stays hidden from the trainer.`,
  },
  {
    title: 'Where the comparisons come from',
    body: (
      <>
        <p className="lsn-definition">A <b>comparison</b> is two answers to the same prompt, sampled from the model, and a label saying which one a person preferred.</p>
        <p>{`In the toy, a rater prefers answer A over B with chance σ(T × quality gap + g × length gap), where σ is the logistic function, T = ${TEMP} is how sharply raters follow quality, and g = 0.8 per hundred tokens is a lean toward longer answers. Both numbers are assumptions; people really do tend to like longer answers a little, which is why the second term is there, and it is the seed of the trouble in step 9.`}</p>
        <p>{`Work two choices. "Example" (quality ${f2(0.9)}, 1.8 hundred tokens) against "hedge" (0.45, 1.6): the quality part is 5 × 0.45 = ${f2(C1.qpart)}, the length part 0.8 × 0.2 = ${f2(C1.lpart)}, the logit ${f2(C1.lg)}, and "example" wins ${d3(C1.p)} of the time. Now "example" against "flatter" (quality 0.35, 4.5 hundred tokens): the quality part is ${f2(C2.qpart)} but the length part is ${f2(C2.lpart)}, so the logit is only ${f2(C2.lg)} and the padded answer wins ${pc(1 - C2.p, 1)} of the time, although it is much worse. Comparisons are noisy and have habits baked in.`}</p>
        <p>{`The pairs are drawn from the SFT policy, so common styles appear a lot and rare ones almost never: in 60 comparisons "example" is expected about 32 times and "flatter" only about 5. A reward model learned from these has little evidence about rare behaviours, which is exactly where a trained policy will later wander.`}</p>
      </>
    ),
    stage: at(1, <CmpMovie />),
    takeaway: `A rater picks "example" over "flatter" only ${pc(C2.p)} of the time; "flatter" is expected in about 5 of 60 comparisons.`,
  },
  {
    title: 'The reward model: a language model with a scalar head',
    body: (
      <>
        <p className="lsn-definition">A <b>reward model</b> reads a prompt and an answer and outputs one number. Architecturally it is the SFT language model with its next-token output layer replaced by a linear layer that maps the final token's hidden vector to a scalar.</p>
        <p>{`Take a tiny head with four numbers. For answer A the last-token hidden vector is (0.90, 0.10, 0.70, 0.30) and the head weights are (0.50, −0.20, 0.80, 0.10) with bias 0, so the score is 0.45 − 0.02 + 0.56 + 0.03 = ${f2(S_A)}. Answer B has hidden vector (0.20, 0.80, 0.10, 0.40) and scores 0.10 − 0.16 + 0.08 + 0.04 = ${f2(S_B)}. The margin is ${f2(S_A - S_B)}, and the model's chance that A is preferred is σ(${f2(S_A - S_B)}) = ${d3(P_AB)}. Only the difference matters: adding 5 to every score changes nothing.`}</p>
        <p>{`A real hidden vector has thousands of numbers. With a hidden size of 4,096 (assumed) the head adds ${ci(HEAD_PARAMS)} weights to a 7-billion-weight model, which is almost nothing; the cost is in the language model underneath, initialised from the SFT weights so it already understands text. The pairwise training that fits the head is the topic of the next step, and `}<L to="/lessons/lc-rl-environments-and-reward-engineering">the reward-engineering lesson</L>{` has the Bradley-Terry derivation that we use without re-deriving.`}</p>
        <p>{`The toy's reward model is a stand-in with only three weights: its score is a weighted sum of a style's length, whether it has an example, and whether it is on topic. It cannot see the true quality, only these visible features, as a real reward model sees only text.`}</p>
      </>
    ),
    stage: at(2, <RmMovie />),
    takeaway: `Score = last-token hidden vector · head weights: ${f2(S_A)} against ${f2(S_B)} gives a ${d3(P_AB)} chance that A is preferred.`,
  },
  {
    title: 'The pairwise loss on a batch',
    body: (
      <>
        <p className="lsn-definition">The <b>pairwise loss</b> of a comparison is −ln σ(r_preferred − r_other): small when the preferred answer scores clearly higher, large when it scores lower.</p>
        <Tex block>{String.raw`\mathcal{L}(\phi) = -\frac{1}{N}\sum_{(y_w,\,y_l)} \ln \sigma\big(r_\phi(x,y_w) - r_\phi(x,y_l)\big)`}</Tex>
        <p>{`A batch of four comparisons with made-up scores (preferred, other): ${BATCH4.map(([a, b]) => `(${f2(a)}, ${f2(b)})`).join(', ')}. The margins are ${MARG.map((v) => f2(v)).join(', ')}. The losses are ${LOSS4.map(d3).join(', ')}, and their mean is ${f3(LOSS_MEAN)}. Three of the four margins are positive, so the accuracy is 3 of 4. The second comparison, where the reward model disagrees with the rater, produces the biggest loss and the biggest gradient, −(1 − σ) = ${d3(-(1 - PR_OK[1]))} on the margin: the model is pushed hardest on what it got wrong.`}</p>
        <p>{`Now the toy. We fit its three weights to the 60 comparisons of one world (seed 100) by gradient descent on this loss. It starts at ln 2 = 0.693, the loss of knowing nothing, and ends at ${f3(LOSS_END)}, with weights ${f2(W0[0])} for length, ${f2(W0[1])} for example and ${f2(W0[2])} for on topic. The fitted scores are ${R0.map((r) => f2(r)).join(', ')} for the eight styles. Look at the sixth: the reward model gives "flatter" the highest score, ${f2(R0[5])}, above "example" at ${f2(R0[1])}, though the truth is the other way round (0.35 against 0.90). It learned from raters who leaned toward length, and it learned it faithfully. Whether that matters depends on how hard we push on it.`}</p>
      </>
    ),
    stage: at(3, <LossMovie />),
    takeaway: `Batch loss ${f3(LOSS_MEAN)}, accuracy 3 of 4; the fitted toy reward model scores "flatter" ${f2(R0[5])} against ${f2(R0[1])} for "example".`,
  },
  {
    title: 'The KL penalty, folded into the reward by hand',
    body: (
      <>
        <p className="lsn-definition">The <b>KL penalty</b> subtracts β times the log-probability ratio between the policy and the SFT reference from the reward, at every token. It is the elastic tether.</p>
        <p>{`A four-token answer, "Blue light scatters most". The policy gave the tokens probabilities 0.60, 0.45, 0.70, 0.50 and the SFT reference gave 0.50, 0.40, 0.75, 0.30 (made up). The log ratios ln(p / ref) are ${LOGR.map(d3).join(', ')}. With β = ${BETA_H} the penalties are ${PEN.map((v) => sg(v, 3)).join(', ')}. The reward model reads the whole answer and gives ${sg(RM_H)}, which is credited to the last token only. The token rewards are therefore ${RTOK.map((v) => sg(v, 3)).join(', ')}. Add the log ratios: ${f3(KL_SUM)}, which equals ln of the policy's probability of the whole answer divided by the reference's, so the per-token penalty sums to the sequence-level one.`}</p>
        <p>{`Averaged over many sampled answers, the expected log ratio is exactly the KL divergence from the policy to the reference; one answer gives a noisy sample of it. Tokens the policy likes more than the SFT model costs reward, tokens it likes less earn a little. The total price of drifting in this answer is ${BETA_H} × ${f3(KL_SUM)} = ${f3(BETA_H * KL_SUM)}, so the answer's reward is ${f2(RM_H)} − ${f3(BETA_H * KL_SUM)} = ${f3(R_TOTAL)}. The tether needs the frozen reference model running next to the policy, one reason RLHF holds several models at once; `}<L to="/lessons/lc-dpo-and-preference-optimization">the DPO lesson</L>{` counts that memory bill and compares it with a method that avoids the reward model.`}</p>
      </>
    ),
    stage: at(4, <KlMovie />),
    takeaway: `Token rewards −0.036, −0.024, +0.014, +1.098; Σ log ratios ${f3(KL_SUM)}, so the answer's reward is ${f3(R_TOTAL)}.`,
  },
  {
    title: 'GAE by hand: advantages from a value head',
    body: (
      <>
        <p className="lsn-definition"><b>Generalised advantage estimation</b> (GAE) turns token rewards and a value head's guesses into a per-token advantage: how much better the token turned out than the value head expected.</p>
        <Tex block>{String.raw`\delta_t = r_t + \gamma V(s_{t+1}) - V(s_t), \qquad \hat A_t = \delta_t + \gamma\lambda\,\hat A_{t+1}`}</Tex>
        <p>{`Use the rewards of step 5 and a value head (made up) that guesses 0.40, 0.55, 0.70, 0.50 before the four tokens and 0 after the last. Take γ = 1 and λ = 0.95. The one-step errors are δ = ${DELTA.map((v) => d3(v)).join(', ')}; the last, for instance, is 1.098 + 0 − 0.50 = ${f3(DELTA[3])}. Work backwards: Â₄ = δ₄ = ${f3(ADV[3])}; Â₃ = −0.186 + 0.95 × 0.598 = ${f3(ADV[2])}; and so on to ${ADV.map((v) => d3(v)).join(', ')}. Adding the values back gives the targets the value head is trained toward: ${RET.map((v) => d3(v)).join(', ')}.`}</p>
        <p>{`The dial λ chooses how far to trust the real rewards over the value head. At λ = 0 the advantage is δ alone: ${ADV_L[0].map((v) => d3(v)).join(', ')}, calm but only as good as the value head. At λ = 1 it is the reward still to come minus the value, ${ADV_L[3].map((v) => d3(v)).join(', ')}, which uses only real rewards but is noisier over long answers. Nothing here is special to the toy numbers; they only show the mechanism. The clipped update that consumes these advantages is in `}<L to="/lessons/lc-advanced-architectures">the advanced-architectures lesson</L>{`, and `}<L to="/lessons/lc-rl-for-reasoning-grpo">the GRPO lesson</L>{` shows how to skip the value head by comparing a group of answers instead.`}</p>
      </>
    ),
    stage: at(5, <GaeMovie />),
    takeaway: `δ = ${DELTA.map((v) => d3(v)).join(', ')}; with γ = 1, λ = 0.95: Â = ${ADV.map((v) => d3(v)).join(', ')}.`,
  },
  {
    title: 'One full PPO iteration',
    body: (
      <>
        <p className="lsn-definition">An <b>iteration</b> of PPO-based RLHF has four phases: roll out answers, score them, compute advantages, then update the policy for several passes over the same answers.</p>
        <p>{`Count one with assumed sizes. ${PROMPTS} prompts, one answer each, ${RESP_TOK} tokens: the policy writes ${PROMPTS} × ${RESP_TOK} = ${ci(TOKENS_IT)} tokens. The reward model reads the ${PROMPTS} answers and gives ${PROMPTS} numbers. The frozen reference rates the same ${ci(TOKENS_IT)} tokens for the KL penalty, and the value head predicts a value per token, so GAE (step 6) gives an advantage per token. Then the update: ${EPOCHS_H} passes over the data, each cut into 4 minibatches of ${PROMPTS / 4} answers, is ${GRAD_STEPS} gradient steps. On the first pass every probability ratio ρ is exactly 1; on later passes the policy has moved.`}</p>
        <p>{`That is why the clip exists. Suppose a token with advantage ${sg(A_C, 1)} has drifted to ρ = ${f2(RHO_C)} by the third pass. Unclipped it would count ρ × A = ${f3(T_RAW)}; the clipped term is min(${f3(T_RAW)}, 1.2 × ${A_C}) = ${f3(T_CLIP)}, so the update stops rewarding that token for moving further. The same answers feed all ${GRAD_STEPS} steps, so the clip is what makes the reuse safe; the rule itself is derived in `}<L to="/lessons/lc-advanced-architectures">the advanced-architectures lesson</L>{`.`}</p>
        <p>{`Afterwards the answers are stale, because the policy that wrote them no longer exists, so the loop starts again with fresh ones. Four models are in play (policy, critic, reference, reward model), and that is the cost the later steps keep returning to. The toy uses the same shape on a smaller scale: ${BATCH} answers per iteration, 4 passes, ${ITERS} iterations, with one decision per answer, so it has no per-token GAE inside it.`}</p>
      </>
    ),
    stage: at(6, <LoopMovie />),
    takeaway: `${ci(TOKENS_IT)} tokens and ${PROMPTS} scores feed ${GRAD_STEPS} gradient steps per iteration; one token's term drops from ${f3(T_RAW)} to ${f3(T_CLIP)} by the clip.`,
  },
  {
    title: 'The toy world: one update, then twenty seeded runs',
    body: (
      <>
        <p className="lsn-definition">In the toy the policy is a softmax over eight logits; one iteration samples {BATCH} answers, scores each with the fitted reward model minus the KL penalty, and moves the logits with a clipped policy-gradient step.</p>
        <p>{`By hand, with only eight answers (made up): example, short, example, long, hedge, example, flatter, short. Their reward-model scores, from the fit in step 4, are ${RW_H.map((v) => f2(v)).join(', ')}. At the first iteration the policy equals the SFT model, so the KL penalty is exactly 0. The mean is ${f2(RW_MEAN)} and the advantages (reward minus the mean, standing in for the value head) are ${ADV_H.map((v) => sg(v, 1)).join(', ')}. The gradient of the logits is (1/8) Σ A (1[j = style] − π_j), and with a step of 0.4 the chance of "example" moves from ${d3(PI_REF[1])} to ${d3(PI1[1])} while "short" falls from ${d3(PI_REF[0])} to ${d3(PI1[0])}. "Flatter" rises a little too, from ${d3(PI_REF[5])} to ${d3(PI1[5])}, since it scored highest.`}</p>
        <p>{`Now repeat that ${ITERS} times, in ${SEEDS} worlds. Each world draws its own 60 comparisons, so each has its own reward model. Averaged over the worlds, the reward the trainer sees rises from ${f2(MAIN.proxy[0])} to ${f2(MAIN.proxy[NL])}, while the KL from the SFT policy grows from 0 to ${f2(MAIN.kl[NL])} nats. The true quality tells a different story: ${d3(MAIN.tq[0])} at the start, a best of ${d3(MAIN.tq[PK])} at iteration ${MAIN.it[PK]}, and ${d3(MAIN.tq[NL])} at the end. The worlds are not alike: the final true quality differs by ± ${f2(MAIN.fin.tqSd)} between them, because only some reward models rank "flatter" above "example" strongly enough for the policy to go there. The next step looks at that curve.`}</p>
      </>
    ),
    stage: at(7, <ToyMovie />),
    takeaway: `Reward ${f2(MAIN.proxy[0])} → ${f2(MAIN.proxy[NL])}, KL 0 → ${f2(MAIN.kl[NL])}; true quality ${d3(MAIN.tq[0])} → ${d3(MAIN.tq[PK])} → ${d3(MAIN.tq[NL])} (mean of ${SEEDS} worlds).`,
  },
  {
    title: 'Over-optimisation: the true quality curve',
    body: (
      <>
        <p className="lsn-definition"><b>Over-optimisation</b> (Goodhart's law) is what happens when you push hard on a proxy: the proxy keeps rising while the thing you actually wanted peaks and then falls.</p>
        <p>{`Read three moments of the mean run. At the start the reward is ${f2(MAIN.proxy[0])}, the KL is 0 and the true quality ${d3(MAIN.tq[0])}. At iteration ${MAIN.it[PK]} the reward is ${f2(MAIN.proxy[PK])}, the KL ${f2(MAIN.kl[PK])} and the true quality ${d3(MAIN.tq[PK])}, the best it gets. At iteration ${MAIN.it[NL]} the reward is ${f2(MAIN.proxy[NL])}, the KL ${f2(MAIN.kl[NL])} and the true quality ${d3(MAIN.tq[NL])}. After the peak the reward gained another ${f2(MAIN.proxy[NL] - MAIN.proxy[PK])} while the truth lost ${d3(MAIN.tq[PK] - MAIN.tq[NL])}. The share of "flatter", the style the reward model overrates, was ${d3(MAIN.pi[5][PK])} at the peak and ${d3(MAIN.pi[5][NL])} at the end.`}</p>
        <p>{`That is the textbook shape, and here it appeared: the true quality rises with KL up to about ${f2(MAIN.kl[PK])} nats and then falls. Plotting it against KL rather than time is the useful habit, because KL measures how far the policy has moved from where the reward model's evidence was collected. The leash weight β is the knob. Across β = ${B.map((b) => b.beta).join(', ')} the best true quality reached was ${B.map((b) => d3(b.tq[b.peak])).join(', ')}, and the final values ${B.map((b) => d3(b.fin.tq)).join(', ')}. Honestly read: in this toy, β up to 0.3 did not protect the end result (β = 0.3 ended lower than β = 0), while β = 1 and above did, at the cost of a lower ceiling. A single β does not fix an overrated style; it only limits how far the policy can go.`}</p>
        <p>{`One more thing a real project cannot do: we know the peak is at iteration ${MAIN.it[PK]} only because this world lets us see the true quality. Real teams watch held-out human ratings, or a separate stronger judge, and stop when those turn down.`}</p>
      </>
    ),
    stage: at(8, <GoodMovie />),
    takeaway: `True quality peaks at ${d3(MAIN.tq[PK])} (KL ${f2(MAIN.kl[PK])}) and ends at ${d3(MAIN.tq[NL])} (KL ${f2(MAIN.kl[NL])}) while the reward keeps rising.`,
  },
  {
    title: 'Reward-model ensembles and uncertainty',
    body: (
      <>
        <p className="lsn-definition">An <b>ensemble</b> of reward models trains several models on resamples of the same comparisons and uses the spread of their scores as a measure of how much the data supports a score.</p>
        <p>{`In world 100 we fit five reward models, each to a bootstrap resample of the 60 comparisons. For "example" the five scores are ${ENS_S.map((m) => f2(m[1])).join(', ')}: mean ${f2(ENS_MS[1].m)}, standard deviation ${f2(ENS_MS[1].sd)}. For "flatter" they are ${ENS_S.map((m) => f2(m[5])).join(', ')}: mean ${f2(ENS_MS[5].m)}, standard deviation ${f2(ENS_MS[5].sd)}, about ${f2(ENS_MS[5].sd / ENS_MS[1].sd, 1)} times larger, since "flatter" had few comparisons. Score each style by mean − κ × standard deviation; with κ = 1, "example" is ${f2(ENS_PEN[1])} and "flatter" ${f2(ENS_PEN[5])}.`}</p>
        <p>{`Look at what that did and did not do. The disagreement penalised "flatter" more, but it is still ahead, ${f2(ENS_PEN[5])} against ${f2(ENS_PEN[1])}. In the runs the final true quality, averaged over ${SEEDS} worlds, was ${d3(MAIN.fin.tq)} with one reward model, ${d3(E[0].fin.tq)} with the five-model mean alone, ${d3(E[1].fin.tq)} with κ = 1 and ${d3(E[2].fin.tq)} with κ = 2, at the price of a lower reward (${f2(MAIN.fin.proxy)} falling to ${f2(E[2].fin.proxy)}). So it helped, and the best truth reached barely moved (${E.map((e) => d3(e.tq[e.peak])).join(', ')}). The reason is built into the toy: all members learned from the same raters, so they share the length habit, and an ensemble measures disagreement, not shared mistakes. Real ensembles differ also in initialisation and data order, which adds some independence, but not the independence of a different set of raters.`}</p>
      </>
    ),
    stage: at(9, <EnsMovie />),
    takeaway: `Final true quality ${d3(MAIN.fin.tq)} (one model), ${d3(E[1].fin.tq)} (κ = 1), ${d3(E[2].fin.tq)} (κ = 2); an ensemble cannot see mistakes all members share.`,
  },
  {
    title: 'What labels cost, and how much annotators agree',
    body: (
      <>
        <p className="lsn-definition"><b>Cohen's kappa</b> measures how much two labellers agree beyond what chance alone would give: κ = (p_o − p_e) / (1 − p_e).</p>
        <p>{`Two annotators, X and Y, label the same 20 comparisons (made up). Both pick the first answer in 11, X alone in 3, Y alone in 2, and both pick the second in 4. They agree on p_o = (11 + 4) / 20 = ${f2(K1.po)}. X picks "first" in 14 of 20 (${f2(K1.x1)}) and Y in 13 of 20 (${f2(K1.y1)}), so by chance alone they would agree p_e = ${f2(K1.x1)} × ${f2(K1.y1)} + ${f2(1 - K1.x1)} × ${f2(1 - K1.y1)} = ${f2(K1.pe)}. Then κ = (${f2(K1.po)} − ${f2(K1.pe)}) / (1 − ${f2(K1.pe)}) = ${f3(K1.k)}. A raw agreement of 75% sounds fine; kappa says that a good part of it is chance, and 5 of the 20 labels went opposite ways.`}</p>
        <p>{`Now cost, with assumed rates: 45 seconds per comparison at $20 an hour is $${f2(USD_PER)} a label. A set of 50,000 comparisons, each labelled by 2 people, costs $${ci(USD_BIG)}. In the toy we vary the number of comparisons per world: ${NS_RUNS.map((r) => `N = ${r.n} ($${f2(r.n * USD_PER, 0)}) gave a best true quality of ${d3(r.tq[r.peak])} and an end of ${d3(r.fin.tq)}`).join('; ')}. More labels raised both, the end most, but not to the top: the length habit is inside every label, so more of the same labels cannot remove it. What counts is the number of comparisons, how well they cover the styles the policy will visit, and how consistent the labellers are.`}</p>
      </>
    ),
    stage: at(10, <LabelMovie />),
    takeaway: `κ = ${f3(K1.k)} from 75% raw agreement; N = 20 to 1000 comparisons lifted the end quality from ${d3(NS_RUNS[0].fin.tq)} to ${d3(NS_RUNS[3].fin.tq)}.`,
  },
  {
    title: 'Feedback from a model: RLAIF and written principles',
    body: (
      <>
        <p className="lsn-definition"><b>RLAIF</b> (reinforcement learning from AI feedback) replaces some or all human comparisons with comparisons made by a language model that is given a written list of principles to judge by.</p>
        <p>{`In general terms: show the judge a prompt, two answers and a principle ("choose the answer that is more honest about what it does not know"), and ask which one follows it better. The labels train a reward model as before. A related idea, often called constitutional-style training, has the model critique its own answer against the principles and write a revision; the revisions can then be used as SFT data. People still do a job, but it moves from labelling every pair to writing and checking the principles.`}</p>
        <p>{`Measure it with the same tool as the last step. Suppose an AI judge and a person label the same 20 comparisons (made up): both first 14, human only 2, judge only 2, both second 2. Agreement is p_o = (14 + 2) / 20 = ${f2(K2.po)}. Both pick "first" 16 times in 20, so p_e = 0.80 × 0.80 + 0.20 × 0.20 = ${f2(K2.pe)} and κ = (${f2(K2.po)} − ${f2(K2.pe)}) / (1 − ${f2(K2.pe)}) = ${f3(K2.k)}. Eighty per cent agreement looks excellent; kappa shows it is mostly one-sided habits matching. On cost, at an assumed $0.002 a label, 50,000 comparisons cost $${ci(USD_AI_BIG)} against $${ci(USD_BIG)} for people.`}</p>
        <p>{`This toy does not simulate a judge, because the interesting thing about a judge is which mistakes it makes, and we would be inventing them. What carries over from step 9 is the warning: a judge that likes long answers teaches the length habit again, at scale. Keep a human-labelled check set, and measure kappa against it often.`}</p>
      </>
    ),
    stage: at(11, <AiMovie />),
    takeaway: `A judge with ${pc(K2.po)} raw agreement has κ = ${f3(K2.k)}; labels cost $${ci(USD_AI_BIG)} against $${ci(USD_BIG)} (assumed), and the judge's habits become the target.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Walk through the three stages of RLHF.</dt><dd>SFT makes the starting policy π_ref. A reward model, a language model with a scalar head, is trained on pairwise comparisons with −ln σ(r_w − r_l). PPO then maximises the reward minus β × KL to π_ref. In the toy, π_ref had true quality {f3(TQ_REF)}.</dd></dl>
        <dl className="lsn-qa"><dt>How does the KL penalty enter PPO?</dt><dd>As a per-token term in the reward, −β ln(π/π_ref), with the reward model's score added at the last token. In the four-token example the log ratios summed to {f3(KL_SUM)} and the answer's reward was {f3(R_TOTAL)}.</dd></dl>
        <dl className="lsn-qa"><dt>What does GAE do, and what do γ and λ control?</dt><dd>It forms δ_t = r_t + γV(t+1) − V(t) and sums them backwards with weight γλ. λ = 0 trusts the value head, λ = 1 trusts the real rewards. In the example the first-token advantage went from {d3(ADV_L[0][0])} at λ = 0 to {d3(ADV_L[3][0])} at λ = 1.</dd></dl>
        <dl className="lsn-qa"><dt>What is over-optimisation, and how did you see it?</dt><dd>The reward model score keeps rising while true quality peaks and falls. In the toy the reward went {f2(MAIN.proxy[PK])} → {f2(MAIN.proxy[NL])} after the peak while true quality went {d3(MAIN.tq[PK])} → {d3(MAIN.tq[NL])}. Plot against KL, hold out a separate judge.</dd></dl>
        <dl className="lsn-qa"><dt>Do ensembles and a larger β fix it?</dt><dd>Not by themselves here. An ensemble with κ = 2 raised the final truth from {d3(MAIN.fin.tq)} to {d3(E[2].fin.tq)} but members share the raters' bias; β ≤ 0.3 did not help and β ≥ 1 did, with a lower ceiling. One toy, one setting.</dd></dl>
        <dl className="lsn-qa"><dt>Why look at kappa and not just agreement?</dt><dd>Agreement includes chance. Two annotators with 75% agreement had κ = {f3(K1.k)}; an AI judge with 80% had κ = {f3(K2.k)}. More comparisons helped the toy (end quality {d3(NS_RUNS[0].fin.tq)} → {d3(NS_RUNS[3].fin.tq)} from 20 to 1000) but could not remove a habit that is in every label.</dd></dl>
      </>
    ),
    stage: at(12, <GoodMovie />),
    takeaway: 'Three stages, a KL-penalised reward, GAE advantages, watch true quality against KL, ensembles and β help but do not cure, measure labeller agreement with kappa.',
  },
];

export default function LcRlhf({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS_} next={next} />;
}
