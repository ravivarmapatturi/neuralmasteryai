/**
 * A complete tiny CNN, computed for real: 8×8 RGB image → two 3×3×3 edge filters (valid convolution, ReLU)
 * → 2×2 max pooling → flatten → linear layer → softmax. The filters are hand-set edge detectors (the kind a
 * trained first layer learns); the linear layer sums each pooled map, so the class scores follow from the edges.
 */
export type RGB = [number, number, number];
export type Img3 = number[][][]; // [channel][row][col]
export type Map2 = number[][];

const N = 8;
const make = (f: (i: number, j: number) => RGB): Img3 => [0, 1, 2].map((c) => Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => f(i, j)[c])));
/** sky over grass: one horizontal edge */
export const HORIZON = make((i) => (i < 4 ? [0.6, 0.8, 1.0] : [0.1, 0.4, 0.1]));
/** bright wall next to a dark window: one vertical edge */
export const WALL = make((_, j) => (j < 4 ? [1.0, 0.9, 0.2] : [0.1, 0.2, 0.6]));
export const IMAGES = { horizon: HORIZON, wall: WALL } as const;
export type ImgName = keyof typeof IMAGES;

/** the same 3×3 kernel on each of the 3 channels = one 3×3×3 filter */
export const K_VERT: Map2 = [[1, 0, -1], [2, 0, -2], [1, 0, -1]]; // fires where the left side is brighter
export const K_HORZ: Map2 = [[1, 2, 1], [0, 0, 0], [-1, -2, -1]]; // fires where the top is brighter
export const FILTERS = [{ name: 'vertical-edge filter', k: K_VERT }, { name: 'horizontal-edge filter', k: K_HORZ }];

/** valid convolution (no padding): 8×8 → 6×6; returns the raw sums */
export function conv3(img: Img3, k: Map2): Map2 {
  const out = N - 2;
  return Array.from({ length: out }, (_, i) => Array.from({ length: out }, (_, j) => {
    let s = 0;
    for (let c = 0; c < 3; c++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) s += img[c][i + a][j + b] * k[a][b];
    return +s.toFixed(4);
  }));
}
export const relu = (m: Map2): Map2 => m.map((r) => r.map((v) => Math.max(0, v)));
/** 2×2 max pooling, stride 2: 6×6 → 3×3 */
export const maxPool = (m: Map2): Map2 => Array.from({ length: m.length / 2 }, (_, i) => Array.from({ length: m.length / 2 }, (_, j) => Math.max(m[2 * i][2 * j], m[2 * i][2 * j + 1], m[2 * i + 1][2 * j], m[2 * i + 1][2 * j + 1])));

export const CLASSES = ['vertical edge', 'horizontal edge'];
export function runCnn(name: ImgName) {
  const img = IMAGES[name];
  const raw = FILTERS.map((f) => conv3(img, f.k));
  const act = raw.map(relu);
  const pooled = act.map(maxPool);
  const flat = pooled.flatMap((m) => m.flat()); // 18 numbers
  // linear layer: class 0 sums the vertical-filter features, class 1 the horizontal ones, scaled by 0.25
  const logits = [0, 1].map((c) => 0.25 * flat.slice(c * 9, c * 9 + 9).reduce((a, b) => a + b, 0));
  const mx = Math.max(...logits), e = logits.map((z) => Math.exp(z - mx)), Z = e.reduce((a, b) => a + b, 0);
  return { img, raw, act, pooled, flat, logits, probs: e.map((v) => v / Z) };
}
