import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_EXP, MSR_EXP_IPS } from '../three/learn/MsrExploreMath';
import { MsrExpIpsMovie, MsrExposureMovie } from '../three/learn/MsrExploreScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const E = MSR_EXP, X = MSR_EXP_IPS;
const pc = (v: number) => `${(v * 100).toFixed(0)}%`;
const ctr = (v: number) => `${(v * 100).toFixed(2)}%`;

const FLOW = ['Exposure loop', 'Bandits', 'Fresh + fair', 'IPS eval', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="exploration feedback loops flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The exposure feedback problem',
    body: (
      <>
        <p className="lsn-definition">A <b>feedback loop</b> in recommendation arises when a system trains on the interactions its own recommendations produced, narrowing what users see. <b>Exploration</b> deliberately shows some uncertain items to gather unbiased data and avoid this popularity bias.</p>
        <p><b>In plain words:</b> if you only show what was popular, nothing new gets a chance, so the system must sometimes show fresh items on purpose.</p>
        <p>A recommender trains on the clicks its own recommendations produced. Items it shows collect clicks and look good; items it hides collect nothing and look unknown or bad. The model's beliefs become self-fulfilling, popular items get more popular, and new items starve.</p>
        <p>{`The stage: 8 items, one shown per request. Items #1 to #7 come with 200 logged impressions each; the new item has none and the recommender's prior puts it at about 3%, though its true CTR is 9%, the best. A greedy policy on estimated CTR settles on item #3 (6%) with ${pc(E.greedy.shareHist.at(-1)![2])} of impressions and shows the new item in ${pc(E.greedy.found)} of 40 runs. Realised CTR ${ctr(E.greedy.ctr)}.`}</p>
      </>
    ),
    stage: at(0, <MsrExposureMovie start="greedy" />),
    takeaway: 'You only learn about what you show; greedy locks the loop.',
  },
  {
    title: 'Breaking the loop with bandits',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>ε-greedy</b>{`Show a random item 5% of the time. The new item gets tried and wins in ${pc(E.eps.found)} of runs within 5000 requests: CTR ${ctr(E.eps.ctr)}. Random exploration is slow because it spends most of its budget on items already known to be mediocre.`}</li>
          <li style={def('#16a34a')}><b>Thompson sampling</b>{`Sample a plausible CTR from each item's Beta posterior and show the max. The new item's wide posterior gets it tried quickly; it wins in ${pc(E.ts.found)} of runs and CTR rises to ${ctr(E.ts.ctr)}.`}</li>
        </ul>
        <p>In production this is a contextual bandit on top of the ranker: a slice of traffic (or a score bonus for uncertain items) buys information that the greedy ranker would never collect.</p>
      </>
    ),
    stage: at(1, <MsrExposureMovie start="ts" />),
    takeaway: 'Explore in proportion to uncertainty; new items need guaranteed exposure.',
  },
  {
    title: 'Freshness, diversity and fairness',
    body: (
      <>
        <p>The same loop hurts beyond CTR. Without freshness boosts new content never surfaces; without diversity constraints one genre takes over a user's feed and the model forgets their other interests; without exposure fairness a few creators get all the attention and others leave the platform. These are usually re-ranking rules or constraints traded off against short-term CTR, and measured with long-term metrics (retention, catalogue coverage), not just clicks.</p>
      </>
    ),
    stage: at(2, <MsrExposureMovie start="eps" />),
    takeaway: 'Short-term CTR vs long-term health: freshness, diversity, exposure fairness.',
  },
  {
    title: 'Counterfactual evaluation with IPS',
    body: (
      <>
        <p>To evaluate a new policy without deploying it, reweight the logged clicks by how likely the old policy was to make each choice:</p>
        <Tex block>{String.raw`\hat V(\pi) = \frac1N\sum_{t} \frac{\mathbb{1}[\pi(x_t) = a_t]}{p_t}\, c_t`}</Tex>
        <p>{`From 40 sets of ε-greedy logs (5000 requests each), IPS estimates "always show the new item" at ${X.mean8.toFixed(4)} on average (truth 0.09) and "always show item #3" at ${X.mean3.toFixed(4)} (truth 0.06): unbiased. But single estimates range from ${X.min8.toFixed(3)} to ${X.max8.toFixed(3)} for the new item, because explored choices had propensity 0.05/8 and each of their clicks counts 160 times.`}</p>
        <p>Remedies: log propensities always, keep a minimum exploration rate, clip or self-normalise the weights, or use doubly robust estimators that add a reward model.</p>
      </>
    ),
    stage: at(3, <MsrExpIpsMovie />),
    takeaway: 'IPS is unbiased but high-variance when propensities are small.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is a feedback loop in recommendation?</dt><dd>The model is trained on interactions with items it chose to show, so its biases decide its future training data.</dd></dl>
        <dl className="lsn-qa"><dt>How do you give a new item a fair chance?</dt><dd>Exploration traffic, a Thompson/UCB uncertainty bonus, or a freshness boost until it has enough impressions.</dd></dl>
        <dl className="lsn-qa"><dt>Why log propensities?</dt><dd>Without the probability of each logged action you cannot do unbiased off-policy evaluation or debiased training.</dd></dl>
        <dl className="lsn-qa"><dt>Why is IPS noisy?</dt><dd>Rare actions get weight 1/p; a few clicks on them swing the estimate. Clipping trades a little bias for much less variance.</dd></dl>
        <dl className="lsn-qa"><dt>Which metrics reveal a harmful loop?</dt><dd>Catalogue coverage, concentration of exposure (Gini), new-item time-to-first-click, long-term retention.</dd></dl>
      </>
    ),
    stage: at(4, <MsrExposureMovie start="greedy" />),
    takeaway: 'Exposure loop, bandit exploration, diversity, IPS.',
  },
];

export default function LcExplorationFeedbackLoops({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
