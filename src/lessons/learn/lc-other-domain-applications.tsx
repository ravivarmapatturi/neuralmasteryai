import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { miscDetect, miscSim2Real } from '../three/learn/MiscDomainMath';
import { MiscFraudMovie, MiscSimMovie } from '../three/learn/MiscDomainScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const FX = miscDetect('fixed'), RO = miscDetect('rolling'), S = miscSim2Real();

const FLOW = ['Constraints', 'Fraud & intrusion', 'Non-stationary', 'Sim-to-real', 'Manufacturing', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="other domain applications flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Same models, different constraints',
    body: (
      <>
        <p className="lsn-definition"><b>Domain AI applications</b> adapt general ML and LLM techniques to a specific industry, such as finance, law, retail, manufacturing or education, where domain data, regulations and failure costs shape the system design.</p>
        <p><b>In plain words:</b> the same models show up in finance, security, robotics and factories; what changes is the constraint, such as attackers who adapt, data that drifts, or a simulator that is not quite the real world.</p>
        <p>The model families repeat across domains; what changes is the data shape, the latency budget and the cost of a mistake.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Finance</b>Rare fraud, decisions inside the transaction's latency, regulators asking for reasons.</li>
          <li style={def('#a855f7')}><b>Semiconductor</b>Placement and routing, wafer defect vision, yield prediction on tabular process data (gradient boosting first).</li>
          <li style={def('#dc2626')}><b>Cybersecurity</b>Anomaly detection on traffic and logs; malware classification over bytes or opcodes.</li>
          <li style={def('#16a34a')}><b>Robotics and manufacturing</b>Real-time perception, RL control, sim-to-real, predictive maintenance as survival analysis.</li>
        </ul>
      </>
    ),
    stage: at(0, <MiscFraudMovie />),
    takeaway: 'Constraints, not model choice, define the domain.',
  },
  {
    title: 'Fraud and intrusion: anomalies against a baseline',
    body: (
      <>
        <p>Both flag events that deviate from normal behaviour, for example</p>
        <Tex block>{String.raw`\text{flag if } z_t = \frac{x_t - \mu}{\sigma} > 3`}</Tex>
        <p>{`On a 240-transaction stream with 6 frauds, a baseline frozen from the first 60 transactions catches ${FX.caught} of 6. Then spending shifts up at t = 120 (a holiday season) and it raises ${FX.falseAlarms} false alarms, nearly every later transaction.`}</p>
      </>
    ),
    stage: at(1, <MiscFraudMovie />),
    takeaway: 'A frozen baseline mistakes drift for attack.',
  },
  {
    title: 'Non-stationary by design',
    body: (
      <>
        <p>{`A rolling baseline over the last 40 transactions follows the shift: ${RO.caught} of 6 frauds caught, ${RO.falseAlarms} false alarms. Finance and security are adversarial as well as drifting: a pattern that works gets traded away or evaded, so models need monitoring and retraining, not a one-off fit.`}</p>
        <p>In credit and lending, "the model says no" is often not legally enough: interpretable, auditable reasons and fairness checks are part of the requirement.</p>
      </>
    ),
    stage: at(2, <MiscFraudMovie />),
    takeaway: 'Adapt the baseline; expect adversaries; explain decisions.',
  },
  {
    title: 'Robotics: the sim-to-real gap',
    body: (
      <>
        <p>Policies are trained in fast simulators and deployed on hardware whose physics differ. The stage tunes the gain of a position controller u = −k·x by minimising tracking cost, then runs it on a "real" robot with friction 0.3.</p>
        <p>{`Tuned in one simulator with friction 4.0, k = ${S.kSim.toFixed(1)} and the real cost is ${S.cSim.toFixed(1)}: it swings further past the target and settles slower. Tuned over randomised friction from 0.2 to 4.2 (domain randomisation), k = ${S.kRand.toFixed(1)} and the real cost is ${S.cRand.toFixed(1)}, closer to the best possible ${S.cBest.toFixed(1)}.`}</p>
        <p>Offline RL and imitation learning reduce how much the robot has to explore on real hardware.</p>
      </>
    ),
    stage: at(3, <MiscSimMovie />),
    takeaway: 'Randomise the simulator so the real world is just another sample.',
  },
  {
    title: 'Manufacturing',
    body: (
      <>
        <p>Predictive maintenance is survival analysis: time until failure from sensor series, with censoring for machines that have not failed yet. Visual quality control is defect segmentation under the same severe imbalance as fraud, with a hard real-time budget set by line speed.</p>
      </>
    ),
    stage: at(4, <MiscSimMovie />),
    takeaway: 'Survival models for failures; fast imbalanced vision for defects.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What breaks a static anomaly baseline?</dt><dd>Legitimate drift (seasons, new products): everything after the shift looks anomalous.</dd></dl>
        <dl className="lsn-qa"><dt>Why is finance harder than ordinary forecasting?</dt><dd>It is adversarial and non-stationary: exploited patterns disappear.</dd></dl>
        <dl className="lsn-qa"><dt>What is domain randomisation?</dt><dd>Varying simulator physics and appearance during training so the policy is robust to the real-world gap.</dd></dl>
        <dl className="lsn-qa"><dt>Which model for semiconductor yield prediction?</dt><dd>Usually gradient boosting on tabular process parameters before any deep model.</dd></dl>
      </>
    ),
    stage: at(5, <MiscFraudMovie />),
    takeaway: 'Drift, adversaries, sim-to-real, tabular first.',
  },
];

export default function LcOtherDomainApplications({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
