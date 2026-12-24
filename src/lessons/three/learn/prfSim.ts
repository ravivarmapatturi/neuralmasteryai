/**
 * Pure simulator for the prompt / RAG / fine-tune lesson, shared by scripts/gen-prf-runs.ts (the baked runs) and prfStoryData.ts. Seeded; no imports.
 * One small network (15 inputs: 12 features + a one-hot task tag, 48 tanh units, 6 classes) is "pretrained" on a general task, then three kinds of help are tried:
 *  prompt: nothing changes in the weights; for the style task the prompt carries SHOTS labelled examples and the answer is the label of the nearest one (1-NN).
 *  RAG: the question is matched to 48 fact chunks by cosine; a reader (ASSUMED rule, see readerP) turns the chunks into an answer.
 *  fine-tune: every weight is trained further (SGD) on knowledge examples (the OLD value of each fact) and style examples.
 */
export const D = 12, NC = 6, H = 96, TAGS = 3, IN = D + TAGS, NF = 48, NUPD = 12;
export const SIG_Q = 0.9, TAU = 0.55, LR_PRE = 0.03, LR_FT = 0.03, EP_PRE = 30, EP_FT = 30, N_PRE = 2000, N_TEST = 300, QPF = 5, FLIP = 0.08;

export const rng = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
/** Fisher-Yates shuffle with a seeded generator (in place) */
export function shuffle<T>(a: T[], r: () => number): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** ASSUMED reader skill: the chance it spots the right chunk when it is among k, falling by 0.04 for every extra chunk it has to read past */
export const readerP = (k: number) => 0.95 - 0.04 * (k - 1);

export type Net = { W1: number[][]; b1: number[]; W2: number[][]; b2: number[] };
export type Ex = { x: number[]; y: number };
const cloneNet = (n: Net): Net => ({ W1: n.W1.map((r) => r.slice()), b1: n.b1.slice(), W2: n.W2.map((r) => r.slice()), b2: n.b2.slice() });
function fwd(n: Net, x: number[]) {
  const h = n.W1.map((row, j) => Math.tanh(row.reduce((s, w, i) => s + w * x[i], n.b1[j])));
  const z = n.W2.map((row, c) => row.reduce((s, w, j) => s + w * h[j], n.b2[c]));
  const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0);
  return { h, p: e.map((v) => v / s) };
}
export const predict = (n: Net, x: number[]) => { const { p } = fwd(n, x); let b = 0; for (let c = 1; c < NC; c++) if (p[c] > p[b]) b = c; return b; };
function sgd(n: Net, data: Ex[], epochs: number, lr: number, r: () => number) {
  const idx = data.map((_, i) => i);
  for (let e = 0; e < epochs; e++) {
    shuffle(idx, r);
    for (const i of idx) {
      const { x, y } = data[i], { h, p } = fwd(n, x);
      const dz = p.map((v, c) => v - (c === y ? 1 : 0));
      const dh = h.map((hj, j) => (1 - hj * hj) * dz.reduce((s, d, c) => s + d * n.W2[c][j], 0));
      for (let c = 0; c < NC; c++) { for (let j = 0; j < H; j++) n.W2[c][j] -= lr * dz[c] * h[j]; n.b2[c] -= lr * dz[c]; }
      for (let j = 0; j < H; j++) { for (let k = 0; k < IN; k++) n.W1[j][k] -= lr * dh[j] * x[k]; n.b1[j] -= lr * dh[j]; }
    }
  }
}
const tagged = (f: number[], tag: number) => [...f, ...[0, 1, 2].map((t) => (t === tag ? 1 : 0))];
const argmax = (a: number[]) => a.reduce((b, v, i) => (v > a[b] ? i : b), 0);
const teach = (T: number[][], f: number[]) => argmax(T.map((row) => row.reduce((s, w, i) => s + w * f[i], 0)));
const cosv = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b));

