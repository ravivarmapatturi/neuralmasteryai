import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { miscPpv, miscSweep } from '../three/learn/MiscHealthMath';
import { MiscCostMovie, MiscPpvMovie } from '../three/learn/MiscHealthScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const S1 = miscSweep(1), S20 = miscSweep(20), S100 = miscSweep(100);
const pc = (v: number) => `${(v * 100).toFixed(1)}%`;

const FLOW = ['Higher stakes', 'Imbalance', 'Cost threshold', 'Prevalence & PPV', 'RAG & privacy', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="healthcare ai flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Same toolkit, higher stakes',
    body: (
      <>
        <p className="lsn-definition"><b>Healthcare AI</b> applies machine learning to medicine (diagnosis from images, clinical text understanding, risk prediction, drug discovery) under strict requirements for accuracy, fairness, privacy (such as HIPAA) and regulatory approval.</p>
        <p><b>In plain words:</b> in medicine a missed disease costs far more than a false alarm and most patients are healthy, so we pick thresholds from real costs and read every positive result in light of how common the disease is.</p>
        <p>A hallucinated answer in a support bot is an annoyance; in clinical decision support it can harm a patient. Healthcare AI uses the same toolkit as everywhere else, with the constraints made explicit:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Clinical NLP</b>NER over notes for diagnoses, drugs and doses, mapped to ICD-10 and similar codes.</li>
          <li style={def('#a855f7')}><b>Medical imaging</b>Classification, detection and segmentation on X-ray, CT, MRI, pathology slides.</li>
          <li style={def('#ea580c')}><b>EHR data</b>Irregular time series where a missing lab is itself a signal about clinical suspicion.</li>
        </ul>
      </>
    ),
    stage: at(0, <MiscCostMovie />),
    takeaway: 'General methods, clinical constraints.',
  },
  {
    title: 'Imbalance breaks accuracy',
    body: (
      <>
        <p>{`Screening data is mostly normal. In 5,000 simulated scans with 102 diseased, a model that always says "normal" is ${pc(S20.allNeg.acc)} accurate and misses every patient. Accuracy is the wrong yardstick; sensitivity, specificity and the cost of each error are the right ones.`}</p>
        <p>The second complication is labels: they come from expert readers who disagree, so measure inter-reader agreement before trusting the ground truth.</p>
      </>
    ),
    stage: at(1, <MiscCostMovie />),
    takeaway: 'At 2% prevalence, 98% accuracy is free and useless.',
  },
  {
    title: 'Choose the threshold from costs',
    body: (
      <>
        <p>Pick the operating point that minimises expected cost, with a missed disease far more expensive than a false alarm:</p>
        <Tex block>{String.raw`\text{cost}(\tau) = C_{\text{FN}}\cdot \text{FN}(\tau) + C_{\text{FP}}\cdot \text{FP}(\tau)`}</Tex>
        <p>{`When both errors cost the same, the best threshold is ${S1.best.th.toFixed(2)} and catches only ${S1.best.tp} of 102. At 20× it drops to ${S20.best.th.toFixed(2)} (${S20.best.tp} caught, ${S20.best.fp} false alarms). At 100× it falls to ${S100.best.th.toFixed(2)}: ${S100.best.tp} caught, ${S100.best.fp} false alarms, cost ${S100.best.cost} vs ${S100.at05.cost} at the default 0.5.`}</p>
      </>
    ),
    stage: at(2, <MiscCostMovie />),
    takeaway: 'The threshold is a clinical decision encoded as a cost ratio.',
  },
  {
    title: 'Prevalence changes what a positive means',
    body: (
      <>
        <Tex block>{String.raw`\text{PPV} = \frac{\text{sens}\cdot p}{\text{sens}\cdot p + (1-\text{spec})(1-p)}`}</Tex>
        <p>{`A test with 90% sensitivity and 95% specificity gives PPV ${pc(miscPpv(0.3))} in a referral clinic at 30% prevalence, ${pc(miscPpv(0.02))} in screening at 2%, and ${pc(miscPpv(0.001))} at 0.1%. A benchmark from one hospital is not clinical evidence for another population; validate on representative data and workflows.`}</p>
      </>
    ),
    stage: at(3, <MiscPpvMovie />),
    takeaway: 'Report PPV at the deployment prevalence, not just AUROC.',
  },
  {
    title: 'RAG, agents, privacy and evaluation',
    body: (
      <>
        <p>Medical RAG must be strictly grounded with source provenance: an unsupported claim wears the authority of a reference. Clinical agents draft orders and plans but a clinician approves before anything takes effect. HIPAA drives PHI detection and redaction, access control and audit logs across the stack. Evaluation sets are reviewed by clinicians, and hallucination is measured as its own failure mode, not folded into accuracy.</p>
      </>
    ),
    stage: at(4, <MiscPpvMovie />),
    takeaway: 'Grounded answers, human approval, PHI controls, clinician-reviewed evals.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why is accuracy misleading in screening?</dt><dd>With 2% prevalence an all-negative model is 98% accurate and clinically useless.</dd></dl>
        <dl className="lsn-qa"><dt>How do you set the threshold?</dt><dd>Minimise expected cost with clinician-agreed costs for misses and false alarms, then confirm sensitivity targets.</dd></dl>
        <dl className="lsn-qa"><dt>Why does PPV drop in screening?</dt><dd>False positives from the large healthy population swamp the few true positives at low prevalence.</dd></dl>
        <dl className="lsn-qa"><dt>Can a clinical agent place orders?</dt><dd>It can draft; a qualified clinician must review and approve before any action.</dd></dl>
        <dl className="lsn-qa"><dt>What does a missing lab value mean in EHR data?</dt><dd>Often that the clinician did not suspect a problem; missingness is informative and should be modelled.</dd></dl>
      </>
    ),
    stage: at(5, <MiscCostMovie />),
    takeaway: 'Imbalance, cost thresholds, PPV, human approval.',
  },
];

export default function LcHealthcareAi({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
