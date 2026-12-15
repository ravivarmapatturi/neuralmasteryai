import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { Sd2AuthMovie, Sd2BudgetMovie, Sd2RpoMovie } from '../three/learn/Sd2ReliabilityScenes';
import { access, BUDGET, burn, INCIDENTS, rpo } from '../three/learn/Sd2ReliabilityModel';
import { sd2Pct } from '../three/learn/Sd2Util';

const B = INCIDENTS.map(burn);
const R24 = rpo(24), R6 = rpo(6), RW = rpo(5 / 60);
const open = access(false);

const FLOW = ['User outcome', 'Burn rate', 'Deploys', 'Restore test', 'Auth', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="reliability flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Observability begins with a user outcome',
    body: (
      <>
        <p className="lsn-definition"><b>Reliability</b> is a system's ability to keep working correctly despite failures, measured against SLOs; it relies on redundancy, timeouts, retries, graceful degradation, security controls, and operational practices such as monitoring and incident response.</p>
        <p><b>In plain words:</b> keep the service working for users, notice quickly when it is not, and practise getting it back.</p>
        <p>Reliability starts by naming what users need to complete (create an order, open a link) and counting good and bad attempts of <i>that</i> action. An SLO then turns the target into a budget:</p>
        <Tex block>{String.raw`\text{budget} = N_{\text{requests}} \times (1 - \text{SLO}) = 30\text{M} \times 0.001 = 30{,}000`}</Tex>
        <p>{`A 2% error rate for 4 hours spends ${sd2Pct(B[0].share)} of the month's budget; 50% errors for one hour spends ${sd2Pct(B[1].share)}; a quiet 0.5% leak over three days spends ${sd2Pct(B[2].share)}. Budget = ${BUDGET.toLocaleString('en-US')} here.`}</p>
      </>
    ),
    stage: at(0, <Sd2BudgetMovie />),
    takeaway: 'Measure the user action; an SLO makes reliability a budget you can burn.',
  },
  {
    title: 'Burn rate tells you how urgent it is',
    body: (
      <>
        <p>{`Burn rate is the error rate divided by the allowed rate (0.1%). The three incidents burn at ${Math.round(B[0].burnRate)}×, ${Math.round(B[1].burnRate)}× and ${Math.round(B[2].burnRate)}×. At ${Math.round(B[1].burnRate)}× the month is gone in under two hours, so that pages someone; ${Math.round(B[2].burnRate)}× is a ticket.`}</p>
        <p>The observability companion shows why the denominator must include failed attempts; the deployment companion shows why a canary must be compared as its own cohort.</p>
      </>
    ),
    stage: at(1, <Sd2BudgetMovie />),
    takeaway: 'Alert on budget burn rate, not on every noisy metric.',
  },
  {
    title: 'Deployments need compatibility and an exit',
    body: (
      <>
        <p>Most incidents start with a change. A safe release limits exposure (canary, blue/green), compares outcomes for the exposed cohort, and keeps a real way back. Rolling back code does not roll back data: if new code wrote a format old code cannot read, the exit is gone. Expand the schema first, contract it last.</p>
        <p>The deployment-strategies companion simulates this in detail; keep the rule here: <b>exposure, evidence, exit</b>.</p>
      </>
    ),
    stage: at(2, <Sd2BudgetMovie />),
    takeaway: 'Limit exposure, compare cohorts, and keep state compatible so rollback works.',
  },
  {
    title: 'Disaster recovery requires a restore test',
    body: (
      <>
        <p>{`A failure loses everything written since the last restorable copy (the recovery point). Over 1,000 random failure times, daily backups lose ${R24.meanHours.toFixed(1)} h on average and up to ${R24.worstHours.toFixed(1)} h; every 6 h loses ${R6.meanHours.toFixed(1)} h on average; continuous WAL archiving every 5 minutes loses ${(RW.meanHours * 60).toFixed(1)} min.`}</p>
        <p>The mean is half the interval and the worst case is the whole interval. None of this counts unless a restore has been run end to end and timed (that time is the recovery time).</p>
      </>
    ),
    stage: at(3, <Sd2RpoMovie />),
    takeaway: 'RPO ≈ backup interval (worst case); only a timed restore proves it.',
  },
  {
    title: 'Authentication and authorization are separate boundaries',
    body: (
      <>
        <p>{`Four logged-in users each own one document. If the API checks only that the caller is logged in, ${open.allowed} reads are allowed and ${open.leaks} of them return someone else's document: an insecure direct object reference. Add the ownership check at the resource and it drops to 4 allowed, 0 leaks.`}</p>
        <p>Authentication proves identity; authorization decides, per resource, what that identity may do. Multi-region design then moves the consistency decision: see its companion.</p>
      </>
    ),
    stage: at(4, <Sd2AuthMovie />),
    takeaway: 'Logged in is not allowed; check ownership where the record lives.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How big is the error budget for 99.9% over 30 days at 1M requests/day?</dt><dd>30 M × 0.001 = 30,000 failed requests.</dd></dl>
        <dl className="lsn-qa"><dt>What is burn rate and why alert on it?</dt><dd>Error rate ÷ allowed error rate. It tells you how fast the budget disappears, so fast burns page and slow burns ticket.</dd></dl>
        <dl className="lsn-qa"><dt>Daily backups: what is the RPO?</dt><dd>Up to 24 h of writes (about 12 h on average), and only if a restore has been tested. Continuous log archiving shrinks it to minutes.</dd></dl>
        <dl className="lsn-qa"><dt>Why can a rollback fail?</dt><dd>New code may have written data the old code cannot read; use expand/contract migrations so both versions work during the rollout.</dd></dl>
        <dl className="lsn-qa"><dt>Authentication vs authorization?</dt><dd>Authentication: who are you. Authorization: may this identity act on this resource. Missing the second leaks other users' records.</dd></dl>
      </>
    ),
    stage: at(5, <Sd2RpoMovie />),
    takeaway: 'Outcome SLOs, reversible releases, tested restores, per-resource authorization.',
  },
];

export default function LcReliability({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
