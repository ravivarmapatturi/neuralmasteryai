import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { HEAD, HeadMovie, LAYER, PipeMovie, SchedMovie, STEPS_TOTAL, TOTAL, TrainMovie, WARM } from '../three/llm/FinetuneBertScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const fmt = (n: number) => n.toLocaleString('en-US');

const FLOW = ['Pipeline', 'Heads', 'Freeze?', 'Recipe', 'Measure', 'vs prompting', 'Interview'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="finetune bert flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'From a pretrained encoder to a classifier',
    body: (
      <>
        <p className="lsn-definition"><b>Fine-tuning BERT</b> for classification adds a small classification layer on top of the pretrained encoder (usually on the [CLS] token's output) and trains the whole network, or its top layers, on labelled examples for the task.</p>
        <p><b>In plain words:</b> we take a model that already reads well and train it a little more to do one job.</p>
        <p>BERT was pretrained to fill in masked words, so its token vectors already encode grammar and meaning. To classify a review we add one tiny layer on top: take the output vector of the special <code>[CLS]</code> token (768 numbers in BERT-base), multiply by a weight matrix, and apply softmax.</p>
        <Tex block>{String.raw`p(y \mid x) = \operatorname{softmax}\!\left(W\,h_{[\text{CLS}]} + b\right), \qquad W \in \mathbb{R}^{2 \times 768}`}</Tex>
        <p>{`That head has only ${fmt(HEAD)} parameters. Training minimises −ln p(true label), and the gradient flows back into the encoder too, so the whole network adapts to the task.`}</p>
      </>
    ),
    stage: at(0, <PipeMovie />),
    takeaway: 'Classification = pretrained encoder + a linear head on [CLS], trained with cross-entropy.',
  },
  {
    title: 'Different tasks, different heads',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#b45309')}><b>Sentence classification</b>Head on the [CLS] vector: sentiment, topic, intent, spam, toxicity. Pairs of sentences (entailment, duplicate questions) are packed as <code>[CLS] A [SEP] B [SEP]</code>.</li>
          <li style={def('#15803d')}><b>Token classification</b>The same head applied to every token: named entities (B-PER, I-PER, B-LOC…), part-of-speech tags.</li>
          <li style={def('#c2410c')}><b>Extractive QA</b>Two scores per token, start and end; the answer is the span with the best start + end score.</li>
        </ul>
        <p>The encoder is shared; only the tiny head and which outputs you read change.</p>
      </>
    ),
    stage: at(1, <HeadMovie />),
    takeaway: 'Read [CLS] for sentences, every token for tagging, start/end scores for QA.',
  },
  {
    title: 'Freeze or fine-tune?',
    body: (
      <>
        <p>{`BERT-base has ${fmt(TOTAL)} parameters; each of its 12 layers has ${fmt(LAYER)}. You choose how much of it to update:`}</p>
        <ul className="lsn-defs">
          <li style={def('#64748b')}><b>Head only</b>The encoder is a fixed feature extractor. Very cheap and cannot forget, but the features never specialise.</li>
          <li style={def('#c2410c')}><b>Top layers + head</b>Upper layers hold the most task-specific features; lower layers keep general syntax. A good middle ground with little data.</li>
          <li style={def('#dc2626')}><b>Full fine-tuning</b>Usually the most accurate when you have thousands of labelled examples. The original BERT paper fine-tuned everything.</li>
        </ul>
        <p>Toggle to see exactly how many parameters each choice trains.</p>
      </>
    ),
    stage: at(2, <TrainMovie />),
    takeaway: 'Head-only trains 0.0014% of BERT; full fine-tuning trains all 110 M.',
  },
  {
    title: 'The training recipe',
    body: (
      <>
        <p>Fine-tuning moves pretrained weights only a little, so it uses a small learning rate and few epochs. The standard recipe from the BERT paper:</p>
        <ol className="lsn-steps">
          <li>AdamW, peak learning rate 2e-5 to 5e-5, weight decay 0.01.</li>
          <li>{`Linear warm-up over the first ~10% of steps (here ${WARM} of ${STEPS_TOTAL}), then linear decay to zero.`}</li>
          <li>2–4 epochs, batch size 16–32, max length 128–512 tokens.</li>
          <li>Evaluate on a held-out set every epoch and keep the best checkpoint.</li>
        </ol>
        <p>Warm-up matters because the new head starts random: large early updates would push garbage gradients into the pretrained layers.</p>
      </>
    ),
    stage: at(3, <SchedMovie />),
    takeaway: 'AdamW, lr 2e-5, 10% warm-up, linear decay, 2–4 epochs.',
  },
  {
    title: 'Measuring it properly',
    body: (
      <>
        <p>Accuracy is misleading when classes are imbalanced (99% "not fraud" gives 99% accuracy for a model that never flags fraud). Report per-class precision, recall and F1:</p>
        <Tex block>{String.raw`F_1 = \frac{2 \cdot \text{precision} \cdot \text{recall}}{\text{precision} + \text{recall}}`}</Tex>
        <p>Macro-F1 averages F1 over classes so rare classes count equally. With little labelled data, a useful extra step is <b>continued pretraining</b>: run masked-language-model training on unlabelled in-domain text (legal, medical) before fine-tuning on labels.</p>
      </>
    ),
    stage: at(4, <PipeMovie />),
    takeaway: 'Use macro-F1 for imbalanced classes; continue MLM pretraining on domain text when labels are scarce.',
  },
  {
    title: 'Encoder fine-tuning vs prompting an LLM',
    body: (
      <>
        <p>A fine-tuned 110 M encoder often matches or beats a large prompted LLM on a narrow classification task, at a tiny fraction of the cost and latency: one forward pass on a CPU in milliseconds, no generation, a calibrated probability. Prompting wins when you have almost no labels or the label set changes often.</p>
        <p>The same idea scales up: fine-tuning a decoder LLM is SFT (previous lesson), and doing it cheaply is LoRA (next lesson).</p>
      </>
    ),
    stage: at(5, <TrainMovie />),
    takeaway: 'For high-volume, fixed-label classification, a fine-tuned encoder is cheap and strong.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How do you turn BERT into a sentiment classifier?</dt><dd>Add a linear layer on the final [CLS] vector, softmax over classes, train with cross-entropy end to end with a small learning rate (2e-5) for a few epochs.</dd></dl>
        <dl className="lsn-qa"><dt>Why warm up the learning rate?</dt><dd>The new head starts random; warm-up keeps early updates small so noisy gradients do not wreck the pretrained weights, and stabilises Adam's early moment estimates.</dd></dl>
        <dl className="lsn-qa"><dt>When would you freeze the encoder?</dt><dd>Very little data, a need for speed, or serving many tasks from one shared encoder; otherwise unfreezing (at least the top layers) usually gives better accuracy.</dd></dl>
        <dl className="lsn-qa"><dt>How is NER different from sentence classification?</dt><dd>The classifier is applied to every token's output (BIO tags), and sub-word tokens need label alignment (usually label only the first sub-word).</dd></dl>
        <dl className="lsn-qa"><dt>Which metric for an imbalanced classifier?</dt><dd>Per-class precision/recall and macro-F1 (or PR-AUC), not accuracy.</dd></dl>
      </>
    ),
    stage: at(6, <HeadMovie />),
    takeaway: '[CLS] head, task heads, freezing choices, lr 2e-5 with warm-up, macro-F1.',
  },
];

export default function FinetuneBert({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
