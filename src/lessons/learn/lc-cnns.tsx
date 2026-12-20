import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CONV, ConvMovie, CostMovie, DENSE, EQUIV_MAXDIFF, RF_PLAIN, RF_STRIDE, RfMovie, sepRatio } from '../three/learn/CnnScenes';
import { CnnPipelineMovie, MaxPoolMovie, RgbConvMovie } from '../three/learn/CnnArchScenes';
import { runCnn } from '../three/learn/cnnArch';
import { VggMovie } from '../three/learn/CnnVggScene';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const n = (v: number) => v.toLocaleString('en-US');

const FLOW = ['Images', 'Convolution', 'RGB channels', 'Max pooling', 'Full network', 'A real CNN', 'Equivariance', 'Lineage', 'Check'];
const WALL = runCnn('wall'), SKY = runCnn('horizon');
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="cnns flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Two facts about images',
    body: (
      <>
        <p className="lsn-definition">A <b>convolutional neural network (CNN)</b> processes grid data such as images with convolution layers: small learned filters slide across the input and share weights across positions, so the network detects local patterns anywhere, building from edges to shapes to objects through deeper layers.</p>
        <p><b>In plain words:</b> a convolution slides one small filter over the whole image, so the same pattern detector is reused everywhere instead of learning a separate weight per pixel.</p>
        <p>A fully connected layer from a 224×224×3 image to a 224×224×64 map needs {n(DENSE)} weights. It also ignores two facts about images:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Locality</b>A pixel is mostly related to its neighbours; edges and textures are small.</li>
          <li style={def('#dc2626')}><b>Translation</b>An edge is an edge wherever it appears, so the same detector should work everywhere.</li>
        </ul>
        <p>A convolution builds both in: a small window, and the same weights at every position.</p>
      </>
    ),
    stage: at(0, <CostMovie />),
    takeaway: 'Local windows + shared weights = convolution.',
  },
  {
    title: 'The convolution operation',
    body: (
      <>
        <p>A k×k kernel slides over the image; each output is a weighted sum of one window:</p>
        <Tex block>{String.raw`Y_{i,j} = \sum_{u=0}^{k-1}\sum_{v=0}^{k-1} K_{u,v}\,X_{i+u,\,j+v} + b`}</Tex>
        <p>The stage runs a Sobel-x kernel over a 6×6 image whose right half is bright, with padding 1. The feature map is 0 over flat regions and 3 or 4 in the two columns where dark turns bright: an edge detector. A CNN learns its kernels by gradient descent instead of hand-designing them.</p>
        <Tex block>{String.raw`n_\text{out} = \left\lfloor \frac{n + 2p - k}{s} \right\rfloor + 1`}</Tex>
        <p>3×3 with p = 1, s = 1 keeps the size; stride 2 halves it.</p>
      </>
    ),
    stage: at(1, <ConvMovie />),
    takeaway: 'Feature map = how strongly the kernel\'s pattern appears at each position.',
  },
  {
    title: 'Channels and parameter count',
    body: (
      <>
        <p>Each output channel has a filter of shape k×k×C<sub>in</sub> that reads all input channels:</p>
        <Tex block>{String.raw`\text{params} = k\cdot k\cdot C_\text{in}\cdot C_\text{out} + C_\text{out}`}</Tex>
        <p>{`64 filters of 3×3×3 cost ${n(CONV)} parameters against ${n(DENSE)} for the dense layer, and the count does not depend on image size. Compute does: H·W·k²·C_in·C_out multiply-adds, so early high-resolution layers hold most of the compute and late layers most of the parameters.`}</p>
        <p>The stage runs one real filter. A colour image is three grids of numbers, red, green and blue. An edge filter puts the same 3×3 weights on all three, so it is 3×3×3 = 27 weights. At each position it multiplies the 27 pixels under it by the weights and adds them up: one number in the feature map. Where the image is flat the products cancel to 0; where the brightness jumps they add up. That is how a filter "finds" an edge. Switch the filter to see the vertical-edge filter find the wall's edge and the horizontal one find the horizon. A trained first layer learns filters very like these.</p>
      </>
    ),
    stage: at(2, <RgbConvMovie />),
    takeaway: `3×3 conv 3→64: ${CONV.toLocaleString('en-US')} parameters, independent of image size.`,
  },
  {
    title: 'Pooling and the receptive field',
    body: (
      <>
        <p>A 3×3 filter sees only 3×3 pixels. Stack layers and each unit sees more:</p>
        <Tex block>{String.raw`r = 1 + L\,(k-1)`}</Tex>
        <p>{`Four 3×3 layers see ${RF_PLAIN.join(', ')} pixels. Put a stride-2 step first and every later layer's growth counts double: ${RF_STRIDE.join(', ')}. Max pooling (2×2, stride 2) also halves the map with no parameters.`}</p>
        <p>That is the CNN hierarchy: edges, then textures, then parts, then objects. Modern nets end with <b>global average pooling</b> before the classifier.</p>
        <p>The stage shows <b>ReLU</b> and <b>max pooling</b> on the feature map from the last step. ReLU turns negative responses into 0. Then each 2×2 block is replaced by its largest value: 36 numbers become 9, the strong edge response survives, and a one-pixel shift of the edge would barely change the result.</p>
      </>
    ),
    stage: at(3, <MaxPoolMovie />),
    takeaway: 'Depth and downsampling grow the receptive field; that builds the feature hierarchy.',
  },
  {
    title: 'The whole network: convolution to class',
    body: (
      <>
        <p>Put the pieces in a row and you have a complete CNN:</p>
        <ol className="lsn-steps">
          <li><b>Input</b>: the 8×8 RGB image, 8×8×3 numbers.</li>
          <li><b>Convolution + ReLU</b>: two 3×3×3 filters (vertical and horizontal edges) give two 6×6 feature maps.</li>
          <li><b>Max pooling</b>: each map shrinks to 3×3.</li>
          <li><b>Flatten</b>: the 2×3×3 block becomes a list of 18 numbers.</li>
          <li><b>Linear (fully connected) layer</b>: every one of the 18 numbers connects to each class score. Here the weights are set by hand: the "vertical edge" score adds up the vertical-filter features and the "horizontal edge" score the horizontal ones, each times 0.25.</li>
          <li><b>Softmax</b>: the two scores become probabilities that add up to 1.</li>
        </ol>
        <p>{`Result: the wall image is ${(WALL.probs[0] * 100).toFixed(1)}% "vertical edge"; the sky-and-grass image is ${(SKY.probs[1] * 100).toFixed(1)}% "horizontal edge". A real network such as a digit classifier has the same shape, only with many more filters, several conv-pool blocks, and weights learned by backpropagation instead of set by hand.`}</p>
      </>
    ),
    stage: at(4, <CnnPipelineMovie />),
    takeaway: 'CNN = [conv → ReLU → pool] × N, then flatten → linear → softmax.',
  },
  {
    title: 'A real CNN: VGG-16, shape by shape',
    body: (
      <>
        <p>Real networks have exactly this shape, only bigger. <b>VGG-16</b> takes a 224×224×3 photo. Each block of 3×3 convolutions keeps the height and width but adds channels (64, then 128, 256, 512); each 2×2 max pool halves the height and width. After five blocks the 224×224×3 image has become a 7×7×512 stack of feature maps.</p>
        <p>Flatten turns that into 7 × 7 × 512 = 25,088 numbers, two dense layers of 4,096 mix them, and a final dense layer with softmax gives one probability for each of 1,000 classes.</p>
        <p>On the stage each slab is a tensor: its height and width are the image size, its thickness the number of channels. The orange pyramid is one 3×3 window producing one output value; the red one a 2×2 pooling window. Drag to look from the side to see the slabs get smaller and thicker.</p>
      </>
    ),
    stage: at(5, <VggMovie />),
    takeaway: 'Deeper = smaller and thicker: 224×224×3 → 7×7×512 → 25,088 → 4,096 → 1,000.',
  },
  {
    title: 'Equivariance and invariance',
    body: (
      <>
        <p>Convolution is <b>translation-equivariant</b>: shift the input and the feature map shifts the same way. On the stage, moving the edge one pixel right moves the response one column right (maximum difference {EQUIV_MAXDIFF}). Pooling, especially global pooling, makes the final answer approximately <b>invariant</b>.</p>
        <p>The Learn page measured what that buys on 8×8 digits: shift the test digits 2 pixels and an MLP drops from 97.2% to 16.5%; a CNN of similar size goes from 98.5% to 95.4%.</p>
      </>
    ),
    stage: at(6, <ConvMovie />),
    takeaway: 'conv(shift(x)) = shift(conv(x)); pooling turns that into invariance.',
  },
  {
    title: 'Lineage and cheap convolutions',
    body: (
      <>
        <ol className="lsn-steps">
          <li><b>LeNet-5</b> (1998): conv-pool stages, then dense layers.</li>
          <li><b>AlexNet</b> (2012): ReLU, dropout, GPUs; ImageNet top-5 error ~26% → ~15%.</li>
          <li><b>VGG</b>: only 3×3 convs; two 3×3 see 5×5 with 18 weights instead of 25.</li>
          <li><b>Inception</b>, then <b>ResNet</b>: <Tex>{'y = x + F(x)'}</Tex> made 100+ layers trainable.</li>
          <li><b>MobileNet</b>, <b>EfficientNet</b>, <b>ConvNeXt</b>: cheap, scaled, modernised.</li>
        </ol>
        <p>{`A depthwise separable conv splits spatial filtering (k²·C_in) from channel mixing (C_in·C_out). Cost ratio 1/C_out + 1/k² = ${sepRatio(3, 256).toFixed(3)} for k = 3, C_out = 256: almost 9× cheaper.`}</p>
      </>
    ),
    stage: at(7, <CostMovie />),
    takeaway: 'ResNet skips made depth trainable; separable convs made CNNs run on phones.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Parameters of a 3×3 conv from 64 to 128 channels?</dt><dd>3·3·64·128 + 128 = 73,856, independent of image size.</dd></dl>
        <dl className="lsn-qa"><dt>Output size of 32×32 input, k = 5, p = 0, s = 1?</dt><dd>⌊(32 − 5)/1⌋ + 1 = 28.</dd></dl>
        <dl className="lsn-qa"><dt>Receptive field of three stacked 3×3 layers?</dt><dd>1 + 3·2 = 7 pixels, with fewer weights and more nonlinearity than one 7×7.</dd></dl>
        <dl className="lsn-qa"><dt>Equivariance vs invariance?</dt><dd>Equivariant: output shifts with input (convolution). Invariant: output unchanged (after global pooling).</dd></dl>
        <dl className="lsn-qa"><dt>Why depthwise separable convolutions?</dt><dd>They factor spatial and channel mixing; cost ratio 1/C_out + 1/k², about 9× cheaper for 3×3.</dd></dl>
      </>
    ),
    stage: at(8, <RfMovie />),
    takeaway: 'Locality, weight sharing, hierarchy: the CNN bias for images.',
  },
];

export default function CnnsLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
