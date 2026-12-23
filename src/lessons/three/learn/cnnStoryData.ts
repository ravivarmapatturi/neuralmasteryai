/**
 * Every number in the CNN lesson. One running tiny image (an 8x8 handwritten 7, pixels 0..9) goes through every movie.
 * Nothing is typed in except the three tiny digit images and the kernels; all sums, maps, shapes, counts and the little
 * network's probabilities are computed here (exact arithmetic, deterministic).
 */
export type Grid = number[][];

const parse = (s: string): Grid => s.trim().split('\n').map((r) => r.trim().split(/\s+/).map(Number));

export const DIGIT7 = parse(`
0 0 0 0 0 0 0 0
0 7 9 9 9 9 8 0
0 0 0 0 0 6 9 0
0 0 0 0 3 9 4 0
0 0 0 0 8 6 0 0
0 0 0 2 9 3 0 0
0 0 0 6 8 0 0 0
0 0 0 0 0 0 0 0`);
/** a second, slightly different 7: the network's stored idea of a "7" */
const PROTO7 = parse(`
0 0 0 0 0 0 0 0
0 0 8 9 9 9 7 0
0 0 0 0 0 7 9 0
0 0 0 0 5 9 2 0
0 0 0 0 9 5 0 0
0 0 0 4 9 1 0 0
0 0 0 8 6 0 0 0
0 0 0 0 0 0 0 0`);
const PROTO1 = parse(`
0 0 0 0 0 0 0 0
0 0 0 5 9 0 0 0
0 0 4 9 9 0 0 0
0 0 0 0 9 0 0 0
0 0 0 0 9 1 0 0
0 0 0 0 9 0 0 0
0 0 0 5 9 6 0 0
0 0 0 0 0 0 0 0`);
const PROTO0 = parse(`
0 0 0 0 0 0 0 0
0 0 6 9 9 5 0 0
0 0 9 3 1 9 0 0
0 0 9 1 0 9 0 0
0 0 9 0 2 9 0 0
0 0 9 2 3 9 0 0
0 0 5 9 9 6 0 0
0 0 0 0 0 0 0 0`);
export const PROTOS = [{ name: '7', img: PROTO7 }, { name: '1', img: PROTO1 }, { name: '0', img: PROTO0 }];

export const N = 8;
export const K_VERT: Grid = [[1, 0, -1], [1, 0, -1], [1, 0, -1]];
export const K_HORZ: Grid = [[1, 1, 1], [0, 0, 0], [-1, -1, -1]];
export const K_DIAG: Grid = [[0, 1, 1], [-1, 0, 1], [-1, -1, 0]];
export const K_SUM: Grid = [[1, 1, 1], [1, 1, 1], [1, 1, 1]];
export const KERNELS = [
  { id: 'vert', name: 'vertical edge', k: K_VERT },
  { id: 'horz', name: 'horizontal edge', k: K_HORZ },
  { id: 'diag', name: 'diagonal edge', k: K_DIAG },
  { id: 'sum', name: 'brightness sum', k: K_SUM },
] as const;

export const outSize = (n: number, k: number, p: number, s: number) => Math.floor((n + 2 * p - k) / s) + 1;
export const padGrid = (g: Grid, p: number): Grid => {
  const n = g.length + 2 * p;
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => g[i - p]?.[j - p] ?? 0));
};
export const patchAt = (g: Grid, i: number, j: number, k = 3): Grid => Array.from({ length: k }, (_, a) => Array.from({ length: k }, (_, b) => g[i + a][j + b]));
export const dot = (a: Grid, b: Grid) => a.reduce((s, r, i) => s + r.reduce((t, v, j) => t + v * b[i][j], 0), 0);
export function conv2(img: Grid, k: Grid, pad = 0, stride = 1): Grid {
  const g = padGrid(img, pad), m = outSize(img.length, k.length, pad, stride);
  return Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => dot(patchAt(g, i * stride, j * stride, k.length), k)));
}
export const relu = (g: Grid): Grid => g.map((r) => r.map((v) => Math.max(0, v)));
export const flat = (g: Grid) => g.flat();
export function pool2(g: Grid, mode: 'max' | 'avg'): Grid {
  const m = g.length / 2;
  return Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => {
    const w = [g[2 * i][2 * j], g[2 * i][2 * j + 1], g[2 * i + 1][2 * j], g[2 * i + 1][2 * j + 1]];
    return mode === 'max' ? Math.max(...w) : w.reduce((s, v) => s + v, 0) / 4;
  }));
}
export const shiftRight = (g: Grid, d = 1): Grid => g.map((r) => r.map((_, j) => r[j - d] ?? 0));

