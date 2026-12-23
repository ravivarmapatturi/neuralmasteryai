import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { ConvNeXtMovie, EfficientNetMovie, InceptionMovie, MobileNetMovie, ResNetMovie, TimelineMovie, VggMovie, VitMovie, ChartMovie, ChooseMovie, RecapMovie } from '../three/learn/VarchMoviesExports';
import {
  ALEX1, BUDGETS, CNX, COMPARE, EFF, EFF_BASE, GRAD, INC, INVRES, LENET, RES, SEP, SEP_LAYER, VGG16, VGG_P64, VGG_PATCH, VIT, VIT_B, effAt, n0,
} from '../three/learn/visionArchStoryData';

const sg = (v: number) => (v < 0 ? `−${-v}` : String(v));
const FLOW = ['Timeline', 'VGG', 'Inception', 'ResNet', 'MobileNet', 'EfficientNet', 'ViT', 'ConvNeXt', 'Accuracy vs cost', 'Choosing', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Vision architectures flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const e1 = effAt(1);
const tokQ = (384 / 16) ** 2;
const sepQ = 1 / 64 + 1 / 9;

const STEPS: LessonStep[] = [
  {
    title: 'Nine ideas, 1998 to 2022: the story of vision networks',
    body: (
      <>
        <p className="lsn-definition">A <b>vision architecture</b> is the layer-by-layer design of a network for images. Each famous one is a single new idea that fixed a problem of its predecessor. This lesson takes the ideas in order and works each on a few numbers. The basics of convolution, stride and pooling are in the <a href="/lessons/lc-cnns">CNN lesson</a>; here we use them.</p>
        <p>{`Start by counting a first layer. LeNet-5 reads a 32×32 grey image with six 5×5 filters: the output is (32 − 5) ÷ 1 + 1 = ${LENET.outSz} wide, each filter has 5×5×1 = 25 weights, six filters and six biases make ${n0(LENET.c1)} numbers. The 2012 ImageNet winner, AlexNet, reads a 227×227 colour image with ninety-six 11×11 filters at stride 4: (227 − 11) ÷ 4 + 1 = ${ALEX1.outSz}, and 11×11×3 = 363 weights per filter, ${n0(ALEX1.withBias)} numbers with the biases. Same operation, about 200 times more numbers in the first layer alone.`}</p>
        <p>{`Then the chain begins. VGG (2014) asked how small a filter can be. Inception (2014) asked how to look at several scales cheaply. ResNet (2015) asked why a deeper network trained worse and added a skip. MobileNet (2017) made convolution cheap enough for a phone, EfficientNet (2019) scaled a network on purpose, ViT (2020) dropped convolution for patches and attention, and ConvNeXt (2022) took the lessons of ViT back into a convolutional network. A whole LeNet has ${n0(LENET.total)} weights; AlexNet has about 61 million.`}</p>
      </>
    ),
    stage: at(0, <TimelineMovie />),
    takeaway: 'Each architecture = one idea that fixed the last one\'s problem.',
  },
  {
    title: 'VGG: stack small 3×3 filters',
    body: (
      <>
        <p>{`Take a 5×5 patch of our digit and run it through two small layers: first a 3×3 sum over every window, which gives a 3×3 map, then a [1 0 −1] vertical-edge kernel over that map. The answer is a single number, ${sg(VGG_PATCH.out)}. Now build the one 5×5 kernel that does both jobs (the two kernels convolved with each other) and apply it directly to the patch: ${sg(VGG_PATCH.out5)}. They are the same number. <b>Two 3×3 layers see exactly a 5×5 window.</b> Three see 7×7.`}</p>
        <p>{`The saving is in the weights. With 64 channels in and out, one 3×3 layer has 3·3·64·64 = ${n0(9 * 64 * 64)} weights, so two have ${n0(VGG_P64.two)}, while one 5×5 layer has ${n0(VGG_P64.five)}: ${(100 * (1 - VGG_P64.two / VGG_P64.five)).toFixed(0)}% fewer. Three 3×3 layers cost ${n0(VGG_P64.three)} against ${n0(VGG_P64.seven)} for a 7×7. And a ReLU sits between the small layers, so the stack can also compute more than one big filter could.`}</p>
        <p>{`VGG-16 is this idea taken to the end: thirteen 3×3 convolutions (${n0(VGG16.conv)} weights) with a halving pool between the blocks, then three dense layers. The first dense layer reads 7×7×512 = 25,088 numbers into 4,096: ${n0(VGG16.fc1)} weights, ${(VGG16.fc1Share * 100).toFixed(0)}% of all ${n0(VGG16.total)}. The convolutions are cheap; the flattening is not. Later networks replaced that step with global average pooling.`}</p>
      </>
    ),
    stage: at(1, <VggMovie />),
    takeaway: 'Two 3×3 = one 5×5 view with 28% fewer weights.',
  },
  {
    title: 'Inception: branches in parallel, squeezed by 1×1',
    body: (
      <>
        <p>{`Which filter size is right, 1×1, 3×3 or 5×5? Inception's answer is to use all of them side by side and let the next layer pick, gluing the branch outputs together along the channel axis. The danger is cost. Take a 28×28 map with 192 channels and a 5×5 branch that outputs 32 channels: 5·5·192·32 = ${n0(INC.b3direct)} weights. Put a 1×1 convolution first that squeezes 192 channels down to 16 (192·16 = ${n0(INC.b3red)} weights), and run the 5×5 on only 16 channels (25·16·32 = ${n0(INC.b3)}): ${n0(INC.b3red + INC.b3)} in all, ${(INC.b3direct / (INC.b3red + INC.b3)).toFixed(1)} times fewer.`}</p>
        <p>{`Every weight is used at all 28×28 = ${INC.pos} positions, so the multiply-adds are ${n0(INC.macDirect5)} against ${n0(INC.macBottle5)}. The same squeeze is applied before the 3×3 branch (to 96 channels), and after the pooling branch. The whole module ends with 64 + 128 + 32 + 32 = ${INC.outCh} channels and ${n0(INC.withBottle)} weights; without the squeezes it would be ${n0(INC.direct)}. The 1×1 trick (explained in the CNN lesson) is the reason the 22-layer network has only about 6.6 million weights, 20 times fewer than VGG-16.`}</p>
      </>
    ),
    stage: at(2, <InceptionMovie />),
    takeaway: 'Squeeze with 1×1 first: 15,872 weights instead of 153,600.',
  },
  {
    title: 'ResNet: add the input back',
    body: (
      <>
        <p>{`Take three numbers x = [${RES.x.join(', ')}]. A block applies a weight matrix, a ReLU, and another matrix: the first gives [${RES.a.map(sg).join(', ')}], the ReLU makes it [${RES.h.join(', ')}], the second gives F(x) = [${RES.F.map(sg).join(', ')}]. A plain network would pass F(x) on. A <b>residual block</b> outputs y = F(x) + x = [${RES.y.join(', ')}]. If the block has nothing useful to add, its weights can shrink to zero and the output is exactly x = [${RES.y0.join(', ')}]: the block becomes the identity for free.`}</p>
        <p>{`This matters because of a surprising failure. Training a plain 56-layer network gives a higher training error than a plain 20-layer one, so the problem is not overfitting, it is that the optimiser cannot find a good solution. The skip repairs it from two sides. The block only has to learn the change from x, and the gradient has a direct path home. As a toy: if each plain layer scales the gradient by 0.8, after 20 layers ${GRAD[3].plain.toFixed(4)} is left and after 56 only ${GRAD[4].plain.toExponential(1)}. If each residual block scales it by 1 + (−0.05) = 0.95, 20 blocks leave ${GRAD[3].res.toFixed(3)} and 56 leave ${GRAD[4].res.toFixed(3)}.`}</p>
        <p>With skips, depth helps again: the published CIFAR-10 test errors fall from 8.75% (ResNet-20) to 6.97% (ResNet-56) and 6.43% (ResNet-110). The curves in the third scene are a schematic of that published behaviour, not a run of ours.</p>
      </>
    ),
    stage: at(3, <ResNetMovie />),
    takeaway: 'y = F(x) + x: depth stops hurting, because the identity is always available.',
  },
  {
    title: 'MobileNet: depthwise, then pointwise',
    body: (
      <>
        <p>{`A standard 3×3 filter on a 3-channel patch makes 27 products and adds them. Split that in two. First <b>depthwise</b>: each channel gets its own 3×3 kernel and keeps its own sum, 3 kernels × 9 = ${SEP.dw} products, giving [${SEP.parts.map(sg).join(', ')}] at our position. Then <b>pointwise</b>: a 1×1 layer mixes the three sums into four output channels with a 4×3 weight table, ${SEP.pw} products. The first output is 1·(${SEP.parts[0]}) + 1·(${SEP.parts[1]}) + 1·(${SEP.parts[2]}) = ${sg(SEP.outs[0])}. The four outputs are [${SEP.outs.map(sg).join(', ')}], exactly what four standard filters of the matching shape give with 4 × 27 = ${SEP.stdMul} products, here ${SEP.sepMul}.`}</p>
        <p>{`At a real size the gap is large. A 14×14 map with 256 channels in and out costs 14·14·9·256·256 = ${n0(SEP_LAYER.std)} multiply-adds the standard way, and ${n0(SEP_LAYER.dw)} + ${n0(SEP_LAYER.pw)} = ${n0(SEP_LAYER.sep)} separably: ${SEP_LAYER.ratio.toFixed(1)} times fewer, which is 1 ÷ (1/256 + 1/9).`}</p>
        <Tex block>{String.raw`\frac{\text{separable}}{\text{standard}} = \frac{1}{N} + \frac{1}{k^2}`}</Tex>
        <p>{`MobileNetV2 wraps this in a thin–wide–thin block: expand 24 channels to 144 with a 1×1 (${n0(INVRES.pwUp)} weights), filter each with a depthwise 3×3 (${n0(INVRES.dw)}), project back to 24 (${n0(INVRES.pwDown)}), and add a skip across the thin ends. ${n0(INVRES.total)} weights for the whole block.`}</p>
      </>
    ),
    stage: at(4, <MobileNetMovie />),
    takeaway: 'Filter per channel, then mix channels: about 1/N + 1/9 of the cost.',
  },
  {
    title: 'EfficientNet: scale depth, width and size together',
    body: (
      <>
        <p>{`To make a network bigger you have three knobs: more layers (depth), more channels (width), a larger input image (resolution). Turning one alone stops paying off quickly. EfficientNet turns all three by fixed factors per step φ: depth × ${EFF.a}, width × ${EFF.b}, resolution × ${EFF.g}. Cost grows with depth × width² × resolution², so one step costs ${EFF.a} × ${EFF.b}² × ${EFF.g}² = ${EFF.a} × ${(EFF.b ** 2).toFixed(2)} × ${(EFF.g ** 2).toFixed(4)} = ${EFF_BASE.toFixed(3)}, nearly double. Resolution 224 becomes ${e1.res}.`}</p>
        <p>{`The factors were chosen so that the cost is about 2^φ: φ = 2 gives ${effAt(2).flops.toFixed(2)}× (against 4) and φ = 3 gives ${effAt(3).flops.toFixed(2)}× (against 8). You decide how much compute you can afford, and every other size follows. For comparison, to spend 4× the multiply-adds on a single knob you would need 4× the layers, or 2× the width, or 2× the image side. The published family B0 to B7 grows from 224 pixels and 5.3 million weights (77.1% top-1) to 600 pixels and 66 million (84.3%); the paper's exact settings round these factors differently.`}</p>
      </>
    ),
    stage: at(5, <EfficientNetMovie />),
    takeaway: 'One coefficient φ scales depth, width and size together: cost ≈ 2^φ.',
  },
  {
    title: 'Vision Transformer: a picture is a sentence of patches',
    body: (
      <>
        <p>{`Shrink the picture to our 8×8 digit and cut it into four 4×4 patches. Take patch 1 (rows 0–3, columns 4–7), flatten it row by row into 16 numbers, and multiply by a table of learned weights, one row of 16 weights per output number. One output is the sum of 16 products; row by row the partial sums are ${VIT.rowPart(0).map(sg).join(', ')}, so the first number is ${sg(VIT.emb[VIT.hand][0])}. Two more weight rows give the other two: the patch is now a 3-number <b>token</b> [${VIT.emb[VIT.hand].map(sg).join(', ')}].`}</p>
        <p>{`Put a learned <b>class token</b> CLS = [${VIT.cls.map(sg).join(', ')}] in front, and add a <b>position</b> vector to every token so the model knows where it came from: patch 1 becomes [${VIT.emb[1].map(sg).join(', ')}] + [${VIT.pos[2].map(sg).join(', ')}] = [${VIT.tok[2].map(sg).join(', ')}]. The five tokens then enter an ordinary transformer, described in the <a href="/lessons/lc-attention-transformers">attention and transformers lesson</a>. As a taste, here is one self-attention step with the cosine similarity of two tokens as the score (no learned projections, to keep it short): CLS weighs the five tokens ${VIT.att[0].map((v) => v.toFixed(2)).join(', ')} and its new value is [${VIT.clsOut.map((v) => v.toFixed(1)).join(', ')}]. Every patch can reach every other from layer 1.`}</p>
        <p>{`The real ViT-B/16 does this at 224×224: 14 × 14 = ${VIT_B.patches} patches of 16·16·3 = ${VIT_B.patchDim} numbers each, embedded by a ${n0(VIT_B.embedParams)}-weight layer, plus CLS = ${VIT_B.tokens} tokens through 12 transformer blocks, and the final CLS vector goes to a classifier. Attention compares every pair: ${VIT_B.tokens}² = ${n0(VIT_B.pairs)} scores per head and layer, and doubling the image side makes it 16 times more. With no built-in locality, a ViT needs more training data than a CNN to learn what convolution gives for free.`}</p>
      </>
    ),
    stage: at(6, <VitMovie />),
    takeaway: 'ViT: patch → flatten → linear → token; add CLS and position; transformer.',
  },
  {
    title: 'ConvNeXt: the CNN, modernised',
    body: (
      <>
        <p>{`After ViT, a fair question was whether convolution had really lost, or only its training recipe had aged. ConvNeXt starts from ResNet-50 (76.1% top-1) and borrows one idea at a time. A better training recipe alone gives 78.8%. Changing the block counts to 3-3-9-3, a 4×4 patchify stem, depthwise filters, an inverted bottleneck, 7×7 kernels, GELU and LayerNorm bring it to about 82.0%, the level of the transformers of the time, with only convolutions.`}</p>
        <p>{`Look at the block with 96 channels. The 7×7 filter is depthwise: 49·96 = ${n0(CNX.dw)} weights, where a full 7×7 convolution would have 49·96·96 = ${n0(CNX.full7)}, ${CNX.ratio7} times more. A 1×1 layer widens to 384 channels (${n0(CNX.up)} weights) and another narrows back (${n0(CNX.down)}); the block is ${n0(CNX.block)} weights, plus a skip. Wide in the middle is the MobileNetV2 shape again; the big kernel and the patch stem come from the transformer side.`}</p>
        <p>{`The stem is easy to count. ResNet's takes (224 + 6 − 7) ÷ 2 + 1 = 112, then a pool to 56. ConvNeXt's one 4×4 convolution at stride 4 gives (224 − 4) ÷ 4 + 1 = ${CNX.stemOut} directly, with ${n0(CNX.stemParams)} weights, the same non-overlapping patches as ViT. All accuracies are approximate published numbers.`}</p>
      </>
    ),
    stage: at(7, <ConvNeXtMovie />),
    takeaway: 'ConvNeXt = ResNet + ViT-era design choices; 76.1 → 82.0 without attention.',
  },
  {
    title: 'Accuracy against cost: the picture of the decade',
    body: (
      <>
        <p>{`Compare two models with one line of division. EfficientNet-B0 scores ${COMPARE.a.top1}% top-1 with ${COMPARE.a.p} million weights and ${COMPARE.a.g} billion multiply-adds: ${COMPARE.perA.toFixed(0)} points per billion. VGG-16 scores ${COMPARE.b.top1}% with ${COMPARE.b.p} million weights and ${COMPARE.b.g} billion: ${COMPARE.perB.toFixed(1)}. VGG-16 needs ${COMPARE.fewerG.toFixed(0)} times the compute and ${COMPARE.fewerP.toFixed(0)} times the weights for ${(COMPARE.a.top1 - COMPARE.b.top1).toFixed(1)} points less.`}</p>
        <p>The two charts put eleven models on that axis, in the year order they appeared. Up and to the left is better: more accuracy for fewer weights or fewer multiply-adds. Weights and compute are different costs. The first chart is about memory and download size; the second is about speed. VGG's weights sit mostly in its dense layers (see the VGG step), while a ViT's cost is mostly compute: 86.6 million weights but 17.6 billion multiply-adds. The numbers are approximate public ImageNet-1k top-1 figures for single-crop evaluation with common released weights; the exact recipes differ between models, so read differences of a point or two as rough.</p>
      </>
    ),
    stage: at(8, <ChartMovie />),
    takeaway: 'Plot accuracy against weights and against compute: the frontier moved left.',
  },
  {
    title: 'Choosing one: start from the budget',
    body: (
      <>
        <p>{`Pick by constraint, not by fame. Say a phone sustains 15 billion multiply-adds a second and you want 30 images a second: 15 ÷ 30 = ${BUDGETS[0].g} billion per image. Only ${BUDGETS[0].fits.join(' and ')} fit, and ${BUDGETS[0].best.n} (${BUDGETS[0].best.top1}%) is the better. A laptop CPU at 150 ÷ 30 = ${BUDGETS[1].g} billion fits ${BUDGETS[1].fits.length} of the eleven, and ${BUDGETS[1].best.n} (${BUDGETS[1].best.top1}%) is the most accurate of them. A server GPU at ${BUDGETS[2].g} billion fits all ${BUDGETS[2].fits.length}, and the answer is still ${BUDGETS[2].best.n}: the budget stops being the limit and data and training start to matter. These device speeds are assumed to keep the arithmetic simple, so measure real latency on yours.`}</p>
        <p>As rules of thumb: for small devices, MobileNet or an EfficientNet; for a dependable baseline that every library supports, a ResNet; for the best accuracy from a modest CNN budget, ConvNeXt; when you can start from a large pretrained checkpoint, or have a huge dataset, a ViT, which also transfers to detection and segmentation (see the <a href="/docs/deep-learning/vision-architectures">full article</a>). In practice you rarely train from zero: choose the pretrained checkpoint, then fine-tune.</p>
      </>
    ),
    stage: at(9, <ChooseMovie />),
    takeaway: 'Divide the device speed by the frame rate; take the best model that fits.',
  },
  {
    title: 'Check yourself',
    body: (
      <>
        <dl className="lsn-qa"><dt>How many tokens does a ViT with 16-pixel patches see for a 384×384 image?</dt><dd>{`(384 ÷ 16)² = ${tokQ} patches plus the CLS token: ${tokQ + 1}. Attention scores grow as ${tokQ + 1}².`}</dd></dl>
        <dl className="lsn-qa"><dt>What fraction of the cost does a depthwise-separable 3×3 layer with 64 output channels need?</dt><dd>{`1/64 + 1/9 = ${sepQ.toFixed(4)}, so about ${(1 / sepQ).toFixed(1)} times fewer multiply-adds than a standard 3×3.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why prefer two 3×3 layers to one 5×5?</dt><dd>{`The same 5×5 view with ${n0(VGG_P64.two)} instead of ${n0(VGG_P64.five)} weights (64 channels), plus an extra ReLU.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does a 1×1 squeeze buy in Inception?</dt><dd>{`The 5×5 branch drops from ${n0(INC.b3direct)} to ${n0(INC.b3red + INC.b3)} weights.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why do residual connections allow depth?</dt><dd>The identity is always available (F = 0), and the gradient reaches early layers through the skip almost unscaled.</dd></dl>
        <dl className="lsn-qa"><dt>When would you choose a ViT over a CNN?</dt><dd>When you have a large pretrained checkpoint or a lot of data and compute; with little data a CNN's built-in locality helps more.</dd></dl>
      </>
    ),
    stage: at(10, <RecapMovie />),
    takeaway: 'Locality, sharing, skips, patches: each design is a bias plus a cost.',
  },
];

export default function LcVisionArchitectures({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
