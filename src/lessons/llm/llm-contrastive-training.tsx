import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { HardMovie, MatrixMovie, PairsMovie, train, TrainMovie, TempMovie } from '../three/llm/ContrastiveScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const h = train(60, 0.1);

const FLOW = ['Goal', 'Matrix', 'Loss', 'Training', 'Temperature', 'Hard negatives', 'Interview', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="contrastive training flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'What we want an embedding model to learn',
    body: (
      <>
        <p className="lsn-definition"><b>Contrastive learning</b> trains an embedding model by pulling the vectors of matching pairs (a query and its relevant passage) together and pushing non-matching pairs apart, typically with an InfoNCE loss over a batch in which the other examples serve as negatives.</p>
        <p><b>In plain words:</b> we show the model matching pairs and teach it to pull each pair close while pushing everything else away.</p>
        <p>An embedding model turns text into a vector. For search, we want a question's vector to point the same way as the vector of the passage that answers it, and away from passages that don't.</p>
        <p>Nobody can write down those vectors by hand. Instead we collect <b>positive pairs</b>: a question and its correct answer. Here, four help-centre questions and their four answers.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Anchor</b>The item we search from (the question).</li>
          <li style={def('#16a34a')}><b>Positive</b>The item that should match it (its answer).</li>
          <li style={def('#dc2626')}><b>Negative</b>Any item that should not match (the other answers).</li>
        </ul>
      </>
    ),
    stage: at(0, <PairsMovie />),
    takeaway: 'Contrastive learning needs pairs: an anchor and its positive.',
  },
  {
    title: 'The similarity matrix of a batch',
    body: (
      <>
        <p>Put 4 pairs in one batch. Embed all 4 questions and all 4 answers, then compute the cosine similarity of every question with every answer: a 4 × 4 matrix <Tex>{'S'}</Tex> with <Tex>{'S_{ij} = \\cos(q_i, a_j)'}</Tex>.</p>
        <p>The <b>diagonal</b> holds the correct pairs. Every other entry in a row is a wrong answer for that question. We get these negatives <b>for free</b> from the rest of the batch; this is called <b>in-batch negatives</b>.</p>
        <p>Here the vectors are 2-D arrows on a circle, so you can see them (real models use 384–4,096 dimensions). Untrained, the right answers do not stand out.</p>
      </>
    ),
    stage: at(1, <MatrixMovie />),
    takeaway: 'Diagonal = positives; the rest of each row = in-batch negatives.',
  },
  {
    title: 'The loss: pick your own answer out of the batch',
    body: (
      <>
        <p>Treat each row as a classification problem: "which of the 4 answers is mine?" Divide the row by a temperature <Tex>{'\\tau'}</Tex>, apply softmax, and take the negative log-probability of the correct answer:</p>
        <Tex block>{String.raw`\mathcal{L}_i = -\log \frac{e^{S_{ii}/\tau}}{\sum_{j} e^{S_{ij}/\tau}}, \qquad \mathcal{L} = \frac{1}{N}\sum_i \mathcal{L}_i`}</Tex>
        <p>This is <b>InfoNCE</b>, called <b>multiple-negatives ranking loss</b> in sentence-transformers. It is exactly the cross-entropy loss from the next-token lesson, where the "vocabulary" is the batch. Pick a row and see its loss; switch to <b>Trained</b> to see the diagonal win every row.</p>
      </>
    ),
    stage: at(2, <MatrixMovie initialTrained />),
    takeaway: 'InfoNCE = cross-entropy over the batch, with the true pair as the correct class.',
  },
  {
    title: 'Training pulls pairs together, pushes others apart',
    body: (
      <>
        <p>The gradient of this loss does two things at once: it rotates each question toward its own answer (raising the diagonal), and away from the answers it was confusing itself with (lowering the rest of the row, weighted by their probability).</p>
        <p>{`These are real gradient-descent steps on the eight vectors. The loss falls from ${h[0].L.toFixed(1)} to ${h[60].L.toFixed(2)}, and the arrows end up next to their matching squares. In a real model, the gradient flows into the encoder's weights, not into the vectors directly, so it learns to place new text correctly too.`}</p>
        <p>CLIP and many embedding models use the <b>symmetric</b> version used here: also classify each answer against all questions, and average the two losses.</p>
      </>
    ),
    stage: at(3, <TrainMovie />),
    takeaway: 'Minimising InfoNCE aligns each pair and separates non-pairs.',
  },
  {
    title: 'Temperature',
    body: (
      <>
        <p>Cosine similarities lie between −1 and 1, a narrow range. Dividing by a small <Tex>{'\\tau'}</Tex> (often 0.05 or 0.07) stretches the gaps so softmax can become confident.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Small τ</b>Sharp: focuses the loss on the hardest negatives. Too small makes training unstable.</li>
          <li style={def('#dc2626')}><b>Large τ</b>Flat: even a perfect model cannot reach a low loss, and learning is slow.</li>
        </ul>
        <p>CLIP learns <Tex>{'\\tau'}</Tex> as a parameter. Drag the slider to see Q1's row change.</p>
      </>
    ),
    stage: at(4, <TempMovie />),
    takeaway: 'Temperature controls how sharply the loss separates positives from negatives.',
  },
  {
    title: 'Hard negatives and batch size',
    body: (
      <>
        <p>Once training has progressed, random negatives are too easy: the model already scores them low, so they give almost no gradient. A <b>hard negative</b> is a wrong answer that looks right, like "Forgot username → email link" for a password question. Adding it raises the loss and forces the model to learn the fine difference.</p>
        <p>Hard negatives are usually mined with an existing model (retrieve top results, drop the true answer) or BM25. Bigger batches also help, because each row gets more negatives, which is why embedding models are trained with batches of thousands (GradCache and similar tricks make that fit in memory).</p>
        <p>Beware false negatives: a "negative" that is actually also a correct answer teaches the model the wrong thing.</p>
      </>
    ),
    stage: at(5, <HardMovie />),
    takeaway: 'Hard negatives and large batches give the strongest training signal.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Write down the InfoNCE / MNRL loss.</dt><dd><Tex>{'\\mathcal{L}_i = -\\log \\frac{e^{s(q_i, a_i)/\\tau}}{\\sum_j e^{s(q_i, a_j)/\\tau}}'}</Tex>, averaged over the batch; it is cross-entropy where the batch's answers are the classes.</dd></dl>
        <dl className="lsn-qa"><dt>What are in-batch negatives and why are they efficient?</dt><dd>For each anchor, the positives of the other pairs serve as negatives. All N² similarities come from one matrix multiply of already computed embeddings, so N−1 negatives per anchor cost almost nothing extra.</dd></dl>
        <dl className="lsn-qa"><dt>Why does batch size matter so much?</dt><dd>More in-batch negatives make the classification harder and the gradient more informative; contrastive models improve with larger batches.</dd></dl>
        <dl className="lsn-qa"><dt>What is the role of temperature?</dt><dd>It scales similarities before softmax. Lower τ sharpens the distribution and emphasises hard negatives; too low is unstable, too high gives weak gradients.</dd></dl>
        <dl className="lsn-qa"><dt>Contrastive loss vs triplet loss?</dt><dd>Triplet loss compares one positive and one negative with a margin; InfoNCE compares against many negatives at once with softmax, giving a richer signal per step.</dd></dl>
        <dl className="lsn-qa"><dt>What are hard negatives and a risk of mining them?</dt><dd>Wrong-but-similar examples that give large gradients. Risk: false negatives, items that are actually correct but labelled negative.</dd></dl>
      </>
    ),
    stage: at(6, <MatrixMovie initialTrained />),
    takeaway: 'Pairs + batch softmax + temperature + hard negatives.',
  },
  {
    title: 'Recap',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Collect positive pairs (question, answer).</li>
          <li>Embed a batch; compute the similarity matrix.</li>
          <li>Each row is a softmax classification over the batch; the loss is −log p(correct pair).</li>
          <li>Training aligns pairs and pushes non-pairs apart; temperature and hard negatives control the difficulty.</li>
        </ol>
        <p>Next: building and fine-tuning an embedding model on your own data.</p>
      </>
    ),
    stage: at(7, <TrainMovie />),
    takeaway: 'Contrastive learning = learn by telling the right pair apart from the rest of the batch.',
  },
];

export default function ContrastiveTraining({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
