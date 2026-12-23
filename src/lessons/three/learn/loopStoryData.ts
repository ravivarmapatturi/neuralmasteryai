/**
 * Every number in the recurrent / looped transformers lesson. Tiny running examples so each operation can be followed by
 * hand: a 2-number token state, a 2x2 block, a 7-node chain for "how many loops does a question need", and d = 512 for
 * the parameter count. Displayed numbers are rounded to 2 decimals and the next stage is computed from the rounded value.
 * Hand-set (not trained) values: block weights, halting logits. Published designs (Zhang 2026 RLT) are counted by
 * construction, not measured.
 */
export const r2 = (v: number) => { const x = Math.round(v * 100) / 100; return x === 0 ? 0 : x; };
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
export const sgn = (v: number) => (v < 0 ? '-' : '') + Math.abs(v).toFixed(2);
export const v2 = (v: number[]) => `(${v.map(sgn).join(', ')})`;
export const nf = (v: number) => v.toLocaleString('en-US');
const sig = (v: number) => 1 / (1 + Math.exp(-v));

/* ================= 1. sequential steps behind a token ================= */
export const COUNT = (() => {
  const n = 4, L = 3, k = 4;
  return { n, L, k, rnn: n, tf: L, looped: L * k, rltEnc: L, rltDec: (t: number) => L * t, rlt: (t: number) => L + L * t };
})();
/** published-size counts: 48 layers, token position t (RLT counted by construction, not measured) */
export const BIG = { L: 48, k: 4, pos: [1, 10, 100, 500], rlt: (t: number) => 48 + 48 * t };

/* ================= 2. RNN by hand ================= */
export const RNN = (() => {
  const w = 0.9, xs = [0.5, 0.3, -0.2, 0.4, 0.1];
  let h = 0;
  const hs = [h], pre: number[] = [], wh: number[] = [], slope: number[] = [], fac: number[] = [];
  for (const x of xs) {
    const a = r2(w * h);
    const p = r2(a + x);
    h = r2(Math.tanh(p));
    wh.push(a); pre.push(p); hs.push(h);
    const s = r2(1 - h * h);
    slope.push(s); fac.push(r2(w * s));
  }
  /** walking back from the last step: running product of the factors */
  const prod = [...fac].reverse().reduce<number[]>((a, f, i) => { a.push(r2((a[i - 1] ?? 1) * f)); return a; }, []);
  /** the same product kept unrounded, for the long run */
  const long = (w2: number, steps: number, x = 0.5) => {
    let hh = 0, g = 1; const gs = [1];
    for (let t = 0; t < steps; t++) { hh = Math.tanh(w2 * hh + x); g *= w2 * (1 - hh * hh); gs.push(g); }
    return gs;
  };
  const cases = [0.2, 0.9, 1.5].map((ww) => ({ w: ww, g: long(ww, 50) }));
  return { w, xs, hs, wh, pre, slope, fac, prod, cases, long };
})();

/* ================= 3. the fixed-depth wall: reachability on a chain ================= */
export const CH = (() => {
  const nodes = 7, layers = 2;
  const pairs: [number, number][] = [];
  for (let i = 0; i < nodes; i++) for (let j = i + 1; j < nodes; j++) pairs.push([i, j]);
  const solved = (k: number) => pairs.filter(([i, j]) => j - i <= k).length;
  const acc = (k: number) => solved(k) / pairs.length;
  const byLoops = Array.from({ length: 7 }, (_, k) => ({ k, n: solved(k), acc: acc(k) }));
  const q: [number, number] = [0, 5];
  return { nodes, layers, pairs, total: pairs.length, solved, acc, byLoops, q, need: q[1] - q[0] };
})();

/* ================= 4. parameters: separate blocks vs one shared block ================= */
export const PAR = (() => {
  const d = 512, attn = 4 * d * d, mlp = 8 * d * d, blk = attn + mlp;
  const dd = d * d;
  return { d, dd, attn, mlp, blk, flops: 2 * blk, sep: (n: number) => n * blk, rows: [1, 2, 4, 8, 12].map((n) => ({ n, sep: n * blk, loop: blk, flops: n * 2 * blk })) };
})();

/* ================= 5. one loop iteration on a tiny vector ================= */
export const LOOP = (() => {
  const W = [[0.5, 0.3], [-0.4, 0.6]], x = [0.8, -0.4];
  const step = (z: number[], M: number[][]) => {
    const terms = M.map((r) => [r2(r[0] * z[0]), r2(r[1] * z[1])]);
    const a = terms.map((t) => r2(t[0] + t[1]));
    const pre = a.map((v, i) => r2(v + x[i]));
    return { terms, a, pre, z: pre.map((v) => r2(Math.tanh(v))) };
  };
  const zs: number[][] = [[0, 0]], st: ReturnType<typeof step>[] = [];
  for (let k = 0; k < 9; k++) { const s = step(zs[k], W); st.push(s); zs.push(s.z); }
  const delta = zs.slice(1).map((z, i) => r2(Math.max(Math.abs(z[0] - zs[i][0]), Math.abs(z[1] - zs[i][1]))));
  const WB = [[0.3, 0.5], [-0.2, 0.7]], WC = [[0.6, 0.1], [-0.5, 0.4]];
  const sepM = [W, WB, WC];
  const sep: number[][] = [[0, 0]], sepSt: ReturnType<typeof step>[] = [];
  for (let k = 0; k < 3; k++) { const s = step(sep[k], sepM[k]); sepSt.push(s); sep.push(s.z); }
  return { W, WB, WC, x, zs, st, delta, sep, sepSt, fixed: zs[zs.length - 1], settle: delta.findIndex((d) => d <= 0.01) + 1 };
})();

