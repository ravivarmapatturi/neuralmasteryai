/**
 * Audio-fundamentals story data: one tiny signal (1 kHz tone plus a half-amplitude 3 kHz tone, sampled at 8 kHz), then
 * sampling, aliasing, quantising, framing, windowing, an 8-sample DFT, a spectrogram, mel conversion, a mel filterbank, CTC and WER.
 * Everything is computed here, exactly, by plain loops. The only random numbers are the seeded noise in the spectrogram signal and
 * nothing else. Made-up inputs (labelled in the lesson): the CTC posterior tables, the TTS durations, the 4x encoder subsampling.
 * No browser imports.
 */
export const nz = (v: number, d = 3) => { const t = (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d); return (t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t).replace('-', '−'); };
export function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const TAU = 2 * Math.PI;
const rd = (v: number, d = 6) => Number(v.toFixed(d));

/* ---------- 1. sampling: eight samples of a sum of two sines ---------- */
export const FS = 8000, N = 8, F1 = 1000, F2 = 3000, A1 = 1, A2 = 0.5;
export const xs = (t: number) => A1 * Math.sin(TAU * F1 * t) + A2 * Math.sin(TAU * F2 * t);
export const X8 = Array.from({ length: N }, (_, n) => rd(xs(n / FS)));
/** the two terms of sample n in degrees: 45n for the 1 kHz tone, 135n for the 3 kHz tone */
export const TERMS = Array.from({ length: N }, (_, n) => ({ n, t: (n / FS) * 1000, d1: (360 * F1 * n) / FS, d3: (360 * F2 * n) / FS, a: rd(A1 * Math.sin(TAU * F1 * n / FS)), b: rd(A2 * Math.sin(TAU * F2 * n / FS)) }));
export const SAMPLES_PER_S = FS, BYTES_16K = 16000 * 2;

/* ---------- 2. Nyquist and aliasing ---------- */
export const NYQ = FS / 2;
/** the frequency a sampler at fs reports for a tone at f */
export const alias = (f: number, fs = FS) => Math.abs(f - Math.round(f / fs) * fs);
export const ALIAS_TABLE = [1000, 3000, 4000, 5000, 7000, 9000].map((f) => ({ f, seen: alias(f), over: f > NYQ }));
export const TONE7 = Array.from({ length: N }, (_, n) => rd(Math.sin(TAU * 7000 * n / FS)));
export const TONE1 = Array.from({ length: N }, (_, n) => rd(Math.sin(TAU * 1000 * n / FS)));
/** 7 kHz at 8 kHz equals the 1 kHz tone turned upside down: max |difference| to -sin */
export const ALIAS_GAP = Math.max(...TONE7.map((v, n) => Math.abs(v + TONE1[n])));

/* ---------- 3. quantisation ---------- */
export const RANGE = 1.5; // samples are stored between -1.5 and +1.5
export const quant = (x: number, bits: number) => { const d = (2 * RANGE) / 2 ** bits; return rd(Math.max(-RANGE, Math.min(RANGE - d, Math.round(x / d) * d))); };
export const Q3 = { bits: 3, delta: (2 * RANGE) / 8, q: X8.map((x) => quant(x, 3)), } as { bits: number; delta: number; q: number[]; e: number[]; sig: number; noise: number; sqnr: number };
Q3.e = Q3.q.map((q, n) => rd(q - X8[n]));
Q3.sig = X8.reduce((a, x) => a + x * x, 0);
Q3.noise = Q3.e.reduce((a, e) => a + e * e, 0);
Q3.sqnr = 10 * Math.log10(Q3.sig / Q3.noise);
export const Q3_STEP_IDX = X8.map((x) => Math.round(x / Q3.delta));
/** the same two tones sampled at 48 kHz for 0.1 s (4800 samples, 48 distinct values), quantised at several bit depths, error measured */
export const FS_LONG = 48000;
const LONG = Array.from({ length: 4800 }, (_, n) => xs(n / FS_LONG));
export const SIG_POWER = LONG.reduce((a, x) => a + x * x, 0) / LONG.length;
export const SQNR = [3, 4, 5, 6, 8, 10].map((b) => {
  const d = (2 * RANGE) / 2 ** b;
  const err = LONG.reduce((a, x) => a + (quant(x, b) - x) ** 2, 0) / LONG.length;
  return { bits: b, levels: 2 ** b, delta: d, measured: 10 * Math.log10(SIG_POWER / err), predicted: 10 * Math.log10(SIG_POWER / ((d * d) / 12)) };
});
export const PER_BIT = (SQNR[3].measured - SQNR[0].measured) / 3; // 3 -> 6 bits

