import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ATT, AttnMovie, EmbedMovie, PatchMovie } from '../three/llm/VitScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f2 = (v: number) => v.toFixed(2);

const FLOW = ['Patches', 'Embedding', 'Transformer', 'vs CNN', 'In LLMs', 'Interview'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="vision transformer flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'An image as a sequence of patches',
    body: (
      <>
        <p className="lsn-definition">A <b>vision transformer (ViT)</b> applies the transformer to images by cutting an image into fixed-size patches, embedding each patch as a token (plus a position embedding), and running standard self-attention over the patch tokens.</p>
        <p><b>In plain words:</b> we cut a picture into small squares and read them like words in a sentence.</p>
        <p>A transformer reads a sequence of tokens. The <b>Vision Transformer (ViT)</b> (Dosovitskiy et al. 2020) makes an image into such a sequence by cutting it into fixed-size square <b>patches</b> and treating each patch like a word.</p>
        <p>Our image is 8×8 pixels (a plus sign), cut into four 4×4 patches. Each patch is flattened into 16 numbers. A standard ViT-B/16 cuts a 224×224 colour image into 16×16 patches:</p>
        <Tex block>{String.raw`N = \left(\frac{224}{16}\right)^2 = 196 \text{ patches}, \qquad 16 \cdot 16 \cdot 3 = 768 \text{ numbers per patch}`}</Tex>
      </>
    ),
    stage: at(0, <PatchMovie />),
    takeaway: 'Patchify: an H×W image becomes (H/P)·(W/P) tokens.',
  },
  {
    title: 'Patch embedding and positions',
    body: (
      <>
        <p>Each flattened patch <Tex>{'x_p'}</Tex> is multiplied by one learned matrix <Tex>{'E'}</Tex>, shared by all patches, to get a d-dimensional token. A learned position vector is added so the model knows where each patch came from:</p>
        <Tex block>{String.raw`z_0 = \big[\,x_{\text{cls}};\; x_p^1 E;\; x_p^2 E;\;\dots;\; x_p^N E\,\big] + E_{\text{pos}}`}</Tex>
        <p>The stage shows the real numbers with d = 4. A special learned <b>[CLS]</b> token is put in front, exactly as in BERT; its final output represents the whole image. In code, the patch projection is a single convolution with kernel size = stride = patch size.</p>
      </>
    ),
    stage: at(1, <EmbedMovie />),
    takeaway: 'Token = E·(flattened patch) + position; a [CLS] token collects the image summary.',
  },
  {
    title: 'The rest is a standard transformer',
    body: (
      <>
        <p>From here a ViT is an ordinary transformer encoder: multi-head self-attention and MLP blocks with residuals and layer norm, the same block as in text models. No convolutions, no pooling.</p>
        <p>{`Every patch can attend to every other patch from the first layer. On the stage, [CLS] attends to the four patches with weights ${ATT.map(f2).join(', ')} (computed from the toy tokens). Finally a linear head on the [CLS] output predicts the class.`}</p>
      </>
    ),
    stage: at(2, <AttnMovie />),
    takeaway: 'Patches + position → transformer encoder → linear head on [CLS].',
  },
  {
    title: 'ViT vs CNN: inductive bias and data',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>CNN</b>Built-in assumptions (locality, translation equivariance): learns well from modest data.</li>
          <li style={def('#b45309')}><b>ViT</b>Few built-in assumptions: must learn spatial structure from data. Below about ImageNet-1k scale it trails CNNs; pretrained on 14 M–300 M images it matches or beats them.</li>
        </ul>
        <p>Attention cost grows with the square of the number of patches, so smaller patches (more detail) get expensive fast: 8×8 patches on a 224 image give 784 tokens. Variants such as Swin use local windows to cut this cost.</p>
      </>
    ),
    stage: at(3, <AttnMovie />),
    takeaway: 'ViT trades CNN priors for data; cost is quadratic in the number of patches.',
  },
  {
    title: 'Where ViTs are used in LLM systems',
    body: (
      <>
        <p>ViT encoders are the "eyes" of multimodal LLMs. CLIP trains a ViT image encoder to match captions (next lessons); vision-language models such as LLaVA project ViT patch outputs into the LLM's embedding space, so image patches become tokens the language model reads alongside text.</p>
        <p>That is why image inputs cost tokens: a 336×336 image with 14-pixel patches is 576 visual tokens.</p>
      </>
    ),
    stage: at(4, <EmbedMovie />),
    takeaway: 'Multimodal LLMs feed ViT patch tokens into the language model; images cost tokens.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How does ViT turn an image into tokens?</dt><dd>Split it into P×P patches, flatten each, apply a shared linear projection, add position embeddings, and prepend a [CLS] token.</dd></dl>
        <dl className="lsn-qa"><dt>How many tokens does a 224×224 image give with 16×16 patches?</dt><dd>(224/16)² = 196 patch tokens (+1 [CLS]).</dd></dl>
        <dl className="lsn-qa"><dt>Why do ViTs need more data than CNNs?</dt><dd>They lack convolution's locality and translation-equivariance priors, so they must learn those patterns from data.</dd></dl>
        <dl className="lsn-qa"><dt>What happens to compute if you halve the patch size?</dt><dd>The number of patches grows 4×, and attention cost (quadratic in sequence length) grows about 16×.</dd></dl>
      </>
    ),
    stage: at(5, <PatchMovie />),
    takeaway: 'Patches, projection, position, [CLS], quadratic cost, data hunger.',
  },
];

export default function VisionTransformer({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
