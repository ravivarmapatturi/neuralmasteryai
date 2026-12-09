/** Calculus/optimisation toy: optimisers on the ill-conditioned bowl f = ½(x² + 10y²), and Newton vs gradient descent in 1-D. */
export const msrBowl = (x: number, y: number) => 0.5 * (x * x + 10 * y * y);
const grad = (x: number, y: number): [number, number] => [x, 10 * y];
export type MsrOpt = 'gdSmall' | 'gdBig' | 'momentum' | 'adam';
export const MSR_OPT_NAME: Record<MsrOpt, string> = { gdSmall: 'GD η = 0.05', gdBig: 'GD η = 0.19', momentum: 'momentum', adam: 'Adam' };
export const MSR_START: [number, number] = [-4, 1.5];
export function msrRunOpt(o: MsrOpt, steps = 150) {
  let [x, y] = MSR_START, vx = 0, vy = 0, mx = 0, my = 0, sx = 0, sy = 0;
  const path: [number, number][] = [[x, y]];
  let reached = -1;
  for (let k = 1; k <= steps; k++) {
    const [gx, gy] = grad(x, y);
    if (o === 'gdSmall' || o === 'gdBig') { const lr = o === 'gdSmall' ? 0.05 : 0.19; x -= lr * gx; y -= lr * gy; }
    else if (o === 'momentum') { vx = 0.8 * vx + gx; vy = 0.8 * vy + gy; x -= 0.04 * vx; y -= 0.04 * vy; }
    else {
      const b1 = 0.9, b2 = 0.999, lr = 0.3;
      mx = b1 * mx + (1 - b1) * gx; my = b1 * my + (1 - b1) * gy; sx = b2 * sx + (1 - b2) * gx * gx; sy = b2 * sy + (1 - b2) * gy * gy;
      const c1 = 1 - b1 ** k, c2 = 1 - b2 ** k;
      x -= (lr * mx) / c1 / (Math.sqrt(sx / c2) + 1e-8); y -= (lr * my) / c1 / (Math.sqrt(sy / c2) + 1e-8);
    }
    path.push([x, y]);
    if (reached < 0 && msrBowl(x, y) < 1e-3) reached = k;
  }
  return { path, reached, final: msrBowl(x, y) };
}
export const MSR_OPTS: Record<MsrOpt, ReturnType<typeof msrRunOpt>> = {
  gdSmall: msrRunOpt('gdSmall'), gdBig: msrRunOpt('gdBig'), momentum: msrRunOpt('momentum'), adam: msrRunOpt('adam'),
};
/** 1-D: f(x) = e^x − 2x, minimum at ln 2 */
export const msrF1 = (x: number) => Math.exp(x) - 2 * x;
export const MSR_XSTAR = Math.log(2);
export const MSR_NEWTON = (() => {
  const nt: number[] = [2], gd: number[] = [2];
  for (let k = 0; k < 6; k++) {
    const x = nt[k]; nt.push(x - (Math.exp(x) - 2) / Math.exp(x));
    const z = gd[k]; gd.push(z - 0.25 * (Math.exp(z) - 2));
  }
  return { nt, gd, ntErr: nt.map((x) => Math.abs(x - MSR_XSTAR)), gdErr: gd.map((x) => Math.abs(x - MSR_XSTAR)) };
})();
