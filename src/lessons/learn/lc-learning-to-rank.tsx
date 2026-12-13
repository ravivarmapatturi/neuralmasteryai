import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DcgMovie, TrainMovie } from '../three/learn/LtrScenes';
import { GRADES, ndcg, ORDERS, RANDOM_NDCG, RESULTS } from '../three/learn/ltrMath';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const n = (o: string, k?: number) => ndcg(ORDERS[o].map((i) => GRADES[i]), k).toFixed(3);
const fin = (m: string) => RESULTS.find((r) => r.m === m)!.curve.at(-1)!.toFixed(3);

const FLOW = ['The setup', 'NDCG', 'Point/pair/listwise', 'LambdaRank', 'Clicks', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="learning to rank flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The setup',
    body: (
      <>
        <p className="lsn-definition"><b>Learning to rank (LTR)</b> trains a model to order items by relevance to a query or user. <b>Pointwise</b> methods predict a score per item, <b>pairwise</b> methods learn which of two items should rank higher, and <b>listwise</b> methods optimize a ranking metric such as nDCG directly.</p>
        <p><b>In plain words:</b> a search engine has many matching documents for one query and must put the best ones first. Learning to rank trains a model on examples of good and bad orderings, so it learns to sort, not just to score.</p>
        <p>Learning-to-rank orders a list of candidates for one query (search results, products, recommendations). Training data is grouped by query: each query has documents with graded relevance labels (0 = bad … 3 = perfect) and a feature vector per (query, document) pair, such as BM25 score, embedding similarity, freshness, click rate.</p>
        <p>The model outputs a score per document; only the induced order matters, and only within a query.</p>
      </>
    ),
    stage: at(0, <DcgMovie />),
    takeaway: 'Score each (query, doc); evaluate the order within each query.',
  },
  {
    title: 'Measuring an ordering: NDCG',
    body: (
      <>
        <Tex block>{String.raw`\text{DCG@}k = \sum_{i=1}^{k} \frac{2^{rel_i} - 1}{\log_2(i+1)}, \qquad \text{NDCG@}k = \frac{\text{DCG@}k}{\text{IDCG@}k}`}</Tex>
        <p>{`Swapping the top two documents drops NDCG from 1 to ${n('swap top two')}; swapping the 4th and 5th only to ${n('swap 4th and 5th')}. Putting the best document last gives ${n('best doc last')} (NDCG@3 ${n('best doc last', 3)}). The log discount makes the top positions matter most.`}</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>MRR</b>1/rank of the first relevant result: one right answer matters.</li>
          <li style={def('#16a34a')}><b>MAP, precision@k, recall@k</b>For binary relevance.</li>
        </ul>
      </>
    ),
    stage: at(1, <DcgMovie />),
    takeaway: 'NDCG: graded gains, log position discount, normalized by the ideal.',
  },
  {
    title: 'Pointwise, pairwise, listwise',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#94a3b8')}><b>Pointwise</b>Regress or classify each document's grade alone. Simple, but ignores that only relative order within a query counts.</li>
          <li style={def('#2563eb')}><b>Pairwise (RankNet)</b>For each pair with rel<sub>i</sub> &gt; rel<sub>j</sub>, a logistic loss on s<sub>i</sub> − s<sub>j</sub>. Optimizes the number of misordered pairs.</li>
          <li style={def('#ea580c')}><b>Listwise</b>Optimize a whole-list objective (ListNet, softmax cross-entropy, LambdaRank).</li>
        </ul>
        <Tex block>{String.raw`L_{ij} = \log\big(1 + e^{-(s_i - s_j)}\big)`}</Tex>
      </>
    ),
    stage: at(2, <TrainMovie />),
    takeaway: 'Pointwise: grades; pairwise: order of pairs; listwise: the whole list.',
  },
  {
    title: 'LambdaRank and LambdaMART',
    body: (
      <>
        <p>NDCG is flat almost everywhere in the scores, so it has no useful gradient. LambdaRank takes the RankNet pair gradient and scales it by how much NDCG would change if the two documents swapped:</p>
        <Tex block>{String.raw`\lambda_{ij} = \frac{-1}{1 + e^{s_i - s_j}}\,\big|\Delta \text{NDCG}_{ij}\big|`}</Tex>
        <p>{`Pairs near the top get large pushes. LambdaMART plugs these λ's in as gradients for gradient-boosted trees (LightGBM lambdarank, XGBoost rank:ndcg) and is the standard strong baseline. On our toy all three losses train the same linear scorer: test NDCG@5 ends at ${fin('pointwise')} (pointwise), ${fin('pairwise')} (pairwise) and ${fin('lambdarank')} (LambdaRank), against ${RANDOM_NDCG.toFixed(2)} for random order. The data is nearly linear, so the losses barely differ here; the gap appears with real, noisy, position-sensitive data and tree models.`}</p>
      </>
    ),
    stage: at(3, <TrainMovie />),
    takeaway: 'λ = pair gradient × |ΔNDCG|; LambdaMART = λ + boosted trees.',
  },
  {
    title: 'Learning from clicks',
    body: (
      <>
        <p>Labels from editors are expensive, so most systems learn from clicks, which are biased: people click what is shown higher (position bias), and never see what was not shown. Remedies: estimate examination propensity per position (randomize a little, or use intervention harvesting) and reweight clicks by inverse propensity (unbiased LTR), or use interleaving for online comparison.</p>
      </>
    ),
    stage: at(4, <DcgMovie />),
    takeaway: 'Clicks are position-biased: correct with propensity weighting.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Define NDCG@k.</dt><dd>DCG@k = Σ (2^rel − 1)/log₂(i + 1) over the top k, divided by the DCG of the ideal ordering.</dd></dl>
        <dl className="lsn-qa"><dt>Why not train on NDCG directly?</dt><dd>It depends on the sort order, so it is piecewise constant in the scores with zero or undefined gradients.</dd></dl>
        <dl className="lsn-qa"><dt>What does LambdaRank change from RankNet?</dt><dd>It weights each pair's gradient by |ΔNDCG| of swapping them, focusing learning on the top of the list.</dd></dl>
        <dl className="lsn-qa"><dt>Why is LambdaMART popular?</dt><dd>Boosted trees handle heterogeneous ranking features well and λ-gradients target NDCG; it is fast and strong.</dd></dl>
        <dl className="lsn-qa"><dt>Why are clicks biased labels?</dt><dd>Higher positions are examined more, so clicks reflect position as well as relevance; reweight by inverse propensity.</dd></dl>
      </>
    ),
    stage: at(5, <TrainMovie />),
    takeaway: 'NDCG, three formulations, λ-gradients, click bias.',
  },
];

export default function LcLearningToRank({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
