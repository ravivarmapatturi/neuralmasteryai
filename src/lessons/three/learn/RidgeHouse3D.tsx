/**
 * Ridge regression on the houses (ridgeHouses.ts): two features that move together, the cloud of weights from 200
 * bootstrap refits shrinking as λ grows, the shrinkage path, and honest validation errors.
 */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard, ISO } from '../iso';
import { Dots, Frame, Pills, type Box } from './ml1Plot';
import { TRAIN } from './housePrices';
import { BOOT, CORR, FITS, LAMBDAS, PATH } from './ridgeHouses';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);

function CorrScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.3, 1.5));
  const B: Box = { x0: -4.4, y0: -1.7, w: 5.6, h: 3.6, xr: [40, 200], yr: [0, 6] };
  return (
    <group>
      <Frame b={B} title="the two features of the 9 training houses" xl="size (m²)" yl="bedrooms" />
      <Dots b={B} pts={TRAIN.map((h) => ({ x: h.size, y: h.beds }))} r={0.1} colorOf={() => ISO.blue.edge} scaleOf={() => a} />
      <DataCard position={[3.6, 0.7, 0]} title="they move together" tone="amber"
        rows={['bigger house → more bedrooms', `correlation = ${f2(CORR)}`, '(1 = always in step)', 'the model cannot tell', 'which one deserves the credit']} />
    </group>
  );
}

