import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BoMovie, SearchMovie, ShMovie } from '../three/learn/HpoScenes';
import { AVG_RANDOM, best, BO, GRID_BEST, RAND, SH, TRUE_BEST, TRUE_MIN } from '../three/learn/hpoMath';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f3 = (v: number) => v.toFixed(3);
const boHit = BO.findIndex((b) => Math.min(...b.Y) <= TRUE_MIN + 1e-3);

const FLOW = ['The problem', 'Grid vs random', 'Bayesian', 'Hyperband', 'Choosing', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="hyperparameter optimization flow">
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
        <p className="lsn-definition"><b>Hyperparameter optimization</b> searches for the settings that are fixed before training (learning rate, depth, regularization strength) to maximize validation performance, using grid search, random search, Bayesian optimization or early-stopping methods such as Hyperband.</p>
        <p><b>In plain words:</b> settings like the learning rate or tree depth are not learned from the data; you choose them before training. Hyperparameter optimisation is the search for good settings while spending as few training runs as possible.</p>
        <p>Hyperparameters (learning rate, depth, regularization, dropout) are set before training. We want the configuration λ that minimizes validation loss, where every evaluation means a full training run:</p>
        <Tex block>{String.raw`\lambda^\star = \arg\min_{\lambda \in \Lambda} \; \mathcal{L}_{\text{val}}\big(\text{train}(\lambda)\big)`}</Tex>
        <p>The function is expensive, noisy, has no gradient, and mixes continuous, integer and categorical dimensions. Search ranges for scale parameters should be log-uniform.</p>
      </>
    ),
    stage: at(0, <SearchMovie />),
    takeaway: 'Expensive black-box minimization of validation loss.',
  },
  {
    title: 'Grid search vs random search',
    body: (
      <>
        <p>{`Usually only a few hyperparameters matter. A 3 × 3 grid tests only 3 learning rates, so its best loss is ${f3(GRID_BEST)}. Nine random trials test 9 different learning rates and reach ${f3(best(RAND))}. Averaged over 200 random seeds, random search reaches ${f3(AVG_RANDOM)} with the same budget (optimum 0.200).`}</p>
        <p>This is Bergstra and Bengio's argument (2012): random search spends no trials repeating the same value of the important dimension. Grid search is fine only for one or two parameters.</p>
      </>
    ),
    stage: at(1, <SearchMovie />),
    takeaway: 'Random beats grid when few dimensions matter.',
  },
  {
    title: 'Bayesian optimization',
    body: (
      <>
        <p>Fit a cheap surrogate to the trials so far, usually a Gaussian process (or TPE in Optuna/Hyperopt), which gives a mean and uncertainty everywhere. An acquisition function decides the next trial, trading exploitation (low mean) against exploration (high uncertainty):</p>
        <Tex block>{String.raw`\text{EI}(x) = (y^\star - \mu)\,\Phi(z) + \sigma\,\varphi(z), \quad z = \frac{y^\star - \mu}{\sigma}`}</Tex>
        <p>{`On the stage, starting from 3 trials, EI finds the global minimum ${f3(TRUE_MIN)} at trial ${boHit + 3}, then spends trials checking uncertain edges. It shines when each trial costs hours and there are under about 20 dimensions; it is sequential by nature.`}</p>
      </>
    ),
    stage: at(2, <BoMovie />),
    takeaway: 'Surrogate (GP/TPE) + acquisition (EI) picks each next trial.',
  },
  {
    title: 'Successive halving and Hyperband',
    body: (
      <>
        <p>Bad configurations usually look bad early. Successive halving trains many configurations on a small budget, keeps the best 1/η, multiplies the budget by η, and repeats.</p>
        <p>{`With η = 3: 27 configs for 1 epoch, 9 for 3, 3 for 9, 1 for 27: ${SH.epochs} epochs instead of 729 for training all to the end, ${SH.winner === TRUE_BEST.i ? 'and here it keeps the true best configuration' : 'though here it dropped the true best'}. The risk: slow starters get killed early. Hyperband runs several brackets with different starting budgets to hedge this; BOHB and ASHA combine it with Bayesian proposals and asynchronous workers.`}</p>
      </>
    ),
    stage: at(3, <ShMovie />),
    takeaway: 'Kill bad configs early; Hyperband hedges with several brackets.',
  },
  {
    title: 'Choosing a strategy, and overfitting the search',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Cheap trials, many workers</b>Random search or ASHA.</li>
          <li style={def('#ea580c')}><b>Expensive trials, few dimensions</b>Bayesian optimization (Optuna TPE, GP).</li>
          <li style={def('#16a34a')}><b>Deep learning</b>Hyperband/ASHA with early stopping; tune the learning rate first.</li>
        </ul>
        <p>Hundreds of trials on one validation set will overfit it: the winner's score is optimistically biased. Keep a test set untouched by the search, or use nested cross-validation, and prefer simple configurations when scores are within noise.</p>
      </>
    ),
    stage: at(4, <ShMovie />),
    takeaway: 'Match strategy to trial cost; report on data the search never saw.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does random search beat grid search?</dt><dd>With few important dimensions, a grid repeats the same few values of each, while random trials all test different values.</dd></dl>
        <dl className="lsn-qa"><dt>What are the two pieces of Bayesian optimization?</dt><dd>A probabilistic surrogate of the objective (GP or TPE) and an acquisition function such as expected improvement.</dd></dl>
        <dl className="lsn-qa"><dt>How does successive halving save compute?</dt><dd>Evaluates many configs cheaply and only gives larger budgets to the top fraction, assuming early performance predicts final.</dd></dl>
        <dl className="lsn-qa"><dt>What does Hyperband add?</dt><dd>Several halving brackets with different trade-offs between number of configs and starting budget.</dd></dl>
        <dl className="lsn-qa"><dt>How can tuning overfit?</dt><dd>Selecting the best of many trials on one validation set biases its score upward; confirm on a held-out test set or with nested CV.</dd></dl>
      </>
    ),
    stage: at(5, <BoMovie />),
    takeaway: 'Grid vs random, BO, halving, Hyperband, selection bias.',
  },
];

export default function LcHyperparameterOptimization({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
