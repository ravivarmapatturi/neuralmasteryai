import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MfMovie, RetrievalMovie } from '../three/learn/RecsysScenes';
import { BASE, MF, NU, OBS, TEST } from '../three/learn/recsysMath';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f2 = (v: number) => v.toFixed(2);
const best = MF.reduce((a, b) => (b.test < a.test ? b : a));

const FLOW = ['The problem', 'Baselines', 'Matrix factorization', 'Two towers', 'Production', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Recommender flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The problem',
    body: (
      <>
        <p className="lsn-definition">A <b>recommender system</b> predicts which items a user is likely to want, using <b>collaborative filtering</b> (patterns across many users' interactions), <b>content-based filtering</b> (item features) or hybrids, and ranks the candidates for each user.</p>
        <p><b>In plain words:</b> people who liked the same things in the past will probably like the same things next. A recommender learns that pattern from everyone's ratings and clicks, then suggests what you have not seen yet.</p>
        <p>{`A recommender fills in a huge, mostly empty user × item matrix and ranks what each user has not seen. Our toy has ${NU} users and 8 films with ${OBS.length} known ratings; ${TEST.length} more are hidden for testing. Real matrices are more than 99% empty, and feedback is usually implicit (clicks, watch time), not stars.`}</p>
        <p>The real goal is a good ranking of the top few items, not perfect rating predictions.</p>
      </>
    ),
    stage: at(0, <MfMovie />),
    takeaway: 'Fill a sparse user × item matrix; rank the top-k unseen items.',
  },
  {
    title: 'Baselines first',
    body: (
      <>
        <p>Predict the global mean, then add a user bias (this user rates high) and an item bias (this film is liked):</p>
        <Tex block>{String.raw`\hat r_{ui} = \mu + b_u + b_i`}</Tex>
        <p>{`On this toy the mean alone gives held-out RMSE ${f2(BASE.mean)} and biases give ${f2(BASE.bias)}, no better: tastes here differ only in direction, not generosity, so there is no bias signal to find. On real data biases often capture much of what is predictable, and "most popular" is a hard baseline to beat.`}</p>
      </>
    ),
    stage: at(1, <MfMovie />),
    takeaway: 'Always compare against mean, biases and most-popular.',
  },
  {
    title: 'Learning hidden tastes: matrix factorization',
    body: (
      <>
        <p>Give every user a vector p<sub>u</sub> and every item a vector q<sub>i</sub>, and explain each known rating by their dot product, fitted by SGD or alternating least squares with L2 regularization:</p>
        <Tex block>{String.raw`\min \sum_{(u,i)\in\text{known}} \big(r_{ui} - \mu - b_u - b_i - \mathbf{p}_u^\top \mathbf{q}_i\big)^2 + \lambda\big(\lVert\mathbf{p}_u\rVert^2 + \lVert\mathbf{q}_i\rVert^2\big)`}</Tex>
        <p>{`With 2 factors, held-out RMSE falls from ${f2(MF[0].test)} to ${f2(best.test)} by epoch ${best.epoch} while training RMSE reaches ${f2(MF.at(-1)!.train)}: the gap is the overfitting λ fights.`}</p>
      </>
    ),
    stage: at(2, <MfMovie />),
    takeaway: 'Ratings ≈ user vector · item vector; regularize against overfitting.',
  },
  {
    title: 'Two-tower retrieval',
    body: (
      <>
        <p>The learned vectors are embeddings: a user's top items are those whose vectors point the same way. A two-tower model generalizes this: one network maps user features and history to a vector, another maps item features to a vector, trained so that dot products score real interactions above sampled negatives.</p>
        <p>Because the score is a dot product, item vectors can be precomputed and searched with approximate nearest neighbour indexes (FAISS, ScaNN) across millions of items in milliseconds. Item features also solve cold start for new items.</p>
      </>
    ),
    stage: at(3, <RetrievalMovie />),
    takeaway: 'Dot-product towers → precompute item vectors → ANN search.',
  },
  {
    title: 'The production pipeline and evaluation',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Retrieval</b>Millions → hundreds of candidates with cheap models (two-tower, co-visitation).</li>
          <li style={def('#ea580c')}><b>Ranking</b>A heavy CTR model (gradient boosting, DLRM/DCN, sequence transformers) scores the candidates with rich features.</li>
          <li style={def('#16a34a')}><b>Re-ranking</b>Diversity, freshness, business rules.</li>
        </ul>
        <p>Evaluate offline with a time-based split and ranking metrics (recall@k, NDCG@k), then online with A/B tests, since offline gains often do not transfer because of feedback loops and popularity bias.</p>
      </>
    ),
    stage: at(4, <RetrievalMovie />),
    takeaway: 'Retrieve → rank → re-rank; time split + ranking metrics + A/B.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does matrix factorization learn?</dt><dd>A latent vector per user and per item whose dot product (plus biases) approximates the known ratings.</dd></dl>
        <dl className="lsn-qa"><dt>Why two stages?</dt><dd>Scoring every item with a heavy model is too slow; cheap retrieval narrows millions to hundreds, then a rich ranker orders them.</dd></dl>
        <dl className="lsn-qa"><dt>How do two-tower models handle cold start?</dt><dd>The item tower embeds content features, so a new item gets a vector before any interactions.</dd></dl>
        <dl className="lsn-qa"><dt>Why split by time offline?</dt><dd>Random splits leak future behaviour into training and overstate quality.</dd></dl>
        <dl className="lsn-qa"><dt>Explicit vs implicit feedback?</dt><dd>Explicit is ratings; implicit is clicks or views, which have no negatives, so you sample negatives or weight by confidence (implicit ALS).</dd></dl>
      </>
    ),
    stage: at(5, <MfMovie />),
    takeaway: 'Baselines, MF, two towers, pipeline, evaluation.',
  },
];

export default function LcRecommenderSystems({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
