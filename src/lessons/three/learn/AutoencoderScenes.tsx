/**
 * Autoencoders trained for real in the browser: 2-D points on a curved arc squeezed through a 1-number code.
 * PCA (linear, closed form) vs a 2-16-1-16-2 tanh autoencoder trained with Adam; reconstruction error as an
 * anomaly score; and the VAE reparameterization + closed-form KL.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Label, Plot2D, Scatter, fp, gaussFn, rng, type Frame, type Vec3 } from '../mech';

type P = [number, number];
const g0 = gaussFn(rng(31));
/** 160 training points on the arc y = 0.6 x^2 - 1, x in [-1.6, 1.6], plus small noise. */
export const DATA: P[] = Array.from({ length: 160 }, (_, i) => { const x = -1.6 + (3.2 * i) / 159; return [x + 0.03 * g0(), 0.6 * x * x - 1 + 0.03 * g0()]; });
const TEST: P[] = Array.from({ length: 40 }, () => { const x = -1.6 + 3.2 * ((g0() * 0.3 + 0.5 + 10) % 1); return [x + 0.03 * g0(), 0.6 * x * x - 1 + 0.03 * g0()]; });
const mse = (a: P[], b: P[]) => a.reduce((s, p, i) => s + (p[0] - b[i][0]) ** 2 + (p[1] - b[i][1]) ** 2, 0) / (2 * a.length);

/* ---------- PCA with one component ---------- */
export const PCA = (() => {
  const m: P = [DATA.reduce((s, p) => s + p[0], 0) / DATA.length, DATA.reduce((s, p) => s + p[1], 0) / DATA.length];
  let sxx = 0, sxy = 0, syy = 0;
  for (const [x, y] of DATA) { const a = x - m[0], b = y - m[1]; sxx += a * a; sxy += a * b; syy += b * b; }
  const th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  const d: P = [Math.cos(th), Math.sin(th)];
  const rec = (p: P): P => { const c = (p[0] - m[0]) * d[0] + (p[1] - m[1]) * d[1]; return [m[0] + c * d[0], m[1] + c * d[1]]; };
  return { m, d, rec };
})();

/* ---------- a tiny autoencoder, trained with Adam ---------- */
const H = 16;
type Net = { W1: number[][]; b1: number[]; W2: number[]; b2: number; W3: number[]; b3: number[]; W4: number[][]; b4: number[] };
function forward(n: Net, p: P) {
  const h1 = n.b1.map((b, i) => Math.tanh(b + n.W1[i][0] * p[0] + n.W1[i][1] * p[1]));
  const z = n.b2 + h1.reduce((s, h, i) => s + n.W2[i] * h, 0);
  const h2 = n.b3.map((b, i) => Math.tanh(b + n.W3[i] * z));
  const out: P = [0, 1].map((k) => n.b4[k] + h2.reduce((s, h, i) => s + n.W4[k][i] * h, 0)) as P;
  return { h1, z, h2, out };
}
export function trainAE(steps = 2500) {
  const r = gaussFn(rng(77));
  const n: Net = {
    W1: Array.from({ length: H }, () => [r() * 0.7, r() * 0.7]), b1: Array.from({ length: H }, () => 0),
    W2: Array.from({ length: H }, () => r() / Math.sqrt(H)), b2: 0,
    W3: Array.from({ length: H }, () => r()), b3: Array.from({ length: H }, () => 0),
    W4: [0, 1].map(() => Array.from({ length: H }, () => r() / Math.sqrt(H))), b4: [0, 0],
  };
  const flat = () => [...n.W1.flat(), ...n.b1, ...n.W2, n.b2, ...n.W3, ...n.b3, ...n.W4.flat(), ...n.b4];
  const set = (v: number[]) => {
    let k = 0;
    n.W1 = n.W1.map((row) => row.map(() => v[k++])); n.b1 = n.b1.map(() => v[k++]); n.W2 = n.W2.map(() => v[k++]); n.b2 = v[k++];
    n.W3 = n.W3.map(() => v[k++]); n.b3 = n.b3.map(() => v[k++]); n.W4 = n.W4.map((row) => row.map(() => v[k++])); n.b4 = n.b4.map(() => v[k++]);
  };
  const P0 = flat().length;
  let m = new Array(P0).fill(0), v = new Array(P0).fill(0);
  const hist: number[] = [];
  for (let t = 1; t <= steps; t++) {
    const gW1 = n.W1.map(() => [0, 0]), gb1 = new Array(H).fill(0), gW2 = new Array(H).fill(0), gW3 = new Array(H).fill(0), gb3 = new Array(H).fill(0), gW4 = [new Array(H).fill(0), new Array(H).fill(0)], gb4 = [0, 0];
    let gb2 = 0, L = 0;
    for (const p of DATA) {
      const f = forward(n, p);
      const e = [f.out[0] - p[0], f.out[1] - p[1]];
      L += (e[0] ** 2 + e[1] ** 2) / 2;
      const s = 1 / DATA.length;
      for (let k = 0; k < 2; k++) { gb4[k] += e[k] * s; for (let i = 0; i < H; i++) gW4[k][i] += e[k] * f.h2[i] * s; }
      let dz = 0;
      for (let i = 0; i < H; i++) { const d = (e[0] * n.W4[0][i] + e[1] * n.W4[1][i]) * (1 - f.h2[i] ** 2) * s; gb3[i] += d; gW3[i] += d * f.z; dz += d * n.W3[i]; }
      gb2 += dz;
      for (let i = 0; i < H; i++) { gW2[i] += dz * f.h1[i]; const d = dz * n.W2[i] * (1 - f.h1[i] ** 2); gb1[i] += d; gW1[i][0] += d * p[0]; gW1[i][1] += d * p[1]; }
    }
    hist.push(L / DATA.length);
    const g = [...gW1.flat(), ...gb1, ...gW2, gb2, ...gW3, ...gb3, ...gW4.flat(), ...gb4];
    const w = flat();
    m = m.map((mi, i) => 0.9 * mi + 0.1 * g[i]); v = v.map((vi, i) => 0.999 * vi + 0.001 * g[i] ** 2);
    set(w.map((wi, i) => wi - (0.01 * (m[i] / (1 - 0.9 ** t))) / (Math.sqrt(v[i] / (1 - 0.999 ** t)) + 1e-8)));
  }
  return { rec: (p: P) => forward(n, p).out, code: (p: P) => forward(n, p).z, hist };
}
export const AE = trainAE();
export const PCA_TEST_MSE = mse(TEST, TEST.map(PCA.rec));
export const AE_TEST_MSE = mse(TEST, TEST.map(AE.rec));

