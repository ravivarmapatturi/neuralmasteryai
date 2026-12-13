/** k-NN on the houses (knnHouses.ts): neighbours on the size line, error for each k, and why features must be scaled. */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard, ISO } from '../iso';
import { Pills } from './ml1Plot';
import { BY_K, KTRAIN, neighbours, predict, QUERY, SCALE, type Metric } from './knnHouses';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const X = (size: number) => -4.4 + ((size - 45) / 155) * 5.8;
const HY = (price: number) => (price / 100) * 3.0;
const Y0 = -1.6;

function LineScene({ k }: { k: number }) {
  const t = useSceneTime();
  const drop = ease(seg(t, 0.2, 1.0)), pick = seg(t, 1.2, 2.2), grow = ease(seg(t, 2.4, 3.4));
  const nn = neighbours(QUERY, k);
  const p = predict(QUERY, k);
  return (
    <group>
      <Line points={[[-4.5, Y0, 0], [1.6, Y0, 0]]} color="#64748b" lineWidth={1.4} />
      {[50, 100, 150, 200].map((s) => <Label key={s} position={[X(s), Y0 - 0.18, 0]} size={0.11} color="#64748b">{`${s} m²`}</Label>)}
      {KTRAIN.map((h) => {
        const on = nn.includes(h) && pick > 0;
        return (
          <group key={h.id}>
            <mesh position={[X(h.size), Y0 + HY(h.price) / 2, 0]}><boxGeometry args={[0.16, HY(h.price), 0.16]} /><meshStandardMaterial color={on ? ISO.green.fill : ISO.blue.fill} /><Edges color={on ? ISO.green.edge : ISO.blue.edge} /></mesh>
            <Label position={[X(h.size), Y0 + HY(h.price) + 0.17, 0.05]} size={0.11} color={on ? ISO.green.edge : '#334155'}>{`${h.price}`}</Label>
            {on && <Line points={[[X(QUERY.size), Y0 - 0.45, 0.05], [X(h.size), Y0 - 0.45, 0.05]]} color={ISO.green.edge} lineWidth={2} />}
          </group>
        );
      })}
      <mesh position={[X(QUERY.size), Y0 + (HY(p) * grow) / 2 + (1 - drop) * 2.5, 0.2]}><boxGeometry args={[0.2, Math.max(0.02, HY(p) * grow), 0.2]} /><meshStandardMaterial color="#fed7aa" /><Edges color="#ea580c" /></mesh>
      <Label position={[X(QUERY.size) - 0.2, Y0 + HY(p) * grow + 0.75 + (1 - drop) * 2.5, 0.25]} size={0.13} color="#ea580c">{grow > 0.95 ? `prediction ₹${f1(p)} L` : 'new house: 140 m², price ?'}</Label>
      <DataCard position={[3.6, 0.7, 0]} title={`k = ${k}`} tone="green"
        rows={[`the ${k} closest by size:`, nn.map((h) => h.price).join(' + ').slice(0, 34), `÷ ${k} = ₹${f1(p)} L`, `real price: ₹${QUERY.price} L`]} />
    </group>
  );
}

function KScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.4));
  return (
    <group position={[0, -0.2, 0]}>
      <Line points={[[-4.6, -1.5, 0], [1.4, -1.5, 0]]} color="#64748b" lineWidth={1.4} />
      {BY_K.map((b, i) => {
        const h = (b.val / 20) * 3.4 * a, x = -4.0 + i * 1.2, best = b.k === 2;
        return (
          <group key={b.k}>
            <mesh position={[x, -1.5 + h / 2, 0]}><boxGeometry args={[0.7, Math.max(0.01, h), 0.3]} /><meshStandardMaterial color={best ? ISO.green.fill : ISO.amber.fill} /><Edges color={best ? ISO.green.edge : ISO.amber.edge} /></mesh>
            <Label position={[x, -1.5 + h + 0.2, 0.1]} size={0.13} color="#0f172a">{f2(b.val)}</Label>
            <Label position={[x, -1.75, 0]} size={0.13} color="#0f172a">{`k = ${b.k}`}</Label>
          </group>
        );
      })}
      <DataCard position={[3.4, 0.7, 0]} title="validation error (₹ L)" tone="amber" rows={['k = 1: copies one house, noisy', 'k = 2: best here', 'k = 9: averages every house', '= predicts the mean, underfits']} />
    </group>
  );
}

