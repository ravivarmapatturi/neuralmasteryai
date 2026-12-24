/**
 * Pure simulator for the text-embedding-training lesson, shared by scripts/gen-temb-runs.ts (the baked runs) and tembStoryData.ts. Seeded; imports only the rng.
 * World: T topics, each with S sub-topics (a class = topic + sub-topic, C = T * S classes). A text is L tokens; each token is, with probability P_TOPIC, one of
 * the topic's tokens, with probability P_SUB one of the class's own tokens, else a shared noise token. A (query, document) pair is two independent texts of
 * the same class. The encoder is a lookup table E (V x D), mean-pooled and L2-normalised. Trained with InfoNCE (query against the batch's documents).
 */
import { rng } from './bandSim.ts';

export const T = 8, S = 6, C = T * S, TOK_TOPIC = 8, TOK_SUB = 4, TOK_NOISE = 40, V = T * TOK_TOPIC + C * TOK_SUB + TOK_NOISE;
export const L = 10, P_TOPIC = 0.3, P_SUB = 0.2, D = 16, B = 16, STEPS = 300, WARM = 100, TAU = 0.05, LR = 0.03, N_TR = 20, N_TEST_Q = 20, GEN_T = 6;
export const classOf = (t: number, s: number) => t * S + s;
export const topicOf = (c: number) => Math.floor(c / S);