/* ---------- 1. PCA vs autoencoder reconstructions ---------- */
const FA: Frame = { ox: -2.7, oy: -1.05, sx: 1.65, sy: 1.55, xMin: -1.8, xMax: 1.8, yMin: -1.4, yMax: 1.2 };
function ReconScene({ which }: { which: 'pca' | 'ae' }) {
  const t = useSceneTime();
  const rec = which === 'pca' ? PCA.rec : AE.rec;
  const R = DATA.map(rec);
  const a = seg(t, 0.8, 2.4);
  const sub = DATA.filter((_, i) => i % 4 === 0);
  const curve: Vec3[] = Array.from({ length: 81 }, (_, i) => { const s = -2.2 + (4.4 * i) / 80; return fp(FA, ...(which === 'pca' ? [PCA.m[0] + s * PCA.d[0], PCA.m[1] + s * PCA.d[1]] as P : AE.rec([s * 0.8, 0.6 * (s * 0.8) ** 2 - 1])), 0.02); });
  return (
    <group>
      <Plot2D f={FA} grow={seg(t, 0, 0.4)} xTicks={[-1, 0, 1]} yTicks={[-1, 0, 1]} grid={false} />
      <Scatter f={FA} pts={DATA} colors="#94a3b8" size={0.05} show={seg(t, 0.1, 0.8)} />
      {sub.map((p, i) => { const r = rec(p); return <Line key={`r${i}`} points={[fp(FA, p[0], p[1], 0.04), fp(FA, p[0] + (r[0] - p[0]) * a, p[1] + (r[1] - p[1]) * a, 0.04)]} color="#f59e0b" lineWidth={1.5} />; })}
      <Scatter f={FA} pts={R.map((r, i) => [DATA[i][0] + (r[0] - DATA[i][0]) * a, DATA[i][1] + (r[1] - DATA[i][1]) * a] as P)} colors={which === 'pca' ? '#2563eb' : '#dc2626'} size={0.045} show={a} />
      {t > 2.4 && which === 'pca' && <Line points={curve.filter((_, i) => i > 8 && i < 72)} color="#2563eb" lineWidth={2} />}
      <Label position={[2.9, 1.8, 0]} size={0.16} color={which === 'pca' ? '#2563eb' : '#dc2626'}>{which === 'pca' ? 'PCA: code = position along a line' : 'autoencoder: code = position along the arc'}</Label>
      <Label position={[2.9, 1.45, 0]} size={0.14} color="#334155">{`held-out MSE ${(which === 'pca' ? PCA_TEST_MSE : AE_TEST_MSE).toFixed(4)}`}</Label>
      <Label position={[2.9, 1.15, 0]} size={0.13} color="#475569">2 numbers in → 1 number → 2 numbers out</Label>
    </group>
  );
}
export function ReconMovie() {
  const [w, setW] = useState<'pca' | 'ae'>('pca');
  return (
    <Movie3D key={w} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'Grey: data on a curved arc. Orange lines: each point moved to its reconstruction from a 1-number code'}
      controls={<div className="lsn-pills" role="group" aria-label="Model">{(['pca', 'ae'] as const).map((v) => <button key={v} type="button" aria-pressed={w === v} onClick={() => setW(v)}>{v === 'pca' ? 'PCA (linear)' : 'autoencoder (trained)'}</button>)}</div>}>
      <ReconScene which={w} />
    </Movie3D>
  );
}