function ScaleScene({ m }: { m: Metric }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.4));
  const raw = m === 'raw';
  const W = 5.4, x0 = -4.4;
  const yUnit = raw ? W / 155 : 0.42 * (W / 155) * (SCALE.ss / SCALE.sb);
  const flat = lerp(W / 155, yUnit, a);
  const P = (s: number, b: number): Vec3 => [x0 + ((s - 45) / 155) * W, -1.4 + b * flat, 0.05];
  const nn = neighbours(QUERY, 3, m);
  const q = P(QUERY.size, QUERY.beds);
  return (
    <group>
      <Line points={[[x0, -1.4, 0], [x0 + W, -1.4, 0]]} color="#64748b" lineWidth={1.4} />
      <Line points={[[x0, -1.4, 0], [x0, -1.4 + 5.5 * flat, 0]]} color="#64748b" lineWidth={1.4} />
      <Label position={[x0 + W / 2, -1.65, 0]} size={0.12} color="#475569">size (m²)</Label>
      <Label position={[x0 - 0.15, -1.4 + 2.7 * flat, 0]} size={0.12} color="#475569" anchorX="right">bedrooms</Label>
      {KTRAIN.map((h) => { const on = nn.includes(h); return <group key={h.id}><mesh position={P(h.size, h.beds)}><sphereGeometry args={[0.08, 12, 10]} /><meshStandardMaterial color={on ? ISO.green.edge : ISO.blue.edge} /></mesh>{on && <Line points={[q, P(h.size, h.beds)]} color={ISO.green.edge} lineWidth={1.6} />}</group>; })}
      <mesh position={q}><sphereGeometry args={[0.11, 14, 12]} /><meshStandardMaterial color="#ea580c" /></mesh>
      <DataCard position={[3.6, 0.7, 0]} title={raw ? 'raw units' : 'standardized units'} tone={raw ? 'rose' : 'teal'}
        rows={raw ? ['1 m² counts as much as', '1 bedroom: bedrooms vanish', '(the plot is drawn to scale)', 'same neighbours as size alone'] : ['each feature ÷ its spread', `1 bedroom ≈ ${f1(SCALE.ss / SCALE.sb)} m² of distance`, 'both features now matter', 'k = 3 validation: ₹2.65 L']} />
    </group>
  );
}

const mv = (node: React.ReactNode, dur: number, cap: string, controls?: React.ReactNode, key?: string | number) => (
  <Movie3D key={key} duration={dur} camera={[0, 0, 9.6]} fit={5.8} caption={() => cap} controls={controls}>{node}</Movie3D>
);
const KP = [1, 3, 9] as const;
export function LineMovie({ start = 3 }: { start?: number }) {
  const [k, setK] = useState<number>(start);
  return mv(<LineScene k={k} />, 3.8, 'Bar height = price; find the k closest houses by size and average them', <Pills label="k" opts={KP} value={k as (typeof KP)[number]} set={setK} name={(v) => `${v}`} />, k);
}
export const KErrMovie = () => mv(<KScene />, 1.8, 'Pick k on the validation houses');
export function ScaleMovie({ start = 'raw' as Metric }) {
  const [m, setM] = useState<Metric>(start);
  const OPTS = ['raw', 'scaled'] as const;
  return mv(<ScaleScene m={m} />, 1.8, 'Distance depends on units: the 3 nearest houses', <Pills label="Units" opts={OPTS} value={m as (typeof OPTS)[number]} set={setM} name={(v) => (v === 'raw' ? 'raw (m², bedrooms)' : 'standardized')} />, m);
}
