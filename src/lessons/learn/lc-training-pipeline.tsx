import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { ComputeMovie, LongMovie, MapMovie, MixMovie } from '../three/learn/TplMoviesA';
import { GateMovie, RlMovie, StageMovie, ToyMovie } from '../three/learn/TplMoviesB';
import { CheckMovie, ContMovie, TimeMovie, WholeMovie } from '../three/learn/TplMoviesC';
import {
  ATTN_BREAK, NG, NG2, CDIST, HOURS, DAYS, COST, attnRatio, wil, PRE_T, CONT, C_TOT, COMPUTE_DAYS_ON_PATH, FLOPS, FL_TOT, HUMAN, HW, LAYERS, LEAK_N, LONG_PER_TOK, LONG_T, LONG_VS_6ND, MATH_ALL, MATH_EXTRA, MATH_MID, MATH_PRE, MID_TOK, N, N_GATES, NT, OV5, OV8, PASS_ALL,
  POST_TOK, PRE_TOK, PRE_VS_SFT, RERUN, RUNS, SAFE, SCHED_END, SHARE, SHARE_POST, SHARE_PRE, SEEDS, TOT_TOK, benign, benignAt, ci, f2, gateOf, GATES, CAND, harm, pairCI, PAIR, pc, pp, sci, stageM, tk, unpairedSE, usd, RT, MARGIN,
} from '../three/learn/tplStoryData';

