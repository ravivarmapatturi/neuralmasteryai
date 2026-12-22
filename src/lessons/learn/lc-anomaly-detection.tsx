import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AnomalyStoryMovie, CompareMovie, DensityMovie, EvalMovie, ForestMovie, IsoCutMovie, KnobMovie, LofMovie, MahalMovie, RuleMovie, SvmAeMovie } from '../three/learn/AnomalyStory';
import {
  ALWAYS_NORMAL, AMOUNT_Z_SCORE, AP, AUC, AUTOENC, BUDGET, byBudget, CTX_FOCUS, EVAL_AT, fmtHour, FOCUS_COMPARE, GMMS, GMM_BEST, HOUR_RULE, ISO, ISO_NORMAL_ID, ISO_ODD_ID,
  KIND_N, KNOBS, LOF, LOF_BY_K, LOF_DEMO, MAH, MAH_THR, N, N_ANOM, OCSVM, PREV, RULE, S, TX, type Caught,
} from '../three/learn/anomalyStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['Definition', 'Points', 'Three kinds', 'One feature', 'Mahalanobis', 'Density', 'Isolation cuts', 'Forest score', 'LOF', 'SVM, autoencoder', 'Threshold', 'Imbalance', 'Compare'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Anomaly detection flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const tx = (id: number) => `$${TX[id].amount} at ${fmtHour(TX[id].hour)}`;
/** "3 of 3 global, 3 of 3 contextual, 0 of 6 collective" */
const got = (c: Caught) => `${c.byKind[1]} of ${KIND_N[1]} global, ${c.byKind[2]} of ${KIND_N[2]} contextual and ${c.byKind[3]} of ${KIND_N[3]} collective`;
const at12 = (m: Parameters<typeof byBudget>[0]) => byBudget(m, BUDGET);
const g1 = GMMS[0], g3 = GMMS[2];
const odd = ISO.odd, nrm = ISO.normal;
const dn = LOF_DEMO.dense, sp = LOF_DEMO.sparse;
const k05 = LOF_BY_K[1], k20 = LOF_BY_K[3];
const kn = (c: number) => KNOBS.find((k) => k.c === c)!;
const maxZAmount = Math.max(...AMOUNT_Z_SCORE);

