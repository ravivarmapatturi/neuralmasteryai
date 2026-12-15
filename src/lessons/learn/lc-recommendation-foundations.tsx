import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_ALICE4, MSR_ISIM, MSR_USIM, msrUserMean } from '../three/learn/MsrRecFoundMath';
import { MsrCfMovie } from '../three/learn/MsrRecFoundScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const U = MSR_ALICE4.user;
const f2 = (v: number) => v.toFixed(2);

const FLOW = ['No query', 'Feedback types', 'User-user', 'Item-item', 'Cold start', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="recommendation foundations flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Ranking without a query',
    body: (
      <>
        <p className="lsn-definition">A <b>recommendation system</b> suggests items to users in stages: <b>candidate generation</b> narrows millions of items to hundreds, <b>ranking</b> scores those candidates for the user, and <b>re-ranking</b> applies business rules, diversity and freshness.</p>
        <p><b>In plain words:</b> we suggest things to people by finding others with similar taste, or items liked by the same people.</p>
        <p>A recommender ranks items for a user who typed nothing. The signal is past behaviour: who interacted with what. Arrange it as a user × item matrix with most cells empty, and recommendation becomes filling in the blanks and ranking each user's highest predictions.</p>
        <p>The stage uses the Learn page's matrix: Alice, Bob, Charlie and Diana rating Matrix Algebra, Vector Search, Two-Tower Nets and Graph RAG from 1 to 5. Alice and Bob like the maths, Charlie and Diana the architectures. Will Alice like Graph RAG?</p>
      </>
    ),
    stage: at(0, <MsrCfMovie start="user" />),
    takeaway: 'Recommendation = predict the missing cells, rank per user.',
  },
  {
    title: 'Explicit feedback vs implicit exposure',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Explicit</b>Star ratings, likes: clear signal, scarce, biased toward strong opinions.</li>
          <li style={def('#ea580c')}><b>Implicit</b>Clicks, watches, purchases: plentiful, but a missing cell may mean "not seen", not "disliked". Only items that were exposed could be clicked.</li>
        </ul>
        <p>Most production systems run on implicit feedback, which is why exposure logging and negative sampling matter as much as the model.</p>
      </>
    ),
    stage: at(1, <MsrCfMovie start="user" />),
    takeaway: 'Implicit missing ≠ negative; it may be unexposed.',
  },
  {
    title: 'User-user collaborative filtering',
    body: (
      <>
        <p>Find users with similar taste, measured by Pearson correlation over co-rated items (each user centred on their own mean, so harsh and generous raters compare fairly). Then predict from their deviations:</p>
        <Tex block>{String.raw`\hat r_{ui} = \bar r_u + \frac{\sum_{v} \text{sim}(u,v)\,(r_{vi} - \bar r_v)}{\sum_v |\text{sim}(u,v)|}`}</Tex>
        <p>{`Alice's similarity is ${f2(MSR_USIM[0][1])} with Bob, ${f2(MSR_USIM[0][2])} with Charlie, ${f2(MSR_USIM[0][3])} with Diana. Bob rated Graph RAG ${f2(Math.abs(U.parts[0].dev))} below his mean; Charlie and Diana, who disagree with Alice, rated it above theirs, and negative similarity flips that into evidence against. Prediction: ${f2(msrUserMean(0))} + adjustment = ${f2(U.pred)} stars.`}</p>
      </>
    ),
    stage: at(2, <MsrCfMovie start="user" />),
    takeaway: 'Weighted average of neighbours’ mean-centred ratings.',
  },
  {
    title: 'Item-item collaborative filtering',
    body: (
      <>
        <p>Flip it: an item is similar to the items rated the same way by the same people (adjusted cosine). Predict a user's rating from their own ratings of the most similar items:</p>
        <Tex block>{String.raw`\hat r_{ui} = \frac{\sum_{j \in N(i)} \text{sim}(i,j)\, r_{uj}}{\sum_{j \in N(i)} \text{sim}(i,j)}`}</Tex>
        <p>{`Graph RAG's only positive neighbour among Alice's items is Two-Tower Nets (similarity ${f2(MSR_ISIM[3][2])}); Alice gave that 1 star, so the prediction is ${f2(MSR_ALICE4.item)}. Both methods agree: do not recommend it.`}</p>
        <p>Item-item is what many production systems run ("people who bought this also bought"): item similarities are stabler than user tastes, can be precomputed offline, and explain themselves.</p>
      </>
    ),
    stage: at(3, <MsrCfMovie start="item" />),
    takeaway: 'Item-item: precomputable, stable, explainable.',
  },
  {
    title: 'The cold-start dilemma',
    body: (
      <>
        <p>A brand-new item has no ratings, so it has no similarity to anything and collaborative filtering can never recommend it, so it never gets ratings. New users have the same problem. The fixes all add information CF lacks: content features (text, category, embeddings), popularity priors, onboarding questions, and deliberate exploration that gives new items some exposure.</p>
      </>
    ),
    stage: at(4, <MsrCfMovie start="item" />),
    takeaway: 'No interactions ⇒ no CF; add content features and exploration.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why mean-centre ratings in user-user CF?</dt><dd>Users use the scale differently; centring compares tastes, not generosity.</dd></dl>
        <dl className="lsn-qa"><dt>Why do production systems prefer item-item?</dt><dd>Fewer items than users, more stable similarities, precomputable offline, easy explanations.</dd></dl>
        <dl className="lsn-qa"><dt>What does a missing cell mean with implicit feedback?</dt><dd>Unknown: the user may never have seen the item. Treating it as negative biases toward already-exposed items.</dd></dl>
        <dl className="lsn-qa"><dt>How do you handle a new item?</dt><dd>Content-based features or embeddings, popularity priors, and exploration traffic until it collects interactions.</dd></dl>
        <dl className="lsn-qa"><dt>Scaling problem of neighbourhood CF?</dt><dd>Similarity over all pairs is quadratic and sparse overlaps are noisy, which motivates matrix factorisation.</dd></dl>
      </>
    ),
    stage: at(5, <MsrCfMovie start="user" />),
    takeaway: 'Feedback types, user-user, item-item, cold start.',
  },
];

export default function LcRecommendationFoundations({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