/* ---------- 1. why not a dense layer ---------- */
export const DENSE_8 = { inputs: 64, outputs: 36, weights: 64 * 36, withBias: 64 * 36 + 36 };
export const CONV_8 = { weights: 9, withBias: 10, units: 36 };
/** one dense layer from an n x n image to a same-size n x n map, vs one 3x3 filter */
export const SCALE = [8, 28, 224].map((n) => ({ n, dense: (n * n) * (n * n), conv: 10 }));
export const BIG_DENSE = (224 * 224 * 3) * (224 * 224 * 64), BIG_CONV = 3 * 3 * 3 * 64 + 64;

/* ---------- 2. the worked patch: the position with most nonzero products ---------- */
function bestPatch(img: Grid, k: Grid) {
  let best = { i: 0, j: 0, score: -1 };
  const m = img.length - 2;
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
    const p = patchAt(img, i, j);
    const nz = p.flat().filter((v, q) => v !== 0 && k[Math.floor(q / 3)][q % 3] !== 0).length;
    const sc = nz * 100 + Math.abs(dot(p, k));
    if (sc > best.score) best = { i, j, score: sc };
  }
  return best;
}
const hp = bestPatch(DIGIT7, K_VERT);
export const HAND = (() => {
  const patch = patchAt(DIGIT7, hp.i, hp.j);
  const prods = patch.flat().map((v, q) => ({ v, w: K_VERT[Math.floor(q / 3)][q % 3], p: v * K_VERT[Math.floor(q / 3)][q % 3] }));
  return { i: hp.i, j: hp.j, patch, prods, sum: prods.reduce((s, r) => s + r.p, 0) };
})();
export const MAP_VERT = conv2(DIGIT7, K_VERT);
export const MAP_HORZ = conv2(DIGIT7, K_HORZ);
export const MAP_DIAG = conv2(DIGIT7, K_DIAG);
export const MAP_SUM = conv2(DIGIT7, K_SUM);
export const MAPS = [MAP_VERT, MAP_HORZ, MAP_DIAG, MAP_SUM];
export const absMax = (g: Grid) => Math.max(...g.flat().map(Math.abs));
/** three sample positions for the edge-kernel scene: flat, strong positive, strong negative */
export function samplePositions(map: Grid, img: Grid) {
  const m = map.length, all: { i: number; j: number; v: number }[] = [];
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) all.push({ i, j, v: map[i][j] });
  const flatPos = all.find((a) => a.v === 0 && patchAt(img, a.i, a.j).flat().every((x) => x === 0)) ?? all.find((a) => a.v === 0)!;
  return [flatPos, all.reduce((b, a) => (a.v > b.v ? a : b)), all.reduce((b, a) => (a.v < b.v ? a : b))];
}

/* ---------- 4. stride and padding ---------- */
export const SP = [
  { id: 'valid', name: 'no padding', p: 0, s: 1 },
  { id: 'same', name: 'padding 1', p: 1, s: 1 },
  { id: 'stride', name: 'padding 1, stride 2', p: 1, s: 2 },
] as const;
export const SP_OUT = SP.map((c) => ({ ...c, m: outSize(N, 3, c.p, c.s), raw: N + 2 * c.p - 3 }));

/* ---------- 5. three colour channels ---------- */
const chan = (bg: number, fg: number): Grid => DIGIT7.map((r) => r.map((v) => Math.round(bg + ((fg - bg) * v) / 9)));
/** a yellow digit (R 9, G 8, B 1) on a dark-blue wall (R 1, G 1, B 6) */
export const RGB: Grid[] = [chan(1, 9), chan(1, 8), chan(6, 1)];
export const RGB_COL = ['#dc2626', '#16a34a', '#2563eb'];
export const CH_NAME = ['R', 'G', 'B'];
export const neg = (k: Grid): Grid => k.map((r) => r.map((v) => (v === 0 ? 0 : -v)));
/** one 3x3x3 filter: 27 weights */
export const K3: Grid[] = [K_VERT, K_VERT, neg(K_VERT)];
export const rgbConv = (img: Grid[], k: Grid[]): Grid => {
  const parts = img.map((c, ci) => conv2(c, k[ci]));
  return parts[0].map((r, i) => r.map((_, j) => parts[0][i][j] + parts[1][i][j] + parts[2][i][j]));
};
export const MAP_RGB = rgbConv(RGB, K3);
export const RGB_HAND = (() => {
  let best = { i: 0, j: 0, sc: -1 };
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const sc = Math.abs(MAP_RGB[i][j]);
    if (sc > best.sc) best = { i, j, sc };
  }
  const patches = RGB.map((c) => patchAt(c, best.i, best.j));
  const prods = patches.map((p, ci) => p.map((r, a) => r.map((v, b) => v * K3[ci][a][b])));
  const parts = prods.map((g) => g.flat().reduce((s, v) => s + v, 0));
  return { i: best.i, j: best.j, patches, prods, parts, total: parts.reduce((s, v) => s + v, 0) };
})();
export const RGB_PARAMS = { one: 27, oneBias: 28, layer: BIG_CONV };

