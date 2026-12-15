import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AVG, GRAD, GradMovie, LOSS0, LogitMovie, LossMovie, P0, ProbMovie, SentMovie, TARGET, train, TrainMovie, VOCAB, Z0 } from '../three/llm/NextTokenScenes';

const f2 = (v: number) => v.toFixed(2);
const def = (color: string) => ({ '--def': color }) as CSSProperties;
const after = train(20, 1.0)[20];

const FLOW = ['Logits', 'Softmax', 'Loss', 'Gradient', 'Training', 'Perplexity', 'Vocabulary', 'Interview', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="next token flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'From the last vector to a score for every word',
    body: (
      <>
        <p className="lsn-definition"><b>Next-token prediction</b> is the training objective of decoder language models: for every position, predict the probability distribution over the vocabulary for the token that comes next, trained by minimizing cross-entropy against the actual next token.</p>
        <p><b>In plain words:</b> the model scores every possible next word, and training nudges it to give the right word a higher score.</p>
        <p>The prompt is "the cat sat on the". After the last transformer block, the final position ("the") holds a vector h of 4 numbers. To predict the next word, the model compares h with a vector for every word in the vocabulary (12 words here; 50,000 to 250,000 in real models).</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Output matrix (LM head)</b>A learned d_model × vocab matrix W. Column j is word j's output vector. Many models reuse the input embedding matrix here ("tied weights").</li>
          <li style={def('#f59e0b')}><b>Logit</b>The raw score of a word: the dot product h · w_j. Higher means "more likely next".</li>
        </ul>
        <p>{`For "mat": logit = ${f2(Z0[TARGET])}. One (1×4)·(4×12) product gives all 12 logits at once.`}</p>
      </>
    ),
    stage: at(0, <LogitMovie />),
    takeaway: 'logits = h · W: one score per vocabulary word.',
  },
  {
    title: 'Softmax: scores become probabilities',
    body: (
      <>
        <p>Logits can be any size or sign. Softmax (exponentiate each, divide by the total) turns them into a probability distribution over the next word:</p>
        <Tex block>{String.raw`p_j = \frac{e^{z_j}}{\sum_k e^{z_k}}`}</Tex>
        <p>{`The model currently gives "mat" a probability of ${f2(P0[TARGET])}. Its top guesses are ${[...VOCAB.map((w, j) => [w, P0[j]] as const)].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w, p]) => `${w} ${f2(p)}`).join(', ')}.`}</p>
        <p>At generation time this distribution is what you sample from (next lessons). During training, we compare it with the word that really came next.</p>
      </>
    ),
    stage: at(1, <ProbMovie />),
    takeaway: 'softmax(logits) is the model’s probability for each possible next token.',
  },
  {
    title: 'Cross-entropy: how wrong was the model?',
    body: (
      <>
        <p>In the training text the next word really is "mat". The loss looks only at the probability the model gave to that correct word:</p>
        <Tex block>{String.raw`\mathcal{L} = -\ln p(\text{correct}) = -\ln ${f2(P0[TARGET])} = ${f2(LOSS0)}`}</Tex>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>p near 1</b>Loss near 0: confident and right.</li>
          <li style={def('#f59e0b')}><b>p = 0.5</b>Loss 0.69.</li>
          <li style={def('#dc2626')}><b>p near 0</b>Loss shoots towards infinity: confident and wrong is punished hardest.</li>
        </ul>
        <p>Drag the slider and compare the red −ln p curve with the grey straight line 1 − p. The logarithm makes the penalty grow without limit for confident mistakes. It is also exactly the negative log-likelihood of the data, so minimising it is maximum-likelihood training. It is called cross-entropy because it measures the cross-entropy between the true one-hot distribution and the model's distribution.</p>
      </>
    ),
    stage: at(2, <LossMovie />),
    takeaway: 'Cross-entropy loss = −ln p(correct token): small when right and confident, huge when confidently wrong.',
  },
  {
    title: 'The gradient: predicted minus true',
    body: (
      <>
        <p>To learn, the model needs to know how to change each logit to reduce the loss. Softmax followed by cross-entropy has a remarkably simple gradient:</p>
        <Tex block>{String.raw`\begin{aligned}\frac{\partial \mathcal{L}}{\partial z_j} &= p_j - y_j \qquad (y_j = 1 \text{ for the correct word, else } 0) \\ \text{mat: } & ${f2(P0[TARGET])} - 1 = ${f2(GRAD[TARGET])}\end{aligned}`}</Tex>
        <p>A negative gradient means "increase this logit", so "mat" is pushed up. Every other word gets a positive gradient equal to its own probability, so it is pushed down, most strongly for the words the model wrongly liked. Backpropagation then carries this signal from the logits back through W, the transformer blocks and the embeddings.</p>
      </>
    ),
    stage: at(3, <GradMovie />),
    takeaway: 'For softmax + cross-entropy, the gradient on the logits is p − y.',
  },
  {
    title: 'Training steps',
    body: (
      <>
        <p>Gradient descent repeats one update on the output weights: W ← W − learning rate × h ⊗ (p − y). (h ⊗ (p − y) is the gradient of the loss with respect to W: each column moves along h, scaled by that word's p − y.)</p>
        <p>{`After 20 steps at learning rate 1.0, p(mat) rises from ${f2(P0[TARGET])} to ${f2(after.p)} and the loss falls from ${f2(LOSS0)} to ${f2(after.loss)}. Try a smaller learning rate (slow) or a larger one (faster here; too large makes real training unstable).`}</p>
        <p>A real model does this for billions of tokens at once, updating every weight in the network, not just W.</p>
      </>
    ),
    stage: at(4, <TrainMovie />),
    takeaway: 'Repeated gradient steps raise the probability of the correct next tokens.',
  },
  {
    title: 'A whole sentence, and perplexity',
    body: (
      <>
        <p>Every position in every training sequence predicts its next token, so the training loss is the average of −ln p over all positions. Here the bars show example probabilities a small model gave to each correct next word in "the cat sat on the mat".</p>
        <Tex block>{String.raw`\bar{\mathcal{L}} = ${f2(AVG)}, \qquad \text{perplexity} = e^{\bar{\mathcal{L}}} = e^{${f2(AVG)}} = ${f2(Math.exp(AVG))}`}</Tex>
        <p><b>Perplexity</b> turns the loss into an intuitive number: the model is as uncertain as if it were choosing uniformly among about {Math.round(Math.exp(AVG))} words at each step. Lower is better. A perfect model has perplexity 1.</p>
      </>
    ),
    stage: at(5, <SentMovie />),
    takeaway: 'Training loss = mean −ln p over all positions; perplexity = e^loss.',
  },
  {
    title: 'Why the vocabulary size matters here',
    body: (
      <>
        <p>The output layer computes a logit for every vocabulary word at every position:</p>
        <ul className="lsn-defs">
          <li style={def('#8b5cf6')}><b>Parameters</b>d_model × vocab: 4,096 × 128,256 ≈ 525 M for a Llama-3-8B-sized model, a large share of a small model.</li>
          <li style={def('#dc2626')}><b>Compute and memory</b>A batch of 8 sequences of 8,192 tokens produces 8 × 8,192 × 128,256 ≈ 8.4 billion logits. Training code often computes the loss in chunks to avoid storing them all.</li>
        </ul>
        <p>This is the other side of the tokenization trade-off: a bigger vocabulary makes sequences shorter but this final layer bigger.</p>
      </>
    ),
    stage: at(6, <ProbMovie />),
    takeaway: 'The LM head costs d_model × vocab parameters and a logit per token per position.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is the training objective of a GPT-style model?</dt><dd>Minimise the average cross-entropy (negative log-likelihood) of the next token at every position: loss = −(1/N) Σ ln p(x_t | x_&lt;t).</dd></dl>
        <dl className="lsn-qa"><dt>Derive the gradient of softmax + cross-entropy.</dt><dd>With p = softmax(z) and one-hot y, loss = −Σ y_j ln p_j, and ∂loss/∂z_j = p_j − y_j. The softmax Jacobian terms cancel, which is why they are usually fused in code for stability.</dd></dl>
        <dl className="lsn-qa"><dt>Why −log instead of 1 − p or squared error?</dt><dd>It is the likelihood objective, it punishes confident mistakes without limit, and paired with softmax it gives the clean gradient p − y that does not vanish when the model is badly wrong.</dd></dl>
        <dl className="lsn-qa"><dt>What is perplexity?</dt><dd>exp(average cross-entropy per token). It is the effective number of equally likely choices; lower is better. It depends on the tokenizer, so it is only comparable between models with the same vocabulary.</dd></dl>
        <dl className="lsn-qa"><dt>What are tied embeddings?</dt><dd>Using the same matrix for the input embedding and the output layer (transposed). It saves vocab × d_model parameters and often helps small models.</dd></dl>
        <dl className="lsn-qa"><dt>How is softmax computed stably?</dt><dd>Subtract the maximum logit before exponentiating (softmax is unchanged by a constant shift), and compute log-softmax directly via log-sum-exp.</dd></dl>
      </>
    ),
    stage: at(7, <LossMovie />),
    takeaway: 'logits → softmax → −ln p(correct) → gradient p − y.',
  },
  {
    title: 'Recap',
    body: (
      <>
        <ol className="lsn-steps">
          <li>The final vector h times the output matrix gives a logit per vocabulary word.</li>
          <li>Softmax turns logits into next-token probabilities.</li>
          <li>Cross-entropy loss = −ln p(correct token), averaged over all positions.</li>
          <li>Its gradient on the logits is p − y; backpropagation sends it through the network.</li>
          <li>Perplexity = e^loss summarises how uncertain the model is.</li>
        </ol>
        <p>Next: using these probabilities to actually generate text (temperature, top-k, top-p).</p>
      </>
    ),
    stage: at(8, <TrainMovie />),
    takeaway: 'Next-token prediction = logits, softmax, cross-entropy, gradient descent.',
  },
];

export default function NextToken({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
