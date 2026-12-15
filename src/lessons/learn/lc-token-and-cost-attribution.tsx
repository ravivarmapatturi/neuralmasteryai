import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BurnMovie, LedgerMovie, TtftMovie } from '../three/learn/CsxLedgerScenes';
import { CEILING, burn, latency, ledger, pageExample } from '../three/learn/CsxLedgerSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const ex = pageExample();
const none = ledger('no caching'), inc = ledger('incremental caching'), ts = ledger('timestamp in prompt');
const off = burn(false), on = burn(true);
const d = (v: number, k = 4) => `$${v.toFixed(k)}`;
const l1 = latency(false, 10), l2 = latency(true, 10);

const FLOW = ['Four prices', 'Ledger', 'Attribution', 'Burn alarms', 'Latency', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="token and cost attribution flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Four prices per turn',
    body: (
      <>
        <p className="lsn-definition"><b>Token and cost attribution</b> records the input and output tokens of every model call in a request or agent run and assigns their cost to the step, feature or user that caused it, so spending can be explained and reduced.</p>
        <p><b>In plain words:</b> every turn of a chatbot costs money, and this ledger shows where the money went and who caused the spike.</p>
        <p>An input token can be billed three ways: uncached, read from the prompt cache (about 90% off) or written to it (about 25% more). Output tokens cost about five times base input. A cost ledger has to keep all four buckets apart.</p>
        <Tex block>{String.raw`C = T_{\text{raw}} P_{\text{in}} + T_{\text{read}} P_{\text{read}} + T_{\text{write}} P_{\text{write}} + T_{\text{out}} P_{\text{out}}`}</Tex>
        <p>{`At $3 / $0.30 / $3.75 / $15 per million, the page's 10-turn refactoring example costs ${d(ex.cached)} with caching against ${d(ex.base)} without: ${(ex.saving * 100).toFixed(2)}% saved.`}</p>
      </>
    ),
    stage: at(0, <LedgerMovie />),
    takeaway: 'Meter raw input, cache reads, cache writes and output separately.',
  },
  {
    title: 'Watch the ledger grow turn by turn',
    body: (
      <>
        <p>{`In the movie each turn resends the whole growing context: a 4,000-token system prompt plus every earlier turn, ${none.inTok.toLocaleString('en-US')} input tokens over 10 turns. Without caching the session costs ${d(none.total)}, and each turn costs more than the last.`}</p>
        <p>{`With incremental caching, each turn reads the prefix it already paid for and writes only the new part: hit ratio ${(inc.hitRatio * 100).toFixed(1)}%, total ${d(inc.total)}, and later turns stay nearly flat.`}</p>
      </>
    ),
    stage: at(1, <LedgerMovie />),
    takeaway: 'Agents resend context every turn; caching turns quadratic cost into nearly linear.',
  },
  {
    title: 'Attribution: who broke the cache?',
    body: (
      <>
        <p>{`Stamp every span with tenant, team and feature so cost can be charged back. Then compare hit ratios by tenant. A team that puts a timestamp at the top of its system prompt changes the prefix on every call: nothing is ever read, everything is written at the premium rate, and the same session costs ${d(ts.total)}, more than no caching at all (${d(none.total)}) and ${(ts.total / inc.total).toFixed(1)}x the healthy cached cost.`}</p>
        <ul className="lsn-defs">
          <li style={def('#16a34a')}><b>Showback</b>Teams see their spend; nothing is billed internally.</li>
          <li style={def('#f59e0b')}><b>Chargeback</b>Spend is billed to the team's budget.</li>
        </ul>
      </>
    ),
    stage: at(2, <LedgerMovie />),
    takeaway: 'Per-tenant hit ratio finds prompt changes that silently break caching.',
  },
  {
    title: 'Burn velocity alarms',
    body: (
      <>
        <p>{`Daily budgets react too late to a runaway agent. Measure tokens per second each turn and convert to dollars per minute at the effective price. Normal turns burn $${off.out[0].f.toFixed(2)}/min; from turn 6 a loop burns $${off.out[5].f.toFixed(2)}/min. Without a breaker 12 turns cost ${d(off.total, 3)}. With a $${CEILING}/min ceiling, the breaker trips after turn ${on.trippedAt} and the total stops at ${d(on.total, 3)}.`}</p>
        <Tex block>{String.raw`V_t = \frac{\Delta \text{tokens}_t}{\Delta t}, \qquad F_t = V_t \cdot \bar P_{\text{eff}} \cdot 60`}</Tex>
      </>
    ),
    stage: at(3, <BurnMovie />),
    takeaway: 'Trip on rate, not on the monthly bill.',
  },
  {
    title: 'Latency: prefill vs decode',
    body: (
      <>
        <p>{`Time to first token is queueing plus prefill of the tokens not already cached. At turn 10 the context is ${l1.ctx.toLocaleString('en-US')} tokens: uncached, TTFT is ${l1.ttft.toFixed(2)} s; with the prefix cached only ${l2.uncached.toLocaleString('en-US')} new tokens are prefilled and TTFT is ${l2.ttft.toFixed(2)} s. Decoding 250 output tokens adds ${l1.decode.toFixed(1)} s either way.`}</p>
        <Tex block>{String.raw`\text{TTFT} \approx t_{\text{queue}} + \frac{T_{\text{uncached}}}{\text{prefill rate}}, \qquad t_{\text{decode}} = \frac{T_{\text{out}}}{\text{decode rate}}`}</Tex>
        <p>Profile the two phases separately: slow TTFT points at context size and caching, slow decode at output length and serving load.</p>
      </>
    ),
    stage: at(4, <TtftMovie />),
    takeaway: 'Caching cuts both the bill and the wait before the first token.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Cache hit ratio drops from 80% to 10%. Effect?</dt><dd>Input cost rises several times with no change in traffic; check for a changed prompt prefix.</dd></dl>
        <dl className="lsn-qa"><dt>Can caching cost more than not caching?</dt><dd>{`Yes, if every call writes and none read: ${d(ts.total)} vs ${d(none.total)} here.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why a velocity breaker instead of a budget?</dt><dd>{`A loop at $${off.out[5].f.toFixed(2)}/min can blow a budget between checks; the breaker stops it after one bad turn.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does prompt caching do to TTFT?</dt><dd>{`It skips prefill for the cached prefix: ${l1.ttft.toFixed(2)} s → ${l2.ttft.toFixed(2)} s at turn 10.`}</dd></dl>
        <dl className="lsn-qa"><dt>What metadata belongs on every span?</dt><dd>Tenant, team, feature, model, the four token buckets and the computed cost.</dd></dl>
      </>
    ),
    stage: at(5, <BurnMovie />),
    takeaway: 'Four buckets, per-tenant attribution, rate breakers, split latency.',
  },
];

export default function LcTokenAndCostAttribution({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
