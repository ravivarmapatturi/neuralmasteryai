/** Model and data attack toys: membership inference on kNN, an FGSM step on a linear classifier, and a green-list text watermark. */

const rng = (seed: number) => { let x = seed; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };
const gauss = (r: () => number) => () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

/* ---------- membership inference: confidence gap between training and held-out points ---------- */
type Pt = { x: number; y: number; c: number };
function blobs(seed: number, n: number): Pt[] {
  const r = rng(seed), g = gauss(r);
  return Array.from({ length: n }, (_, i) => { const c = i % 2; return { x: (c ? 0.6 : -0.6) + g() * 0.9, y: (c ? 0.3 : -0.3) + g() * 0.9, c }; });
}
export const TRAIN = blobs(1, 60), HELD = blobs(2, 60);
/** kNN confidence in the true label. Training points are their own nearest neighbour, which is what leaks. */
export function knnConf(p: Pt, k: number) {
  const d = TRAIN.map((q) => ({ q, d: (q.x - p.x) ** 2 + (q.y - p.y) ** 2 })).sort((a, b) => a.d - b.d).slice(0, k);
  return d.filter((e) => e.q.c === p.c).length / k;
}
export function membership(k: number, thr = 0.7) {
  const tr = TRAIN.map((p) => knnConf(p, k)), he = HELD.map((p) => knnConf(p, k));
  const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  // attack: say "member" when confidence > threshold; balanced accuracy over both sets
  const attackAcc = (tr.filter((v) => v > thr).length + he.filter((v) => v <= thr).length) / (tr.length + he.length);
  const testAcc = he.filter((v) => v > 0.5).length / he.length;
  return { tr, he, gap: mean(tr) - mean(he), attackAcc, testAcc };
}

/* ---------- FGSM on a linear classifier p = sigmoid(w·x + b) ---------- */
export const WV = [1.6, 1.0], BV = -0.2;
export const POINT: [number, number] = [0.35, 0.1];
export const prob = (x: number, y: number) => 1 / (1 + Math.exp(-(WV[0] * x + WV[1] * y + BV)));
/** One FGSM step against the current label: x' = x − ε·sign(∇x logit) (L∞ budget ε). */
export function fgsm(eps: number) {
  const adv: [number, number] = [POINT[0] - eps * Math.sign(WV[0]), POINT[1] - eps * Math.sign(WV[1])];
  const p0 = prob(...POINT), p1 = prob(...adv);
  return { adv, p0, p1, flipped: (p0 > 0.5) !== (p1 > 0.5) };
}

/* ---------- Kirchenbauer-style green-list watermark ---------- */
export const VOCAB = 1000, GAMMA = 0.25, DELTA = 2.0, KEY = 42;
const hash = (a: number, b: number) => { let h = (a * 2654435761 + b * 40503 + KEY * 97) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return h; };
export const isGreen = (prev: number, tok: number) => hash(prev, tok) % 4 === 0; // gamma = 1/4
export function generate(n: number, watermark: boolean, seed: number) {
  const r = rng(1000 + seed), g = gauss(r);
  const toks = [Math.floor(r() * VOCAB)];
  for (let i = 1; i < n; i++) {
    const prev = toks[i - 1];
    let best = -1, bestV = -Infinity;
    // Gumbel-max sampling over random logits; watermark adds DELTA to green tokens
    for (let t = 0; t < VOCAB; t++) {
      const logit = g() * 1.0 + (watermark && isGreen(prev, t) ? DELTA : 0);
      const v = logit - Math.log(-Math.log(Math.max(1e-12, r())));
      if (v > bestV) { bestV = v; best = t; }
    }
    toks.push(best);
  }
  return toks;
}
export function zScore(toks: number[]) {
  const T = toks.length - 1;
  let hits = 0; for (let i = 1; i < toks.length; i++) if (isGreen(toks[i - 1], toks[i])) hits++;
  return (hits - GAMMA * T) / Math.sqrt(T * GAMMA * (1 - GAMMA));
}
export function edit(toks: number[], fraction: number, seed: number) {
  const r = rng(5000 + seed);
  return toks.map((t, i) => (i > 0 && r() < fraction ? Math.floor(r() * VOCAB) : t));
}
export type WmCase = 'plain' | 'watermarked' | '25% edited' | '50% edited';
export function wmScores(c: WmCase, n = 200) {
  return [0, 1, 2, 3].map((s) => {
    const base = generate(n, c !== 'plain', s);
    return zScore(c === '25% edited' ? edit(base, 0.25, s) : c === '50% edited' ? edit(base, 0.5, s) : base);
  });
}
