/**
 * Training a classical ML model, end to end, on one structured dataset (classicalPipeline.ts).
 * One component, one view per step of the flow: data table → split → scaling → training → validation → tuning → test.
 * Every number on screen is computed from the example.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../mech';
import { Halo } from '../fx';
import { BEST, FLOW, LAMBDAS, partOf, ROWS, RUNS, SCALE, scaled, SPLIT, TEST_ACC } from './classicalPipeline';

const RED = '#dc2626', BLUE = '#2563eb', INK = '#0f172a', SOFT = '#475569';
const pct = (v: number) => `${Math.round(v * 100)}%`;
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const gridPos = (i: number): Vec3 => [-4.1 + (i % 6) * 1.64, 1.75 - Math.floor(i / 6) * 0.78, 0];
const TRAY: Record<'train' | 'val' | 'test', Vec3> = { train: [-2.6, -0.2, 0], val: [1.4, -0.2, 0], test: [3.9, -0.2, 0] };
const trayPos = (i: number): Vec3 => {
  const part = partOf(i), list = SPLIT[part], k = list.indexOf(i), base = TRAY[part];
  const cols = part === 'train' ? 4 : 2;
  return [base[0] - (cols - 1) * 0.42 + (k % cols) * 0.84, base[1] + 0.9 - Math.floor(k / cols) * 0.45, 0];
};
/* plot of the scaled features: x = tenure (scaled), y = support calls (scaled) */
const P0: Vec3 = [-1.2, -0.4, 0], S = 0.85;
const plot = (x: number, y: number): Vec3 => [P0[0] + x * S, P0[1] + y * S, 0];

function RowCard({ i, pos, s = 1, compact = false }: { i: number; pos: Vec3; s?: number; compact?: boolean }) {
  const r = ROWS[i];
  if (compact) return (
    <group position={pos} scale={s}>
      <RoundedBox args={[0.7, 0.34, 0.05]} radius={0.07}><meshStandardMaterial color={r.churn ? '#fecaca' : '#bfdbfe'} /></RoundedBox>
      <Label position={[0, 0, 0.05]} size={0.11} color={r.churn ? RED : BLUE}>{`#${r.id}`}</Label>
    </group>
  );
  return (
    <group position={pos} scale={s}>
      <RoundedBox args={[1.5, 0.6, 0.06]} radius={0.08}><meshStandardMaterial color={r.churn ? '#fef2f2' : '#eff6ff'} /></RoundedBox>
      <mesh position={[-0.72, 0, 0.04]}><boxGeometry args={[0.05, 0.54, 0.02]} /><meshStandardMaterial color={r.churn ? RED : BLUE} /></mesh>
      <Label position={[0.02, 0.12, 0.05]} size={0.1} color={INK}>{`#${r.id}  ${r.tenure} mo · ${r.calls} calls`}</Label>
      <Label position={[0.02, -0.14, 0.05]} size={0.095} color={r.churn ? RED : BLUE}>{r.churn ? 'churned' : 'stayed'}</Label>
    </group>
  );
}

function Axes({ show = 1 }: { show?: number }) {
  return (
    <group>
      <Line points={[plot(-2.6, -2.4), plot(2.6, -2.4)]} color="#94a3b8" lineWidth={1.5} transparent opacity={show} />
      <Line points={[plot(-2.6, -2.4), plot(-2.6, 2.4)]} color="#94a3b8" lineWidth={1.5} transparent opacity={show} />
      <Label position={mix(plot(0, -2.4), plot(0, -2.4), 0).map((v, k) => (k === 1 ? v - 0.28 : v)) as Vec3} size={0.11} color={SOFT}>tenure (scaled) →</Label>
      <Label position={plot(-2.6, 2.6)} size={0.11} color={SOFT}>support calls (scaled) ↑</Label>
    </group>
  );
}

function Points({ ids, shape = 'ball', show = 1 }: { ids: number[]; shape?: 'ball' | 'diamond' | 'cube'; show?: number }) {
  return (
    <group>
      {ids.map((i) => {
        const [x, y] = scaled(ROWS[i]);
        const c = ROWS[i].churn ? RED : BLUE;
        return (
          <mesh key={i} position={plot(x, y)} scale={show} rotation={shape === 'diamond' ? [0, 0, Math.PI / 4] : [0, 0, 0]}>
            {shape === 'ball' ? <sphereGeometry args={[0.1, 18, 18]} /> : <boxGeometry args={[0.16, 0.16, 0.16]} />}
            <meshStandardMaterial color={c} />
          </mesh>
        );
      })}
    </group>
  );
}

