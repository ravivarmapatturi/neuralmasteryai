/** Linear SVM on the 200 listings (svmHouses.ts): decision line, margin band, support vectors for each C; and the hinge loss. */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard, ISO } from '../iso';
import { Frame, Pills, type Box } from './ml1Plot';
import { CS, STRAIN, SVMS, zx } from './svmHouses';

const pct = (v: number) => `${Math.round(v * 100)}%`, f2 = (v: number) => v.toFixed(2);
const B: Box = { x0: -4.4, y0: -1.8, w: 5.4, h: 3.8, xr: [-2.2, 2.2], yr: [-2.0, 2.0] };
const X = (v: number) => B.x0 + ((v - B.xr[0]) / (B.xr[1] - B.xr[0])) * B.w, Y = (v: number) => B.y0 + ((v - B.yr[0]) / (B.yr[1] - B.yr[0])) * B.h;

function lineAt(w: number[], b: number, level: number): Vec3[] {
  // w0·x + w1·y + b = level, drawn across the box (solve for x, since w0 dominates)
  return [B.yr[0], B.yr[1]].map((yv) => { const xv = (level - b - w[1] * yv) / w[0]; return [X(Math.max(B.xr[0], Math.min(B.xr[1], xv))), Y(yv), 0.04] as Vec3; });
}
function MarginScene({ C }: { C: number }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.4));
  const M = SVMS.find((s) => s.C === C)!;
  return (
    <group>
      <Frame b={B} title="140 training listings (standardized)" />
      <Label position={[B.x0 + B.w / 2, B.y0 - 0.25, 0]} size={0.12} color="#475569">price gap: cheaper ← → more expensive than fair</Label>
      <Label position={[B.x0 - 0.15, B.y0 + B.h / 2, 0]} size={0.12} color="#475569" anchorX="right">size</Label>
      {STRAIN.map((l, i) => {
        const x = zx(l), m = (l.fast ? 1 : -1) * M.score(l), sv = m <= 1 + 1e-6;
        if (Math.abs(x[0]) > 2.2 || Math.abs(x[1]) > 2) return null;
        return (
          <group key={i} position={[X(x[0]), Y(x[1]), 0.06]}>
            <mesh><circleGeometry args={[0.05, 10]} /><meshBasicMaterial color={l.fast ? ISO.green.edge : ISO.rose.edge} /></mesh>
            {sv && a > 0.9 && <mesh><ringGeometry args={[0.07, 0.095, 16]} /><meshBasicMaterial color="#0f172a" /></mesh>}
          </group>
        );
      })}
      <Line points={lineAt(M.w, M.b, 0)} color="#7c3aed" lineWidth={3} />
      {a > 0.3 && <Line points={lineAt(M.w, M.b, lerp(0, 1, a))} color="#7c3aed" lineWidth={1.4} dashed dashSize={0.1} gapSize={0.07} />}
      {a > 0.3 && <Line points={lineAt(M.w, M.b, lerp(0, -1, a))} color="#7c3aed" lineWidth={1.4} dashed dashSize={0.1} gapSize={0.07} />}
      <DataCard position={[3.6, 0.7, 0]} title={`C = ${C}`} tone="violet"
        rows={[`margin width ${f2(M.width)}`, `support vectors (ringed): ${M.sv}`, `training points on the wrong side: ${M.violations}`, `validation accuracy ${pct(M.val)}`]} />
    </group>
  );
}

function HingeScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 2.0));
  const H: Box = { x0: -4.4, y0: -1.7, w: 5.4, h: 3.6, xr: [-2, 3], yr: [0, 3] };
  const hx = (v: number) => H.x0 + ((v + 2) / 5) * H.w, hy = (v: number) => H.y0 + (Math.min(3, v) / 3) * H.h;
  const xs = Array.from({ length: 101 }, (_, i) => -2 + (i / 100) * 5 * a);
  const curves = [
    { f: (m: number) => Math.max(0, 1 - m), c: '#7c3aed', n: 'hinge (SVM)' },
    { f: (m: number) => Math.log2(1 + Math.exp(-m)), c: '#ea580c', n: 'log loss (logistic)' },
    { f: (m: number) => (m < 0 ? 1 : 0), c: '#94a3b8', n: '0/1: right or wrong' },
  ];
  return (
    <group>
      <Frame b={H} title="loss for one example vs its margin y·f(x)" />
      {[-2, -1, 0, 1, 2, 3].map((v) => <Label key={v} position={[hx(v), H.y0 - 0.14, 0.02]} size={0.11} color="#64748b">{String(v)}</Label>)}
      <Label position={[H.x0 + H.w / 2, H.y0 - 0.42, 0]} size={0.12} color="#475569">← wrong side · right side, far from the line →</Label>
      {curves.map((c) => <Line key={c.n} points={xs.map((m) => [hx(m), hy(c.f(m)), 0.03] as Vec3)} color={c.c} lineWidth={2.6} />)}
      {curves.map((c, i) => <Label key={c.n} position={[1.6, 1.5 - i * 0.34, 0.03]} size={0.14} color={c.c} anchorX="left">{`■ ${c.n}`}</Label>)}
      <Label position={[1.6, 0.3, 0.03]} size={0.12} color="#475569" anchorX="left">hinge = 0 once margin ≥ 1:</Label>
      <Label position={[1.6, 0.02, 0.03]} size={0.12} color="#475569" anchorX="left">only points near the line matter</Label>
    </group>
  );
}

export function MarginMovie({ start = 1 }: { start?: number }) {
  const [c, setC] = useState<number>(start);
  return (
    <Movie3D key={c} duration={1.8} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Purple line: decision boundary · dashed: the margin'}
      controls={<Pills label="C" opts={CS} value={c as (typeof CS)[number]} set={setC} name={(v) => `${v}`} />}>
      <MarginScene C={c} />
    </Movie3D>
  );
}
export const HingeMovie = () => <Movie3D duration={2.4} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Hinge loss: no penalty once a point is safely on the right side'}><HingeScene /></Movie3D>;
