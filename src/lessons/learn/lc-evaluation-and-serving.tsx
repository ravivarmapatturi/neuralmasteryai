import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MISC_GIB, miscCi, miscFit, miscKvBytes, miscSpecFormula, miscSpecSim } from '../three/learn/MiscServeMath';
import { MiscCiMovie, MiscKvMovie, MiscSpecMovie } from '../three/learn/MiscServeScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const pts = (v: number) => (v * 100).toFixed(1);
const gib = (c: number) => (miscKvBytes(c) / MISC_GIB).toFixed(1);

const FLOW = ['Hard to evaluate', 'Trust the number', 'KV cache', 'Batching', 'Speculative & quant', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="evaluation and serving flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Why evaluating an LLM is hard',
    body: (
      <>
        <p className="lsn-definition"><b>LLM evaluation</b> measures an LLM application's quality on fixed test cases with automatic metrics, human raters or LLM judges; <b>LLM serving</b> runs the model in production with batching, caching and autoscaling to meet latency and cost targets.</p>
        <p><b>In plain words:</b> an eval score is a noisy estimate, so report how uncertain it is; and serving speed is mostly decided by how much GPU memory each request's KV cache uses.</p>
        <p>A language model scores continuations by how often text like them appeared, not by whether they are true: the probability of an answer is a product of next-token choices,</p>
        <Tex block>{String.raw`P(x_{1:T}) = \prod_{t=1}^{T} P(x_t \mid x_{<t})`}</Tex>
        <p>So evaluation has to check outputs against something outside the model. Start with a task-specific set (50 well-chosen examples catch regressions), then grade it three ways:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Code</b>Exact match, unit tests, JSON schema: cheap and repeatable.</li>
          <li style={def('#a855f7')}><b>LLM judge</b>A strong model with a rubric; watch position, length and self-preference bias.</li>
          <li style={def('#ea580c')}><b>People</b>The ground truth for judges; slow and expensive.</li>
        </ul>
      </>
    ),
    stage: at(0, <MiscCiMovie />),
    takeaway: 'Likelihood is not truth; grade with code, judges and people.',
  },
  {
    title: 'How much to trust the number',
    body: (
      <>
        <p>v2 scores 70% on 50 questions, v1 scored 68%. The standard error of an accuracy is</p>
        <Tex block>{String.raw`\text{SE} = \sqrt{\frac{p(1-p)}{n}}`}</Tex>
        <p>{`At p = 0.7 the 95% half-width is ±${pts(miscCi(0.7, 50))} points at n = 50, ±${pts(miscCi(0.7, 100))} at 100 and ±${pts(miscCi(0.7, 900))} at 900. A 2-point gap on 50 questions is invisible. Paired comparison (same questions, both systems) narrows the interval further: the Learn page's bootstrap goes from (−4, +10) at 50 questions to (+2, +7) at 1,000.`}</p>
      </>
    ),
    stage: at(1, <MiscCiMovie />),
    takeaway: 'Width ∝ 1/√n; use paired tests before believing small gains.',
  },
  {
    title: 'The KV cache sets your batch size',
    body: (
      <>
        <p>Decoding is memory-bound: each token reads every weight once. An 8 B model in bf16 is 16 GB; at 3.35 TB/s that is about 200 reads a second per sequence. Batching reuses each read, but every sequence carries its keys and values:</p>
        <Tex block>{String.raw`\text{bytes/token} = 2 \times \text{layers} \times \text{KV heads} \times d_{\text{head}} \times \text{bytes}`}</Tex>
        <p>{`For Llama 3.1 8B that is 128 KiB per token: ${gib(4096)} GiB at 4K context, ${gib(32768)} GiB at 32K, ${gib(131072)} GiB at 128K. In the 64 GB left on an 80 GB GPU, ${miscFit(4096)} sequences of 4K fit, but only ${miscFit(131072)} of 128K.`}</p>
      </>
    ),
    stage: at(2, <MiscKvMovie />),
    takeaway: 'KV memory, not FLOPs, caps concurrent sequences.',
  },
  {
    title: 'Continuous batching and PagedAttention',
    body: (
      <>
        <p>Static batching waits for the longest answer, leaving finished slots idle. Continuous batching (Orca) reschedules after every decode step: finished sequences leave, waiting ones join.</p>
        <p>PagedAttention (vLLM) stores the KV cache in fixed blocks, 16 tokens say, allocated on demand through a block table, so memory is not reserved for the maximum length and shared prefixes can share blocks. Chunked prefill and prefix caching are the standard refinements.</p>
      </>
    ),
    stage: at(3, <MiscKvMovie />),
    takeaway: 'Schedule per step; allocate KV in pages, not max-length slabs.',
  },
  {
    title: 'Speculative decoding and quantization',
    body: (
      <>
        <p>A small draft model proposes k tokens; the target verifies them in one pass and keeps the accepted prefix plus one token of its own. With acceptance rate α:</p>
        <Tex block>{String.raw`E[\text{tokens per pass}] = \frac{1-\alpha^{k+1}}{1-\alpha}`}</Tex>
        <p>{`With k = 4: ${miscSpecFormula(0.6, 4).toFixed(2)} tokens at α = 0.6, ${miscSpecFormula(0.8, 4).toFixed(2)} at 0.8, ${miscSpecFormula(0.9, 4).toFixed(2)} at 0.9; the stage's 20,000 simulated passes give ${miscSpecSim(0.8, 4).mean.toFixed(2)} at 0.8. Rejection sampling keeps the output distribution identical to the target model.`}</p>
        <p>Quantization cuts bytes instead: FP8 is near-lossless on supporting hardware; 4-bit weight-only (GPTQ, AWQ) halves memory again, measure on your task, small models lose more. Guardrails around the model are classifiers too and need their own eval sets.</p>
      </>
    ),
    stage: at(4, <MiscSpecMovie />),
    takeaway: 'Speculation cuts latency without changing output; quantization cuts memory.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Your eval has ±9 points at 100 questions. How many for ±3?</dt><dd>About 900: width scales as 1/√n, so 3× narrower needs 9× more.</dd></dl>
        <dl className="lsn-qa"><dt>Why is decode memory-bound?</dt><dd>Each token does about 2 FLOPs per 2-byte weight read, far below the GPU's ~300 FLOPs-per-byte balance point.</dd></dl>
        <dl className="lsn-qa"><dt>KV cache size for Llama 3.1 8B at 128K?</dt><dd>128 KiB/token × 131,072 = 16 GiB per sequence, as big as the weights.</dd></dl>
        <dl className="lsn-qa"><dt>Does speculative decoding change quality?</dt><dd>No; verification by rejection sampling reproduces the target distribution exactly.</dd></dl>
        <dl className="lsn-qa"><dt>What does PagedAttention fix?</dt><dd>Fragmentation and over-reservation of KV memory; blocks are allocated on demand and can be shared.</dd></dl>
      </>
    ),
    stage: at(5, <MiscSpecMovie />),
    takeaway: 'Confidence intervals, KV math, batching, speculation.',
  },
];

export default function LcEvaluationAndServing({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