const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
/** one text of class c: a list of token ids */
export function text(r: () => number, c: number): number[] {
  const t = topicOf(c), out: number[] = [];
  for (let i = 0; i < L; i++) {
    const u = r();
    if (u < P_TOPIC) out.push(t * TOK_TOPIC + Math.floor(r() * TOK_TOPIC));
    else if (u < P_TOPIC + P_SUB) out.push(T * TOK_TOPIC + c * TOK_SUB + Math.floor(r() * TOK_SUB));
    else out.push(T * TOK_TOPIC + C * TOK_SUB + Math.floor(r() * TOK_NOISE));
  }
  return out;
}
export type Data = { trQ: number[][][]; trD: number[][][]; teQ: number[][][]; teD: number[][] };
/** per class: N_TR training queries and documents, N_TEST_Q held-out queries, one held-out document */
export function makeData(seed: number): Data {
  const r = rng(seed * 104729 + 5), trQ: number[][][] = [], trD: number[][][] = [], teQ: number[][][] = [], teD: number[][] = [];
  for (let c = 0; c < C; c++) {
    trQ.push(Array.from({ length: N_TR }, () => text(r, c))); trD.push(Array.from({ length: N_TR }, () => text(r, c)));
    teQ.push(Array.from({ length: N_TEST_Q }, () => text(r, c))); teD.push(text(r, c));
  }
  return { trQ, trD, teQ, teD };
}
/** Fisher-Yates shuffle of 0..n-1 */
export function shuffle(r: () => number, n: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const initE = (seed: number) => { const r = rng(seed * 31 + 9); return Array.from({ length: V }, () => Array.from({ length: D }, () => gauss(r) / Math.sqrt(D))); };
const pool = (E: number[][], toks: number[], d = D) => { const h = new Array(d).fill(0); for (const t of toks) for (let k = 0; k < d; k++) h[k] += E[t][k] / toks.length; return h; };
export const norm = (v: number[]) => Math.sqrt(v.reduce((s, x) => s + x * x, 0));
export const unit = (v: number[]) => { const n = norm(v) || 1; return v.map((x) => x / n); };
export const dotp = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
/** embedding of a text keeping only the first d dimensions, re-normalised */
export const embed = (E: number[][], toks: number[], d = D) => unit(pool(E, toks, d));

export type Arm = 'random' | 'naive' | 'margin' | 'oracle';
export type Opts = { arm: Arm; mrl?: boolean; steps?: number; seed: number; E0?: number[][]; classes?: number[]; lr?: number; mix?: { classes: number[]; every: number }; warm?: number; stat?: { mined: number; fn: number } };
const PREF_FULL = [D], PREF_MRL = [2, 4, 8, D];
/** Adam on the lookup table; InfoNCE of each query against the batch documents (plus its own mined negative) */
export function train(data: Data, o: Opts): number[][] {
  const r = rng(o.seed * 7727 + 3), E = (o.E0 ?? initE(o.seed)).map((x) => x.slice()), classes = o.classes ?? Array.from({ length: C }, (_, i) => i);
  const steps = o.steps ?? STEPS, lr = o.lr ?? LR, prefs = o.mrl ? PREF_MRL : PREF_FULL, warm = o.warm ?? WARM;
  const m = E.map((x) => x.map(() => 0)), v = E.map((x) => x.map(() => 0));
  const poolIds: [number, number][] = []; for (const c of classes) for (let j = 0; j < N_TR; j++) poolIds.push([c, j]);
  for (let st = 1; st <= steps; st++) {
    const useClasses = o.mix && st % o.mix.every === 0 ? o.mix.classes : classes;
    const cls = shuffle(r, useClasses.length).slice(0, B).map((i) => useClasses[i]);
    const qs = cls.map((c) => data.trQ[c][Math.floor(r() * N_TR)]), pj = cls.map(() => Math.floor(r() * N_TR)), ds = cls.map((c, i) => data.trD[c][pj[i]]);
    const G = E.map((x) => x.map(() => 0)), nb = cls.length;
    for (const d of prefs) {
      const q = qs.map((t) => pool(E, t)), dd = ds.map((t) => pool(E, t));
      const uq = q.map((x) => unit(x.slice(0, d))), ud = dd.map((x) => unit(x.slice(0, d)));
      for (let i = 0; i < nb; i++) {
        let cand: number[][] = ud, candToks: number[][] = ds;
        if (o.arm !== 'random' && st > warm) {
          const sp = dotp(uq[i], ud[i]); let best = -1, bs = -9;
          for (const [c, j] of poolIds) {
            const toks = data.trD[c][j];
            if (toks === ds[i]) continue;
            if (o.arm === 'oracle' && c === cls[i]) continue;
            const s = dotp(uq[i], embed(E, toks, d));
            if (o.arm === 'margin' && s > sp - 0.1) continue;
            if (s > bs) { bs = s; best = c * N_TR + j; }
          }
          if (best >= 0) { const toks = data.trD[Math.floor(best / N_TR)][best % N_TR]; cand = [...ud, embed(E, toks, d)]; candToks = [...ds, toks]; if (o.stat && d === D) { o.stat.mined++; if (Math.floor(best / N_TR) === cls[i]) o.stat.fn++; } }
        }
        const z = cand.map((x) => dotp(uq[i], x) / TAU), mx = Math.max(...z), ez = z.map((a) => Math.exp(a - mx)), se = ez.reduce((a, b) => a + b, 0), p = ez.map((a) => a / se);
        // gradient wrt unit query and unit candidates
        const gq = new Array(d).fill(0);
        for (let j = 0; j < cand.length; j++) {
          const w = (p[j] - (j === i ? 1 : 0)) / TAU / nb, gd = uq[i].map((x) => x * w);
          for (let k = 0; k < d; k++) gq[k] += w * cand[j][k];
          // through the document's normalisation: gd -> raw
          const toks = candToks[j], raw = pool(E, toks, d), nr = norm(raw) || 1, proj = dotp(gd, cand[j]);
          for (const t of toks) for (let k = 0; k < d; k++) G[t][k] += (gd[k] - proj * cand[j][k]) / nr / toks.length;
        }
        const rawq = pool(E, qs[i], d), nq = norm(rawq) || 1, pq = dotp(gq, uq[i]);
        for (const t of qs[i]) for (let k = 0; k < d; k++) G[t][k] += (gq[k] - pq * uq[i][k]) / nq / qs[i].length;
      }
    }
    for (let t = 0; t < V; t++) for (let k = 0; k < D; k++) {
      const g = G[t][k]; if (g === 0) continue;
      m[t][k] = 0.9 * m[t][k] + 0.1 * g; v[t][k] = 0.999 * v[t][k] + 0.001 * g * g;
      E[t][k] -= (lr * (m[t][k] / (1 - 0.9 ** st))) / (Math.sqrt(v[t][k] / (1 - 0.999 ** st)) + 1e-8);
    }
  }
  return E;
}
export type Quant = 'fp' | 'int8' | 'bin';
const q8 = (u: number[]) => { const m = Math.max(...u.map(Math.abs)) || 1; return u.map((x) => Math.round((x / m) * 127)); };
const sgn = (u: number[]) => u.map((x) => (x >= 0 ? 1 : -1));
/** recall@1/@5 and MRR of held-out queries (classes qc) against one held-out document for each class in dc */
export function evalRet(E: number[][], data: Data, qc: number[], dc: number[], d = D, quant: Quant = 'fp') {
  const prep = (t: number[]) => { const u = embed(E, t, d); return quant === 'int8' ? unit(q8(u)) : quant === 'bin' ? sgn(u) : u; };
  const docs = dc.map((c) => prep(data.teD[c]));
  let n = 0, r1 = 0, r5 = 0, mrr = 0;
  for (const c of qc) for (const t of data.teQ[c]) {
    const u = prep(t), s = docs.map((x) => dotp(u, x)), rel = dc.indexOf(c), rank = 1 + s.filter((x) => x > s[rel]).length;
    n++; r1 += rank <= 1 ? 1 : 0; r5 += rank <= 5 ? 1 : 0; mrr += 1 / rank;
  }
  return { r1: r1 / n, r5: r5 / n, mrr: mrr / n };
}