/* ================= 6. adaptive halting ================= */
export const HALT = (() => {
  const eps = 0.1, thr = 1 - eps;
  const toks = [
    { w: 'the', logits: [1.2, 2.0] },
    { w: 'cat', logits: [-0.5, 0.5, 1.5] },
    { w: 'sat', logits: [-1.5, -0.6, 0.2, 1.0, 1.8] },
    { w: 'down', logits: [-2.5, -2.0, -1.5, -1.0, -0.5, 0.0, 0.5] },
  ];
  const run = (logits: number[]) => {
    const p = logits.map((l) => r2(sig(l)));
    const cum: number[] = [];
    let N = p.length;
    for (let k = 0; k < p.length; k++) { cum.push(r2(sum(p.slice(0, k + 1)))); if (cum[k] >= thr) { N = k + 1; break; } }
    const R = r2(1 - sum(p.slice(0, N - 1)));
    const weights = [...p.slice(0, N - 1), R];
    return { p: p.slice(0, N), cum: cum.slice(0, N), N, R, weights, ponder: r2(N + R) };
  };
  const res = toks.map((t) => ({ ...t, ...run(t.logits) }));
  const sat = res[2];
  // the worked token mixes the three loop states of LOOP (same token "sat")
  const mix = [0, 1].map((c) => r2(sum(sat.weights.map((w, k) => r2(w * LOOP.zs[k + 1][c])))));
  const mixTerms = sat.weights.map((w, k) => LOOP.zs[k + 1].map((z) => r2(w * z)));
  const fixed = 7;
  return { eps, thr, res, sat, mix, mixTerms, fixed, avg: r2(sum(res.map((r) => r.N)) / res.length), total: sum(res.map((r) => r.N)) };
})();

/* ================= 7. recurrence over depth vs over time ================= */
export const AX = (() => {
  const n = 8, k = 4;
  return { n, k, rnnSeq: n, rnnWork: n, loopSeq: k, loopWork: n * k, rltSeq: n * k };
})();

/* ================= 8. memory across segments ================= */
export const MEM = (() => {
  const S = 4, T = 16, L = 3;
  /** which positions can the state of (layer l, position i) depend on? exact, by following attention links down the layers */
  const sees = (i: number) => { const seg = Math.floor(i / S), out: number[] = []; for (let j = 0; j < T; j++) { const sj = Math.floor(j / S); if ((sj === seg && j <= i) || sj === seg - 1) out.push(j); } return out; };
  const reachAt = (i: number, layers: number) => {
    let cur = new Set([i]);
    for (let l = 0; l < layers; l++) { const nx = new Set<number>(); cur.forEach((p) => sees(p).forEach((q) => nx.add(q))); cur = nx; }
    return Math.min(...cur);
  };
  const noMemSees = (i: number) => { const seg = Math.floor(i / S); return Array.from({ length: i + 1 }, (_, j) => j).filter((j) => Math.floor(j / S) === seg); };
  const reachNoMem = (i: number, layers: number) => {
    let cur = new Set([i]);
    for (let l = 0; l < layers; l++) { const nx = new Set<number>(); cur.forEach((p) => noMemSees(p).forEach((q) => nx.add(q))); cur = nx; }
    return Math.min(...cur);
  };
  const last = T - 1, hand = 5;
  const byLayers = [1, 2, 3].map((l) => ({ l, from: reachAt(last, l), span: last - reachAt(last, l) + 1, noMem: last - reachNoMem(last, l) + 1 }));
  return { S, T, L, sees, reachAt, noMemSees, last, hand, handKeys: sees(hand), handKeysNoMem: noMemSees(hand), byLayers };
})();

/* ================= 9. RLT: the decoder state never resets ================= */
export const RLT = (() => {
  const { L } = COUNT;
  const chain = [1, 2, 3, 4].map((t) => ({ t, enc: L, dec: L * t, tot: L + L * t }));
  return { chain, big: BIG.pos.map((t) => ({ t, tf: BIG.L, looped: BIG.L * BIG.k, rlt: BIG.rlt(t) })) };
})();

/* ================= 10. test-time compute ================= */
export const TTC = (() => {
  const per = PAR.flops;
  const rows = CH.byLoops.slice(1).map((r) => ({ ...r, cost: r.k * per }));
  const q = CH.q;
  return { per, rows, q, need: CH.need, fail: CH.layers, cost2: CH.layers * per, costNeed: CH.need * per };
})();

/* ================= 11. trade-offs ================= */
export const TRADE = (() => {
  const cfg = [
    { id: 'sep4', name: '4 separate blocks', n: 4, loop: false },
    { id: 'loop4', name: '1 block, 4 loops', n: 4, loop: true },
    { id: 'sep12', name: '12 separate blocks', n: 12, loop: false },
    { id: 'loop12', name: '1 block, 12 loops', n: 12, loop: true },
  ];
  return cfg.map((c) => ({ ...c, params: c.loop ? PAR.blk : c.n * PAR.blk, flops: c.n * PAR.flops, seq: c.n, stored: c.n }));
})();
