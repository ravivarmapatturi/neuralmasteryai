/**
 * A small recurrent network (Elman RNN, 8 hidden units, tanh) on the agency's monthly listings (tsHouses.ts).
 * Input each month: listings (scaled) + month of year (sin, cos). Trained by backpropagation through time with
 * gradient clipping to predict next month; then forecasts the held-out year by feeding its own predictions back.
 * Training is deterministic and runs once, on demand (~1-2 s).
 */
import { SERIES, TEST, TRAIN_N } from './tsHouses';

const MU = 160, SD = 30, H = 8;
const xs = SERIES.map((v) => (v - MU) / SD);
const feat = (x: number, t: number) => [x, Math.sin((2 * Math.PI * (t + 1)) / 12), Math.cos((2 * Math.PI * (t + 1)) / 12)];
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
type Net = { Wx: number[][]; Wh: number[][]; bh: number[]; Wy: number[]; by: number };
const step = (n: Net, hp: number[], x: number[]) => n.Wh.map((row, i) => Math.tanh(row.reduce((s, w, j) => s + w * hp[j], 0) + n.Wx[i].reduce((s, w, k) => s + w * x[k], 0) + n.bh[i]));
const out = (n: Net, h: number[]) => h.reduce((s, v, i) => s + v * n.Wy[i], n.by);

let cache: ReturnType<typeof trainRnn> | null = null;
export const getRnn = () => (cache ??= trainRnn());
function trainRnn(epochs = 1300, lr = 0.02) {
  const r = rng(3), g = () => (r() - 0.5) * 0.6;
  const net: Net = { Wx: Array.from({ length: H }, () => [g(), g(), g()]), Wh: Array.from({ length: H }, () => Array.from({ length: H }, g)), bh: new Array(H).fill(0), Wy: Array.from({ length: H }, g), by: 0 };
  const T = TRAIN_N - 1, lossCurve: number[] = [];
  let gradBack: number[] = [];
  for (let ep = 0; ep <= epochs; ep++) {
    const hs = [new Array(H).fill(0)], ys: number[] = [];
    for (let t = 0; t < T; t++) { const h = step(net, hs[t], feat(xs[t], t)); hs.push(h); ys.push(out(net, h)); }
    const gWx = net.Wx.map((row) => row.map(() => 0)), gWh = net.Wh.map((row) => row.map(() => 0)), gbh = new Array(H).fill(0), gWy = new Array(H).fill(0);
    let gby = 0, dhn = new Array(H).fill(0), loss = 0;
    const lastOnly: number[] = []; let dLast = new Array(H).fill(0);
    for (let t = T - 1; t >= 0; t--) {
      const e = ys[t] - xs[t + 1], h = hs[t + 1], hp = hs[t], x = feat(xs[t], t);
      loss += e * e; gby += e; for (let i = 0; i < H; i++) gWy[i] += e * h[i];
      const dh = h.map((hv, i) => (e * net.Wy[i] + dhn[i]) * (1 - hv * hv));
      dh.forEach((d, i) => { gbh[i] += d; x.forEach((xv, k) => (gWx[i][k] += d * xv)); hp.forEach((pv, j) => (gWh[i][j] += d * pv)); });
      dhn = hp.map((_, j) => dh.reduce((s, d, i) => s + d * net.Wh[i][j], 0));
      // how much the LAST prediction's error reaches back to step t (for the vanishing-gradient view)
      if (ep === epochs) {
        const seed = t === T - 1 ? h.map((hv, i) => e * net.Wy[i] * (1 - hv * hv)) : dLast.map((d, i) => d * (1 - h[i] * h[i]));
        lastOnly.push(Math.sqrt(seed.reduce((s, v) => s + v * v, 0)));
        dLast = hp.map((_, j) => seed.reduce((s, d, i) => s + d * net.Wh[i][j], 0));
      }
    }
    lossCurve.push(loss / T);
    if (ep === epochs) gradBack = lastOnly;
    const all = [...gWx.flat(), ...gWh.flat(), ...gbh, ...gWy, gby], nrm = Math.sqrt(all.reduce((s, v) => s + v * v, 0)), c = nrm > 5 ? 5 / nrm : 1;
    net.Wx = net.Wx.map((row, i) => row.map((w, k) => w - (lr * c * gWx[i][k]) / T)); net.Wh = net.Wh.map((row, i) => row.map((w, j) => w - (lr * c * gWh[i][j]) / T));
    net.bh = net.bh.map((b, i) => b - (lr * c * gbh[i]) / T); net.Wy = net.Wy.map((w, i) => w - (lr * c * gWy[i]) / T); net.by -= (lr * c * gby) / T;
  }
  // unrolled hidden states over the training months, then a 12-month forecast feeding predictions back in
  const hs = [new Array(H).fill(0)], xf = [...xs], forecast: number[] = [];
  for (let t = 0; t < TRAIN_N + 11; t++) { const h = step(net, hs[t], feat(xf[t], t)); hs.push(h); if (t >= TRAIN_N - 1) { const y = out(net, h); forecast.push(y * SD + MU); xf[t + 1] = y; } }
  const mae = forecast.reduce((s, p, i) => s + Math.abs(p - TEST[i]), 0) / TEST.length;
  return { lossCurve, forecast, mae, hidden: hs.slice(1, TRAIN_N + 1), gradBack: gradBack.slice(0, 30) };
}
export const RNN_H = H;
