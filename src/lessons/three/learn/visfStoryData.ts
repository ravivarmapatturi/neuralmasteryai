/**
 * Every number in the "vision fundamentals" lesson. One tiny 4x4 colour picture (an orange square on a blue background) is
 * used for channels, normalisation, colour spaces, augmentation and the morphology masks; a 5x5 picture with a diagonal
 * edge is used for blur, Sobel, hysteresis and the orientation histogram; two-class bar images feed the classifier and the
 * evaluation. Displayed numbers are rounded as marked and the next stage is computed from the rounded value. Seeded noise
 * is only used where the scene says "seeded toy".
 */
function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rd = (v: number, d: number) => { const k = 10 ** d, x = Math.round(v * k) / k; return x === 0 ? 0 : x; };
export const r1 = (v: number) => rd(v, 1);
export const r2 = (v: number) => rd(v, 2);
export const r3 = (v: number) => rd(v, 3);
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
export type Mat = number[][];
export type Px = number[];

/* ================= the 4x4 colour picture ================= */
const BG: Px = [30, 90, 170], BG2: Px = [40, 100, 180], OBJ: Px = [200, 120, 30];
export const RGB: Px[][] = [
  [BG, BG2, BG, BG],
  [BG, OBJ, OBJ, BG2],
  [BG2, OBJ, OBJ, BG],
  [BG, BG, BG2, BG],
];
export const PIXEL: [number, number] = [1, 2];
export const PX = RGB[1][2];
export const CH = (c: number): Mat => RGB.map((r) => r.map((p) => p[c]));
export const FLAT = { hwc: (1 * 4 + 2) * 3 + 1, chw: 1 * 16 + 1 * 4 + 2, count: 4 * 4 * 3 };

/* ---- normalisation ---- */
export const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];
export const SCALED = PX.map((v) => r3(v / 255));
export const NORM = SCALED.map((s, c) => r3((s - MEAN[c]) / STD[c]));
export const BGR_PX = [...PX].reverse();
export const NORM_BGR = BGR_PX.map((v, c) => r3((r3(v / 255) - MEAN[c]) / STD[c]));
export const NORM_BG = RGB[0][0].map((v, c) => r3((r3(v / 255) - MEAN[c]) / STD[c]));

/* ---- grayscale and HSV ---- */
export const GW = [0.299, 0.587, 0.114];
export const gray = (p: Px) => Math.round(sum(p.map((v, c) => GW[c] * v)));
export const GRAY_TERMS = PX.map((v, c) => r2(GW[c] * v));
export const GRAY: Mat = RGB.map((r) => r.map(gray));
export function hsv(p: Px) {
  const mx = Math.max(...p), mn = Math.min(...p), d = mx - mn, [R, G, B] = p;
  let h = 0;
  if (d > 0) h = mx === R ? 60 * (((G - B) / d) % 6) : mx === G ? 60 * (2 + (B - R) / d) : 60 * (4 + (R - G) / d);
  if (h < 0) h += 360;
  return { mx, mn, d, h: r1(h), s: mx ? r2(d / mx) : 0, v: r2(mx / 255) };
}
export const HSV_OR = hsv(OBJ), HSV_BL = hsv(BG);
export const isOrange = (p: Px) => { const q = hsv(p); return q.h >= 15 && q.h <= 45 && q.s >= 0.5; };
export const OMASK: Mat = RGB.map((r) => r.map((p) => (isOrange(p) ? 1 : 0)));
export const DARK: Px[][] = RGB.map((r) => r.map((p) => p.map((v) => Math.round(v * 0.5))));
export const DARK_OR = DARK[1][1], HSV_DARK = hsv(DARK_OR);
export const DMASK: Mat = DARK.map((r) => r.map((p) => (isOrange(p) ? 1 : 0)));
/** a naive rule "red channel above 150" before and after darkening */
export const RULE_BRIGHT = RGB.map((r) => r.map((p) => (p[0] > 150 ? 1 : 0)));
export const RULE_DARK = DARK.map((r) => r.map((p) => (p[0] > 150 ? 1 : 0)));
export const sumM = (m: Mat) => sum(m.map(sum));

