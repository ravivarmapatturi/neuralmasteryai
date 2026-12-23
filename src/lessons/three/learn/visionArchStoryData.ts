/**
 * Every number in the vision-architectures lesson. The running 8x8 digit comes from cnnStoryData.ts; everything else is
 * computed here with exact arithmetic (parameter counts, multiply-add counts, small vectors, softmax). The published
 * accuracy / size figures in MODELS and LADDER are approximate public benchmark numbers (ImageNet-1k top-1, single crop).
 */
import { DIGIT7, K_SUM, K_VERT, RGB_HAND, K3, conv2, dot, outSize, patchAt, type Grid } from './cnnStoryData';

export const n0 = (v: number) => Math.round(v).toLocaleString('en-US');
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);

/* ---------- 1. the timeline ---------- */
export const LENET = (() => {
  const c1 = 5 * 5 * 1 * 6 + 6, c3 = 5 * 5 * 6 * 16 + 16, c5 = 5 * 5 * 16 * 120 + 120, f6 = 120 * 84 + 84, out = 84 * 10 + 10;
  return { c1, c3, c5, f6, out, total: c1 + c3 + c5 + f6 + out, outSz: outSize(32, 5, 0, 1) };
})();
export const ALEX1 = { w: 11 * 11 * 3 * 96, withBias: 11 * 11 * 3 * 96 + 96, outSz: outSize(227, 11, 0, 4) };
export type Arch = { id: string; name: string; year: number; idea: string; color: string; layers: string; params: number };
export const ARCHS: Arch[] = [
  { id: 'lenet', name: 'LeNet-5', year: 1998, idea: 'conv + pool, learned filters', color: '#64748b', layers: '5 weight layers', params: LENET.total },
  { id: 'alex', name: 'AlexNet', year: 2012, idea: 'ReLU, dropout, GPUs, deeper', color: '#ea580c', layers: '8 weight layers', params: 61_100_840 },
  { id: 'vgg', name: 'VGG-16', year: 2014, idea: 'only 3×3 filters, stacked', color: '#2563eb', layers: '16 weight layers', params: 138_357_544 },
  { id: 'inc', name: 'Inception', year: 2014, idea: 'parallel branches, 1×1 squeeze', color: '#0d9488', layers: '22 layers', params: 6_600_000 },
  { id: 'res', name: 'ResNet', year: 2015, idea: 'skip connection y = F(x) + x', color: '#7c3aed', layers: '18 to 152 layers', params: 25_600_000 },
  { id: 'mob', name: 'MobileNet', year: 2017, idea: 'depthwise + pointwise', color: '#16a34a', layers: '28 layers', params: 4_200_000 },
  { id: 'eff', name: 'EfficientNet', year: 2019, idea: 'scale depth, width, size together', color: '#d97706', layers: 'B0 to B7', params: 5_300_000 },
  { id: 'vit', name: 'ViT', year: 2020, idea: 'patches as tokens, no conv', color: '#dc2626', layers: '12 transformer blocks', params: 86_600_000 },
  { id: 'cnx', name: 'ConvNeXt', year: 2022, idea: 'a ResNet modernised', color: '#0891b2', layers: '3-3-9-3 blocks', params: 28_600_000 },
];

