/** VGG-16 shapes on the shared architecture strip: 224×224×3 → … → 7×7×512 → 25,088 → 4,096 → 1,000. */
import { ARCH_COLORS as C, ArchStripMovie, type ArchLayer } from '../kit/ArchStrip';

/** each conv stage stands for its block of 2-3 identical 3×3 convolutions */
export const VGG: ArchLayer[] = [
  { kind: 'tensor', s: { h: 224, w: 224, c: 3 }, color: C.input, label: 'input image' },
  { kind: 'tensor', s: { h: 224, w: 224, c: 64 }, op: 'conv 3×3 ×64', color: C.conv, win: 'conv' },
  { kind: 'tensor', s: { h: 112, w: 112, c: 64 }, op: 'max pool 2×2', color: C.pool, win: 'pool' },
  { kind: 'tensor', s: { h: 112, w: 112, c: 128 }, op: 'conv ×128', color: C.conv, win: 'conv' },
  { kind: 'tensor', s: { h: 56, w: 56, c: 128 }, op: 'pool', color: C.pool, win: 'pool' },
  { kind: 'tensor', s: { h: 56, w: 56, c: 256 }, op: 'conv ×256', color: C.conv, win: 'conv' },
  { kind: 'tensor', s: { h: 28, w: 28, c: 256 }, op: 'pool', color: C.pool, win: 'pool' },
  { kind: 'tensor', s: { h: 28, w: 28, c: 512 }, op: 'conv ×512', color: C.conv, win: 'conv' },
  { kind: 'tensor', s: { h: 14, w: 14, c: 512 }, op: 'pool', color: C.pool, win: 'pool' },
  { kind: 'tensor', s: { h: 14, w: 14, c: 512 }, op: 'conv ×512', color: C.conv, win: 'conv' },
  { kind: 'tensor', s: { h: 7, w: 7, c: 512 }, op: 'pool', color: C.pool, win: 'pool' },
  { kind: 'vec', n: 7 * 7 * 512, op: 'flatten', color: C.flat },
  { kind: 'vec', n: 4096, op: 'dense + ReLU', color: C.dense },
  { kind: 'vec', n: 1000, op: 'dense + softmax', color: C.out },
];
export const VggMovie = () => <ArchStripMovie layers={VGG} duration={10.2} note="VGG-16 shapes: each blue block stands for 2-3 identical 3×3 convolutions; sizes drawn on a log scale" />;

/** a convolutional autoencoder on 28×28 digits: encoder squeezes to a 16-number code, decoder rebuilds the image */
export const AUTOENCODER: ArchLayer[] = [
  { kind: 'tensor', s: { h: 28, w: 28, c: 1 }, color: C.input, label: 'input digit' },
  { kind: 'tensor', s: { h: 14, w: 14, c: 32 }, op: 'conv stride 2 ×32', color: C.conv, win: 'conv' },
  { kind: 'tensor', s: { h: 7, w: 7, c: 64 }, op: 'conv stride 2 ×64', color: C.conv, win: 'conv' },
  { kind: 'vec', n: 7 * 7 * 64, op: 'flatten', color: C.flat },
  { kind: 'vec', n: 16, op: 'dense', color: C.code, label: 'code (bottleneck)' },
  { kind: 'vec', n: 7 * 7 * 64, op: 'dense', color: C.flat },
  { kind: 'tensor', s: { h: 7, w: 7, c: 64 }, op: 'reshape', color: C.dense },
  { kind: 'tensor', s: { h: 14, w: 14, c: 32 }, op: 'transposed conv ×32', color: C.dense, win: 'conv' },
  { kind: 'tensor', s: { h: 28, w: 28, c: 1 }, op: 'transposed conv ×1', color: C.input, win: 'conv', label: 'reconstruction' },
];
export const AutoencoderArchMovie = () => <ArchStripMovie layers={AUTOENCODER} duration={9.6} camera={[0, 2.2, 13.6]} opts={{ gap: 1.0, vecGap: 1.35 }} note="encoder (blue) squeezes 784 pixels into 16 numbers; decoder (green) rebuilds the 28×28 image from them" />;

/** DCGAN on 28×28 digits: generator turns 100 random numbers into an image; discriminator scores real vs fake */
export const DCGAN: ArchLayer[] = [
  { kind: 'vec', n: 100, color: C.code, label: 'random noise z' },
  { kind: 'tensor', s: { h: 7, w: 7, c: 128 }, op: 'dense + reshape', color: C.dense },
  { kind: 'tensor', s: { h: 14, w: 14, c: 64 }, op: 'transposed conv ×64', color: C.dense, win: 'conv' },
  { kind: 'tensor', s: { h: 28, w: 28, c: 1 }, op: 'transposed conv ×1', color: C.input, win: 'conv', label: 'fake image' },
  { kind: 'tensor', s: { h: 14, w: 14, c: 64 }, op: 'conv stride 2 ×64', color: C.conv, win: 'conv' },
  { kind: 'tensor', s: { h: 7, w: 7, c: 128 }, op: 'conv stride 2 ×128', color: C.conv, win: 'conv' },
  { kind: 'vec', n: 7 * 7 * 128, op: 'flatten', color: C.flat },
  { kind: 'vec', n: 1, op: 'dense + sigmoid', color: C.out, label: 'real or fake?' },
];
export const GanArchMovie = () => <ArchStripMovie layers={DCGAN} duration={9} camera={[0, 2.2, 13.6]} opts={{ gap: 1.0, vecGap: 1.35 }} note="generator (green) makes an image from noise; discriminator (blue) outputs the probability it is real" />;

