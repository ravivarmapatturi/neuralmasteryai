import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CompareMovie, CvMovie, DataMovie, GeoMovie, GroupMovie, PathMovie } from '../three/learn/RegularizeStory';
import {
  BEST_ENET, CORR_PAIR, CV_ENET, enetPath, FEATS, M_ENET, N, NLP, OLS_S, PAIR_BOOT, PAIR_FITS, PAIR_OLS, S_ENET, S_LASSO,
  S_RIDGE, TE, TR, VA,
} from '../three/learn/regularizeStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const sg = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`;
const FLOW = ['The data', 'The mix', 'Grouping effect', 'The path', 'Choosing λ and the mix', 'Check', 'Which of the three', 'Q&A'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Elastic net flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const bestPer = CV_ENET.map((e) => ({ alpha: e.alpha, best: e.curve.reduce((b, c) => (c.mean < b.mean ? c : b)) }));
const exitCount = (alpha: number) => { const p = enetPath(alpha); return p.find((r) => r.nz === 0)?.lam ?? NaN; };
const nzOf = (m: { w: number[] }) => m.w.filter((v) => Math.abs(v) > 1e-9).length;

const STEPS: LessonStep[] = [
  {
    title: 'What elastic net is, and the houses we use',
    body: (
      <>
        <p className="lsn-definition"><b>Elastic net</b> is linear regression with a <b>mix of the L1 (lasso) and L2 (ridge) penalties</b>. It can still set weights to exactly zero, but it keeps correlated features together and it is not limited by the number of houses.</p>
        <p><b>In plain words:</b> lasso is decisive and arbitrary, ridge is gentle and keeps everything. Elastic net lets you dial between the two, and the dial is one number, α.</p>
        <p>{`Same houses and features as the last two lessons: ${TR.length} training, ${VA.length} validation, ${TE.length} test houses; size, bedrooms, bathrooms, age, a street number with no real link to price, and a second listing of the size (correlation with size ${f3(CORR_PAIR)}). All standardised on the training houses.`}</p>
      </>
    ),
    stage: at(0, <DataMovie />),
    takeaway: 'Elastic net = lasso + ridge in one penalty, with a mixing number α.',
  },
  {
    title: 'The mix α · L1 + (1 − α) · L2 and its shape',
    body: (
      <>
        <p>The loss for standardised features is</p>
        <Tex block>{String.raw`\frac{1}{2n}\sum_{i}\big(y_i-\hat y_i\big)^2 \;+\; \lambda\Big(\alpha\sum_j |w_j| \;+\; \frac{1-\alpha}{2}\sum_j w_j^{2}\Big)`}</Tex>
        <p>λ sets how strong the whole penalty is, and α between 0 and 1 sets the mix: α = 1 is the lasso, α = 0 is ridge (with ridge's λ equal to n times this λ, since this loss is divided by n). Scikit-learn calls α <code>l1_ratio</code>.</p>
        <p>{`The budget view shows what the mix does to the shape of the allowed weights. On the correlated pair (size and its copy; least squares sits at (${f1(PAIR_OLS[0])}, ${f1(PAIR_OLS[1])})), α = 0 is a circle, α = 1 a diamond, and values between give a diamond with rounded sides: it still has corners on the axes (so zeros stay possible) but the sides bulge outwards (so the touch point is pushed away from the axes and towards using both weights). Press the pills and watch the red touch point and the weights change; at α = 0 both weights are non-zero, at α = 1 one is exactly 0.`}</p>
      </>
    ),
    stage: at(1, <GeoMovie kind="enet" />),
    takeaway: 'α morphs the constraint from a circle (ridge) to a diamond (lasso); in between: corners with rounded sides.',
  },
  {
    title: 'The grouping effect on the correlated pair',
    body: (
      <>
        <p>On the same pair, here are (lasso and elastic net use the same penalty λ; ridge uses a weaker one, 5% of it, so that it still has something left to share) the weights of each method (left bar of each pair is size, right bar its copy):</p>
        <ul>
          <li>{`least squares: ${sg(PAIR_FITS.ols[0])} and ${sg(PAIR_FITS.ols[1])}: huge and opposite.`}</li>
          <li>{`ridge: ${sg(PAIR_FITS.ridge[0])} and ${sg(PAIR_FITS.ridge[1])}: shared, nothing removed.`}</li>
          <li>{`lasso: ${PAIR_FITS.lasso[0] === 0 ? '0' : sg(PAIR_FITS.lasso[0])} and ${PAIR_FITS.lasso[1] === 0 ? '0' : sg(PAIR_FITS.lasso[1])}: one of them takes everything.`}</li>
          <li>{`elastic net (α = 0.5): ${sg(PAIR_FITS.enet[0])} and ${sg(PAIR_FITS.enet[1])}: both kept, nearly equal.`}</li>
        </ul>
        <p>{`Is lasso's choice stable? Refit on ${PAIR_BOOT.B} resamples of the training houses with the same penalty: lasso kept only size ${PAIR_BOOT.cnt.lasso.size} times, only the copy ${PAIR_BOOT.cnt.lasso.copy} times and both ${PAIR_BOOT.cnt.lasso.both} times. Elastic net kept both in ${PAIR_BOOT.cnt.enet.both} of ${PAIR_BOOT.B}. This is the grouping effect: the L2 part makes the loss strictly bowl-shaped along the "size minus copy" direction, so the optimiser prefers to give equal weights to features that move together and to include or drop them as a group.`}</p>
      </>
    ),
    stage: at(2, <GroupMovie />),
    takeaway: 'Correlated features get similar weights and enter or leave together.',
  },
  {
    title: 'The path: weights leave together',
    body: (
      <>
        <p>All six features, λ growing. Switch α on the stage to see how the path changes.</p>
        <p>{`With α = 0.9, nearly lasso, the path first hits an all-zero model at λ = ${f2(exitCount(0.9))}. At α = 0.5 that happens at λ = ${f2(exitCount(0.5))} and at α = 0.1 at λ = ${f2(exitCount(0.1))}: the smaller α, the larger the L2 part, the longer it takes for weights to reach 0, and the more the curves look like the ridge path, with smooth shrinking and a block of correlated weights moving together instead of one taking over.`}</p>
        <p>The dots mark where each weight reaches 0 for good. Because λ is multiplied by α in the zero-threshold, the same λ means a milder L1 penalty at smaller α; that is why λ and α must be tuned together, not one after the other.</p>
      </>
    ),
    stage: at(3, <PathMovie kind="enet" />),
    takeaway: 'Smaller α: smoother, ridge-like paths; larger α: sparse, lasso-like paths.',
  },
  {
    title: 'Choosing λ and the mix by cross-validation',
    body: (
      <>
        <p>Two knobs, so cross-validate on a grid of both: for each α in a short list (0.1, 0.5, 0.9) scan λ on a log grid and average the 4-fold errors.</p>
        <ul>{bestPer.map((b) => <li key={b.alpha}>{`α = ${b.alpha}: best λ = ${f2(b.best.lam)}, cross-validation error ${f2(b.best.mean)}.`}</li>)}</ul>
        <p>{`The overall winner is α = ${BEST_ENET.alpha} with λ = ${f2(BEST_ENET.lam)} and error ${f2(BEST_ENET.mean)} (± ${f2(BEST_ENET.se)}). The three curves are close, a typical outcome: the mix matters less than the penalty strength, and with only ${N} training houses the differences are within noise. In scikit-learn: ElasticNetCV with a list of l1_ratio values; a common default grid is [.1, .5, .7, .9, .95, .99, 1].`}</p>
      </>
    ),
    stage: at(4, <CvMovie kind="enet" />),
    takeaway: 'Tune λ and α together on a grid; the best α is often near the lasso end, but not always.',
  },
  {
    title: 'The chosen models on unseen houses',
    body: (
      <>
        <p>{`Refit on the ${N} training houses with the winning settings. Elastic net (λ = ${f2(BEST_ENET.lam)}, α = ${BEST_ENET.alpha}): ${FEATS.map((n, j) => `${n} ${Math.abs(M_ENET.w[j]) < 1e-9 ? '0' : sg(M_ENET.w[j])}`).join(', ')}. It keeps ${nzOf(M_ENET)} features, size and its copy together.`}</p>
        <p>{`Errors in ₹ lakh, validation / test: least squares ${f2(OLS_S.val)} / ${f2(OLS_S.test)}; ridge ${f2(S_RIDGE.val)} / ${f2(S_RIDGE.test)}; lasso ${f2(S_LASSO.val)} / ${f2(S_LASSO.test)}; elastic net ${f2(S_ENET.val)} / ${f2(S_ENET.test)}. All three penalised models beat plain least squares on both sets. With ${VA.length} validation and ${TE.length} test houses the gaps between the three are small and should not be over-read.`}</p>
      </>
    ),
    stage: at(5, <CompareMovie />),
    takeaway: 'Regularised models beat plain least squares on unseen houses; the three are close here.',
  },
  {
    title: 'When to use which of the three',
    body: (
      <>
        <table>
          <thead><tr><th>Situation</th><th>Ridge</th><th>Lasso</th><th>Elastic net</th></tr></thead>
          <tbody>
            <tr><td>Correlated features</td><td>Shares credit, stable</td><td>Keeps one, arbitrary</td><td>Keeps the group</td></tr>
            <tr><td>Wants exact zeros</td><td>Never</td><td>Yes</td><td>Yes (α &gt; 0)</td></tr>
            <tr><td>More features than houses</td><td>Fine, keeps all</td><td>{`At most n kept (${NLP.nz} of 6 with ${NLP.n} houses)`}</td><td>{`Fine (${NLP.nzE} of 6 kept)`}</td></tr>
            <tr><td>Knobs to tune</td><td>λ</td><td>λ</td><td>λ and α</td></tr>
            <tr><td>Closed form</td><td>Yes</td><td>No (coordinate descent)</td><td>No (coordinate descent)</td></tr>
          </tbody>
        </table>
        <p>Rule of thumb: start with ridge if every feature is plausibly useful, lasso if you believe most features are noise and want a short readable model, elastic net when you want both selection and stability, which is the usual situation with correlated features such as the ones in our houses.</p>
      </>
    ),
    stage: at(6, <GroupMovie />),
    takeaway: 'Ridge for stability, lasso for sparsity, elastic net for sparsity with correlated features.',
  },
  {
    title: 'Interview questions',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is elastic net?</dt><dd>Linear regression with penalty λ(α‖w‖₁ + (1−α)/2‖w‖²₂): lasso when α = 1, ridge when α = 0.</dd></dl>
        <dl className="lsn-qa"><dt>What is the grouping effect?</dt><dd>{`Strongly correlated features receive nearly equal weights and are kept or dropped together. On our pair, lasso kept both in only ${PAIR_BOOT.cnt.lasso.both} of ${PAIR_BOOT.B} resamples, elastic net in ${PAIR_BOOT.cnt.enet.both}.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why can elastic net handle n &lt; p?</dt><dd>The L2 part makes the problem strictly convex, so it is not capped at n non-zero weights like the lasso.</dd></dl>
        <dl className="lsn-qa"><dt>How do you tune it?</dt><dd>Cross-validate λ and α jointly on a grid, with standardised features inside each fold.</dd></dl>
        <dl className="lsn-qa"><dt>Does it need scaling?</dt><dd>Yes, like ridge and lasso.</dd></dl>
        <dl className="lsn-qa"><dt>One thing to watch?</dt><dd>The naive elastic net double-shrinks weights; some libraries rescale by (1 + λ(1−α)) to compensate.</dd></dl>
      </>
    ),
    stage: at(7, <CompareMovie />),
    takeaway: 'Elastic net: tune λ and α together, standardise, use it when features are correlated.',
  },
];

export default function LcElasticNet({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
