import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CompareMovie, finetune, PairsMovie, ProblemMovie, recall1, TrainMovie, W0 } from '../three/llm/EmbedFinetuneScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const end = finetune(40)[40];

const FLOW = ['Problem', 'Pairs', 'Loss', 'Fine-tune', 'Measure', 'Recipe', 'Interview'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="embedding from scratch flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'When a general embedding model is not enough',
    body: (
      <>
        <p className="lsn-definition"><b>Fine-tuning an embedding model</b> adapts a pretrained encoder to a domain by continuing contrastive training on domain pairs, such as questions with their correct passages plus hard negatives, so its similarity scores reflect that domain's notion of relevance.</p>
        <p><b>In plain words:</b> when a ready-made model does not understand your topic, you teach it with examples of which texts belong together.</p>
        <p>Off-the-shelf embedding models are trained on broad web data. In a specific domain they can miss the distinction that matters. In a payments help centre, "refund" (the shop returns money) and "chargeback" (the customer's bank forces a reversal) use the same words, money and orders, but need different answers.</p>
        <p>{`Our general model barely weights the "bank / dispute" detail, so every test question lands on a document of the wrong topic: recall@1 = ${Math.round(recall1(W0) * 100)}%. The fix is to fine-tune the embedding model on examples from this domain.`}</p>
      </>
    ),
    stage: at(0, <ProblemMovie />),
    takeaway: 'Fine-tune when the general model cannot separate distinctions your users care about.',
  },
  {
    title: 'Build the training pairs',
    body: (
      <>
        <p>The most useful training data is <b>(query, relevant document)</b> pairs from your own system:</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Real logs</b>Search queries and the document the user clicked or that resolved the ticket.</li>
          <li style={def('#2563eb')}><b>Synthetic queries</b>Ask an LLM to write questions that each document answers (covered in the synthetic-data lesson).</li>
          <li style={def('#dc2626')}><b>Hard negatives</b>Documents that look similar but are wrong, e.g. a chargeback page for a refund question. Mine them with the current model: retrieve the top results and keep the wrong ones.</li>
        </ul>
        <p>A few thousand good pairs often give a large gain; quality and hard negatives matter more than volume.</p>
      </>
    ),
    stage: at(1, <PairsMovie />),
    takeaway: 'Training data = (query, positive) pairs, ideally with hard negatives.',
  },
  {
    title: 'Pick a loss',
    body: (
      <>
        <p>Which loss depends on the data you have:</p>
        <ul className="lsn-defs">
          <li style={def('#7c3aed')}><b>MultipleNegativesRankingLoss</b>Pairs only. Uses the other documents in the batch as negatives (the InfoNCE loss from the contrastive lesson). The default choice.</li>
          <li style={def('#2563eb')}><b>CosineSimilarityLoss</b>Pairs with a similarity score (e.g. 0.0–1.0). Regresses the cosine onto the label.</li>
          <li style={def('#c2410c')}><b>Triplet loss</b>(anchor, positive, negative) with a margin.</li>
        </ul>
        <Tex block>{String.raw`\mathcal{L}_{\text{MNRL}} = -\frac{1}{N}\sum_i \log \frac{e^{\cos(q_i, d_i)/\tau}}{\sum_j e^{\cos(q_i, d_j)/\tau}}`}</Tex>
      </>
    ),
    stage: at(2, <PairsMovie />),
    takeaway: 'Pairs only → MNRL; scored pairs → CosineSimilarityLoss; explicit negatives → triplet or MNRL with hard negatives.',
  },
  {
    title: 'Fine-tune and watch the space change',
    body: (
      <>
        <p>{`Training runs real gradient descent on the MNRL loss. The model learns to put more weight on the bank/dispute feature (${W0[2]} → ${end.w[2].toFixed(2)}), the two topics separate vertically, and recall@1 rises to ${Math.round(end.r * 100)}%.`}</p>
        <p>In a real model the gradient updates millions of transformer weights, not 3 feature weights, but the effect is the same: the space is reshaped so the distinction your data teaches becomes a direction the model measures.</p>
      </>
    ),
    stage: at(3, <TrainMovie />),
    takeaway: 'Fine-tuning reshapes the embedding space around your domain’s distinctions.',
  },
  {
    title: 'Measure before and after',
    body: (
      <>
        <p>Always evaluate on <b>held-out</b> queries that were not used for training, with retrieval metrics (recall@k, MRR, nDCG, from the metrics lesson). Compare against the base model on the same set.</p>
        <p>Also check for regressions on general queries: aggressive fine-tuning on a narrow domain can make the model worse elsewhere (catastrophic forgetting). Mixing in some general data, or using a small learning rate and few epochs, limits this.</p>
      </>
    ),
    stage: at(4, <CompareMovie />),
    takeaway: 'Evaluate on held-out queries against the base model, and watch for forgetting.',
  },
  {
    title: 'The practical recipe',
    body: (
      <>
        <p>With the sentence-transformers library the whole loop is a few lines:</p>
        <pre className="lsn-formula">{`from sentence_transformers import SentenceTransformer, losses
from sentence_transformers import SentenceTransformerTrainer
from datasets import Dataset

model = SentenceTransformer("BAAI/bge-small-en-v1.5")
train = Dataset.from_dict({"anchor": queries, "positive": docs})
loss = losses.MultipleNegativesRankingLoss(model)
SentenceTransformerTrainer(model=model, train_dataset=train, loss=loss).train()
model.save("bge-small-payments")`}</pre>
        <ol className="lsn-steps">
          <li>Start from a strong small model (bge, e5, gte families).</li>
          <li>Use the largest batch that fits (more in-batch negatives); add hard negatives as a third column.</li>
          <li>Train 1–3 epochs with a small learning rate (around 2e-5).</li>
          <li>Evaluate on a held-out set; re-index your documents with the new model.</li>
        </ol>
      </>
    ),
    stage: at(5, <CompareMovie />),
    takeaway: 'Base model + (anchor, positive[, negative]) data + MNRL + held-out eval + re-index.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>When should you fine-tune an embedding model instead of using one off the shelf?</dt><dd>When retrieval metrics on your own labelled queries are poor because of domain vocabulary or distinctions the general model misses, and you can collect query–document pairs.</dd></dl>
        <dl className="lsn-qa"><dt>Where do you get training data?</dt><dd>Search/click logs, resolved tickets, existing FAQ mappings, or synthetic queries generated by an LLM for each document; hard negatives mined with the current retriever.</dd></dl>
        <dl className="lsn-qa"><dt>Which loss would you use with only positive pairs?</dt><dd>MultipleNegativesRankingLoss (InfoNCE with in-batch negatives), ideally with large batches and mined hard negatives.</dd></dl>
        <dl className="lsn-qa"><dt>What must you do after fine-tuning before deploying?</dt><dd>Evaluate on held-out queries versus the base model, check general-domain regressions, then re-embed and re-index the whole corpus: old vectors are incompatible with the new model.</dd></dl>
        <dl className="lsn-qa"><dt>What is a risk of hard-negative mining?</dt><dd>False negatives: documents that are actually relevant but treated as negatives, which teaches the wrong signal; filter with a cross-encoder or score threshold.</dd></dl>
      </>
    ),
    stage: at(6, <TrainMovie />),
    takeaway: 'Pairs, MNRL, hard negatives, held-out eval, re-index.',
  },
];

export default function EmbeddingFromScratch({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