/** diffusion denoiser: a U-Net that takes a noisy image (and the step t) and predicts the noise in it */
export const UNET: ArchLayer[] = [
  { kind: 'tensor', s: { h: 64, w: 64, c: 3 }, color: C.input, label: 'noisy image x_t' },
  { kind: 'tensor', s: { h: 64, w: 64, c: 64 }, op: 'conv ×64', color: C.conv, win: 'conv' },
  { kind: 'tensor', s: { h: 32, w: 32, c: 128 }, op: 'down', color: C.conv, win: 'pool' },
  { kind: 'tensor', s: { h: 16, w: 16, c: 256 }, op: 'down', color: C.conv, win: 'pool' },
  { kind: 'tensor', s: { h: 8, w: 8, c: 512 }, op: 'down', color: C.code, win: 'pool', label: 'bottleneck' },
  { kind: 'tensor', s: { h: 16, w: 16, c: 256 }, op: 'up', color: C.dense, win: 'conv' },
  { kind: 'tensor', s: { h: 32, w: 32, c: 128 }, op: 'up', color: C.dense, win: 'conv' },
  { kind: 'tensor', s: { h: 64, w: 64, c: 64 }, op: 'up', color: C.dense, win: 'conv' },
  { kind: 'tensor', s: { h: 64, w: 64, c: 3 }, op: 'conv ×3', color: C.out, win: 'conv', label: 'predicted noise ε' },
];
export const UnetMovie = () => <ArchStripMovie layers={UNET} duration={9.4} camera={[0, 1.6, 14.4]} opts={{ gap: 0.85 }} skips={[[3, 5, 'skip connections copy detail across'], [2, 6], [1, 7]]} note="down path (blue) gathers context, up path (green) restores detail; purple skips copy each level across" />;

/** ResNet-18 stage shapes; each stage is two residual blocks whose input is added back to their output (purple skips) */
export const RESNET18: ArchLayer[] = [
  { kind: 'tensor', s: { h: 224, w: 224, c: 3 }, color: C.input, label: 'input image' },
  { kind: 'tensor', s: { h: 112, w: 112, c: 64 }, op: 'conv 7×7 /2', color: C.conv, win: 'conv' },
  { kind: 'tensor', s: { h: 56, w: 56, c: 64 }, op: 'max pool /2', color: C.pool, win: 'pool' },
  { kind: 'tensor', s: { h: 56, w: 56, c: 64 }, op: 'stage 1: 2 res blocks', color: C.conv, win: 'conv' },
  { kind: 'tensor', s: { h: 28, w: 28, c: 128 }, op: 'stage 2', color: C.conv, win: 'conv' },
  { kind: 'tensor', s: { h: 14, w: 14, c: 256 }, op: 'stage 3', color: C.conv, win: 'conv' },
  { kind: 'tensor', s: { h: 7, w: 7, c: 512 }, op: 'stage 4', color: C.conv, win: 'conv' },
  { kind: 'vec', n: 512, op: 'global avg pool', color: C.flat },
  { kind: 'vec', n: 1000, op: 'dense + softmax', color: C.out },
];
export const ResNetMovie = () => <ArchStripMovie layers={RESNET18} duration={9} camera={[0, 1.8, 13.4]} opts={{ gap: 0.9 }} skips={[[2, 3, 'residual: x + F(x) inside every block'], [3, 4], [4, 5], [5, 6]]} note="purple arrows: each stage adds its input back to its output, so gradients flow straight through 18 layers" />;

/** ViT-B/16: cut the image into 16×16 patches, embed each as a 768-number token, run a transformer encoder */
export const VIT_B16: ArchLayer[] = [
  { kind: 'tensor', s: { h: 224, w: 224, c: 3 }, color: C.input, label: 'input image' },
  { kind: 'tensor', s: { h: 14, w: 14, c: 768 }, op: 'patch embed 16×16', color: C.conv, win: 'conv' },
  { kind: 'vec', n: 197, op: '+[CLS] +pos', color: C.code },
  { kind: 'vec', n: 197, op: '×12 transformer', color: C.dense },
  { kind: 'vec', n: 768, op: '[CLS] out', color: C.flat },
  { kind: 'vec', n: 1000, op: 'head + softmax', color: C.out },
];
export const VitMovie = () => <ArchStripMovie layers={VIT_B16} duration={7.6} camera={[0, 1.8, 12.4]} opts={{ gap: 1.1, vecGap: 1.9 }} note="14 × 14 = 196 patch tokens + 1 [CLS] = 197 tokens of 768 numbers; each of the 12 layers is self-attention + MLP" />;