/* ---------- 4. framing and windowing ---------- */
export const hann = (n: number, len = N) => 0.5 - 0.5 * Math.cos((TAU * n) / len);
export const HANN8 = Array.from({ length: N }, (_, n) => rd(hann(n)));
export const X8_HANN = X8.map((x, n) => rd(x * HANN8[n]));
/** a clip: 1 kHz all the way, plus the 3 kHz tone from sample 16 on, plus tiny seeded noise (+-0.05) */
const R = rng(7);
export const CLIP_LEN = 32, HOP = 4;
export const CLIP = Array.from({ length: CLIP_LEN }, (_, n) => rd(A1 * Math.sin(TAU * F1 * n / FS) + (n >= 16 ? A2 * Math.sin(TAU * F2 * n / FS) : 0) + (R() - 0.5) * 0.1));
export const N_FRAMES = Math.floor((CLIP_LEN - N) / HOP) + 1;
/** bin magnitudes 0..len/2 of a real frame, optional window */
export function dftMag(x: number[], win?: (n: number, len: number) => number) {
  const len = x.length, y = x.map((v, n) => (win ? v * win(n, len) : v));
  return Array.from({ length: len / 2 + 1 }, (_, k) => { let re = 0, im = 0; y.forEach((v, n) => { re += v * Math.cos((TAU * k * n) / len); im -= v * Math.sin((TAU * k * n) / len); }); return Math.hypot(re, im); });
}
/** a tone that does not fit the frame: 1.5 kHz, amplitude 1 */
export const OFF = Array.from({ length: N }, (_, n) => Math.sin(TAU * 1500 * n / FS));
export const LEAK = { rect: dftMag(OFF), hann: dftMag(OFF, hann) };
/** the far bin (4 kHz) as a share of the tallest bin */
export const LEAK_FAR = { rect: LEAK.rect[4] / Math.max(...LEAK.rect), hann: LEAK.hann[4] / Math.max(...LEAK.hann) };

/* ---------- 5. the DFT of one frame ---------- */
export type Cx = { re: number; im: number };
export const dft = (x: number[]): Cx[] => x.map((_, k) => { let re = 0, im = 0; x.forEach((v, n) => { re += v * Math.cos((TAU * k * n) / x.length); im -= v * Math.sin((TAU * k * n) / x.length); }); return { re: rd(re, 6), im: rd(im, 6) }; });
export const DFT8 = dft(X8);
export const MAG8 = DFT8.map((c) => Math.hypot(c.re, c.im));
export const AMP8 = MAG8.map((m) => (2 * m) / N);
/** k = 1: x[n] * cos(45 n) and x[n] * sin(45 n), term by term */
export const K1 = X8.map((x, n) => ({ n, x, c: rd(Math.cos(TAU * n / N)), s: rd(Math.sin(TAU * n / N)), re: rd(x * Math.cos(TAU * n / N)), im: rd(-x * Math.sin(TAU * n / N)) }));
export const K1_RE = K1.reduce((a, r) => a + r.re, 0), K1_IM = K1.reduce((a, r) => a + r.im, 0);
export const OPS_NAIVE = N * N, OPS_FFT = (N / 2) * Math.log2(N); // complex multiplies, textbook counts

