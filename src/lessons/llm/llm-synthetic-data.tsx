import type { CSSProperties } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { collapse, CollapseMovie, GEN, NKEEP, PipeMovie } from '../three/llm/SynthDataScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const col = collapse();

const STEPS: LessonStep[] = [
  {
    title: 'Why generate training data with a model',
    body: (
      <>
        <p>Good SFT and preference data is slow and expensive to write by hand. A strong model can produce thousands of instruction–answer pairs, step-by-step solutions or preference pairs in an hour. Most modern post-training (Llama 3, Phi, Qwen, DeepSeek) relies heavily on <b>synthetic data</b>.</p>
        <p>The catch: generated data contains mistakes, repetition and the generator's blind spots. Synthetic data is only as good as the <b>filtering</b> around it.</p>
      </>
    ),
    stage: <PipeMovie />,
    takeaway: 'Models can write training data fast; the value comes from filtering it.',
  },
  {
    title: 'Step 1: generate from seeds',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Start from a few high-quality <b>seed</b> examples written by people.</li>
          <li>Prompt a strong model to write many new, varied examples in the same format (Self-Instruct, Evol-Instruct), varying topic, difficulty and persona to get diversity.</li>
          <li>For preference data, sample several answers per prompt and have a judge (human or model) rank them.</li>
        </ol>
        <p>{`On the stage, a teacher wrote ${GEN.length} maths word problems with answers. Some look fine but are wrong; some are near-copies of each other.`}</p>
      </>
    ),
    stage: <PipeMovie />,
    takeaway: 'Seeds + varied prompting → many candidate examples.',
  },
  {
    title: 'Step 2: verify',
    body: (
      <>
        <p>Whenever the task allows it, check answers with something more reliable than the generator:</p>
        <ul className="lsn-defs">
          <li style={def('#15803d')}><b>Execution</b>Recompute maths, run generated code against tests, validate JSON against a schema.</li>
          <li style={def('#2563eb')}><b>Agreement</b>Sample several solutions and keep answers the majority agrees on (self-consistency).</li>
          <li style={def('#7c3aed')}><b>LLM judge</b>A second model scores quality against a rubric. Cheaper but weaker; calibrate it on human-labelled samples.</li>
        </ul>
        <p>The verifier on the stage recomputes each answer and rejects the two that are wrong (98 instead of 99 seats, 72 instead of 70 trees). Click "2. Verify".</p>
      </>
    ),
    stage: <PipeMovie start={1} />,
    takeaway: 'Check generated answers by execution, agreement or a calibrated judge.',
  },
  {
    title: 'Step 3: deduplicate',
    body: (
      <>
        <p>Generators repeat themselves. Near-duplicates waste compute and over-weight some patterns. A simple measure is the Jaccard similarity of the word sets:</p>
        <Tex block>{String.raw`J(A, B) = \frac{|A \cap B|}{|A \cup B|}`}</Tex>
        <p>{`Items with J ≥ 0.6 to an already-kept item are dropped. At scale, MinHash approximates this for millions of items, and embedding similarity catches paraphrases. Here ${NKEEP} of ${GEN.length} items survive both checks.`}</p>
      </>
    ),
    stage: <PipeMovie start={2} />,
    takeaway: 'Drop near-duplicates (Jaccard / MinHash / embeddings) before training.',
  },
  {
    title: 'Model collapse',
    body: (
      <>
        <p>What if each new model is trained only on the previous model's outputs? Rare data is under-sampled each round, so the distribution narrows, and the tails (unusual facts, rare styles) vanish. Shumailov et al. (2024, Nature) called this <b>model collapse</b>.</p>
        <p>{`The stage runs it for real on the simplest "model", a Gaussian fitted to 10 samples of the previous Gaussian. The spread falls from 1.00 to ${col[10].sd.toFixed(2)} after 10 generations and ${col[40].sd.toFixed(2)} after 40.`}</p>
        <p>Defences: always keep real human data in the mix, use synthetic data to add new verified content rather than replace data, and track diversity.</p>
      </>
    ),
    stage: <CollapseMovie />,
    takeaway: 'Training only on your own outputs shrinks diversity; keep real data in the mix.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How would you build an SFT dataset for a new domain with little human data?</dt><dd>Write seed examples, generate many varied examples with a strong model, verify (execution, tests, judges), deduplicate, check diversity and spot-check by hand, mixed with real data.</dd></dl>
        <dl className="lsn-qa"><dt>How do you filter synthetic data?</dt><dd>Programmatic verification where possible, majority voting, LLM-as-judge with a rubric calibrated on human labels, plus deduplication (MinHash, embeddings) and decontamination against eval sets.</dd></dl>
        <dl className="lsn-qa"><dt>What is model collapse?</dt><dd>Progressive loss of diversity and tail knowledge when models are recursively trained on model-generated data; avoided by keeping real data and verified, diverse synthetic additions.</dd></dl>
        <dl className="lsn-qa"><dt>Why decontaminate synthetic data?</dt><dd>Generators may reproduce benchmark questions, which inflates eval scores; remove anything overlapping with test sets.</dd></dl>
      </>
    ),
    stage: <CollapseMovie />,
    takeaway: 'Seed → generate → verify → dedupe → mix with real data; beware collapse and contamination.',
  },
];

export default function SyntheticData({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
