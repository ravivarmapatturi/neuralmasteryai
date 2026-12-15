import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { LimeMovie, PermMovie, ShapMovie } from '../three/learn/CsxInterpScenes';
import { ORDERINGS, limeSpread, marginals, permutation, shapley, trueGrad } from '../three/learn/CsxInterpSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const inc = permutation('income'), age = permutation('age'), zip = permutation('zip_code');
const pc = (v: number) => `${(v * 100).toFixed(1)}`;
const sh = shapley();
const m0 = marginals(ORDERINGS[0]), m2 = marginals(ORDERINGS[2]);
const l20 = limeSpread(20), l500 = limeSpread(500);
const g = trueGrad();
const f3 = (v: number) => v.toFixed(3);

const FLOW = ['Global vs local', 'Permutation', 'Shapley', 'Waterfall', 'LIME', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="classical interpretability flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Two questions: global and local',
    body: (
      <>
        <p className="lsn-definition"><b>Interpretability</b> methods explain a model's predictions: <b>permutation importance</b> (shuffle a feature and measure the drop), <b>SHAP</b> (split a prediction into fair per-feature contributions using coalitions), and <b>LIME</b> (fit a simple local model around one prediction).</p>
        <p><b>In plain words:</b> these methods tell you which inputs a model leaned on, both overall and for one single prediction.</p>
        <p>"Which features matter to this model overall?" is a global question. "Why did it give this applicant this score?" is a local one. Built-in tree importance and permutation importance answer the first; SHAP and LIME answer the second.</p>
        <p>Tree importance sums the Gini impurity reduction of every split on a feature, weighted by how many samples reach that split. Root splits see every sample, so their features dominate, and high-cardinality features get extra chances to split: the bias permutation importance fixes.</p>
        <Tex block>{String.raw`\text{Gini}(p) = 1 - \sum_k p_k^2`}</Tex>
      </>
    ),
    stage: at(0, <PermMovie />),
    takeaway: 'Decide whether you are explaining the model or one prediction.',
  },
  {
    title: 'Permutation importance',
    body: (
      <>
        <p>{`Shuffle one column, which breaks its link to the target while leaving everything else intact, and re-score the same model. The toy loan model is ${pc(inc.base)}% accurate on 40 applicants. Shuffling income drops it to ${inc.accs.map(pc).join('%, ')}% over three shuffles: importance ${pc(inc.importance)} points. Age, used only as a tiebreaker, gives ${pc(age.importance)}. zip_code is never used, so every shuffle leaves accuracy at exactly ${pc(zip.accs[0])}%: a real zero.`}</p>
        <Tex block>{String.raw`I_j = \text{acc} - \frac{1}{R}\sum_{r=1}^{R} \text{acc}\big(\text{shuffle}_r(X_{:,j})\big)`}</Tex>
        <p>It is model-agnostic, but correlated features share credit: shuffle one and the other still carries the signal.</p>
      </>
    ),
    stage: at(1, <PermMovie />),
    takeaway: 'Importance is how much the score falls when a feature stops carrying information.',
  },
  {
    title: 'Shapley values: average over every ordering',
    body: (
      <>
        <p>{`Treat features as players and the prediction as the payout. v(S) is the model's output using only the features in S, the rest held at a baseline. A feature's marginal contribution depends on who joined first: with the income×credit interaction, income adds ${f3(m0.income)} when it joins first and ${f3(m2.income)} after credit.`}</p>
        <Tex block>{String.raw`\phi_i = \frac{1}{|N|!} \sum_{\text{orderings}} \big[v(S \cup \{i\}) - v(S)\big]`}</Tex>
        <p>{`Averaging all 3! = 6 orderings gives income ${f3(sh.phi.income)}, credit ${f3(sh.phi.credit)}, debt ${f3(sh.phi.debt)}. The interaction's credit is split fairly between the two features that create it.`}</p>
      </>
    ),
    stage: at(2, <ShapMovie />),
    takeaway: 'No single ordering defines how much a feature mattered; the average does.',
  },
  {
    title: 'The SHAP waterfall',
    body: (
      <>
        <p>{`Start at the baseline ${f3(sh.base)}, add each feature's Shapley value, and land exactly on this applicant's prediction ${f3(sh.pred)}: ${f3(sh.base)} + ${f3(sh.phi.income)} + ${f3(sh.phi.credit)} − ${f3(-sh.phi.debt)} = ${f3(sh.sum)}. That is the efficiency axiom, and the reason SHAP's numbers are trusted.`}</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Efficiency</b>Attributions sum to prediction minus baseline.</li>
          <li style={def('#16a34a')}><b>Symmetry</b>Features that contribute identically get identical values.</li>
          <li style={def('#dc2626')}><b>Cost</b>Exact values need every subset; TreeSHAP is exact and fast for trees, KernelSHAP approximates.</li>
        </ul>
      </>
    ),
    stage: at(3, <ShapMovie />),
    takeaway: 'A waterfall is the Shapley values drawn from baseline to prediction.',
  },
  {
    title: 'LIME: a local line, refit by sampling',
    body: (
      <>
        <p>LIME perturbs the input many times, asks the black box for each prediction, weights each sample by closeness, and fits a weighted linear model. Its coefficients are the explanation.</p>
        <Tex block>{String.raw`(b_0, b_x, b_y) = \arg\min_b \sum_i w_i \big(f(x_i) - b^\top [1, x_i, y_i]\big)^2`}</Tex>
        <p>{`Near a circular boundary, five runs with 20 samples each give income slopes from ${l20.min.toFixed(2)} to ${l20.max.toFixed(2)} (sd ${l20.sd.toFixed(3)}); with 500 samples the sd drops to ${l500.sd.toFixed(3)}. Even stable, the slope (about ${l500.fits[0].bx.toFixed(2)}) is shallower than the true gradient ${g.gx.toFixed(2)}, because the kernel averages over the curve.`}</p>
      </>
    ),
    stage: at(4, <LimeMovie />),
    takeaway: 'LIME is cheap and local but varies by seed; use enough samples and report the spread.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why prefer permutation over built-in tree importance?</dt><dd>Tree importance favours root and high-cardinality splits; permutation measures the actual score loss on held-out data.</dd></dl>
        <dl className="lsn-qa"><dt>A feature the model never uses: permutation importance?</dt><dd>{`Exactly zero: accuracy stays at ${pc(zip.base)}% under every shuffle.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why average over orderings in SHAP?</dt><dd>{`Interactions make contributions order-dependent (income ${f3(m0.income)} vs ${f3(m2.income)}); the average is the unique fair split.`}</dd></dl>
        <dl className="lsn-qa"><dt>SHAP or LIME for a regulator?</dt><dd>SHAP (TreeSHAP for trees): deterministic and additive. LIME changes between runs.</dd></dl>
        <dl className="lsn-qa"><dt>Do correlated features break these methods?</dt><dd>They split or hide credit, and shuffling creates impossible rows; group correlated features or use conditional variants.</dd></dl>
      </>
    ),
    stage: at(5, <ShapMovie />),
    takeaway: 'Global: permutation. Local: SHAP for rigour, LIME for speed.',
  },
];

export default function LcClassicalInterpretability({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
