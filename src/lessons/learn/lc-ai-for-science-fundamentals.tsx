import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { miscDataFit, miscErrAt, miscPinnFit, miscScreen } from '../three/learn/MiscSciMath';
import { MiscPinnMovie, MiscScreenMovie } from '../three/learn/MiscSciScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const S3 = miscScreen(0.3), S6 = miscScreen(0.6), S9 = miscScreen(0.9);
const P = miscPinnFit(), D = miscDataFit();

const FLOW = ['Expensive truth', 'Domains', 'PINNs', 'Operators & surrogates', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="ai for science fundamentals flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The common thread: expensive ground truth',
    body: (
      <>
        <p className="lsn-definition"><b>AI for science</b> applies machine learning to scientific problems, such as predicting protein structures, simulating physics, discovering materials or analysing experiments, often combining learned models with physical laws and domain constraints.</p>
        <p><b>In plain words:</b> in science each real measurement or simulation is costly, so models are used to pick which experiments are worth running, or are trained to obey the known laws of physics.</p>
        <p>Every science domain has a slow, costly way to get the truth: a wet-lab assay, a physical simulation, a clinical trial. ML either replaces part of that process with a fast prediction or searches a space far too big to test, so the expensive step only runs on the best candidates.</p>
        <p>{`The stage screens 10,000 candidates whose true activity only the lab can measure; the real hits are the top 1%. A surrogate model scores all of them and the 100 best go to the lab. With correlation ρ = 0.3 the lab finds ${S3.found} hits; at ρ = 0.6, ${S6.found}; at ρ = 0.9, ${S9.found}. Random picking expects ${S6.randomExpect}.`}</p>
      </>
    ),
    stage: at(0, <MiscScreenMovie />),
    takeaway: 'Even a weak surrogate multiplies the value of each experiment.',
  },
  {
    title: 'Molecules, proteins, genomes, materials',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Drug discovery</b>Property prediction (affinity, toxicity, ADMET) on molecular graphs, often GNNs, to rank candidates.</li>
          <li style={def('#16a34a')}><b>Protein structure</b>AlphaFold predicts 3-D structure from sequence, near experimental accuracy for many proteins.</li>
          <li style={def('#a855f7')}><b>Genomics</b>Expression and variant-effect prediction; genomic foundation models pretrain on DNA as a language.</li>
          <li style={def('#ea580c')}><b>Materials</b>The same screening loop over atomic compositions for batteries, catalysts and superconductors.</li>
        </ul>
        <p>Generation goes one step further: VAEs, diffusion and graph generators propose new molecules, and learned docking scores how they bind to predicted structures.</p>
      </>
    ),
    stage: at(1, <MiscScreenMovie />),
    takeaway: 'Predict properties, predict structure, generate, then test the best.',
  },
  {
    title: 'Physics-informed neural networks',
    body: (
      <>
        <p>A PINN puts the governing equation into the loss. For u′ = −u with u(0) = 1, penalise the residual at collocation points instead of fitting labelled data:</p>
        <Tex block>{String.raw`\mathcal{L}_{\text{physics}} = \sum_{i} \big(u'(x_i) + u(x_i)\big)^2, \qquad u(0)=1 \text{ built in}`}</Tex>
        <p>{`The stage fits a degree-4 polynomial u(x) = 1 + a₁x + … + a₄x⁴ (a stand-in for the network) two ways. From 4 noisy measurements in x ≤ 0.6 it fits the data, then misses e⁻ˣ by ${miscErrAt(D, 1).toFixed(3)} at x = 1 and ${miscErrAt(D, 2).toFixed(2)} at x = 2. From the physics residual alone, with no data, the error at x = 2 is ${miscErrAt(P, 2).toExponential(1)}.`}</p>
      </>
    ),
    stage: at(2, <MiscPinnMovie />),
    takeaway: 'The equation is free supervision wherever data is missing.',
  },
  {
    title: 'Neural operators, surrogates, foundation models',
    body: (
      <>
        <p>A PINN learns one solution. A <b>neural operator</b> (DeepONet, Fourier neural operator) learns the map from any initial or boundary condition to its solution function, so a new condition costs one forward pass.</p>
        <p>More broadly, <b>surrogate models</b> are trained on a few expensive CFD, molecular-dynamics or climate runs and then stand in for the solver inside design loops. <b>Scientific foundation models</b> pretrain on broad domain corpora (proteins, molecules, weather) and fine-tune per task. In each case, validate against the expensive ground truth before trusting predictions out of distribution.</p>
      </>
    ),
    stage: at(3, <MiscPinnMovie />),
    takeaway: 'Learn the solver, not one solution; validate out of distribution.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does a mediocre surrogate still help?</dt><dd>It only has to rank: concentrating hits in the tested slice multiplies the yield per experiment.</dd></dl>
        <dl className="lsn-qa"><dt>What is in a PINN's loss?</dt><dd>The PDE/ODE residual at collocation points plus boundary and initial-condition terms, optionally plus data.</dd></dl>
        <dl className="lsn-qa"><dt>PINN vs neural operator?</dt><dd>A PINN solves one instance; a neural operator learns the mapping from input functions to solution functions.</dd></dl>
        <dl className="lsn-qa"><dt>Main risk of surrogates?</dt><dd>Silent error outside the training distribution; keep spot-checking with the real simulator or experiment.</dd></dl>
      </>
    ),
    stage: at(4, <MiscScreenMovie />),
    takeaway: 'Screen, generate, physics-inform, validate.',
  },
];

export default function LcAiForScienceFundamentals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