/* ---------- 6. the spectrogram ---------- */
export const SPEC = Array.from({ length: N_FRAMES }, (_, f) => dftMag(CLIP.slice(f * HOP, f * HOP + N), hann).map((m) => rd(m, 4)));
/** grid[bin][frame] */
export const SPEC_GRID = Array.from({ length: N / 2 + 1 }, (_, k) => SPEC.map((fr) => fr[k]));
export const SPEC_MAX = Math.max(...SPEC.flat());
export const SPEC16 = (() => { const len = 16, hop = 8, nf = Math.floor((CLIP_LEN - len) / hop) + 1; const fr = Array.from({ length: nf }, (_, f) => dftMag(CLIP.slice(f * hop, f * hop + len), hann).map((m) => rd(m, 4))); return { len, hop, nf, grid: Array.from({ length: len / 2 + 1 }, (_, k) => fr.map((r) => r[k])) }; })();
export const REAL = { fs: 16000, win: 400, hop: 160, frames: Math.floor((16000 - 400) / 160) + 1, bins: 400 / 2 + 1, binHz: 16000 / 400 };

/* ---------- 7. the mel scale ---------- */
export const hz2mel = (f: number) => 2595 * Math.log10(1 + f / 700);
export const mel2hz = (m: number) => 700 * (10 ** (m / 2595) - 1);
export const MEL_EX = [250, 500, 1000, 3500, 4000].map((f) => ({ f, m: hz2mel(f) }));
export const MEL_STEP_LOW = hz2mel(500) - hz2mel(0), MEL_STEP_HIGH = hz2mel(4000) - hz2mel(3500);

/* ---------- 8. mel filterbank on a 16-sample frame ---------- */
export const NF = 16, NFILT = 4;
export const X16 = Array.from({ length: NF }, (_, n) => xs(n / FS));
export const P16 = dftMag(X16).map((m) => rd(m * m, 4)); // power in bins 0..8, 500 Hz apart
export const BIN_HZ = FS / NF;
export const EDGE_MEL = Array.from({ length: NFILT + 2 }, (_, i) => (hz2mel(NYQ) * i) / (NFILT + 1));
export const EDGE_HZ = EDGE_MEL.map(mel2hz);
/** weight of filter j (0-based) at frequency f: a triangle from edge j to edge j+2, peak at j+1 */
export const tri = (j: number, f: number) => { const a = EDGE_HZ[j], b = EDGE_HZ[j + 1], c = EDGE_HZ[j + 2]; return f <= a || f >= c ? 0 : f <= b ? (f - a) / (b - a) : (c - f) / (c - b); };
export const W_BIN = Array.from({ length: NFILT }, (_, j) => P16.map((_p, k) => tri(j, k * BIN_HZ)));
export const E_FILT = W_BIN.map((w) => w.reduce((a, wk, k) => a + wk * P16[k], 0));
export const FLOOR = 0.001;
export const LOGMEL = E_FILT.map((e) => Math.log10(e + FLOOR));
/** DCT-II of the four log-mel values (unnormalised) */
export const MFCC = Array.from({ length: NFILT }, (_, k) => LOGMEL.reduce((a, l, j) => a + l * Math.cos((Math.PI * k * (j + 0.5)) / NFILT), 0));
export const MEL80 = (() => { const e = Array.from({ length: 82 }, (_, i) => mel2hz((hz2mel(8000) * i) / 81)); return { first: e[1] - e[0], last: e[81] - e[80] }; })();

