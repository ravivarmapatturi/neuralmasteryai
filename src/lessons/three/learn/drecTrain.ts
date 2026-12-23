/** Heavy seeded run for the drec lesson. NOT imported by the browser: scripts/drec-bake.mjs runs it and writes drecBaked.json. */
import { dcgFlags, idcgN, dot, order, relu, rng, sig, softmax } from './drecMath';

const NU = 300, NI = 120, D = 8, K = 10, CAND = 50, EPOCHS = 15, SEEDS = [1, 2, 3];
const gu = (u: number) => u % 4, ge = (i: number) => i % 4, fm = (i: number) => Math.floor(i / 4) % 2;

/* ---------- the synthetic log: hidden click rule with a genre match, a device-format match and their interaction ---------- */
function world() {
  const r = rng(2024), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const dev = Array.from({ length: NU }, () => (r() < 0.5 ? 1 : 0));
  const perm = Array.from({ length: NI }, (_, i) => i).sort(() => r() - 0.5);
  const pop = new Array(NI).fill(0); perm.forEach((it, rank) => { pop[it] = 1 / (rank + 1) ** 0.7; });
  const ps = pop.reduce((a, b) => a + b, 0), q = pop.map((p) => p / ps);
  const train: [number, number][] = [], test: [number, number][] = [];
  const trainSet = Array.from({ length: NU }, () => new Set<number>()), testSet = Array.from({ length: NU }, () => new Set<number>());
  for (let u = 0; u < NU; u++) {
    const seen = new Set<number>();
    while (seen.size < 60) { let x = r() * 1, a = 0, it = NI - 1; for (let i = 0; i < NI; i++) { a += q[i]; if (x <= a) { it = i; break; } } seen.add(it); }
    for (const i of seen) {
      const gm = gu(u) === ge(i) ? 1 : 0, dm = dev[u] === fm(i) ? 1 : 0;
      const logit = -3.4 + 2.2 * gm + 0.8 * dm + 1.8 * gm * dm + 0.4 * Math.log(pop[i] / (1 / NI) / ps * 1) + 0.5 * gauss();
      if (r() < sig(logit)) { if (r() < 0.6) { train.push([u, i]); trainSet[u].add(i); } else { test.push([u, i]); testSet[u].add(i); } }
    }
  }
  return { dev, q, train, test, trainSet, testSet };
}
const W = world();

