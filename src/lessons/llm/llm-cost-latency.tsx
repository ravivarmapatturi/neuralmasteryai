import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  C, CACHE_HIT_S, CACHED, jaccard, latency, MixMovie, MODELS, PER_DAY, QUERIES, REQ, requestCost, RequestMovie, SEM_THRESHOLD, simulate,
} from '../three/llm/CostScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const $ = (x: number, d = 4) => `$${x.toFixed(d)}`;
const base = requestCost('large', false), pc = requestCost('large', true);
const lb = latency('large', false), lp = latency('large', true), ls = latency('small', true);
const s = [0, 1, 2, 3].map(simulate);
const L = MODELS.large, S = MODELS.small;

const FLOW = ['Where it goes', 'TTFT', 'Prompt cache', 'Response cache', 'Routing', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="cost latency flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Where the money and the seconds go',
    body: (
      <>
        <p className="lsn-definition"><b>LLM cost and latency</b> are driven by token counts and model size: cost is roughly input tokens × input price + output tokens × output price, and latency is time to first token plus time per output token × number of output tokens.</p>
        <p><b>In plain words:</b> we make answers cheaper and faster by reusing work we already did and sending easy questions to a smaller model.</p>
        <p>Our support bot answers {PER_DAY.toLocaleString()} questions a day. Each request sends a {REQ.system}-token system prompt (policies, tone, tool descriptions), {REQ.history} tokens of history and a {REQ.user}-token question, and gets back about {REQ.output} tokens.</p>
        <p>Prices below are <b>assumptions</b> shaped like typical API list prices, not any one vendor's: the large model costs ${L.inPerM} per million input tokens and ${L.outPerM} per million output tokens.</p>
        <Tex block>{String.raw`\text{cost} = \frac{${REQ.system + REQ.history + REQ.user} \times ${L.inPerM} + ${REQ.output} \times ${L.outPerM}}{10^6} = \$${base.total.toFixed(4)}`}</Tex>
        <p>That is {$(base.total * PER_DAY, 0)} a day. Output is only {Math.round((REQ.output / (REQ.output + REQ.system + REQ.history + REQ.user)) * 100)}% of the tokens but {Math.round((base.out / base.total) * 100)}% of the cost.</p>
      </>
    ),
    stage: at(0, <RequestMovie />),
    takeaway: 'Cost = input tokens × input price + output tokens × output price, per request, per day.',
  },
  {
    title: 'Latency: TTFT and time per token',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def(C.inp)}><b>TTFT</b>Time to first token: network and queueing overhead plus reading (prefilling) the prompt. Assumed {L.overheadS} s + tokens ÷ {L.prefillTokS.toLocaleString()} per second.</li>
          <li style={def(C.out)}><b>TPOT</b>Time per output token once generation starts: assumed {L.tpotS * 1000} ms for the large model.</li>
        </ul>
        <Tex block>{String.raw`\text{total} = \text{TTFT} + n_{\text{out}} \times \text{TPOT} = ${lb.ttft.toFixed(2)} + ${REQ.output} \times ${L.tpotS} = ${lb.total.toFixed(2)}\text{ s}`}</Tex>
        <p>The user sees text after {lb.ttft.toFixed(2)} s if you <b>stream</b>, but waits {lb.total.toFixed(2)} s for the whole answer. Long answers are slow because decoding happens one token at a time; shorter answers are the most direct latency fix.</p>
      </>
    ),
    stage: at(1, <RequestMovie />),
    takeaway: 'Stream to cut perceived latency; cut output tokens to cut real latency.',
  },
  {
    title: 'Prompt caching',
    body: (
      <>
        <p>The {REQ.system}-token system prompt is identical on every request. With <b>prompt caching</b> (offered by major APIs and by vLLM/SGLang prefix caching) the provider keeps its computed KV cache, so repeated prefixes are billed at a discount (assumed 10%: ${L.cachedPerM}/M) and skip prefill.</p>
        <p>Per request: {$(base.total)} → {$(pc.total)}. TTFT: {lb.ttft.toFixed(2)} s → {lp.ttft.toFixed(2)} s. Per day: {$(s[0].perDay, 0)} → {$(s[1].perDay, 0)}. The only work is ordering the prompt so the stable part comes first and the changing part last.</p>
      </>
    ),
    stage: at(2, <RequestMovie cached />),
    takeaway: 'Put the stable prefix first; repeated prefixes get cheaper and faster.',
  },
  {
    title: 'Exact and semantic response caches',
    body: (
      <>
        <p>Many support questions repeat. A <b>response cache</b> stores the final answer and returns it without calling the model ({CACHE_HIT_S * 1000} ms, $0).</p>
        <ul className="lsn-defs">
          <li style={def(C.hit)}><b>Exact cache</b>Same text after lower-casing. In our 20-query sample: {s[2].count('exact')} hits against {CACHED.length} cached questions.</li>
          <li style={def(C.sem)}><b>Semantic cache</b>A similar question counts as a hit. Real systems compare embeddings; we use word overlap (Jaccard) ≥ {SEM_THRESHOLD} as a stand-in: {s[2].count('semantic')} more hits, such as "what are your hours".</li>
        </ul>
        <p>Cost drops to {$(s[2].perDay, 0)} a day and the median latency to {s[2].p50.toFixed(2)} s. The danger is a false hit: "can i get a refund please" scored only {jaccard('can i get a refund please', 'how do i get a refund').toFixed(2)} and missed, but a threshold set too low would serve a refund answer to a different question. Cache only answers that do not depend on the user's account.</p>
      </>
    ),
    stage: at(3, <MixMovie start={2} />),
    takeaway: 'Cache answers to repeated questions; tune the similarity threshold against false hits.',
  },
  {
    title: 'Model routing, and what did not improve',
    body: (
      <>
        <p>A <b>router</b> sends easy questions to a cheaper, faster model. Our rule is deliberately simple: 6 words or fewer goes to the small model (${S.inPerM}/M in, ${S.outPerM}/M out, {S.tpotS * 1000} ms per token, {ls.total.toFixed(2)} s per answer). Production routers use a small classifier and are checked with evals.</p>
        <ol className="lsn-steps">
          <li>Baseline: {$(s[0].perDay, 0)}/day, p95 {s[0].p95.toFixed(2)} s.</li>
          <li>+ prompt cache: {$(s[1].perDay, 0)}/day, p95 {s[1].p95.toFixed(2)} s.</li>
          <li>+ response caches: {$(s[2].perDay, 0)}/day, p95 {s[2].p95.toFixed(2)} s.</li>
          <li>+ router: {$(s[3].perDay, 0)}/day ({Math.round((1 - s[3].perDay / s[0].perDay) * 100)}% less), p95 {s[3].p95.toFixed(2)} s.</li>
        </ol>
        <p>Be honest about the p95 (the latency 95% of requests beat): it barely moved. The slowest requests are the {s[3].count('large')} hard questions that still need the large model and a long answer. Fixing the tail needs shorter outputs, streaming, or a faster large model, not caching.</p>
      </>
    ),
    stage: at(4, <MixMovie start={3} />),
    takeaway: 'Caching and routing slash average cost; the p95 tail is set by the hardest requests.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>Estimate the daily cost of this bot.</dt>
        <dd>{REQ.system + REQ.history + REQ.user} input × ${L.inPerM}/M + {REQ.output} output × ${L.outPerM}/M = {$(base.total)} per request, × {PER_DAY.toLocaleString()} = {$(s[0].perDay, 0)} per day (under the stated prices).</dd>
        <dt>What are TTFT and TPOT?</dt>
        <dd>Time to first token (overhead + prefill of the prompt) and time per output token. Total = TTFT + output tokens × TPOT; here {lb.ttft.toFixed(2)} + {REQ.output} × {L.tpotS} = {lb.total.toFixed(2)} s.</dd>
        <dt>Prompt cache vs semantic cache?</dt>
        <dd>Prompt caching reuses the computed prefix of a prompt inside the model call (cheaper input, lower TTFT). A semantic cache skips the model entirely for a similar earlier question, at the risk of false hits.</dd>
        <dt>How would you cut cost by 80% without hurting quality?</dt>
        <dd>Stable prefix first for prompt caching, response caching for repeated questions, a router to a small model for easy ones, all gated by evals. In our sample that took {$(s[0].perDay, 0)} to {$(s[3].perDay, 0)} a day.</dd>
        <dt>Why might p95 not improve?</dt>
        <dd>Optimisations help the easy majority; the tail is long answers from the large model. Here p95 stayed at {s[3].p95.toFixed(2)} s over {QUERIES.length} queries.</dd>
      </dl>
    ),
    stage: at(5, <MixMovie start={3} />),
    takeaway: 'Know the formula, cache the prefix, cache answers, route easy queries, watch the tail.',
  },
];

export default function CostLatency({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
