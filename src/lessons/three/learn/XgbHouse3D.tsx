/** XGBoost/LightGBM mechanisms on our data (xgbHouses.ts): regularised leaf values, and histogram binning of split candidates. */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { DataCard, ISO } from '../iso';
import { Pills } from './ml1Plot';
import { BINNINGS, LAMS, LEAF, leafValues, RANGE, SIZES, LABELS, SPLITS } from './xgbHouses';

const f2 = (v: number) => v.toFixed(2);
function LeafScene({ lam }: { lam: number }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.2));
  const v0 = leafValues(0), v = leafValues(lam);
  const bars = [{ n: 'left leaf: size ≤ 115', k: LEAF.nL, s: LEAF.sumL, val: lerp(v0.left, v.left, a), x: -3.2 }, { n: 'right leaf: size > 115', k: LEAF.nR, s: LEAF.sumR, val: lerp(v0.right, v.right, a), x: -0.8 }];
  return (
    <group>
      <Line points={[[-4.6, 0, 0], [0.8, 0, 0]]} color="#64748b" lineWidth={1.6} />
      <Label position={[-4.7, 0, 0]} size={0.12} color="#475569" anchorX="right">0</Label>
      {bars.map((b) => {
        const h = (b.val / 20) * 2.0;
        const tone = h < 0 ? ISO.rose : ISO.green;
        return (
          <group key={b.n}>
            <mesh position={[b.x, h / 2, 0]}><boxGeometry args={[1.1, Math.max(0.01, Math.abs(h)), 0.3]} /><meshStandardMaterial color={tone.fill} /><Edges color={tone.edge} /></mesh>
            <Label position={[b.x, h + (h < 0 ? -0.22 : 0.22), 0.1]} size={0.15} color={tone.edge}>{`${b.val > 0 ? '+' : ''}${f2(b.val)}`}</Label>
            <Label position={[b.x, h < 0 ? 0.25 : -0.25, 0.1]} size={0.12} color="#0f172a">{b.n}</Label>
            <Label position={[b.x, h < 0 ? 0.6 : -0.6, 0.1]} size={0.11} color="#475569">{`${b.k} houses, errors sum ${f2(b.s)}`}</Label>
          </group>
        );
      })}
      <DataCard position={[3.3, 0.6, 0]} title={`λ = ${lam}`} tone="violet" rows={['leaf value = Σ errors ÷ (count + λ)', `left: ${f2(LEAF.sumL)} ÷ (${LEAF.nL} + ${lam})`, `right: ${f2(LEAF.sumR)} ÷ (${LEAF.nR} + ${lam})`, 'few houses → shrunk more']} />
    </group>
  );
}

function BinScene({ bins }: { bins: number }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.4));
  const S = SPLITS.find((s) => s.bins === bins)!;
  const X = (s: number) => -4.5 + ((s - RANGE.MIN) / (RANGE.MAX - RANGE.MIN)) * 5.8;
  return (
    <group>
      {SIZES.map((s, i) => <mesh key={i} position={[X(s), -0.9 + (i % 7) * 0.16 + (LABELS[i] ? 1.2 : 0), 0.02]}><circleGeometry args={[0.045, 10]} /><meshBasicMaterial color={LABELS[i] ? ISO.green.edge : ISO.rose.edge} /></mesh>)}
      <Label position={[-4.5, 1.75, 0]} size={0.12} color={ISO.green.edge} anchorX="left">sold fast</Label>
      <Label position={[-4.5, -1.15, 0]} size={0.12} color={ISO.rose.edge} anchorX="left">slow</Label>
      {S.ths.map((th, i) => i < Math.ceil(S.ths.length * a) && <Line key={i} points={[[X(th), -1.0, 0.01], [X(th), 2.0, 0.01]]} color={bins === 0 ? '#cbd5e1' : '#94a3b8'} lineWidth={bins === 0 ? 0.8 : 1.4} />)}
      {a > 0.98 && <Line points={[[X(S.th), -1.1, 0.03], [X(S.th), 2.1, 0.03]]} color="#7c3aed" lineWidth={3} />}
      <Label position={[X(RANGE.MIN) + 2.9, -1.5, 0]} size={0.12} color="#475569">size of each of the 140 training listings →</Label>
      <DataCard position={[3.5, 0.6, 0]} title={bins === 0 ? 'exact (every value)' : `${bins} bins`} tone={bins === 8 ? 'amber' : 'teal'}
        rows={[`split points to try: ${S.candidates}`, `best split: size ≤ ${S.th.toFixed(1)}`, `impurity after: ${S.g.toFixed(4)}`, bins === 16 ? 'same answer, 6× less work' : bins === 8 ? 'too coarse: slightly worse' : ' ']} />
    </group>
  );
}

const mv = (node: React.ReactNode, dur: number, cap: string, controls?: React.ReactNode, key?: string | number) => (
  <Movie3D key={key} duration={dur} camera={[0, 0, 9.6]} fit={5.8} caption={() => cap} controls={controls}>{node}</Movie3D>
);
export function LeafMovie({ start = 0 }: { start?: number }) {
  const [l, setL] = useState<number>(start);
  return mv(<LeafScene lam={l} />, 1.6, 'Round 1 of the house booster: the two leaf corrections', <Pills label="λ" opts={LAMS} value={l as (typeof LAMS)[number]} set={setL} name={(v) => `${v}`} />, l);
}
export function BinMovie({ start = 0 }: { start?: number }) {
  const [b, setB] = useState<number>(start);
  return mv(<BinScene bins={b} />, 1.8, 'Grey: split points to try · purple: the best', <Pills label="Bins" opts={BINNINGS} value={b as (typeof BINNINGS)[number]} set={setB} name={(v) => (v === 0 ? 'exact' : `${v}`)} />, b);
}