/* ---------- 2. anomaly detection ---------- */
const ru = rng(55);
export const NOISE: P[] = Array.from({ length: 40 }, () => [ru() * 3.2 - 1.6, ru() * 2.4 - 1.2]);
const err = (p: P) => { const r = AE.rec(p); return ((r[0] - p[0]) ** 2 + (r[1] - p[1]) ** 2) / 2; };
export const ANOM = { normal: TEST.reduce((s, p) => s + err(p), 0) / TEST.length, noise: NOISE.reduce((s, p) => s + err(p), 0) / NOISE.length };
function AnomScene() {
  const t = useSceneTime();
  return (
    <group>
      <Plot2D f={{ ...FA, ox: -3.6 }} grow={seg(t, 0, 0.4)} xTicks={[]} yTicks={[]} grid={false} />
      <Scatter f={{ ...FA, ox: -3.6 }} pts={TEST} colors="#16a34a" size={0.06} show={seg(t, 0.2, 1)} />
      <Scatter f={{ ...FA, ox: -3.6 }} pts={NOISE} colors="#dc2626" size={0.06} show={seg(t, 0.6, 1.4)} />
      <Bars values={[ANOM.normal, ANOM.noise]} labels={['new arc points', 'random points']} x={2.9} y={-1.5} width={0.9} gap={0.6} maxH={3} colors={['#16a34a', '#dc2626']} grow={seg(t, 1.2, 2.4)} fmt={(v) => v.toFixed(4)} />
      <Label position={[2.9, 2.1, 0]} size={0.15} color="#334155">{`mean reconstruction error: ${(ANOM.noise / ANOM.normal).toFixed(0)}× larger off the arc`}</Label>
    </group>
  );
}
export function AnomMovie() {
  return (
    <Movie3D duration={2.8} camera={[0, 0.2, 9.6]} caption={() => 'Trained only on the arc, the autoencoder can only rebuild things that look like the arc'}>
      <AnomScene />
    </Movie3D>
  );
}

/* ---------- 3. VAE: reparameterization and KL ---------- */
export const klGauss = (mu: number, sigma: number) => 0.5 * (mu * mu + sigma * sigma - 1 - Math.log(sigma * sigma));
export const VAE_CASES = [{ mu: 3, sigma: 0.1 }, { mu: 1, sigma: 0.5 }, { mu: 0, sigma: 1 }];
const eps = (() => { const g = gaussFn(rng(12)); return Array.from({ length: 60 }, () => g()); })();
function VaeScene({ c }: { c: number }) {
  const t = useSceneTime();
  const { mu, sigma } = VAE_CASES[c];
  const F: Frame = { ox: -4.2, oy: -1.6, sx: 1.0, sy: 1.0, xMin: -4, xMax: 4.2, yMin: 0, yMax: 1.6 };
  const prior = (x: number) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI) * 2;
  const q = (x: number) => Math.min(1.6, Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma)) / (sigma * Math.sqrt(2 * Math.PI)) * 0.8);
  const shown = Math.floor(seg(t, 0.6, 2.6) * eps.length);
  return (
    <group>
      <Plot2D f={F} grow={seg(t, 0, 0.4)} xTicks={[-4, -2, 0, 2, 4]} yTicks={[]} grid={false} xLabel="code z (one dimension)" />
      <Line points={Array.from({ length: 121 }, (_, i) => fp(F, -4 + i * 0.07, prior(-4 + i * 0.07), 0.02))} color="#94a3b8" lineWidth={2} dashed dashSize={0.1} gapSize={0.06} />
      <Line points={Array.from({ length: 241 }, (_, i) => fp(F, -4 + i * 0.035, q(-4 + i * 0.035), 0.03))} color="#7c3aed" lineWidth={3.5} />
      <Scatter f={F} pts={eps.slice(0, shown).map((e) => [mu + sigma * e, 0.06] as P)} colors="#f59e0b" size={0.05} />
      <Label position={[-4.1, 2.15, 0]} size={0.15} color="#7c3aed" anchorX="left">{`encoder output q(z|x): μ = ${mu}, σ = ${sigma}`}</Label>
      <Label position={[-4.1, 1.83, 0]} size={0.14} color="#334155" anchorX="left">{`z = μ + σ·ε, ε ~ N(0, 1): orange dots are ${eps.length} real draws`}</Label>
      <Label position={[4.4, 2.15, 0]} size={0.16} color="#b45309" anchorX="right">{`KL to N(0, 1) = ${klGauss(mu, sigma).toFixed(3)}`}</Label>
      <Label position={[4.4, 1.83, 0]} size={0.13} color="#475569" anchorX="right">dashed grey: the prior N(0, 1)</Label>
    </group>
  );
}
export function VaeMovie() {
  const [c, setC] = useState(0);
  return (
    <Movie3D key={c} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'The KL term pulls every code distribution towards N(0, 1), so random draws from the prior decode to something real'}
      controls={<div className="lsn-pills" role="group" aria-label="Encoder output">{VAE_CASES.map((v, i) => <button key={`c${i}`} type="button" aria-pressed={c === i} onClick={() => setC(i)}>{`μ=${v.mu}, σ=${v.sigma}`}</button>)}</div>}>
      <VaeScene c={c} />
    </Movie3D>
  );
}
