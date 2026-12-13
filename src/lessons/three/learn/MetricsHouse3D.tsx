/** Evaluation metrics on the forest's 60 held-out listings (metricsHouses.ts): confusion boxes, score line with threshold, ROC. */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard, ISO } from '../iso';
import { Frame, Pills, type Box } from './ml1Plot';
import { AUC, confusion, HELD, ROC, THS } from './metricsHouses';

const pct = (v: number) => `${Math.round(v * 100)}%`;
const BOX: Record<string, { at: [number, number]; name: string; col: string }> = {
  tp: { at: [-3.4, 0.9], name: 'TP: caught', col: ISO.green.edge },
  fn: { at: [-0.9, 0.9], name: 'FN: missed', col: '#d97706' },
  fp: { at: [-3.4, -1.0], name: 'FP: false alarm', col: '#dc2626' },
  tn: { at: [-0.9, -1.0], name: 'TN: correctly slow', col: ISO.slate.edge },
};
function ConfScene({ th }: { th: number }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.3, 1.8));
  const counts: Record<string, number> = { tp: 0, fn: 0, fp: 0, tn: 0 };
  const m = confusion(th);
  return (
    <group>
      {Object.entries(BOX).map(([k, b]) => (
        <group key={k}>
          <mesh position={[b.at[0], b.at[1], -0.03]}><planeGeometry args={[2.3, 1.7]} /><meshBasicMaterial color="#f8fafc" /><Edges color={b.col} /></mesh>
          <Label position={[b.at[0], b.at[1] + 0.98, 0]} size={0.14} color={b.col}>{b.name}</Label>
          <Label position={[b.at[0] + 0.85, b.at[1] - 0.65, 0.05]} size={0.2} color={b.col}>{String(m[k as 'tp'])}</Label>
        </group>
      ))}
      {HELD.map((l, i) => {
        const pred = l.score >= th, k = pred ? (l.fast ? 'tp' : 'fp') : l.fast ? 'fn' : 'tn';
        const n = counts[k]++, b = BOX[k];
        const to: Vec3 = [b.at[0] - 0.95 + (n % 8) * 0.24, b.at[1] + 0.55 - Math.floor(n / 8) * 0.24, 0.05];
        const from: Vec3 = [-4.4 + (i % 20) * 0.27, 2.3 - Math.floor(i / 20) * 0.2, 0.05];
        return <mesh key={i} position={[lerp(from[0], to[0], a), lerp(from[1], to[1], a), 0.05]}><circleGeometry args={[0.08, 12]} /><meshBasicMaterial color={l.fast ? ISO.green.edge : ISO.rose.edge} /></mesh>;
      })}
      <Label position={[-3.4, 2.15, 0]} size={0.12} color="#475569">predicted fast</Label>
      <Label position={[-0.9, 2.15, 0]} size={0.12} color="#475569">predicted slow</Label>
      <Label position={[-4.65, 0.9, 0]} size={0.12} color={ISO.green.edge} anchorX="right">really fast</Label>
      <Label position={[-4.65, -1.0, 0]} size={0.12} color={ISO.rose.edge} anchorX="right">really slow</Label>
      <DataCard position={[3.3, 0.5, 0]} title={`threshold ${th}`} tone="violet"
        rows={[`accuracy ${pct(m.acc)}`, `precision ${pct(m.precision)}  (of predicted fast)`, `recall ${pct(m.recall)}  (of really fast)`, `F1 ${m.f1.toFixed(2)}`]} />
    </group>
  );
}