/* the weight plane: x = weight on size, y = weight on bedrooms (₹ lakh per 1 standard deviation) */
const W: Box = { x0: -4.4, y0: -1.8, w: 5.4, h: 3.8, xr: [-15, 45], yr: [-30, 30] };
const wx = (v: number) => W.x0 + ((v - W.xr[0]) / (W.xr[1] - W.xr[0])) * W.w;
const wy = (v: number) => W.y0 + ((Math.max(W.yr[0], Math.min(W.yr[1], v)) - W.yr[0]) / (W.yr[1] - W.yr[0])) * W.h;
function Axes() {
  return (
    <group>
      <Frame b={W} title="each dot = the weights from one refit on resampled houses" />
      <Line points={[[wx(0), W.y0, 0.01], [wx(0), W.y0 + W.h, 0.01]]} color="#94a3b8" lineWidth={1} />
      <Line points={[[W.x0, wy(0), 0.01], [W.x0 + W.w, wy(0), 0.01]]} color="#94a3b8" lineWidth={1} />
      <Label position={[W.x0 + W.w / 2, W.y0 - 0.25, 0]} size={0.12} color="#475569">weight on size →</Label>
      <Label position={[W.x0 - 0.15, W.y0 + W.h / 2, 0]} size={0.12} color="#475569" anchorX="right">weight on bedrooms</Label>
      <Label position={[wx(0) + 0.05, wy(-27), 0.02]} size={0.11} color="#dc2626" anchorX="left">below 0: "more bedrooms = cheaper"</Label>
    </group>
  );
}
function CloudScene({ lam }: { lam: number }) {
  const t = useSceneTime();
  const B = BOOT.find((b) => b.lam === lam)!;
  const n = Math.floor(seg(t, 0.2, 2.4) * B.ws.length);
  return (
    <group>
      <Axes />
      {B.ws.slice(0, n).map((w, i) => (
        <mesh key={i} position={[wx(Math.max(W.xr[0], Math.min(W.xr[1], w[0]))), wy(w[1]), 0.05]}><circleGeometry args={[0.045, 10]} /><meshBasicMaterial color={w[1] < 0 ? '#dc2626' : '#2563eb'} transparent opacity={0.7} /></mesh>
      ))}
      <DataCard position={[3.7, 0.7, 0]} title={lam === 0 ? 'no penalty (λ = 0)' : `ridge, λ = ${lam}`} tone={lam === 0 ? 'rose' : 'teal'}
        rows={[`size weight jumps ± ${f1(B.sdSize)}`, `bedroom weight jumps ± ${f1(B.sdBeds)}`, `negative bedroom weight:`, `${B.negBeds} of ${B.ws.length} refits`, lam === 0 ? 'the weights cannot be trusted' : 'stable, sensible weights']} />
    </group>
  );
}
function PathScene() {
  const t = useSceneTime();
  const k = Math.min(PATH.length - 1, Math.floor(seg(t, 0.3, 4.0) * PATH.length));
  const P: Box = { ...W, xr: [-2, 18], yr: [-2, 10] };
  const px = (v: number) => P.x0 + ((v - P.xr[0]) / (P.xr[1] - P.xr[0])) * P.w, py = (v: number) => P.y0 + ((v - P.yr[0]) / (P.yr[1] - P.yr[0])) * P.h;
  const cur = PATH[k];
  return (
    <group>
      <Frame b={P} title="the weights as λ grows from 0 to 100" />
      <Label position={[P.x0 + P.w / 2, P.y0 - 0.25, 0]} size={0.12} color="#475569">weight on size →</Label>
      <Label position={[P.x0 - 0.15, P.y0 + P.h / 2, 0]} size={0.12} color="#475569" anchorX="right">weight on bedrooms</Label>
      <Line points={PATH.slice(0, k + 1).map((p) => [px(p.w[0]), py(p.w[1]), 0.04] as Vec3)} color="#7c3aed" lineWidth={2.6} />
      <mesh position={[px(cur.w[0]), py(cur.w[1]), 0.08]}><sphereGeometry args={[0.1, 14, 12]} /><meshStandardMaterial color="#7c3aed" /></mesh>
      <mesh position={[px(0), py(0), 0.06]}><circleGeometry args={[0.07, 14]} /><meshBasicMaterial color="#0f172a" /></mesh>
      <Label position={[px(PATH[0].w[0]) + 0.1, py(PATH[0].w[1]) - 0.25, 0.05]} size={0.12} color="#dc2626">λ = 0 (no penalty)</Label>
      {k === PATH.length - 1 && <Label position={[px(cur.w[0]) + 0.75, py(cur.w[1]) + 0.05, 0.05]} size={0.12} color="#7c3aed">λ = 100</Label>}
      <Label position={[px(0) + 0.3, py(0) - 0.2, 0.05]} size={0.11} color="#0f172a">(0, 0)</Label>
      <DataCard position={[3.7, 0.7, 0]} title={`λ = ${cur.lam < 10 ? f2(cur.lam) : f1(cur.lam)}`} tone="violet"
        rows={[`size weight ${f2(cur.w[0])}`, `bedroom weight ${f2(cur.w[1])}`, 'bigger λ → pulled towards 0', 'and towards sharing the credit']} />
    </group>
  );
}
function ErrScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.4));
  return (
    <group position={[0, -0.2, 0]}>
      <Line points={[[-4.6, -1.7, 0], [1.4, -1.7, 0]]} color="#64748b" lineWidth={1.4} />
      {FITS.map((f, i) => (['train', 'val'] as const).map((k, j) => {
        const v = f[k], h = (v / 9) * 3.4 * a, x = -3.9 + i * 1.5 + j * 0.55;
        const tone = k === 'train' ? ISO.blue : ISO.amber;
        return (
          <group key={`${f.lam}${k}`}>
            <mesh position={[x, -1.7 + h / 2, 0]}><boxGeometry args={[0.46, Math.max(0.01, h), 0.3]} /><meshStandardMaterial color={tone.fill} /></mesh>
            <Label position={[x, -1.7 + h + 0.18, 0.1]} size={0.11} color={tone.edge}>{f2(v)}</Label>
          </group>
        );
      }))}
      {FITS.map((f, i) => <Label key={f.lam} position={[-3.62 + i * 1.5, -1.95, 0]} size={0.13} color="#0f172a">{`λ = ${f.lam}`}</Label>)}
      <Label position={[-4.4, 2.2, 0]} size={0.13} color={ISO.blue.edge} anchorX="left">■ training error (₹ L)</Label>
      <Label position={[-1.6, 2.2, 0]} size={0.13} color={ISO.amber.edge} anchorX="left">■ validation error (₹ L)</Label>
      <DataCard position={[3.5, 0.6, 0]} title="honest result" tone="amber" rows={['on these 9 houses, λ = 0', 'has the lowest validation error', 'ridge buys stable weights,', 'not accuracy, here', 'choose λ by cross-validation']} />
    </group>
  );
}

const mv = (node: React.ReactNode, dur: number, cap: string, controls?: React.ReactNode, key?: string | number) => (
  <Movie3D key={key} duration={dur} camera={[0, 0, 9.6]} fit={5.8} caption={() => cap} controls={controls}>{node}</Movie3D>
);
export const CorrMovie = () => mv(<CorrScene />, 1.8, 'Size and bedrooms carry almost the same information');
export function CloudMovie({ start = 0 }: { start?: number }) {
  const [lam, setLam] = useState<number>(start);
  return mv(<CloudScene lam={lam} />, 2.8, '200 refits, each on a resampled set of the 9 training houses', <Pills label="Penalty λ" opts={LAMBDAS} value={lam as (typeof LAMBDAS)[number]} set={setLam} name={(v) => `${v}`} />, lam);
}
export const PathMovie = () => mv(<PathScene />, 4.4, 'Ridge pulls the weights towards zero as λ grows');
export const RidgeErrMovie = () => mv(<ErrScene />, 1.8, 'Training and validation error for each λ');
