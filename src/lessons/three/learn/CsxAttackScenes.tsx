/** Model & data attacks: membership inference via confidence gaps, an FGSM step, and watermark z-scores under editing. */
import { useMemo, useState } from 'react';
import Movie3D, { lerp, seg, useSceneTime } from '../Movie3D';
import { Arrow, Ball, Bars, Field, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills, Rule } from './CsxKit';
import { POINT, fgsm, membership, prob, wmScores, type WmCase } from './CsxAttackSim';

function MembershipScene({ k }: { k: number }) {
  const t = useSceneTime();
  const m = membership(k);
  const sx = 6.4, x0 = -3.2, g = seg(t, 0, 1);
  const row = (vals: number[], y: number, col: string, key: string) => {
    const counts = new Map<number, number>();
    return vals.map((v, i) => {
      const c = counts.get(v) ?? 0; counts.set(v, c + 1);
      return <Ball key={`${key}${i}`} position={[x0 + v * sx, y + (c % 6) * 0.16 * g, 0]} r={0.06} color={col} />;
    });
  };
  return (
    <group>
      <Label position={[-4.4, 0.9, 0]} size={0.13} color="#7c3aed" anchorX="left">training</Label>
      <Label position={[-4.4, -0.75, 0]} size={0.13} color="#0891b2" anchorX="left">held-out</Label>
      {row(m.tr, 0.55, '#7c3aed', 'tr')}
      {row(m.he, -1.1, '#0891b2', 'he')}
      <Rule a={[x0 + 0.7 * sx, 1.7]} b={[x0 + 0.7 * sx, -1.3]} color="#dc2626" width={2} dashed />
      <Label position={[x0 + 0.7 * sx, 1.9, 0]} size={0.12} color="#dc2626">attack: member if conf &gt; 0.7</Label>
      {[0, 0.5, 1].map((v) => <Label key={`x${v}`} position={[x0 + v * sx, -1.55, 0]} size={0.12} color="#64748b">{v.toFixed(1)}</Label>)}
      <Label position={[0, -1.9, 0]} size={0.13} color="#475569">model confidence in the true label</Label>
      <Label position={[0, -2.3, 0]} size={0.15} color="#1e293b">{`kNN k=${k}: gap ${m.gap.toFixed(3)}, attack accuracy ${(m.attackAcc * 100).toFixed(1)}% (50% = guessing), test accuracy ${(m.testAcc * 100).toFixed(1)}%`}</Label>
    </group>
  );
}
export function MembershipMovie() {
  const [k, setK] = useState(1);
  return (
    <Movie3D key={k} duration={1.4} camera={[0, 0, 10.4]} caption={() => 'Confidence: training vs unseen points'}
      controls={<Pills label="Model" options={[1, 15]} value={k} onChange={setK} fmt={(v) => (v === 1 ? '1-NN (memorises)' : '15-NN (smoother)')} />}>
      <MembershipScene k={k} />
    </Movie3D>
  );
}

