import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MSR_BANDIT, MSR_IPS } from '../three/learn/MsrBanditMath';
import { MsrIpsMovie, MsrRegretMovie } from '../three/learn/MsrBanditScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const B = MSR_BANDIT;
const r = (v: number) => v.toFixed(1);
const pc = (v: number) => `${(v * 100).toFixed(0)}%`;

const FLOW = ['Explore vs exploit', 'Three strategies', 'Context', 'Logged eval', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="bandits flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Explore vs exploit, in its purest form',
    body: (
      <>
        <p className="lsn-definition">A <b>multi-armed bandit</b> is the simplest RL problem: repeatedly choose one of several options with unknown rewards, balancing <b>exploration</b> (trying options to learn about them) against <b>exploitation</b> (picking the best known), with strategies such as ε-greedy, UCB and Thompson sampling.</p>
        <p><b>In plain words:</b> a bandit keeps choosing between options, mostly picking the best so far but sometimes trying others in case they are better.</p>
        <p>A bandit is RL with one state: pick an arm, get a reward, repeat. The only difficulty is that you learn an arm's value only by pulling it. Pull the current best too eagerly and you may never discover a better one.</p>
        <p>Performance is measured by regret, the reward lost against always pulling the best arm:</p>
        <Tex block>{String.raw`R_T = T\mu^* - \sum_{t=1}^{T} \mu_{a_t}`}</Tex>
        <p>{`The stage has three arms with click rates 0.3, 0.5 and 0.6, 1000 pulls, averaged over 100 runs. Pure greedy (after one pull each) racks up regret ${r(B.greedy.regret[999])}: in ${pc(B.greedy.stuck)} of runs it locks onto a worse arm after an unlucky start.`}</p>
      </>
    ),
    stage: at(0, <MsrRegretMovie start="greedy" />),
    takeaway: 'Regret is the cost of learning; pure greedy can lock in on a bad arm forever.',
  },
  {
    title: 'ε-greedy, UCB and Thompson sampling',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>ε-greedy</b>Explore a random arm with probability ε. {`ε = 0.1: regret ${r(B.eps.regret[999])}, best arm ${pc(B.eps.share[2])} of pulls; regret keeps growing linearly because it explores forever.`}</li>
          <li style={def('#a855f7')}><b>UCB1</b>Pull the arm with the highest optimistic bound <Tex>{String.raw`\hat\mu_a + \sqrt{2\ln t / n_a}`}</Tex>. {`Regret ${r(B.ucb.regret[999])}, never stuck. Its bonus is conservative, so at 1000 pulls it still explores a lot; its advantage is the log(T) guarantee.`}</li>
          <li style={def('#16a34a')}><b>Thompson sampling</b>Keep a Beta posterior per arm, sample one value from each, pull the max. {`Regret ${r(B.ts.regret[999])}, best arm ${pc(B.ts.share[2])} of pulls: the lowest here.`}</li>
        </ul>
      </>
    ),
    stage: at(1, <MsrRegretMovie start="ts" />),
    takeaway: 'Thompson and UCB explore in proportion to uncertainty; ε-greedy explores blindly.',
  },
  {
    title: 'Contextual bandits',
    body: (
      <>
        <p>In practice the best arm depends on who is asking: a sports fan and a cook want different articles. A contextual bandit observes features x each round and learns a reward model per arm, for example LinUCB:</p>
        <Tex block>{String.raw`a_t = \arg\max_a\; \mathbf{x}_t^{\top}\hat{\boldsymbol\theta}_a + \alpha\sqrt{\mathbf{x}_t^{\top} A_a^{-1} \mathbf{x}_t}`}</Tex>
        <p>It is still one-step: the action does not change future contexts. That is why bandits, not full RL, run most recommendation and ad exploration: no credit assignment over time, far less data needed.</p>
      </>
    ),
    stage: at(2, <MsrRegretMovie start="ucb" />),
    takeaway: 'Contextual bandit = per-context arm choice, still no state transitions.',
  },
  {
    title: 'Evaluating a new policy from logged data',
    body: (
      <>
        <p>Before deploying a new policy, estimate its value from logs of the old one with inverse propensity scoring:</p>
        <Tex block>{String.raw`\hat V_{\text{IPS}}(\pi) = \frac1N \sum_{i} \frac{\mathbb{1}[\pi(x_i) = a_i]}{p_i}\, r_i`}</Tex>
        <p>{`3000 rounds logged by a uniform policy average ${MSR_IPS.logged.toFixed(3)}. IPS estimates "always arm 3" at ${MSR_IPS.arm2.toFixed(3)} (truth 0.6) and "always arm 1" at ${MSR_IPS.arm0.toFixed(3)} (truth 0.3), without ever running either.`}</p>
        <p>It only works if the logging policy gave every action the new policy might take a non-zero probability, and the variance explodes when propensities are tiny. Log the propensity with every decision.</p>
      </>
    ),
    stage: at(3, <MsrIpsMovie />),
    takeaway: 'IPS reweights logged rewards by 1/p; needs logged propensities and overlap.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does pure greedy fail?</dt><dd>An unlucky early estimate of the best arm is never corrected because that arm stops being pulled.</dd></dl>
        <dl className="lsn-qa"><dt>How does Thompson sampling explore?</dt><dd>By sampling from each arm's posterior: uncertain arms sometimes draw high values and get tried, in proportion to the chance they are best.</dd></dl>
        <dl className="lsn-qa"><dt>Bandit vs full RL?</dt><dd>A bandit's actions do not change future states; RL must assign credit across time.</dd></dl>
        <dl className="lsn-qa"><dt>What do you need to log for off-policy evaluation?</dt><dd>Context, action, reward and the probability with which the action was chosen.</dd></dl>
        <dl className="lsn-qa"><dt>Regret growth of ε-greedy with fixed ε?</dt><dd>Linear in T, since it keeps exploring at rate ε; UCB and Thompson achieve logarithmic regret.</dd></dl>
      </>
    ),
    stage: at(4, <MsrRegretMovie start="eps" />),
    takeaway: 'Regret, ε-greedy/UCB/Thompson, contextual, IPS.',
  },
];

export default function LcBandits({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