/* ---------- 2. VGG: stack small filters ---------- */
export const VGG_PATCH = (() => {
  let best = { i: 0, j: 0, sc: -1 };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const p = patchAt(DIGIT7, i, j, 5);
    const mid = conv2(p, K_SUM);
    const sc = Math.abs(dot(mid, K_VERT));
    if (sc > best.sc) best = { i, j, sc };
  }
  const patch = patchAt(DIGIT7, best.i, best.j, 5);
  const mid = conv2(patch, K_SUM); // 3x3
  const out = dot(mid, K_VERT);
  // the single 5x5 kernel that does both steps: full convolution of the two kernels
  const eff: Grid = Array.from({ length: 5 }, (_, a) => Array.from({ length: 5 }, (_, b) => {
    let s = 0;
    for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) { const u = a - p, v = b - q; if (u >= 0 && u < 3 && v >= 0 && v < 3) s += K_VERT[p][q] * K_SUM[u][v]; }
    return s;
  }));
  const out5 = dot(patch, eff);
  const midProds = patchAt(patch, 0, 0, 3).flat().map((v) => v); // first 3x3 window of the patch (for the first mid pixel)
  return { i: best.i, j: best.j, patch, mid, out, eff, out5, midFirst: mid[0][0], midWin: midProds, midOutAll: mid.flat() };
})();
export const VGG_PARAMS = (C: number) => ({ C, two: 2 * 9 * C * C, five: 25 * C * C, three: 3 * 9 * C * C, seven: 49 * C * C });
export const VGG_P64 = VGG_PARAMS(64);
export const VGG_RF = [3, 5, 7];
export const VGG16 = (() => {
  const cfg: (number | 'M')[] = [64, 64, 'M', 128, 128, 'M', 256, 256, 256, 'M', 512, 512, 512, 'M', 512, 512, 512, 'M'];
  const layers: { name: string; params: number; shape: string }[] = [];
  let cin = 3, hw = 224, ci = 0;
  for (const c of cfg) {
    if (c === 'M') { hw /= 2; continue; }
    ci++;
    layers.push({ name: `conv${ci}`, params: 9 * cin * c + c, shape: `${hw}×${hw}×${c}` });
    cin = c;
  }
  const fcs = [[7 * 7 * 512, 4096], [4096, 4096], [4096, 1000]];
  fcs.forEach(([a, b], k) => layers.push({ name: `fc${k + 1}`, params: a * b + b, shape: `${b}` }));
  const conv = sum(layers.filter((l) => l.name.startsWith('conv')).map((l) => l.params));
  const fc = sum(layers.filter((l) => l.name.startsWith('fc')).map((l) => l.params));
  return { layers, conv, fc, total: conv + fc, fc1: layers[13].params, fc1Share: layers[13].params / (conv + fc) };
})();

/* ---------- 3. Inception ---------- */
export const INC = (() => {
  const cin = 192, hw = 28, pos = hw * hw;
  const b1 = cin * 64;
  const b2red = cin * 96, b2 = 9 * 96 * 128, b2direct = 9 * cin * 128;
  const b3red = cin * 16, b3 = 25 * 16 * 32, b3direct = 25 * cin * 32;
  const b4 = cin * 32;
  const withBottle = b1 + b2red + b2 + b3red + b3 + b4;
  const direct = b1 + b2direct + b3direct + b4;
  return { cin, hw, pos, b1, b2red, b2, b2direct, b3red, b3, b3direct, b4, withBottle, direct, outCh: 64 + 128 + 32 + 32, macDirect5: b3direct * pos, macBottle5: (b3red + b3) * pos };
})();

/* ---------- 4. ResNet ---------- */
const mv = (W: number[][], x: number[]) => W.map((r) => sum(r.map((w, i) => w * x[i])));
export const RES = (() => {
  const x = [2, 1, 3];
  const W1 = [[1, 0, -1], [0, 1, 1], [1, -1, 0]];
  const W2 = [[0, 1, 0], [0, 0, -1], [1, 0, 0]];
  const a = mv(W1, x), h = a.map((v) => Math.max(0, v)), F = mv(W2, h), y = F.map((v, i) => v + x[i]);
  const zero = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const F0 = mv(zero, h);
  return { x, W1, W2, a, h, F, y, F0, y0: F0.map((v, i) => v + x[i]) };
})();
export const GRAD = [1, 5, 10, 20, 56].map((L) => ({ L, plain: Math.pow(0.8, L), res: Math.pow(0.95, L) }));
/** schematic training-error curves (shape after the published CIFAR-10 plot); not measured here */
export const DEGRADE = {
  plain20: (t: number) => 0.06 + 0.5 * Math.exp(-5 * t),
  plain56: (t: number) => 0.13 + 0.5 * Math.exp(-3.4 * t),
  res20: (t: number) => 0.05 + 0.5 * Math.exp(-5 * t),
  res56: (t: number) => 0.02 + 0.5 * Math.exp(-4.6 * t),
};
export const RES_TABLE = [{ name: 'ResNet-20', err: 8.75 }, { name: 'ResNet-32', err: 7.51 }, { name: 'ResNet-44', err: 7.17 }, { name: 'ResNet-56', err: 6.97 }, { name: 'ResNet-110', err: 6.43 }];

