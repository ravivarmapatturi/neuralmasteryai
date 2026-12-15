import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { BatchMovie, MemoryMovie, TimelineMovie } from '../three/learn/CsxCapacityScenes';
import { QWEN_72B, QWEN_7B, TRAFFIC, caseReport, kvBytesPerToken, peakOutTokS, peakReqS, prefillSeconds } from '../three/learn/CsxCapacitySim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const bf2 = caseReport('72B BF16 ×2'), fp8 = caseReport('72B FP8 ×2'), bf4 = caseReport('72B BF16 ×4'), s7 = caseReport('7B BF16 ×1');
const kib = (b: number) => `${(b / 1024).toFixed(0)} KiB`;
const n0 = (v: number) => Math.round(v).toLocaleString('en-US');
const f8 = fp8.p.fits ? fp8.p : undefined;
const pre72 = prefillSeconds(QWEN_72B, 2, TRAFFIC.prompt);

const FLOW = ['Tokens', 'Weights', 'KV cache', 'Decode', 'Prefill', 'GPUs + cost', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="llm capacity estimation flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Start from tokens',
    body: (
      <>
        <p className="lsn-definition"><b>LLM capacity estimation</b> calculates the hardware a model needs: weight memory (parameters × bytes per parameter), KV-cache memory (layers × KV heads × head dimension × tokens × bytes × 2), and the GPUs required to hit a target throughput and latency.</p>
        <p><b>In plain words:</b> to know how many graphics cards a chatbot needs, you count the words it reads and writes and check memory and speed limits.</p>
        <p>{`Everything in an LLM system is priced and limited in tokens. A support assistant gets ${TRAFFIC.perDay.toLocaleString('en-US')} requests a day, each a ${TRAFFIC.prompt.toLocaleString('en-US')}-token prompt and a ${TRAFFIC.output}-token answer. With a peak hour 3x the average, that is ${peakReqS.toFixed(1)} requests/s and ${n0(peakOutTokS)} output tokens/s, plus about ${n0(peakReqS * TRAFFIC.prompt)} prompt tokens/s.`}</p>
        <Tex block>{String.raw`\frac{200{,}000}{86{,}400} \times 3 \approx 6.9\ \text{req/s}, \qquad 6.9 \times 300 \approx 2{,}083\ \text{tok/s}`}</Tex>
        <p>Input and output are kept apart because prefill and decode are limited by different hardware. Check the largest request you accept too: one 30,000-token document needs as much memory as many ordinary chats.</p>
      </>
    ),
    stage: at(0, <MemoryMovie />),
    takeaway: 'Turn traffic into peak prompt and output tokens per second first.',
  },
  {
    title: 'Memory part one: the weights',
    body: (
      <>
        <p>{`Weights take parameters × bytes per parameter. An H100 has 80 GB; plan on 90%, 72 GB. Qwen2.5-72B in BF16 is ${bf2.p.weightsGb.toFixed(1)} GB, just over two GPUs' ${bf2.p.memoryGb} GB, so it needs four. In FP8 it is ${fp8.p.weightsGb.toFixed(1)} GB and fits on two with room to spare.`}</p>
        <Tex block>{String.raw`\text{weight bytes} = N_{\text{params}} \times \text{bytes/param}`}</Tex>
      </>
    ),
    stage: at(1, <MemoryMovie />),
    takeaway: 'Fitting the weights is the entry ticket, not the plan.',
  },
  {
    title: 'Memory part two: the KV cache sets the batch',
    body: (
      <>
        <p>{`Every earlier token's keys and values are cached in every layer. For the 72B model that is ${kib(kvBytesPerToken(QWEN_72B))} per token, for the 7B ${kib(kvBytesPerToken(QWEN_7B))}. One 2,300-token conversation on the 72B holds ${fp8.p.kvPerSeqGb.toFixed(2)} GB, so the memory left after FP8 weights fits a batch of ${f8?.batch} conversations; four BF16 GPUs fit ${bf4.p.fits ? bf4.p.batch : 0}; the 7B on one GPU fits ${s7.p.fits ? s7.p.batch : 0}.`}</p>
        <Tex block>{String.raw`\text{KV/token} = 2 \times L \times H_{kv} \times d_{head} \times \text{bytes} = 2 \cdot 80 \cdot 8 \cdot 128 \cdot 2`}</Tex>
        <p>Grouped-query attention (8 KV heads for 64 query heads) makes this 8x smaller than it would be. Paged allocation in vLLM usually fits more than this worst case.</p>
      </>
    ),
    stage: at(2, <MemoryMovie />),
    takeaway: 'Free memory ÷ KV per conversation = how many users at once.',
  },
  {
    title: 'Decoding is limited by memory bandwidth',
    body: (
      <>
        <p>{`Each new token requires reading all the weights once, plus every KV cache in the batch, with little arithmetic per byte. On two H100s (6.7 TB/s) the 72B FP8 model reads 72.7 GB per step: ${f8?.alone.toFixed(0)} tok/s for a lone user. One pass serves the whole batch, so at batch ${f8?.batch} each user gets ${f8?.perUser.toFixed(0)} tok/s while the system writes ${n0(f8?.total ?? 0)} tok/s.`}</p>
        <Tex block>{String.raw`t_{\text{step}} \approx \frac{W + B \cdot KV_{\text{seq}}}{\text{bandwidth}}`}</Tex>
        <p>{`At full memory each step reads about 72 GB per GPU, roughly 21 ms whatever the model: every full case here gives about ${f8?.perUser.toFixed(0)} tok/s per user. These are ceilings; real kernels reach 60 to 80% of peak bandwidth.`}</p>
      </>
    ),
    stage: at(3, <BatchMovie />),
    takeaway: 'Batching buys throughput with per-user speed; a full GPU decodes at about the same per-user rate.',
  },
  {
    title: 'Prefill is limited by compute',
    body: (
      <>
        <p>{`The prompt goes through the weights in one pass, so weights are read once for 2,000 tokens and arithmetic becomes the limit: about 2 FLOPs per parameter per token, 2.9 × 10^14 FLOPs. At 50% of 989 TFLOP/s on two GPUs that is ${pre72.toFixed(2)} s, most of the time to first token. The full answer then takes ${f8 ? (pre72 + 300 / f8.alone).toFixed(1) : ''} s alone or ${f8 ? (pre72 + 300 / f8.perUser).toFixed(1) : ''} s under full load.`}</p>
        <Tex block>{String.raw`\text{FLOPs}_{\text{prefill}} \approx 2 \times 72.7 \times 10^9 \times 2{,}000`}</Tex>
        <p>This is why engines chunk long prefills and sometimes run prefill and decode on separate GPUs. Past tens of thousands of tokens, attention's quadratic cost breaks the 2-FLOPs rule.</p>
      </>
    ),
    stage: at(4, <TimelineMovie />),
    takeaway: 'TTFT is compute-bound prefill; tokens/s is bandwidth-bound decode.',
  },
  {
    title: 'Putting it together: GPUs and cost',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#dc2626')}><b>72B BF16 × 2</b>{`Does not fit (${bf2.p.weightsGb.toFixed(1)} > ${bf2.p.memoryGb} GB).`}</li>
          <li style={def('#3b82f6')}><b>72B FP8 × 2</b>{`Batch ${f8?.batch}, ${n0(f8?.total ?? 0)} tok/s, $${fp8.dollarsPerM.toFixed(2)} per million output tokens.`}</li>
          <li style={def('#a855f7')}><b>72B BF16 × 4</b>{`Twice the GPUs and twice the throughput, same $${bf4.dollarsPerM.toFixed(2)} per million.`}</li>
          <li style={def('#16a34a')}><b>7B BF16 × 1</b>{`${n0(s7.p.fits ? s7.p.total : 0)} tok/s on one GPU, $${s7.dollarsPerM.toFixed(2)} per million.`}</li>
        </ul>
        <p>{`Peak demand of ${n0(peakOutTokS)} output tok/s fits in ${fp8.replicas} FP8 replica with headroom. GPU price is an assumption ($2.50/hour); check your provider.`}</p>
      </>
    ),
    stage: at(5, <MemoryMovie />),
    takeaway: 'Replicas = peak tokens ÷ tokens per replica; cost follows.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Does a 72B model fit on two H100s?</dt><dd>{`Not in BF16 (${bf2.p.weightsGb.toFixed(1)} GB of weights vs ${bf2.p.memoryGb} GB usable); in FP8 yes, with room for ${f8?.batch} conversations.`}</dd></dl>
        <dl className="lsn-qa"><dt>FP8 on the same fully loaded GPUs: faster per user?</dt><dd>About the same; the freed memory becomes more KV slots, so each step still reads about all of memory. You gain users, not speed.</dd></dl>
        <dl className="lsn-qa"><dt>Why is decode memory-bound and prefill compute-bound?</dt><dd>Decode reads all weights per token for a few tokens; prefill reads them once for thousands of tokens.</dd></dl>
        <dl className="lsn-qa"><dt>What sets the batch size?</dt><dd>{`(Usable memory − weights) ÷ KV bytes per conversation: ${kib(kvBytesPerToken(QWEN_72B))}/token × 2,300 tokens on the 72B.`}</dd></dl>
        <dl className="lsn-qa"><dt>How many GPUs for 2,083 output tok/s?</dt><dd>{`Two (one FP8 72B replica, ${n0(f8?.total ?? 0)} tok/s ceiling); add headroom for real kernel efficiency and the tail.`}</dd></dl>
      </>
    ),
    stage: at(6, <BatchMovie />),
    takeaway: 'Tokens, weights, KV cache, bandwidth, compute, replicas.',
  },
];

export default function LcLlmCapacityEstimation({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