const STEPS: LessonStep[] = [
  {
    title: 'Finding what does not fit',
    body: (
      <>
        <p className="lsn-definition"><b>Anomaly detection</b> finds the rare examples that do not fit the normal pattern. Usually nobody has labelled them: the data is unlabelled, and the odd cases are very few compared with the ordinary ones (very imbalanced). So the model learns what "normal" looks like and gives every example an <b>anomaly score</b>; the higher the score, the more suspicious.</p>
        <p><b>In plain words:</b> a bank sees millions of card payments. Almost all look like the customer's usual life. A few do not, and those few are what we want to look at first.</p>
        <p>{`Our data: ${N} card transactions. For each one we know two numbers, how much was paid and the hour of the day. Behind the scenes we added a few odd payments of different kinds, and we keep a hidden label for each one. The detectors never see those labels; we use them only afterwards to score the detectors.`}</p>
      </>
    ),
    stage: at(0, <AnomalyStoryMovie phase={0} />),
    takeaway: 'Learn what normal looks like, then score how far each example is from it.',
  },
  {
    title: 'Transactions become points',
    body: (
      <>
        <p>{`Every payment becomes one point: the hour of the day goes across (0 to 24) and the amount in dollars goes up. The typical payment is about $${S.ma.toFixed(0)} (with a spread of $${S.sa.toFixed(0)}) around ${fmtHour(S.mh)}.`}</p>
        <p>{`Look at the cloud: it slopes upwards. Payments later in the day are a little bigger (the correlation between hour and amount is ${f2(MAH.corr)}). That detail matters later: a payment can have an ordinary amount and an ordinary hour, yet the pair can still be strange. A few points sit away from the crowd, but it is hard to say by eye how many are truly odd. We need a rule that does it for us.`}</p>
      </>
    ),
    stage: at(1, <AnomalyStoryMovie phase={1} />),
    takeaway: 'Two numbers per payment give a sloping cloud: later hours go with bigger amounts.',
  },
  {
    title: 'Three kinds of odd',
    body: (
      <>
        <p>Now we reveal the hidden labels. "Odd" is not one thing; there are three kinds, and a good detector may catch only some.</p>
        <ul>
          <li><b>Global outlier</b>{`: far from everything else. ${KIND_N[1]} payments of ${TX.filter((t) => t.kind === 1).map((t) => `$${t.amount}`).join(', ')}.`}</li>
          <li><b>Contextual</b>{`: an ordinary amount that is strange for its context. ${KIND_N[2]} payments of about $${f1(TX.filter((t) => t.kind === 2).reduce((a, t) => a + t.amount, 0) / KIND_N[2])} between 2 and 4 in the morning. At noon that would be a normal purchase; at 3 a.m. the usual payment is only about $${f1(FOCUS_COMPARE.expectedAmount)}.`}</li>
          <li><b>Collective</b>{`: a small group where each member looks mild, but the group together is strange. ${KIND_N[3]} payments of $${Math.min(...TX.filter((t) => t.kind === 3).map((t) => t.amount))} to $${Math.max(...TX.filter((t) => t.kind === 3).map((t) => t.amount))} in the late evening, very close to each other.`}</li>
        </ul>
        <p>{`That is ${N_ANOM} odd payments out of ${N}, or ${pct(PREV)}. The other ${N - N_ANOM} are ordinary. We will try one detector after another and count, from these hidden labels, which kinds each one catches.`}</p>
      </>
    ),
    stage: at(2, <AnomalyStoryMovie phase={2} />),
    takeaway: 'Global, contextual and collective anomalies need different eyes.',
  },
  {
    title: 'The simplest rules: z-score and IQR on one feature',
    body: (
      <>
        <p>Start by looking at the amount alone. Two classic rules:</p>
        <ul>
          <li><b>z-score:</b>{` flag a payment more than 3 standard deviations from the mean. Mean $${RULE.mean.toFixed(0)}, spread $${RULE.sd.toFixed(0)}, so the line is at $${RULE.zHi.toFixed(0)}. It flags ${RULE.z.flag.length} payments: ${got(RULE.z)}, with ${RULE.z.fp} false alarm${RULE.z.fp === 1 ? '' : 's'}. The odd payments themselves stretched the spread, which pushed the line up: a cousin of the problem called masking.`}</li>
          <li><b>IQR fences:</b>{` the middle half of the amounts runs from $${RULE.q1.toFixed(0)} to $${RULE.q3.toFixed(0)}, a width of $${RULE.iqr.toFixed(0)}. Flag anything beyond 1.5 widths outside it, above $${RULE.fenceHi.toFixed(0)}. It uses quartiles, which a few outliers hardly move. It flags ${RULE.iqrRes.flag.length}: ${got(RULE.iqrRes)}, with ${RULE.iqrRes.fp} false alarm${RULE.iqrRes.fp === 1 ? '' : 's'}.`}</li>
        </ul>
        <Tex block>{String.raw`z=\frac{x-\mu}{\sigma}\;(\text{flag } |z|>3),\qquad \text{fences: } Q_1-1.5\,\mathrm{IQR},\; Q_3+1.5\,\mathrm{IQR}`}</Tex>
        <p>{`Both miss the contextual payments completely: ${f2(RULE.zScoreOf(CTX_FOCUS.id))} standard deviations from the mean amount is nothing. Checking the hour alone does not help either (z-score on the hour flags ${HOUR_RULE.z.flag.length} payments, the IQR rule on the hour ${HOUR_RULE.iqrRes.flag.length}). The strangeness is in the pair. The biggest z-score anywhere is only ${f2(maxZAmount)}.`}</p>
      </>
    ),
    stage: at(3, <RuleMovie />),
    takeaway: 'One-feature rules catch far-out values and miss anything strange only in combination.',
  },
  {
    title: 'Mahalanobis distance: distance that knows the shape',
    body: (
      <>
        <p>{`Use both features, and measure how far a point is from the centre in units of the data's own shape. Plain Euclidean distance (after scaling both axes) draws a round-ish boundary, but our data is a tilted ellipse. A payment of ${tx(CTX_FOCUS.id)} sits right inside the round boundary, since both numbers are middling. Yet along the tilted cloud the expected amount at that hour is only about $${f1(FOCUS_COMPARE.expectedAmount)}.`}</p>
        <Tex block>{String.raw`d_M(\mathbf{x})=\sqrt{(\mathbf{x}-\boldsymbol\mu)^{\top}\Sigma^{-1}(\mathbf{x}-\boldsymbol\mu)}`}</Tex>
        <p>{`Here μ is the mean and Σ the covariance (the numbers that describe the tilt and spread). With two features, d² follows a known distribution, so a 99% cut-off is d > ${f2(MAH_THR)}. That flags ${MAH.res.flag.length} payments: ${got(MAH.res)}, ${MAH.res.fp} false alarm${MAH.res.fp === 1 ? '' : 's'}. Euclidean distance, flagging the same number of farthest points, catches ${got(MAH.euclidRes)}. The 3 a.m. payment has a Mahalanobis distance of ${f2(FOCUS_COMPARE.mahal)} (rank ${FOCUS_COMPARE.mahalRank}) against a Euclidean distance of ${f2(FOCUS_COMPARE.euclid)} (rank ${FOCUS_COMPARE.euclidRank}).`}</p>
        <p>The price: the mean and covariance are estimated from data that already contains the anomalies, and the model is a single ellipse. Robust estimates help.</p>
      </>
    ),
    stage: at(4, <MahalMovie />),
    takeaway: 'Mahalanobis distance follows the tilt of the data and exposes the payment that is odd only for its hour.',
  },
  {
    title: 'A density model: how likely is this payment?',
    body: (
      <>
        <p>{`Mahalanobis assumes one ellipse. A Gaussian mixture (the model from the clustering lessons) allows several bells and gives every point a density: how probable the model says it is. Flag a payment when its log density is below a threshold.`}</p>
        <p>{`With one Gaussian, log density is just a constant minus d²/2, so it ranks the payments exactly like Mahalanobis distance. With 2 or 3 bells the shape can bend. Choosing the number of bells by BIC (lower is better: ${GMMS.map((g) => `${g.k} → ${f1(g.bic)}`).join(', ')}) picks ${GMM_BEST.k}. Setting the threshold so that the lowest ${pct(0.06)} are flagged (log density below ${f2(GMM_BEST.thr)}), the ${GMM_BEST.k}-component model catches ${got(GMM_BEST.res)} with ${GMM_BEST.res.fp} false alarm${GMM_BEST.res.fp === 1 ? '' : 's'}.`}</p>
        <p>{`More freedom is not free: with 1 bell the same threshold catches ${got(g1.res)} (${g1.res.fp} false alarms); with 3 bells ${got(g3.res)}. A flexible model can spend a bell on a few odd points and then call them normal. Fit on data you trust to be mostly clean, and check the result.`}</p>
      </>
    ),
    stage: at(5, <DensityMovie />),
    takeaway: 'Low probability under the fitted density means anomaly; too flexible a model can learn the anomalies.',
  },
  {
    title: 'Isolation Forest: odd points are easy to cut off',
    body: (
      <>
        <p>A completely different idea: do not model normal, just try to isolate each point. Take a random sample, pick a random feature (hour or amount), pick a random value between its smallest and largest, and cut. Keep cutting inside the piece that holds your point until it is alone. An odd point out on its own is separated quickly; a point in a crowd needs many cuts.</p>
        <p>{`One tree, sample of ${ISO.psi} payments. Following ${tx(ISO_ODD_ID)}: alone after ${odd.cuts.length} cuts${odd.leafSize > 1 ? ` (path length ${f2(odd.h)})` : ''}. Following an ordinary ${tx(ISO_NORMAL_ID)}: after ${nrm.cuts.length} cuts, the tree stops at depth ${nrm.depth} (a limit of ${ISO.limit}, about log₂ of the sample) with ${nrm.leafSize} payments still together. For unfinished pieces we add c(${nrm.leafSize}) = ${f2(nrm.h - nrm.depth)}, the number of extra cuts an average point would still need. Path length ${f2(nrm.h)}.`}</p>
        <p>Pick either payment on the stage to watch the cuts one at a time. A single tree is luck, so the next step uses many.</p>
      </>
    ),
    stage: at(6, <IsoCutMovie />),
    takeaway: 'Few random cuts to isolate a point means it is unusual.',
  },
  {
    title: 'From many trees to a score',
    body: (
      <>
        <p>{`Build ${ISO.nTrees} trees from different random samples and average the path length h of each payment. The odd payment averages ${f2(ISO.avgH[ISO_ODD_ID])} cuts, the ordinary one ${f2(ISO.avgH[ISO_NORMAL_ID])}. The histogram on the stage shows that the gap is not luck: it holds tree after tree.`}</p>
        <p>The average path length is turned into a score between 0 and 1:</p>
        <Tex block>{String.raw`s(x)=2^{-\,E[h(x)]/c(\psi)},\qquad c(\psi)=2\,(\ln(\psi-1)+0.5772)-\frac{2(\psi-1)}{\psi}`}</Tex>
        <p>{`Here c(ψ) = ${f2(ISO.cPsi)} for ψ = ${ISO.psi} is the average path length of a random point, so a payment with an average path scores near 0.5, and a payment isolated much faster scores higher. The odd payment scores ${ISO.score[ISO_ODD_ID].toFixed(3)}, the ordinary one ${ISO.score[ISO_NORMAL_ID].toFixed(3)}. Averaged by kind: ordinary ${f2(ISO.scoreByKind[0])}, global ${f2(ISO.scoreByKind[1])}, contextual ${f2(ISO.scoreByKind[2])}, collective ${f2(ISO.scoreByKind[3])}.`}</p>
        <p>{`Flagging the top ${BUDGET} scores catches ${got(ISO.res)} with ${ISO.res.fp} false alarm${ISO.res.fp === 1 ? '' : 's'}. It needs no distances and no assumption about the shape, and it is fast on big data.`}</p>
      </>
    ),
    stage: at(7, <ForestMovie />),
    takeaway: 'Average path length over many random trees, turned into a score near 1 for anomalies.',
  },
  {
    title: 'Local Outlier Factor: unusual compared with the neighbours',
    body: (
      <>
        <p>{`What counts as far depends on the neighbourhood. A point in a sparse area is normal at a distance that would be suspicious in a crowd. LOF compares each point's density with the density around its ${LOF.k} nearest neighbours:`}</p>
        <ol className="lsn-steps">
          <li><b>k-distance:</b> the distance to the point's k-th nearest neighbour.</li>
          <li><b>Reachability distance</b> from a point to a neighbour: the larger of their distance and the neighbour's own k-distance.</li>
          <li><b>Local density:</b> one divided by the mean reachability distance to the neighbours.</li>
          <li><b>LOF:</b> the neighbours' mean density divided by the point's own density. About 1 means "as dense as my neighbours"; well above 1 means "much sparser than the area I live in".</li>
        </ol>
        <Tex block>{String.raw`\mathrm{LOF}(p)=\frac{\tfrac1k\sum_{o\in N_k(p)}\mathrm{lrd}(o)}{\mathrm{lrd}(p)},\qquad \mathrm{lrd}(p)=\frac{1}{\tfrac1k\sum_{o\in N_k(p)}\max\{d_k(o),\,d(p,o)\}}`}</Tex>
        <p>{`Two payments with a similar k-distance (${f2(dn.kdist)} and ${f2(sp.kdist)}): the first, ${tx(dn.id)}, has mean reachability ${f2(dn.meanReach)}, density ${f2(dn.lrd)}, while its neighbours average ${f2(dn.nbLrd)}, so LOF = ${f2(dn.lof)}. The second, ${tx(sp.id)}, has density ${f2(sp.lrd)} against ${f2(sp.nbLrd)}, LOF = ${f2(sp.lof)}.`}</p>
        <p>{`The choice of k matters. Flagging the top ${BUDGET} with k = 5 gives average precision ${f2(k05.ap)}; with k = ${LOF.k}, ${f2(AP.lof)}; with k = ${k20.k}, ${f2(k20.ap)} (${got(k20.res)}). A tight group of ${KIND_N[3]} odd payments looks like a normal neighbourhood to LOF when k is smaller than the group; k must be bigger than the biggest collective anomaly you want to catch.`}</p>
      </>
    ),
    stage: at(8, <LofMovie />),
    takeaway: 'LOF asks whether a point is sparser than its own neighbours; k must exceed the size of any odd group.',
  },
  {
    title: 'One-class SVM and the autoencoder',
    body: (
      <>
        <p><b>One-class SVM.</b>{` Learn a smooth boundary around the normal data in a kernel space and flag whatever falls outside. The knob ν is an upper limit on the share of training points allowed outside (we use ν = ${OCSVM.nu}), and γ sets how wiggly the boundary is (γ = ${OCSVM.gamma}). We solved it with a real SMO solver: ${OCSVM.nSv} support points, ${OCSVM.iters} steps. Flagged: ${OCSVM.res.flag.length} payments, ${got(OCSVM.res)}, ${OCSVM.res.fp} false alarms; average precision only ${f2(AP.ocsvm)}. It is sensitive to γ and ν and to feature scaling, and needs tuning.`}</p>
        <p><b>Autoencoder.</b>{` Train a model to squeeze each example into a few numbers and rebuild it. Normal data rebuilds well; odd data does not, so the reconstruction error is the anomaly score. The smallest version, a linear autoencoder with one hidden number, is exactly PCA: the data is projected onto its main direction (${pct(AUTOENC.explained)} of the spread) and rebuilt. Average error: ordinary ${f2(AUTOENC.errByKind[0])}, global ${f2(AUTOENC.errByKind[1])}, contextual ${f2(AUTOENC.errByKind[2])}, collective ${f2(AUTOENC.errByKind[3])}. Top ${BUDGET}: ${got(AUTOENC.res)}.`}</p>
        <p>{`The collective cluster lies close to the main line, so it rebuilds almost perfectly and slips through. A deep autoencoder is more flexible but has the same blind spot for anything the model can reproduce.`}</p>
      </>
    ),
    stage: at(9, <SvmAeMovie />),
    takeaway: 'Boundary around normal (one-class SVM), or error when rebuilding (autoencoder); both need tuning.',
  },
  {
    title: 'The threshold: how many alerts?',
    body: (
      <>
        <p>{`A score is not a decision. Somewhere we must say "flag everything above this". Many libraries call the knob contamination: the share of payments you expect to be odd. Raising it flags more.`}</p>
        <p>{`Use Isolation Forest scores and click through the settings on the stage. At 2% only ${kn(0.02).m} payments are flagged: precision ${pct(kn(0.02).precision)}, but recall ${pct(kn(0.02).recall)}, because ${kn(0.02).fn} odd payments are missed. At 6% (${kn(0.06).m} alerts) precision is ${pct(kn(0.06).precision)} and recall ${pct(kn(0.06).recall)}, F1 ${f2(kn(0.06).f1)}. At 12% we catch ${kn(0.12).tp} but ${kn(0.12).fp} alerts are false: precision ${pct(kn(0.12).precision)}. At 20%, precision is ${pct(kn(0.2).precision)}.`}</p>
        <Tex block>{String.raw`\text{precision}=\frac{TP}{TP+FP},\qquad \text{recall}=\frac{TP}{TP+FN},\qquad F_1=\frac{2PR}{P+R}`}</Tex>
        <p>In real life you do not know the right contamination; here we read it from the hidden labels. Pick the threshold from the cost: how many alerts can a team review per day, and what does a missed case cost against a false alarm.</p>
      </>
    ),
    stage: at(10, <KnobMovie />),
    takeaway: 'Contamination trades precision against recall; set it from review capacity and the cost of a miss.',
  },
  {
    title: 'Evaluating under imbalance',
    body: (
      <>
        <p>{`Accuracy is a trap when anomalies are rare. A "detector" that never flags anything is ${pct(ALWAYS_NORMAL.accuracy)} accurate (${N - N_ANOM} of ${N} right) and catches nothing. Isolation Forest at the 6% setting has accuracy ${pct(EVAL_AT.accuracy)}, only ${Math.round((EVAL_AT.accuracy - ALWAYS_NORMAL.accuracy) * 100)} points more, while recall goes from 0% to ${pct(EVAL_AT.recall)}. Look at precision and recall instead.`}</p>
        <p>{`To judge a score without picking a threshold, sweep the threshold and draw precision against recall: the precision–recall curve. Its area, the average precision (PR-AUC), is high only if the true anomalies are near the top of the ranking. Random guessing scores the share of anomalies, ${f2(PREV)}. Here: Isolation Forest ${f2(AP.iforest)}, Mahalanobis ${f2(AP.mahal)}, LOF ${f2(AP.lof)}, z-score ${f2(AP.z)}, one-class SVM ${f2(AP.ocsvm)}.`}</p>
        <p>{`The ROC curve's area is more flattering: ${AUC.ocsvm.toFixed(2)} for the one-class SVM even though its precision–recall area is just ${f2(AP.ocsvm)}. With many normal points a small false-positive rate is still many false alarms, which PR shows and ROC hides.`}</p>
      </>
    ),
    stage: at(11, <EvalMovie />),
    takeaway: 'Never trust accuracy on rare events: use precision, recall and PR-AUC.',
  },
  {
    title: 'Which method for which anomaly, and a workflow',
    body: (
      <>
        <p>{`Alert budget: the top ${BUDGET} payments of each detector, scored with the hidden labels. Switch the budget on the stage.`}</p>
        <ul>
          <li><b>z-score / IQR (amount):</b>{` ${got(at12('z'))} / ${got(at12('iqr'))}. Fast, explainable, one feature only.`}</li>
          <li><b>Mahalanobis:</b>{` ${got(at12('mahal'))}. Sees the tilt, but one ellipse and sensitive to the anomalies in the fit.`}</li>
          <li><b>Gaussian mixture:</b>{` ${got(at12('gmm'))}. A density; may adapt to the anomalies.`}</li>
          <li><b>Isolation Forest:</b>{` ${got(at12('iforest'))}. Fast, no shape assumption.`}</li>
          <li><b>LOF:</b>{` ${got(at12('lof'))}. Local; depends on k.`}</li>
          <li><b>One-class SVM / autoencoder:</b>{` ${got(at12('ocsvm'))} / ${got(at12('ae'))}. Flexible, need tuning.`}</li>
        </ul>
        <p><b>A workflow that works:</b> scale the features; start with a simple rule and Isolation Forest as baselines; add a local method if normal regions differ in density; set the alert budget from review capacity; label what the reviewers find and measure precision at the top; and retrain as normal behaviour drifts. With enough labelled fraud, a supervised classifier will usually beat all of these, and anomaly scores make a good extra feature for it.</p>
        <dl className="lsn-qa"><dt>What are the types of anomalies?</dt><dd>Global (far from everything), contextual (normal value, wrong context such as the hour) and collective (a group that is odd together).</dd></dl>
        <dl className="lsn-qa"><dt>Why does a z-score rule miss anomalies?</dt><dd>It looks at one feature at a time, and the anomalies inflate the standard deviation it uses. Points odd only in combination pass.</dd></dl>
        <dl className="lsn-qa"><dt>How does Isolation Forest work?</dt><dd>Random trees cut the space with random features and values; the average number of cuts to isolate a point becomes the score, with fewer cuts meaning more anomalous.</dd></dl>
        <dl className="lsn-qa"><dt>When is LOF better than a global distance?</dt><dd>When dense and sparse regions both hold normal points: LOF compares with the local neighbours, but k must exceed the size of any odd group.</dd></dl>
        <dl className="lsn-qa"><dt>How do you evaluate with 1% anomalies?</dt><dd>Not with accuracy. Use precision and recall at a chosen alert budget and the PR curve; ROC-AUC can look good while many alerts are false.</dd></dl>
        <dl className="lsn-qa"><dt>How do you set the threshold?</dt><dd>From review capacity and cost: the number of alerts the team can handle, and the price of a missed case against a false alarm.</dd></dl>
      </>
    ),
    stage: at(12, <CompareMovie />),
    takeaway: 'Each detector sees different anomalies; pick by anomaly type, and judge by precision and recall at your alert budget.',
  },
];

export default function LcAnomalyDetection({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
