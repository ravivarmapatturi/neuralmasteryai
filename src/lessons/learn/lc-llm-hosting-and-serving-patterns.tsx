import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { HostCostMovie, HostMemMovie, RouteMovie } from '../three/learn/OpsHostingScenes';
import { adapterGiB, costPerM, maxSeqs, memGiB, multiLora, route } from '../three/learn/OpsHostingSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const RR = route('round robin'), PA = route('prefix-aware');
const ML = multiLora(20);

const FLOW = ['API or host', 'GPU memory', 'Self-host cost', 'Many fine-tunes', 'Gateway', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="llm hosting and serving patterns flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'API or self-host?',
    body: (
      <>
        <p className="lsn-definition"><b>LLM hosting patterns</b> are the ways to run models in production: calling a provider API, serverless endpoints, dedicated GPU deployments with an inference engine, or edge and on-device models, chosen by cost, latency, privacy and scale.</p>
        <p><b>In plain words:</b> deciding whether to pay someone to run the model for you or run it on your own machines.</p>
        <p>A hosted API is the default: no GPUs, best models, pay per token. Self-host when data cannot leave, when an open-weight or fine-tuned model is the right one, when steady volume makes tokens cheaper, or when you need control over latency.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Stack</b>Weights → inference engine (vLLM, SGLang, TGI, llama.cpp) → OpenAI-compatible server → gateway → app.</li>
          <li style={def('#7c3aed')}><b>Serverless GPUs</b>Scale to zero, pay per second, cold starts of seconds to minutes.</li>
          <li style={def('#16a34a')}><b>Local</b>Ollama / LM Studio with GGUF on a laptop for development and private use.</li>
        </ul>
      </>
    ),
    stage: at(0, <HostCostMovie />),
    takeaway: 'Start with an API; self-host for data control, custom models or steady volume.',
  },
  {
    title: 'Sizing GPU memory',
    body: (
      <>
        <Tex block>{String.raw`\text{memory} = \underbrace{P \cdot \text{bytes}}_{\text{weights}} + \underbrace{N_{seq}\cdot T \cdot 2 L h_{kv} d \cdot \text{bytes}}_{\text{KV cache}}`}</Tex>
        <p>{`An 8B model is 15 GiB of BF16 weights and fits a 24 GB GPU easily. The problem is concurrency: 32 sequences of 8K tokens need ${memGiB(32, 8192).toFixed(0)} GiB in total. Keeping 10% headroom, a 24 / 40 / 80 GB GPU holds ${maxSeqs(24, 8192)}, ${maxSeqs(40, 8192)} and ${maxSeqs(80, 8192)} full 8K sequences; at 32K context only ${maxSeqs(24, 32768)}, ${maxSeqs(40, 32768)} and ${maxSeqs(80, 32768)}.`}</p>
      </>
    ),
    stage: at(1, <HostMemMovie />),
    takeaway: 'Weights decide whether it loads; KV cache decides how many users it serves.',
  },
  {
    title: 'What self-hosting costs',
    body: (
      <>
        <Tex block>{String.raw`\frac{\$}{\text{token}} = \frac{\text{GPU \$/hour}}{\text{peak tokens/s}\times 3600\times \text{utilization}}`}</Tex>
        <p>{`At $2.50 per GPU-hour and 2,500 tokens/s at full load: $${costPerM(1).toFixed(2)} per million output tokens at 100% busy, $${costPerM(0.5).toFixed(2)} at 50%, $${costPerM(0.1).toFixed(2)} at 10%. A GPU that looks cheap per hour is expensive per token when it idles, before redundancy, storage and people.`}</p>
      </>
    ),
    stage: at(2, <HostCostMovie />),
    takeaway: 'Utilization is the cost lever: measure useful tokens over the whole billed hour.',
  },
  {
    title: 'Many fine-tunes on one GPU',
    body: (
      <>
        <p>Unsloth, TRL or Axolotl produce a LoRA adapter or merged weights; an inference engine serves them. A rank-16 adapter on q, k, v, o of 32 layers is 2rd parameters per matrix:</p>
        <p>{`${(adapterGiB() * 1024).toFixed(0)} MiB per adapter. Twenty customer fine-tunes as separate models need ${ML.separate.toFixed(0)} GiB of weights; one base plus 20 adapters needs ${ML.shared.toFixed(1)} GiB. vLLM (--enable-lora) and S-LoRA batch requests for different adapters together.`}</p>
      </>
    ),
    stage: at(3, <HostMemMovie />),
    takeaway: 'One base model, many adapters, selected per request.',
  },
  {
    title: 'The gateway and LLM-aware load balancing',
    body: (
      <>
        <p>A gateway centralises credentials, routing and fallbacks, per-team budgets, logging with cost, prompt versions, and batch traffic.</p>
        <p>{`Round robin assumes requests cost the same; LLM requests do not, and their prefixes are cached per replica. In the simulation 8 tenants with 2,000-token system prompts share 4 replicas that each cache 2 prefixes. Round robin hits the cache ${(RR.hitRate * 100).toFixed(1)}% of the time (${(RR.prefillPerReq * 1000).toFixed(0)} ms prefill per request); routing by tenant hits ${(PA.hitRate * 100).toFixed(1)}% (${(PA.prefillPerReq * 1000).toFixed(0)} ms).`}</p>
        <p>Monitor what users feel: TTFT and time per output token percentiles, plus errors and cost per request.</p>
      </>
    ),
    stage: at(4, <RouteMovie />),
    takeaway: 'Route by prefix and by outstanding tokens, not round robin.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How do you size a GPU for an 8B model?</dt><dd>Weights (~15 GiB in BF16) plus KV cache per concurrent sequence (128 KiB/token for GQA), with headroom; concurrency usually decides.</dd></dl>
        <dl className="lsn-qa"><dt>Why can self-hosting cost more than an API?</dt><dd>You pay for idle hours; cost per token scales with 1/utilization.</dd></dl>
        <dl className="lsn-qa"><dt>How do you serve 100 customer fine-tunes?</dt><dd>One base model with multi-LoRA serving; adapters are tens of MB and can be batched together.</dd></dl>
        <dl className="lsn-qa"><dt>Why is round robin poor for LLMs?</dt><dd>Request costs vary 100× and prefix caches are per replica; route by least outstanding tokens and by shared prefix.</dd></dl>
        <dl className="lsn-qa"><dt>What does an AI gateway do?</dt><dd>Holds provider keys, routes and falls back, enforces budgets, logs tokens and cost, resolves prompt versions.</dd></dl>
      </>
    ),
    stage: at(5, <RouteMovie />),
    takeaway: 'Memory maths, utilization, multi-LoRA, prefix routing, gateway.',
  },
];

export default function LlmHosting({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
