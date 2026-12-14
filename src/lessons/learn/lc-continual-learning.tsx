import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CL, PathMovie, ScoreMovie } from '../three/learn/ContinualScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f3 = (v: number) => v.toFixed(3);

const FLOW = ['Forgetting', 'Stability vs plasticity', 'EWC', 'Replay', 'Isolation & LLMs', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="continual learning flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Catastrophic forgetting',
    body: (
      <>
        <p className="lsn-definition"><b>Continual learning</b> trains a model on a sequence of tasks or a changing data stream without forgetting earlier knowledge. Its central problem is <b>catastrophic forgetting</b>, countered by replay, regularization (such as EWC) or separate parameters per task.</p>
        <p><b>In plain words:</b> when a network keeps training on new tasks, the same weights get rewritten and old skills disappear; continual learning is the set of tricks that protect what was already learned.</p>
        <p>Train on task A, then on task B with only B's data. Gradient descent minimises B's loss and nothing else:</p>
        <Tex block>{String.raw`\theta \leftarrow \theta - \alpha\,\nabla_\theta L_B(\theta)`}</Tex>
        <p>{`The stage shrinks this to two parameters. Task A cares a lot about θ₁ and little about θ₂. After phase 1, A's loss is ${f3(CL.naive.laBefore)}. Naive training on B walks straight to B's minimum: A's loss jumps to ${f3(CL.naive.la)}. Nothing about A changed; its weights were simply reused.`}</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Task-incremental</b>told which task; separate heads. Easiest.</li>
          <li style={def('#2563eb')}><b>Domain-incremental</b>same classes, shifted inputs.</li>
          <li style={def('#dc2626')}><b>Class-incremental</b>new classes, choose among all seen. Hardest.</li>
        </ul>
      </>
    ),
    stage: at(0, <PathMovie />),
    takeaway: 'Nothing in L_B mentions task A, so A gets overwritten.',
  },
  {
    title: 'Stability versus plasticity',
    body: (
      <>
        <p>Frozen weights never forget but never learn; free weights learn and forget. Every method picks a point between. Measure both <b>forgetting</b> (drop on old tasks) and <b>forward transfer</b> (how well new tasks are learned).</p>
        <p>The reference is <b>joint training</b> on all data at once, which is what continual learning tries to avoid needing. On the stage, joint training ends with A loss {f3(CL.joint.la)} and B loss {f3(CL.joint.lb)}: neither zero, because one θ must serve both tasks.</p>
      </>
    ),
    stage: at(1, <ScoreMovie />),
    takeaway: 'Judge methods on old-task loss and new-task loss together.',
  },
  {
    title: 'Elastic weight consolidation',
    body: (
      <>
        <p>EWC keeps training on B but adds a spring on each weight, stiff where task A cared:</p>
        <Tex block>{String.raw`L(\theta) = L_B(\theta) + \frac{\lambda}{2}\sum_i F_i\,(\theta_i - \theta^*_{A,i})^2`}</Tex>
        <p>{`F_i, the diagonal Fisher information, measures how sharply A's log-likelihood changes with θ_i. Here the Fisher is A's curvature (4 on θ₁, 0.05 on θ₂), so EWC holds θ₁ and lets θ₂ move. Result: A loss ${f3(CL.ewc.la)}, B loss ${f3(CL.ewc.lb)}, identical to joint training to three decimals, because for quadratic losses the EWC penalty is exact.`}</p>
        <p>In real networks it is only an approximation (diagonal, local), which is why the Learn page's digits run recovers task A to 0.76, not 0.91.</p>
      </>
    ),
    stage: at(2, <PathMovie />),
    takeaway: 'EWC: penalise moving weights in proportion to their Fisher importance.',
  },
  {
    title: 'Replay',
    body: (
      <>
        <p>Keep some old data and keep training on it. Its loss pushes back against forgetting.</p>
        <p>{`On the stage, mixing in A's gradient at a quarter weight ends at A loss ${f3(CL.replay.la)} and B loss ${f3(CL.replay.lb)}: a different point on the trade-off. On real digits a 5% buffer did best of all (task A 0.82, task B 0.91).`}</p>
        <ol className="lsn-steps">
          <li><b>Experience replay</b>: a small buffer of real examples.</li>
          <li><b>Generative replay</b>: sample synthetic old data from a generator.</li>
          <li><b>GEM / A-GEM</b>: project B's gradient so the buffer's loss does not rise.</li>
        </ol>
      </>
    ),
    stage: at(3, <ScoreMovie />),
    takeaway: 'Replay is blunt and usually the strongest; it needs memory and permission to keep data.',
  },
  {
    title: 'Parameter isolation, and LLMs',
    body: (
      <>
        <p>Give each task its own parameters and nothing is forgotten: progressive networks add columns, PackNet and HAT mask weights, and <b>adapters</b> (LoRA) train a small module per task on a frozen base. Cost: parameters grow, and you usually need to know which task you are on.</p>
        <p>For language models the practical toolkit is the same: mix some pretraining data into fine-tuning (replay), use LoRA (isolation; it learns less and forgets less), and add retrieval so new facts live outside the weights.</p>
      </>
    ),
    stage: at(4, <PathMovie />),
    takeaway: 'Isolation: no forgetting, at the cost of growth and task identity.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does fine-tuning on a new task hurt the old one?</dt><dd>Its loss ignores the old task, so shared weights move wherever the new gradient points.</dd></dl>
        <dl className="lsn-qa"><dt>What does EWC's Fisher term do?</dt><dd>Weights each parameter's pull back to its old value by how important it was to the old task.</dd></dl>
        <dl className="lsn-qa"><dt>When is EWC exact?</dt><dd>When the old task's loss is quadratic around its optimum; in deep nets it is a local, diagonal approximation.</dd></dl>
        <dl className="lsn-qa"><dt>Which family usually works best?</dt><dd>Replay, even with a small buffer, if you are allowed to store old data.</dd></dl>
        <dl className="lsn-qa"><dt>Which setting is hardest?</dt><dd>Class-incremental: no task label at test time and choices among all classes seen so far.</dd></dl>
      </>
    ),
    stage: at(5, <ScoreMovie />),
    takeaway: 'Regularise, replay, or isolate.',
  },
];

export default function ContinualLearningLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