/* ---------- two-tower: each tower is a sum of embeddings (id, plus side features when `side`) ---------- */
type P = { UE: number[][]; IE: number[][]; GE: number[][]; DV: number[][]; GN: number[][]; FM: number[][] };
const mat = (n: number, r: () => number) => Array.from({ length: n }, () => Array.from({ length: D }, () => (r() - 0.5) * 0.2));
const zeros = (p: P): P => ({ UE: p.UE.map((x) => x.map(() => 0)), IE: p.IE.map((x) => x.map(() => 0)), GE: p.GE.map((x) => x.map(() => 0)), DV: p.DV.map((x) => x.map(() => 0)), GN: p.GN.map((x) => x.map(() => 0)), FM: p.FM.map((x) => x.map(() => 0)) });
const uvec = (p: P, u: number, side: boolean) => p.UE[u].map((v, d) => v + (side ? p.GE[gu(u)][d] + p.DV[W.dev[u]][d] : 0));
const ivec = (p: P, i: number, side: boolean) => p.IE[i].map((v, d) => v + (side ? p.GN[ge(i)][d] + p.FM[fm(i)][d] : 0));
const addU = (g: P, u: number, v: number[], side: boolean, s = 1) => { v.forEach((x, d) => { g.UE[u][d] += s * x; if (side) { g.GE[gu(u)][d] += s * x; g.DV[W.dev[u]][d] += s * x; } }); };
const addI = (g: P, i: number, v: number[], side: boolean, s = 1) => { v.forEach((x, d) => { g.IE[i][d] += s * x; if (side) { g.GN[ge(i)][d] += s * x; g.FM[fm(i)][d] += s * x; } }); };
function adam(p: P, g: P, m: P, v: P, t: number, lr: number, l2: number) {
  (Object.keys(p) as (keyof P)[]).forEach((k) => p[k].forEach((row, a) => row.forEach((w, d) => {
    const gr = g[k][a][d] + l2 * w;
    m[k][a][d] = 0.9 * m[k][a][d] + 0.1 * gr; v[k][a][d] = 0.999 * v[k][a][d] + 0.001 * gr * gr;
    p[k][a][d] -= lr * (m[k][a][d] / (1 - 0.9 ** t)) / (Math.sqrt(v[k][a][d] / (1 - 0.999 ** t)) + 1e-8);
  })));
}
/** recall@K, NDCG@K, and the per-user ranked lists for every user with a held-out positive */
function evaluate(score: (u: number, i: number) => number) {
  const per: { u: number; recall: number; ndcg: number; top: number[] }[] = [];
  for (let u = 0; u < NU; u++) {
    if (!W.testSet[u].size) continue;
    const s = Array.from({ length: NI }, (_, i) => (W.trainSet[u].has(i) ? -1e9 : score(u, i)));
    const top = order(s).slice(0, K), flags = top.map((i) => (W.testSet[u].has(i) ? 1 : 0));
    per.push({ u, recall: flags.reduce((a: number, b) => a + b, 0) / W.testSet[u].size, ndcg: dcgFlags(flags, K) / idcgN(W.testSet[u].size, K), top });
  }
  return per;
}
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
type Kind = 'mf' | 'tt-ids' | 'tt';
function trainTower(kind: Kind, seed: number, onEpoch?: (e: number, p: P) => void) {
  const r = rng(seed * 7919), side = kind === 'tt', softmaxLoss = kind !== 'mf';
  const p: P = { UE: mat(NU, r), IE: mat(NI, r), GE: mat(4, r), DV: mat(2, r), GN: mat(4, r), FM: mat(2, r) };
  const m = zeros(p), v = zeros(p); let t = 0;
  const B = 64, idx = W.train.map((_, i) => i), logq = W.q.map((x) => Math.log(x));
  for (let e = 1; e <= EPOCHS; e++) {
    idx.sort(() => r() - 0.5);
    for (let s = 0; s + B <= idx.length; s += B) {
      const g = zeros(p), batch = idx.slice(s, s + B).map((k) => W.train[k]);
      if (softmaxLoss) {
        const U = batch.map(([u]) => uvec(p, u, side)), V = batch.map(([, i]) => ivec(p, i, side));
        const dU = U.map((x) => x.map(() => 0)), dV = V.map((x) => x.map(() => 0));
        for (let a = 0; a < B; a++) {
          const pr = softmax(V.map((vb, b) => dot(U[a], vb) - logq[batch[b][1]]));
          for (let b = 0; b < B; b++) { const c = (pr[b] - (b === a ? 1 : 0)) / B; for (let d = 0; d < D; d++) { dU[a][d] += c * V[b][d]; dV[b][d] += c * U[a][d]; } }
        }
        batch.forEach(([u, i], a) => { addU(g, u, dU[a], side); addI(g, i, dV[a], side); });
      } else {
        batch.forEach(([u, i]) => {
          const items = [i, ...Array.from({ length: 4 }, () => Math.floor(r() * NI))];
          items.forEach((it, n) => {
            const uu = uvec(p, u, false), vv = ivec(p, it, false), c = (sig(dot(uu, vv)) - (n === 0 ? 1 : 0)) / B;
            addU(g, u, vv.map((x) => c * x), false); addI(g, it, uu.map((x) => c * x), false);
          });
        });
      }
      adam(p, g, m, v, ++t, 0.02, 1e-3);
    }
    onEpoch?.(e, p);
  }
  return { p, side };
}
const towerScore = (m: { p: P; side: boolean }) => (u: number, i: number) => dot(uvec(m.p, u, m.side), ivec(m.p, i, m.side));