function ScoreScene({ th }: { th: number }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.2));
  const X = (s: number) => -4.4 + s * 5.6;
  const sorted = [...HELD].sort((x, y) => x.score - y.score);
  const m = confusion(th);
  return (
    <group>
      <Line points={[[X(0), -1.2, 0], [X(1), -1.2, 0]]} color="#64748b" lineWidth={1.4} />
      {[0, 0.25, 0.5, 0.75, 1].map((v) => <Label key={v} position={[X(v), -1.42, 0]} size={0.11} color="#64748b">{v.toFixed(2)}</Label>)}
      <Label position={[X(0.5), -1.75, 0]} size={0.12} color="#475569">forest score = share of trees voting "sold fast"</Label>
      {sorted.map((l, i) => {
        const same = sorted.slice(0, i).filter((o) => Math.abs(o.score - l.score) < 1e-9 && o.fast === l.fast).length;
        return <mesh key={i} position={[X(l.score), (l.fast ? 0.2 : -1.0) + same * 0.1, 0.05]}><circleGeometry args={[0.07, 12]} /><meshBasicMaterial color={l.fast ? ISO.green.edge : ISO.rose.edge} /></mesh>;
      })}
      <Label position={[-4.6, 0.2, 0]} size={0.12} color={ISO.green.edge} anchorX="right">sold fast</Label>
      <Label position={[-4.6, -1.0, 0]} size={0.12} color={ISO.rose.edge} anchorX="right">slow</Label>
      <Line points={[[X(th), -1.25, 0.06], [X(th), lerp(-1.25, 2.2, a), 0.06]]} color="#7c3aed" lineWidth={3} />
      <Label position={[X(th) + 0.1, 2.2, 0.06]} size={0.13} color="#7c3aed" anchorX="left">{`threshold ${th}: right of it = "predict fast"`}</Label>
      <DataCard position={[3.4, 0.4, 0]} title="moving the threshold" tone="slate" rows={[`precision ${pct(m.precision)}`, `recall ${pct(m.recall)}`, 'lower → catch more, more false alarms', 'higher → fewer alarms, miss more']} />
    </group>
  );
}

function RocScene({ th }: { th: number }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 2.0));
  const R: Box = { x0: -4.0, y0: -1.8, w: 3.8, h: 3.8, xr: [0, 1], yr: [0, 1] };
  const rx = (v: number) => R.x0 + v * R.w, ry = (v: number) => R.y0 + v * R.h;
  const k = Math.max(2, Math.floor(ROC.length * a));
  const m = confusion(th);
  return (
    <group>
      <Frame b={R} title="ROC curve: every threshold at once" />
      {[0, 0.5, 1].map((v) => <Label key={`x${v}`} position={[rx(v), R.y0 - 0.14, 0]} size={0.11} color="#64748b">{String(v)}</Label>)}
      {[0.5, 1].map((v) => <Label key={`y${v}`} position={[R.x0 - 0.12, ry(v), 0]} size={0.11} color="#64748b" anchorX="right">{String(v)}</Label>)}
      <Label position={[R.x0 + R.w / 2, R.y0 - 0.42, 0]} size={0.12} color="#475569">false alarm rate (FP ÷ all slow)</Label>
      <Label position={[R.x0 - 0.5, R.y0 + R.h / 2 + 0.35, 0]} size={0.12} color="#475569" anchorX="right">recall</Label>
      <Line points={[[rx(0), ry(0), 0.02], [rx(1), ry(1), 0.02]]} color="#cbd5e1" lineWidth={1.2} dashed dashSize={0.08} gapSize={0.06} />
      <Line points={ROC.slice(0, k).map((p) => [rx(p.fpr), ry(p.tpr), 0.04] as Vec3)} color="#7c3aed" lineWidth={3} />
      <mesh position={[rx(m.fpr), ry(m.recall), 0.08]}><sphereGeometry args={[0.1, 14, 12]} /><meshStandardMaterial color="#ea580c" /></mesh>
      <DataCard position={[2.6, 0.5, 0]} title={`AUC = ${AUC.toFixed(3)}`} tone="violet" rows={['area under the purple curve', '1.0 = perfect ranking', '0.5 = coin flip (dashed)', `orange dot: threshold ${th}`, `recall ${pct(m.recall)}, false alarms ${pct(m.fpr)}`]} />
    </group>
  );
}

const mv = (node: React.ReactNode, dur: number, cap: string, th: number, setTh: (v: number) => void) => (
  <Movie3D key={th} duration={dur} camera={[0, 0, 9.6]} fit={5.8} caption={() => cap}
    controls={<Pills label="Threshold" opts={THS} value={th as (typeof THS)[number]} set={setTh} name={(v) => `${v}`} />}>{node}</Movie3D>
);
export function ConfMovie({ start = 0.5 }: { start?: number }) { const [th, setTh] = useState<number>(start); return mv(<ConfScene th={th} />, 2.2, '60 held-out listings sort themselves into four boxes', th, setTh); }
export function ScoreMovie({ start = 0.5 }: { start?: number }) { const [th, setTh] = useState<number>(start); return mv(<ScoreScene th={th} />, 1.6, 'The model gives a score; you choose where to cut', th, setTh); }
export function RocMovie({ start = 0.5 }: { start?: number }) { const [th, setTh] = useState<number>(start); return mv(<RocScene th={th} />, 2.4, 'Each threshold is one point on the ROC curve', th, setTh); }
