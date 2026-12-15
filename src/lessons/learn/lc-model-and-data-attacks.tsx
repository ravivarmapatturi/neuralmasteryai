import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { FgsmMovie, MembershipMovie, WatermarkMovie } from '../three/learn/CsxAttackScenes';
import { fgsm, membership, wmScores } from '../three/learn/CsxAttackSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const m1 = membership(1), m15 = membership(15);
const e1 = fgsm(0.1), e3 = fgsm(0.3);
const zw = wmScores('watermarked'), zp = wmScores('plain'), z25 = wmScores('25% edited'), z50 = wmScores('50% edited');
const zs = (a: number[]) => a.map((v) => v.toFixed(1)).join(', ');
const pc = (v: number) => `${(v * 100).toFixed(1)}%`;

const FLOW = ['Attack surface', 'Membership', 'Poisoning', 'Adversarial', 'Supply chain', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="model and data attacks flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Attacking what the model is, not what it is told',
    body: (
      <>
        <p className="lsn-definition"><b>Attacks on models and data</b> target the ML system itself: <b>membership inference</b> and <b>extraction</b> leak training data, <b>adversarial examples</b> are small input perturbations that flip predictions, and <b>poisoning</b> corrupts training data. <b>Watermarking</b> marks model outputs to detect them later.</p>
        <p><b>In plain words:</b> some attacks target the model itself or its training data, not the chat messages, and each one needs its own defence.</p>
        <p>Prompt attacks change the input instructions. The attacks here target the model itself: its parameters, its training data, or the artifacts it ships in.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Model extraction</b>Query a model many times and train a copy on its answers; rate limits, query monitoring and output rounding raise the cost.</li>
          <li style={def('#7c3aed')}><b>Membership inference</b>Tell whether a record was in the training set from how the model treats it.</li>
          <li style={def('#dc2626')}><b>Poisoning and backdoors</b>Corrupt training data, or plant a trigger that flips behaviour only when present.</li>
        </ul>
      </>
    ),
    stage: at(0, <MembershipMovie />),
    takeaway: 'Parameters and training data are attack surfaces too.',
  },
  {
    title: 'Membership inference reads a confidence gap',
    body: (
      <>
        <p>{`A model that memorises is more confident on its training points than on new ones. A 1-nearest-neighbour model is the extreme case: every training point is its own neighbour, so confidence is 1.0. On 60 training and 60 held-out points the mean gap is ${m1.gap.toFixed(3)}, and a simple "member if confidence > 0.7" rule is right ${pc(m1.attackAcc)} of the time, against 50% for guessing.`}</p>
        <p>{`Smooth the model to 15 neighbours and the gap falls to ${m15.gap.toFixed(3)}; the attack drops to ${pc(m15.attackAcc)}, while test accuracy rises from ${pc(m1.testAcc)} to ${pc(m15.testAcc)}. Generalisation and privacy point the same way here. Differential privacy gives a formal bound.`}</p>
        <Tex block>{String.raw`\text{gap} = \mathbb{E}_{\text{train}}[p(y \mid x)] - \mathbb{E}_{\text{held-out}}[p(y \mid x)]`}</Tex>
      </>
    ),
    stage: at(1, <MembershipMovie />),
    takeaway: 'Measure the train vs held-out confidence gap before release.',
  },
  {
    title: 'Poisoning and backdoors',
    body: (
      <>
        <p>Poisoning plants bad examples in training data, degrading the model in general or steering it on specific inputs. A backdoor is a targeted poison: the model behaves normally until a trigger (a pixel patch, a rare phrase) appears, then produces the attacker's output. Because accuracy on clean data is unchanged, ordinary evaluation does not reveal it.</p>
        <ol className="lsn-steps">
          <li>Track the provenance of every dataset and fine-tune source.</li>
          <li>Filter and deduplicate; look for clusters of near-identical rare examples.</li>
          <li>Test with candidate triggers and compare behaviour with and without them.</li>
        </ol>
      </>
    ),
    stage: at(2, <FgsmMovie />),
    takeaway: 'A backdoor passes clean evaluation by design.',
  },
  {
    title: 'Adversarial examples: one gradient step',
    body: (
      <>
        <p>{`An adversarial example is a small, deliberate perturbation that changes the prediction. The fast gradient sign method moves every coordinate by ε in the direction that lowers the current class's logit. For this point, P(class A) = ${e1.p0.toFixed(3)}. With ε = 0.1 it drops to ${e1.p1.toFixed(3)} and the label holds; with ε = 0.3 it drops to ${e3.p1.toFixed(3)} and the label flips.`}</p>
        <Tex block>{String.raw`x' = x - \varepsilon \cdot \operatorname{sign}\!\big(\nabla_x\, z_y(x)\big)`}</Tex>
        <p>In high dimensions, many tiny per-pixel steps add up, so an imperceptible change can cross the boundary. Adversarial training and input preprocessing help; none make a model robust for free.</p>
      </>
    ),
    stage: at(3, <FgsmMovie />),
    takeaway: 'The decision boundary need not match human perception of similarity.',
  },
  {
    title: 'Supply chain, watermarks and provenance',
    body: (
      <>
        <p>Downloaded models, datasets and Python packages are dependencies. Prefer safetensors over formats that can run code on load, pin and verify hashes, and scan before use.</p>
        <p>{`A text watermark goes the other way: it lets a provider recognise its own output. Before each token, the previous token and a secret key pick a green quarter of the vocabulary, and green tokens get a +2 logit boost. The detector counts green tokens. Four plain texts score ${zs(zp)}; watermarked ones ${zs(zw)}. Edit 25% of tokens and they fall to ${zs(z25)}; edit 50% and to ${zs(z50)}, all under the threshold of 4.`}</p>
        <Tex block>{String.raw`z = \frac{\text{green hits} - \gamma T}{\sqrt{T\,\gamma(1-\gamma)}}`}</Tex>
      </>
    ),
    stage: at(4, <WatermarkMovie />),
    takeaway: 'A watermark is one provenance signal that edits erode; never proof on its own.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How do you test a model for membership leakage?</dt><dd>{`Compare confidence on known training vs held-out samples; a gap of ${m1.gap.toFixed(3)} let a threshold attack reach ${pc(m1.attackAcc)} here.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why is a backdoor hard to detect?</dt><dd>Clean accuracy is unchanged; it only shows with the trigger.</dd></dl>
        <dl className="lsn-qa"><dt>What does FGSM do?</dt><dd>{`One L∞ step of size ε along the sign of the input gradient; ε = 0.3 flipped this point (${e3.p1.toFixed(3)}).`}</dd></dl>
        <dl className="lsn-qa"><dt>Is a watermark proof a model wrote something?</dt><dd>{`No; 50% edits took z to ${zs(z50)}. Treat it as one signal.`}</dd></dl>
        <dl className="lsn-qa"><dt>Safest way to load a third-party model?</dt><dd>Safetensors weights, pinned revision and hash, isolated environment, scan before use.</dd></dl>
      </>
    ),
    stage: at(5, <WatermarkMovie />),
    takeaway: 'Measure leakage, track provenance, test robustness, treat signals as evidence.',
  },
];

export default function LcModelAndDataAttacks({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