/* ================= histograms and contrast ================= */
export const LV: Mat = [[2, 2, 3, 2], [2, 4, 4, 3], [3, 4, 4, 2], [2, 2, 3, 2]];
export const L8 = 8;
export const HIST = Array.from({ length: L8 }, (_, v) => sum(LV.map((r) => r.filter((x) => x === v).length)));
export const CDF = HIST.map((_, v) => sum(HIST.slice(0, v + 1)));
export const CDF_MIN = CDF.find((c) => c > 0)!;
export const NPIX = 16;
export const EQ_MAP = HIST.map((h, v) => (h ? Math.round(((CDF[v] - CDF_MIN) / (NPIX - CDF_MIN)) * (L8 - 1)) : -1));
export const EQ: Mat = LV.map((r) => r.map((v) => EQ_MAP[v]));
export const HIST_EQ = Array.from({ length: L8 }, (_, v) => sum(EQ.map((r) => r.filter((x) => x === v).length)));
export const STRETCH = { vals: [90, 100, 110, 130], mn: 90, mx: 130, out: [90, 100, 110, 130].map((v) => r2(((v - 90) / 40) * 255)) };

/* ================= blur and the 5x5 picture ================= */
export const SPIKE: Mat = Array.from({ length: 5 }, (_, i) => Array.from({ length: 5 }, (__, j) => (i === 2 && j === 2 ? 255 : 100)));
export const BOX = [[1, 1, 1], [1, 1, 1], [1, 1, 1]], GAUSS = [[1, 2, 1], [2, 4, 2], [1, 2, 1]];
const patch = (m: Mat, r: number, c: number) => [-1, 0, 1].map((dr) => [-1, 0, 1].map((dc) => m[r + dr][c + dc]));
export const patchAt = patch;
const conv = (p: Mat, k: Mat) => sum(p.map((row, i) => sum(row.map((v, j) => v * k[i][j]))));
export const BOX_OUT: Mat = [1, 2, 3].map((r) => [1, 2, 3].map((c) => r1(conv(patch(SPIKE, r, c), BOX) / 9)));
export const GAUSS_OUT: Mat = [1, 2, 3].map((r) => [1, 2, 3].map((c) => r1(conv(patch(SPIKE, r, c), GAUSS) / 16)));
const med = (p: Mat) => [...p.flat()].sort((a, b) => a - b)[4];
export const MED_OUT: Mat = [1, 2, 3].map((r) => [1, 2, 3].map((c) => med(patch(SPIKE, r, c))));
export const BLUR_C = { box: BOX_OUT[1][1], gauss: GAUSS_OUT[1][1], median: MED_OUT[1][1], boxSum: conv(SPIKE.slice(1, 4).map((r) => r.slice(1, 4)), BOX), gaussSum: conv(SPIKE.slice(1, 4).map((r) => r.slice(1, 4)), GAUSS) };

/* ================= Sobel on a diagonal edge ================= */
export const E5: Mat = Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (__, c) => (r + c < 4 ? 10 : r + c === 4 ? 100 : 200)));
export const SX = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], SY = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]];
export const sobelAt = (m: Mat, r: number, c: number) => { const p = patch(m, r, c), gx = conv(p, SX), gy = conv(p, SY); return { p, gx, gy, mag: r1(Math.hypot(gx, gy)), ang: r1((Math.atan2(gy, gx) * 180) / Math.PI) }; };
export const SOB_C = sobelAt(E5, 2, 2);
export const SOB: ReturnType<typeof sobelAt>[][] = [1, 2, 3].map((r) => [1, 2, 3].map((c) => sobelAt(E5, r, c)));
export const SOB_MAG: Mat = SOB.map((r) => r.map((s) => s.mag));
export const HYS = { lo: 200, hi: 700 };
export const HYS_KIND: ('strong' | 'weak' | 'dropped' | 'none')[][] = (() => {
  const k: ('strong' | 'weak' | 'dropped' | 'none')[][] = SOB_MAG.map((r) => r.map((m) => (m >= HYS.hi ? 'strong' : m >= HYS.lo ? 'weak' : 'none')));
  const keep = k.map((r) => r.map((x) => x === 'strong'));
  let ch = true;
  while (ch) { ch = false; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (k[i][j] === 'weak' && !keep[i][j]) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const y = i + a, x = j + b; if (y >= 0 && y < 3 && x >= 0 && x < 3 && keep[y][x]) { keep[i][j] = true; ch = true; } } }
  return k.map((r, i) => r.map((x, j) => (x === 'weak' && !keep[i][j] ? 'dropped' : x)));
})();