/* ---------- 9. acoustic model output and the CTC collapse (made-up posterior) ---------- */
export const SYM = ['ε', 'h', 'e', 'l', 'o'];
/** POST[symbol][frame]: made-up, every column sums to 1 */
export const POST = [
  [0.10, 0.10, 0.10, 0.80, 0.10, 0.10, 0.20],
  [0.70, 0.10, 0.05, 0.05, 0.05, 0.05, 0.05],
  [0.10, 0.70, 0.05, 0.05, 0.05, 0.05, 0.05],
  [0.05, 0.05, 0.75, 0.05, 0.75, 0.05, 0.05],
  [0.05, 0.05, 0.05, 0.05, 0.05, 0.75, 0.65],
];
export const POST_COL_SUMS = POST[0].map((_, t) => rd(POST.reduce((a, r) => a + r[t], 0), 6));
export const T9 = POST[0].length;
export const BEST = POST[0].map((_, t) => POST.reduce((bi, r, i) => (r[t] > POST[bi][t] ? i : bi), 0));
export const PATH = BEST.map((i) => SYM[i]);
export const collapse = (p: string[]) => p.filter((s, i) => s !== p[i - 1]).filter((s) => s !== 'ε').join('');
export const MERGED = PATH.filter((s, i) => s !== PATH[i - 1]);
export const OUT = collapse(PATH);
export const P_PATH = BEST.reduce((a, i, t) => a * POST[i][t], 1);
/** the same path with the blank taken out: two l's touch, so they merge */
export const PATH_NOBLANK = PATH.map((s, i) => (i === 3 ? 'l' : s));
export const OUT_NOBLANK = collapse(PATH_NOBLANK);
export const MIN_FRAMES = 'hello'.length + [...'hello'].filter((c, i, a) => c === a[i - 1]).length;
export const ENC = { fps: 100, sub: 4, outFps: 100 / 4, vocab: 29 }; // 4x subsampling and a 29-symbol vocabulary are typical assumptions, not facts about every model

/* ---------- 10. CTC path counting ---------- */
export const SYM3 = ['ε', 'a', 'b'];
export const POST3 = [[0.2, 0.3, 0.2], [0.6, 0.4, 0.2], [0.2, 0.3, 0.6]]; // POST3[symbol][frame], made-up
export const allPaths = (T: number, alpha: number) => { let ps: number[][] = [[]]; for (let t = 0; t < T; t++) ps = ps.flatMap((p) => Array.from({ length: alpha }, (_, s) => [...p, s])); return ps; };
export const collapseIdx = (p: number[]) => p.filter((s, i) => s !== p[i - 1]).filter((s) => s !== 0);
const isAB = (p: number[]) => { const c = collapseIdx(p); return c.length === 2 && c[0] === 1 && c[1] === 2; };
export const PATHS_AB = allPaths(3, 3).filter(isAB);
export const PATH_P = PATHS_AB.map((p) => ({ s: p.map((i) => SYM3[i]).join(''), p: p.reduce((a, i, t) => a * POST3[i][t], 1) }));
export const P_AB = PATH_P.reduce((a, r) => a + r.p, 0);
export const LOSS_AB = -Math.log(P_AB);
export const ALL3 = allPaths(3, 3).length;
/** forward table over the extended target ε a ε b ε */
export const EXT = [0, 1, 0, 2, 0];
export const ALPHA = (() => {
  const a: number[][] = EXT.map(() => Array(3).fill(0));
  a[0][0] = POST3[0][0]; a[1][0] = POST3[1][0];
  for (let t = 1; t < 3; t++) for (let s = 0; s < EXT.length; s++) {
    let v = a[s][t - 1] + (s > 0 ? a[s - 1][t - 1] : 0);
    if (s > 1 && EXT[s] !== 0 && EXT[s] !== EXT[s - 2]) v += a[s - 2][t - 1];
    a[s][t] = v * POST3[EXT[s]][t];
  }
  return a;
})();
export const P_FWD = ALPHA[4][2] + ALPHA[3][2];
/** how many frame-level paths collapse to "ab" for a growing number of frames (counted by brute force) */
export const COUNT_AB = [2, 3, 4, 5, 6, 7, 8].map((T) => ({ T, count: allPaths(T, 3).filter(isAB).length, all: 3 ** T }));
/** counting by dynamic programming, with BigInt, for a long clip */
export function countPaths(T: number, L: number, alpha: number): bigint {
  const ext = 2 * L + 1;
  let prev: bigint[] = Array(ext).fill(0n);
  prev[0] = 1n; if (ext > 1) prev[1] = 1n;
  // targets are assumed to have distinct neighbouring letters; skipping a blank is then always allowed
  for (let t = 1; t < T; t++) { const cur: bigint[] = Array(ext).fill(0n); for (let s = 0; s < ext; s++) { let v = prev[s] + (s > 0 ? prev[s - 1] : 0n); if (s > 1 && s % 2 === 1) v += prev[s - 2]; cur[s] = v; } prev = cur; }
  void alpha;
  return prev[ext - 1] + prev[ext - 2];
}
export const BIG10 = { T: 100, L: 20, alpha: 29, cells: 100 * (2 * 20 + 1), digits: String(countPaths(100, 20, 29)).length, allDigits: String(29n ** 100n).length };
export const DP_CHECK = COUNT_AB.every((r) => countPaths(r.T, 2, 3) === BigInt(r.count));

