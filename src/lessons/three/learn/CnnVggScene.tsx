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
