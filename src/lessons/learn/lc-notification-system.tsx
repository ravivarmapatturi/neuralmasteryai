import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { Sd2DispatchMovie, Sd2ReceiptMovie } from '../three/learn/Sd2NotifyScenes';
import { dispatch, estimates, foldReceipts, PLAN_REQUESTS, planIntents } from '../three/learn/Sd2NotifyModel';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const E = estimates();
const shared = dispatch(false, 600), sep600 = dispatch(true, 600), sep900 = dispatch(true, 900);
const plans = planIntents(PLAN_REQUESTS);

const FLOW = ['Requirements', 'Planning', 'Dispatch', 'Receipts', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="notification system flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Requirements and estimates',
    body: (
      <>
        <p className="lsn-definition">A <b>notification system</b> delivers messages to users across channels (push, email, SMS, in-app): it accepts events, applies user preferences and rate limits, queues work, sends through each channel's provider with retries, and tracks delivery.</p>
        <p><b>In plain words:</b> send each message to each person once, at a pace the email and phone providers allow.</p>
        <p>{`50 million notification intents a day is ${E.avg.toFixed(0)}/s on average; plan for a tenfold peak of ${E.peak.toFixed(0)}/s. At 400 bytes of log per intent that is ${E.gbPerDay} GB/day before deliveries, receipts and replicas.`}</p>
        <Tex block>{String.raw`\frac{50{,}000{,}000}{86{,}400} \approx 579\ /\text{s}, \qquad \times 10 \approx 5{,}787\ /\text{s}`}</Tex>
        <p>Transactional messages (password resets) and marketing campaigns get separate queue-age objectives. And the key misconception: a provider accepting the API call does not mean the person received the message.</p>
      </>
    ),
    stage: at(0, <Sd2DispatchMovie />),
    takeaway: '579/s average, 5,787/s peak; acceptance ≠ delivery.',
  },
  {
    title: 'Planning and durable identity',
    body: (
      <>
        <p>A planner consumes a domain event, checks preferences, and creates one <b>intent</b> per recipient and channel with a unique identity:</p>
        <Tex block>{String.raw`\text{key} = (\text{event\_id},\ \text{recipient\_id},\ \text{channel},\ \text{template\_version})`}</Tex>
        <p>{`Planning (e17, u3, email, 2) twice gives ${plans.filter(Boolean).length === 2 ? 'one new intent and one existing' : '?'}; (e17, u3, push, 2) is a legitimately new intent. Versioned templates keep a retry from rendering an edited template. Preferences are checked at planning and again just before dispatch, so an unsubscribe today stops yesterday's campaign.`}</p>
      </>
    ),
    stage: at(1, <Sd2ReceiptMovie />),
    takeaway: 'Deduplicate on (event, recipient, channel, template version).',
  },
  {
    title: 'Dispatch under a provider quota',
    body: (
      <>
        <p>{`The provider accepts 1,000/s and transactional traffic already uses 600/s. A 100,000-email campaign therefore drains in ${sep600.campaignDoneAt} s on the spare 400/s, or ${sep900.campaignDoneAt} s if transactional load is 900/s. Adding workers cannot beat the quota.`}</p>
        <p>{`Queue design decides who waits. In one shared FIFO, password resets sit behind the campaign for up to ${shared.worstTxWait} s. With separate priority queues per class and channel they wait ${sep600.worstTxWait} s.`}</p>
        <ul className="lsn-defs">
          <li style={def('#c2410c')}><b>Per class</b>Transactional never queues behind marketing.</li>
          <li style={def('#2563eb')}><b>Per channel</b>A slow SMS provider does not block email.</li>
        </ul>
      </>
    ),
    stage: at(2, <Sd2DispatchMovie />),
    takeaway: 'Drain time = backlog ÷ spare quota; separate queues by priority and channel.',
  },
  {
    title: 'Receipts, timeouts and recovery',
    body: (
      <>
        <p>{`A request that times out after sending is <unknown>, not failed: the provider may have accepted it. Use provider idempotency keys and reconcile before resending. Webhooks arrive duplicated and out of order: with last-write-wins the stored state ends as “${foldReceipts(false).state}”; with forward-only states it stays “${foldReceipts(true).state}”.`}</p>
        <p>Verify webhook signatures, store receipt IDs, and stop retrying expired messages: a reset code that expired should not arrive just because the queue recovered.</p>
      </>
    ),
    stage: at(3, <Sd2ReceiptMovie />),
    takeaway: 'Timeout = unknown; receipts only move state forward.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Estimate the load for 50 M notifications/day.</dt><dd>About 579/s average and 5,787/s at a tenfold peak, plus fan-out to channels.</dd></dl>
        <dl className="lsn-qa"><dt>How do you stop a marketing campaign from delaying password resets?</dt><dd>Separate priority queues (and per-channel queues) with their own workers and quota share.</dd></dl>
        <dl className="lsn-qa"><dt>100,000 queued, quota 1,000/s, 600/s already used. Drain time?</dt><dd>100,000 / 400 = 250 s; more workers do not help.</dd></dl>
        <dl className="lsn-qa"><dt>How do you avoid sending the same notification twice?</dt><dd>A unique intent key (event, recipient, channel, template version), provider idempotency keys, and reconciliation after ambiguous timeouts.</dd></dl>
        <dl className="lsn-qa"><dt>A late “accepted” webhook arrives after “delivered”. What happens?</dt><dd>Nothing: delivery states only move forward, so stale callbacks cannot regress them.</dd></dl>
      </>
    ),
    stage: at(4, <Sd2DispatchMovie />),
    takeaway: 'Durable intents, quota-aware priority queues, forward-only receipts.',
  },
];

export default function LcNotificationSystem({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
