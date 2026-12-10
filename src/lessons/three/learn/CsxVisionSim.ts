/** Classical vision toys: Sobel on an edge, binary morphology on a noisy mask, ImageNet normalisation, CutMix labels. */

export const SOBEL_X = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]];
export const SOBEL_Y = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]];
export type EdgeImg = 'vertical edge' | 'horizontal edge';
export function image(kind: EdgeImg) {
  const v = Array.from({ length: 6 }, () => [10, 10, 10, 200, 200, 200]);
  return kind === 'vertical edge' ? v : v[0].map((_, c) => v.map((row) => row[c]));
}
/** Valid cross-correlation, as in CNNs. */
export function conv2d(img: number[][], k: number[][]) {
  const H = img.length - 2, W = img[0].length - 2;
  return Array.from({ length: H }, (_, i) => Array.from({ length: W }, (_, j) => {
    let s = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) s += img[i + a][j + b] * k[a][b];
    return s;
  }));
}
export function sobel(kind: EdgeImg) {
  const img = image(kind), gx = conv2d(img, SOBEL_X), gy = conv2d(img, SOBEL_Y);
  const mag = gx.map((r, i) => r.map((v, j) => Math.hypot(v, gy[i][j])));
  return { img, gx, gy, mag };
}

/* ---------- morphology on an 8x8 mask ---------- */
export function baseMask() {
  const m = Array.from({ length: 8 }, () => Array(8).fill(0) as number[]);
  for (let i = 2; i < 6; i++) for (let j = 2; j < 6; j++) m[i][j] = 1;
  m[0][7] = 1; m[7][0] = 1;
  return m;
}
const window3 = (m: number[][], i: number, j: number) => {
  const out: number[] = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const r = i + a, c = j + b; out.push(r < 0 || c < 0 || r > 7 || c > 7 ? 0 : m[r][c]); }
  return out;
};
export const erode = (m: number[][]) => m.map((row, i) => row.map((_, j) => Math.min(...window3(m, i, j))));
export const dilate = (m: number[][]) => m.map((row, i) => row.map((_, j) => Math.max(...window3(m, i, j))));
export type Morph = 'original' | 'erode' | 'open' | 'close';
export function morph(op: Morph) {
  const m = baseMask();
  const out = op === 'erode' ? erode(m) : op === 'open' ? dilate(erode(m)) : op === 'close' ? erode(dilate(m)) : m;
  return { mask: out, on: out.flat().reduce((s, v) => s + v, 0) };
}

/** ImageNet per-channel normalisation of one RGB pixel, and what happens if the pixel arrives as BGR. */
export const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];
export function normalise(rgb: number[]) { return rgb.map((v, c) => (v / 255 - MEAN[c]) / STD[c]); }

/** CutMix: paste a k×k patch of image B into image A (8×8); label weight of A = 1 − k²/64. */
export const cutmixLambda = (k: number) => 1 - (k * k) / 64;