function Boundary({ w, b }: { w: number[]; b: number }) {
  if (Math.abs(w[1]) < 1e-3) return null;
  const y = (x: number) => -(w[0] * x + b) / w[1];
  const xs = [-2.6, 2.6].map((x) => Math.max(-2.6, Math.min(2.6, x)));
  return <Line points={[plot(xs[0], Math.max(-2.4, Math.min(2.4, y(xs[0])))), plot(xs[1], Math.max(-2.4, Math.min(2.4, y(xs[1]))))]} color="#7c3aed" lineWidth={3} />;
}

function View({ at }: { at: number }) {
  const t = useSceneTime();
  const all = ROWS.map((_, i) => i);
  if (at === 0) return (
    <group>
      <Label position={[0, 2.5, 0]} size={0.14} color={INK}>24 customers · 2 features (tenure, support calls) · 1 label (churned?)</Label>
      {all.map((i) => <RowCard key={i} i={i} pos={gridPos(i)} s={ease(seg(t, i * 0.06, i * 0.06 + 0.4))} />)}
    </group>
  );
  if (at === 1) {
    const u = ease(seg(t, 0.4, 2.2));
    return (
      <group>
        {(['train', 'val', 'test'] as const).map((p) => (
          <group key={p} position={[TRAY[p][0], TRAY[p][1] - 0.7, 0]}>
            <Label position={[0, 2.35, 0]} size={0.15} color={INK}>{`${p === 'train' ? 'Train' : p === 'val' ? 'Validation' : 'Test'} · ${SPLIT[p].length} rows`}</Label>
            <Label position={[0, -0.35, 0]} size={0.12} color={SOFT}>{p === 'train' ? 'the model learns from these' : p === 'val' ? 'used to choose settings' : 'locked until the very end'}</Label>
          </group>
        ))}
        {all.map((i) => <RowCard key={i} i={i} pos={mix(gridPos(i), trayPos(i), u)} s={u < 0.5 ? lerp(1, 0.7, u * 2) : 1} compact={u >= 0.5} />)}
      </group>
    );
  }
  if (at === 2) {
    const u = ease(seg(t, 0.8, 2.4));
    return (
      <group>
        <Label position={[0, 2.5, 0]} size={0.14} color={INK}>Standardize: z = (x − mean) / std, with mean and std from the 16 training rows only</Label>
        <Label position={[3.2, 1.2, 0]} size={0.12} color={SOFT}>{`tenure: mean ${SCALE.tMean.toFixed(1)}, std ${SCALE.tStd.toFixed(1)}`}</Label>
        <Label position={[3.2, 0.85, 0]} size={0.12} color={SOFT}>{`calls: mean ${SCALE.cMean.toFixed(2)}, std ${SCALE.cStd.toFixed(2)}`}</Label>
        <Label position={[3.2, 0.3, 0]} size={0.11} color={RED}>validation and test reuse these numbers</Label>
        <Axes />
        {SPLIT.train.map((i) => {
          const r = ROWS[i]; const [x, y] = scaled(r);
          const raw = plot((r.tenure / 60) * 5 - 2.5, (r.calls / 9) * 4.6 - 2.3);
          return <mesh key={i} position={mix(raw, plot(x, y), u)}><sphereGeometry args={[0.1, 18, 18]} /><meshStandardMaterial color={r.churn ? RED : BLUE} /></mesh>;
        })}
      </group>
    );
  }
  if (at === 3) {
    const k = Math.min(BEST.hist.length - 1, Math.floor(seg(t, 0.4, 4.2) * BEST.hist.length));
    const h = BEST.hist[k];
    return (
      <group>
        <Axes /><Points ids={SPLIT.train} /><Boundary w={h.w} b={h.b} />
        <Label position={[3.3, 1.5, 0]} size={0.14} color={INK}>{`logistic regression · epoch ${k + 1}`}</Label>
        <Label position={[3.3, 1.1, 0]} size={0.13} color="#7c3aed">{`log loss ${h.loss.toFixed(3)}`}</Label>
        <Label position={[3.3, 0.7, 0]} size={0.12} color={SOFT}>{`p(churn) = σ(${h.w[0].toFixed(2)}·tenure + ${h.w[1].toFixed(2)}·calls + ${h.b.toFixed(2)})`}</Label>
        <Label position={[3.3, 0.2, 0]} size={0.12} color={SOFT}>{`train accuracy ${pct(BEST.trainAcc)}`}</Label>
      </group>
    );
  }
  if (at === 4) return (
    <group>
      <Axes /><Points ids={SPLIT.train} show={0.6} /><Boundary w={BEST.w} b={BEST.b} />
      <Points ids={SPLIT.val} shape="diamond" show={ease(seg(t, 0.5, 1.2))} />
      <Label position={[3.3, 1.4, 0]} size={0.14} color={INK}>validation rows (diamonds)</Label>
      <Label position={[3.3, 1.0, 0]} size={0.13} color="#0f766e">{`validation accuracy ${pct(BEST.valAcc)}`}</Label>
      <Label position={[3.3, 0.6, 0]} size={0.11} color={SOFT}>rows the model never trained on</Label>
    </group>
  );
  if (at === 5) return (
    <group>
      <Label position={[0, 2.4, 0]} size={0.14} color={INK}>Try 3 regularization strengths λ, keep the one with the best validation accuracy</Label>
      {RUNS.map((r, k) => {
        const g = ease(seg(t, 0.4 + k * 0.5, 1.2 + k * 0.5));
        const best = r.lambda === BEST.lambda;
        return (
          <group key={k} position={[-2.2 + k * 2.2, -1.6, 0]}>
            <mesh position={[-0.3, (r.trainAcc * 2.6 * g) / 2, 0]}><boxGeometry args={[0.45, Math.max(0.01, r.trainAcc * 2.6 * g), 0.3]} /><meshStandardMaterial color="#c7d2fe" /></mesh>
            <mesh position={[0.3, (r.valAcc * 2.6 * g) / 2, 0]}><boxGeometry args={[0.45, Math.max(0.01, r.valAcc * 2.6 * g), 0.3]} /><meshStandardMaterial color={best ? '#0f766e' : '#5eead4'} /></mesh>
            {best && g >= 1 && <Halo position={[0.3, 1.3, -0.3]} size={1.4} color="#14b8a6" strength={0.8} />}
            <Label position={[-0.3, r.trainAcc * 2.6 * g + 0.18, 0]} size={0.1} color={SOFT}>{pct(r.trainAcc)}</Label>
            <Label position={[0.3, r.valAcc * 2.6 * g + 0.18, 0]} size={0.11} color="#0f766e">{pct(r.valAcc)}</Label>
            <Label position={[0, -0.3, 0]} size={0.13} color={INK}>{`λ = ${LAMBDAS[k]}${best ? ' ✓ chosen' : ''}`}</Label>
          </group>
        );
      })}
      <Label position={[0, -2.35, 0]} size={0.11} color={SOFT}>light = train accuracy · teal = validation accuracy</Label>
    </group>
  );
  return (
    <group>
      <Axes /><Points ids={SPLIT.train} show={0.45} /><Points ids={SPLIT.val} shape="diamond" show={0.45} /><Boundary w={BEST.w} b={BEST.b} />
      <Points ids={SPLIT.test} shape="cube" show={ease(seg(t, 0.6, 1.3))} />
      <Label position={[3.3, 1.4, 0]} size={0.14} color={INK}>test rows (cubes), opened once</Label>
      <Label position={[3.3, 1.0, 0]} size={0.14} color="#15803d">{`test accuracy ${pct(TEST_ACC)}`}</Label>
      <Label position={[3.3, 0.6, 0]} size={0.11} color={SOFT}>{`chosen model: λ = ${BEST.lambda}, saved for deployment`}</Label>
    </group>
  );
}

const CAPTIONS = [
  'Structured data: each row is one example, columns are features, one column is the label',
  'Split once into train, validation and test before looking at anything else',
  'Preprocess with statistics from the training rows only, then reuse them for the rest',
  'Training: gradient descent moves the decision boundary to lower the loss on training rows',
  'Validation: measure accuracy on rows the model has not seen',
  'Tuning: compare settings by validation accuracy, not training accuracy',
  'Test once: the untouched test rows give the honest final score',
];

export default function ClassicalPipeline3D({ at }: { at: number }) {
  const caption = useMemo(() => () => CAPTIONS[at], [at]);
  return (
    <div className="lsn-flow">
      <ol className="lsn-rail" aria-label="Training flow">
        {FLOW.map((f, i) => <li key={f} data-state={i < at ? 'done' : i === at ? 'now' : 'todo'}><span>{i + 1}</span>{f}</li>)}
      </ol>
      <Movie3D duration={at === 3 ? 5 : 3} camera={[0, 0.2, 10]} caption={caption} fit={5.4}>
        <View at={at} />
      </Movie3D>
    </div>
  );
}
