import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AttnMovie, LAYER_ROWS, NormMovie, ParamMovie, P } from '../three/learn/LayersScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const n = (v: number) => v.toLocaleString('en-US');
const row = (s: string) => n(LAYER_ROWS.find((r) => r.name.startsWith(s))!.v);

const FLOW = ['Read a layer', 'Linear & Embedding', 'Conv & RNN', 'Attention', 'Normalization', 'Regularization', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="nn layers reference flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'How to read a layer',
    body: (
      <>
        <p className="lsn-definition">A <b>neural-network layer</b> is a building block that transforms its input tensor with learned parameters: dense (fully connected), convolution, recurrent, attention, normalization, dropout and embedding layers, stacked to form a model.</p>
        <p><b>In plain words:</b> every layer is a small function with a shape in, a shape out and some learned numbers; knowing those three facts per layer lets you read any architecture.</p>
        <p>Three questions describe any layer well enough to use it:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>What does it compute?</b>The formula from input to output.</li>
          <li style={def('#16a34a')}><b>What shapes?</b>PyTorch layouts: (B, d), (B, C, H, W), (B, T, d). Most model bugs are shape mismatches.</li>
          <li style={def('#dc2626')}><b>How many parameters?</b>Memory footprint, and with input size, compute.</li>
        </ul>
        <p>One distinction runs through everything: some layers share weights across positions (convolutions, recurrent cells, attention projections), so their size does not depend on input length or resolution.</p>
      </>
    ),
    stage: at(0, <ParamMovie />),
    takeaway: 'Formula, shapes, parameter count.',
  },
  {
    title: 'Core blocks: Linear and Embedding',
    body: (
      <>
        <Tex block>{String.raw`y = Wx + b,\quad W\in\mathbb R^{d_\text{out}\times d_\text{in}}, \quad \text{params} = d_\text{in}d_\text{out} + d_\text{out}`}</Tex>
        <p>{`Linear(512, 256) has ${row('Linear')} parameters. An Embedding is a V×d lookup table: 32,000 × 512 = ${row('Embedding')}, often the largest single tensor in a small language model. Flatten bridges feature maps to a linear head (no parameters).`}</p>
        <p>The stage computes every count from its formula; all ten match the PyTorch numbers printed on the Learn page.</p>
      </>
    ),
    stage: at(1, <ParamMovie />),
    takeaway: 'Linear: d_in·d_out + d_out. Embedding: V·d.',
  },
  {
    title: 'Convolution, pooling, recurrence',
    body: (
      <>
        <p>{`Conv: C_out·C_in·k^dims + C_out, e.g. Conv2d(3, 64, 3) = ${row('Conv2d')}, Conv1d(64, 128, 5) = ${row('Conv1d')}. Depthwise (groups = C): ${row('depthwise')}. Transposed conv upsamples: ${row('ConvT')}. Pooling has none.`}</p>
        <p>{`Recurrent: RNN h(d_in + h) + 2h with PyTorch's two biases. LSTM has four gate sets: ${row('LSTM')} for 128→256; GRU three: ${row('GRU')}, about 3/4 of the LSTM.`}</p>
        <Tex block>{String.raw`n_\text{out} = \lfloor (n + 2p - k)/s \rfloor + 1`}</Tex>
      </>
    ),
    stage: at(2, <ParamMovie />),
    takeaway: 'LSTM = 4 gate sets, GRU = 3; conv size is independent of image size.',
  },
  {
    title: 'Attention layers',
    body: (
      <>
        <Tex block>{String.raw`\text{Attention}(Q,K,V) = \text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V`}</Tex>
        <p>{`Each row of the weight matrix is a distribution over what to read. A causal mask sets future scores to −∞, so decoders cannot peek. Multi-head attention with d = 512 has four d×d projections plus biases: ${n(P.mha(512))} parameters, whatever the sequence length.`}</p>
        <p>Cross-attention takes Q from one sequence and K, V from another. Position is injected separately (sinusoidal, learned, or RoPE). A transformer block = attention + feed-forward (4d or SwiGLU), each with a residual and a norm.</p>
      </>
    ),
    stage: at(3, <AttnMovie />),
    takeaway: 'Attention weights are rows of a softmax; masks zero the future.',
  },
  {
    title: 'Normalization layers',
    body: (
      <>
        <p>All of them compute (x − mean)/std and then a learned scale γ and shift β; they differ only in which values share the statistics.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>BatchNorm</b>per feature, across the batch: depends on other examples, uses running averages at inference. CNN default.</li>
          <li style={def('#16a34a')}><b>LayerNorm</b>per example, across features: identical in train and eval. Transformer default; RMSNorm drops the mean.</li>
          <li style={def('#f59e0b')}><b>Group / Instance</b>per example, over channel groups: small batches, style transfer.</li>
        </ul>
        <p>{`LayerNorm(512) has ${row('LayerNorm')} parameters: γ and β.`}</p>
      </>
    ),
    stage: at(4, <NormMovie />),
    takeaway: 'Same formula, different axis: batch (BN) or features (LN).',
  },
  {
    title: 'Regularization and utility layers',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>Dropout</b>: zero with probability p, scale by 1/(1−p); off at inference (call <code>model.eval()</code>).</li>
          <li><b>Softmax</b>: last step of classifiers and attention; fuse with the loss.</li>
          <li><b>Activations</b>: elementwise, no parameters.</li>
          <li><b>Residual</b> y = x + F(x): wiring, not weights; needs matching shapes.</li>
          <li><b>Graph layers</b>: aggregate neighbours with shared weights.</li>
        </ol>
      </>
    ),
    stage: at(5, <AttnMovie />),
    takeaway: 'Most utility layers have no parameters but change training behaviour.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Parameters of Linear(1024, 4096)?</dt><dd>1024·4096 + 4096 = 4,198,400.</dd></dl>
        <dl className="lsn-qa"><dt>Why does an LSTM have 4× the RNN's weights?</dt><dd>Forget, input and output gates plus the candidate each have their own input and recurrent matrices and biases.</dd></dl>
        <dl className="lsn-qa"><dt>BatchNorm vs LayerNorm?</dt><dd>BN normalises each feature across the batch (batch-dependent, running stats at eval); LN normalises each example across features (batch-independent).</dd></dl>
        <dl className="lsn-qa"><dt>How does a causal mask work?</dt><dd>Scores for future positions are set to −∞ before the softmax, so their weights are exactly 0.</dd></dl>
        <dl className="lsn-qa"><dt>Parameters of MultiheadAttention(512, 8)?</dt><dd>4·(512² + 512) = 1,050,624; the head count does not change it.</dd></dl>
      </>
    ),
    stage: at(6, <NormMovie />),
    takeaway: 'Know the formula, the shapes and the count for every layer you use.',
  },
];

export default function NnLayersLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
