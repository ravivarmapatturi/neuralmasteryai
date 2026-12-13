/**
 * Neural network fundamentals on the neighbourhood houses: is this house in the "new towers" area (the middle group)?
 * One neuron (logistic regression) cannot separate a middle group; a 2-3-1 network (tanh hidden, sigmoid output) can.
 * Full-batch gradient descent, seeded initial weights; snapshots kept for the animation.
 */
import { PTS, Z } from './clusterHouses';

export const Y = PTS.map((p) => (p.area === 2 ? 1 : 0));
const sig = (z: number) => 1 / (1 + Math.exp(-z));
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const N = Z.length;

/** one neuron: p = σ(w·x + b) */
export function trainNeuron(epochs = 2000, lr = 0.5) {
  let w = [0, 0], b = 0;
  for (let e = 0; e < epochs; e++) {
    let g0 = 0, g1 = 0, gb = 0;
    Z.forEach((z, i) => { const d = sig(w[0] * z[0] + w[1] * z[1] + b) - Y[i]; g0 += d * z[0]; g1 += d * z[1]; gb += d; });
    w = [w[0] - (lr * g0) / N, w[1] - (lr * g1) / N]; b -= (lr * gb) / N;
  }
  const p = (z: number[]) => sig(w[0] * z[0] + w[1] * z[1] + b);
  return { w, b, p, acc: Z.filter((z, i) => (p(z) >= 0.5 ? 1 : 0) === Y[i]).length / N };
}
export const NEURON = trainNeuron();
export const BASELINE = 1 - Y.reduce((a, b) => a + b, 0) / N; // always "not new towers"

/** network: 2 inputs → H tanh hidden units → 1 sigmoid output */
export const HIDDEN = 3;
export interface Net { W1: number[][]; b1: number[]; W2: number[]; b2: number }
export const forward = (n: Net, z: number[]) => { const h = n.W1.map((w, j) => Math.tanh(w[0] * z[0] + w[1] * z[1] + n.b1[j])); return { h, p: sig(h.reduce((s, v, j) => s + v * n.W2[j], n.b2)) }; };
export function trainNet(epochs = 3000, lr = 0.5, seed = 4) {
  const r = rng(seed), init = () => (r() - 0.5) * 2;
  const net: Net = { W1: Array.from({ length: HIDDEN }, () => [init(), init()]), b1: Array.from({ length: HIDDEN }, init), W2: Array.from({ length: HIDDEN }, init), b2: 0 };
  const snaps: { net: Net; loss: number; acc: number; epoch: number }[] = [];
  const clone = (n: Net): Net => ({ W1: n.W1.map((w) => [...w]), b1: [...n.b1], W2: [...n.W2], b2: n.b2 });
  for (let e = 0; e <= epochs; e++) {
    let loss = 0, ok = 0;
    const gW1 = net.W1.map(() => [0, 0]), gb1 = net.b1.map(() => 0), gW2 = net.W2.map(() => 0); let gb2 = 0;
    Z.forEach((z, i) => {
      const { h, p } = forward(net, z);
      loss -= Y[i] ? Math.log(p + 1e-12) : Math.log(1 - p + 1e-12); if ((p >= 0.5 ? 1 : 0) === Y[i]) ok++;
      const dOut = p - Y[i]; // backprop: output error
      gb2 += dOut;
      h.forEach((hj, j) => { gW2[j] += dOut * hj; const dH = dOut * net.W2[j] * (1 - hj * hj); gW1[j][0] += dH * z[0]; gW1[j][1] += dH * z[1]; gb1[j] += dH; });
    });
    if ([0, 50, 150, 400, 1000, 3000].includes(e)) snaps.push({ net: clone(net), loss: loss / N, acc: ok / N, epoch: e });
    net.W1 = net.W1.map((w, j) => [w[0] - (lr * gW1[j][0]) / N, w[1] - (lr * gW1[j][1]) / N]); net.b1 = net.b1.map((b, j) => b - (lr * gb1[j]) / N);
    net.W2 = net.W2.map((w, j) => w - (lr * gW2[j]) / N); net.b2 -= (lr * gb2) / N;
  }
  return snaps;
}
export const SNAPS = trainNet();
export const FINAL = SNAPS[SNAPS.length - 1];
