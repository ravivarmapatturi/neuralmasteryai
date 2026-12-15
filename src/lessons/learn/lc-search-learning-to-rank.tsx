import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_DEMO, MSR_LTR } from '../three/learn/MsrLtrMath';
import { MsrLtrTrainMovie, MsrSwapMovie } from '../three/learn/MsrLtrScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const last = (k: 'point' | 'pair' | 'lambda') => MSR_LTR[k][MSR_LTR[k].length - 1];
const P = last('point'), R = last('pair'), L = last('lambda');
const f3 = (v: number) => v.toFixed(3);

const FLOW = ['Loss mismatch', 'Three losses', 'LambdaRank', 'LambdaMART', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="search learning to rank flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Why standard losses fail at ranking',
    body: (
      <>
        <p className="lsn-definition"><b>Learning to rank in search</b> trains a model on query–document features (BM25 score, embedding similarity, freshness, click data) and relevance labels to re-order a candidate list, typically with gradient-boosted trees (LambdaMART) or neural rankers.</p>
        <p><b>In plain words:</b> instead of guessing each result's score alone, the model learns to put the right results in the right order.</p>
        <p>A ranker is judged on the order it produces, mostly near the top, with metrics like NDCG:</p>
        <Tex block>{String.raw`\text{NDCG@}k = \frac{1}{\text{IDCG@}k}\sum_{i=1}^{k} \frac{2^{g_i} - 1}{\log_2(i + 1)}`}</Tex>
        <p>Regressing each document's grade (pointwise MSE) spends capacity on getting absolute values right, including differences between queries that never affect any single ranked list.</p>
        <p>{`The toy: 60 training queries of 8 documents. Feature x₁ sets the order inside a query; x₂ is a noisy reading of a per-query offset that raises or lowers every grade in that query. Pointwise MSE puts weight ${P.w[1].toFixed(2)} on x₂ because it explains grades across queries, and its noise scrambles the order: test NDCG@5 ${f3(P.test)}.`}</p>
      </>
    ),
    stage: at(0, <MsrLtrTrainMovie start="point" />),
    takeaway: 'Ranking metrics care about order at the top, not absolute scores.',
  },
  {
    title: 'Pointwise, pairwise, listwise',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#ea580c')}><b>Pointwise</b>Predict each document's grade or click probability (regression / classification).</li>
          <li style={def('#2563eb')}><b>Pairwise</b>Predict which of two documents is better. RankNet: <Tex>{String.raw`P(i \succ j) = \sigma(s_i - s_j)`}</Tex>, cross-entropy on that.</li>
          <li style={def('#16a34a')}><b>Listwise</b>Optimise a loss over the whole list, or a metric directly (ListNet, LambdaMART).</li>
        </ul>
        <p>{`Pairwise losses only see score differences within a query, so a query-level offset cancels. RankNet learns x₁ weight ${R.w[0].toFixed(2)} and x₂ weight ${R.w[1].toFixed(2)}, reaching test NDCG@5 ${f3(R.test)}.`}</p>
      </>
    ),
    stage: at(1, <MsrLtrTrainMovie start="pair" />),
    takeaway: 'Pairwise losses compare within a query, so per-query shifts cancel.',
  },
  {
    title: 'Metric-driven gradients: LambdaRank',
    body: (
      <>
        <p>RankNet treats every misordered pair equally, but swapping positions 1 and 2 matters far more than 7 and 8. LambdaRank scales each pair's RankNet gradient by the NDCG change the swap would cause:</p>
        <Tex block>{String.raw`\lambda_{ij} = \sigma(-(s_i - s_j))\cdot\big|\Delta\text{NDCG}_{ij}\big|`}</Tex>
        <p>{`In one ranked test list (grades ${MSR_DEMO.grades.join(', ')}), swapping equal-grade neighbours changes nothing, swapping positions 2 and 3 (grades 3 and 2) costs ${f3(MSR_DEMO.swaps[1])}, swapping 5 and 6 costs ${f3(MSR_DEMO.swaps[4])} because it moves a doc across the @5 cutoff, and swaps below the cutoff cost 0.`}</p>
        <p>{`Honest result: on this toy the best a linear model can do is lean on x₁ alone, which RankNet already finds, so LambdaRank (${f3(L.test)}) ends level with RankNet (${f3(R.test)}). Its advantage shows when the model cannot get every pair right and must choose which errors to fix: the top ones.`}</p>
      </>
    ),
    stage: at(2, <MsrSwapMovie />),
    takeaway: 'λ = RankNet gradient × |ΔNDCG|: fix the errors that move the metric.',
  },
  {
    title: 'LambdaMART in production',
    body: (
      <>
        <p>LambdaMART is gradient-boosted trees fitted to the lambdas as pseudo-residuals. Trees handle mixed-scale tabular features (BM25, PageRank, CTR, freshness) with no normalisation and are fast at inference, which is why it remains the workhorse ranker in search (LightGBM's lambdarank objective, XGBoost's rank:ndcg).</p>
        <p>Keep the objective and the evaluation metric distinct: you train on lambdas, you report NDCG@k, MRR or recall@k on held-out queries, and online you watch clicks and dwell time.</p>
      </>
    ),
    stage: at(3, <MsrLtrTrainMovie start="lambda" />),
    takeaway: 'LambdaMART = boosted trees on lambda gradients.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why not just regress the relevance grade?</dt><dd>Pointwise loss spends effort on absolute values and cross-query differences that do not affect any ranking, and treats all positions equally.</dd></dl>
        <dl className="lsn-qa"><dt>Why can't you optimise NDCG directly with gradient descent?</dt><dd>It depends on a sort, so it is piecewise constant in the scores; LambdaRank supplies a usable gradient instead.</dd></dl>
        <dl className="lsn-qa"><dt>What does RankNet model?</dt><dd>The probability one document beats another as a sigmoid of their score difference.</dd></dl>
        <dl className="lsn-qa"><dt>Why are swaps below the cutoff worth zero in LambdaRank?</dt><dd>NDCG@k ignores positions after k, so reordering there does not change the metric.</dd></dl>
        <dl className="lsn-qa"><dt>What is LambdaMART?</dt><dd>Gradient-boosted regression trees trained on LambdaRank's lambdas.</dd></dl>
      </>
    ),
    stage: at(4, <MsrSwapMovie />),
    takeaway: 'NDCG, pointwise vs pairwise vs listwise, lambdas, LambdaMART.',
  },
];

export default function LcSearchLearningToRank({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
