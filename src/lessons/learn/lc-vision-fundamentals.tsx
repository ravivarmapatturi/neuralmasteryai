import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { MorphMovie, PrepMovie, SobelMovie } from '../three/learn/CsxVisionScenes';
import { cutmixLambda, morph, normalise, sobel } from '../three/learn/CsxVisionSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const v = sobel('vertical edge'), h = sobel('horizontal edge');
const o = morph('original'), e = morph('erode'), op = morph('open'), cl = morph('close');
const nr = normalise([200, 120, 30]).map((x) => x.toFixed(3)), nb = normalise([30, 120, 200]).map((x) => x.toFixed(3));

const FLOW = ['Image arrays', 'Convolution', 'Edges', 'Morphology', 'Features', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="vision fundamentals flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Images are arrays with conventions',
    body: (
      <>
        <p className="lsn-definition"><b>Image processing fundamentals</b> are the operations computer vision builds on: <b>convolution kernels</b> slide a small filter over an image to blur, sharpen or detect edges; <b>masks</b> select pixel regions; <b>preprocessing</b> resizes and normalizes images for a model.</p>
        <p><b>In plain words:</b> a picture is a grid of numbers, and simple sliding filters can find edges and clean up shapes in it.</p>
        <p>An image is a grid of pixels with one channel (grayscale) or three (RGB), stored as 8-bit integers. OpenCV loads BGR, most libraries RGB; PyTorch wants C×H×W, NumPy and PIL give H×W×C. Both mismatches run silently.</p>
        <p>{`Networks expect floats: divide by 255, then standardise per channel with the training statistics. The orange pixel (200, 120, 30) becomes (${nr.join(', ')}) for an ImageNet model. Fed as BGR by mistake, it becomes (${nb.join(', ')}): no error, wrong colours.`}</p>
        <Tex block>{String.raw`x' = \frac{x/255 - \mu_c}{\sigma_c}`}</Tex>
        <p>HSV separates colour from brightness, so "find red" becomes a hue threshold that survives lighting changes.</p>
      </>
    ),
    stage: at(0, <PrepMovie />),
    takeaway: 'Copy the exact preprocessing the model was trained with and check one image end to end.',
  },
  {
    title: 'Convolution as classical filtering',
    body: (
      <>
        <p>{`Slide a 3×3 kernel over the image and take a weighted sum at each position. On a 6×6 image that is 10 on the left and 200 on the right, Sobel x gives the row ${JSON.stringify(v.gx[0])}: zero in flat regions, 4 × 190 = 760 on the edge. Sobel y gives zero everywhere. Transpose the image and the roles swap: Gx is ${JSON.stringify(h.gx[0])}, Gy carries ${JSON.stringify(h.gy.map((r) => r[0]))}.`}</p>
        <Tex block>{String.raw`G_x = \begin{bmatrix}-1&0&1\\-2&0&2\\-1&0&1\end{bmatrix} * I, \qquad |G| = \sqrt{G_x^2 + G_y^2}`}</Tex>
        <p>A CNN's first layer does exactly this with learned kernels, which is why its filters look like edge and colour detectors.</p>
      </>
    ),
    stage: at(1, <SobelMovie />),
    takeaway: 'An edge is where the weighted difference across the kernel is large.',
  },
  {
    title: 'Edge detection: Sobel to Canny',
    body: (
      <>
        <p>Sobel is a smoothing filter (1, 2, 1) times a difference filter (−1, 0, 1): the difference approximates the derivative, the smoothing resists noise. Canny builds a full detector on top.</p>
        <ol className="lsn-steps">
          <li>Gaussian smoothing before differentiating.</li>
          <li>Sobel gradients: magnitude and direction.</li>
          <li>Non-maximum suppression thins edges to one pixel.</li>
          <li>Hysteresis keeps weak edges only if connected to strong ones.</li>
        </ol>
      </>
    ),
    stage: at(2, <SobelMovie />),
    takeaway: 'Canny = smooth, differentiate, thin, link.',
  },
  {
    title: 'Morphology cleans binary masks',
    body: (
      <>
        <p>{`A mask has a 4×4 object and two one-pixel specks, ${o.on} pixels. Erosion with a 3×3 element keeps a pixel only if every neighbour is on: the object shrinks to 2×2 and the specks vanish (${e.on} pixels). Opening dilates back: ${op.on} pixels, the object restored, the noise gone. Closing (dilate, then erode) fills small holes instead; this mask has no holes, and it also gives ${cl.on}: the specks sit on the border, where the zero padding erodes them away.`}</p>
        <ul className="lsn-defs">
          <li style={def('#1e293b')}><b>Opening</b>Removes noise smaller than the element, and any real object that small.</li>
          <li style={def('#64748b')}><b>Closing</b>Fills gaps and holes, keeps the outline.</li>
        </ul>
      </>
    ),
    stage: at(3, <MorphMovie />),
    takeaway: 'Pick the structuring element smaller than the objects you must keep.',
  },
  {
    title: 'Hand-made features and augmentation',
    body: (
      <>
        <p>SIFT and ORB find keypoints that survive scale and rotation, for matching the same point in two photos; HOG histograms gradient directions per cell for detection with a linear SVM. Learned features replaced them for most tasks, but they remain useful with no training data or tiny hardware.</p>
        <p>{`Augmentation adds label-preserving transformations: crops, flips, colour jitter, and mixing. CutMix pastes a patch from one image onto another and mixes the labels by area: a 4×4 patch on an 8×8 image gives ${cutmixLambda(4)} of the first label and ${1 - cutmixLambda(4)} of the second. Flips are wrong for digits and text: they change the label.`}</p>
      </>
    ),
    stage: at(4, <PrepMovie />),
    takeaway: 'An augmentation is valid only if the label survives it.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Sobel x on a vertical edge from 10 to 200?</dt><dd>{`760 on the edge columns (4 × 190), 0 elsewhere; Gy is 0.`}</dd></dl>
        <dl className="lsn-qa"><dt>Model accuracy collapsed after switching to OpenCV. Why?</dt><dd>BGR order (or missing normalisation) silently changed the input.</dd></dl>
        <dl className="lsn-qa"><dt>Opening vs closing?</dt><dd>{`Opening removes specks (${o.on} → ${op.on} pixels here); closing fills holes.`}</dd></dl>
        <dl className="lsn-qa"><dt>How is a CNN's first layer related to Sobel?</dt><dd>Same convolution; the kernel values are learned instead of designed.</dd></dl>
        <dl className="lsn-qa"><dt>CutMix label for a 25% patch?</dt><dd>0.75 of the base image's class, 0.25 of the patch's class.</dd></dl>
      </>
    ),
    stage: at(5, <MorphMovie />),
    takeaway: 'Conventions, kernels, morphology, label-safe augmentation.',
  },
];

export default function LcVisionFundamentals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