/* ---------- 6. pooling ---------- */
export const RELU_V = relu(MAP_VERT);
export const POOL_MAX = pool2(RELU_V, 'max'), POOL_AVG = pool2(RELU_V, 'avg');
export const POOL_HAND = (() => {
  let best = { i: 0, j: 0, sc: -1 };
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const w = [RELU_V[2 * i][2 * j], RELU_V[2 * i][2 * j + 1], RELU_V[2 * i + 1][2 * j], RELU_V[2 * i + 1][2 * j + 1]];
    const sc = new Set(w).size * 100 + (Math.max(...w) - Math.min(...w));
    if (sc > best.sc) best = { i, j, sc };
  }
  const w = [RELU_V[2 * best.i][2 * best.j], RELU_V[2 * best.i][2 * best.j + 1], RELU_V[2 * best.i + 1][2 * best.j], RELU_V[2 * best.i + 1][2 * best.j + 1]];
  return { i: best.i, j: best.j, w, max: Math.max(...w), sum: w.reduce((s, v) => s + v, 0), avg: w.reduce((s, v) => s + v, 0) / 4 };
})();
export const SHIFTED = shiftRight(DIGIT7, 1);
export const RELU_V_SHIFT = relu(conv2(SHIFTED, K_VERT));
export const POOL_MAX_SHIFT = pool2(RELU_V_SHIFT, 'max');
const same = (a: Grid, b: Grid) => a.flat().filter((v, q) => v === b.flat()[q]).length;
export const SHIFT_STATS = { convSame: same(RELU_V, RELU_V_SHIFT), convN: 36, poolSame: same(POOL_MAX, POOL_MAX_SHIFT), poolN: 9 };

/* ---------- 7. receptive field ---------- */
export type Layer = { k: number; s: number };
/** receptive field r and jump j after each layer: r += (k-1) * j, j *= s */
export function rfStack(layers: Layer[]) {
  let r = 1, j = 1;
  const out = [{ r, j }];
  for (const L of layers) { r += (L.k - 1) * j; j *= L.s; out.push({ r, j }); }
  return out;
}
export const RF_PLAIN = rfStack([{ k: 3, s: 1 }, { k: 3, s: 1 }, { k: 3, s: 1 }]);
export const RF_STRIDE = rfStack([{ k: 3, s: 2 }, { k: 3, s: 1 }, { k: 3, s: 1 }]);
export const RF_SIZES = [N, outSize(N, 3, 0, 1), outSize(6, 3, 0, 1), outSize(4, 3, 0, 1)];

/* ---------- 8. a full small CNN: 8x8x1 -> conv 3x3 x4 -> relu -> pool -> flatten -> dense 3 -> softmax ---------- */
export const FILTERS = [K_VERT, K_HORZ, K_DIAG, K_SUM];
export const FILTER_NAMES = ['vertical', 'horizontal', 'diagonal', 'sum'];
export const convRelu = (img: Grid) => FILTERS.map((k) => relu(conv2(img, k)));
export const features = (img: Grid) => convRelu(img).flatMap((m) => pool2(m, 'max').flat());
export const CONV_MAPS = convRelu(DIGIT7);
export const POOLED = CONV_MAPS.map((m) => pool2(m, 'max'));
export const FEAT = features(DIGIT7);
const TAU = 600;
/** the dense layer: weights = a class prototype's features (a nearest-mean classifier), bias = -half its squared length */
export const DENSE_W = PROTOS.map((p) => features(p.img));
export const DENSE_B = DENSE_W.map((w) => -0.5 * w.reduce((s, v) => s + v * v, 0));
export const SCORES = DENSE_W.map((w, c) => (w.reduce((s, v, i) => s + v * FEAT[i], 0) + DENSE_B[c]) / TAU);
export const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
export const PROBS = softmax(SCORES);
export const CNN_SHAPES = [
  { name: 'input', shape: '8×8×1', count: 64 },
  { name: 'conv 3×3, 4 filters', shape: '6×6×4', count: 144 },
  { name: 'ReLU', shape: '6×6×4', count: 144 },
  { name: 'max pool 2×2', shape: '3×3×4', count: 36 },
  { name: 'flatten', shape: '36', count: 36 },
  { name: 'dense 36→3', shape: '3', count: 3 },
  { name: 'softmax', shape: '3', count: 3 },
];
export const CNN_PARAMS = { conv: 4 * 9 + 4, dense: 36 * 3 + 3, total: 4 * 9 + 4 + 36 * 3 + 3 };
/** how much each filter adds to the "7" score */
export const SEVEN_PARTS = [0, 1, 2, 3].map((f) => { let s = 0; for (let q = 0; q < 9; q++) s += DENSE_W[0][f * 9 + q] * FEAT[f * 9 + q]; return s / TAU; });