/* ================= threshold (Otsu) and morphology ================= */
export const OTSU_VALS = GRAY.flat();
export const otsuAt = (t: number) => {
  const lo = OTSU_VALS.filter((v) => v <= t), hi = OTSU_VALS.filter((v) => v > t), n = OTSU_VALS.length;
  if (!lo.length || !hi.length) return { t, w0: 0, w1: 0, m0: 0, m1: 0, var: 0 };
  const w0 = lo.length / n, w1 = hi.length / n, m0 = sum(lo) / lo.length, m1 = sum(hi) / hi.length;
  return { t, n0: lo.length, n1: hi.length, w0, w1, m0: r1(m0), m1: r1(m1), var: r1(w0 * w1 * (m0 - m1) ** 2) };
};
export const OTSU_T = [81, 91, 120];
export const OTSU = OTSU_T.map(otsuAt);
export const OTSU_BEST = OTSU.reduce((a, b) => (b.var > a.var ? b : a));
export const OTSU_MASK: Mat = GRAY.map((r) => r.map((v) => (v > OTSU_BEST.t ? 1 : 0)));
export const around = (m: Mat, r: number, c: number) => [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => (m[r + a]?.[c + b] ?? 0)));
export const erode = (m: Mat): Mat => m.map((row, r) => row.map((_, c) => (around(m, r, c).every((x) => x === 1) ? 1 : 0)));
export const dilate = (m: Mat): Mat => m.map((row, r) => row.map((_, c) => (around(m, r, c).some((x) => x === 1) ? 1 : 0)));
export const M_OPEN: Mat = Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (__, c) => ((r >= 1 && r <= 3 && c >= 1 && c <= 3) || (r === 4 && c === 5) ? 1 : 0)));
export const M_HOLE: Mat = Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (__, c) => (r >= 1 && r <= 4 && c >= 1 && c <= 4 && !(r === 2 && c === 3) ? 1 : 0)));
export const OPEN_E = erode(M_OPEN), OPEN_D = dilate(OPEN_E);
export const CLOSE_D = dilate(M_HOLE), CLOSE_E = erode(CLOSE_D);
export const ERODE_HAND = { cell: [2, 2] as [number, number], nb: around(M_OPEN, 2, 2), specNb: around(M_OPEN, 4, 5) };

/* ================= augmentation ================= */
export const FLIP: Mat = GRAY.map((r) => [...r].reverse());
export const CROP = { r0: 1, c0: 0, h: 3, w: 3, m: GRAY.slice(1, 4).map((r) => r.slice(0, 3)) };
export const FLIP_MAP = { src: [1, 1], dst: [1, 4 - 1 - 1] as [number, number] };
export const JIT_K = 1.3;
export const JIT_RAW = PX.map((v) => r1(v * JIT_K));
export const JIT = PX.map((v) => Math.min(255, Math.round(v * JIT_K)));
export const JIT_PIC: Px[][] = RGB.map((r) => r.map((p) => p.map((v) => Math.min(255, Math.round(v * JIT_K)))));
export const JIT_CLIPPED = JIT_PIC.flat().reduce((s, p, i) => s + p.filter((v, c) => v === 255 && RGB.flat()[i][c] * JIT_K > 255).length, 0);
export const JIT_GRAY = JIT_PIC.map((r) => r.map(gray));
export const MIX = { lam: 0.7, a: OBJ, b: BG, out: OBJ.map((v, c) => r1(0.7 * v + 0.3 * BG[c])) };
export const CUTMIX = { n: 8, patch: 4, lam: 1 - 16 / 64 };

/* ================= features: gradient orientation histogram ================= */
export const BIN_W = 45;
/** a corner: bright bottom-right quadrant, so there are vertical, horizontal and diagonal edges */
export const C5: Mat = Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (__, c) => (r >= 3 && c >= 3 ? 200 : r >= 3 || c >= 3 ? 100 : 10)));
const binOf = (angDeg: number) => { const a = ((angDeg % 180) + 180) % 180; return Math.floor((a + BIN_W / 2) / BIN_W) % 4; };
export const hogOf = (m: Mat) => { const v = [1, 2, 3].flatMap((r) => [1, 2, 3].map((c) => sobelAt(m, r, c))).map((s) => ({ ...s, bin: s.mag > 0 ? binOf(s.ang) : -1 })); return { votes: v, h: [0, 1, 2, 3].map((b) => r1(sum(v.filter((x) => x.bin === b).map((x) => x.mag)))) }; };
export const HOG_VOTES = hogOf(C5).votes;
export const HOG = hogOf(C5).h;
export const HOG_TOTAL = r1(sum(HOG));
export const HOG_LEN = r1(Math.hypot(...HOG));
export const HOG_NORM = HOG.map((v) => r3(v / HOG_LEN));
export const HOG_PICK = HOG_VOTES.findIndex((v) => v.bin === 0);