export type World = {
  seed: number; Tg: number[][]; Ts: number[][]; keys: number[][]; vOld: number[]; vNow: number[]; base: Net;
  genTest: Ex[]; styTest: Ex[];
};
export function world(seed: number): World {
  const r = rng(seed * 7919 + 13), g = () => gauss(r);
  const mat = (n: number, m: number, s: number) => Array.from({ length: n }, () => Array.from({ length: m }, () => g() * s));
  const Tg = mat(NC, D, 1), Ts = mat(NC, D, 1), keys = mat(NF, D, 1);
  const vOld = Array.from({ length: NF }, () => Math.floor(r() * NC));
  // the last NUPD facts changed after the fine-tune data was written: a different value now
  const vNow = vOld.map((v, f) => (f >= NF - NUPD ? (v + 1 + Math.floor(r() * (NC - 1))) % NC : v));
  const net: Net = { W1: mat(H, IN, 1 / Math.sqrt(IN)), b1: Array(H).fill(0), W2: mat(NC, H, 1 / Math.sqrt(H)), b2: Array(NC).fill(0) };
  const gen = (n: number): Ex[] => Array.from({ length: n }, () => { const f = Array.from({ length: D }, g); return { x: tagged(f, 0), y: teach(Tg, f) }; });
  sgd(net, gen(N_PRE), EP_PRE, LR_PRE, r);
  const styTest: Ex[] = Array.from({ length: N_TEST }, () => { const f = Array.from({ length: D }, g); return { x: tagged(f, 2), y: teach(Ts, f) }; });
  return { seed, Tg, Ts, keys, vOld, vNow, base: net, genTest: gen(N_TEST), styTest };
}
export const acc = (n: Net, d: Ex[]) => d.filter((e) => predict(n, e.x) === e.y).length / d.length;