/* ---------- ranker: a small MLP on [user vec, item vec, product, three cross flags], trained with logistic loss ---------- */
const H = 16;
function trainRanker(tower: { p: P; side: boolean }, seed: number) {
  const r = rng(seed * 104729), nin = 3 * D + 3;
  const W1 = Array.from({ length: H }, () => Array.from({ length: nin }, () => (r() - 0.5) * 0.4)), b1 = new Array(H).fill(0), W2 = Array.from({ length: H }, () => (r() - 0.5) * 0.4); let b2 = -1;
  const feat = (u: number, i: number) => {
    const a = uvec(tower.p, u, tower.side), b = ivec(tower.p, i, tower.side), gm = gu(u) === ge(i) ? 1 : 0, dm = W.dev[u] === fm(i) ? 1 : 0;
    return [...a, ...b, ...a.map((x, d) => x * b[d]), gm, dm, gm * dm];
  };
  const fwd = (x: number[]) => { const h = W1.map((row, k) => relu(dot(row, x) + b1[k])); return { h, z: dot(W2, h) + b2 }; };
  const lr = 0.03;
  for (let e = 0; e < 25; e++) {
    const idx = W.train.map((_, i) => i).sort(() => r() - 0.5);
    for (const k of idx) {
      const [u, pos] = W.train[k];
      for (let n = 0; n < 5; n++) {
        const i = n === 0 ? pos : Math.floor(r() * NI), y = n === 0 ? 1 : (W.trainSet[u].has(i) ? 1 : 0), x = feat(u, i), { h, z } = fwd(x), c = sig(z) - y;
        for (let kk = 0; kk < H; kk++) { const gh = h[kk] > 0 ? c * W2[kk] : 0; W2[kk] -= lr * c * h[kk]; if (gh) { for (let j = 0; j < nin; j++) W1[kk][j] -= lr * gh * x[j]; b1[kk] -= lr * gh; } }
        b2 -= lr * c;
      }
    }
  }
  return (u: number, i: number) => fwd(feat(u, i)).z;
}

