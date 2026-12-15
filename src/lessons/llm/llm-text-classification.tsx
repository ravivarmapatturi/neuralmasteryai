import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { LrMovie, PromptMovie, SetfitMovie, TaskMovie, ZeroMovie } from '../three/llm/TextClassScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;

const FLOW = ['Task', 'Embed + classify', 'Zero-shot', 'SetFit', 'Prompting', 'Choosing', 'Interview'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="text classification flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The task: label text with very little data',
    body: (
      <>
        <p className="lsn-definition"><b>Text classification</b> assigns one or more labels from a fixed set to a piece of text, such as sentiment, topic or intent, typically by putting a classification head on a pretrained encoder or by prompting a generative model.</p>
        <p><b>In plain words:</b> you can sort text into labels even with only a handful of examples, or none at all.</p>
        <p>Text classification assigns a label to a piece of text: sentiment, topic, intent, spam or not. Our task: decide whether a movie review is positive or negative, with only <b>8 labelled examples</b> to learn from and 6 unseen reviews to test on.</p>
        <p>The hard cases contain "not": "Not bad at all" is positive, "Not funny" is negative. A model that only counts words gets these wrong. We will compare four ways of using language models, from cheapest to most flexible.</p>
      </>
    ),
    stage: at(0, <TaskMovie />),
    takeaway: 'Few labels + tricky wording: a good test for different classification approaches.',
  },
  {
    title: 'Embeddings + a small classifier',
    body: (
      <>
        <p>Use a pretrained embedding model, <b>frozen</b>, to turn every review into a vector (2-D here so you can see it). Then train a tiny classifier on the vectors, here logistic regression:</p>
        <Tex block>{String.raw`p(\text{positive}\mid e) = \sigma(w^{\top} e + b)`}</Tex>
        <p>The dashed line is the decision boundary, learned by real gradient descent. This is cheap: each review is embedded once and the classifier trains in milliseconds. Its accuracy depends entirely on how well the frozen embeddings already separate the classes.</p>
      </>
    ),
    stage: at(1, <LrMovie />),
    takeaway: 'Frozen embeddings + logistic regression: fast, cheap, a strong baseline.',
  },
  {
    title: 'Zero-shot: no training data at all',
    body: (
      <>
        <p>With no labelled data, you can still classify by <b>describing</b> each label in words ("a positive review", "a negative review"), embedding the descriptions, and choosing the label whose description is closest to the review (cosine similarity).</p>
        <p>It needs no training, but the descriptions are a rough target: reviews near the middle, like the "not …" ones, flip easily. Here it gets 4 of 6. Zero-shot NLI models and CLIP use the same idea.</p>
      </>
    ),
    stage: at(2, <ZeroMovie />),
    takeaway: 'Zero-shot: compare the text to label descriptions; no training, lower accuracy.',
  },
  {
    title: 'SetFit: fine-tune the embeddings on pairs, then classify',
    body: (
      <>
        <p>SetFit (Sentence Transformer Fine-tuning) makes the embedding model itself fit your labels, even with a handful of examples:</p>
        <ol className="lsn-steps">
          <li><b>Make pairs.</b> 8 examples give <Tex>{'\\binom{8}{2} = 28'}</Tex> pairs. Same label = positive pair, different label = negative pair. (16 examples would give 120 pairs: <Tex>{'16 \\cdot 15 / 2'}</Tex>.)</li>
          <li><b>Contrastive fine-tuning.</b> Train the embedding model so positive pairs have cosine near 1 and negative pairs near −1. Watch the two classes move apart.</li>
          <li><b>Train a head.</b> Fit logistic regression on the new embeddings.</li>
        </ol>
        <p>Turning 8 examples into 28 training signals is what makes SetFit data-efficient. In this 2-D toy the fine-tuning can only rotate and stretch the space, so it matches the frozen baseline (5 of 6); with a real transformer and hundreds of dimensions, SetFit typically beats both baselines with 8–16 examples per class.</p>
      </>
    ),
    stage: at(3, <SetfitMovie />),
    takeaway: 'SetFit: pairs → contrastive fine-tune of the embedder → simple head. Strong with very few labels.',
  },
  {
    title: 'Prompting a generative model',
    body: (
      <>
        <p>A generative LLM can classify by simply being asked. Put the instruction and the review in a prompt; the next tokens it writes are the label. Adding a few labelled examples to the prompt (few-shot) usually helps, especially for unusual labels or formats.</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Strengths</b>No training, understands negation and context, labels can change just by editing the prompt.</li>
          <li style={def('#dc2626')}><b>Costs</b>An LLM call per item (latency, money), output must be parsed and validated, and results can drift between model versions.</li>
        </ul>
        <p>A common production pattern: prompt a large model to label data, then train a small, cheap classifier (embeddings + head, SetFit or a fine-tuned encoder) on those labels.</p>
      </>
    ),
    stage: at(4, <PromptMovie />),
    takeaway: 'Prompting needs no training but costs a model call per item.',
  },
  {
    title: 'Choosing an approach',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#64748b')}><b>No labels</b>Zero-shot similarity, or prompt an LLM.</li>
          <li style={def('#7c3aed')}><b>8–64 labels</b>SetFit, or few-shot prompting.</li>
          <li style={def('#2563eb')}><b>Hundreds+ labels</b>Embeddings + classifier, or fully fine-tune an encoder like BERT (next module).</li>
          <li style={def('#dc2626')}><b>High volume, low latency</b>Small fine-tuned model, not an LLM call per item.</li>
        </ul>
      </>
    ),
    stage: at(5, <SetfitMovie />),
    takeaway: 'Match the method to how many labels you have and how many items you must classify.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How does SetFit work and why is it data-efficient?</dt><dd>It turns N labelled examples into up to N(N−1)/2 sentence pairs, fine-tunes a sentence-transformer contrastively on them, then trains a lightweight classification head on the tuned embeddings.</dd></dl>
        <dl className="lsn-qa"><dt>Frozen embeddings + logistic regression vs fine-tuning?</dt><dd>Frozen is cheap and fast but limited by what the pretrained space already separates; fine-tuning adapts the representation to the task and wins when you have enough labels.</dd></dl>
        <dl className="lsn-qa"><dt>How does zero-shot classification with embeddings work?</dt><dd>Embed label descriptions and the input, predict the label with the highest similarity; quality depends on how well descriptions capture the label.</dd></dl>
        <dl className="lsn-qa"><dt>When would you not use an LLM for classification?</dt><dd>High volume or strict latency/cost budgets, a need for calibrated probabilities, or stable behaviour across model updates; a small fine-tuned classifier is cheaper and more predictable.</dd></dl>
        <dl className="lsn-qa"><dt>How do you evaluate a classifier with imbalanced classes?</dt><dd>Use precision, recall and F1 per class (or macro-F1) and a confusion matrix, not accuracy alone.</dd></dl>
      </>
    ),
    stage: at(6, <LrMovie />),
    takeaway: 'Zero-shot, embeddings + head, SetFit, prompting: know the trade-offs.',
  },
];

export default function TextClassification({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
