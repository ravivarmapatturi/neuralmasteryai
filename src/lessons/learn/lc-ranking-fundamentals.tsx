import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_CLICKS, MSR_PR } from '../three/learn/MsrRankFundMath';
import { MsrClickMovie, MsrPageRankMovie } from '../three/learn/MsrRankFundScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const P = MSR_PR[40];
const C = MSR_CLICKS;

const FLOW = ['Ranker scores', 'PageRank', 'Link failures', 'Position bias', 'Click IPS', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="ranking fundamentals flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'What a ranker scores',
    body: (
      <>
        <p className="lsn-definition"><b>Ranking</b> orders a set of candidate items by predicted relevance to a query or user. A ranking system is evaluated with rank-aware metrics such as precision@k, recall@k, MRR and <b>nDCG</b>, which reward placing the most relevant items first.</p>
        <p><b>In plain words:</b> a ranker orders results, using links between pages and clicks from users, while correcting for people clicking the top result more.</p>
        <p>A ranker takes a query (or a user) and a set of candidates and outputs a score per candidate; the list is sorted by score. Only the order matters, and mostly the top of it, because people rarely look past the first few results.</p>
        <p>Scores are built from five feature families:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Query–document match</b>BM25, embedding similarity.</li>
          <li style={def('#ea580c')}><b>Document quality</b>PageRank, freshness, spam score.</li>
          <li style={def('#16a34a')}><b>User / context</b>Location, device, history.</li>
          <li style={def('#a855f7')}><b>Engagement</b>Past click and dwell rates, debiased.</li>
          <li style={def('#64748b')}><b>Query features</b>Length, intent, popularity.</li>
        </ul>
        <p>Every feature must be computed as it was known at logging time; using a value from after the impression leaks the label.</p>
      </>
    ),
    stage: at(0, <MsrPageRankMovie />),
    takeaway: 'Score candidates, sort; features from match, quality, user, engagement, query.',
  },
  {
    title: 'Link analysis: PageRank',
    body: (
      <>
        <p>A page is important if important pages link to it. A random surfer follows a link with probability d and teleports to a random page otherwise:</p>
        <Tex block>{String.raw`PR(p) = \frac{1-d}{N} + d \sum_{q \to p} \frac{PR(q)}{L(q)}`}</Tex>
        <p>{`On the page's graph (A→B, A→C, B→C, C→A, D→C) with d = 0.85, power iteration from 0.25 each converges to A ${P[0].toFixed(3)}, B ${P[1].toFixed(3)}, C ${P[2].toFixed(3)}, D ${P[3].toFixed(3)}.`} A ranks almost level with C despite one in-link, because that link carries all of C's mass. D, with no in-links, keeps only the teleport floor.</p>
        <p>It is the power iteration from linear algebra: PageRank is the top eigenvector of the damped link matrix.</p>
      </>
    ),
    stage: at(1, <MsrPageRankMovie />),
    takeaway: 'PageRank = stationary distribution of a damped random surfer.',
  },
  {
    title: 'When link analysis fails',
    body: (
      <>
        <p>PageRank measures authority, not relevance to this query: a famous page about something else still has high PageRank. Link farms inflate it, new pages have none, and closed platforms (apps, product catalogues) have no links at all. Modern rankers use it as one quality feature among hundreds.</p>
      </>
    ),
    stage: at(2, <MsrPageRankMovie />),
    takeaway: 'Authority ≠ relevance; PageRank is one feature.',
  },
  {
    title: 'Click feedback and position bias',
    body: (
      <>
        <p>Clicks are the cheapest relevance labels, but a click needs both relevance and attention:</p>
        <Tex block>{String.raw`P(\text{click at } k) = P(\text{examined} \mid k)\cdot P(\text{relevant})`}</Tex>
        <p>{`Simulated: five results in a fixed order, examination 1/k, true relevance 0.2, 0.3, 0.1, 0.7, 0.4. Raw CTR over 20000 impressions is ${C.ctr.map((v) => v.toFixed(3)).join(', ')}: the best result, at position 4, looks worse than position 1. Train on that and the ranker learns to keep its current order.`}</p>
      </>
    ),
    stage: at(3, <MsrClickMovie />),
    takeaway: 'Clicks = relevance × attention; raw CTR rewards being on top.',
  },
  {
    title: 'Inverse propensity scoring for clicks',
    body: (
      <>
        <p>Weight each click by one over the probability that its position was examined:</p>
        <Tex block>{String.raw`\widehat{\text{rel}}(d) = \frac1n \sum_{i} \frac{c_i(d)}{P(\text{examined} \mid k_i)}`}</Tex>
        <p>{`The corrected estimates are ${C.ips.map((v) => v.toFixed(3)).join(', ')}, close to the truth, and position 4 is correctly the best.`} The propensities themselves are estimated by randomisation experiments, such as swapping result pairs for a small slice of traffic. Variance grows at low positions where 1/P is large, so practical systems clip the weights.</p>
      </>
    ),
    stage: at(4, <MsrClickMovie />),
    takeaway: 'IPS: divide clicks by examination probability; estimate it by randomisation.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does the damping factor do in PageRank?</dt><dd>Models a surfer who sometimes jumps to a random page; it guarantees convergence and a non-zero score for every page.</dd></dl>
        <dl className="lsn-qa"><dt>Why can't you train on raw clicks?</dt><dd>Position bias: top results get clicked because they are seen, so the model learns to reproduce the old ranking.</dd></dl>
        <dl className="lsn-qa"><dt>How do you estimate examination propensities?</dt><dd>Randomised interventions (result swaps, RandTop-k) or an EM click model on logged data.</dd></dl>
        <dl className="lsn-qa"><dt>What is feature leakage in ranking logs?</dt><dd>Using a feature value computed after the impression (e.g. today's CTR for yesterday's impression), which leaks the label.</dd></dl>
        <dl className="lsn-qa"><dt>Why is PageRank alone a poor relevance signal?</dt><dd>It is query-independent authority; it says nothing about whether this page answers this query.</dd></dl>
      </>
    ),
    stage: at(5, <MsrClickMovie />),
    takeaway: 'Features, PageRank, position bias, IPS.',
  },
];

export default function LcRankingFundamentals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
