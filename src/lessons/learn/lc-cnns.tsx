import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CheckMovie, EquivMovie, FiltersMovie, FullCnnMovie, OneByOneMovie, RfMovie } from '../three/learn/CnnMoviesB';
import { DenseMovie, ConvHandMovie, EdgeMovie, PoolMovie, RgbMovie, StrideMovie } from '../three/learn/CnnMoviesA';
import {
  BIG_CONV, BIG_DENSE, BOTTLE, CNN_PARAMS, CONV_8, CORNER_AT, DENSE_8, EQUIV, HAND, ONE_POS, P11, POOL_HAND, PROBS, QA, RF_PLAIN, RF_STRIDE, RGB_HAND, SHIFT_STATS, SP_OUT, SEVEN_PARTS, SCORES,
} from '../three/learn/cnnStoryData';

const n = (v: number) => v.toLocaleString('en-US');
const sg = (v: number) => (v < 0 ? `−${-v}` : String(v));
const FLOW = ['Why not dense', 'Convolution', 'Edge kernels', 'Stride, padding', 'Colour channels', 'Pooling', 'Receptive field', 'Full network', 'Learned filters', '1×1 convolution', 'Equivariance', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="CNN flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const sum9 = HAND.prods.map((r) => sg(r.p)).join(' + ').replace(/\+ −/g, '− ');
const [V, S1, S2] = [SP_OUT[0], SP_OUT[1], SP_OUT[2]];

const STEPS: LessonStep[] = [
  {
    title: 'Why a dense layer is the wrong tool for pictures',
    body: (
      <>
        <p className="lsn-definition">A <b>convolutional neural network (CNN)</b> reads grid data such as images with small learned filters that slide over the input and reuse the same weights at every position, so one pattern detector works anywhere in the picture.</p>
        <p>{`One tiny image runs through this whole lesson: an 8×8 handwritten 7, each pixel a darkness from 0 to 9. Suppose we want a layer that turns it into a 6×6 map of 36 numbers. A dense layer wires every output unit to all 64 pixels, and every wire has its own weight: 36 × 64 = ${n(DENSE_8.weights)} weights, plus 36 biases, ${n(DENSE_8.withBias)} numbers for a toy image.`}</p>
        <p>{`A convolution unit looks only at a 3×3 window, 9 pixels, and all 36 units use the same 9 weights. That is ${CONV_8.weights} weights plus one bias, ${CONV_8.withBias} numbers. Nothing was lost on the way: edges and strokes are local, and a stroke is a stroke wherever it sits. On a 224×224 colour photo the difference is not 234 versus 10 but ${n(BIG_DENSE)} against ${n(BIG_CONV)}.`}</p>
      </>
    ),
    stage: at(0, <DenseMovie />),
    takeaway: 'Look locally, share the weights: 10 numbers instead of 2,340.',
  },
  {
    title: 'Convolution by hand: nine products, one pixel',
    body: (
      <>
        <p>{`Take the 3×3 patch of the digit that starts at row ${HAND.i}, column ${HAND.j}: ${HAND.patch.map((r) => r.join(' ')).join(' / ')}. Lay the kernel on top of it. This kernel is [1 0 −1] on every row, which reads "left pixel minus right pixel". Multiply each pixel by the weight above it: ${HAND.prods.map((r) => `${r.v}×${sg(r.w)}`).join(', ')}.`}</p>
        <p>{`The nine products are ${HAND.prods.map((r) => sg(r.p)).join(', ')}. Adding them gives ${sum9} = ${sg(HAND.sum)}. That single number becomes one pixel of the feature map. Now slide the kernel one pixel along and repeat, over all 36 positions that fit inside the 8×8 image, and the 6×6 feature map fills in. The kernel never changes; only the patch under it does.`}</p>
        <Tex block>{String.raw`Y_{i,j} = \sum_{u=0}^{2}\sum_{v=0}^{2} K_{u,v}\,X_{i+u,\,j+v} + b`}</Tex>
      </>
    ),
    stage: at(1, <ConvHandMovie />),
    takeaway: 'Output pixel = sum of (patch × kernel), then slide.',
  },
  {
    title: 'Edge kernels: what the feature map says',
    body: (
      <>
        <p>{`Read the kernel as a question. [1 0 −1] on every row computes "left column minus right column". On blank paper both columns are 0, so the answer is 0. Where the stroke starts, the left side is bright and the right side dark, so the answer is large and positive (orange). Where the stroke ends, the answer is negative (blue). The map lights up along the vertical edges of the 7 and stays blank elsewhere.`}</p>
        <p>Turn the kernel on its side, top row minus bottom row, and it answers for horizontal edges: now the bar across the top of the 7 lights up instead. A third kernel with 1s in the upper right and −1s in the lower left follows the diagonal stroke. One kernel is one question; a layer asks many at once and stacks the answers as many feature maps. In a trained network nobody writes these numbers down, gradient descent finds them.</p>
      </>
    ),
    stage: at(2, <EdgeMovie />),
    takeaway: 'A kernel is a question; its feature map is the answer at every position.',
  },
  {
    title: 'Stride and padding: how big is the output?',
    body: (
      <>
        <p>{`With no padding the window has to stay inside the image, so a 3×3 kernel on 8 pixels fits in 8 − 3 + 1 = ${V.m} places per row. Our feature map is ${V.m}×${V.m}, and every layer would shrink the picture by 2 pixels. Add a ring of zeros around the image (padding p = 1) and the window can also sit on the border: (8 + 2 − 3) ÷ 1 + 1 = ${S1.m}, the same size as the input.`}</p>
        <p>{`Stride is how far the window jumps. With stride 2 and padding 1 the count is (8 + 2 − 3) ÷ 2 = 3.5, rounded down to 3, plus 1 = ${S2.m}, so the map is ${S2.m}×${S2.m}, about half the size. Strided convolutions are how a CNN shrinks the map without a pooling layer.`}</p>
        <Tex block>{String.raw`n_\text{out} = \left\lfloor \frac{n + 2p - k}{s} \right\rfloor + 1`}</Tex>
      </>
    ),
    stage: at(3, <StrideMovie />),
    takeaway: 'Output = floor((n + 2p − k) / s) + 1.',
  },
  {
    title: 'Colour channels: a 3×3×3 filter',
    body: (
      <>
        <p>{`A colour photo is three grids, one each for red, green and blue. Our digit is now yellow on a blue wall. A filter for such an image has to be as deep as the image: 3×3 weights for each of the 3 channels, 27 in all. At one position we multiply each channel's patch by that channel's slice: the red slice gives ${sg(RGB_HAND.parts[0])}, green ${sg(RGB_HAND.parts[1])}, blue ${sg(RGB_HAND.parts[2])}. The three partial sums are added: ${sg(RGB_HAND.total)}.`}</p>
        <p>{`The output is one number per position, so one filter still makes one feature map, however many channels went in. A layer with 64 filters makes 64 maps, which become the 64 channels of the next layer. Its cost is 3×3×3×64 + 64 = ${n(BIG_CONV)} numbers, whatever the image size.`}</p>
      </>
    ),
    stage: at(4, <RgbMovie />),
    takeaway: 'Filter depth = input channels; the channels are summed into one map.',
  },
  {
    title: 'Pooling: keep the strongest, shrink the map',
    body: (
      <>
        <p>{`Pooling looks at small blocks and keeps one number. Take the 2×2 block with the values ${POOL_HAND.w.join(', ')}. Max pooling keeps the largest, ${POOL_HAND.max}. Average pooling adds them, ${POOL_HAND.sum}, and divides by 4: ${POOL_HAND.avg}. Slide that window in steps of 2 across the 6×6 map and 36 numbers become 9. There are no weights to learn.`}</p>
        <p>{`Pooling also forgives small shifts. Move the digit one pixel to the right and ${SHIFT_STATS.convN - SHIFT_STATS.convSame} of the 36 feature-map cells change, but after max pooling only ${SHIFT_STATS.poolN - SHIFT_STATS.poolSame} of the 9 do: a strong response that moves within its block still lands in the same block.`}</p>
      </>
    ),
    stage: at(5, <PoolMovie />),
    takeaway: 'Max pool: 4 numbers → the largest; 36 → 9 with nothing to learn.',
  },
  {
    title: 'Receptive field: what one unit can see',
    body: (
      <>
        <p>{`A single 3×3 unit sees 3 pixels in each direction. Stack a second 3×3 layer on top: its unit looks at 3 units below, which together cover 5 pixels. A third layer sees 7. Each extra layer adds 2: ${RF_PLAIN.map((r) => r.r).join(' → ')}. On our 8×8 digit, three 3×3 layers already leave a 2×2 map whose units each see 7×7 of the image, 49 of the 64 pixels.`}</p>
        <p>{`Stride makes the growth faster, because later layers step over more of the picture. Make the first layer stride 2 and the same three layers see ${RF_STRIDE.map((r) => r.r).join(' → ')}. This is why deep CNNs can recognise big things with tiny filters: the early layers see strokes, the late ones see parts and whole objects.`}</p>
        <Tex block>{String.raw`r_\text{out} = r_\text{in} + (k-1)\cdot j_\text{in},\qquad j_\text{out} = j_\text{in}\cdot s`}</Tex>
      </>
    ),
    stage: at(6, <RfMovie />),
    takeaway: 'Each layer widens the view by (k − 1) × the current jump.',
  },
  {
    title: 'A whole small CNN, with the shape at every layer',
    body: (
      <>
        <p>{`Put the pieces in a row. The 8×8×1 digit goes through a 3×3 convolution with four filters (vertical, horizontal, diagonal, brightness) and becomes 6×6×4, 144 numbers. ReLU zeroes the negatives. A 2×2 max pool makes it 3×3×4, 36 numbers. Flatten lays them in one row. A dense layer turns the 36 numbers into 3 scores, one each for the digits 7, 1 and 0, and softmax turns the scores into probabilities.`}</p>
        <p>{`The scores are ${SCORES.map((v) => v.toFixed(1)).join(', ')}; subtracting the biggest and exponentiating gives the probabilities ${PROBS.map((p) => p.toFixed(2)).join(', ')}. The network is ${(PROBS[0] * 100).toFixed(0)}% sure this is a 7. Only the convolution (${CNN_PARAMS.conv} numbers) and the dense layer (${CNN_PARAMS.dense}) hold weights: ${CNN_PARAMS.total} in total. Here the weights come from the average features of stored example digits so the whole thing can be computed by hand; a real network learns them by backpropagation.`}</p>
      </>
    ),
    stage: at(7, <FullCnnMovie />),
    takeaway: 'CNN = [conv → ReLU → pool] × N, then flatten → dense → softmax.',
  },
  {
    title: 'What the filters learn: edges first, then parts, then things',
    body: (
      <>
        <p>{`In the first layer of a trained CNN the filters are small and look like oriented stripes: bright on one side, dark on the other, at a few angles (here 0°, 45°, 90° and 135°, drawn from a standard stripe formula). Each makes a response map of where its stripe appears in the digit.`}</p>
        <p>{`The second layer does not look at pixels but at those maps. A corner unit adds the horizontal and vertical edge maps and subtracts 1, so it fires only where both are on: at cell (${CORNER_AT.i},${CORNER_AT.j}) that is ${CORNER_AT.h.toFixed(2)} + ${CORNER_AT.vv.toFixed(2)} − 1 = ${CORNER_AT.v.toFixed(2)}. The last layer adds up what the earlier ones found: the brightness filter votes ${SEVEN_PARTS[3].toFixed(1)} for "7", the edge filters ${SEVEN_PARTS.slice(0, 3).map((v) => v.toFixed(1)).join(', ')}. Edges, then corners and strokes, then whole shapes: that is the hierarchy.`}</p>
      </>
    ),
    stage: at(8, <FiltersMovie />),
    takeaway: 'Layer 1: edges. Layer 2: corners and strokes from edges. Last: whole shapes.',
  },
  {
    title: '1×1 convolution: mixing channels, not neighbours',
    body: (
      <>
        <p>{`A 1×1 kernel looks at a single pixel, but all of its channels. Pick one pixel of our four feature maps: the four channel values there are ${ONE_POS.v.join(', ')}. A 1×1 convolution with two output channels has two weight vectors, [1, 1, 0, 0] and [0, −1, 1, 1]. The first gives ${ONE_POS.v.map((v, c) => `${v}×${[1, 1, 0, 0][c]}`).join(' + ')} = ${ONE_POS.outs[0]}; the second ${ONE_POS.outs[1]}. Do the same at every pixel and four 6×6 maps become two 6×6 maps: ${P11.weights} weights and 2 biases.`}</p>
        <p>{`That makes it a cheap channel mixer. A 3×3 layer from 256 to 256 channels costs ${n(BOTTLE.direct)} weights. Squeeze to 64 channels with a 1×1 layer, do the 3×3 there, and expand back: ${n(BOTTLE.total)} weights, about ${(BOTTLE.direct / BOTTLE.total).toFixed(1)} times fewer. ResNet and Inception blocks use exactly this.`}</p>
      </>
    ),
    stage: at(9, <OneByOneMovie />),
    takeaway: '1×1 conv = the same small matrix at every pixel; it changes channel count cheaply.',
  },
  {
    title: 'Weight sharing: shift the input, the map shifts too',
    body: (
      <>
        <p>{`Move the digit one pixel to the right. The patch that gave ${sg(HAND.sum)} at column ${HAND.j} is now sitting one column over, and it contains the same nine numbers, so the kernel gives ${sg(EQUIV.same)} there. The whole feature map moves one column to the right and nothing else changes; the largest difference after lining them up is ${EQUIV.maxDiff}. This is <b>translation equivariance</b>, and it follows directly from sharing the weights.`}</p>
        <p>{`Compare a dense unit that holds a "7" template. Its score on the digit is ${EQUIV.tmpl}, but once the digit moves one pixel it falls to ${EQUIV.tmplShift}: it has to learn the 7 again at every position. The convolution followed by "take the biggest value" gives ${EQUIV.gmax} in both cases. Equivariance in the conv layers plus pooling at the end is what makes a CNN's answer <b>invariant</b> to where the object sits.`}</p>
      </>
    ),
    stage: at(10, <EquivMovie />),
    takeaway: 'conv(shift(x)) = shift(conv(x)); pooling turns that into invariance.',
  },
  {
    title: 'Check yourself',
    body: (
      <>
        <dl className="lsn-qa"><dt>{`Output size of a ${QA.size.n}×${QA.size.n} input, 5×5 kernel, no padding, stride 1?`}</dt><dd>{`(${QA.size.n} + 0 − 5) ÷ 1 + 1 = ${QA.size.out}, so a ${QA.size.out}×${QA.size.out} map.`}</dd></dl>
        <dl className="lsn-qa"><dt>Parameters of a 3×3 convolution from 64 to 128 channels?</dt><dd>{`One filter has 3×3×64 = 576 weights; 128 filters give ${n(576 * 128)}; add 128 biases: ${n(QA.params.total)}. The image size does not appear.`}</dd></dl>
        <dl className="lsn-qa"><dt>Receptive field of three stacked 3×3 layers?</dt><dd>{`1 + 2 + 2 + 2 = ${QA.rf[3].r} pixels, with fewer weights and more nonlinearity than one 7×7 kernel.`}</dd></dl>
        <dl className="lsn-qa"><dt>Equivariance or invariance?</dt><dd>Convolution is equivariant: shift the input and the map shifts. Pooling at the end makes the answer invariant: it no longer depends on the position.</dd></dl>
        <dl className="lsn-qa"><dt>Why use a 1×1 convolution?</dt><dd>It mixes channels at each pixel and changes their count cheaply, which lets a 3×3 layer run on 64 channels instead of 256.</dd></dl>
        <dl className="lsn-qa"><dt>What do the first and later layers learn?</dt><dd>Layer 1 learns small oriented edges; the next layers combine them into corners and strokes, and the last into whole shapes.</dd></dl>
      </>
    ),
    stage: at(11, <CheckMovie />),
    takeaway: 'Locality, weight sharing, hierarchy: the CNN bias for images.',
  },
];

export default function CnnsLesson({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
