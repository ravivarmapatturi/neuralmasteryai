import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DepthMovie, LOOPS, LoopMovie, REACHED, RNN, RnnMovie, depthAt } from '../three/learn/LoopedScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const n = (v: number) => v.toLocaleString('en-US');

const FLOW = ['The arc', 'RNNs', 'Transformers', 'Looped', 'RLT', 'Evidence', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="recurrent looped transformers flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'The arc in one picture',
    body: (
      <>
        <p className="lsn-definition">A <b>recurrent neural network (RNN)</b> processes a sequence one step at a time, carrying a hidden state forward. A <b>looped transformer</b> reuses the same transformer block repeatedly, like recurrence in depth, so the model can spend more computation per input without adding parameters.</p>
        <p><b>In plain words:</b> a looped transformer runs the same block again and again on its own output, so it can think for more steps without adding more weights.</p>
        <ul className="lsn-defs">
          <li style={def('#dc2626')}><b>RNN</b>one running summary: sequential, and gradients fade over distance.</li>
          <li style={def('#64748b')}><b>Transformer</b>no chain: every token attends to every other in parallel, but depth per token is fixed by the layer count.</li>
          <li style={def('#2563eb')}><b>Looped Transformer</b>reuse one block several times: more depth, same parameters.</li>
          <li style={def('#16a34a')}><b>RLT</b>carry the looping state across tokens, so depth grows with context.</li>
        </ul>
      </>
    ),
    stage: at(0, <DepthMovie />),
    takeaway: 'Each step trades parallelism, memory and depth differently.',
  },
  {
    title: 'What RNNs got right, and where they broke',
    body: (
      <>
        <Tex block>{String.raw`h_t = \tanh(W_h h_{t-1} + W_x x_t + b)`}</Tex>
        <p>One fixed-size summary handles any length, but step t needs step t − 1 (no parallelism), and backpropagation multiplies by W·tanh′ at every step.</p>
        <p>{`On the stage a scalar tanh RNN runs 50 steps. With w = ${RNN[1].w}, the gradient reaching step 0 is ${RNN[1].g[0].toExponential(1)}; with w = ${RNN[0].w} it is ${RNN[0].g[0].toExponential(1)}. Even w = ${RNN[2].w} gives ${RNN[2].g[0].toExponential(1)}, because saturated tanh slopes shrink it anyway.`}</p>
        <p>LSTM, GRU and attention-augmented seq2seq patched this without removing the chain.</p>
      </>
    ),
    stage: at(1, <RnnMovie />),
    takeaway: 'Sequential and fading: the two costs of the RNN chain.',
  },
  {
    title: 'What Transformers fixed, and the fixed-depth ceiling',
    body: (
      <>
        <p>Self-attention removes the chain: every token reaches every other in one parallel step. The well-known cost is O(n²). The less-discussed one: every token gets the same fixed number of sequential layers, 48 in a 48-layer model, however hard the problem.</p>
        <p>Reasoning models work around it from outside, by generating chain-of-thought tokens: more tokens, more forward passes.</p>
      </>
    ),
    stage: at(2, <DepthMovie />),
    takeaway: 'Parallel and direct, but compute depth per token is capped.',
  },
  {
    title: 'Looped Transformers: reuse one block',
    body: (
      <>
        <p>Universal Transformers (2018) replace N distinct blocks with one block applied N times:</p>
        <Tex block>{String.raw`z^{(k)} = \text{Block}(z^{(k-1)}), \qquad k = 1, \dots, N`}</Tex>
        <p>{`Why looping the same function helps: some tasks need iterative steps. On the stage one "block" does one hop of reachability on a 14-node graph. ${LOOPS[0]} loops reach ${REACHED[0]} nodes, ${LOOPS[1]} reach ${REACHED[1]}, ${LOOPS[2]} reach all ${REACHED[2]}: the far end is 11 hops away, and no fixed-depth model shallower than that can get there.`}</p>
        <p>Looping saves parameters, not compute: N passes still cost N passes.</p>
      </>
    ),
    stage: at(3, <LoopMovie />),
    takeaway: 'Same weights, more passes: depth can match the problem.',
  },
  {
    title: 'RLT: looping across every token',
    body: (
      <>
        <p>The Recurrent Looped Transformer (Zhang, 2026) pairs a parallel causal <b>encoder</b> (a KV memory) with a recurrent <b>decoder</b> that never resets between tokens, across the prompt/response boundary too.</p>
        <p>{`With 48-layer stacks, the chain of sequential block evaluations behind token 1 is ${n(depthAt('rlt', 1))}, token 100 ${n(depthAt('rlt', 100))}, token 500 ${n(depthAt('rlt', 500))}, while per-token compute stays fixed. A Transformer stays at ${depthAt('transformer', 500)}.`}</p>
        <p>Carrying state through the prompt also removes a train/sample mismatch in RL fine-tuning, which is the paper's stated motivation.</p>
      </>
    ),
    stage: at(4, <DepthMovie />),
    takeaway: 'RLT: structural depth grows with context at fixed per-token cost.',
  },
  {
    title: 'What is and is not established',
    body: (
      <>
        <p><b>True by construction</b>: depth grows with context; the RL mismatch is removed; the encoder can be scheduled in parallel.</p>
        <p><b>Not shown yet</b>, and the paper says so: no measured throughput or scaling numbers, no evidence that the extra structural depth becomes useful reasoning, no head-to-head against Universal Transformers, Feedback Transformer or YOCO. The stage counts depth; it does not measure quality.</p>
        <p>The decoder's sequential state also brings back part of the RNN's training cost: it cannot be parallelised across tokens.</p>
      </>
    ),
    stage: at(5, <LoopMovie />),
    takeaway: 'A mechanism with real structural properties, not yet a measured win.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why do RNN gradients vanish?</dt><dd>Backprop multiplies by the recurrent Jacobian (w·tanh′) once per step; products of factors below 1 shrink exponentially.</dd></dl>
        <dl className="lsn-qa"><dt>What limit do Transformers keep?</dt><dd>A fixed number of sequential layers per token, regardless of problem difficulty; plus O(n²) attention.</dd></dl>
        <dl className="lsn-qa"><dt>What does looping a block buy and cost?</dt><dd>Depth without new parameters; compute still scales with the number of passes.</dd></dl>
        <dl className="lsn-qa"><dt>What is new in RLT?</dt><dd>The decoder's state persists across tokens, so the sequential chain grows with context at fixed per-token compute.</dd></dl>
        <dl className="lsn-qa"><dt>What has RLT not shown?</dt><dd>Measured efficiency, or that the extra depth turns into better reasoning.</dd></dl>
      </>
    ),
    stage: at(6, <RnnMovie />),
    takeaway: 'Chain → parallel → looped → looped across tokens.',
  },
];

export default function RecurrentLoopedLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
