import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_ORACLE, MSR_TT } from '../three/learn/MsrDeepRecMath';
import { MsrTowerCurveMovie, MsrTowerMovie } from '../three/learn/MsrDeepRecScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const P = MSR_TT.plain, Q = MSR_TT.logq;
const f3 = (v: number) => v.toFixed(3);
const pc = (v: number) => `${(v * 100).toFixed(0)}%`;
const best = Math.max(...P.map((h) => h.recall));
const bestEp = P.findIndex((h) => h.recall === best);
const rest = P.slice(2).map((h) => h.recall), lo = Math.min(...rest), hi = Math.max(...rest);

const FLOW = ['Funnel', 'Two towers', 'Negatives + logQ', 'No crosses', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="deep recommenders flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Retrieval funnel vs scoring ranker',
    body: (
      <>
        <p className="lsn-definition"><b>Deep recommenders</b> use neural networks for recommendation, such as <b>two-tower models</b> (separate user and item encoders whose embeddings are compared for retrieval) and deep ranking models that combine many user, item and context features to predict engagement.</p>
        <p><b>In plain words:</b> one network describes the user, another describes each item, and items whose descriptions sit close to the user get shown.</p>
        <p>A catalogue of millions cannot be scored by a heavy model per request. Production recommenders run a funnel: cheap <b>retrieval</b> narrows millions to a few hundred candidates in milliseconds, a heavier <b>ranker</b> scores those with rich features, and a re-ranker applies business rules and diversity.</p>
        <p>Retrieval must be a nearest-neighbour search over precomputed item vectors, which is exactly what a two-tower model provides.</p>
      </>
    ),
    stage: at(0, <MsrTowerMovie start="logq" />),
    takeaway: 'Retrieval (fast, approximate) → ranking (slow, precise) → re-ranking.',
  },
  {
    title: 'Two-tower retrieval',
    body: (
      <>
        <p>One network embeds the user (history, context), another embeds the item (id, text, category); the score is their dot product:</p>
        <Tex block>{String.raw`s(u, i) = f_\theta(\text{user})^{\top}\, g_\phi(\text{item})`}</Tex>
        <p>Item vectors are computed offline and put in an ANN index; at request time only the user tower runs. The stage trains a minimal version, id-embedding towers into a shared 3-D space, on 3000 interactions between 60 users in 3 taste groups and 30 items in 3 genres with skewed popularity. {`It reaches test recall@5 of ${f3(Q[30].recall)}, against ${f3(MSR_ORACLE)} for an oracle that knows the true preferences.`}</p>
      </>
    ),
    stage: at(1, <MsrTowerMovie start="logq" />),
    takeaway: 'Separate towers, dot product, items pre-indexed for ANN.',
  },
  {
    title: 'In-batch negatives and the logQ correction',
    body: (
      <>
        <p>Training needs negatives. The cheap trick: every other item in the batch is a negative for this user, with a softmax over the batch. But batch items are drawn in proportion to popularity, so popular items appear as negatives far more often and get pushed down. The fix subtracts each item's log sampling probability from its logit during training:</p>
        <Tex block>{String.raw`s'(u, j) = s(u, j) - \log q_j`}</Tex>
        <p>{`Plain in-batch training peaks at recall@5 ${f3(best)} after epoch ${bestEp}, then never settles: over epochs 2 to 30 it swings between ${f3(lo)} and ${f3(hi)} as popular items are pushed down and recovered; at epoch 30 only ${pc(P[30].popShare)} of users get their genre's most popular item in their top 5. With logQ the curve is flat at about ${f3(Q[30].recall)}, and ${pc(Q[30].popShare)} of users see it.`}</p>
      </>
    ),
    stage: at(2, <MsrTowerCurveMovie />),
    takeaway: 'In-batch negatives are popularity-biased; subtract log q.',
  },
  {
    title: 'The two-tower limitation: no early crosses',
    body: (
      <>
        <p>The towers never see each other's inputs, so the score cannot express interactions like "this user already bought this item" or "this user on mobile, this item is a 40-minute video" beyond what a single dot product can encode. That is acceptable for retrieval. The ranker fixes it with explicit feature crosses:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Wide &amp; Deep</b>A linear "wide" part on hand-crossed features memorises specific co-occurrences; a deep MLP on embeddings generalises.</li>
          <li style={def('#ea580c')}><b>DLRM</b>Embeds every sparse feature, takes all pairwise dot products between embeddings, feeds them with dense features to a top MLP.</li>
          <li style={def('#16a34a')}><b>SASRec</b>Self-attention over the user's recent item sequence predicts the next item; order and recency matter.</li>
        </ul>
      </>
    ),
    stage: at(3, <MsrTowerMovie start="plain" />),
    takeaway: 'Two-tower: no user×item crosses; rankers (Wide&Deep, DLRM, SASRec) add them.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why two towers for retrieval?</dt><dd>Item embeddings can be precomputed and indexed; serving is one user-tower pass plus ANN search.</dd></dl>
        <dl className="lsn-qa"><dt>What is wrong with naive in-batch negatives?</dt><dd>Negatives are sampled by popularity, so popular items are over-penalised; apply the logQ correction or mix in uniform negatives.</dd></dl>
        <dl className="lsn-qa"><dt>What can a two-tower model not capture?</dt><dd>Early user–item feature interactions; those go in the ranker.</dd></dl>
        <dl className="lsn-qa"><dt>Wide &amp; Deep in one line?</dt><dd>A linear model on crossed features (memorisation) trained jointly with an MLP on embeddings (generalisation).</dd></dl>
        <dl className="lsn-qa"><dt>When use a sequential recommender?</dt><dd>When the next interaction depends on order and recency of recent ones (sessions, playlists, shopping journeys).</dd></dl>
      </>
    ),
    stage: at(4, <MsrTowerCurveMovie />),
    takeaway: 'Funnel, two towers, logQ, crosses in the ranker.',
  },
];

export default function LcDeepRecommenders({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
