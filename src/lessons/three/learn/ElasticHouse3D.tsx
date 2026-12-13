/** Elastic net on the houses (elasticHouses.ts): weight bars for five features as the L1/L2 mix α changes. */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { DataCard } from '../iso';
import { Pills } from './ml1Plot';
import { ALPHAS, FEATS, FITS, LAM } from './elasticHouses';

const COLS = ['#2563eb', '#0891b2', '#16a34a', '#ea580c', '#7c3aed'];
const f2 = (v: number) => v.toFixed(2);
const NAME: Record<number, string> = { 1: 'pure lasso', 0.9: 'elastic net', 0.5: 'elastic net', 0: 'pure ridge' };

function MixScene({ alpha, from }: { alpha: number; from: number }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.4));
  const F = FITS.find((f) => f.alpha === alpha)!, F0 = FITS.find((f) => f.alpha === from)!;
  return (
    <group position={[0, -0.1, 0]}>
      <Line points={[[-4.7, -1.2, 0], [1.4, -1.2, 0]]} color="#64748b" lineWidth={1.4} />
      {FEATS.map((name, k) => {
        const w = lerp(F0.w[k], F.w[k], a), h = (w / 17) * 3.2, x = -4.1 + k * 1.2, zero = Math.abs(F.w[k]) < 1e-9 && a > 0.98;
        return (
          <group key={name}>
            <mesh position={[x, -1.2 + h / 2, 0]}><boxGeometry args={[0.78, Math.max(0.015, Math.abs(h)), 0.3]} /><meshStandardMaterial color={zero ? '#e2e8f0' : COLS[k]} transparent opacity={zero ? 1 : 0.75} /><Edges color={COLS[k]} /></mesh>
            <Label position={[x, -1.2 + Math.max(0, h) + 0.22, 0.1]} size={0.13} color={zero ? '#dc2626' : COLS[k]}>{zero ? '0' : f2(w)}</Label>
            <Label position={[x, -1.5, 0]} size={0.12} color="#0f172a">{name}</Label>
          </group>
        );
      })}
      <Label position={[-3.5, -1.85, 0]} size={0.11} color="#475569">the same size, twice</Label>
      <Label position={[0.7, -1.85, 0]} size={0.11} color="#475569">useless columns</Label>
      <DataCard position={[3.55, 0.8, 0]} title={`α = ${alpha}: ${NAME[alpha]}`} tone={alpha === 0.9 ? 'teal' : 'slate'}
        rows={[`λ = ${LAM}`, `useless columns at 0: ${[3, 4].filter((k) => Math.abs(F.w[k]) < 1e-9).length} of 2`, `size credit: ${f2(F.w[0])} / ${f2(F.w[1])}`, `validation error ₹${f2(F.val)} L`]} />
    </group>
  );
}
export function MixMovie({ start = 1 }: { start?: number }) {
  const [al, setAl] = useState<number>(start);
  const [prev, setPrev] = useState<number>(start);
  return (
    <Movie3D key={al} duration={1.8} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Weights for each feature (standardized); α = share of the L1 penalty'}
      controls={<Pills label="Mix α" opts={ALPHAS} value={al as (typeof ALPHAS)[number]} set={(v) => { setPrev(al); setAl(v); }} name={(v) => `${v}`} />}>
      <MixScene alpha={al} from={prev} />
    </Movie3D>
  );
}
