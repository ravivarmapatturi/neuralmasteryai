import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_LADDER, MSR_LAT, MSR_LEVELS } from '../three/learn/MsrSysDesignMath';
import { MsrLadderMovie, MsrTimelineMovie } from '../three/learn/MsrSysDesignScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const S = MSR_LAT.seq, P = MSR_LAT.par;
const f1 = (v: number) => v.toFixed(1);
const at = (rho: number) => MSR_LADDER.find((l) => l.rho === rho)!;

const FLOW = ['Scenario', '100 ms budget', 'Parallel retrieval', 'Feature stores', 'Degradation', 'Check'];
const railAt = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="search recommendation system design flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The interview scenario',
    body: (
      <>
        <p className="lsn-definition"><b>Search and recommendation system design</b> is designing the end-to-end architecture: indexing and candidate retrieval, multi-stage ranking, feature stores, real-time signals, evaluation offline and with online A/B tests, and serving within a latency budget.</p>
        <p><b>In plain words:</b> a real search or feed system must answer in a tenth of a second and keep working, more simply, when parts break.</p>
        <p>"Design the search and recommendation backend for a large catalogue: personalised results for every request, p99 under 100 ms." The answer is a pipeline: query understanding, several candidate-generation channels, feature fetch, a heavy ranker, a re-ranker for rules and diversity, with logging feeding training.</p>
        <p>Start from the latency budget, because it decides what each stage may cost.</p>
      </>
    ),
    stage: railAt(0, <MsrTimelineMovie start="seq" />),
    takeaway: 'Pipeline: understand → retrieve (many channels) → features → rank → re-rank.',
  },
  {
    title: 'The 100 ms latency envelope',
    body: (
      <>
        <p>Every stage has a latency distribution with a tail, and the request's p99 is worse than the sum of medians suggests. The stage simulates 4000 requests with lognormal stage latencies (medians: understanding 4 ms; channels 8, 6, 10 and 2 ms; feature fetch 9 ms; heavy ranker 24 ms; re-rank 3 ms).</p>
        <p>{`Running the four candidate channels one after another: p50 ${f1(S.p50)} ms, p99 ${f1(S.p99)} ms, and ${(S.over * 100).toFixed(1)}% of requests blow the budget. The candidate stage alone has p99 ${f1(S.p99Parts[1])} ms.`}</p>
      </>
    ),
    stage: railAt(1, <MsrTimelineMovie start="seq" />),
    takeaway: 'Budget the p99, not the median; tails add up.',
  },
  {
    title: 'Parallel multi-channel candidate generation',
    body: (
      <>
        <p>The channels are independent (embedding ANN, BM25, co-view graph, trending), so fan them out and merge:</p>
        <Tex block>{String.raw`t_{\text{cand}} = \max_c\, t_c \quad\text{instead of}\quad \sum_c t_c`}</Tex>
        <p>{`In parallel the candidate stage drops to median ${f1(P.medParts[1])} ms, p99 ${f1(P.p99Parts[1])} ms; the whole request to p50 ${f1(P.p50)} ms, p99 ${f1(P.p99)} ms, with ${(P.over * 100).toFixed(1)}% over budget.`} Now the slowest channel sets the pace, so give each a timeout and merge whatever has arrived: a missing channel costs some recall, not the request.</p>
      </>
    ),
    stage: railAt(2, <MsrTimelineMovie start="par" />),
    takeaway: 'Fan out channels; latency = slowest channel, so add per-channel timeouts.',
  },
  {
    title: 'Dual feature stores and training-serving skew',
    body: (
      <>
        <p>The ranker needs fresh features in milliseconds (online store: key-value, precomputed user and item features, streaming counters) and training needs the same features as they were at impression time (offline store: point-in-time joins over logs). If the two compute a feature differently, or training sees values from after the impression, the model performs well offline and badly online.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>One definition</b>Compute each feature from one shared transformation for both stores.</li>
          <li style={def('#ea580c')}><b>Log at serving</b>Log the features actually served with each impression and train on those.</li>
        </ul>
      </>
    ),
    stage: railAt(3, <MsrTimelineMovie start="par" />),
    takeaway: 'Same feature code online and offline; train on served-feature logs.',
  },
  {
    title: 'Resilience: the 4-level degradation ladder',
    body: (
      <>
        <p>Under load every stage queues and latency inflates roughly like 1/(1 − ρ). Rather than time out, the system steps down a ladder of cheaper modes: {MSR_LEVELS.map((l) => l.name).join(', ')}.</p>
        <p>{`At utilisation 0.5 the full pipeline fits (p99 ${at(0.5).p99[0].toFixed(0)} ms). At 0.6 it does not (${at(0.6).p99[0].toFixed(0)} ms), so swap in the light ranker (${at(0.6).p99[1].toFixed(0)} ms). At 0.75 drop the slow channels too (${at(0.75).p99[2].toFixed(0)} ms). From 0.8 only the cached popular list fits (${at(0.8).p99[3].toFixed(0)} ms).`}</p>
        <p>Each level is pre-built and tested, switched by load signals, and visible in dashboards; quality drops gracefully instead of availability.</p>
      </>
    ),
    stage: railAt(4, <MsrLadderMovie />),
    takeaway: 'Degrade quality in planned steps rather than fail requests.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why run candidate channels in parallel?</dt><dd>They are independent, so the stage costs the slowest channel instead of the sum; with timeouts, a slow channel cannot sink the request.</dd></dl>
        <dl className="lsn-qa"><dt>Why budget p99 rather than the mean?</dt><dd>Users and SLAs feel the tail; heavy users hit it constantly and fan-out amplifies it.</dd></dl>
        <dl className="lsn-qa"><dt>What causes training-serving skew?</dt><dd>Different feature code or data freshness online vs offline, or leakage from future data in training joins.</dd></dl>
        <dl className="lsn-qa"><dt>What would you cut first under load?</dt><dd>The heavy ranker (swap to a light model), then slow candidate channels, then serve cached popular results.</dd></dl>
        <dl className="lsn-qa"><dt>Where does exploration and logging fit?</dt><dd>The re-ranker reserves exploration slots and every impression is logged with features and propensity for training and off-policy evaluation.</dd></dl>
      </>
    ),
    stage: railAt(5, <MsrLadderMovie />),
    takeaway: 'Latency budget, parallel channels, feature stores, degradation ladder.',
  },
];

export default function LcSearchRecommendationSystemDesign({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
