import { rng } from './ml2Common';

export const VOCAB = ['goal', 'match', 'team', 'score', 'vote', 'party', 'law', 'election'];
/** True topics for the generative story. */
export const PHI_TRUE = [
  [0.3, 0.25, 0.25, 0.2, 0, 0, 0, 0],
  [0, 0, 0.05, 0, 0.3, 0.25, 0.2, 0.2],
];
function gamma1(r: () => number, a: number): number {
  // Marsaglia-Tsang for a>=1; boost for a<1
  if (a < 1) return gamma1(r, a + 1) * Math.pow(Math.max(1e-12, r()), 1 / a);
  const d = a - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x: number, v: number;
    do { const u1 = Math.max(1e-12, r()), u2 = r(); x = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); v = 1 + c * x; } while (v <= 0);
    v = v * v * v; const u = r();
    if (Math.log(Math.max(1e-12, u)) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
  }
}
export function dirichlet(r: () => number, alpha: number[]) { const g = alpha.map((a) => gamma1(r, a)); const s = g.reduce((x, y) => x + y, 0); return g.map((x) => x / s); }
const cat = (r: () => number, p: number[]) => { let u = r(), i = 0; while (i < p.length - 1 && u > p[i]) { u -= p[i]; i++; } return i; };

/** Generate 6 documents of 10 words with a given alpha. */
export function generate(alpha: number, seed = 8) {
  const r = rng(seed);
  return Array.from({ length: 6 }, () => {
    const theta = dirichlet(r, [alpha, alpha]);
    const z = Array.from({ length: 10 }, () => cat(r, theta));
    return { theta, z, w: z.map((k) => cat(r, PHI_TRUE[k])) };
  });
}
export const ALPHAS = [0.1, 1, 10];
export const GEN = ALPHAS.map((a) => generate(a));

/** Corpus for Gibbs: 12 docs (sports, politics, mixed). */
export const CORPUS: number[][] = [
  'goal match team score goal team match', 'team score goal match team', 'match goal score team goal',
  'vote party law election vote', 'election vote party law party', 'law election vote party election',
  'team match vote election goal party', 'score goal law vote team', 'party election match team law',
  'goal team score match', 'vote law election party vote', 'team goal party vote',
].map((d) => d.split(' ').map((w) => VOCAB.indexOf(w)));
export const K = 2, ALPHA = 0.5, BETA = 0.1, V = VOCAB.length;

export type GibbsSnap = { z: number[][]; nkw: number[][]; ll: number };
export function gibbs(sweeps = 40, seed = 4): GibbsSnap[] {
  const r = rng(seed);
  const z = CORPUS.map((d) => d.map(() => Math.floor(r() * K)));
  const ndk = CORPUS.map(() => new Array(K).fill(0));
  const nkw = Array.from({ length: K }, () => new Array(V).fill(0));
  const nk = new Array(K).fill(0);
  CORPUS.forEach((d, i) => d.forEach((w, j) => { const k = z[i][j]; ndk[i][k]++; nkw[k][w]++; nk[k]++; }));
  const snap = (): GibbsSnap => {
    let ll = 0;
    CORPUS.forEach((d, i) => d.forEach((w) => { let p = 0; for (let k = 0; k < K; k++) p += ((ndk[i][k] + ALPHA) / (d.length + K * ALPHA)) * ((nkw[k][w] + BETA) / (nk[k] + V * BETA)); ll += Math.log(p); }));
    return { z: z.map((row) => [...row]), nkw: nkw.map((row) => [...row]), ll };
  };
  const out = [snap()];
  for (let s = 0; s < sweeps; s++) {
    CORPUS.forEach((d, i) => d.forEach((w, j) => {
      const k0 = z[i][j]; ndk[i][k0]--; nkw[k0][w]--; nk[k0]--;
      const p = Array.from({ length: K }, (_, k) => (ndk[i][k] + ALPHA) * (nkw[k][w] + BETA) / (nk[k] + V * BETA));
      const tot = p.reduce((a, b) => a + b, 0);
      const k1 = cat(r, p.map((x) => x / tot));
      z[i][j] = k1; ndk[i][k1]++; nkw[k1][w]++; nk[k1]++;
    }));
    out.push(snap());
  }
  return out;
}
export const GIBBS = gibbs();
/** purity: share of each word type's tokens in its majority topic at the end */
const last = GIBBS.at(-1)!;
export const TOPIC_WORDS = last.nkw.map((row) => row.map((c, w) => ({ w: VOCAB[w], c })).sort((a, b) => b.c - a.c).slice(0, 4).map((x) => x.w));
export const PURITY = VOCAB.map((_, w) => Math.max(last.nkw[0][w], last.nkw[1][w]) / (last.nkw[0][w] + last.nkw[1][w]));
export const TOKENS = CORPUS.reduce((s, d) => s + d.length, 0);
