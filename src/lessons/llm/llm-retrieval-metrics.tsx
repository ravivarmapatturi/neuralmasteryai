import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ap, ApMovie, BASE, ListMovie, MoveMovie, MrrMovie, ndcg, NdcgMovie, PRMovie, QUERIES3, rr } from '../three/llm/RetrievalMetricsScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f3 = (v: number) => v.toFixed(3);

const FLOW = ['Answer key', 'Precision/recall', 'MRR', 'AP & MAP', 'nDCG', 'Compare', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="retrieval metrics flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'To measure search, you need an answer key',
    body: (
      <>
        <p className="lsn-definition"><b>Retrieval metrics</b> score a ranked result list against known relevant documents: <b>recall@k</b> (share of relevant items in the top k), <b>precision@k</b> (share of the top k that are relevant), <b>MRR</b> (reciprocal rank of the first relevant item) and <b>nDCG</b> (graded relevance discounted by rank).</p>
        <p><b>In plain words:</b> we check a search engine by comparing its ranked results with a list of answers people already marked as right.</p>
        <p>A retriever returns a ranked list. To say whether it is good, we need <b>relevance labels</b>: for a set of test queries, which documents are relevant, and sometimes how relevant (a grade). These come from human annotators, from click logs, or from a strong LLM acting as a judge.</p>
        <p>Our example: the query "how do I get a refund?" and 10 ranked results. Three are relevant: the exact answer (grade 3) at rank 2, a related how-to (grade 2) at rank 7, and the refund policy (grade 1) at rank 5. Every metric in this lesson is computed from this one list.</p>
      </>
    ),
    stage: at(0, <ListMovie />),
    takeaway: 'Retrieval metrics compare a ranked list with human (or LLM) relevance labels.',
  },
  {
    title: 'Precision@k and recall@k',
    body: (
      <>
        <p>Cut the list after the top <Tex>{'k'}</Tex> results:</p>
        <Tex block>{String.raw`\text{precision@}k = \frac{\#\text{relevant in top }k}{k} \qquad \text{recall@}k = \frac{\#\text{relevant in top }k}{\#\text{relevant in total}}`}</Tex>
        <p>Drag <Tex>{'k'}</Tex>. Recall can only rise as you show more results; precision usually falls. For RAG, <b>recall@k</b> is often the number that matters most: if the right chunk is not among the k chunks given to the LLM, the LLM cannot use it.</p>
        <p>Both ignore the order <i>inside</i> the top k: rank 1 and rank k count the same.</p>
      </>
    ),
    stage: at(1, <PRMovie />),
    takeaway: 'Precision@k: purity of the top k. Recall@k: coverage of all relevant items.',
  },
  {
    title: 'MRR: how soon is the first good result?',
    body: (
      <>
        <p>When the user needs only one good answer, what matters is where the first one appears. The <b>reciprocal rank</b> is <Tex>{'1/\\text{rank}'}</Tex> of the first relevant result, and <b>mean reciprocal rank</b> averages it over queries:</p>
        <Tex block>{String.raw`\text{MRR} = \frac{1}{|Q|}\sum_{q \in Q} \frac{1}{\text{rank}_q}`}</Tex>
        <p>{`For our three test queries: ${QUERIES3.map((q) => f3(rr(q.r))).join(', ')}, so MRR = ${f3(QUERIES3.reduce((s, q) => s + rr(q.r), 0) / 3)}. MRR ignores everything after the first hit.`}</p>
      </>
    ),
    stage: at(2, <MrrMovie />),
    takeaway: 'MRR rewards putting the first relevant result as high as possible.',
  },
  {
    title: 'Average precision and MAP',
    body: (
      <>
        <p>Average precision looks at <i>every</i> relevant result: at each rank where one appears, take the precision so far, then average over all relevant items:</p>
        <Tex block>{String.raw`\text{AP} = \frac{1}{R}\sum_{k:\ \text{rel}(k)} \text{precision@}k`}</Tex>
        <p>{`Here AP = ${f3(ap(BASE))}. Mean average precision (MAP) averages AP over many queries. AP is high only when all relevant items come early.`}</p>
      </>
    ),
    stage: at(3, <ApMovie />),
    takeaway: 'AP averages precision at each relevant hit; MAP averages AP over queries.',
  },
  {
    title: 'nDCG: graded relevance, discounted by position',
    body: (
      <>
        <p>Precision, recall, MRR and AP treat relevance as yes/no. <b>nDCG</b> uses grades and discounts lower ranks:</p>
        <Tex block>{String.raw`\text{DCG@}k = \sum_{i=1}^{k} \frac{2^{\text{rel}_i} - 1}{\log_2(i + 1)}, \qquad \text{nDCG@}k = \frac{\text{DCG@}k}{\text{IDCG@}k}`}</Tex>
        <p>{`IDCG is the DCG of the ideal order (best documents first), so nDCG lies between 0 and 1. Our ranking scores ${f3(ndcg(BASE))}. Toggle the ideal ranking to see what a perfect order would earn. nDCG is the standard metric for search and recommendation quality, and the main metric of the MTEB/BEIR retrieval benchmarks (nDCG@10).`}</p>
      </>
    ),
    stage: at(4, <NdcgMovie />),
    takeaway: 'nDCG rewards highly relevant documents near the top, normalised to the ideal ranking.',
  },
  {
    title: 'Same list, different metrics',
    body: (
      <>
        <p>Move the perfect answer from rank 1 to rank 10 and compare the readouts:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>precision@5 / recall@5</b>Change only when it crosses the k = 5 cut.</li>
          <li style={def('#c2410c')}><b>Reciprocal rank</b>Collapses as soon as it is no longer the first hit.</li>
          <li style={def('#b45309')}><b>nDCG</b>Falls smoothly with every rank, because it is the highest-grade document.</li>
        </ul>
        <p>Pick the metric that matches how the results are used: recall@k for RAG context, MRR for "first answer" tasks, nDCG for ranked lists people scroll.</p>
      </>
    ),
    stage: at(5, <MoveMovie />),
    takeaway: 'Choose the metric that matches how the ranking will be consumed.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Which metric would you use to evaluate the retriever in a RAG system?</dt><dd>Recall@k (did the needed chunk make it into the context), plus a rank-aware metric like nDCG@k or MRR if the order or number of chunks matters; then evaluate the generation separately.</dd></dl>
        <dl className="lsn-qa"><dt>Define nDCG and why it is normalised.</dt><dd>DCG sums graded gains (2^rel − 1) discounted by log₂(rank + 1); dividing by the DCG of the ideal ranking makes scores comparable across queries with different numbers of relevant documents.</dd></dl>
        <dl className="lsn-qa"><dt>MRR vs MAP?</dt><dd>MRR only looks at the first relevant result; MAP accounts for all relevant results and their positions.</dd></dl>
        <dl className="lsn-qa"><dt>Precision@k vs recall@k trade-off?</dt><dd>Increasing k can only increase recall but usually lowers precision; for RAG you also pay for larger k in context length and noise.</dd></dl>
        <dl className="lsn-qa"><dt>Where do relevance labels come from?</dt><dd>Human annotation, implicit feedback (clicks, dwell time), or LLM-as-judge labels validated against a human-labelled sample.</dd></dl>
      </>
    ),
    stage: at(6, <MoveMovie />),
    takeaway: 'Recall@k, MRR, MAP, nDCG: know the formula and when each fits.',
  },
];

export default function RetrievalMetrics({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
