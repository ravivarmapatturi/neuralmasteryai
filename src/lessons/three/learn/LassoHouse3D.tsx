/**
 * Lasso on the houses with two useless columns (lassoHouses.ts): weight bars that hit exactly zero, the
 * soft-threshold rule that causes it, and the path of every weight as λ grows.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard } from '../iso';
import { Frame, Pills, type Box } from './ml1Plot';
import { FEATS, FITS, LAMS, PATH, soft } from './lassoHouses';

const COLS = ['#2563eb', '#16a34a', '#ea580c', '#7c3aed'];
const f2 = (v: number) => v.toFixed(2);

function BarsScene({ lam }: { lam: number }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.4));
  const F = FITS.find((f) => f.lam === lam)!, F0 = FITS[0];
  return (
    <group position={[0, -0.2, 0]}>
      <Line points={[[-4.6, -1.4, 0], [1.2, -1.4, 0]]} color="#64748b" lineWidth={1.4} />
      {FEATS.map((name, k) => {
        const w = lerp(F0.w[k], F.w[k], a), h = (w / 16) * 3.2, x = -3.9 + k * 1.45, zero = Math.abs(F.w[k]) < 1e-9 && a > 0.98;
        return (
          <group key={name}>
            <mesh position={[x, -1.4 + h / 2, 0]}><boxGeometry args={[0.9, Math.max(0.015, Math.abs(h)), 0.3]} /><meshStandardMaterial color={zero ? '#e2e8f0' : COLS[k]} transparent opacity={zero ? 1 : 0.75} /><Edges color={COLS[k]} /></mesh>
            <Label position={[x, -1.4 + Math.max(0, h) + 0.22, 0.1]} size={0.14} color={zero ? '#dc2626' : COLS[k]}>{zero ? '0 (dropped)' : f2(w)}</Label>
            <Label position={[x, -1.7, 0]} size={0.13} color="#0f172a">{name}</Label>
          </group>
        );
      })}
      <DataCard position={[3.4, 0.8, 0]} title={`λ = ${lam}`} tone={lam === 0 ? 'slate' : 'teal'}
        rows={[`features kept: ${F.kept} of 4`, `training error ₹${f2(F.train)} L`, `validation error ₹${f2(F.val)} L`, 'listing no. and weekday', 'have nothing to do with price']} />
    </group>
  );
}

/* the soft-threshold rule: new weight = shrink the "pull" towards 0 by λ, and stop at 0 */
function SoftScene() {
  const t = useSceneTime();
  const lam = lerp(0, 3, ease(seg(t, 0.3, 3.0)));
  const B: Box = { x0: -4.4, y0: -1.8, w: 5.4, h: 3.8, xr: [-6, 6], yr: [-6, 6] };
  const X = (v: number) => B.x0 + ((v - B.xr[0]) / 12) * B.w, Y = (v: number) => B.y0 + ((v - B.yr[0]) / 12) * B.h;
  const pts = Array.from({ length: 121 }, (_, i) => -6 + i * 0.1);
  return (
    <group>
      <Frame b={B} title="the lasso update for one weight" />
      <Line points={[[X(-6), Y(0), 0.01], [X(6), Y(0), 0.01]]} color="#94a3b8" lineWidth={1} />
      <Line points={[[X(0), Y(-6), 0.01], [X(0), Y(6), 0.01]]} color="#94a3b8" lineWidth={1} />
      <Line points={pts.map((p) => [X(p), Y(p), 0.02] as Vec3)} color="#cbd5e1" lineWidth={1.6} dashed dashSize={0.08} gapSize={0.06} />
      <Line points={pts.map((p) => [X(p), Y(soft(p, lam)), 0.04] as Vec3)} color="#7c3aed" lineWidth={3} />
      <mesh position={[(X(-lam) + X(lam)) / 2, Y(0), 0.03]}><planeGeometry args={[Math.max(0.01, X(lam) - X(-lam)), 0.18]} /><meshBasicMaterial color="#fecaca" /></mesh>
      <Label position={[B.x0 + B.w / 2, B.y0 - 0.25, 0]} size={0.12} color="#475569">how strongly the data pulls this weight →</Label>
      <Label position={[B.x0 - 0.15, B.y0 + B.h / 2, 0]} size={0.12} color="#475569" anchorX="right">new weight</Label>
      <Label position={[X(0), Y(0) - 0.35, 0.05]} size={0.12} color="#dc2626">{`dead zone: ±${f2(lam)} → exactly 0`}</Label>
      <DataCard position={[3.6, 0.7, 0]} title={`λ = ${f2(lam)}`} tone="violet" rows={['grey dashed: no penalty', 'purple: lasso', 'every pull is shrunk by λ', 'pulls weaker than λ', 'land on exactly zero']} />
    </group>
  );
}

function PathScene() {
  const t = useSceneTime();
  const k = Math.min(PATH.length - 1, Math.floor(seg(t, 0.3, 4.0) * PATH.length));
  const B: Box = { x0: -4.4, y0: -1.7, w: 5.6, h: 3.7, xr: [0, 12], yr: [-1, 17] };
  const X = (v: number) => B.x0 + (v / 12) * B.w, Y = (v: number) => B.y0 + ((v + 1) / 18) * B.h;
  return (
    <group>
      <Frame b={B} title="each weight as λ grows" />
      {[0, 2, 4, 6, 8, 10, 12].map((v) => <Label key={v} position={[X(v), B.y0 - 0.14, 0.02]} size={0.11} color="#64748b">{String(v)}</Label>)}
      <Label position={[B.x0 + B.w / 2, B.y0 - 0.42, 0]} size={0.12} color="#475569">λ</Label>
      {FEATS.map((name, j) => (
        <group key={name}>
          <Line points={PATH.slice(0, k + 1).map((p) => [X(p.lam), Y(p.w[j]), 0.03 + j * 0.005] as Vec3)} color={COLS[j]} lineWidth={2.6} />
          <Label position={[X(PATH[k].lam) + 0.1, Y(PATH[k].w[j]) + [0.2, 0.34, 0.02, -0.3][j], 0.05]} size={0.12} color={COLS[j]} anchorX="left">{name}</Label>
        </group>
      ))}
      <DataCard position={[3.7, 0.7, 0]} title={`λ = ${f2(PATH[k].lam)}`} tone="slate" rows={FEATS.map((n, j) => `${n}: ${Math.abs(PATH[k].w[j]) < 1e-9 ? '0' : f2(PATH[k].w[j])}`)} />
    </group>
  );
}

const mv = (node: React.ReactNode, dur: number, cap: string, controls?: React.ReactNode, key?: string | number) => (
  <Movie3D key={key} duration={dur} camera={[0, 0, 9.6]} fit={5.8} caption={() => cap} controls={controls}>{node}</Movie3D>
);
export function BarsMovie({ start = 0 }: { start?: number }) {
  const [lam, setLam] = useState<number>(start);
  return mv(<BarsScene lam={lam} />, 1.8, 'Weight per feature (on standardized features)', <Pills label="Penalty λ" opts={LAMS} value={lam as (typeof LAMS)[number]} set={setLam} name={(v) => `${v}`} />, lam);
}
export const SoftMovie = () => mv(<SoftScene />, 3.4, 'Why lasso gives exact zeros: the dead zone');
export const LassoPathMovie = () => mv(<PathScene />, 4.4, 'Useless features drop out first, then the weaker useful ones');