/* ---------- 9. what filters look like ---------- */
/** a Gabor patch: the oriented-edge shape that first-layer filters of trained CNNs settle into (illustration, exact formula) */
export function gabor(theta: number, size = 5, sigma = 1.1, lambda = 3.2): Grid {
  const c = (size - 1) / 2;
  return Array.from({ length: size }, (_, i) => Array.from({ length: size }, (_, j) => {
    const x = j - c, y = i - c, xr = x * Math.cos(theta) + y * Math.sin(theta);
    return +(Math.exp(-(x * x + y * y) / (2 * sigma * sigma)) * Math.cos((2 * Math.PI * xr) / lambda)).toFixed(3);
  }));
}
export const GABORS = [0, 45, 90, 135].map((d) => ({ deg: d, k: gabor((d * Math.PI) / 180) }));
export const GABOR_MAPS = GABORS.map((g) => conv2(DIGIT7, g.k));
/** layer 2: a corner unit adds the (normalised) horizontal and vertical edge maps and fires only where both are on */
const hn = relu(MAP_HORZ), vn = relu(MAP_VERT), hm = Math.max(...hn.flat()), vm = Math.max(...vn.flat());
export const HN = hn.map((r) => r.map((v) => v / hm)), VN = vn.map((r) => r.map((v) => v / vm));
export const CORNER_THR = 1;
export const CORNER = HN.map((r, i) => r.map((v, j) => Math.max(0, v + VN[i][j] - CORNER_THR)));
export const CORNER_AT = (() => {
  let b = { i: 0, j: 0, v: -1 };
  CORNER.forEach((r, i) => r.forEach((v, j) => { if (v > b.v) b = { i, j, v }; }));
  return { ...b, h: HN[b.i][b.j], vv: VN[b.i][b.j] };
})();

/* ---------- 10. 1x1 convolution ---------- */
export const W11 = [[1, 1, 0, 0], [0, -1, 1, 1]]; // two output channels from the four feature maps
export const ONE_POS = (() => {
  let b = { i: 0, j: 0, sc: -1 };
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const v = CONV_MAPS.map((m) => m[i][j]);
    const sc = v.filter((x) => x > 0).length * 1000 + v.reduce((s, x) => s + x, 0);
    if (sc > b.sc) b = { i, j, sc };
  }
  const v = CONV_MAPS.map((m) => m[b.i][b.j]);
  const outs = W11.map((w) => w.reduce((s, x, c) => s + x * v[c], 0));
  return { i: b.i, j: b.j, v, outs };
})();
export const MAPS_11 = W11.map((w) => CONV_MAPS[0].map((r, i) => r.map((_, j) => w.reduce((s, x, c) => s + x * CONV_MAPS[c][i][j], 0))));
export const P11 = { weights: 4 * 2, withBias: 4 * 2 + 2 };
export const BOTTLE = {
  direct: 3 * 3 * 256 * 256,
  down: 256 * 64, mid: 3 * 3 * 64 * 64, up: 64 * 256,
  total: 256 * 64 + 3 * 3 * 64 * 64 + 64 * 256,
};

/* ---------- 11. translation equivariance ---------- */
export const MAP_VERT_SHIFT = conv2(SHIFTED, K_VERT);
export const EQUIV = (() => {
  let maxDiff = 0;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) maxDiff = Math.max(maxDiff, Math.abs(MAP_VERT_SHIFT[i][j + 1] - MAP_VERT[i][j]));
  const patchShift = patchAt(SHIFTED, HAND.i, HAND.j + 1);
  const gmax = Math.max(...RELU_V.flat()), gmaxShift = Math.max(...RELU_V_SHIFT.flat());
  const tmpl = dot(DIGIT7, DIGIT7), tmplShift = dot(DIGIT7, SHIFTED);
  return { maxDiff, patchShift, same: dot(patchShift, K_VERT), gmax, gmaxShift, tmpl, tmplShift };
})();

/* ---------- 12. check questions ---------- */
export const QA = {
  size: { n: 32, k: 5, p: 0, s: 1, out: outSize(32, 5, 0, 1) },
  params: { cin: 64, cout: 128, k: 3, total: 3 * 3 * 64 * 128 + 128 },
  rf: rfStack([{ k: 3, s: 1 }, { k: 3, s: 1 }, { k: 3, s: 1 }]),
};
