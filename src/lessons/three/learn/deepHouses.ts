/**
 * Training deep networks on the "new towers" task (nnHouses.ts): plain MLPs of width W and depth L with sigmoid or ReLU,
 * and ReLU with residual connections. Records the gradient size reaching each layer and the training curve. Seeded.
 */
import { Z } from './clusterHouses';
import { Y } from './nnHouses';

export type Kind = 'sigmoid' | 'relu' | 'residual';
const W = 4, N = Z.length;
const sig = (z: number) => 1 / (1 + Math.exp(-z));
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r());

export function train(kind: Kind, depth: number, epochs = 400, lr = 0.1, seed = 3) {
  const r = rng(seed);
  // layer 0: 2 → W, layers 1..depth-1: W → W, output: W → 1. He-style init for ReLU, Xavier-style for sigmoid.
  const scale = (fanIn: number) => (kind === 'sigmoid' ? Math.sqrt(1 / fanIn) : Math.sqrt(2 / fanIn));
  const Ws = Array.from({ length: depth }, (_, l) => Array.from({ length: W }, () => Array.from({ length: l === 0 ? 2 : W }, () => gauss(r) * scale(l === 0 ? 2 : W))));
  const bs = Array.from({ length: depth }, () => new Array(W).fill(0));
  const wo = Array.from({ length: W }, () => gauss(r) * Math.sqrt(1 / W)); let bo = 0;
  const act = (x: number) => (kind === 'sigmoid' ? sig(x) : Math.max(0, x));
  const dact = (x: number) => (kind === 'sigmoid' ? sig(x) * (1 - sig(x)) : x > 0 ? 1 : 0);
  const curve: { loss: number; acc: number }[] = [];
  let gradNorms: number[] = [];
  for (let e = 0; e <= epochs; e++) {
    const gW = Ws.map((L) => L.map((row) => row.map(() => 0))), gb = bs.map((b) => b.map(() => 0)), gwo = wo.map(() => 0); let gbo = 0, loss = 0, ok = 0;
    for (let i = 0; i < N; i++) {
      const hs: number[][] = [Z[i]], pre: number[][] = [];
      for (let l = 0; l < depth; l++) {
        const inp = hs[l], z = Ws[l].map((row, j) => row.reduce((s, w, k) => s + w * inp[k], bs[l][j]));
        pre.push(z); const a = z.map(act);
        hs.push(kind === 'residual' && l > 0 ? a.map((v, j) => v + inp[j]) : a);
      }
      const top = hs[depth], p = sig(top.reduce((s, v, j) => s + v * wo[j], bo));
      loss -= Y[i] ? Math.log(p + 1e-12) : Math.log(1 - p + 1e-12); if ((p >= 0.5 ? 1 : 0) === Y[i]) ok++;
      const dOut = p - Y[i]; gbo += dOut; let dh = wo.map((w, j) => { gwo[j] += dOut * top[j]; return dOut * w; });
      for (let l = depth - 1; l >= 0; l--) {
        const dz = dh.map((d, j) => d * dact(pre[l][j])), inp = hs[l];
        dz.forEach((d, j) => { gb[l][j] += d; inp.forEach((x, k) => { gW[l][j][k] += d * x; }); });
        const back = inp.map((_, k) => dz.reduce((s, d, j) => s + d * Ws[l][j][k], 0));
        dh = kind === 'residual' && l > 0 ? back.map((v, k) => v + dh[k]) : back;
      }
    }
    if (e === 0) gradNorms = gW.map((L) => Math.sqrt(L.flat().reduce((s, v) => s + (v / N) ** 2, 0)));
    curve.push({ loss: loss / N, acc: ok / N });
    for (let l = 0; l < depth; l++) { Ws[l] = Ws[l].map((row, j) => row.map((w, k) => w - (lr * gW[l][j][k]) / N)); bs[l] = bs[l].map((b, j) => b - (lr * gb[l][j]) / N); }
    for (let j = 0; j < W; j++) wo[j] -= (lr * gwo[j]) / N; bo -= (lr * gbo) / N;
  }
  return { kind, depth, curve, gradNorms, final: curve[curve.length - 1] };
}
