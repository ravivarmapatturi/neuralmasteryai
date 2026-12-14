import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MISC_KAPPA_TABLES, miscElo, miscKappa, miscPowerN } from '../three/learn/MiscHumanEvalMath';
import { MiscEloMovie, MiscKappaMovie, MiscPowerMovie } from '../three/learn/MiscHumanEvalScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const K0 = miscKappa(MISC_KAPPA_TABLES[0].t), K1 = miscKappa(MISC_KAPPA_TABLES[1].t);
const E16 = miscElo(2000, 16), E48 = miscElo(2000, 48);
const fin = (s: number[][]) => s[s.length - 1].map((v) => Math.round(v)).join(', ');

const FLOW = ['Not enough signal', 'Kappa', 'Power', 'Elo', 'Red teaming', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="human and adversarial evaluation flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Two kinds of "not enough signal"',
    body: (
      <>
        <p className="lsn-definition"><b>Human evaluation</b> uses trained raters to judge model outputs against a rubric, measuring agreement between raters. <b>Adversarial evaluation</b> deliberately builds hard or tricky test cases to find failures that standard benchmarks miss.</p>
        <p><b>In plain words:</b> people disagree and small studies are noisy, so human evaluation needs agreement checks and enough raters decided in advance; adversarial evaluation then hunts for the inputs that break the model.</p>
        <p>Human evaluation can look decisive and be noise: raters who do not agree, or too few examples. Adversarial evaluation fails differently: a golden set of cooperative inputs never shows the worst case. This lesson measures the first and then closes the loop on the second.</p>
        <p>First check that raters measure the same thing. Raw agreement is inflated by chance, so use Cohen's kappa:</p>
        <Tex block>{String.raw`\kappa = \frac{p_o - p_e}{1 - p_e}`}</Tex>
      </>
    ),
    stage: at(0, <MiscKappaMovie />),
    takeaway: 'Agreement first; kappa corrects for chance.',
  },
  {
    title: 'High agreement, low kappa',
    body: (
      <>
        <p>{`On a balanced task the two raters agree on ${(K0.po * 100).toFixed(0)}% of 100 items, chance would give ${K0.pe.toFixed(2)}, so κ = ${K0.kappa.toFixed(2)}. On a skewed task where 90% of outputs are "good", they agree ${(K1.po * 100).toFixed(0)}%, higher, but chance alone gives ${K1.pe.toFixed(2)}, so κ = ${K1.kappa.toFixed(2)}.`}</p>
        <p>Low kappa means the rubric or the task is ambiguous, and no number of extra raters fixes it. Tighten the rubric with concrete anchors and use raters with the needed expertise.</p>
      </>
    ),
    stage: at(1, <MiscKappaMovie />),
    takeaway: 'Skewed labels make raw agreement lie; read kappa and the confusion table.',
  },
  {
    title: 'Power: decide n before the study',
    body: (
      <>
        <p>To detect a preference of p₁ over a 0.50 baseline at α = 0.05 with 80% power, use Cohen's effect size h:</p>
        <Tex block>{String.raw`h = 2\arcsin\sqrt{p_1} - 2\arcsin\sqrt{p_2}, \qquad n = \left(\frac{z_{1-\alpha/2} + z_{1-\beta}}{h}\right)^2`}</Tex>
        <p>{`The Learn page's case, 0.55 vs 0.50, needs ${miscPowerN(0.55)} per group. A bigger effect is cheaper: 0.60 needs ${miscPowerN(0.6)}, 0.70 only ${miscPowerN(0.7)}. A 20-example study that "showed no winner" was never able to.`}</p>
      </>
    ),
    stage: at(2, <MiscPowerMovie />),
    takeaway: 'Small effects need hundreds of judgments per group.',
  },
  {
    title: 'Pairwise preference and Elo',
    body: (
      <>
        <p>"Which of these two is better?" is more reliable than an absolute score. With many systems, aggregate wins with Elo or Bradley-Terry, as Chatbot Arena does; the same pairs feed RLHF and DPO.</p>
        <Tex block>{String.raw`E_A = \frac{1}{1 + 10^{(R_B - R_A)/400}}, \qquad R_A \leftarrow R_A + K\,(S_A - E_A)`}</Tex>
        <p>{`Four systems with true ratings 1300/1200/1100/1000 play 2,000 random battles from 1000 each. With K = 16 they end at ${fin(E16)}: the order is right and the scale is shifted, because Elo only identifies gaps. With K = 48 they end at ${fin(E48)}: noisier, and the bottom two swap.`}</p>
      </>
    ),
    stage: at(3, <MiscEloMovie />),
    takeaway: 'Pairwise wins → Elo/BT ranking; small K is stable, large K is jumpy.',
  },
  {
    title: 'Adversarial evaluation and red teaming',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#ea580c')}><b>Perturbations</b>Meaning-preserving paraphrases, distractors and odd formatting; a robust system answers the same.</li>
          <li style={def('#a855f7')}><b>Automated attacks</b>An LLM generates many attack attempts; humans triage what it finds.</li>
          <li style={def('#dc2626')}><b>Structured red teaming</b>Predefined categories (OWASP LLM Top 10) tested systematically, not ad hoc.</li>
        </ul>
        <p>The output is action, not a report: every confirmed failure goes into the golden set and the regression suite, and gets a fix.</p>
      </>
    ),
    stage: at(4, <MiscEloMovie />),
    takeaway: 'Attack on purpose, then turn every finding into a regression test.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why report kappa, not raw agreement?</dt><dd>Raw agreement includes chance; on skewed labels two random raters already agree often.</dd></dl>
        <dl className="lsn-qa"><dt>How many raters to detect 55% vs 50%?</dt><dd>About 783 per group at α 0.05 and 80% power.</dd></dl>
        <dl className="lsn-qa"><dt>Why pairwise instead of 1-10 scores?</dt><dd>Relative judgments are more consistent across raters and avoid scale drift.</dd></dl>
        <dl className="lsn-qa"><dt>What does Elo's K control?</dt><dd>Step size per game: large K adapts fast but is noisy; small K is stable but slow.</dd></dl>
        <dl className="lsn-qa"><dt>What should red teaming produce?</dt><dd>New hard cases in the eval set and regression tests, plus fixes.</dd></dl>
      </>
    ),
    stage: at(5, <MiscPowerMovie />),
    takeaway: 'Kappa, power, Elo, red-team loop.',
  },
];

export default function LcHumanAndAdversarialEvaluation({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
