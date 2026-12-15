import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { miscDepthGrad, miscLayerCost } from '../three/learn/MiscTimelineMath';
import { MiscDepthMovie, MiscLineageMovie, MiscPathMovie } from '../three/learn/MiscTimelineScenes';

const D20 = miscDepthGrad(20), D100 = miscDepthGrad(100);
const ratio = (n: number) => { const c = miscLayerCost(n); return (c.attn / c.rnn).toFixed(1); };

const FLOW = ['Lineage', 'AlexNet → ResNet', 'Seq2Seq → Transformer', 'The rest', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="paper timeline flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'A lineage, not a list',
    body: (
      <>
        <p className="lsn-definition">The <b>paper timeline</b> is the chain of landmark AI papers in which each one fixed a specific <b>limitation</b> of an earlier one: deeper networks, longer-range sequence models, pre-training, scale, alignment and reasoning.</p>
        <p><b>In plain words:</b> every famous paper solved one problem the previous one left open, so reading them in order explains why today's models look the way they do.</p>
        <p>Topics on this site are grouped by category for learning. The timeline reconnects them by time: AlexNet (2012), GAN and Seq2Seq (2014), ResNet (2015), Transformer (2017), BERT (2018), ViT, GPT-3 and DDPM (2020), ChatGPT (2022), Llama (2023), RAG and agents (2023-24), reasoning models and GRPO (2024-25).</p>
        <p>Each link is a direct answer to a specific limitation of what came before. Step through the papers: every node names what it answered and what it left open.</p>
      </>
    ),
    stage: at(0, <MiscLineageMovie />),
    takeaway: 'Read each paper as the answer to its predecessor’s open problem.',
  },
  {
    title: 'AlexNet → ResNet: depth needs an identity path',
    body: (
      <>
        <p>AlexNet showed depth helps; much deeper plain networks then got worse, even on training data. Backprop multiplies one gain per layer, so a typical gain below 1 shrinks the signal exponentially. ResNet adds the input back:</p>
        <Tex block>{String.raw`y = x + F(x) \;\Rightarrow\; \frac{\partial y}{\partial x} = I + \frac{\partial F}{\partial x}`}</Tex>
        <p>{`With layer gains drawn from U(0.6, 1.0), the gradient reaching layer 1 is ${D20.plain.toExponential(1)} after 20 plain layers and ${D100.plain.toExponential(1)} after 100. With residual layers it stays at ${D20.res.toFixed(2)} and ${D100.res.toFixed(2)}.`}</p>
      </>
    ),
    stage: at(1, <MiscDepthMovie />),
    takeaway: 'Residual connections keep a gain-1 path through any depth.',
  },
  {
    title: 'Seq2Seq → Transformer: constant path length',
    body: (
      <>
        <p>Seq2Seq squeezed a sentence into one context vector, and in an RNN the first token reaches the n-th only after n − 1 sequential steps. Attention, first added to Seq2Seq and then made the whole model, connects every pair in one step and runs all positions in parallel.</p>
        <p>{`The price is quadratic: at d = 512 a self-attention layer costs ${ratio(512)}× a recurrent layer at n = 512 tokens, ${ratio(2048)}× at 2,048 and ${ratio(8192)}× at 8,192. That limitation is what FlashAttention, linear attention and state-space models answer next.`}</p>
      </>
    ),
    stage: at(2, <MiscPathMovie />),
    takeaway: 'O(1) path, parallel training, O(n²) cost: the next open problem.',
  },
  {
    title: 'The rest of the chain',
    body: (
      <>
        <p>The Transformer was encoder-decoder for translation: BERT kept the encoder for understanding, GPT the decoder for generation. ViT asked whether the recipe works on image patches: yes, given enough data. GPT-3 showed scale gives few-shot learning but was not reliably instructable; SFT + RLHF in ChatGPT fixed that. DDPM made diffusion work but slowly in pixel space; latent diffusion moved it to a compressed space. Frozen knowledge and no actions led to RAG and agents; RLHF's broad quality target narrowed to GRPO-style RL on verifiable reasoning.</p>
        <p>To place a new paper, ask which prior approach it changes, which limitation it answers, and which new one it leaves.</p>
      </>
    ),
    stage: at(3, <MiscLineageMovie />),
    takeaway: 'Prior approach, limitation answered, limitation left.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What problem did ResNet solve?</dt><dd>Degradation in very deep plain networks; residual connections give gradients an identity path.</dd></dl>
        <dl className="lsn-qa"><dt>Why did attention replace recurrence?</dt><dd>Constant path length between tokens and full parallelism across positions in training.</dd></dl>
        <dl className="lsn-qa"><dt>BERT vs GPT?</dt><dd>Encoder-only bidirectional pretraining for understanding vs decoder-only autoregressive pretraining for generation.</dd></dl>
        <dl className="lsn-qa"><dt>What did ChatGPT add over GPT-3?</dt><dd>Instruction following through supervised fine-tuning and RLHF.</dd></dl>
        <dl className="lsn-qa"><dt>Is a timeline a ranking?</dt><dd>No; chronology is not importance, and ideas usually have several predecessors.</dd></dl>
      </>
    ),
    stage: at(4, <MiscPathMovie />),
    takeaway: 'Depth, attention, halves of the Transformer, alignment, grounding.',
  },
];

export default function LcPaperTimeline({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