const FF: Frame = { ox: -4.2, oy: -2.0, sx: 3.6 / 1.6, sy: 3.6 / 1.6, xMin: -0.6, xMax: 1.0, yMin: -0.8, yMax: 0.8 };
function FgsmScene({ eps }: { eps: number }) {
  const t = useSceneTime();
  const f = fgsm(eps);
  const k = seg(t, 0.4, 1.4);
  const cur: [number, number] = [lerp(POINT[0], f.adv[0], k), lerp(POINT[1], f.adv[1], k)];
  const pc = prob(...cur);
  return (
    <group>
      <Field f={FF} fn={(x, y) => prob(x, y)} lo="#fecaca" hi="#bfdbfe" res={40} opacity={0.65} />
      <Plot2D f={FF} xTicks={[0, 1]} yTicks={[0, 0.8]} grid={false} xLabel="x1" yLabel="x2" />
      <Rule a={[fp(FF, -0.375, 0.8)[0], fp(FF, -0.375, 0.8)[1]]} b={[fp(FF, 0.625, -0.8)[0], fp(FF, 0.625, -0.8)[1]]} color="#475569" dashed />
      <Ball position={fp(FF, POINT[0], POINT[1], 0.1)} r={0.1} color="#2563eb" />
      {k > 0 && <Arrow from={fp(FF, POINT[0], POINT[1], 0.12)} to={fp(FF, cur[0], cur[1], 0.12)} color="#0f172a" width={2.5} head={0.12} />}
      <Ball position={fp(FF, cur[0], cur[1], 0.14)} r={0.1} color={pc > 0.5 ? '#2563eb' : '#dc2626'} glow={k >= 1 ? 1 : 0} />
      <group position={[2.2, 1.2, 0]}>
        <Label position={[0, 0, 0]} size={0.15} color="#1e293b">{`clean: P(class A) = ${f.p0.toFixed(3)}`}</Label>
        <Label position={[0, -0.4, 0]} size={0.15} color={pc > 0.5 ? '#2563eb' : '#dc2626'}>{`after step: ${pc.toFixed(3)}`}</Label>
        <Label position={[0, -0.85, 0]} size={0.13} color="#475569">{`ε = ${eps} per coordinate (L∞)`}</Label>
        <Label position={[0, -1.25, 0]} size={0.13} color="#475569">x' = x − ε · sign(∇ₓ logit)</Label>
        <Label position={[0, -2.25, 0]} size={0.12} color="#475569">blue = class A, red = B, dashed = boundary</Label>
        {k >= 1 && <Label position={[0, -1.75, 0]} size={0.15} color={f.flipped ? '#dc2626' : '#15803d'}>{f.flipped ? 'label flipped' : 'still class A'}</Label>}
      </group>
    </group>
  );
}
export function FgsmMovie() {
  const [e, setE] = useState(0.1);
  return (
    <Movie3D key={e} duration={1.8} camera={[0, 0, 10.4]} caption={() => 'One gradient-sign step toward the boundary'}
      controls={<Pills label="Budget" options={[0.1, 0.3]} value={e} onChange={setE} fmt={(v) => `ε = ${v}`} />}>
      <FgsmScene eps={e} />
    </Movie3D>
  );
}

function WatermarkScene({ c }: { c: WmCase }) {
  const t = useSceneTime();
  const z = useMemo(() => wmScores(c), [c]);
  const sy = 2.8 / 16, y0 = -1.4;
  return (
    <group>
      <Bars values={z.map((v) => Math.max(0, v))} labels={['text 1', 'text 2', 'text 3', 'text 4']} x={-0.6} y={y0} width={0.8} gap={0.5} maxH={2.8} scaleMax={16} colors={z.map((v) => (v > 4 ? '#16a34a' : '#94a3b8'))} grow={Math.min(1, t * 1.4)} fmt={(_, i) => `z ${z[i].toFixed(1)}`} />
      <Rule a={[-3.2, y0 + 4 * sy]} b={[2.0, y0 + 4 * sy]} color="#dc2626" width={2} dashed />
      <Label position={[2.15, y0 + 4 * sy, 0]} size={0.13} color="#dc2626" anchorX="left">detect if z &gt; 4</Label>
      <Label position={[0, -2.05, 0]} size={0.15} color="#1e293b">{`${c}: ${z.filter((v) => v > 4).length} of 4 texts detected (200 tokens, γ = 0.25, δ = 2)`}</Label>
      <Label position={[0, -2.4, 0]} size={0.12} color="#475569">z = (green hits − γT) / √(Tγ(1−γ)); green list = hash(previous token, key)</Label>
    </group>
  );
}
export function WatermarkMovie() {
  const [c, setC] = useState<WmCase>('watermarked');
  return (
    <Movie3D key={c} duration={1.2} camera={[0, 0, 10.4]} caption={() => 'Four texts scored by the watermark detector'}
      controls={<Pills label="Text" options={['plain', 'watermarked', '25% edited', '50% edited'] as WmCase[]} value={c} onChange={setC} />}>
      <WatermarkScene c={c} />
    </Movie3D>
  );
}
