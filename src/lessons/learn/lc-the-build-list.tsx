import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { miscAttnPeak, miscBpe } from '../three/learn/MiscBuildMath';
import { MiscAttnScaleMovie, MiscBpeMovie } from '../three/learn/MiscBuildScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const B = miscBpe();

const FLOW = ['Fifteen builds', 'BPE tokenizer', 'Attention √d_k', 'Blocks to systems', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="the build list flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Fifteen builds, each with a "done when"',
    body: (
      <>
        <p className="lsn-definition">The <b>build list</b> is an ordered set of fifteen <b>from-scratch projects</b> (from a tokenizer and attention up to full systems), each with a concrete <b>"done when"</b> test you can check.</p>
        <p><b>In plain words:</b> you learn a model best by building its parts yourself, in an order where each project reuses the last, and stopping each one only when its test passes.</p>
        <p>The build list orders from-scratch projects so each uses the ideas before it, and gives each a checkable target instead of open-ended exploration.</p>
        <ul className="lsn-defs">
          <li style={def('#0f766e')}><b>Foundations</b>Array ops with broadcasting, an autodiff engine, an MLP that learns XOR, a CNN that matches a framework's output exactly.</li>
          <li style={def('#a855f7')}><b>Language models</b>BPE tokenizer, self-attention, a Transformer block, a small GPT, LoRA.</li>
          <li style={def('#2563eb')}><b>Systems</b>Vector database, RAG pipeline, ReAct agent, inference server with batching and a KV cache, data-parallel trainer.</li>
        </ul>
        <p>Two of them are run on the stage so you can see what "done" means.</p>
      </>
    ),
    stage: at(0, <MiscBpeMovie />),
    takeaway: 'Ordered by dependency; every build has a concrete finish line.',
  },
  {
    title: 'Build 5: a BPE tokenizer',
    body: (
      <>
        <p>Count adjacent symbol pairs across the corpus, merge the most frequent into a new token, repeat until the vocabulary reaches its target size.</p>
        <p>{`On 10 words (low ×3, lower, lowest, newer ×2, wider, new ×2) with an end-of-word marker, the corpus starts at ${B.start} symbols. The first merges are ${B.merges.slice(0, 4).map((m) => m.pair).join(', ')}; after ${B.merges.length} merges it is ${B.merges[B.merges.length - 1].tokens} tokens, and "newer" is encoded as ${B.final[5].join(' ')}.`}</p>
        <p>Done when a new string encodes into your vocabulary and decodes back to exactly the original.</p>
      </>
    ),
    stage: at(1, <MiscBpeMovie />),
    takeaway: 'Greedy pair merges; round-trip encode/decode is the test.',
  },
  {
    title: 'Build 6: why attention divides by √d_k',
    body: (
      <>
        <Tex block>{String.raw`\text{Attention}(Q,K,V) = \text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V`}</Tex>
        <p>{`For random unit-variance vectors, q·k has variance d_k. Without the scale the softmax saturates as d_k grows: over 400 trials the largest of 8 weights averages ${miscAttnPeak(4, false).toFixed(2)} at d_k = 4, ${miscAttnPeak(64, false).toFixed(2)} at 64 and ${miscAttnPeak(512, false).toFixed(2)} at 512. Scaled, it stays near ${miscAttnPeak(512, true).toFixed(2)} at every size.`}</p>
        <p>Done when you can explain this from your own implementation: near one-hot softmax passes almost no gradient to the other keys.</p>
      </>
    ),
    stage: at(2, <MiscAttnScaleMovie />),
    takeaway: 'Scaling keeps score variance at 1 and the softmax trainable.',
  },
  {
    title: 'From blocks to systems',
    body: (
      <>
        <p>Stack attention with an MLP, residuals and LayerNorm (build 7), add causal masking and train on a small corpus (build 8), then freeze it and train low-rank adapters (build 9). The systems builds reuse earlier ones: your vector store feeds your RAG pipeline, your RAG pipeline feeds your agent, and your KV cache and batching become the inference server.</p>
        <p>Build 14 checks itself: N data-parallel workers with your own all-reduce must reproduce single-worker training, because averaging gradients over shards equals the gradient over the whole batch.</p>
      </>
    ),
    stage: at(3, <MiscAttnScaleMovie />),
    takeaway: 'Each system build is assembled from earlier builds.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How does BPE pick each merge?</dt><dd>The most frequent adjacent pair in the current tokenisation of the corpus.</dd></dl>
        <dl className="lsn-qa"><dt>Why divide attention scores by √d_k?</dt><dd>q·k variance grows with d_k; unscaled scores saturate the softmax and kill gradients.</dd></dl>
        <dl className="lsn-qa"><dt>How do you verify a hand-written convolution?</dt><dd>Match a framework's output exactly on the same input and kernel.</dd></dl>
        <dl className="lsn-qa"><dt>How do you test a data-parallel trainer?</dt><dd>N workers with all-reduce must match single-worker training on the same global batch.</dd></dl>
      </>
    ),
    stage: at(4, <MiscBpeMovie />),
    takeaway: 'Concrete targets turn builds into proof of understanding.',
  },
];

export default function LcTheBuildList({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
