/** Survival analysis companion: censored timelines, real Kaplan-Meier curves vs a naive curve, and a Newton fit of the Cox partial likelihood. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Frame, Pills, Poly, Seg, Title } from './ml2Plot';
import { COX, DATA, KM, LR } from './survivalMath';

type V3 = [number, number, number];
const GC = ['#2563eb', '#ea580c'];

function TimelineScene() {
  const t = useSceneTime();
  const now = seg(t, 0.2, 4) * 24;
  const sub = [...DATA.filter((d) => d.g === 0).slice(0, 10), ...DATA.filter((d) => d.g === 1).slice(0, 10)];
  const x0 = -3.6, W = 7.2, px = (m: number) => x0 + (m / 24) * W;
  return (
    <group>
      {sub.map((d, i) => {
        const y = 1.75 - i * 0.2; const end = Math.min(d.t, now); const done = now >= d.t;
        return (
          <group key={`s${i}`}>
            <Seg a={[px(0), y, 0]} b={[px(end), y, 0]} color={GC[d.g]} w={2.5} />
            {done && (d.e ? <mesh position={[px(d.t), y, 0]}><boxGeometry args={[0.12, 0.12, 0.05]} /><meshStandardMaterial color="#0f172a" /></mesh>
              : <mesh position={[px(d.t), y, 0]}><ringGeometry args={[0.04, 0.075, 16]} /><meshBasicMaterial color="#0f172a" /></mesh>)}
          </group>
        );
      })}
      <Seg a={[px(now), 1.95, 0]} b={[px(now), -2.25, 0]} color="#94a3b8" dashed />
      <Label position={[px(12), -2.35, 0]} size={0.12} color="#475569">{`month ${now.toFixed(0)} of 24 · square = event, ring = censored (left the study still event-free)`}</Label>
      <Label position={[x0 - 0.1, 0.85, 0]} size={0.12} color={GC[0]} anchorX="right">group A</Label>
      <Label position={[x0 - 0.1, -1.15, 0]} size={0.12} color={GC[1]} anchorX="right">group B</Label>
    </group>
  );
}
export function TimelineMovie() {
  return (
    <Movie3D duration={4.5} camera={[0, 0.2, 9.6]} caption={() => '20 of 60 subjects: some have the event, some are censored before it happens'}>
      <TimelineScene />
    </Movie3D>
  );
}

type Mode = 'Kaplan-Meier' | 'naive (drop censored)';
function naiveCurve(g: number) {
  const ev = DATA.filter((d) => d.g === g && d.e).map((d) => d.t).sort((a, b) => a - b);
  return [{ t: 0, s: 1 }, ...ev.map((t, i) => ({ t, s: 1 - (i + 1) / ev.length }))];
}
function KmScene({ m }: { m: Mode }) {
  const t = useSceneTime();
  const upto = seg(t, 0.2, 3) * 24;
  const x0 = -3.8, y0 = -1.8, W = 6.4, H = 3.6;
  const at = (tt: number, s: number): V3 => [x0 + (tt / 24) * W, y0 + s * H, 0];
  const curves = m === 'Kaplan-Meier' ? KM.map((c) => c.map((x) => ({ t: x.t, s: x.s }))) : [naiveCurve(0), naiveCurve(1)];
  return (
    <group>
      <Frame x0={x0} y0={y0} w={W} h={H} xl="months" yl="S(t) = P(still event-free at t)" />
      {curves.map((c, g) => {
        const pts: V3[] = []; let last = 1;
        c.filter((x) => x.t <= upto).forEach((x) => { pts.push(at(x.t, last)); pts.push(at(x.t, x.s)); last = x.s; });
        pts.push(at(upto, last));
        return <Poly key={`k${g}`} pts={pts} color={GC[g]} w={2.5} />;
      })}
      <Seg a={at(0, 0.5)} b={at(24, 0.5)} color="#cbd5e1" dashed />
      <Label position={[x0 + W + 0.15, 1.2, 0]} size={0.12} color={GC[0]} anchorX="left">group A</Label>
      <Label position={[x0 + W + 0.15, 0.9, 0]} size={0.12} color={GC[1]} anchorX="left">group B</Label>
      <Title y={-2.45}>{m === 'Kaplan-Meier' ? `log-rank χ² = ${LR.chi2.toFixed(2)}, p = ${LR.p.toFixed(3)}` : 'censored subjects dropped: curves fall too fast'}</Title>
    </group>
  );
}
export function KmMovie() {
  const [m, setM] = useState<Mode>('Kaplan-Meier');
  return (
    <Movie3D key={m} duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'S(t) steps down only at events; censored subjects just leave the risk set'}
      controls={<Pills value={m} options={['Kaplan-Meier', 'naive (drop censored)'] as Mode[]} set={setM} label="Estimator" />}>
      <KmScene m={m} />
    </Movie3D>
  );
}

function CoxScene() {
  const t = useSceneTime();
  const k = Math.min(COX.path.length - 1, Math.floor(t / 0.8));
  const bs = Array.from({ length: 61 }, (_, i) => -0.5 + i * 0.04);
  const lls = bs.map((b) => {
    let ll = 0; for (const s of DATA.filter((x) => x.e)) { const R = DATA.filter((x) => x.t >= s.t); ll += b * s.g - Math.log(R.reduce((a, x) => a + Math.exp(b * x.g), 0)); } return ll;
  });
  const lo = Math.min(...lls), hi = Math.max(...lls);
  const x0 = -3.8, y0 = -1.7, W = 6.0, H = 3.3;
  const at = (b: number, ll: number): V3 => [x0 + ((b + 0.5) / 2.4) * W, y0 + ((ll - lo) / (hi - lo)) * H, 0];
  const p = COX.path[k];
  return (
    <group>
      <Frame x0={x0} y0={y0} w={W} h={H} xl="β (log hazard ratio of group B vs A)" yl="partial log-likelihood" />
      <Poly pts={bs.map((b, i) => at(b, lls[i]))} color="#2563eb" w={2.5} />
      <mesh position={at(p.b, p.ll)}><sphereGeometry args={[0.1, 14, 12]} /><meshStandardMaterial color="#dc2626" /></mesh>
      <Title y={2.2}>{`Newton step ${k}: β = ${p.b.toFixed(3)}, hazard ratio e^β = ${Math.exp(p.b).toFixed(2)}`}</Title>
      <Label position={[x0 + W + 0.1, 0.9, 0]} size={0.12} color="#475569" anchorX="left">{`95% CI`}</Label>
      <Label position={[x0 + W + 0.1, 0.6, 0]} size={0.12} color="#475569" anchorX="left">{`${COX.lo.toFixed(2)} – ${COX.hi.toFixed(2)}`}</Label>
    </group>
  );
}
export function CoxMovie() {
  return (
    <Movie3D duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'Cox model: maximize the partial likelihood; the baseline hazard cancels out'}>
      <CoxScene />
    </Movie3D>
  );
}
