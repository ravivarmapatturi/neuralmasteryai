import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DataMovie, GradMovie, HeavyMovie, LossMovie } from '../three/learn/DpoMoviesA';
import { BetaMovie, CmpMovie, FallMovie, LenMovie } from '../three/learn/DpoMoviesB';
import { EvalMovie, OnMovie, VarMovie } from '../three/learn/DpoMoviesC';
import {
  ACC, BETA, B_TARGET, B_TRAIN, C_PI, DPO_GB, E_HI, E_LO, E_N, E_NEED, E_P, EVAL, GB, H, H_GAP, H_LOSS, H_MARGIN, LABEL_ACC, LEN, LORA_DPO_GB, MAIN, N_PAIRS, ONP, O_P_NOW, O_P_REF, PD_SEQ_POS, PPO_GB, REF_Q, ROLL_STEPS, SEEDS, STEPS,
  SWEEP, S_PAIR, T_P1, T_H1, T_L1, V_AVG_GAP, V_IPO, f2, f3, f4, nt, pc,
} from '../three/learn/dpoStoryData';

const FLOW = ['Pairs', 'Four models', 'The loss', 'The gradient', 'What β does', 'DPO or RM + PG', 'Chosen falls', 'Length bias', 'Variants', 'On-policy', 'Evaluation', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="DPO and preference optimisation flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const LL = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/lessons/${to}`}>{children}</a>;
const D = MAIN.dpo, P = MAIN.ppo;

const STEPS_: LessonStep[] = [
  {
    title: 'What a preference row is',
    body: (
      <>
        <p className="lsn-definition"><b>Preference data</b> is a list of rows (prompt, chosen, rejected): one prompt, an answer a labeller liked better and an answer they liked less. Nothing else is stored.</p>
        <p><b>In plain words:</b> instead of telling the model the right answer, you show it two answers and say which one you prefer.</p>
        <p>{`One row, made up: the prompt "How do I undo my last git commit?", chosen "git reset --soft HEAD~1 keeps your changes.", rejected "You cannot undo a commit." Rows often come from ranking: a labeller orders three answers 1st, 2nd, 3rd and that gives the pairs 1 over 2, 1 over 3 and 2 over 3, which is 3 × 2 / 2 = 3 pairs. Five ranked answers give 10. A tie gives nothing. When the loss is computed, each pair becomes four sequences: the chosen and the rejected answer, each run through the model being trained and through a frozen copy of the starting model, the reference. With a 12-token prompt, a 30-token chosen answer and a 45-token rejected one (made-up lengths) that is 2 × 42 + 2 × 57 = ${PD_SEQ_POS} token positions for a single pair.`}</p>
        <p>{`Real labels are noisy. In the seeded toy used later, the labeller picks the truly better reply ${pc(LABEL_ACC, 1)} of the time, so about ${Math.round(LABEL_ACC * N_PAIRS)} of ${N_PAIRS} pairs point the right way and the rest the wrong way. That is normal, and it limits what any method can learn. The supervised stage that comes before this is in `}<L to="training-fine-tuning/supervised-fine-tuning">supervised fine-tuning</L>{`, and the Bradley-Terry model that turns a pair into a probability is worked by hand in `}<LL to="lc-rl-environments-and-reward-engineering">RL environments and reward engineering</LL>.</p>
      </>
    ),
    stage: at(0, <DataMovie />),
    takeaway: `A row is (prompt, chosen, rejected); a pair costs 4 sequences, ${PD_SEQ_POS} token positions in the example; toy labels are ${pc(LABEL_ACC, 1)} right.`,
  },
  {
    title: 'Why RLHF is heavy: four models',
    body: (
      <>
        <p>{`The usual way to learn from preferences is reinforcement learning from human feedback: train a reward model on the pairs, then improve the policy against it with PPO. Its reward model, KL leash and clipped update are worked in `}<LL to="lc-advanced-rl">advanced RL</LL>{`, so only the cost is counted here. The loop keeps four models alive: the policy being trained, a value critic that is trained next to it, the frozen reward model and the frozen reference.`}</p>
        <p>{`Bytes, for an example where all four have 7 billion values (an assumption; real critics and reward models are often smaller). A trained value needs its weight, gradient, a full-precision master copy and Adam's two averages: 2 + 2 + 4 + 4 + 4 = ${B_TRAIN} bytes; a frozen value needs 2. So the policy is 7e9 × ${B_TRAIN} = 112 GB, the critic another 112 GB, the reward model and the reference 14 GB each: ${f2(PPO_GB, 0)} GB. DPO keeps the policy and the reference, ${f2(DPO_GB, 0)} GB, and with a LoRA adapter on a shared 14 GB base even the reference is free: ${f2(LORA_DPO_GB, 1)} GB (the adapter counted at ${B_TRAIN} bytes per value, as in `}<LL to="lc-lora-and-peft">LoRA and PEFT</LL>{`). Activations and caches are on top of all of these.`}</p>
        <p>{`The second cost is time. RLHF must generate: 8 prompts of 30 tokens is ${ROLL_STEPS} sequential steps before any learning, then scoring by two more models. DPO reads stored pairs and does four forward passes. The price of that simplicity comes later: it can only learn from the pairs it was given.`}</p>
      </>
    ),
    stage: at(1, <HeavyMovie />),
    takeaway: `PPO-style RLHF ${f2(PPO_GB, 0)} GB for four models, DPO ${f2(DPO_GB, 0)} GB for two, DPO with LoRA ${f2(LORA_DPO_GB, 1)} GB (7B example, assumed sizes).`,
  },
  {
    title: 'The DPO loss on one pair, by hand',
    body: (
      <>
        <p className="lsn-definition"><b>DPO</b> (direct preference optimisation) trains the policy straight on the pairs. Its loss compares how much more likely the policy makes each answer than the reference does.</p>
        <Tex block>{String.raw`\mathcal{L} = -\ln \sigma\!\Big(\beta\,\big[\ln\tfrac{\pi_\theta(y_w)}{\pi_{\rm ref}(y_w)} - \ln\tfrac{\pi_\theta(y_l)}{\pi_{\rm ref}(y_l)}\big]\Big)`}</Tex>
        <p>{`Made-up log-probabilities of whole answers, β = ${H.beta}. The policy gives the chosen answer −12.0 and the rejected −15.5; the reference gave −13.0 and −14.0. The log-ratio of the chosen answer is −12.0 − (−13.0) = +1.0, of the rejected −15.5 − (−14.0) = −1.5. The gap is 1.0 − (−1.5) = ${nt(H_GAP)}, the margin h = β × gap = ${nt(H_MARGIN)}, σ(${nt(H_MARGIN)}) = ${f4(1 / (1 + Math.exp(-H_MARGIN)))}, and the loss is −ln of that, ${f4(H_LOSS)}. Before any training the policy equals the reference, the gap is 0, σ = 0.5 and the loss is ln 2 = 0.6931. So the loss has already moved a little, because the chosen answer became more likely and the rejected one less.`}</p>
        <p>{`The picture's second scene shows the whole curve: the loss keeps falling as the gap grows, and β decides how fast. At a gap of ${nt(H_GAP)}, β = 0.01 leaves the loss near 0.67 while β = 1 takes it to 0.08. No reward model appears anywhere, and no sampling. The derivation that gets here from the RLHF objective is on the `}<L to="training-fine-tuning/dpo-and-preference-optimization">DPO page</L>.</p>
      </>
    ),
    stage: at(2, <LossMovie />),
    takeaway: `Gap ${nt(H_GAP)}, margin ${nt(H_MARGIN)}, loss ${f4(H_LOSS)}, down from ln 2 = 0.6931.`,
  },
  {
    title: 'Which way the gradient pushes',
    body: (
      <>
        <p>{`A policy small enough to follow. Three replies A, B, C with logits (0, 0, 0), so each has probability one third and the reference is the same. The pair says A beats B, β = 0.5, learning rate 2. The margin is 0, so the weight σ(−h) is 0.5, the loss ln 2, and the push is β × 0.5 = 0.25. A's logit goes up by 2 × 0.25 = 0.5 and B's down by 0.5; C's does not move. The new probabilities are (${T_P1.map(f4).join(', ')}): A up, B down, C a little down, since A took most of the gain. The new gap is 1.0, h = ${nt(T_H1)} and the loss ${f4(T_L1)}.`}</p>
        <Tex block>{String.raw`\nabla_\theta \mathcal{L} = -\beta\,\sigma(-h)\,\big[\nabla \ln \pi_\theta(y_w) - \nabla \ln \pi_\theta(y_l)\big]`}</Tex>
        <p>{`Read the formula as: raise the chosen answer, lower the rejected one, and scale the push by σ(−h). That weight is near 1 for a pair the model ranks wrongly (h = −4 gives 0.982) and near 0 for one it already ranks right (h = 4 gives 0.018). After the step above the weight fell from 0.5 to 0.378, so the same pair now pushes less. This is why DPO spends its effort on pairs it still gets wrong, and also why it has no natural stopping point: the push shrinks but never reaches zero, which comes back in the next steps.`}</p>
      </>
    ),
    stage: at(3, <GradMovie />),
    takeaway: `Step on three replies: loss ln 2 to ${f4(T_L1)}; the weight σ(−h) falls from 0.5 as a pair is learned.`,
  },
  {
    title: 'What β does',
    body: (
      <>
        <p>{`β is the leash. The policy that DPO's loss is aimed at, the best one for a reward r with a KL penalty of strength β, has a closed form: π ∝ π_ref · exp(r / β). On three replies with reference (0.5, 0.3, 0.2) and rewards (0, 1, 2): β = 4 gives weights (0.5, 0.385, 0.33), sum 1.215 and π = (${B_TARGET[0].pi.map((x) => f2(x, 3)).join(', ')}), barely different from the reference; β = 1 gives (${B_TARGET[1].pi.map((x) => f2(x, 3)).join(', ')}); β = 0.25 gives (${B_TARGET[2].pi.map((x) => f2(x, 3)).join(', ')}), nearly all on the best reply. The mean reward rises from 0.7 to ${f2(B_TARGET[0].er, 2)}, ${f2(B_TARGET[1].er, 2)} and ${f2(B_TARGET[2].er, 2)}, and the KL from the reference from ${f2(B_TARGET[0].kl, 2)} to ${f2(B_TARGET[1].kl, 2)} to ${f2(B_TARGET[2].kl, 2)}. A small β lets the policy chase reward and drift; a large one keeps it close.`}</p>
        <p>{`In the seeded worlds the same sweep (${SEEDS} worlds, ${STEPS} steps) gives a win rate of ${f3(SWEEP[0].dpo.win)} at β = 0.01, ${f3(SWEEP[2].dpo.win)} at 0.1, ${f3(SWEEP[3].dpo.win)} at 0.3, ${f3(SWEEP[4].dpo.win)} at 1 and ${f3(SWEEP[5].dpo.win)} at 3, while KL falls from ${f2(SWEEP[0].dpo.kl, 2)} to ${f2(SWEEP[5].dpo.kl, 2)}. The best values are a broad plateau between 0.1 and 0.3, not a sharp peak; real runs usually pick β by trying a few values.`}</p>
      </>
    ),
    stage: at(4, <BetaMovie />),
    takeaway: `β 4: π barely moves; β 0.25: almost all mass on the best reply. Seeded win rate peaks near β 0.1 to 0.3.`,
  },
  {
    title: 'DPO against a reward model and policy gradient',
    body: (
      <>
        <p>{`The seeded world: each prompt has 6 candidate replies, a reply has 8 features, and the policy is a softmax over the 6 with one weight vector. A hidden quality score decides which reply is better; the labeller prefers the better one with probability σ(quality gap). By hand, for one training prompt: the six hidden qualities are (${S_PAIR.qual.map((x) => f2(x, 2)).join(', ')}), the pair is reply ${S_PAIR.w + 1} against reply ${S_PAIR.l + 1}, the gap is ${f2(S_PAIR.gap, 2)}, so the labeller picks the better one with probability σ(${f2(S_PAIR.gap, 2)}) = ${f3(S_PAIR.pRight)}. DPO is given only the chosen and rejected indices.`}</p>
        <p>{`The comparison method is a simplified stand-in for RLHF, labelled as such: fit a reward model on the same pairs, then update the policy by sampled policy gradient on its score minus a KL penalty (no critic, no clipping, so not PPO itself). Both run ${STEPS} steps with the same optimiser and learning rate, β = ${BETA}, over ${SEEDS} worlds. The result is a tie. Win rate against the reference: DPO ${f3(D.win)} ± ${f3(D.winsd)}, reward model plus gradient ${f3(P.win)} ± ${f3(P.winsd)}; true quality ${f2(D.q, 2)} against ${f2(P.q, 2)} (the reference scores ${f2(REF_Q, 2)}). Held-out pair accuracy is ${pc(ACC.dpo, 1)} for DPO's implicit reward and ${pc(ACC.rm, 1)} for the reward model.`}</p>
        <p>{`Plotted against drift, the two methods lie on nearly the same curve; neither dominates. The textbook claim that DPO simply wins did not appear here, and the toy is too small to say whether it does at scale. What does hold is the cost: DPO reached the same place with no reward model, no sampling and half the models.`}</p>
      </>
    ),
    stage: at(5, <CmpMovie />),
    takeaway: `Win rate ${f3(D.win)} (DPO) against ${f3(P.win)} (RM + PG), spread ±${f3(D.winsd)}: a tie, at half the models.`,
  },
  {
    title: 'Failure mode: the chosen answer gets less likely',
    body: (
      <>
        <p>{`The loss only looks at the gap, so both answers can lose probability while the gap grows. A three-reply example with one shared feature φ: chosen φ = 1, rejected φ = 0, and a third reply φ = 3 that already holds 0.6 of the reference's mass. The policy is π ∝ π_ref · exp(θφ); take θ = 0.5. The weights are 0.2 × e^0.5 = 0.330, 0.2 × 1 = 0.2 and 0.6 × e^1.5 = 2.689; they sum to 3.219 and give π = (${C_PI.map((x) => f3(x)).join(', ')}). The chosen log-ratio is ln(${f3(C_PI[0])} / 0.2) = −0.669, the rejected −1.169, so the gap is +0.5 and the loss with β = 1 is 0.4741, below ln 2. The loss improved and the chosen answer fell from 0.2 to ${f3(C_PI[0])}: the third reply took the mass, and nothing in the loss mentions it.`}</p>
        <p>{`It is not only a toy trick. In the seeded runs (β = ${BETA}) the mean log-ratio of the chosen answers ends at ${f2(D.cho, 2)} and of the rejected at ${f2(D.rej, 2)}, and ${pc(D.fell)} of the training pairs finish with the chosen reply less likely than at the start. A larger β reduces it (${pc(SWEEP[4].dpo.fell)} at β = 1). Watching the chosen log-ratio next to the margin, stopping early, and adding a small supervised term on the chosen answer are the usual remedies.`}</p>
      </>
    ),
    stage: at(6, <FallMovie />),
    takeaway: `Both fall, margin grows: chosen 0.2 to ${f3(C_PI[0])} while the loss improves; ${pc(D.fell)} of seeded pairs end that way.`,
  },
  {
    title: 'Failure mode: length bias',
    body: (
      <>
        <p>{`A reply's log-ratio is a sum over its tokens, so length is built into the margin. Say every token is 0.02 more likely than under the reference (made up). A 100-token reply earns 100 × 0.02 = 2.0 and a 40-token one 0.8. The gap is 1.2, h = 0.1 × 1.2 = 0.12 and σ(0.12) = 0.53: the pair rewards length without any difference in quality per token. If the chosen answers are usually the longer ones, the model learns that longer wins.`}</p>
        <p>{`In the seeded worlds a fair labeller picks the longer reply in ${pc(LEN.fair.longer, 1)} of pairs; one that adds a bias of ${LEN.lam} times the length feature to its score picks it in ${pc(LEN.biased.longer, 1)}. Starting from ${f2(LEN.biased.lenRef, 1)} tokens, the fair run ends at ${f2(LEN.fair.len, 1)} and the biased run at ${f2(LEN.biased.len, 1)}, ${pc(LEN.biased.len / LEN.biased.lenRef - 1)} longer. Judged on true quality its win rate is ${f3(LEN.biased.winQ)} against ${f3(LEN.fair.winQ)}; a judge that shares the length taste gives it ${f3(LEN.biased.winL)}, which is the trap: the biased judge praises the very habit it taught. Report length beside win rate and compare at equal length.`}</p>
      </>
    ),
    stage: at(7, <LenMovie />),
    takeaway: `Per-token gain 0.02: 100 tokens earn 2.0, 40 earn 0.8. A length-loving labeller: ${f2(LEN.biased.lenRef, 0)} to ${f2(LEN.biased.len, 0)} tokens.`,
  },
  {
    title: 'IPO, KTO, ORPO, SimPO at a glance',
    body: (
      <>
        <p>{`The variants keep the same skeleton and change one part, so they are easiest to see on the pair of step 3 (gap ${nt(H_GAP)}, β = ${H.beta}, replies of 30 and 45 tokens). DPO gives loss ${f4(H_LOSS)}. An IPO-style loss squares the distance between the gap and a fixed target, 1 / (2β) = 5, so it is (2.5 − 5)² = ${f2(V_IPO, 2)}: it asks for a bounded gap, which answers the never-stops problem of step 4. A per-token reward, the idea behind SimPO, uses the average log-probability: chosen −12.0 / 30 = −0.400, rejected −15.5 / 45 = −0.344, gap ${f3(V_AVG_GAP)}. The order flips: the rejected answer is longer, so its sum is lower even though each of its tokens is, on average, more likely. Judging per token removes the length effect of step 8.`}</p>
        <p>{`In general terms, without the exact formulas: KTO learns from single answers marked good or bad, so it needs no pairing at all. ORPO adds a preference term to the ordinary supervised loss and drops the reference model, giving one stage instead of two. SimPO also drops the reference. Which one helps depends on the data you can collect and the failure you see; the seeded toy here does not test them, so no ranking is claimed.`}</p>
      </>
    ),
    stage: at(8, <VarMovie />),
    takeaway: `One pair, three scores: DPO ${f4(H_LOSS)}, IPO-style ${f2(V_IPO, 2)}, per-token gap ${f3(V_AVG_GAP)}. KTO, ORPO, SimPO change data or reference.`,
  },
  {
    title: 'On-policy against offline pairs',
    body: (
      <>
        <p>{`DPO's pairs are fixed in advance, so they only describe the models that produced them. A made-up example: four replies with reference probabilities (0.4, 0.3, 0.28, 0.02). The chance that reply 4 appears in a sampled pair is 0.02 + 0.4 × 0.02 / 0.6 + 0.3 × 0.02 / 0.7 + 0.28 × 0.02 / 0.72 = ${f4(O_P_REF)}, so about ${Math.round(O_P_REF * N_PAIRS)} of ${N_PAIRS} pairs show it. Suppose training moves the policy to (0.2, 0.15, 0.15, 0.5): it now says reply 4 half the time, and a fresh pair from it would contain reply 4 with chance ${f4(O_P_NOW)}. The stored pairs never compared reply 4 with anything. On-policy means sampling new pairs from the current policy, labelling them and training again; offline means reusing what you have.`}</p>
        <p>{`In the seeded runs the three ways were level: offline pairs from the reference gave a win rate of ${f3(ONP.offline.win)}, pairs from a different policy ${f3(ONP.other.win)}, four on-policy rounds of ${N_PAIRS / ONP.rounds} pairs ${f3(ONP.online.win)}, with a spread across worlds of about ±0.06 (the DPO figure of step 6). No benefit from on-policy data showed up, and the reason is plausible: the toy has 8 parameters and cannot wander far from where the data reaches. A large model can, so the worked example is the argument and the runs are only a check that nothing breaks. Reinforcement learning on verifiable answers is the on-policy extreme, in `}<L to="training-fine-tuning/rl-for-reasoning-grpo">GRPO</L>.</p>
      </>
    ),
    stage: at(9, <OnMovie />),
    takeaway: `Reply 4: ${pc(O_P_REF, 1)} of pairs before, ${pc(O_P_NOW, 1)} after drift. Seeded runs: all three within noise.`,
  },
  {
    title: 'Evaluation: a win rate with an interval',
    body: (
      <>
        <p>{`Generate one reply from the tuned model and one from the reference for ${EVAL.N} test prompts, and let a judge pick the better of each pair. Here the tuned model won ${EVAL.k}: p̂ = ${f2(E_P, 2)}. The standard error is √(0.70 × 0.30 / ${EVAL.N}) = 0.0458, and the 95% interval is 0.70 ± 1.96 × 0.0458, from ${f2(E_LO, 2)} to ${f2(E_HI, 2)}. A tie, 0.50, is outside it, so the model really is better; but the size could be anything from a modest to a large win. In the toy the exact value is ${f3(EVAL.exact)}, inside the interval, as it should be about 19 times in 20.`}</p>
        <p>{`The interval shrinks with the square root of the number of comparisons: ± ${f2(E_N[0].half, 2)} at 25, ± ${f2(E_N[2].half, 2)} at 100, ± ${f2(E_N[3].half, 2)} at 400. Resolving 5 points at p = 0.5 needs 1.96² × 0.25 / 0.05² = ${E_NEED} comparisons. Count a tie as half a win, use the same prompts for both models, and remember the judge has its own bias: a model judge that likes long answers will pass the failure of step 8. This interval assumes enough comparisons for the normal approximation; with a handful, report the counts.`}</p>
      </>
    ),
    stage: at(10, <EvalMovie />),
    takeaway: `${EVAL.k} of ${EVAL.N}: ${f2(E_P, 2)}, interval ${f2(E_LO, 2)} to ${f2(E_HI, 2)}; ±5 points needs ${E_NEED} comparisons.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is a preference row, and what does DPO optimise?</dt><dd>(prompt, chosen, rejected). DPO raises −ln σ(β × [log-ratio of chosen − log-ratio of rejected]), where each log-ratio is policy against frozen reference. On the example pair the gap is {nt(H_GAP)}, h = {nt(H_MARGIN)} and the loss {f4(H_LOSS)}, from ln 2 at the start.</dd></dl>
        <dl className="lsn-qa"><dt>Why is RLHF heavier?</dt><dd>It holds a policy, a critic, a reward model and a reference, and must generate. In the 7B example that is {f2(PPO_GB, 0)} GB against {f2(DPO_GB, 0)} GB for DPO, or {f2(LORA_DPO_GB, 1)} GB with a shared LoRA base.</dd></dl>
        <dl className="lsn-qa"><dt>What does β do?</dt><dd>It sets how far the policy may move from the reference: the target is π_ref · exp(r / β). Small β drifts and chases reward; large β barely moves. In the runs the best win rate sat between 0.1 and 0.3.</dd></dl>
        <dl className="lsn-qa"><dt>Did DPO beat a reward model plus RL here?</dt><dd>No: {f3(D.win)} against {f3(P.win)}, spread ±{f3(D.winsd)}. It matched it with half the models and no sampling.</dd></dl>
        <dl className="lsn-qa"><dt>Name two failure modes.</dt><dd>The chosen answer can lose probability while the margin grows ({pc(D.fell)} of seeded pairs); and the summed log-ratio favours length (a length-loving labeller moved the mean from {f2(LEN.biased.lenRef, 0)} to {f2(LEN.biased.len, 0)} tokens).</dd></dl>
        <dl className="lsn-qa"><dt>How do you report a win rate?</dt><dd>With an interval: {EVAL.k} of {EVAL.N} is {f2(E_P, 2)} ± {f2(E_HI - E_P, 2)}, and about {E_NEED} comparisons are needed for ±5 points.</dd></dl>
      </>
    ),
    stage: at(11, <LossMovie />),
    takeaway: 'Pairs, four models against two, the loss and its gradient, β, a tie with RL here, two failure modes, variants, on-policy data, win rate with an interval.',
  },
];

export default function LcDpoAndPreferenceOptimization({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS_} next={next} />;
}
void GB; void T_H1; void ACC;