export function bake() {
  const popScore = (_u: number, i: number) => W.q[i];
  const res: Record<string, { recall: number; ndcg: number }[]> = { pop: [], mf: [], ttIds: [], tt: [], pipeline: [] };
  const recall50: number[] = [];
  let per: Record<string, ReturnType<typeof evaluate>> = {}, curve: { e: number; mf: number; tt: number }[] = [], ex: unknown = null;
  const pop = evaluate(popScore);
  SEEDS.forEach((seed, si) => {
    const mfCurve: number[] = [], ttCurve: number[] = [];
    const mf = trainTower('mf', seed, (_e, p) => mfCurve.push(mean(evaluate(towerScore({ p, side: false })).map((x) => x.recall))));
    const ttIds = trainTower('tt-ids', seed);
    const tt = trainTower('tt', seed, (_e, p) => ttCurve.push(mean(evaluate(towerScore({ p, side: true })).map((x) => x.recall))));
    const rank = trainRanker(tt, seed);
    const pipe = (u: number, i: number) => {
      // candidates: the tower's top CAND (train positives excluded); ranker re-orders them, the rest keep a very low score
      return rank(u, i);
    };
    const pipeEval = (() => {
      const out: ReturnType<typeof evaluate> = [];
      const sc = towerScore(tt);
      for (let u = 0; u < NU; u++) {
        if (!W.testSet[u].size) continue;
        const s = Array.from({ length: NI }, (_, i) => (W.trainSet[u].has(i) ? -1e9 : sc(u, i)));
        const cand = order(s).slice(0, CAND), rs = cand.map((i) => pipe(u, i)), top = order(rs).slice(0, K).map((k) => cand[k]);
        const flags = top.map((i) => (W.testSet[u].has(i) ? 1 : 0));
        out.push({ u, recall: flags.reduce((a: number, b) => a + b, 0) / W.testSet[u].size, ndcg: dcgFlags(flags, K) / idcgN(W.testSet[u].size, K), top });
        if (si === 0) recall50.push(cand.filter((i) => W.testSet[u].has(i)).length / W.testSet[u].size);
      }
      return out;
    })();
    const e = { mf: evaluate(towerScore({ p: mf.p, side: false })), ttIds: evaluate(towerScore({ p: ttIds.p, side: false })), tt: evaluate(towerScore(tt)), pipeline: pipeEval };
    (['mf', 'ttIds', 'tt', 'pipeline'] as const).forEach((k) => res[k].push({ recall: mean(e[k].map((x) => x.recall)), ndcg: mean(e[k].map((x) => x.ndcg)) }));
    res.pop.push({ recall: mean(pop.map((x) => x.recall)), ndcg: mean(pop.map((x) => x.ndcg)) });
    if (si === 0) {
      per = { pop, ...e };
      curve = mfCurve.map((v, i) => ({ e: i + 1, mf: v, tt: ttCurve[i] }));
    }
  });
  // one user by hand: a user with >= 2 held-out positives where the two-tower gets at least one hit and MF gets fewer
  const cand = per.tt.filter((x) => W.testSet[x.u].size >= 2).map((x, k) => ({ x, mf: per.mf.find((y) => y.u === x.u)! })).filter((c) => c.x.ndcg > c.mf.ndcg && c.mf.ndcg > 0);
  const pick = cand.length ? cand[0] : { x: per.tt.find((x) => W.testSet[x.u].size >= 2)!, mf: per.mf.find((y) => y.u === per.tt.find((x) => W.testSet[x.u].size >= 2)!.u)! };
  const u = pick.x.u;
  ex = { u, group: gu(u), device: W.dev[u], nTrain: W.trainSet[u].size, test: [...W.testSet[u]], mf: pick.mf.top, tt: pick.x.top, pipeline: per.pipeline.find((y) => y.u === u)!.top };
  // users by number of training positives: thirds
  const act = per.tt.map((x) => ({ u: x.u, n: W.trainSet[x.u].size })).sort((a, b) => a.n - b.n);
  const thirds = [0, 1, 2].map((t) => act.slice(Math.floor((t * act.length) / 3), Math.floor(((t + 1) * act.length) / 3)));
  const bucket = thirds.map((g) => ({ n: g.length, lo: g[0].n, hi: g[g.length - 1].n, mf: mean(g.map((a) => per.mf.find((y) => y.u === a.u)!.ndcg)), tt: mean(g.map((a) => per.tt.find((y) => y.u === a.u)!.ndcg)) }));
  const pairedDiff = (a: { ndcg: number }[], b: { ndcg: number }[]) => a.map((x, i) => x.ndcg - b[i].ndcg);
  const dMf = pairedDiff(per.tt, per.mf), dIds = pairedDiff(per.ttIds, per.mf), dPipe = pairedDiff(per.pipeline, per.tt);
  const summ = (d: number[]) => { const n = d.length, m = mean(d), sd = Math.sqrt(d.reduce((a, x) => a + (x - m) ** 2, 0) / (n - 1)); return { n, m, sd, better: d.filter((x) => x > 1e-9).length, worse: d.filter((x) => x < -1e-9).length }; };
  return {
    cfg: { nu: NU, ni: NI, dim: D, k: K, cand: CAND, epochs: EPOCHS, seeds: SEEDS.length, nTrain: W.train.length, nTest: W.test.length, nTestUsers: per.tt.length, perUserTrain: W.train.length / NU },
    res, recall50: mean(recall50), curve, ex, bucket,
    paired: { ttVsMf: summ(dMf), idsVsMf: summ(dIds), pipeVsTt: summ(dPipe) },
  };
}
