import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  HpoBoMovie, HpoBudgetMovie, HpoCompareMovie, HpoGridMovie, HpoHalvingMovie, HpoLeakMovie, HpoRandomMovie, HpoSpaceMovie, HpoStoryMovie, HpoWhyRandomMovie,
} from '../three/learn/HpoStory';
import {
  AT_BUDGET, BO1, BO_BUDGET, BO_RUNS, DEFAULT, GRIDS, HB, IMPORTANCE, LEAK, MANUAL, MANUAL_B, NEAR_PEAK, NEAR_PEAK_SHARE, NESTED, N_CELLS, N_TEST, N_TRAIN, N_VAL, PEAK, PEAK_TEST,
  PROJECTION, RAND_CURVE, RAND_ONE, RAND_RUNS, SETTINGS, SH_MANY, SH_ONE, SPACE, THRESH, TO_THRESH, WORST, cOf, fmtKnob, gOf,
} from '../three/learn/hpoStoryData';

const pct = (v: number) => `${(v * 100).toFixed(1)}%`, pc0 = (v: number) => `${Math.round(v * 100)}%`, f1 = (v: number) => v.toFixed(1);
const FLOW = ['Definition', 'Three settings', 'The landscape', 'By hand', 'Grid search', 'Random search', 'Why random', 'Bayesian', 'Compared', 'Early stopping', 'Leakage', 'Search space', 'Recipe'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Hyperparameter optimization flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const [stiff, balanced, flexible] = SETTINGS;
const [g3, g5, g7] = GRIDS;
const axisName = IMPORTANCE.axis === 'gamma' ? 'γ' : 'C';
const otherName = IMPORTANCE.axis === 'gamma' ? 'C' : 'γ';
const soft = (k: number) => `C = ${fmtKnob(cOf(MANUAL.steps[k].ic))}, γ = ${fmtKnob(gOf(MANUAL.steps[k].ig))}`;
const bo9 = AT_BUDGET(9), bo5 = AT_BUDGET(5);
const lk = (m: number) => LEAK.rows.find((r) => r.m === m)!;
const nestedFolds = new Set(NESTED.outer.map((o) => `${o.cfg.ic},${o.cfg.ig}`)).size;

const STEPS: LessonStep[] = [
  {
    title: 'What a hyperparameter is',
    body: (
      <>
        <p className="lsn-definition"><b>Hyperparameter optimization</b> is the search for the settings that are fixed <i>before</i> training (such as C and γ of an RBF SVM, a learning rate, or a tree depth), judged by a score on validation data and never on the test set.</p>
        <p><b>In plain words:</b> training finds the model's parameters from the data. Hyperparameters are the dials you set before that happens, and the data cannot tell you how to turn them except by trying.</p>
        <p>{`Our running example is a small two-class problem (two interleaved half-moons) with ${N_TRAIN} training points. The model is an RBF kernel classifier, which has the same two dials as an RBF support vector machine (it is fitted in one step instead of by quadratic programming, so we can train hundreds of them). C says how hard the model tries to fit every training point; γ says how local each point's influence is, so a large γ gives wiggly boundaries. The weights it learns are one number per training point; C and γ we must choose ourselves.`}</p>
        <p>{`We keep three separate sets: ${N_TRAIN} points to train on, ${N_VAL} to compare settings (validation), and ${N_TEST} more that stay untouched until the very end (test). Every number in this lesson is computed from this one setup. Picking the default C = 1, γ = 1 scores ${pct(DEFAULT.score)} on validation. Can we do better, and how cheaply?`}</p>
      </>
    ),
    stage: at(0, <HpoStoryMovie phase={0} />),
    takeaway: 'Hyperparameters are chosen before training and judged on validation data.',
  },
  {
    title: 'Same model, three settings',
    body: (
      <>
        <p>Before searching, see why the dials matter. The same model on the same {N_TRAIN} points, with three settings:</p>
        <ul>
          <li>{`Too stiff (C = ${fmtKnob(stiff.C)}, γ = ${fmtKnob(stiff.gamma)}): each point's reach is so wide that the boundary is almost a straight line. It cannot bend around the moons: ${pct(stiff.train)} on the training set and ${pct(stiff.val)} on validation. This is underfitting.`}</li>
          <li>{`Balanced (C = ${fmtKnob(balanced.C)}, γ = ${fmtKnob(balanced.gamma)}): a smooth curve between the moons. ${pct(balanced.train)} on training, ${pct(balanced.val)} on validation.`}</li>
          <li>{`Too flexible (C = ${fmtKnob(flexible.C)}, γ = ${fmtKnob(flexible.gamma)}): tiny islands around single points, every training point right (${pct(flexible.train)}) and ${pct(flexible.val)} on validation. This is overfitting; it is the gap between training and validation scores that gives it away.`}</li>
        </ul>
        <p>Training accuracy alone would have picked the too-flexible model. That is why settings are compared on validation data the model never trained on.</p>
      </>
    ),
    stage: at(1, <HpoStoryMovie phase={1} />),
    takeaway: 'Stiff underfits, flexible overfits; the validation score tells them apart.',
  },
  {
    title: 'The validation score is a landscape',
    body: (
      <>
        <p>{`Treat the two dials as map coordinates. We use a log scale for both, because C and γ matter by factors of ten, not by steps of one: C runs from ${fmtKnob(cOf(0))} to ${fmtKnob(cOf(20))} and γ from ${fmtKnob(gOf(0))} to ${fmtKnob(gOf(20))}, in 21 steps each. That is ${N_CELLS} cells. We trained a model for every cell once and recorded its validation accuracy.`}</p>
        <p>{`Plotted as height, the scores form a surface. It rises from a floor of ${pct(WORST)} (chance level, a model that can only guess one class) up to a plateau at ${pct(PEAK.score)}. The best cell (orange, C = ${fmtKnob(cOf(PEAK.ic))}, γ = ${fmtKnob(gOf(PEAK.ig))}) sits in the middle of a broad ridge: ${NEAR_PEAK} cells, ${pc0(NEAR_PEAK_SHARE)} of the map, are within two points of it. The default (black) already sits at ${pct(DEFAULT.score)}.`}</p>
        <p>{`Hyperparameter optimization is a search on this surface, with one rule: you cannot see it. Each look at a cell means a full training run, and with a real model that costs minutes or hours. We only get to reveal it point by point. Here, to compare strategies fairly, every search below reads from the same ${N_CELLS} precomputed scores.`}</p>
        <Tex block>{String.raw`\lambda^\star = \arg\max_{\lambda \in \Lambda}\; \text{score}_{\text{val}}\big(\text{train}(\lambda)\big),\qquad \lambda = (C,\gamma)`}</Tex>
      </>
    ),
    stage: at(2, <HpoStoryMovie phase={2} />),
    takeaway: 'Each setting is a point on a surface you can only sample, one costly look at a time.',
  },
  {
    title: 'Tuning by hand, one knob at a time',
    body: (
      <>
        <p>{`The way most people start: keep one dial fixed, sweep the other, keep the best value, then swap roles. From the default (${soft(0)}, ${pct(MANUAL.steps[0].score)}) we sweep C across its whole range and find ${soft(1)} scores ${pct(MANUAL.steps[1].score)}. Then we sweep γ with that C held fixed and the score ${MANUAL.steps[2].score > MANUAL.steps[1].score ? 'rises again' : 'does not improve'}; one more sweep of C changes nothing, so we stop. That is ${MANUAL.tried} training runs and a final score of ${pct(MANUAL.final.score)}, ${MANUAL.gap < 1e-9 ? 'which matches the best cell on the whole map' : `against ${pct(PEAK.score)} for the best cell`}.`}</p>
        <p>{`A different starting guess (C = ${fmtKnob(cOf(MANUAL_B.steps[0].ic))}, γ = ${fmtKnob(gOf(MANUAL_B.steps[0].ig))}, ${pct(MANUAL_B.steps[0].score)}) needs ${MANUAL_B.tried} runs to reach ${pct(MANUAL_B.final.score)}. The method only ever moves along a row or a column, so on a surface with a diagonal ridge (a good γ depends on C) it can stall on the side of the hill. It works acceptably for two dials. For ten dials it needs ten sweeps per round and a lot of patience, and every sweep is a guess about where to look.`}</p>
      </>
    ),
    stage: at(3, <HpoStoryMovie phase={3} />),
    takeaway: 'One knob at a time works for two dials, moves along straight lines only, and costs many runs.',
  },
  {
    title: 'Grid search',
    body: (
      <>
        <p>{`Grid search takes the manual idea and makes it systematic: choose a few values for each dial and train every combination. With ${g3.k} values per dial that is ${g3.trials} runs, and the best cell found scores ${pct(g3.best.score)}. A ${g5.k} × ${g5.k} grid (${g5.trials} runs) reaches ${pct(g5.best.score)}, and ${g7.k} × ${g7.k} (${g7.trials} runs) reaches ${pct(g7.best.score)}${g7.best.score === g5.best.score ? ', no better than the coarser grid' : ''}.`}</p>
        <p>{`The cost is the problem. Trials grow as (values per dial) raised to the number of dials: a 5-value grid over 2 dials is 25 runs, over 4 dials it is ${5 ** 4}, over 6 dials ${5 ** 6}. And the grid decides where to look before seeing a single result: if the best region falls between two grid lines, it is missed. Switch the grid size to watch the points land.`}</p>
      </>
    ),
    stage: at(4, <HpoGridMovie />),
    takeaway: 'A grid is simple and parallel, but its cost explodes with the number of dials.',
  },
  {
    title: 'Random search',
    body: (
      <>
        <p>{`Random search spends the same budget differently: each trial draws a fresh value for every dial. One draw of 9 trials found ${pct(RAND_ONE.nine.score)}; 25 trials found ${pct(RAND_ONE.twentyFive.score)}; ${RAND_CURVE.length} trials found ${pct(RAND_ONE.forty.score)}. That is one lucky or unlucky run, so we also repeated it ${RAND_RUNS} times with different seeds. The average best score after 9 trials is ${pct(RAND_CURVE[8].mean)}, after 25 trials ${pct(RAND_CURVE[24].mean)}.`}</p>
        <p>{`Compare with grid search at 9 trials, a 3 × 3 grid: ${pct(g3.best.score)}. For this particular landscape the two are close, because the ridge is wide. The next step explains why random search is the better default as soon as there are more dials, and why.`}</p>
      </>
    ),
    stage: at(5, <HpoRandomMovie />),
    takeaway: 'Random search draws every dial fresh on every trial and needs no grid.',
  },
  {
    title: 'Why random search finds good regions faster',
    body: (
      <>
        <p>{`Usually one dial matters more than the others. Here it is ${axisName}: averaged over the other dial, the validation score swings by a standard deviation of ${IMPORTANCE.axis === 'gamma' ? pct(IMPORTANCE.sdG) : pct(IMPORTANCE.sdC)} across ${axisName} but only ${IMPORTANCE.axis === 'gamma' ? pct(IMPORTANCE.sdC) : pct(IMPORTANCE.sdG)} across ${otherName}, about ${f1(IMPORTANCE.ratio)} times as much in variance.`}</p>
        <p>{`Now slide every trial sideways onto the ${axisName} axis. The ${PROJECTION.grid.trials} grid trials only ever test ${PROJECTION.gridDistinct} different values of ${axisName}, because the grid repeats each value ${PROJECTION.grid.k} times, once per value of the other dial. The ${PROJECTION.rand.length} random trials test ${PROJECTION.randDistinct} different values. Same cost, more information about the dial that matters. With 10 dials and 2 of them important, a grid's 3 values per dial gives only 3 looks at each important dial no matter how many trials it spends.`}</p>
        <p>{`The second view shows the average best-so-far score of random search over ${RAND_RUNS} runs, with the 10th and 90th percentile around it. Random search climbs fast at first (${pct(RAND_CURVE[0].mean)} after 1 trial, ${pct(RAND_CURVE[4].mean)} after 5) then flattens near the ceiling.`}</p>
      </>
    ),
    stage: at(6, <HpoWhyRandomMovie />),
    takeaway: 'Random trials give more distinct values of the knob that matters than a grid does.',
  },
  {
    title: 'Bayesian optimization',
    body: (
      <>
        <p>Random search ignores what it has already seen. Bayesian optimization uses it. After every trial it fits a cheap statistical model of the score surface, a <b>Gaussian process</b>, which gives for every untried setting a best guess (the mean) and an honest uncertainty (the band). Then an <b>acquisition function</b> picks the next trial. A popular one is expected improvement:</p>
        <Tex block>{String.raw`\text{EI}(x) = (\mu(x) - y^\star)\,\Phi(z) + \sigma(x)\,\varphi(z),\qquad z = \frac{\mu(x) - y^\star}{\sigma(x)}`}</Tex>
        <p>{`Here y* is the best score so far, μ and σ are the model's mean and uncertainty at x, and Φ and φ are the normal distribution's cumulative and density functions. EI is large where the mean is high (exploit) or where the uncertainty is large (explore). The stage shows a one-dimensional slice (C fixed, γ varying; the grey line is the truth the search cannot see). It starts with 3 trials at ${pct(BO1.iters[0].best)}, then repeatedly picks the highest EI. It reaches the slice's best, ${pct(BO1.sliceBest)}, with ${3 + BO1.foundAt} trials, after the model had seen the shape of the slice, and then keeps testing uncertain corners.`}</p>
        <p>Bayesian optimization pays for itself when each trial is slow and there are few dials (up to roughly twenty). It is sequential by nature, since each choice needs the previous result, and the model itself costs time as trials accumulate.</p>
      </>
    ),
    stage: at(7, <HpoBoMovie />),
    takeaway: 'A model of the score plus expected improvement chooses each next trial.',
  },
  {
    title: 'Grid, random and Bayesian compared',
    body: (
      <>
        <p>{`Putting all three on the same ${N_CELLS}-cell landscape (random averaged over ${RAND_RUNS} runs, Bayesian over ${BO_RUNS} runs of up to ${BO_BUDGET} trials): after 5 trials random search averages ${pct(bo5.random)} and Bayesian optimization ${pct(bo5.bo)}; after 9 trials random ${pct(bo9.random)}, Bayesian ${pct(bo9.bo)}, and a 3 × 3 grid ${pct(bo9.grid)}. The ceiling is ${pct(PEAK.score)}.`}</p>
        <p>{`To get within two points of the ceiling (${pct(THRESH)} or better), the grid needed ${TO_THRESH.grid} trials, random search a median of ${TO_THRESH.randomMedian} and Bayesian optimization a median of ${TO_THRESH.boMedian}. That is the honest lesson of this landscape: it is forgiving, with ${pc0(NEAR_PEAK_SHARE)} of all cells near the top, so any method gets close fast. The differences become decisive when good settings are rare (a narrow ridge), when there are many dials, or when one trial takes hours so that 10 trials versus 30 is the difference between a day and a week.`}</p>
      </>
    ),
    stage: at(8, <HpoCompareMovie />),
    takeaway: 'On an easy surface all three get close; the gap opens when trials are scarce and good regions are small.',
  },
  {
    title: 'Stopping bad trials early',
    body: (
      <>
        <p>{`A different saving: do not train every candidate to the end. Bad settings usually look bad early. Successive halving (η = 3) starts ${SH_ONE.rungs[0].n} random configurations on a tiny budget (here, training on ${SH_ONE.rungs[0].budget} points), keeps the best third, retrains those ${SH_ONE.rungs[1].n} on 3 times as much data (${SH_ONE.rungs[1].budget} points), keeps the best third again, and gives the last ${SH_ONE.rungs[2].n} the full ${SH_ONE.rungs[2].budget} points. Every rung costs the same (${SH_ONE.rungs[0].n} × ${SH_ONE.rungs[0].budget} = ${SH_ONE.rungs[0].n * SH_ONE.rungs[0].budget} units), so the total is ${SH_ONE.cost} units instead of ${SH_ONE.fullCost} for training all 27 in full, about ${f1(SH_ONE.speedup)} times cheaper. This run picked a configuration scoring ${pct(SH_ONE.winnerScore)}; the best of the 27 trained in full scores ${pct(SH_ONE.fullBest)}.`}</p>
        <p>{`Over ${SH_MANY.runs} repeated runs the winner was within two points of the best of its 27 in ${pc0(SH_MANY.within2)} of runs and was exactly the best in ${pc0(SH_MANY.exact)}. The risk is a slow starter that looks poor at a small budget and is dropped. Hyperband hedges by running several brackets: one with many configurations at a tiny budget, one with fewer at a larger budget, one with a few at the full budget. Here its ${HB.brackets.length} brackets cost ${HB.totalCost} units in total (against ${HB.fullCost} for training all their configurations in full), and the best bracket winner scored ${pct(HB.best.winner.score)}. Methods such as ASHA (asynchronous halving) and BOHB (halving combined with a Bayesian proposer) build on the same idea. It fits any model with a natural budget: epochs, trees, data size.`}</p>
      </>
    ),
    stage: at(9, <HpoHalvingMovie />),
    takeaway: 'Give many configs a small budget, promote only the best third, repeat.',
  },
  {
    title: 'Why the winner looks better than it is',
    body: (
      <>
        <p>{`Every search so far ranks settings by the same ${N_VAL} validation points. The more settings you try, the more likely one of them is simply lucky on that sample. Averaged over ${lk(1).runs} random searches: the best of 1 setting scores ${pct(lk(1).val)} on validation and ${pct(lk(1).test)} on fresh data (a gap of ${(lk(1).gap * 100).toFixed(1)} points); the best of 8 scores ${pct(lk(8).val)} against ${pct(lk(8).test)} (${(lk(8).gap * 100).toFixed(1)}); the best of all ${lk(441).m} cells scores ${pct(lk(441).val)} against ${pct(lk(441).test)} (${(lk(441).gap * 100).toFixed(1)}). The validation score of the winner is an optimistic estimate, and the optimism grows with the number of trials.`}</p>
        <p>{`The worst version is tuning on the test set itself. Choosing the best cell by test score reports ${pct(LEAK.tunedOnTest.reported)}; the same setting on ${N_TEST} brand-new points scores ${pct(LEAK.tunedOnTest.fresh)}. Our real pick, chosen on validation only, scored ${pct(LEAK.pick.val)} on validation, ${pct(PEAK_TEST)} on the untouched test set, and ${pct(LEAK.pick.fresh)} on a second fresh set: the test set gave an honest number because it played no part in the choice.`}</p>
        <p>When data is scarce, use <b>nested cross-validation</b>{`: an outer loop holds one fold out, an inner loop tunes on the rest only, and the tuned model is scored on the held-out fold. On ${NESTED.n} points (${NESTED.configs} configurations, ${NESTED.fits} fits) the plain best cross-validation score is ${pct(NESTED.plainScore)}, while the nested estimate is ${pct(NESTED.nestedScore)}, ${(NESTED.optimism * 100).toFixed(1)} points lower. The five outer folds even picked ${nestedFolds} different settings, which is itself information: the choice is not very stable.`}</p>
      </>
    ),
    stage: at(10, <HpoLeakMovie />),
    takeaway: 'Best-of-many validation scores are optimistic; report on data the search never saw, or use nested CV.',
  },
  {
    title: 'Choosing the search space',
    body: (
      <>
        <p>{`Where you search matters as much as how. Scale dials (C, γ, learning rate, weight decay) act by factors, so sample them on a log scale. Suppose C may range from ${fmtKnob(SPACE.lo)} to ${fmtKnob(SPACE.hi)} and you draw uniformly. Then ${pc0(SPACE.lin[4])} of the draws land in the top decade (10 to 100), and the three decades below 1 together get ${pc0(SPACE.lin[0] + SPACE.lin[1] + SPACE.lin[2])}. Drawing uniformly in log C gives every decade about ${pc0(SPACE.log[0])}.`}</p>
        <p>{`On this landscape the good region happens to reach the top of the C range, so the linear draw is not hurt much: 20 random trials average ${pct(SPACE.bestLin)} with linear C and ${pct(SPACE.bestLog)} with log C. Had the good value been C = 0.01, the linear draw would almost never have visited it. Some rules of thumb: use a log scale for anything positive that spans orders of magnitude; use a plain scale for dials like dropout (0 to 0.5) or an integer depth; use categories for choices such as a kernel type. Make the range wide on the first pass, then if the best values sit on an edge of your range, extend it.`}</p>
      </>
    ),
    stage: at(11, <HpoSpaceMovie />),
    takeaway: 'Sample scale dials in log space, and move the range if the best value sits on its edge.',
  },
  {
    title: 'A practical recipe, and interview questions',
    body: (
      <>
        <p>{`A workable recipe: (1) fix a metric and a validation scheme first, and keep a test set locked away; (2) start from library defaults and a quick learning curve, to see whether the model under- or over-fits; (3) define a sensible search space (log scale for scale dials); (4) run random search for 20 to 60 trials, which is a strong baseline, or Bayesian optimization (Optuna, Hyperopt, scikit-optimize and similar tools) when each trial is expensive; (5) add early stopping or halving (Hyperband, ASHA) when a model has a natural budget such as epochs; (6) look at the results: which dial mattered, where the best values sit, and shrink or shift the space for a second round; (7) refit the final choice on train plus validation data and score it once on the test set.`}</p>
        <p>{`The budget view shows the trade. After 9 trials: grid ${pct(bo9.grid)}, random ${pct(bo9.random)}, Bayesian ${pct(bo9.bo)}, against a best of ${pct(PEAK.score)}. Cheap trials favour random search because it is parallel and has nothing to tune. Expensive trials favour Bayesian optimization. Large networks favour early stopping.`}</p>
        <dl className="lsn-qa"><dt>What is the difference between a parameter and a hyperparameter?</dt><dd>Parameters are learned from data during training (weights, tree splits). Hyperparameters are set before training (C, γ, learning rate, depth) and chosen by comparing validation scores.</dd></dl>
        <dl className="lsn-qa"><dt>Why does random search beat grid search?</dt><dd>{`When only a few dials matter, a grid repeats the same few values of each, while random trials all test different values. Here the ${PROJECTION.grid.trials} grid trials tried ${PROJECTION.gridDistinct} values of ${axisName}; ${PROJECTION.rand.length} random trials tried ${PROJECTION.randDistinct}.`}</dd></dl>
        <dl className="lsn-qa"><dt>How does Bayesian optimization choose the next trial?</dt><dd>It fits a surrogate (a Gaussian process, or a tree-based model in TPE) to the trials so far and maximizes an acquisition function such as expected improvement, which balances high predicted score against high uncertainty.</dd></dl>
        <dl className="lsn-qa"><dt>How does successive halving save compute, and what is its risk?</dt><dd>{`It trains many configs on a small budget and promotes only the top 1/η. Here that cost ${SH_ONE.cost} units instead of ${SH_ONE.fullCost}. The risk is dropping a slow starter; Hyperband runs several brackets to hedge.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why should C, γ and the learning rate be searched on a log scale?</dt><dd>They act multiplicatively. A linear draw puts most trials in the largest decade and almost none among small values.</dd></dl>
        <dl className="lsn-qa"><dt>Can tuning overfit?</dt><dd>{`Yes. Picking the best of many validation scores biases it upward: ${pct(lk(441).val)} on validation against ${pct(lk(441).test)} on fresh data here. Keep a test set out of the search, or use nested cross-validation.`}</dd></dl>
        <dl className="lsn-qa"><dt>What would you do first on a new model?</dt><dd>Check defaults and learning curves, then run 20 to 60 random trials on a log-scaled space, look at which dials mattered, and narrow the space; use Bayesian optimization or early stopping only if trials are costly.</dd></dl>
      </>
    ),
    stage: at(12, <HpoBudgetMovie />),
    takeaway: 'Defaults, then random search on a sensible space, then smarter tools when trials are costly.',
  },
];

export default function LcHyperparameterOptimization({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
