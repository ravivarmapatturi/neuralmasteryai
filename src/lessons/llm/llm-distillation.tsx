import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { KindMovie, TempMovie, trainStudent, TrainMovie } from '../three/llm/DistillScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const hard = trainStudent('hard').at(-1)!, soft = trainStudent('soft').at(-1)!;
const f2 = (v: number) => v.toFixed(2);

const FLOW = ['Why distil', 'Temperature', 'Loss', 'LLM styles', 'Limits', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="distillation flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Why distil',
    body: (
      <>
        <p className="lsn-definition"><b>Knowledge distillation</b> trains a smaller <b>student</b> model to imitate a larger <b>teacher</b> model, by matching the teacher's output probability distributions (soft labels) or its generated outputs, to get most of the teacher's quality at a fraction of the cost.</p>
        <p><b>In plain words:</b> a small model learns by copying a big model's full set of guesses, not just its final answer, so it gets most of the skill for much less cost.</p>
        <p>Big models are accurate but slow and expensive to serve. <b>Knowledge distillation</b> (Hinton et al. 2015) trains a small <b>student</b> model to imitate a large <b>teacher</b>, so the student gets much of the teacher's quality at a fraction of the cost.</p>
        <p>The key insight is that a teacher's full output distribution carries far more information than the correct label alone. For "The small ___ purred", the label says <i>cat</i>; the teacher also says <i>kitten</i> is nearly as good and <i>dog</i> is closer than <i>car</i>. Hinton called this "dark knowledge".</p>
      </>
    ),
    stage: at(0, <TempMovie />),
    takeaway: 'Distillation: a small student learns from a big teacher’s full predictions, not just labels.',
  },
  {
    title: 'Temperature reveals the dark knowledge',
    body: (
      <>
        <p>A confident teacher puts most probability on one token, which hides the rest. Dividing logits by a temperature T &gt; 1 before softmax flattens the distribution so the small probabilities become visible and learnable:</p>
        <Tex block>{String.raw`p_i^{(T)} = \frac{e^{z_i / T}}{\sum_j e^{z_j / T}}`}</Tex>
        <p>Toggle T: at T = 1 the teacher gives cat 0.66, kitten 0.30; at T = 4 even dog, car and idea get visible probability, in the right order.</p>
      </>
    ),
    stage: at(1, <TempMovie />),
    takeaway: 'T > 1 softens the teacher so the relative ranking of wrong answers can be learned.',
  },
  {
    title: 'The distillation loss',
    body: (
      <>
        <p>The student is trained to match the teacher's softened distribution, usually mixed with the normal cross-entropy on true labels:</p>
        <Tex block>{String.raw`\mathcal{L} = \alpha\, T^2\, \mathrm{KL}\!\left(p_{\text{teacher}}^{(T)} \,\|\, p_{\text{student}}^{(T)}\right) + (1-\alpha)\, \mathrm{CE}(y, p_{\text{student}})`}</Tex>
        <p>{`The T² factor keeps gradient sizes comparable when T changes. On the stage, the same student trained only on the hard label ends at cat ${f2(hard[0])} and treats every other word the same (${f2(hard[1])} each). Distilled at T = 2 it ends at cat ${f2(soft[0])}, kitten ${f2(soft[1])}, dog ${f2(soft[2])}: it learned the teacher's whole picture of which words are similar.`}</p>
      </>
    ),
    stage: at(2, <TrainMovie />),
    takeaway: 'Loss = T²·KL(teacher_T ‖ student_T) (+ CE on labels); the student learns the full ranking.',
  },
  {
    title: 'Distilling LLMs',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#5b21b6')}><b>Logit (white-box)</b>Match the teacher's next-token distribution at every position. Needs the teacher's logits and the same tokenizer. Used for Gemma 2 and Llama 3.2 small models.</li>
          <li style={def('#1d4ed8')}><b>Sequence-level (black-box)</b>The teacher generates answers; the student is SFT-trained on them. Works with API-only teachers (Alpaca, Vicuna, many open models). Check the teacher's licence terms.</li>
          <li style={def('#15803d')}><b>Reasoning distillation</b>Train on the teacher's step-by-step solutions. DeepSeek-R1's distilled 1.5–70 B models gained large maths and code improvements from this alone.</li>
        </ul>
      </>
    ),
    stage: at(3, <KindMovie />),
    takeaway: 'Logits when you own the teacher; generated answers or reasoning traces when you only have an API.',
  },
  {
    title: 'Limits and trade-offs',
    body: (
      <>
        <p>A student is usually capped below its teacher and is weaker on rare knowledge (small models simply store less). Sequence-level distillation copies the teacher's mistakes and style. The capacity gap matters too: a tiny student can learn worse from a huge teacher than from a medium one, so a "teacher assistant" in between sometimes helps.</p>
        <p>Distillation pairs naturally with quantization (QLoRA lesson) and pruning: all three make serving cheaper, attacking different costs.</p>
      </>
    ),
    stage: at(4, <KindMovie />),
    takeaway: 'Students trail teachers; mind the capacity gap and inherited errors.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is dark knowledge?</dt><dd>The information in the teacher's probabilities on non-target classes (which wrong answers are close), which hard labels discard.</dd></dl>
        <dl className="lsn-qa"><dt>Why use a temperature, and why multiply by T²?</dt><dd>T &gt; 1 softens the distribution so small probabilities carry gradient; soft-target gradients scale as 1/T², so multiplying by T² keeps their magnitude comparable to the hard-label loss.</dd></dl>
        <dl className="lsn-qa"><dt>How would you distil GPT-class quality into a 7 B model through an API?</dt><dd>Sequence-level distillation: generate high-quality (and diverse) teacher answers or reasoning traces for many prompts, filter them, then SFT the student; respect the provider's terms.</dd></dl>
        <dl className="lsn-qa"><dt>Distillation vs quantization?</dt><dd>Distillation trains a smaller architecture; quantization stores the same architecture in fewer bits. They are complementary.</dd></dl>
      </>
    ),
    stage: at(5, <TrainMovie />),
    takeaway: 'Dark knowledge, temperature, T²·KL loss, white-box vs black-box distillation.',
  },
];

export default function Distillation({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
