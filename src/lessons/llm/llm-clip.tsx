import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MatrixMovie, TRAINED, TwoMovie, ZeroMovie, zeroShot } from '../three/llm/ClipScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const H = TRAINED.hist;
const f2 = (v: number) => v.toFixed(2);

const FLOW = ['One space', 'Contrastive', 'Zero-shot', 'Uses', 'Interview'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="clip flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Images and text in one space',
    body: (
      <>
        <p className="lsn-definition"><b>CLIP</b> (Contrastive Language–Image Pre-training) trains an image encoder and a text encoder together so that matching image–caption pairs get similar embeddings, enabling zero-shot image classification and image–text search in a shared vector space.</p>
        <p><b>In plain words:</b> pictures and captions are turned into points in the same space, so a picture lands near the words that describe it.</p>
        <p><b>CLIP</b> (Contrastive Language–Image Pretraining, OpenAI 2021) trains two encoders together: a vision transformer for images and a text transformer for captions. Both output vectors in the <b>same</b> embedding space, so a photo of a dog lands near the sentence "a dog playing outside".</p>
        <p>It learned from 400 million image–caption pairs scraped from the web, with no hand-made class labels.</p>
      </>
    ),
    stage: at(0, <TwoMovie />),
    takeaway: 'CLIP = image encoder + text encoder trained to share one embedding space.',
  },
  {
    title: 'Contrastive training on a batch',
    body: (
      <>
        <p>Take a batch of N image–caption pairs. Compute the cosine similarity of every image with every caption: an N×N matrix. The N matching pairs are on the diagonal; everything else is a negative. The loss is a softmax cross-entropy along each row (image → which caption?) and each column (caption → which image?):</p>
        <Tex block>{String.raw`\mathcal{L} = \tfrac{1}{2}\Big(\mathrm{CE}_{\text{rows}}\big(S/\tau\big) + \mathrm{CE}_{\text{cols}}\big(S/\tau\big)\Big), \qquad S_{ij} = \cos(\mathbf{i}_i, \mathbf{t}_j)`}</Tex>
        <p>{`The stage trains 3-d toy embeddings for 4 pairs with real gradient steps (τ = 0.1): the loss falls from ${f2(H[0].L)} to ${f2(H[H.length - 1].L)} as the diagonal lights up. This is the same InfoNCE loss as in the contrastive-training lesson, applied across two modalities.`}</p>
      </>
    ),
    stage: at(1, <MatrixMovie />),
    takeaway: 'Symmetric InfoNCE over the batch similarity matrix; matches on the diagonal.',
  },
  {
    title: 'Zero-shot classification',
    body: (
      <>
        <p>To classify an image without any training on the classes, write one prompt per class ("a photo of a dog", "a photo of a cat", …), embed them with the text encoder, and pick the prompt most similar to the image:</p>
        <Tex block>{String.raw`p(c \mid \text{image}) = \operatorname{softmax}_c\Big(\cos(\mathbf{i}, \mathbf{t}_c)/\tau\Big)`}</Tex>
        <p>{`For the dog image the toy model gives "dog" ${f2(zeroShot(0)[0])} (the toy reuses its trained captions as prompts, so this is easy; real zero-shot works on images and class names never seen together). CLIP matched a ResNet-50 trained on ImageNet's 1.28 M labelled images on ImageNet accuracy, zero-shot. Prompt wording matters ("a photo of a …" beats the bare word), and ensembles of prompts help further.`}</p>
      </>
    ),
    stage: at(2, <ZeroMovie />),
    takeaway: 'Classes are text prompts; the most similar prompt is the prediction.',
  },
  {
    title: 'Where CLIP is used',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#15803d')}><b>Search</b>Text-to-image and image-to-image search over one vector index.</li>
          <li style={def('#2563eb')}><b>Multimodal LLMs</b>LLaVA and similar models use a CLIP vision encoder and project its patch outputs into the LLM.</li>
          <li style={def('#7c3aed')}><b>Image generation</b>Stable Diffusion conditions on CLIP text embeddings.</li>
          <li style={def('#c2410c')}><b>Filtering data</b>CLIP scores remove image–text pairs that do not match (LAION).</li>
        </ul>
        <p>Weaknesses: counting, spatial relations ("left of"), reading small text, and biases from web captions. SigLIP replaces the softmax with a per-pair sigmoid loss, which scales better to big batches.</p>
      </>
    ),
    stage: at(3, <TwoMovie />),
    takeaway: 'CLIP powers multimodal search, LLM vision encoders and diffusion conditioning.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How is CLIP trained?</dt><dd>Two encoders map images and captions to a shared space; a symmetric contrastive (InfoNCE) loss over the in-batch similarity matrix pulls matching pairs together and pushes the rest apart.</dd></dl>
        <dl className="lsn-qa"><dt>How does CLIP do zero-shot classification?</dt><dd>Embed one text prompt per class and choose the class whose prompt embedding has the highest cosine similarity to the image embedding.</dd></dl>
        <dl className="lsn-qa"><dt>Why does batch size matter for CLIP?</dt><dd>Every other pair in the batch is a negative; larger batches (CLIP used 32,768) give more and harder negatives.</dd></dl>
        <dl className="lsn-qa"><dt>What are CLIP's known weaknesses?</dt><dd>Counting, compositional and spatial reasoning, fine-grained text in images, and web-data biases.</dd></dl>
      </>
    ),
    stage: at(4, <MatrixMovie />),
    takeaway: 'Two encoders, symmetric InfoNCE, zero-shot via prompts, big batches.',
  },
];

export default function Clip({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