/** the questions asked about each fact: the fact's key plus noise, QPF of them per fact (seeded per world) */
export function questions(w: World): { f: number; x: number[] }[] {
  const r = rng(w.seed * 104729 + 5), g = () => gauss(r), out: { f: number; x: number[] }[] = [];
  for (let f = 0; f < NF; f++) for (let q = 0; q < QPF; q++) out.push({ f, x: w.keys[f].map((v) => v + SIG_Q * g()) });
  return out;
}
export type FtCfg = { exPerFact: number; nStyle: number; epochs: number; lr?: number; replay?: number };
export const MAIN_FT: FtCfg = { exPerFact: 8, nStyle: 400, epochs: EP_FT };
export function finetune(w: World, c: FtCfg): Net {
  const r = rng(w.seed * 31337 + c.exPerFact * 7 + c.nStyle * 3 + c.epochs + (c.replay ?? 0) * 11), g = () => gauss(r), data: Ex[] = [];
  for (let f = 0; f < NF; f++) for (let q = 0; q < c.exPerFact; q++) data.push({ x: tagged(w.keys[f].map((v) => v + SIG_Q * g()), 1), y: w.vOld[f] });
  for (let i = 0; i < c.nStyle; i++) { const f = Array.from({ length: D }, g); const y = teach(w.Ts, f); data.push({ x: tagged(f, 2), y: r() < FLIP ? (y + 1 + Math.floor(r() * (NC - 1))) % NC : y }); }
  for (let i = 0; i < (c.replay ?? 0); i++) { const f = Array.from({ length: D }, g); data.push({ x: tagged(f, 0), y: teach(w.Tg, f) }); }
  const n = cloneNet(w.base);
  sgd(n, data, c.epochs, c.lr ?? LR_FT, r);
  return n;
}
/** the answer of a model to knowledge questions: the share right against the CURRENT values, overall / old facts / changed facts */
export function knowAcc(n: Net, w: World, qs: { f: number; x: number[] }[]) {
  let a = 0, o = 0, u = 0, no = 0, nu = 0;
  for (const q of qs) { const ok = predict(n, tagged(q.x, 1)) === w.vNow[q.f] ? 1 : 0; a += ok; if (q.f >= NF - NUPD) { u += ok; nu++; } else { o += ok; no++; } }
  return { all: a / qs.length, old: o / no, upd: u / nu };
}
/** the style task by prompt: 1-NN over SHOTS labelled examples held in the prompt (0 shots: the pretrained network's own guess) */
export function promptStyle(w: World, shots: number): number {
  if (shots === 0) return acc(w.base, w.styTest);
  const r = rng(w.seed * 65537 + shots), g = () => gauss(r), S = Array.from({ length: shots }, () => { const f = Array.from({ length: D }, g); return { f, y: teach(w.Ts, f) }; });
  let ok = 0;
  for (const e of w.styTest) { const f = e.x.slice(0, D); let b = 0, bd = Infinity; S.forEach((s, i) => { const d = s.f.reduce((a, v, k) => a + (v - f[k]) ** 2, 0); if (d < bd) { bd = d; b = i; } }); if (S[b].y === e.y) ok++; }
  return ok / w.styTest.length;
}
export type RagOut = { recall: number; correct: number; confWrong: number; fallback: number; all: number; old: number; upd: number };
/** RAG over the 48 chunks (key vector, current value). Retrieval is real: cosine, top k. The reader is the ASSUMED rule in readerP; below the trust level TAU it falls back to the network's own answer. */
export function rag(w: World, qs: { f: number; x: number[] }[], k: number, model: Net): RagOut {
  const r = rng(w.seed * 999983 + k);
  let hit = 0, cor = 0, cw = 0, fb = 0, cu = 0, no = 0, nu = 0;
  for (const q of qs) {
    const sc = w.keys.map((key, i) => ({ i, s: cosv(q.x, key) })).sort((a, b) => b.s - a.s || a.i - b.i), top = sc.slice(0, k), inK = top.some((t) => t.i === q.f);
    let ans: number;
    if (inK && r() < readerP(k)) { ans = w.vNow[q.f]; } else if (top[0].s >= TAU) { ans = w.vNow[top[0].i]; if (!inK) cw += w.vNow[top[0].i] === w.vNow[q.f] ? 0 : 1; } else { ans = predict(model, tagged(q.x, 1)); fb++; }
    if (inK) hit++;
    const ok = ans === w.vNow[q.f] ? 1 : 0; cor += ok;
    if (q.f >= NF - NUPD) { cu += ok; nu++; } else no++;
  }
  return { recall: hit / qs.length, correct: cor / qs.length, confWrong: cw / qs.length, fallback: fb / qs.length, all: cor / qs.length, old: (cor - cu) / no, upd: cu / nu };
}

/** one question followed through retrieval and the networks (for the by-hand scenes): the k best chunks, where the right one ranks, and what each model says */
export function traceQuestion(w: World, qs: { f: number; x: number[] }[], qi: number, k: number, tuned: Net) {
  const q = qs[qi], sc = w.keys.map((key, i) => ({ i, s: cosv(q.x, key) })).sort((a, b) => b.s - a.s || a.i - b.i);
  return { f: q.f, now: w.vNow[q.f], old: w.vOld[q.f], rank: sc.findIndex((t) => t.i === q.f) + 1, top: sc.slice(0, k).map((t) => ({ i: t.i, s: t.s, v: w.vNow[t.i] })), base: predict(w.base, tagged(q.x, 1)), tuned: predict(tuned, tagged(q.x, 1)) };
}
/** one style ticket with `shots` examples in the prompt: squared distance to each shot, its label, the true label and the 1-NN answer */
export function styleTrace(w: World, shots: number, testIdx: number) {
  const r = rng(w.seed * 65537 + shots), g = () => gauss(r), S = Array.from({ length: shots }, () => { const f = Array.from({ length: D }, g); return { f, y: teach(w.Ts, f) }; });
  const e = w.styTest[testIdx], f = e.x.slice(0, D), d = S.map((s) => s.f.reduce((a, v, k) => a + (v - f[k]) ** 2, 0));
  const b = d.indexOf(Math.min(...d));
  return { d, labels: S.map((s) => s.y), truth: e.y, answer: S[b].y };
}
