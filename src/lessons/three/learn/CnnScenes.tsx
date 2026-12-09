/**
 * CNNs computed: a Sobel kernel sliding over a 6x6 image (padding 1), equivariance checked by shifting the input,
 * receptive-field growth through stacked 3x3 layers, and the parameter / cost arithmetic.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Label, Matrix, type Vec3 } from '../mech';

export type Img = number[][];
export const SOBEL_X = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]];
/** single-channel cross-correlation with zero padding */
export function conv2d(x: Img, k: number[][], pad = 1, stride = 1): Img {
  const n = x.length, K = k.length, out = Math.floor((n + 2 * pad - K) / stride) + 1;
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= n || j >= n ? 0 : x[i][j]);
  return Array.from({ length: out }, (_, i) => Array.from({ length: out }, (_, j) => {
    let s = 0; for (let u = 0; u < K; u++) for (let v = 0; v < K; v++) s += k[u][v] * at(i * stride + u - pad, j * stride + v - pad); return s;
  }));
}
export const EDGE: Img = Array.from({ length: 6 }, () => Array.from({ length: 6 }, (_, j) => (j >= 3 ? 1 : 0)));
export const EDGE_SHIFT: Img = Array.from({ length: 6 }, () => Array.from({ length: 6 }, (_, j) => (j >= 4 ? 1 : 0)));
export const Y_EDGE = conv2d(EDGE, SOBEL_X);
export const Y_SHIFT = conv2d(EDGE_SHIFT, SOBEL_X);
/** equivariance: conv(shift(x)) equals shift(conv(x)) away from the border column */
export const EQUIV_MAXDIFF = Math.max(...Y_EDGE.flatMap((row, i) => row.slice(0, 4).map((v, j) => Math.abs(v - Y_SHIFT[i][j + 1]))));

/* ---------- 1. sliding the kernel ---------- */
function ConvScene({ shifted }: { shifted: boolean }) {
  const t = useSceneTime();
  const X = shifted ? EDGE_SHIFT : EDGE, Y = shifted ? Y_SHIFT : Y_EDGE;
  const k = Math.min(35, Math.floor(seg(t, 0.4, 6) * 36));
  const ci = Math.floor(k / 6), cj = k % 6;
  const cell = 0.46;
  const xo = -2.75, yo = 0.0;
  const winCenter: Vec3 = [xo + (cj - 2.5) * cell, yo + (2.5 - ci) * cell, 0.12];
  const h = cell * 1.5;
  const box: Vec3[] = [[-h, -h, 0], [h, -h, 0], [h, h, 0], [-h, h, 0], [-h, -h, 0]].map(([a, b]) => [winCenter[0] + a, winCenter[1] + b, 0.12] as Vec3);
  return (
    <group>
      <Matrix data={X} x={xo} y={yo} cell={cell} heat title={shifted ? 'image shifted 1 px right' : 'image: dark | bright'} fmt={(v) => v.toFixed(0)} />
      <Line points={box} color="#f59e0b" lineWidth={4} />
      <Matrix data={SOBEL_X} x={0.25} y={1.35} cell={0.36} title="Sobel-x kernel" fmt={(v) => v.toFixed(0)} />
      <Matrix data={Y.map((row, i) => row.map((v, j) => (i * 6 + j <= k ? v : NaN)))} x={2.85} y={yo} cell={cell} heat highlight={{ r: ci, c: cj }} title="feature map" fmt={(v) => v.toFixed(0)} />
      <Label position={[0.25, -0.6, 0]} size={0.15} color="#b45309">{`out[${ci}][${cj}] = ${Y[ci][cj]}`}</Label>
      <Label position={[0, -2.1, 0]} size={0.14} color="#475569">{shifted ? `the response moves 1 column right with the edge (max difference ${EQUIV_MAXDIFF})` : 'zero over flat regions, large where dark turns bright; the same 9 weights everywhere'}</Label>
    </group>
  );
}
export function ConvMovie() {
  const [s, setS] = useState(false);
  return (
    <Movie3D key={String(s)} duration={6.5} camera={[0, 0.2, 9.6]} caption={() => 'One 3×3 kernel slides over the image (padding 1): each output is a weighted sum of a 3×3 window'}
      controls={<div className="lsn-pills" role="group" aria-label="Input">{[false, true].map((v) => <button key={String(v)} type="button" aria-pressed={s === v} onClick={() => setS(v)}>{v ? 'shifted input' : 'original'}</button>)}</div>}>
      <ConvScene shifted={s} />
    </Movie3D>
  );
}

