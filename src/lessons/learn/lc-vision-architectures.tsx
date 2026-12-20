import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { ResNetMovie, VggMovie, VitMovie } from '../three/learn/CnnVggScene';

const FLOW = ['Plain deep CNN', 'ResNet', 'Vision Transformer'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Vision architectures flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'A plain deep CNN: VGG-16',
    body: (
      <>
        <p className="lsn-definition">A <b>vision architecture</b> is the layer-by-layer design of a network for images. The main families are <b>plain deep CNNs</b> (VGG), <b>residual networks</b> (ResNet), which add skip connections, and <b>Vision Transformers</b> (ViT), which treat image patches as tokens.</p>
        <p><b>In plain words:</b> all of them turn a picture into a short list of numbers and then a class; they differ in how information travels through the layers.</p>
        <p>VGG-16 simply stacks 3×3 convolutions and pooling: each block keeps height and width and adds channels, each pool halves the size. It works, but making it much deeper stops helping: very deep plain networks become harder to train.</p>
      </>
    ),
    stage: at(0, <VggMovie />),
    takeaway: 'Plain CNN: conv blocks + pooling, 224×224×3 → 7×7×512 → classes.',
  },
  {
    title: 'ResNet: add the input back',
    body: (
      <>
        <p>A <b>residual block</b> computes F(x) with two convolutions and outputs x + F(x): the input skips around and is added back (purple arrows). If a block has nothing useful to add, it can learn F(x) ≈ 0 and pass x through unchanged, and the gradient has a direct path back through every skip.</p>
        <p>That is what let ResNet go from 18 to 152 layers and win ImageNet in 2015. ResNet-18 has four stages of two residual blocks each; every stage halves the height and width and doubles the channels: 56×56×64 → 28×28×128 → 14×14×256 → 7×7×512, then global average pooling to 512 numbers and a 1,000-class layer.</p>
      </>
    ),
    stage: at(1, <ResNetMovie />),
    takeaway: 'Residual block: y = x + F(x); skips let very deep networks train.',
  },
  {
    title: 'Vision Transformer: patches as tokens',
    body: (
      <>
        <p>A <b>Vision Transformer</b> drops convolutions after the first step. ViT-B/16 cuts the 224×224 image into 16×16-pixel patches: 14 × 14 = 196 patches. Each patch is flattened and mapped by one linear layer to a 768-number vector, a <b>token</b>. A learnable <b>[CLS]</b> token is added (197 tokens) together with position embeddings.</p>
        <p>The tokens then pass through 12 standard transformer layers, where every patch can attend to every other patch from the very first layer. The final [CLS] vector goes through a linear head to the 1,000 class scores. ViT needs more data than a CNN to learn what convolutions build in (locality), but scales very well.</p>
        <dl className="lsn-qa"><dt>Why do residual connections help?</dt><dd>The identity path lets gradients and information skip layers, so adding depth can never make the function harder to represent.</dd></dl>
        <dl className="lsn-qa"><dt>How many tokens does ViT-B/16 see for a 224×224 image?</dt><dd>196 patch tokens (14×14) plus 1 [CLS] token = 197.</dd></dl>
      </>
    ),
    stage: at(2, <VitMovie />),
    takeaway: 'ViT: 16×16 patches → 197 tokens of 768 → 12 transformer layers → [CLS] → classes.',
  },
];

export default function LcVisionArchitectures({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
