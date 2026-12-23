import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ForgetMovie, NetForgetMovie, SettingsMovie } from '../three/learn/ContMoviesA';
import { EwcHandMovie, FisherMovie, ReplayMovie } from '../three/learn/ContMoviesB';
import { BoardMovie, IsolationMovie, MetricMovie, TradeMovie } from '../three/learn/ContMoviesC';
import {
  AT, EH, END, GRID, HP, JOINT, LA, LB, MATS, NTEST, R, RH, S1, WIN_B, REPLAY_K, REPLAY_W, aa, acc, accM, bwt, closed, jointAA, n2, n3, rh, th1,
} from '../three/learn/contStoryData';

const FLOW = ['Forgetting', 'A real network', 'Three settings', 'Replay', 'EWC penalty', 'Fisher', 'Isolation', 'Metrics', 'Trade-off', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Continual learning flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const e1 = (v: number) => v.toExponential(1).replace('e-', ' × 10⁻').replace('e+', ' × 10');
const N = R.naive, NC = accM(N.cil), NT = accM(N.til), RC = accM(MATS.replay.cil), EC = accM(MATS.ewc.cil), ET = accM(MATS.ewc.til), IT = accM(MATS.iso.til);
const [fa, fb] = R.fisher.ex, lam = R.bestLam, dA = fa.now - fa.star;
const share = (i: number) => Math.round((GRID(i).filter((k) => k < 2).length / GRID(i).length) * 100);
const D = R.dom;
const a1 = AT(1), a100 = AT(100);
const sweep = R.ewc.map((e) => ({ lam: e.lam, til: aa(accM(e.m.til)), cil: aa(accM(e.m.cil)) }));

const STEPS: LessonStep[] = [
  {
    title: 'Forgetting, in two numbers',
    body: (
      <>
        <p className="lsn-definition"><b>Continual learning</b> trains one model on a sequence of tasks, seeing each task’s data only while that task is current. Its central problem is <b>catastrophic forgetting</b>: after learning task B, the model has lost what it knew about task A.</p>
        <p>{`Start with the smallest world in which this can happen: a model with two weights, θ₁ and θ₂. Task A is a bowl whose lowest point is at (1, 1). It is steep in θ₁ (curvature 4) and nearly flat in θ₂ (0.05), so A cares a great deal about θ₁ and hardly at all about θ₂. Task B is a different bowl with its lowest point at (−0.6, −1.2) and curvatures 0.4 and 3. The weights have just finished task A and sit at (1, 1), where A’s loss is 0. Now we train on B alone. B’s gradient there is (0.4 × 1.60, 3 × 2.20) = (${n2(S1.g[0])}, ${n2(S1.g[1])}). One step of size 0.1 moves the weights to (${n3(th1[0])}, ${n3(th1[1])}); B’s loss falls from ${n3(S1.lb0)} to ${n3(S1.lb1)}, and A’s loss, which was 0, becomes ${n3(S1.la1)}.`}</p>
        <p>{`That first step costs A very little, but nothing in B’s loss stops the walk, and each step is another small loss for A. After 150 steps the weights sit at B’s lowest point, (${n2(END.naive[0])}, ${n2(END.naive[1])}), and A’s loss is ${n3(LA(END.naive))}. Nothing was erased on purpose; A’s weights were simply reused for B, because B’s loss never mentions A. Every method in this lesson is a way of putting some memory of A back into that update.`}</p>
        <Tex block>{String.raw`\theta \leftarrow \theta - \alpha\,\nabla_\theta L_B(\theta)\qquad\text{(no term for task A)}`}</Tex>
      </>
    ),
    stage: at(0, <ForgetMovie />),
    takeaway: 'Nothing in the loss of task B mentions task A, so A gets overwritten.',
  },
  {
    title: 'A real network forgets the same way',
    body: (
      <>
        <p>{`Now a real, small network: two inputs, 16 hidden units, six outputs, ${R.cfg.params} weights in all. The data are six blobs of points on a ring, two blobs per task: classes 0 and 1 are task A, classes 2 and 3 task B, classes 4 and 5 task C. The network trains on A for 500 steps, then B, then C, and never sees old data again. Its answer to “which class?” is a softmax, p = e^z / Σ e^z over its six scores z.`}</p>
        <p>{`Follow one test point of task A, at (${n2(HP.x[0])}, ${n2(HP.x[1])}), whose true class is ${HP.y}. After training on A the network’s score for class ${HP.y} is ${n2(HP.zA[HP.y])}, so e^${n2(HP.zA[HP.y])} is about ${Math.round(HP.eA[HP.y])} while the other five together are only about ${HP.restA.toFixed(1)}; the probability of the right class is ${n3(HP.pA[HP.y])}. After training on B the score for class ${HP.y} has dropped to ${n2(HP.zB[HP.y])} (e^${n2(HP.zB[HP.y])} ≈ ${Math.round(HP.eB[HP.y])}) while class ${WIN_B}, a task-B class, climbed to ${n2(HP.zB[WIN_B])} (e^${n2(HP.zB[WIN_B])} ≈ ${Math.round(HP.eB[WIN_B])}). The probability of the right class is now ${n3(HP.pB[HP.y])}, and the network answers class ${WIN_B}.`}</p>
        <p>{`Over all ${NTEST} test examples of task A the accuracy goes ${n2(NC[0][0])} after training A, ${n2(NC[1][0])} after B and ${n2(NC[2][0])} after C (a guess among six classes would score 0.17). The curves show it happening during training, and the maps show why: the part of the plane that answers class 0 or 1 is ${share(0)}% of the grid after A, ${share(1)}% after B and ${share(2)}% after C. Each new task takes over the territory.`}</p>
      </>
    ),
    stage: at(1, <NetForgetMovie />),
    takeaway: 'The real network loses task A the same way: its probability for A’s classes collapses and B’s classes take over the map.',
  },
  {
    title: 'Task-, class- and domain-incremental: how the test is asked',
    body: (
      <>
        <p>{`How bad forgetting looks depends on what the model is asked at test time. The same trained network, the same test point, can be graded in different ways. After training on B our point had scores (${HP.zB.map((v) => n2(v)).join(', ')}). In the class-incremental setting the network must pick the largest of all six, which is class ${WIN_B}: wrong. In the task-incremental setting it is told “this is a task-A example” and compares only the two classes of A, ${n2(HP.zB[0])} against ${n2(HP.zB[1])}: class ${HP.y}, right. Over all of A’s test examples that is ${n2(NC[1][0])} for class-incremental against ${n2(NT[1][0])} for task-incremental, from the same weights.`}</p>
        <p>{`The third setting, domain-incremental, keeps the classes but changes the inputs. We trained a two-class network on one layout of the blobs (class 0 on the left, class 1 on the right), then on the same two classes in a second domain: shifted up and mirrored, so class 0 now sits on the right. After the second domain the network scored ${D.naive[1][0]} of 80 on the first (${n2(acc(D.naive[1][0]))}: every answer flipped) and ${D.naive[1][1]} of 80 on the second; trained on both at once it scores ${D.joint[0]} and ${D.joint[1]}. So one network can hold both domains, because they differ in height; sequential training just does not keep them.`}</p>
        <ul className="lsn-defs">
          <li style={{ '--def': '#16a34a' } as never}><b>Task-incremental</b>the task identity is given at test time, so the model only chooses among that task’s classes. Easiest.</li>
          <li style={{ '--def': '#7c3aed' } as never}><b>Domain-incremental</b>same classes, shifted inputs, no task identity needed to answer.</li>
          <li style={{ '--def': '#dc2626' } as never}><b>Class-incremental</b>new classes arrive; the model must choose among everything seen so far. Hardest.</li>
        </ul>
      </>
    ),
    stage: at(2, <SettingsMovie />),
    takeaway: 'The same weights look much better when the task is announced; class-incremental is the honest, hard test.',
  },
  {
    title: 'Replay: keep a few old examples and train on them too',
    body: (
      <>
        <p>{`The most direct fix is to keep a small buffer of old examples and mix them into every step. Take the two-weight world after 10 steps on B alone: the weights are at (${n2(RH.th[0])}, ${n2(RH.th[1])}). B’s gradient there is (${n2(RH.b[0])}, ${n2(RH.b[1])}). The buffer stands in for task A, whose gradient at this point is (4 × ${n2(RH.th[0] - 1)}, 0.05 × ${n2(RH.th[1] - 1)}) = (${n2(RH.a[0])}, ${n2(RH.a[1])}); counted at a weight of ${REPLAY_W} it becomes (${n2(RH.wa[0])}, ${n2(RH.wa[1])}), and the sum is (${n2(RH.tot[0])}, ${n2(RH.tot[1])}). Look at θ₁: plain training would change it by ${n3(RH.nxtNaive[0] - RH.th[0])} (further from A), replay changes it by ${n3(RH.nxtReplay[0] - RH.th[0])} (back toward A). After 150 steps replay ends at (${n2(END.replay[0])}, ${n2(END.replay[1])}) with A’s loss ${n3(LA(END.replay))}, instead of ${n3(LA(END.naive))}.`}</p>
        <p>{`In the real network the buffer holds ${REPLAY_K} examples of each old class. While training task C it holds ${REPLAY_K * 4} stored examples (of 240 in all, 8%), so each step uses 40 new plus ${REPLAY_K * 4} stored, 60 examples. Task A’s accuracy after C rises from ${n2(NC[2][0])} to ${n2(RC[2][0])} and task B’s from ${n2(NC[2][1])} to ${n2(RC[2][1])}. The bar chart shows the trend over buffer sizes; even one stored example per class helps a great deal.`}</p>
        <p>Variants differ in what they store. <b>Experience replay</b> keeps real examples; <b>generative replay</b> trains a generator and samples fake old data from it when raw data may not be kept; <b>GEM</b> and <b>A-GEM</b> use the buffer only to correct B’s gradient so that the buffer’s loss does not go up. Replay is simple and usually the strongest, at the price of memory and the right to keep the data.</p>
      </>
    ),
    stage: at(3, <ReplayMovie />),
    takeaway: 'Replay adds a small share of old-task gradient to every step; a handful of stored examples already helps.',
  },
  {
    title: 'EWC, the penalty worked by hand',
    body: (
      <>
        <p>Replay needs old data. <b>Elastic weight consolidation (EWC)</b> keeps only a summary: where the weights were after task A, and how much each weight mattered. It trains on B with a spring on every weight pulling back to its old value, stiff for important weights and soft for unimportant ones:</p>
        <Tex block>{String.raw`L(\theta)=L_B(\theta)+\frac{\lambda}{2}\sum_i F_i\,(\theta_i-\theta^*_i)^2`}</Tex>
        <p>{`Here θ* = (1, 1) and the importance F is A’s curvature, (4, 0.05); take λ = 1. At the point we reached after one step, (${n3(th1[0])}, ${n3(th1[1])}), the distances are θ − θ* = (${n3(EH.d[0])}, ${n3(EH.d[1])}). The first spring costs ½ × 4 × (${n3(EH.d[0])})² = ${n3(EH.t[0])}, the second ½ × 0.05 × (${n3(EH.d[1])})² = ${n3(EH.t[1])}; the penalty is ${n3(EH.pen)}. Its gradient, λF(θ − θ*) = (${n3(EH.pull[0])}, ${n3(EH.pull[1])}), pulls both weights back, and θ₁’s spring is 80 times stiffer than θ₂’s, so θ₁ stays near 1 while θ₂ is free to go to B.`}</p>
        <p>{`Run it for 150 steps and EWC ends at (${n2(END.ewc[0])}, ${n2(END.ewc[1])}) with A’s loss ${n3(LA(END.ewc))} and B’s loss ${n3(LB(END.ewc))}, against ${n3(LA(END.naive))} for plain training. It is exactly the point you would find by training on A and B together, ${n2(closed(1)[0])}, ${n2(closed(1)[1])}, because for bowls the penalty λ/2·F·(θ−θ*)² is identical to A’s own loss. In a real network A’s loss is not a bowl, so EWC is an approximation, and that is what the next step measures.`}</p>
      </>
    ),
    stage: at(4, <EwcHandMovie />),
    takeaway: 'EWC: stiff springs on the weights task A needs, soft springs elsewhere.',
  },
  {
    title: 'EWC in the real network: the Fisher information',
    body: (
      <>
        <p>{`In a real network nobody hands us F. The standard choice is the Fisher information: for each weight, the average over task A’s training examples of the squared slope of the log-likelihood, F = mean of g², with g = ∂ log p(y | x) / ∂θ. A weight whose slope is large on A’s examples is one the answers depend on. For the weight ${fa.name}, the four examples with the largest slope have g = ${fa.big.map((b) => n2(b.g)).join(', ')}; their squares are ${fa.big.map((b) => n2(b.g ** 2)).join(', ')}, and the other ${R.fisher.nEx - 4} examples add ${n3(fa.sumRest)}. The total is ${n3(fa.sumSq)}, so F = ${n3(fa.sumSq)} / ${R.fisher.nEx} = ${n3(fa.F)}.`}</p>
        <p>{`Plain training on B moves this weight from ${n3(fa.star)} to ${n3(fa.now)}, a drift of ${n3(dA)}. With λ = ${lam} the penalty for that one weight would be ½ × ${lam} × ${n3(fa.F)} × ${n3(dA)}² = ${n2(0.5 * lam * fa.F * dA ** 2)}. A different weight, ${fb.name}, has F = ${e1(fb.F)} and drifts ${n3(fb.now - fb.star)}; its penalty is about ${e1(0.5 * lam * fb.F * (fb.now - fb.star) ** 2)}, which is nothing. Most of the importance sits in a few weights; the rest of the net is free.`}</p>
        <p>{`The result, with λ = ${lam}: on the task-incremental reading the average accuracy after C is ${n2(aa(ET))}, about the same as training on everything together (${n2(jointAA('til'))}). On the class-incremental reading it is only ${n2(aa(EC))}. EWC protects the weights, but it does nothing about the shared output layer in which new classes outcompete old ones; that is why it needs the task id, or a replay buffer beside it.`}</p>
      </>
    ),
    stage: at(5, <FisherMovie />),
    takeaway: 'F = mean of squared log-likelihood slopes on task A; EWC holds the few weights with large F.',
  },
  {
    title: 'Parameter isolation and adapters',
    body: (
      <>
        <p>{`The third family gives each task its own parameters, so nothing can be overwritten. The simplest version in our network: train the body (2 → 16, ${R.cfg.H * 3} numbers) on task A, freeze it, and give every task a small head of its own. A head of two outputs has 2 × 16 + 2 = 34 numbers, so three heads are 102, exactly as many as one six-way head (6 × 16 + 6 = 102). Task B trains only its 34; the body and A’s head do not move at all. Task A’s accuracy is ${MATS.iso.til[0][0]} of ${NTEST} after A, ${MATS.iso.til[1][0]} after B and ${MATS.iso.til[2][0]} after C: not forgotten, because nothing it uses was touched. Task B reaches ${MATS.iso.til[1][1]} of ${NTEST} and C ${MATS.iso.til[2][2]} of ${NTEST} on the frozen body, so here the body from task A was good enough for the others.`}</p>
        <p>{`The price is that the model must know which head to use, so this is task-incremental by construction, and the parameter count grows with each task. At scale the same idea is an adapter. A layer of 1000 × 1000 weights has 1,000,000 numbers; a rank-8 low-rank adapter (LoRA) learns a product B·A of a 1000 × 8 and an 8 × 1000 matrix, 16,000 numbers, 1.6% of the layer, while the original weights stay frozen. One small adapter per task is swapped in by task identity. (The 1000 × 1000 layer is an illustrative size, not part of our network.)`}</p>
        <p>For language models the practical toolkit is the same three families: mix some of the original pretraining data into fine-tuning (replay), fine-tune with LoRA (isolation: it learns less and forgets less), and keep new facts in a retrieval store instead of in the weights.</p>
      </>
    ),
    stage: at(6, <IsolationMovie />),
    takeaway: 'Isolation: no forgetting at all, at the cost of growth and of needing the task id.',
  },
  {
    title: 'Measuring it: the accuracy matrix, average accuracy and backward transfer',
    body: (
      <>
        <p>{`To compare methods, record R[i][j], the accuracy on task j right after training task i. For plain training in the class-incremental reading the last row is ${NC[2].map((v) => n2(v)).join(', ')}. The average accuracy after the last task is the mean of that row: (${NC[2].map((v) => n2(v)).join(' + ')}) / 3 = ${n2(aa(NC))}. Backward transfer asks how much each old task changed from the moment it was learned to the end: task A went from ${n2(NC[0][0])} to ${n2(NC[2][0])}, a change of ${n2(rh(NC[2][0] - NC[0][0]))}; task B from ${n2(NC[1][1])} to ${n2(NC[2][1])}, a change of ${n2(rh(NC[2][1] - NC[1][1]))}. Their mean is BWT = ${n2(bwt(NC))}. A negative BWT is forgetting; zero means nothing was lost.`}</p>
        <Tex block>{String.raw`\mathrm{AA}=\frac1T\sum_{j=1}^{T}R_{T,j}\qquad \mathrm{BWT}=\frac{1}{T-1}\sum_{j=1}^{T-1}\left(R_{T,j}-R_{j,j}\right)`}</Tex>
        <p>{`The same two numbers for the other methods tell the story. Replay with ${REPLAY_K} per class: average ${n2(aa(RC))}, BWT ${n2(bwt(RC))}. EWC with λ = ${lam}: class-incremental average ${n2(aa(EC))}, BWT ${n2(bwt(EC))}, but task-incremental ${n2(aa(ET))} and ${n2(bwt(ET))}. Frozen body with own heads: average ${n2(aa(IT))}, BWT ${n2(bwt(IT))}, task-incremental only. Training on everything at once gives ${n2(jointAA('cil'))} class-incremental and ${n2(jointAA('til'))} task-incremental, the reference the methods try to match. A third quantity, forward transfer, asks whether learning earlier tasks helps a later one before it is trained; it needs an untrained baseline, so this lesson leaves it out.`}</p>
      </>
    ),
    stage: at(7, <MetricMovie />),
    takeaway: 'Average accuracy is the mean of the last row of R; BWT is the mean change of the old tasks since they were learned.',
  },
  {
    title: 'Stability versus plasticity',
    body: (
      <>
        <p>{`Every method sets a dial between two failures. A model that cannot change (stable) forgets nothing but cannot learn the new task; a model that changes freely (plastic) learns the new task and forgets the old. In EWC the dial is λ. In the two-weight world we can solve it exactly: the best compromise between L_B + λ·L_A in each weight is θ = (λ·h_A·c_A + h_B·c_B) / (λ·h_A + h_B), with h the curvature and c the bowl’s centre. For λ = 1 that gives θ₁ = (4 − 0.24) / 4.4 = ${n3(a1.p[0])} and θ₂ = (0.05 − 3.60) / 3.05 = ${n3(a1.p[1])}, with A’s loss ${n3(a1.la)} and B’s ${n3(a1.lb)}. Move to λ = 100 and A’s loss falls to ${n3(a100.la)} while B’s rises to ${n3(a100.lb)}; at λ = 0 it is B only (A’s loss ${n3(AT(0).la)}), and as λ grows the compromise slides to A’s centre, where B’s loss is ${n3(AT(1e9).lb)}.`}</p>
        <p>{`In the real network the λ sweep gives (task-incremental, class-incremental) average accuracy ${sweep.filter((s) => [0, 1, 10, 100].includes(s.lam)).map((s) => `${n2(s.til)} and ${n2(s.cil)} at λ = ${s.lam}`).join('; ')}. Here the cost of stiffness does not show up as slower learning for a long time, because our tasks are easy and the net has room to spare. It shows up as a cliff: at λ = 200 the spring term is so large that a gradient step of size 0.25 overshoots, training diverges and every task falls to chance (${n2(sweep[sweep.length - 1].til)}). In larger models the same dial appears as a tension between old-task accuracy and the accuracy of what you are learning now, and you pick λ on a validation set that includes both.`}</p>
      </>
    ),
    stage: at(8, <TradeMovie />),
    takeaway: 'Raise λ and the old task gets safer while the new one pays; choose λ by looking at both.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does fine-tuning on a new task hurt the old one?</dt><dd>{`Its loss does not mention the old task, so shared weights move wherever the new gradient points. In our two-weight world A’s loss goes from 0 to ${n3(LA(END.naive))}; in the network task A’s accuracy goes ${n2(NC[0][0])} → ${n2(NC[2][0])}.`}</dd></dl>
        <dl className="lsn-qa"><dt>What are the three incremental settings?</dt><dd>{`Task-incremental (task id given, choose among that task’s classes), domain-incremental (same classes, shifted inputs) and class-incremental (choose among all classes seen). The same weights scored ${n2(NT[1][0])} task-incremental and ${n2(NC[1][0])} class-incremental on task A.`}</dd></dl>
        <dl className="lsn-qa"><dt>How does replay work, and what does it cost?</dt><dd>{`Mix stored old examples into each step. ${REPLAY_K} per class lifted task A after C from ${n2(NC[2][0])} to ${n2(RC[2][0])}. It costs memory and needs permission to keep the data.`}</dd></dl>
        <dl className="lsn-qa"><dt>Write the EWC penalty and say what F is.</dt><dd>{`λ/2 · Σ F_i (θ_i − θ*_i)². F_i is the Fisher information: the mean squared slope of the log-likelihood on the old task. For one weight, ${n3(fa.sumSq)} / ${R.fisher.nEx} = ${n3(fa.F)}.`}</dd></dl>
        <dl className="lsn-qa"><dt>When is EWC exact, and where does it fall short?</dt><dd>{`When the old loss is a bowl, as in the two-weight world, where it matches joint training. In a network it is a local, diagonal approximation, and it did not fix class-incremental forgetting here (${n2(aa(EC))} against ${n2(aa(ET))} task-incremental).`}</dd></dl>
        <dl className="lsn-qa"><dt>What does parameter isolation buy and cost?</dt><dd>{`Old tasks cannot change (A stayed at ${MATS.iso.til[2][0]}/${NTEST}), but parameters grow per task and the task id is needed. A rank-8 adapter on a 1000 × 1000 layer is 16,000 numbers, 1.6%.`}</dd></dl>
        <dl className="lsn-qa"><dt>Define average accuracy and backward transfer.</dt><dd>{`From the matrix R: average accuracy is the mean of the last row, ${n2(aa(NC))} for plain training; BWT is the mean of R[T][j] − R[j][j] over old tasks, ${n2(bwt(NC))}. Training on all tasks at once is the reference (${n2(jointAA('cil'))}).`}</dd></dl>
        <dl className="lsn-qa"><dt>What is the stability–plasticity trade-off?</dt><dd>{`Stable models keep the old task and struggle to learn the new one; plastic models do the reverse. λ in EWC, buffer size in replay and adapter size in isolation are the dials; at λ = 1 vs 100 A’s loss went ${n3(a1.la)} → ${n3(a100.la)} while B’s went ${n3(a1.lb)} → ${n3(a100.lb)}.`}</dd></dl>
      </>
    ),
    stage: at(9, <BoardMovie />),
    takeaway: 'Regularise, replay or isolate; judge every method on average accuracy and backward transfer in the setting you will really face.',
  },
];

void JOINT;
export default function ContinualLearningLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
