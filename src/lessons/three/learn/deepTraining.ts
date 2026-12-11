/**
 * Running example for "training a deep neural network end to end": the two-moons dataset (120 points, 2 classes
 * that no straight line can separate) and a small MLP 2 → 8 → 8 → 1 (tanh hidden layers, sigmoid output) trained
 * with mini-batch gradient descent and backpropagation, all computed here. We record per-epoch train/validation
 * loss and snapshots of the decision region so the lesson can replay real training.
 */
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export interface Pt { x: number; y: number; label: 0 | 1 }
export const POINTS: Pt[] = (() => {
  const r = rng(11), out: Pt[] = [];
  for (let i = 0; i < 120; i++) {
    const c = (i % 2) as 0 | 1;
    const a = Math.PI * r();
    const nx = (r() - 0.5) * 0.35, ny = (r() - 0.5) * 0.35;
    out.push(c === 0 ? { x: Math.cos(a) + nx, y: Math.sin(a) + ny, label: 0 } : { x: 1 - Math.cos(a) + nx, y: 0.5 - Math.sin(a) + ny, label: 1 });
  }
  return out;
})();
export const TRAIN = POINTS.map((_, i) => i).filter((i) => i % 5 !== 0); // 96 points
export const VAL = POINTS.map((_, i) => i).filter((i) => i % 5 === 0); // 24 points
export const BATCH = 16;
export const SIZES = [2, 8, 8, 1];

type Net = { W: number[][][]; b: number[][] };
function init(): Net {
  const r = rng(3), W: number[][][] = [], b: number[][] = [];
  for (let l = 0; l < SIZES.length - 1; l++) {
    const fan = SIZES[l], sc = Math.sqrt(1 / fan);
    W.push(Array.from({ length: SIZES[l + 1] }, () => Array.from({ length: fan }, () => (r() * 2 - 1) * sc * 1.7)));
    b.push(Array(SIZES[l + 1]).fill(0));
  }
  return { W, b };
}
const sig = (z: number) => 1 / (1 + Math.exp(-z));
/** forward pass: returns the activations of every layer (input first, output last) */
export function forward(net: Net, x: number[]) {
  const acts: number[][] = [x];
  for (let l = 0; l < net.W.length; l++) {
    const prev = acts[l];
    const z = net.W[l].map((row, j) => row.reduce((s, w, k) => s + w * prev[k], net.b[l][j]));
    acts.push(l === net.W.length - 1 ? z.map(sig) : z.map(Math.tanh));
  }
  return acts;
}
const bce = (p: number, y: number) => -(y * Math.log(p + 1e-9) + (1 - y) * Math.log(1 - p + 1e-9));
const norm = (p: Pt) => [(p.x - 0.5) / 0.9, (p.y - 0.25) / 0.6];

/** one mini-batch step of backprop + SGD with momentum; returns mean batch loss and the gradient norm per layer */
function step(net: Net, vel: Net, ids: number[], lr: number) {
  const gW = net.W.map((L) => L.map((row) => row.map(() => 0))), gb = net.b.map((L) => L.map(() => 0));
  let loss = 0;
  for (const i of ids) {
    const p = POINTS[i], acts = forward(net, norm(p));
    const out = acts[acts.length - 1][0];
    loss += bce(out, p.label);
    let delta = [out - p.label]; // dL/dz at the sigmoid output with cross-entropy
    for (let l = net.W.length - 1; l >= 0; l--) {
      const prev = acts[l];
      delta.forEach((d, j) => { gb[l][j] += d; prev.forEach((a, k) => { gW[l][j][k] += d * a; }); });
      if (l > 0) delta = prev.map((a, k) => net.W[l].reduce((s, row, j) => s + row[k] * delta[j], 0) * (1 - a * a));
    }
  }
  const n = ids.length, mom = 0.9;
  const gnorm = gW.map((L) => Math.sqrt(L.flat().reduce((s, g) => s + (g / n) ** 2, 0)));
  net.W.forEach((L, l) => L.forEach((row, j) => row.forEach((_, k) => { vel.W[l][j][k] = mom * vel.W[l][j][k] - lr * gW[l][j][k] / n; net.W[l][j][k] += vel.W[l][j][k]; })));
  net.b.forEach((L, l) => L.forEach((_, j) => { vel.b[l][j] = mom * vel.b[l][j] - lr * gb[l][j] / n; net.b[l][j] += vel.b[l][j]; }));
  return { loss: loss / n, gnorm };
}
const evalLoss = (net: Net, ids: number[]) => ids.reduce((s, i) => s + bce(forward(net, norm(POINTS[i])).at(-1)![0], POINTS[i].label), 0) / ids.length;
export const acc = (net: Net, ids: number[]) => ids.filter((i) => (forward(net, norm(POINTS[i])).at(-1)![0] >= 0.5 ? 1 : 0) === POINTS[i].label).length / ids.length;
export const prob = (net: Net, x: number, y: number) => forward(net, norm({ x, y, label: 0 })).at(-1)![0];

export const EPOCHS = 60;
export const SNAP_AT = [0, 2, 8, 20, 59];
export const RUN = (() => {
  const net = init();
  const vel: Net = { W: net.W.map((L) => L.map((row) => row.map(() => 0))), b: net.b.map((L) => L.map(() => 0)) };
  const clone = (): Net => ({ W: net.W.map((L) => L.map((row) => [...row])), b: net.b.map((L) => [...L]) });
  const r = rng(5);
  const hist: { train: number; val: number; trainAcc: number; valAcc: number }[] = [];
  const snaps: Net[] = [];
  let firstStep: { loss: number; gnorm: number[] } | null = null;
  const initial = clone();
  for (let e = 0; e < EPOCHS; e++) {
    const order = [...TRAIN].sort(() => r() - 0.5);
    for (let s = 0; s < order.length; s += BATCH) {
      const res = step(net, vel, order.slice(s, s + BATCH), 0.15);
      if (!firstStep) firstStep = res;
    }
    hist.push({ train: evalLoss(net, TRAIN), val: evalLoss(net, VAL), trainAcc: acc(net, TRAIN), valAcc: acc(net, VAL) });
    if (SNAP_AT.includes(e)) snaps.push(clone());
  }
  return { hist, snaps, initial, final: clone(), firstStep: firstStep! };
})();
export const STEPS_PER_EPOCH = Math.ceil(TRAIN.length / BATCH);
export const FLOW = ['Data', 'Mini-batches', 'Forward pass', 'Loss', 'Backward pass', 'Optimizer step', 'Epochs', 'Evaluate'];
