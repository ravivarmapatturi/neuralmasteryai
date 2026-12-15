import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_ALS, MSR_ALS_FINAL, MSR_ROT, MSR_SGD, msrPredict } from '../three/learn/MsrMfMath';
import { MsrLatentMovie, MsrMfLossMovie } from '../three/learn/MsrMfScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const F = MSR_ALS_FINAL;
const f2 = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);

const FLOW = ['Latent factors', 'Objective', 'ALS', 'Rotation', 'Implicit + BPR', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="matrix factorization embeddings flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Sparse table → dense latent factors',
    body: (
      <>
        <p className="lsn-definition"><b>Matrix factorization</b> approximates the sparse user–item interaction matrix as the product of a user-embedding matrix and an item-embedding matrix, so a user's predicted affinity for an item is the dot product of their vectors.</p>
        <p><b>In plain words:</b> we fill in a mostly empty table of ratings by giving each user and each item a short list of hidden taste numbers.</p>
        <p>Give every user a vector <Tex>{String.raw`\mathbf{p}_u`}</Tex> and every item a vector <Tex>{String.raw`\mathbf{q}_i`}</Tex> in the same k-dimensional space, and predict a rating as their dot product:</p>
        <Tex block>{String.raw`\hat r_{ui} = \mathbf{p}_u^{\top}\mathbf{q}_i, \qquad R \approx P Q^{\top}`}</Tex>
        <p>The factors are learned from the observed cells only. Similar users end up pointing the same way, and an item scores high for users who point toward it. With k = 2 on the page's 4×4 matrix, the stage plots both sets of vectors directly.</p>
      </>
    ),
    stage: at(0, <MsrLatentMovie />),
    takeaway: 'Rating ≈ user vector · item vector, learned from observed cells.',
  },
  {
    title: 'The squared-error objective',
    body: (
      <>
        <Tex block>{String.raw`\min_{P,Q} \sum_{(u,i)\,\text{observed}} \big(r_{ui} - \mathbf{p}_u^{\top}\mathbf{q}_i\big)^2 + \lambda\big(\lVert P\rVert^2 + \lVert Q\rVert^2\big)`}</Tex>
        <p>The sum runs only over the 12 known ratings; treating the 4 blanks as zeros would teach the model that unseen means hated. λ = 0.1 keeps the factors small so they generalise to the blanks.</p>
        <p>{`After training, all four blanks get about 1.5 stars (Alice → Two-Tower Nets ${f2(msrPredict(F.U, F.V, 0, 2))}): each blank sits in the other taste cluster.`}</p>
      </>
    ),
    stage: at(1, <MsrLatentMovie />),
    takeaway: 'Fit only observed cells, regularise the factors.',
  },
  {
    title: 'Alternating least squares',
    body: (
      <>
        <p>The objective is not convex in P and Q together, but fixing Q makes it a ridge regression for each user, solved in closed form:</p>
        <Tex block>{String.raw`\mathbf{p}_u = \big(Q_{I_u}^{\top} Q_{I_u} + \lambda I\big)^{-1} Q_{I_u}^{\top}\,\mathbf{r}_u`}</Tex>
        <p>{`Then fix P and solve every item the same way. Starting from the page's V, the first user solve already gives RMSE ${f3(MSR_ALS[0].rmse)} and the first item solve ${f3(MSR_ALS[1].rmse)}. Each half-step is exact, so the loss never goes up: ${f2(MSR_ALS[0].loss)} → ${f2(MSR_ALS[9].loss)} after 5 rounds → ${f2(F.loss)} after 40.`}</p>
        <p>Notice the fit (RMSE) settles at once while the loss keeps falling: the remaining progress is only shifting length between user and item vectors so the λ penalty shrinks. Every row solve is independent, so ALS parallelises across machines; that is why Spark ships it.</p>
      </>
    ),
    stage: at(2, <MsrMfLossMovie />),
    takeaway: 'Fix one side, ridge-solve the other, alternate; monotone and parallel.',
  },
  {
    title: 'Rotational invariance',
    body: (
      <>
        <p>For any orthogonal matrix R, <Tex>{String.raw`(PR)(QR)^{\top} = PRR^{\top}Q^{\top} = PQ^{\top}`}</Tex>. Rotate every vector by the same angle and no prediction changes. {`Rotated by 40°, Alice · Two-Tower is ${MSR_ROT.after.toFixed(4)}, same as ${MSR_ROT.before.toFixed(4)} before.`}</p>
        <p>So individual latent dimensions mean nothing on their own: "factor 1 = maths fans" is an accident of the initialisation. Only dot products and angles between vectors are meaningful, which is all retrieval needs.</p>
      </>
    ),
    stage: at(3, <MsrLatentMovie />),
    takeaway: 'Factors are identifiable only up to rotation; use dot products, not axes.',
  },
  {
    title: 'Implicit feedback, BPR, ALS vs SGD',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>iALS</b>For clicks and views: every cell gets a binary preference with a confidence weight 1 + α·count. Unobserved cells count, weakly; ALS stays fast thanks to a Gram-matrix trick.</li>
          <li style={def('#ea580c')}><b>BPR</b>Ranking loss: for a user, an interacted item should outscore a sampled non-interacted one, <Tex>{String.raw`-\log\sigma(\hat r_{ui} - \hat r_{uj})`}</Tex>.</li>
          <li style={def('#16a34a')}><b>SGD</b>{`One rating at a time. Flexible (any loss, side features, biases) but needs a learning rate: on the stage it starts at loss ${f2(MSR_SGD.loss[0])} and reaches ${f2(MSR_SGD.loss[200])} after 200 epochs, RMSE ${f3(MSR_SGD.rmse)}.`}</li>
        </ul>
      </>
    ),
    stage: at(4, <MsrMfLossMovie />),
    takeaway: 'iALS for implicit data, BPR for ranking, SGD for flexibility.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why only sum over observed entries?</dt><dd>Missing ratings are unknown, not zero; fitting them as zeros drags every prediction down.</dd></dl>
        <dl className="lsn-qa"><dt>Why does ALS work when the problem is non-convex?</dt><dd>Each half-problem is convex (ridge regression) with a closed-form solution, so each step lowers the loss.</dd></dl>
        <dl className="lsn-qa"><dt>ALS vs SGD?</dt><dd>ALS: no learning rate, parallel, great for implicit full-matrix weighting. SGD: flexible losses and features, cheap per step, needs tuning.</dd></dl>
        <dl className="lsn-qa"><dt>Are latent dimensions interpretable?</dt><dd>Not individually: any rotation gives identical predictions.</dd></dl>
        <dl className="lsn-qa"><dt>How are MF embeddings used at serving time?</dt><dd>Item vectors go in an ANN index; the user vector retrieves the top dot-product items as candidates.</dd></dl>
      </>
    ),
    stage: at(5, <MsrLatentMovie />),
    takeaway: 'Dot-product model, observed-only loss, ALS, rotation, implicit/BPR.',
  },
];

export default function LcMatrixFactorizationEmbeddings({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
