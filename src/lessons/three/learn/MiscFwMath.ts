/** Core frameworks toy: a 5-node scalar autograd graph for loss = (w·x + b − t)², and a 5-run learning-rate sweep. */

export type MiscNode = { id: string; label: string; val: number; grad: number; pos: [number, number]; from: string[] };
/** forward and reverse-mode backward through loss = (w*x + b - t)^2 */
export function miscAutograd(w = 0.5, b = 0.1, x = 2, t = 3) {
  const m = w * x, z = m + b, d = z - t, L = d * d;
  const dL = 1, dd = 2 * d * dL, dz = dd, dm = dz, db = dz, dw = dm * x, dx = dm * w;
  const nodes: MiscNode[] = [
    { id: 'w', label: 'w', val: w, grad: dw, pos: [-3.6, 1.0], from: [] },
    { id: 'x', label: 'x', val: x, grad: dx, pos: [-3.6, -0.6], from: [] },
    { id: 'm', label: 'w·x', val: m, grad: dm, pos: [-1.8, 0.2], from: ['w', 'x'] },
    { id: 'b', label: 'b', val: b, grad: db, pos: [-1.8, -1.4], from: [] },
    { id: 'z', label: '+ b', val: z, grad: dz, pos: [0, -0.4], from: ['m', 'b'] },
    { id: 'd', label: '− t', val: d, grad: dd, pos: [1.7, -0.4], from: ['z'] },
    { id: 'L', label: '( )²', val: L, grad: dL, pos: [3.4, -0.4], from: ['d'] },
  ];
  return { nodes, L, dw, db };
}
/** plain gradient descent loop on that single example; returns loss per step */
export function miscTrain(lr: number, steps = 25, w0 = 0.5, b0 = 0.1) {
  let w = w0, b = b0;
  const out: number[] = [];
  for (let s = 0; s <= steps; s++) {
    const g = miscAutograd(w, b);
    out.push(g.L);
    w -= lr * g.dw; b -= lr * g.db;
  }
  return out;
}
export const MISC_SWEEP = [0.01, 0.03, 0.08, 0.15, 0.21];