/* ---------- 11. word error rate ---------- */
export const REF = 'the cat sat on the mat'.split(' ');
export const HYP = 'the cat sit on mat'.split(' ');
export function editTable(ref: string[], hyp: string[]) {
  const d = Array.from({ length: ref.length + 1 }, (_, i) => Array.from({ length: hyp.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= ref.length; i++) for (let j = 1; j <= hyp.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (ref[i - 1] === hyp[j - 1] ? 0 : 1));
  return d;
}
export const EDIT = editTable(REF, HYP);
export type Op = { op: 'ok' | 'sub' | 'del' | 'ins'; r?: string; h?: string };
export function backtrace(ref: string[], hyp: string[], d: number[][]): Op[] {
  const ops: Op[] = []; let i = ref.length, j = hyp.length;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (ref[i - 1] === hyp[j - 1] ? 0 : 1)) { ops.push({ op: ref[i - 1] === hyp[j - 1] ? 'ok' : 'sub', r: ref[i - 1], h: hyp[j - 1] }); i--; j--; }
    else if (i > 0 && d[i][j] === d[i - 1][j] + 1) { ops.push({ op: 'del', r: ref[i - 1] }); i--; }
    else { ops.push({ op: 'ins', h: hyp[j - 1] }); j--; }
  }
  return ops.reverse();
}
export const OPS = backtrace(REF, HYP, EDIT);
export const WER = EDIT[REF.length][HYP.length] / REF.length;
export const COUNTS = { sub: OPS.filter((o) => o.op === 'sub').length, del: OPS.filter((o) => o.op === 'del').length, ins: OPS.filter((o) => o.op === 'ins').length };
export const REF2 = ['go'], HYP2 = 'oh no go now'.split(' ');
export const WER2 = editTable(REF2, HYP2)[1][4] / REF2.length;
export const CHAR = { ref: [...'the cat sat on the mat'], hyp: [...'the cat sit on mat'] };
export const CER = editTable(CHAR.ref, CHAR.hyp)[CHAR.ref.length][CHAR.hyp.length] / CHAR.ref.length;

/* ---------- 12. text to speech: sizes (the durations are made up) ---------- */
export const TTS = { text: 'hello', dur: [4, 3, 6, 6, 5], hop: 160, fs: 16000, mels: 80, stft: 201 };
export const TTS_FRAMES = TTS.dur.reduce((a, b) => a + b, 0);
export const TTS_SAMPLES = TTS_FRAMES * TTS.hop;
export const TTS_SECONDS = TTS_SAMPLES / TTS.fs;
export const TTS_MEL_NUMS = TTS_FRAMES * TTS.mels;
export const TTS_RATIO = TTS_SAMPLES / TTS_MEL_NUMS;
export const TTS_KEPT = TTS.mels / TTS.stft; // share of magnitude numbers kept per frame
