import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BaseMovie, lossAll, lossMasked, MaskMovie, MemMovie, TemplateMovie } from '../three/llm/SftScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f2 = (v: number) => v.toFixed(2);

const FLOW = ['Base model', 'Pairs', 'Template', 'Masking', 'Memory', 'Pitfalls', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="sft flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Why a base model is not an assistant',
    body: (
      <>
        <p className="lsn-definition"><b>Supervised fine-tuning (SFT)</b>, or instruction tuning, continues training a pretrained model on curated prompt–response pairs, with the loss computed only on the response tokens, so the model learns to follow instructions and answer in the desired format.</p>
        <p><b>In plain words:</b> we show the model many examples of a good question and a good answer, so it learns to reply like a helpful assistant instead of just rambling on.</p>
        <p>A pretrained base model has learned to continue text the way the web continues it. Give it a question and it may produce more questions, an answer key, or a forum thread. It knows the answer; it just was never trained to <i>respond</i>.</p>
        <p><b>Supervised fine-tuning (SFT)</b>, also called instruction tuning, keeps training the same model with the same next-token loss, but on a different dataset: conversations where a request is followed by a good response. After SFT, "continue the text" means "write the assistant's reply".</p>
      </>
    ),
    stage: at(0, <BaseMovie />),
    takeaway: 'SFT = continue training on (instruction, response) examples so the model learns to answer.',
  },
  {
    title: 'The data: instruction–response pairs',
    body: (
      <>
        <p>SFT datasets contain thousands to millions of examples like:</p>
        <ul className="lsn-defs">
          <li style={def('#1d4ed8')}><b>User</b>"Summarise this email in two sentences: …"</li>
          <li style={def('#15803d')}><b>Assistant</b>A correct, well-formatted two-sentence summary.</li>
        </ul>
        <p>They come from human writers, from stronger models (synthetic data, its own lesson), or from converting existing NLP datasets into instructions. Quality matters far more than quantity: the LIMA paper got a good assistant from only 1,000 carefully chosen examples. SFT mostly teaches <b>format and behaviour</b>; the knowledge comes from pretraining.</p>
      </>
    ),
    stage: at(1, <TemplateMovie />),
    takeaway: 'Small, high-quality, diverse instruction data beats large noisy data.',
  },
  {
    title: 'The chat template',
    body: (
      <>
        <p>A conversation is turned into a single token sequence using special role tokens, a <b>chat template</b>. The model learns that text after <code>&lt;|assistant|&gt;</code> is its turn, and that <code>&lt;|end|&gt;</code> means stop.</p>
        <p>Every model family uses its own template (ChatML, Llama 3, Gemma, Mistral). At inference you must format prompts with exactly the template used in training; a mismatched template is a classic cause of a fine-tuned model rambling or never stopping.</p>
      </>
    ),
    stage: at(2, <TemplateMovie />),
    takeaway: 'Conversations become one sequence with role tokens; train and serve with the same template.',
  },
  {
    title: 'Loss masking: train only on the response',
    body: (
      <>
        <p>The loss is the usual next-token cross-entropy, but we usually compute it <b>only on the assistant's tokens</b>. Prompt tokens get the label −100, which PyTorch's cross-entropy ignores:</p>
        <Tex block>{String.raw`\mathcal{L}_{\text{SFT}} = -\frac{1}{|R|}\sum_{t \in R} \log p_\theta(x_t \mid x_{<t}), \qquad R = \text{response tokens}`}</Tex>
        <p>{`With every token counted, the loss is ${f2(lossAll())}, dominated by the hard-to-predict user question. Masked, it is ${f2(lossMasked())} and measures only what we want to teach: writing good answers. Toggle to compare.`}</p>
      </>
    ),
    stage: at(3, <MaskMovie />),
    takeaway: 'Mask prompt tokens (label −100) so the gradient comes only from the response.',
  },
  {
    title: 'Full fine-tuning and its memory bill',
    body: (
      <>
        <p><b>Full fine-tuning</b> updates every weight. With the Adam optimizer and mixed precision, each parameter needs about 16 bytes of training state:</p>
        <Tex block>{String.raw`\underbrace{2}_{\text{weights}} + \underbrace{2}_{\text{grads}} + \underbrace{8}_{\text{Adam } m,v} + \underbrace{4}_{\text{fp32 master}} = 16 \text{ bytes/param}`}</Tex>
        <p>A 7 B model therefore needs about 112 GB before counting activations: more than one 80 GB GPU. Sharding (ZeRO / FSDP), gradient checkpointing and 8-bit optimizers help, but the cleaner fix is to train far fewer parameters: parameter-efficient fine-tuning (LoRA, next lessons).</p>
      </>
    ),
    stage: at(4, <MemMovie />),
    takeaway: 'Full fine-tuning ≈ 16 bytes per parameter of training state: 7 B ≈ 112 GB.',
  },
  {
    title: 'Pitfalls: forgetting and overfitting',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#dc2626')}><b>Catastrophic forgetting</b>Training hard on a narrow task can erase general abilities. Use a low learning rate (~1e-5 to 2e-5), 1–3 epochs, and mix in general instruction data.</li>
          <li style={def('#c2410c')}><b>Overfitting</b>Small datasets are memorised quickly; watch validation loss and stop early.</li>
          <li style={def('#7c3aed')}><b>Style over substance</b>SFT can teach a confident tone without teaching correctness; evaluate on real tasks, not just loss.</li>
        </ul>
        <p>After SFT, models are usually further aligned with preference data (RLHF, DPO) so they choose the better of several possible answers.</p>
      </>
    ),
    stage: at(5, <MemMovie />),
    takeaway: 'Low LR, few epochs, mixed data and real evaluation keep SFT safe.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does SFT change compared with pretraining?</dt><dd>Same next-token objective and model; different data (instruction–response conversations) and usually loss only on response tokens. It teaches format and behaviour rather than new knowledge.</dd></dl>
        <dl className="lsn-qa"><dt>Why mask the prompt tokens in the loss?</dt><dd>We want gradients only for producing the assistant's answer, not for predicting user text; masking (label −100) avoids wasting capacity and biasing the model toward imitating users.</dd></dl>
        <dl className="lsn-qa"><dt>How much memory does full fine-tuning of a 7 B model need?</dt><dd>About 16 bytes/param with Adam in mixed precision ≈ 112 GB plus activations, so multiple GPUs with sharding, or a PEFT method instead.</dd></dl>
        <dl className="lsn-qa"><dt>What is a chat template and why does it matter?</dt><dd>The formatting with role/special tokens that turns messages into one sequence; serving with a different template than training degrades output.</dd></dl>
        <dl className="lsn-qa"><dt>How do you avoid catastrophic forgetting?</dt><dd>Low learning rate, few epochs, mixing general data, PEFT methods like LoRA (which leave base weights untouched), and evaluating general benchmarks before and after.</dd></dl>
      </>
    ),
    stage: at(6, <MaskMovie />),
    takeaway: 'SFT: data, template, masked loss, memory cost, forgetting.',
  },
];

export default function Sft({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