const FLOW = ['The map', 'Compute', 'Mixtures', 'Long context', 'The toy', 'First stages', 'Preference + RL', 'Paired gate', 'Checklist', 'Contamination', 'Timeline', 'Whole run'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Training pipeline flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const LL = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/lessons/${to}`}>{children}</a>;
const wA = wil(RT[0][0], NT);
const gB = pairCI(PAIR.rl[1]), gC = pairCI(PAIR.rl[2]);
const dr = RUNS.diffRl, dm = RUNS.diffMix;

const STEPS: LessonStep[] = [
  {
    title: 'The map: seven stages, seven token budgets',
    body: (
      <>
        <p className="lsn-definition">A <b>training pipeline</b> is the ordered list of training runs that turn random weights into a released assistant. Each run starts from the weights the one before it produced, and each uses different data and sometimes a different loss.</p>
        <p><b>In plain words:</b> one model goes to school seven times, and each class is much smaller than the one before.</p>
        <p>{`This lesson follows one made-up model through the whole path and keeps the books. The other lessons in this track open one stage at a time; this one is the map that joins them. We assume a model with N = ${ci(N)} parameters. The page's compute-optimal ratio is about 20 training tokens per parameter, so pretraining reads 20 × 7 B = ${tk(PRE_TOK)} tokens. We then assume ${tk(20e9)} for mid-training, ${tk(5e9)} for long context, and for the stages that teach behaviour: ${ci(1e6)} demonstrations of 600 tokens is 600 M tokens, ${ci(200000)} preference pairs of two 400-token answers is 160 M, and ${ci(50000)} RL prompts with 8 samples of 600 tokens is 240 M. Safety tuning adds 50 M. The total is ${f2(TOT_TOK / 1e9, 2)} B tokens, and the last four stages are only ${f2(POST_TOK / 1e9, 2)} B of them, ${pc(POST_TOK / TOT_TOK, 2)}.`}</p>
        <p>{'The second scene lines the stages up by what each learns from and which loss it uses. Every size here is assumed and labelled; what carries over is the method of writing the budget down before spending anything. Stage by stage, the deep dives are '}<LL to="lc-pretraining-llms-from-scratch">pretraining</LL>{', '}<LL to="lc-supervised-fine-tuning">supervised fine-tuning</LL>{', '}<LL to="lc-dpo-and-preference-optimization">DPO</LL>{', '}<LL to="lc-rlhf">RLHF</LL>{' and '}<LL to="lc-rl-for-reasoning-grpo">RL for reasoning</LL>{'; the chapter this lesson accompanies is '}<L to="llms-genai/training-pipeline">Training Pipeline</L>.</p>
      </>
    ),
    stage: at(0, <MapMovie />),
    takeaway: `${tk(PRE_TOK)} pretraining tokens against ${f2(POST_TOK / 1e9, 2)} B for the four behaviour stages: ${pc(POST_TOK / TOT_TOK, 2)} of ${f2(TOT_TOK / 1e9, 2)} B.`,
  },
  {
    title: 'Compute per stage: 6ND, stage by stage',
    body: (
      <>
        <p className="lsn-definition">The page's rule is C ≈ 6ND: about 2N FLOPs per token forward and 4N backward, times the tokens D. Applying it stage by stage turns a token budget into a compute budget.</p>
        <p><b>In plain words:</b> multiply the model size by the tokens read and by six, and you know the bill before you start.</p>
        <p>{`Pretraining: 6 × ${sci(N, 0)} × ${sci(PRE_TOK)} = ${sci(FLOPS[0])} FLOPs. SFT: 6 × ${sci(N, 0)} × ${sci(600e6)} = ${sci(FLOPS[3])}. Pretraining is ${ci(PRE_VS_SFT)} times larger. Two stages need more than 6N per token. A preference step also runs the frozen reference model forward, and an RL step must first sample its answers, so we assume 8N per token for both (6N to update plus 2N for the extra forward pass); that is an assumption, not a measurement. Adding all seven stages (long context is worked in the next step) gives ${sci(FL_TOT)} FLOPs, of which pretraining is ${pc(SHARE_PRE, 1)} and SFT, preference, RL and safety together ${pc(SHARE_POST, 2)}.`}</p>
        <p>{`The second scene turns FLOPs into money, with assumed hardware: ${sci(HW.peak, 0)} FLOP/s peak per accelerator, ${pc(HW.util)} of it used, ${HW.n} accelerators at $${HW.price} an hour. Pretraining is ${ci(HOURS[0])} accelerator-hours, about ${f2(DAYS[0], 2)} days and ${usd(COST[0])}; the whole pipeline is ${usd(C_TOT)} of compute. How the work is actually spread over thousands of devices is in `}<L to="mlops/gpu-and-distributed-training">GPU/AI infrastructure and distributed training</L>{'. The point to hold on to: the stages that decide behaviour are a rounding error in FLOPs, so their cost is people and care, not compute.'}</p>
      </>
    ),
    stage: at(1, <ComputeMovie />),
    takeaway: `Pretraining ${pc(SHARE_PRE, 1)} of ${sci(FL_TOT)} FLOPs; the four behaviour stages ${pc(SHARE_POST, 2)}; all of it ${usd(C_TOT)}.`,
  },
  {
    title: 'Data mixture changes between stages',
    body: (
      <>
        <p className="lsn-definition">A <b>data mixture</b> is the share of each source in a stage's tokens. The mixture is chosen per stage, and the later stages are mostly new task data plus a slice of replay from older data.</p>
        <p><b>In plain words:</b> the diet changes each term, and later terms keep a little of the old diet so nothing is forgotten.</p>
        <p>{`Follow the maths-and-science source. We assume it is 5% of pretraining: 5% × ${tk(PRE_TOK)} = ${tk(MATH_PRE)} tokens. Mid-training leans on it at 30% of ${tk(MID_TOK)}, which is ${tk(MATH_MID)}. The share of the mix grows six times, yet the tokens grow only ${pc(MATH_EXTRA)}, because the stage is small: ${tk(MATH_PRE)} + ${tk(MATH_MID)} = ${tk(MATH_ALL)} in all. Mid-training is ${pc(MID_TOK / (PRE_TOK + MID_TOK), 1)} of the tokens but ${pc(MATH_MID / MATH_ALL)} of the maths. That is how a small, well-chosen stage moves what the model has seen most recently.`}</p>
        <p>{'The second scene stacks the assumed mixes of all seven stages. Past mid-training the sources change into task data (demonstrations, answer pairs, checkable prompts) and a replay share, which is how SFT and later stages avoid erasing earlier skills; step 6 measures what happens when that protection is thin. Where task data comes from, including model-written data, is in '}<LL to="lc-synthetic-data-for-training">synthetic data for training</LL>{', and the cleaning that happens before any mixture is in '}<LL to="lc-pretraining-llms-from-scratch">pretraining</LL>.</p>
      </>
    ),
    stage: at(2, <MixMovie />),
    takeaway: `Maths share ×6 (5% → 30%) but maths tokens only +${pc(MATH_EXTRA)}; mid-training is ${pc(MID_TOK / (PRE_TOK + MID_TOK), 1)} of tokens, ${pc(MATH_MID / MATH_ALL)} of maths.`,
  },
  {
    title: 'Long context: where 6ND stops being enough',
    body: (
      <>
        <p className="lsn-definition"><b>Long-context training</b> continues the same next-token loss on much longer sequences. The weights cost the same per token, but attention must compare each token with every earlier one, and that cost grows with the length.</p>
        <p><b>In plain words:</b> reading a longer page costs more per word, because every word looks back over more words.</p>
        <p>{`The 6ND rule ignores that term. Assume ${LAYERS} layers of width 4,096. In one layer, a token at an average of T ÷ 2 earlier positions spends 2d FLOPs scoring and 2d mixing for each, which is 2dT; over ${LAYERS} layers that is 2 × ${LAYERS} × 4,096 × T = 262,144 × T. At T = 4,096 this is ${sci(2 * LAYERS * 4096 * 4096)}, ${pc(2 * LAYERS * 4096 * 4096 / (2 * N), 1)} of the 2N = ${sci(2 * N)} the weights cost. At T = ${ci(LONG_T)} it is ${pc(2 * LAYERS * 4096 * LONG_T / (2 * N), 1)}. With backward counted as twice the forward, a long-context token costs 3 × (${sci(2 * N)} + ${sci(2 * LAYERS * 4096 * LONG_T)}) = ${sci(LONG_PER_TOK)}, against 6N = ${sci(6 * N)}: ${f2(LONG_VS_6ND, 2)} times what the rule says. Our 5 B tokens cost ${sci(FLOPS[2])}, not ${sci(6 * N * 5e9)}.`}</p>
        <p>{`The second scene sweeps the length. Attention equals the weight cost at T = N ÷ (L × d) = ${ci(ATTN_BREAK)} tokens, and beyond that it is the larger part. This is why long context is its own short stage at the end of pretraining rather than something trained from the start; the architecture side is in `}<LL to="lc-foundation-model-internals">foundation model internals</LL>.</p>
      </>
    ),
    stage: at(3, <LongMovie />),
    takeaway: `Attention is ${pc(attnRatio(PRE_T), 1)} of 2N at 4 k and ${pc(attnRatio(LONG_T), 1)} at 32 k; the long stage costs ${f2(LONG_VS_6ND, 2)} × 6ND; it passes 2N at ${ci(ATTN_BREAK)} tokens.`,
  },
  {
    title: 'A tiny model and three probe tasks',
    body: (
      <>
        <p className="lsn-definition">A <b>probe</b> is a small fixed test set for one ability, scored after every stage so a change shows up as a number, not a feeling.</p>
        <p><b>In plain words:</b> before changing a model, decide the questions you will keep asking it.</p>
        <p>{`From here the lesson measures instead of assuming. We built a toy: a network with 15 inputs, 64 tanh units and 6 output classes, trained through five stages that mirror the real ones in shape (plain loss, plain loss with a new mix, demonstrations, a pairwise loss, a checkable reward). It is a made-up classification toy, not a language model, and it exists so the pipeline can run in seconds and be repeated in ${SEEDS} seeded worlds. Three probe tasks are made up: A (general), B (follow an instruction, with a tag in the input) and C (reasoning with a checkable answer). Each has ${NT} fresh items.`}</p>
        <p>{`Score one by hand. After pretraining, probe A gets ${RT[0][0]} of ${NT} right: ${pc(RT[0][0] / NT, 1)}. The standard error is √(${f2(wA.p, 3)} × ${f2(1 - wA.p, 3)} ÷ ${NT}) = ${f2(wA.se, 3)}, so the 95% interval is ${f2(wA.p, 3)} ± 1.96 × ${f2(wA.se, 3)}, from ${pc(wA.lo, 1)} to ${pc(wA.hi, 1)}. Probe B is ${RT[0][1]} of ${NT}, close to chance at 1 ÷ 6 = 16.7%, which is right because pretraining never saw B; C is ${RT[0][2]} of ${NT}. The interval is the habit worth keeping: a score without one invites reading noise as progress. The second scene lists what each toy stage trains on.`}</p>
      </>
    ),
    stage: at(4, <ToyMovie />),
    takeaway: `Probe A ${RT[0][0]}/${NT} = ${pc(RT[0][0] / NT, 1)} (${pc(wA.lo, 1)} to ${pc(wA.hi, 1)}); B and C start near chance; a score needs its interval.`,
  },
  {
    title: 'Pretrain, mid-train, SFT: what each moved',
    body: (
      <>
        <p className="lsn-definition">Between two checkpoints, an item is <b>lost</b> if it was right before and wrong after, and <b>gained</b> if the reverse. The change in right answers is gained minus lost, but the two numbers together say how much churn hides behind it.</p>
        <p><b>In plain words:</b> a net change of +102 can be 102 fixed and none broken, or 300 fixed and 198 broken; they are not the same model.</p>
        <p>{`Take the SFT stage on probe B in the first toy world. Before SFT ${RT[1][1]} of ${NT} are right; SFT breaks ${PAIR.step[1][1].lost} of them and fixes ${PAIR.step[1][1].won}, so ${RT[1][1]} − ${PAIR.step[1][1].lost} + ${PAIR.step[1][1].won} = ${RT[2][1]}. The same weights move probe A from ${RT[1][0]} to ${RT[2][0]} and probe C from ${RT[1][2]} to ${RT[2][2]}. B gains ${f2((RT[2][1] - RT[1][1]) / NT * 100, 1)} points while A and C pay. In the real pipeline the replay share of step 3 is the protection; here the toy shows what happens when it is thin.`}</p>
        <p>{`Across ${SEEDS} worlds the first four stages read: pretraining A ${pc(stageM(0, 0).m)}; mid-training lifts C from ${pc(stageM(0, 2).m)} to ${pc(stageM(1, 2).m)} and moves A to ${pc(stageM(1, 0).m)}; SFT brings B to ${pc(stageM(2, 1).m)}; preference tuning to ${pc(stageM(3, 1).m)}. Every stage lifts what it trains on and gives something back elsewhere. How SFT data is written and masked is in `}<LL to="lc-supervised-fine-tuning">supervised fine-tuning</LL>{'; do not read these toy sizes as real ones.'}</p>
      </>
    ),
    stage: at(5, <StageMovie />),
    takeaway: `SFT in one world: B ${RT[1][1]} − ${PAIR.step[1][1].lost} + ${PAIR.step[1][1].won} = ${RT[2][1]} right, while A and C fell; means over ${SEEDS} worlds in the table.`,
  },
  {
    title: 'Preference and RL: a gain and a loss',
    body: (
      <>
        <p className="lsn-definition"><b>Preference tuning</b> pushes the model toward the answer people chose over the one they rejected. <b>RL with a checkable reward</b> samples several answers per prompt and pushes toward the ones a checker marks right, comparing each to its own group.</p>
        <p><b>In plain words:</b> the last two stages sharpen a behaviour, and the sharpening can reach past the task it was aimed at.</p>
        <p>{`Count the RL step in the first toy world, against the preference checkpoint. Probe C: ${RT[3][2]} − ${PAIR.rl[2].lost} + ${PAIR.rl[2].won} = ${RT[4][2]}, a gain of ${f2((RT[4][2] - RT[3][2]) / NT * 100, 1)} points. Probe B: ${RT[3][1]} − ${PAIR.rl[1].lost} + ${PAIR.rl[1].won} = ${RT[4][1]}, a loss of ${f2((RT[3][1] - RT[4][1]) / NT * 100, 1)} points. RL saw only C prompts, so it paid for C with B. A common repair is to put prompts for the other tasks into the RL mix. With 500 B and 500 A prompts added, B ends at ${RT[5][1]} and C at ${RT[5][2]}: a smaller loss and a smaller gain.`}</p>
        <p>{`Averaged over ${SEEDS} worlds the change from the preference checkpoint is, for RL: A ${pp(dr[0].m)}, B ${pp(dr[1].m)}, C ${pp(dr[2].m)} points; with the mix: A ${pp(dm[0].m)}, B ${pp(dm[1].m)}, C ${pp(dm[2].m)}. The mix cuts the B loss by about three quarters and does not remove it. Whether this is a toy artefact or a real habit has to be measured on a real model, which is what the next steps are for. The mechanics of each objective are in `}<LL to="lc-dpo-and-preference-optimization">DPO</LL>{', '}<LL to="lc-rlhf">RLHF</LL>{' and '}<LL to="lc-rl-for-reasoning-grpo">GRPO</LL>.</p>
      </>
    ),
    stage: at(6, <RlMovie />),
    takeaway: `RL: C ${pp(dr[2].m)}, B ${pp(dr[1].m)} points over ${SEEDS} worlds; the mix keeps B to ${pp(dm[1].m)} and C to ${pp(dm[2].m)}.`,
  },
  {
    title: 'A regression gate is a paired interval',
    body: (
      <>
        <p className="lsn-definition">A <b>regression gate</b> is a rule that blocks a checkpoint if some score fell by more than an allowed margin. Because both checkpoints answer the same items, the fall is judged with a <b>paired</b> interval built from the lost and gained counts.</p>
        <p><b>In plain words:</b> do not ask whether two scores look different; ask whether the items that flipped flipped mostly one way, with the noise accounted for.</p>
        <p>{`Probe B, RL against preference: ${PAIR.rl[1].lost} lost, ${PAIR.rl[1].won} gained, n = ${NT}. The change is (${PAIR.rl[1].won} − ${PAIR.rl[1].lost}) ÷ ${NT} = ${f2(gB.d, 3)}. The standard error is √(${PAIR.rl[1].lost + PAIR.rl[1].won} − ${Math.abs(PAIR.rl[1].won - PAIR.rl[1].lost)}² ÷ ${NT}) ÷ ${NT} = ${f2(gB.se, 4)}, so the 95% interval is ${f2(gB.d, 3)} ± 1.96 × ${f2(gB.se, 4)}, from ${f2(gB.lo, 3)} to ${f2(gB.hi, 3)}. We set the gate (an assumption) so that the lower end must stay above −${MARGIN}, a 3-point allowance. It is far below, so B fails. Probe C: +${f2(gC.d, 3)}, lower end ${f2(gC.lo, 3)}, above zero, so the claimed gain is real by the same measure.`}</p>
        <p>{`Pairing matters. Treating the two scores as independent gives a standard error of ${f2(unpairedSE(RT[3][1], RT[4][1]), 3)} for B instead of ${f2(gB.se, 3)}: ${pc(1 - gB.se / unpairedSE(RT[3][1], RT[4][1]))} wider, from the same items. And to halve any interval you need four times the items, because the error shrinks with the square root of n. How to build the probe sets themselves is in `}<LL to="lc-evaluation-and-serving">evaluation and serving</LL>.</p>
      </>
    ),
    stage: at(7, <GateMovie />),
    takeaway: `B: ${f2(gB.d, 3)}, interval ${f2(gB.lo, 3)} to ${f2(gB.hi, 3)}, below −${MARGIN}: FAIL. C: lower end ${f2(gC.lo, 3)} above 0: PASS.`,
  },
  {
    title: 'The release checklist, pass or fail',
    body: (
      <>
        <p className="lsn-definition">A <b>release checklist</b> is a list of gates written before the run, each a pass or fail by arithmetic, with the rule that one fail means no release.</p>
        <p><b>In plain words:</b> the decision is made by numbers fixed in advance, so nobody argues it after seeing the result.</p>
        <p>{`The RL candidate has five gates. Three come from the toy probes: A (no drop beyond 3 points) passes with a lower end of ${f2(gateOf(GATES[0], CAND[0]).lo, 3)}, B fails at ${f2(gateOf(GATES[1], CAND[0]).lo, 3)}, C passes at ${f2(gateOf(GATES[2], CAND[0]).lo, 3)}. Two come from assumed safety suites. On ${SAFE.harmN} harmful prompts, ${SAFE.harmBad} got a bad answer: ${pc(harm.p, 2)}, upper end ${pc(harm.hi, 2)}, under the 5% maximum, so it passes. On ${SAFE.benignN} harmless prompts, ${SAFE.benignRef} were refused: ${pc(benign.p, 2)}, which looks under the 8% maximum, but the upper end is ${pc(benign.hi, 2)}, so it fails. ${PASS_ALL[0]} of ${N_GATES} gates pass.`}</p>
        <p>{`The last gate is the instructive one: the point estimate was fine and the sample was too small to say so. Solving 1.96 × √(0.07 × 0.93 ÷ n) ≤ 0.01 gives n = ${ci(benign.need)} prompts; at n = 1,200 the upper end is still ${pc(benignAt(1200), 2)}. The mixed-prompt candidate passes ${PASS_ALL[1]} of ${N_GATES} as well, failing B (lower end ${f2(gateOf(GATES[1], CAND[1]).lo, 3)}) and the refusal gate. So neither ships; the preference checkpoint stays, and the next run fixes B and measures refusals on ${ci(benign.need)} prompts. Serving-side measurement is in `}<LL to="lc-evaluation-and-serving">evaluation and serving</LL>.</p>
      </>
    ),
    stage: at(8, <CheckMovie />),
    takeaway: `RL ${PASS_ALL[0]} of ${N_GATES}, RL + mix ${PASS_ALL[1]} of ${N_GATES}: do not ship; the refusal gate needs ${ci(benign.need)} prompts, not ${SAFE.benignN}.`,
  },
  {
    title: 'Contamination: is the test set in the training data?',
    body: (
      <>
        <p className="lsn-definition"><b>Contamination</b> means test items, or near copies of them, appear in training data, so the score measures memory instead of ability. A common check slides a window of n words over each test item and counts how many windows appear in the training text.</p>
        <p><b>In plain words:</b> look for the exam questions in the textbook before trusting the exam result.</p>
        <p>{`A made-up test question has ${OV8.windows + NG - 1} words, and a training page holds it with one word changed. With windows of ${NG} words there are ${OV8.windows + NG - 1} − ${NG} + 1 = ${OV8.windows} windows, and ${OV8.hits} appear on the page: ${pc(OV8.share, 1)}. With a flag line at 50% (assumed) that is missed, because one changed word breaks ${NG} windows of ${NG} words. With windows of ${NG2} words it is ${OV5.hits} of ${OV5.windows}, ${pc(OV5.share, 1)}, and it is flagged: the same word breaks only ${NG2} windows. The lesson is that near copies slip past a long window, so the window and the line are choices to test, not defaults.`}</p>
        <p>{`The toy shows why it matters. We copied ${LEAK_N} of the 300 probe-C items, each with a little noise, 10 times into the RL prompts. The distance from a test item to its nearest RL prompt is at most ${f2(CDIST.maxLeak, 3)} for every leaked item and at least ${f2(CDIST.minClean, 3)} for every clean one, so a threshold of 0.5 finds exactly ${LEAK_N} in every world. The reported C score is ${pc(CONT.all.m, 1)} with the leak against ${pc(CONT.cleanRunAll.m, 1)} without: ${pp(CONT.all.m - CONT.cleanRunAll.m)} points that were never skill. On the ${LEAK_N} leaked items alone it is ${pc(CONT.leaked.m, 1)} against ${pc(CONT.cleanRunLeaked.m, 1)}. Report the clean ${300 - LEAK_N}: ${pc(CONT.clean.m, 1)}. The matching pre-training clean-up is in `}<LL to="lc-pretraining-llms-from-scratch">pretraining</LL>{'; how test sets are built is in '}<LL to="lc-evaluation-and-serving">evaluation and serving</LL>.</p>
      </>
    ),
    stage: at(9, <ContMovie />),
    takeaway: `${OV8.hits} of ${OV8.windows} windows (${pc(OV8.share, 1)}) missed at ${NG} words; ${OV5.hits} of ${OV5.windows} (${pc(OV5.share, 1)}) flagged at ${NG2}. The toy leak added ${pp(CONT.all.m - CONT.cleanRunAll.m)} points.`,
  },
  {
    title: 'Timeline and cost: where the time goes',
    body: (
      <>
        <p className="lsn-definition">The <b>critical path</b> is the longest chain of things that must happen in order. In a training pipeline the long steps are usually people's work that has to be ready before a compute stage can start.</p>
        <p><b>In plain words:</b> the GPUs spend most of the calendar waiting for the data, the labels and the checks.</p>
        <p>{`Pretraining: ${sci(FLOPS[0])} ÷ ${sci(HW.peak * HW.util, 1)} ÷ 3,600 = ${ci(HOURS[0])} accelerator-hours, ÷ ${HW.n} ÷ 24 = ${f2(DAYS[0], 2)} days. With assumed people times (${HUMAN.corpus} days for the corpus, ${HUMAN.sftData} for the SFT data, ${HUMAN.prefLabel} to label preferences after SFT, ${HUMAN.rlEnv} to build the RL environment, ${HUMAN.redteam} red-teaming, ${HUMAN.gates} gates, ${HUMAN.release} release) the earliest finish is day ${f2(SCHED_END, 0)}, and ${f2(COMPUTE_DAYS_ON_PATH, 1)} of those days are compute: ${pc(COMPUTE_DAYS_ON_PATH / SCHED_END)}. People's days are assumptions; the compute days are step 2's arithmetic.`}</p>
        <p>{`The second scene prices a failure. If a gate sends you back to RL, the compute to redo RL and what follows is ${usd(RERUN[5].cost)}; from preference ${usd(RERUN[4].cost)}; from SFT ${usd(RERUN[3].cost)}; from the very start ${usd(RERUN[0].cost)}. Late stages are cheap to repeat and early ones are not, which is why the cheap-to-repeat stages are where a pipeline experiments, and why the gates sit before the expensive ones are launched. Writing good data quickly is the lever on the long bars: see `}<LL to="lc-synthetic-data-for-training">synthetic data for training</LL>.</p>
      </>
    ),
    stage: at(10, <TimeMovie />),
    takeaway: `Compute is ${f2(COMPUTE_DAYS_ON_PATH, 1)} of ${f2(SCHED_END, 0)} days; redoing RL costs ${usd(RERUN[5].cost)}, redoing everything ${usd(RERUN[0].cost)}.`,
  },
  {
    title: 'The whole run, and a check',
    body: (
      <>
        <p>{`Read the run back in one line per stage: pretraining ${tk(PRE_TOK)} tokens and ${pc(SHARE[0], 1)} of the FLOPs, mid-training ${pc(SHARE[1], 1)}, long context ${pc(SHARE[2], 1)}, then four behaviour stages that together are ${pc(SHARE_POST, 2)} of the FLOPs and decide almost everything a user notices. The toy then showed that each of those stages lifts what it trains and gives something back, that a per-stage gain can hide a loss elsewhere, and that a paired interval is how you tell. Distilling the result into a smaller model, if you need one, comes after these gates: see `}<LL to="lc-knowledge-distillation">knowledge distillation</LL>.</p>
        <dl className="lsn-qa"><dt>Why are the behaviour stages so cheap in FLOPs and still so important?</dt><dd>Because they do not teach the model facts; they steer what it does with what it already has. In this budget {f2(POST_TOK / 1e9, 2)} B tokens carry all four of them, and {pc(SHARE_POST, 2)} of the compute is the price. The cost is mostly writing and checking the data.</dd></dl>
        <dl className="lsn-qa"><dt>Can I trust the toy's numbers for a real model?</dt><dd>No. The arithmetic is exact, the sizes and prices are assumed, and the toy is a small classifier, not a language model. Its numbers show the shape of each effect (gains and losses travel together; leaks inflate scores) and nothing about the size of any effect in your model.</dd></dl>
        <dl className="lsn-qa"><dt>What would make RL safe for B here?</dt><dd>Not the mix alone: it cut the B loss from {f2(-dr[1].m * 100, 1)} to {f2(-dm[1].m * 100, 1)} points and no further. You would measure more repairs (a smaller step, a penalty for moving away from the checkpoint) against the same gates, and keep the preference checkpoint until one passes.</dd></dl>
        <dl className="lsn-qa"><dt>Where do I start on my own pipeline?</dt><dd>Write the probes and the gates before the first run, compute the token and FLOP budget per stage, and keep every checkpoint so a failed gate can be traced to one stage. Then change one stage at a time.</dd></dl>
      </>
    ),
    stage: at(11, <WholeMovie />),
    takeaway: `Seven stages, ${pc(SHARE_POST, 2)} of the FLOPs in the last four, ${PASS_ALL[0]} of ${N_GATES} gates for the RL candidate: write the gates first, ship only on all.`,
  },
];

export default function LcTrainingPipeline({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