/* ---------- 2. receptive field ---------- */
/** 1-D receptive field of one top unit after each layer; strides per layer (kernel 3). */
export function receptive(strides: number[], k = 3) {
  let r = 1, jump = 1;
  const out: number[] = [];
  for (const s of strides) { r += (k - 1) * jump; jump *= s; out.push(r); }
  return out;
}
export const RF_PLAIN = receptive([1, 1, 1, 1]);
export const RF_STRIDE = receptive([2, 1, 1, 1]);
function RfScene({ strided }: { strided: boolean }) {
  const t = useSceneTime();
  const strides = strided ? [2, 1, 1, 1] : [1, 1, 1, 1];
  const rf = receptive(strides);
  const N = 21, dx = 0.4;
  // which input positions feed the centre unit of the top layer: walk down the layers
  const layers: number[][] = [];
  let pos = [0];
  for (let l = strides.length - 1; l >= 0; l--) {
    layers.unshift(pos);
    const s = strides[l];
    pos = Array.from(new Set(pos.flatMap((p) => [p * s - 1, p * s, p * s + 1])));
  }
  layers.unshift(pos);
  const scale = (l: number) => strides.slice(0, l).reduce((a, b) => a * b, 1);
  const shown = Math.floor(seg(t, 0.3, 3.5) * 5.99);
  return (
    <group>
      {layers.map((ps, l) => {
        const y = -1.7 + l * 0.85, sc = scale(l), on = 4 - l <= shown;
        return (
          <group key={`L${l}`}>
            {Array.from({ length: N }, (_, i) => i - 10).filter((i) => Math.abs(i * sc) <= 10).map((i) => {
              const hit = on && ps.includes(i);
              return <mesh key={`n${l}-${i}`} position={[i * sc * dx, y, 0]}><sphereGeometry args={[hit ? 0.12 : 0.07, 14, 14]} /><meshStandardMaterial color={hit ? (l === 0 ? '#dc2626' : '#f59e0b') : '#cbd5e1'} /></mesh>;
            })}
            <Label position={[-4.55, y, 0]} size={0.13} color="#475569" anchorX="left">{l === 0 ? 'input' : `layer ${l}`}</Label>
            {l > 0 && on && <Label position={[4.55, y, 0]} size={0.13} color="#b45309" anchorX="right">{`sees ${rf[l - 1]} px`}</Label>}
          </group>
        );
      })}
      <Label position={[0, 2.25, 0]} size={0.15} color="#334155">{strided ? `stride 2 in layer 1: 4 layers see ${rf[3]} pixels` : `r = 1 + L(k − 1): 4 layers of 3×3 see ${rf[3]} pixels`}</Label>
    </group>
  );
}
export function RfMovie() {
  const [s, setS] = useState(false);
  return (
    <Movie3D key={String(s)} duration={4} camera={[0, 0.2, 9.6]} caption={() => 'Trace one top unit back to the input: every 3×3 layer widens what it can see'}
      controls={<div className="lsn-pills" role="group" aria-label="Stride">{[false, true].map((v) => <button key={String(v)} type="button" aria-pressed={s === v} onClick={() => setS(v)}>{v ? 'stride 2 first' : 'all stride 1'}</button>)}</div>}>
      <RfScene strided={s} />
    </Movie3D>
  );
}

/* ---------- 3. parameters and cost ---------- */
export const DENSE = 224 * 224 * 3 * (224 * 224 * 64);
export const CONV = 3 * 3 * 3 * 64 + 64;
export const sepRatio = (k: number, cout: number) => 1 / cout + 1 / (k * k);
export const STD_256 = 3 * 3 * 128 * 256, SEP_256 = 3 * 3 * 128 + 128 * 256;
function CostScene({ which }: { which: 'dense' | 'sep' }) {
  const t = useSceneTime();
  const vals = which === 'dense' ? [Math.log10(DENSE), Math.log10(CONV)] : [STD_256, SEP_256];
  const labels = which === 'dense' ? ['fully connected', '3×3 conv, 64 filters'] : ['standard 3×3', 'depthwise + 1×1'];
  const fmt = which === 'dense' ? (_: number, i: number) => (i === 0 ? DENSE : CONV).toLocaleString('en-US') : (v: number) => v.toLocaleString('en-US');
  return (
    <group>
      <Bars values={vals} labels={labels} x={0} y={-1.5} width={1.3} gap={1.6} maxH={3} colors={['#94a3b8', '#2563eb']} grow={seg(t, 0.2, 1.6)} fmt={fmt} />
      <Label position={[0, 2.15, 0]} size={0.16} color="#334155">{which === 'dense' ? '224×224×3 image → 224×224×64 output: weights (bar height is log10)' : `128 → 256 channels, cost per position: ratio ${(SEP_256 / STD_256).toFixed(3)} = 1/256 + 1/9`}</Label>
    </group>
  );
}
export function CostMovie() {
  const [w, setW] = useState<'dense' | 'sep'>('dense');
  return (
    <Movie3D key={w} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Weight sharing and local windows make convolutions tiny; separable convolutions make them cheap'}
      controls={<div className="lsn-pills" role="group" aria-label="Comparison">{(['dense', 'sep'] as const).map((v) => <button key={v} type="button" aria-pressed={w === v} onClick={() => setW(v)}>{v === 'dense' ? 'dense vs conv' : 'separable'}</button>)}</div>}>
      <CostScene which={w} />
    </Movie3D>
  );
}
