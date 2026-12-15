import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DataMovie, PairsMovie, sample, ScaleMovie, TableMovie, trainBigram, TrainMovie } from '../three/llm/PretrainScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const snaps = trainBigram(200);
const show = (s: string) => s.replace(/ /g, '·');

const FLOW = ['Objective', 'Blank model', 'Training', 'Scaling', 'Data', 'Base model', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="pretraining flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The pretraining objective: predict the next token',
    body: (
      <>
        <p className="lsn-definition"><b>Pretraining</b> is the first, largest training stage of an LLM: self-supervised next-token prediction on trillions of tokens of general text, which produces a base model with broad language ability and knowledge but no instruction-following behaviour.</p>
        <p><b>In plain words:</b> the model reads a huge pile of text and keeps guessing the next word, and every wrong guess nudges it to guess better next time.</p>
        <p>A base model like GPT or Llama starts as a randomly initialised transformer and learns from one simple task over trillions of tokens of text: <b>predict the next token</b>. Every position in every text is a training example, so no human labels are needed. This is called <b>self-supervised</b> learning.</p>
        <p>To keep it visible, this lesson trains a tiny model on one line of text, predicting the next <i>character</i>. The training pairs come from sliding along the text: input "t" → target "h", input "h" → target "e", and so on.</p>
      </>
    ),
    stage: at(0, <PairsMovie />),
    takeaway: 'Pretraining = next-token prediction on huge amounts of raw text; the text is its own label.',
  },
  {
    title: 'A model that starts knowing nothing',
    body: (
      <>
        <p>Our model is the simplest language model there is: a table with one row per character, giving a score (logit) for every possible next character. Softmax turns a row into probabilities. A transformer does the same job but looks at the whole context, not just the last character.</p>
        <p>At random initialisation every row is nearly flat: after "t" the model thinks any character is about equally likely. Toggle to the trained table to see what it learns.</p>
      </>
    ),
    stage: at(1, <TableMovie />),
    takeaway: 'At initialisation the model’s predictions are close to uniform.',
  },
  {
    title: 'Training: the loss falls and text emerges',
    body: (
      <>
        <p>Each training step computes the average cross-entropy over all pairs, gets the gradient (predicted minus true, from the next-token lesson) and updates every logit. These are real training steps:</p>
        <Tex block>{String.raw`\mathcal{L} = -\frac{1}{T}\sum_{t} \log p_\theta(x_{t+1} \mid x_{\le t})`}</Tex>
        <p>{`Loss goes from ${snaps[0].L.toFixed(2)} to ${snaps[200].L.toFixed(2)}. Samples change from noise ("${show(sample(snaps[0].W)).slice(0, 18)}…") to word-shaped text ("${show(sample(snaps[200].W)).slice(0, 18)}…"). A one-character model cannot go further: it never sees more than one character of context. Transformers with thousands of tokens of context, billions of parameters and trillions of tokens go on to learn grammar, facts and reasoning patterns from the same objective.`}</p>
      </>
    ),
    stage: at(2, <TrainMovie />),
    takeaway: 'The same next-token loss, scaled up, is what teaches a base model language and knowledge.',
  },
  {
    title: 'Scaling laws: parameters, data and compute',
    body: (
      <>
        <p>Research (Kaplan 2020, Chinchilla 2022) found that loss falls predictably as you scale three things together. Two rules of thumb used in every interview:</p>
        <ul className="lsn-defs">
          <li style={def('#c2410c')}><b>Training compute</b><Tex>{'C \\approx 6\\,N\\,D'}</Tex> FLOPs for N parameters and D tokens (2 for the forward pass, 4 for the backward pass, per parameter per token).</li>
          <li style={def('#2563eb')}><b>Compute-optimal data</b>Chinchilla: about <Tex>{'D \\approx 20\\,N'}</Tex> tokens. A 70 B model wants ~1.4 T tokens.</li>
        </ul>
        <p>Modern models train far beyond 20 tokens per parameter (Llama 3 8B used 15 T tokens) because a smaller, longer-trained model is cheaper to serve for the same quality. Move the slider to see the compute bill.</p>
      </>
    ),
    stage: at(3, <ScaleMovie />),
    takeaway: 'C ≈ 6ND; compute-optimal D ≈ 20N; production models over-train small models on purpose.',
  },
  {
    title: 'Data is most of the work',
    body: (
      <>
        <p>Pretraining corpora are built from web crawls (Common Crawl), code (GitHub), books, papers and maths. Raw web text is mostly unusable, so the pipeline filters heavily:</p>
        <ol className="lsn-steps">
          <li>Language identification and quality filters (heuristics and classifiers that score "educational" text).</li>
          <li>Deduplication, exact and near-duplicate (MinHash), which improves quality and reduces memorisation.</li>
          <li>Removing personal data, toxic content, and test sets of benchmarks (contamination).</li>
          <li>Choosing the mixture: how much code, maths, multilingual text; then tokenizing.</li>
        </ol>
      </>
    ),
    stage: at(4, <DataMovie />),
    takeaway: 'Quality filtering, deduplication and the data mixture largely decide model quality.',
  },
  {
    title: 'What a base model can and cannot do',
    body: (
      <>
        <p>After pretraining you have a <b>base model</b>: excellent at continuing text in the style it saw, with broad knowledge. But it is not an assistant. Ask it "What is the capital of France?" and it may continue with more quiz questions instead of answering, because that is what such text usually looks like on the web.</p>
        <p>Turning a base model into a helpful assistant is the job of the next stages: <b>instruction tuning (SFT)</b> and <b>preference alignment (RLHF / DPO)</b>.</p>
      </>
    ),
    stage: at(5, <TrainMovie />),
    takeaway: 'A base model continues text; post-training makes it follow instructions.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is the pretraining objective of a GPT-style model?</dt><dd>Causal language modelling: minimise the cross-entropy of the next token given all previous tokens, over a huge unlabelled corpus.</dd></dl>
        <dl className="lsn-qa"><dt>Estimate the compute to train a 7 B model on 2 T tokens.</dt><dd>C ≈ 6·N·D = 6 × 7e9 × 2e12 ≈ 8.4e22 FLOPs.</dd></dl>
        <dl className="lsn-qa"><dt>What did Chinchilla show?</dt><dd>For a fixed compute budget, models were undertrained: parameters and tokens should grow together, roughly 20 tokens per parameter, so a smaller model on more data beats a larger one on less.</dd></dl>
        <dl className="lsn-qa"><dt>Why deduplicate pretraining data?</dt><dd>Duplicates waste compute, encourage memorisation (privacy and copyright risk) and can hurt generalisation; near-duplicate removal (MinHash/LSH) is standard.</dd></dl>
        <dl className="lsn-qa"><dt>How does a base model differ from a chat model?</dt><dd>A base model only continues text; a chat model has been further trained with instruction data (SFT) and preference optimisation (RLHF/DPO) to follow instructions and behave safely.</dd></dl>
      </>
    ),
    stage: at(6, <ScaleMovie />),
    takeaway: 'Next-token loss, C ≈ 6ND, Chinchilla, data quality, base vs chat.',
  },
];

export default function Pretraining({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
