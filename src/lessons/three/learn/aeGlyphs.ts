/**
 * The one running image set of the autoencoders lesson: 5x5 glyphs, five kinds, eight images of each (40), plus a few
 * odd glyphs the autoencoder never sees (used for anomaly detection). Standalone (no imports) so Node can run it.
 */
export const SIDE = 5;
export const NPIX = SIDE * SIDE;
export const KINDS = ['bar across', 'bar down', 'slash', 'ring', 'dot'] as const;
export const KIND_COLORS = ['#2563eb', '#16a34a', '#ea580c', '#7c3aed', '#0d9488'];
type Img = number[];
const blank = (): Img => new Array(NPIX).fill(0);
const put = (m: Img, r: number, c: number, v = 1) => { if (r >= 0 && r < SIDE && c >= 0 && c < SIDE) m[r * SIDE + c] = v; };

/** each kind is drawn eight ways: four brightnesses, each twice (the second time with a little pixel noise) */
const BRIGHT = [1, 1, 0.85, 0.85, 0.7, 0.7, 0.55, 0.55];
function noiseGen(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const BASE: [number, number][][] = [
  [[2, 1], [2, 2], [2, 3]],                                              // bar across
  [[1, 2], [2, 2], [3, 2]],                                              // bar down
  [[1, 1], [2, 2], [3, 3]],                                              // slash
  [[1, 1], [1, 2], [1, 3], [2, 1], [2, 3], [3, 1], [3, 2], [3, 3]],      // ring
  [[1, 1], [1, 2], [2, 1], [2, 2]],                                      // dot (2x2 blob)
];

export function makeTrain(): { x: Img[]; kind: number[] } {
  const x: Img[] = [], kind: number[] = [], r = noiseGen(17);
  BASE.forEach((px, k) => BRIGHT.forEach((b, j) => {
    const m = blank();
    px.forEach(([rr, c]) => put(m, rr, c, b));
    // every other image gets a little noise on every pixel (kept in [0, 1])
    if (j % 2 === 1) for (let i = 0; i < NPIX; i++) m[i] = Math.round(Math.min(1, Math.max(0, m[i] + (r() - 0.5) * 0.16)) * 100) / 100;
    x.push(m); kind.push(k);
  }));
  return { x, kind };
}

/** glyphs the model never trains on */
export const ODD_NAMES = ['plus', 'X', 'frame', 'checker', 'L'] as const;
export function makeOdd(): Img[] {
  const out: Img[] = [];
  { const m = blank(); for (let i = 0; i < SIDE; i++) { put(m, 2, i); put(m, i, 2); } out.push(m); }
  { const m = blank(); for (let i = 0; i < SIDE; i++) { put(m, i, i); put(m, i, SIDE - 1 - i); } out.push(m); }
  { const m = blank(); for (let i = 0; i < SIDE; i++) { put(m, 0, i); put(m, SIDE - 1, i); put(m, i, 0); put(m, i, SIDE - 1); } out.push(m); }
  { const m = blank(); for (let r = 0; r < SIDE; r++) for (let c = 0; c < SIDE; c++) if ((r + c) % 2 === 0) put(m, r, c); out.push(m); }
  { const m = blank(); for (let i = 0; i < 4; i++) put(m, i, 1); for (let i = 1; i < 4; i++) put(m, 3, i); out.push(m); }
  return out;
}

/** shared constants for the figures */
export const HAND_IMG = 8;               // the image worked by hand (the centred bar down)
export const INTERP_A = 0, INTERP_B = 8; // a bar across, and a bar down
export const ALPHAS = [0, 0.25, 0.5, 0.75, 1];
export const EPS_HAND = [0.6, -0.8];     // the "dice roll" worked by hand
export const SAMPLE_Z: [number, number][] = [[0.0, 0.0], [1.0, 0.5], [-1.0, 0.5], [0.5, -1.0], [-0.5, -1.0], [1.5, -0.5], [-1.5, 0.0], [0.0, 1.5]];
export const NOISE_SD = 0.35;
export const DAE_SHOW = [0, 3, 8, 13, 17, 24, 29, 33];
export const SWEEP_K = [1, 2, 3, 4, 6, 8, 16];
export const SWEEP_SHOW = [HAND_IMG, 24, 16];
export const BETAS = [0, 0.25, 1, 4];
export const EPS_CLOUD: [number, number][] = [[1.2, 0.3], [-1.1, 0.8], [0.2, -1.4], [-0.5, -0.4], [0.9, 1.3], [-1.6, -1.0]];