/* ---------- 5. MobileNet ---------- */
export const PW = [[1, 1, 1], [1, 0, -1], [0, 1, 0], [-1, 1, 1]];
export const SEP = (() => {
  const parts = RGB_HAND.parts; // the three per-channel sums of one 3x3x3 position
  const outs = PW.map((r) => sum(r.map((w, c) => w * parts[c])));
  // standard conv with 4 filters, each filter o = pw[o][c] * K3[c]
  const std = PW.map((r) => sum(RGB_HAND.patches.map((p, c) => sum(p.flat().map((v, q) => v * r[c] * K3[c][Math.floor(q / 3)][q % 3])))));
  return { parts, outs, std, M: 3, N: 4, stdMul: 4 * 27, dw: 27, pw: 4 * 3, sepMul: 27 + 12 };
})();
export const SEP_LAYER = (() => {
  const hw = 14, M = 256, N = 256;
  const std = hw * hw * 9 * M * N, dw = hw * hw * 9 * M, pw = hw * hw * M * N;
  return { hw, M, N, std, dw, pw, sep: dw + pw, ratio: std / (dw + pw), formula: 1 / N + 1 / 9 };
})();
export const INVRES = { cin: 24, e: 6, mid: 24 * 6, pwUp: 24 * 144, dw: 9 * 144, pwDown: 144 * 24, total: 24 * 144 + 9 * 144 + 144 * 24 };

/* ---------- 6. EfficientNet ---------- */
export const EFF = { a: 1.2, b: 1.1, g: 1.15 };
export const effAt = (phi: number) => {
  const d = Math.pow(EFF.a, phi), w = Math.pow(EFF.b, phi), r = Math.pow(EFF.g, phi);
  return { phi, d, w, r, res: Math.round(224 * r), flops: d * w * w * r * r, two: Math.pow(2, phi) };
};
export const EFF_BASE = EFF.a * EFF.b * EFF.b * EFF.g * EFF.g;
export const EFF_ONE = { dep: 4, wid: 2, res: 2 }; // each alone gives x4 multiply-adds
export const EFF_PUB = [
  { n: 'B0', res: 224, p: 5.3, top1: 77.1 }, { n: 'B1', res: 240, p: 7.8, top1: 79.1 }, { n: 'B3', res: 300, p: 12, top1: 81.6 },
  { n: 'B5', res: 456, p: 30, top1: 83.6 }, { n: 'B7', res: 600, p: 66, top1: 84.3 },
];

/* ---------- 7. ViT ---------- */
export const VIT = (() => {
  const P = 4, D = 3, grid = DIGIT7.length / P; // 2x2 patches of 4x4
  const patches: Grid[] = [];
  for (let a = 0; a < grid; a++) for (let b = 0; b < grid; b++) patches.push(patchAt(DIGIT7, a * P, b * P, P));
  const W: number[][] = Array.from({ length: D }, (_, r) => Array.from({ length: P * P }, (_, c) => ((r * 7 + c * 3) % 5) - 2));
  const flatP = patches.map((p) => p.flat());
  const emb = flatP.map((f) => W.map((row) => sum(row.map((w, c) => w * f[c]))));
  const cls = [1, 0, -1];
  const pos = Array.from({ length: patches.length + 1 }, (_, k) => Array.from({ length: D }, (_, d) => ((k * 2 + d * 3) % 5) - 2));
  const tok0 = [cls, ...emb];
  const tok = tok0.map((t, k) => t.map((v, d) => v + pos[k][d]));
  // one self-attention step without learned projections: score = cosine similarity of two tokens, softmax per row
  const nrm = (a: number[]) => Math.sqrt(sum(a.map((v) => v * v)));
  const sc = tok.map((a) => tok.map((b) => sum(a.map((v, d) => v * b[d])) / (nrm(a) * nrm(b))));
  const att = sc.map((r) => { const m = Math.max(...r), e = r.map((v) => Math.exp(v - m)), s = sum(e); return e.map((v) => v / s); });
  const clsOut = tok[0].map((_, d) => sum(att[0].map((w, j) => w * tok[j][d])));
  const hand = 1; // which patch we embed by hand
  const rowPart = (r: number) => [0, 1, 2, 3].map((a) => sum([0, 1, 2, 3].map((b) => W[r][a * 4 + b] * flatP[hand][a * 4 + b])));
  return { P, D, grid, patches, W, flatP, emb, cls, pos, tok0, tok, sc, att, clsOut, hand, rowPart };
})();
export const VIT_B = { patches: 14 * 14, tokens: 14 * 14 + 1, patchDim: 16 * 16 * 3, embedParams: 16 * 16 * 3 * 768 + 768, pairs: (14 * 14 + 1) ** 2, pairsDouble: (28 * 28 + 1) ** 2 };

