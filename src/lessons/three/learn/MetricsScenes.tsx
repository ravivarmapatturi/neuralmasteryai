/**
 * Classification metrics on 250 scored examples (200 negatives ~ N(0,1), 50 positives ~ N(1.5,1)):
 * (1) a threshold and its confusion matrix; (2) the ROC curve and AUC; (3) expected cost vs threshold for two cost settings.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { AUC, confusion, COSTS, ROC, SC, THRESHOLDS } from './ml1Math';
import { at, Dots, f2, f3, Frame, Pills, Poly, type Box } from './ml1Plot';

const SB: Box = { x0: -4.4, y0: -0.4, w: 5.4, h: 2.4, xr: [-3.5, 4.5], yr: [-0.6, 1.6] };
const SPTS = SC.map((p, i) => ({ x: p.s, y: p.c + (((i * 7919) % 97) / 97 - 0.5) * 0.7, c: p.c }));
function Cell({ x, y, n, label, color }: { x: number; y: number; n: number; label: string; color: string }) {
  return (
    <group position={[x, y, 0]}>
      <mesh><boxGeometry args={[1.1, 0.75, 0.1 + n / 400]} /><meshStandardMaterial color={color} /></mesh>
      <Label position={[0, 0.1, 0.2]} size={0.16} color="#0f172a">{String(n)}</Label>
      <Label position={[0, -0.2, 0.2]} size={0.11} color="#334155">{label}</Label>
    </group>
  );
}
function ThreshScene({ th }: { th: number }) {
  const t = useSceneTime();
  const c = confusion(th);
  const x = at(SB, th, 0)[0];
  return (
    <group>
      <Frame b={SB} xl="model score (top row = positives, bottom = negatives)" />
      <Dots b={SB} pts={SPTS} r={0.035} />
      <mesh position={[x, SB.y0 + SB.h / 2, 0.05]}><boxGeometry args={[0.04, SB.h, 0.04]} /><meshStandardMaterial color="#111827" /></mesh>
      <Label position={[x, SB.y0 + SB.h + 0.2, 0]} size={0.13} color="#111827">{`predict positive if score ≥ ${th}`}</Label>
      <group scale={seg(t, 0.2, 0.9)} position={[2.95, 0.9, 0]}>
        <Cell x={-0.6} y={0.4} n={c.tp} label="TP" color="#bbf7d0" />
        <Cell x={0.6} y={0.4} n={c.fn} label="FN" color="#fecaca" />
        <Cell x={-0.6} y={-0.4} n={c.fp} label="FP" color="#fecaca" />
        <Cell x={0.6} y={-0.4} n={c.tn} label="TN" color="#bbf7d0" />
      </group>
      <Label position={[-1.7, -1.3, 0]} size={0.14} color="#334155">{`precision ${f3(c.prec)} · recall ${f3(c.rec)} · F1 ${f3(c.f1)}`}</Label>
      <Label position={[-1.7, -1.7, 0]} size={0.13} color="#475569">{`accuracy ${f3(c.acc)} (predicting all-negative scores 0.800)`}</Label>
      <Label position={[2.95, -0.2, 0]} size={0.12} color="#475569">rows: actual + / −, cols: predicted + / −</Label>
    </group>
  );
}
export function ThresholdMovie({ start = 1 }: { start?: number }) {
  const [th, setTh] = useState(THRESHOLDS[start]);
  return (
    <Movie3D key={th} duration={1.2} camera={[0, 0.2, 9.6]} caption={() => 'One threshold turns scores into a confusion matrix; moving it trades precision for recall'}
      controls={<Pills label="Threshold" opts={THRESHOLDS} value={th} set={setTh} name={(v) => `threshold ${v}`} />}>
      <ThreshScene th={th} />
    </Movie3D>
  );
}

const RB: Box = { x0: -3.6, y0: -2.0, w: 3.8, h: 3.8, xr: [0, 1], yr: [0, 1] };
function RocScene() {
  const t = useSceneTime();
  const k = Math.max(2, Math.floor(seg(t, 0.3, 3.5) * ROC.length));
  return (
    <group>
      <Frame b={RB} xl="false positive rate" yl="true positive rate" />
      <Poly b={RB} xy={[[0, 0], [1, 1]]} color="#cbd5e1" width={1.2} />
      <Poly b={RB} xy={ROC.slice(0, k).map((p) => [p.fpr, p.tpr])} color="#ea580c" width={2.6} />
      {THRESHOLDS.map((th) => { const c = confusion(th); return <Dots key={`t${th}`} b={RB} pts={[{ x: c.fpr, y: c.rec }]} r={0.08} colorOf={() => '#111827'} />; })}
      {THRESHOLDS.map((th) => { const c = confusion(th); return <Label key={`l${th}`} position={[at(RB, c.fpr, c.rec)[0] + 0.15, at(RB, c.fpr, c.rec)[1] - 0.2, 0]} size={0.11} color="#111827" anchorX="left">{`t=${th}`}</Label>; })}
      <Label position={[2.6, 1.2, 0]} size={0.16} color="#c2410c">{`AUC = ${f3(AUC)}`}</Label>
      <Label position={[2.6, 0.75, 0]} size={0.12} color="#475569">= chance a random positive</Label>
      <Label position={[2.6, 0.45, 0]} size={0.12} color="#475569">outscores a random negative</Label>
      <Label position={[2.6, -0.1, 0]} size={0.12} color="#475569">diagonal = random guessing (0.5)</Label>
    </group>
  );
}
export function RocMovie() {
  return (
    <Movie3D duration={4} camera={[0, 0.2, 9.6]} caption={() => 'The ROC curve sweeps every threshold at once; its area does not depend on any single one'}>
      <RocScene />
    </Movie3D>
  );
}

const CB: Box = { x0: -4.2, y0: -2.0, w: 5.0, h: 3.8, xr: [-3, 4], yr: [0, 420] };
function CostScene({ i }: { i: number }) {
  const t = useSceneTime();
  const C = COSTS[i];
  const k = Math.max(2, Math.floor(seg(t, 0.3, 3) * C.pts.length));
  return (
    <group>
      <Frame b={CB} xl="threshold" yl="total cost" />
      <Poly b={CB} xy={C.pts.slice(0, k).map((p) => [p.t, p.cost])} color="#ea580c" width={2.4} />
      {t > 3 && <Dots b={CB} pts={[{ x: C.best.t, y: C.best.cost }]} r={0.1} colorOf={() => '#16a34a'} />}
      <Label position={[2.9, 1.4, 0]} size={0.15} color="#334155">{C.name}</Label>
      <Label position={[2.9, 1.0, 0]} size={0.13} color="#475569">{`cost = ${C.fn}·FN + ${C.fp}·FP`}</Label>
      {t > 3 && <Label position={[2.9, 0.5, 0]} size={0.13} color="#15803d">{`best threshold ${f2(C.best.t)}, cost ${C.best.cost}`}</Label>}
    </group>
  );
}
export function CostMovie() {
  const [i, setI] = useState(1);
  return (
    <Movie3D key={i} duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'Pick the threshold from the costs of the two mistakes, not from 0.5'}
      controls={<Pills label="Costs" opts={[0, 1] as number[]} value={i} set={setI} name={(v) => COSTS[v].name} />}>
      <CostScene i={i} />
    </Movie3D>
  );
}