/* ================= classifier on bar images ================= */
export type Bar = { cls: 'V' | 'H'; pos: number; img: Mat };
function barImg(cls: 'V' | 'H', pos: number, seed: number, amp: number): Bar {
  const r = rng(seed), img: Mat = Array.from({ length: 5 }, (_, i) => Array.from({ length: 5 }, (__, j) => {
    const on = cls === 'V' ? j === pos : i === pos;
    return Math.max(0, Math.min(255, Math.round((on ? 200 : 20) + (r() - 0.5) * 2 * amp)));
  }));
  return { cls, pos, img };
}
export const feat = (m: Mat) => { const s = [1, 2, 3].flatMap((r) => [1, 2, 3].map((c) => sobelAt(m, r, c))); return [r1(sum(s.map((x) => Math.abs(x.gx))) / 9), r1(sum(s.map((x) => Math.abs(x.gy))) / 9)]; };
export const TRAIN: Bar[] = [barImg('V', 1, 11, 25), barImg('V', 2, 12, 25), barImg('V', 3, 13, 25), barImg('H', 1, 14, 25), barImg('H', 2, 15, 25), barImg('H', 3, 16, 25)];
export const TRAIN_F = TRAIN.map((b) => feat(b.img));
export const CENT = (['V', 'H'] as const).map((c) => [0, 1].map((k) => r1(sum(TRAIN.map((b, i) => (b.cls === c ? TRAIN_F[i][k] : 0))) / 3)));
export const dist = (f: number[], c: number[]) => r1(Math.hypot(f[0] - c[0], f[1] - c[1]));
export const classify = (f: number[]) => (dist(f, CENT[0]) <= dist(f, CENT[1]) ? 'V' : 'H');
export const TEST_SEED = 90;
export const TEST_AMP = 170;
export const TEST: Bar[] = (() => { const o: Bar[] = []; for (let i = 0; i < 12; i++) o.push(barImg(i % 2 ? 'H' : 'V', 1 + (i % 3), TEST_SEED + i, TEST_AMP)); return o; })();
export const TEST_F = TEST.map((b) => feat(b.img));
export const TEST_PRED = TEST_F.map(classify);
const i1 = TEST.findIndex((b, i) => b.cls === 'V' && TEST_PRED[i] === 'V');
export const ONE = { i: i1, img: TEST[i1].img, f: TEST_F[i1], dV: dist(TEST_F[i1], CENT[0]), dH: dist(TEST_F[i1], CENT[1]) };

/* ================= evaluation ================= */
/** treat V as the positive class */
export const CONF = { tp: 0, fn: 0, fp: 0, tn: 0 };
TEST.forEach((b, i) => { const p = TEST_PRED[i]; if (b.cls === 'V') { if (p === 'V') CONF.tp++; else CONF.fn++; } else if (p === 'V') CONF.fp++; else CONF.tn++; });
export const METRICS = {
  acc: r3((CONF.tp + CONF.tn) / 12), prec: CONF.tp + CONF.fp ? r3(CONF.tp / (CONF.tp + CONF.fp)) : 0, rec: CONF.tp + CONF.fn ? r3(CONF.tp / (CONF.tp + CONF.fn)) : 0,
  f1: 0,
};
METRICS.f1 = METRICS.prec + METRICS.rec ? r3((2 * METRICS.prec * METRICS.rec) / (METRICS.prec + METRICS.rec)) : 0;
export const TRAP = { n: 100, pos: 5, accAlways: 0.95, recAlways: 0, tp: 4, fn: 1, fp: 3, accGood: r3((4 + 92) / 100), precGood: r3(4 / 7), recGood: r3(4 / 5) };
export const IOU = (() => { const A = [0, 0, 4, 4], B = [2, 1, 6, 5]; const iw = Math.min(A[2], B[2]) - Math.max(A[0], B[0]), ih = Math.min(A[3], B[3]) - Math.max(A[1], B[1]); const inter = iw * ih, areaA = 16, areaB = 16, union = areaA + areaB - inter; return { A, B, iw, ih, inter, union, iou: r3(inter / union) }; })();