/* ---------- 8. ConvNeXt ---------- */
export const LADDER = [
  { n: 'ResNet-50, original recipe', top1: 76.1 }, { n: 'modern training recipe', top1: 78.8 }, { n: 'stage ratio 3-3-9-3', top1: 79.4 }, { n: '4×4 patchify stem', top1: 79.5 },
  { n: 'depthwise, wider (ResNeXt-ify)', top1: 80.5 }, { n: 'inverted bottleneck', top1: 80.6 }, { n: '7×7 kernel', top1: 80.6 }, { n: 'GELU, fewer norms, LayerNorm', top1: 81.5 }, { n: 'separate downsampling = ConvNeXt-T', top1: 82.0 },
];
export const CNX = (() => {
  const d = 96;
  const dw = 49 * d, up = d * 4 * d, down = 4 * d * d, full7 = 49 * d * d;
  return { d, dw, up, down, block: dw + up + down, full7, ratio7: full7 / dw, stemOut: outSize(224, 4, 0, 4), stemParams: 4 * 4 * 3 * 96 + 96, resBlock: 256 * 64 + 9 * 64 * 64 + 64 * 256 };
})();

/* ---------- 9. accuracy vs cost ---------- */
export type Model = { n: string; year: number; p: number; g: number; top1: number; color: string; fam: string };
export const MODELS: Model[] = [
  { n: 'AlexNet', year: 2012, p: 61.1, g: 0.71, top1: 56.5, color: '#ea580c', fam: 'plain' },
  { n: 'VGG-16', year: 2014, p: 138.4, g: 15.5, top1: 71.6, color: '#2563eb', fam: 'plain' },
  { n: 'GoogLeNet', year: 2014, p: 6.6, g: 1.5, top1: 69.8, color: '#0d9488', fam: 'inception' },
  { n: 'ResNet-18', year: 2015, p: 11.7, g: 1.8, top1: 69.8, color: '#7c3aed', fam: 'resnet' },
  { n: 'ResNet-50', year: 2015, p: 25.6, g: 4.1, top1: 76.1, color: '#7c3aed', fam: 'resnet' },
  { n: 'ResNet-152', year: 2015, p: 60.2, g: 11.5, top1: 78.3, color: '#7c3aed', fam: 'resnet' },
  { n: 'MobileNetV1', year: 2017, p: 4.2, g: 0.57, top1: 70.6, color: '#16a34a', fam: 'mobile' },
  { n: 'MobileNetV2', year: 2018, p: 3.5, g: 0.30, top1: 71.9, color: '#16a34a', fam: 'mobile' },
  { n: 'EfficientNet-B0', year: 2019, p: 5.3, g: 0.39, top1: 77.1, color: '#d97706', fam: 'effnet' },
  { n: 'ViT-B/16', year: 2020, p: 86.6, g: 17.6, top1: 81.1, color: '#dc2626', fam: 'vit' },
  { n: 'ConvNeXt-T', year: 2022, p: 28.6, g: 4.5, top1: 82.1, color: '#0891b2', fam: 'convnext' },
];
export const M_BY = (n: string) => MODELS.find((m) => m.n === n)!;
export const COMPARE = (() => {
  const a = M_BY('EfficientNet-B0'), b = M_BY('VGG-16');
  return { a, b, perA: a.top1 / a.g, perB: b.top1 / b.g, fewerG: b.g / a.g, fewerP: b.p / a.p };
})();

/* ---------- 10. choosing ---------- */
export const BUDGETS = [
  { id: 'phone', name: 'phone', rate: 15, fps: 30 },
  { id: 'laptop', name: 'laptop CPU', rate: 150, fps: 30 },
  { id: 'server', name: 'server GPU', rate: 600, fps: 30 },
].map((b) => {
  const g = b.rate / b.fps;
  const fits = MODELS.filter((m) => m.g <= g);
  const best = fits.reduce((a, m) => (m.top1 > a.top1 ? m : a), fits[0]);
  return { ...b, g, fits: fits.map((m) => m.n), best };
});

export const QA2 = {
  patches: VIT_B.patches, tokens: VIT_B.tokens, sepRatio: SEP_LAYER.ratio, vggSave: 1 - VGG_P64.two / VGG_P64.five, incRatio: INC.b3direct / (INC.b3red + INC.b3),
};
