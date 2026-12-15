/** DL/LLM interpretability: saturated gradients vs integrated gradients, probe vs ablation, superposition and a trained SAE. */
import { useMemo, useState } from 'react';
import Movie3D, { lerp, seg, useSceneTime } from '../Movie3D';
import { Arrow, Ball, Bars, Curve, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills, Rule } from './CsxKit';
import { SAMPLES, TOKENS, ablate, attributions, outputHead, pathF, probe, trainSae, type Ablate } from './CsxDlInterpSim';

const AF: Frame = { ox: -4.1, oy: -1.4, sx: 3.4, sy: 2.8, xMin: 0, xMax: 1, yMin: 0, yMax: 1 };
type Method = 'gradient × input' | 'integrated gradients';
function IgScene({ m }: { m: Method }) {
  const t = useSceneTime();
  const a = attributions();
  const vals = m === 'gradient × input' ? a.sal : a.ig;
  const sweep = m === 'integrated gradients' ? seg(t, 0, 1.4) : 1;
  return (
    <group>
      <Plot2D f={AF} xTicks={[0.5, 1]} yTicks={[0.5, 1]} xLabel="α along baseline → input" yLabel="F" />
      <Curve f={AF} fn={pathF} draw={sweep} color="#7c3aed" />
      <Ball position={fp(AF, 1, a.fx, 0.05)} r={0.1} color="#dc2626" />
      <Label position={fp(AF, 0.74, 0.45, 0.05)} size={0.12} color="#dc2626">flat near α = 1: gradient ≈ 0</Label>
      <Bars values={vals} labels={['x1', 'x2', 'x3']} x={2.3} y={-1.3} width={0.6} gap={0.35} maxH={2.6} scaleMax={0.6} colors={['#2563eb', '#16a34a', '#f59e0b']} grow={seg(t, 0.4, 1.4)} fmt={(v) => v.toFixed(3)} />
      <Label position={[2.3, 1.75, 0]} size={0.14} color="#1e293b">{`${m}: sum ${(m === 'gradient × input' ? a.salSum : a.igSum).toFixed(3)}`}</Label>
      <Label position={[2.3, 1.42, 0]} size={0.13} color="#475569">{`F(x) − F(0) = ${a.gap.toFixed(3)}`}</Label>
      <Label position={[2.3, -1.95, 0]} size={0.12} color="#475569">weights 3, 2, 0.5 on x1, x2, x3</Label>
      <Label position={[0, -2.3, 0]} size={0.13} color="#475569">{m === 'integrated gradients' ? '40-step midpoint sum of gradients along the whole path' : 'one gradient, taken where the sigmoid is already flat'}</Label>
    </group>
  );
}
export function IgMovie() {
  const [m, setM] = useState<Method>('gradient × input');
  return (
    <Movie3D key={m} duration={1.8} camera={[0, 0, 10.4]} caption={() => 'F(x) = sigmoid(3x1 + 2x2 + 0.5x3 − 2) at a saturated input'}
      controls={<Pills label="Attribution" options={['gradient × input', 'integrated gradients'] as Method[]} value={m} onChange={setM} />}>
      <IgScene m={m} />
    </Movie3D>
  );
}

const HF: Frame = { ox: -3.9, oy: -2.3, sx: 1.35, sy: 1.35, xMin: -1.4, xMax: 1.4, yMin: -1.4, yMax: 1.4 };
type ProbeView = 'probe plural' | Exclude<Ablate, 'none'>;
function ProbeScene({ view }: { view: ProbeView }) {
  const t = useSceneTime();
  const p = probe();
  const k = view === 'probe plural' ? 0 : seg(t, 0.4, 1.4);
  const which: Ablate = view === 'probe plural' ? 'none' : view;
  const ab = ablate(which);
  return (
    <group>
      <Rule a={[fp(HF, -1.4, 0)[0], fp(HF, -1.4, 0)[1]]} b={[fp(HF, 1.4, 0)[0], fp(HF, 1.4, 0)[1]]} color="#cbd5e1" />
      <Rule a={[fp(HF, 0, -1.4)[0], fp(HF, 0, -1.4)[1]]} b={[fp(HF, 0, 1.4)[0], fp(HF, 0, 1.4)[1]]} color="#cbd5e1" />
      <Label position={fp(HF, 1.4, -0.18)} size={0.12} color="#475569" anchorX="right">plural dir</Label>
      <Label position={fp(HF, 0.08, 1.5)} size={0.12} color="#475569" anchorX="left">sentiment dir</Label>
      {TOKENS.map((tk, i) => {
        const h0 = which === 'plural direction' ? lerp(tk.h[0], 0, k) : tk.h[0];
        const h1 = which === 'sentiment direction' ? lerp(tk.h[1], 0, k) : tk.h[1];
        const flipped = k >= 1 && outputHead(which === 'plural direction' ? [0, tk.h[1]] : which === 'sentiment direction' ? [tk.h[0], 0] : tk.h) !== outputHead(tk.h);
        return <Ball key={`t${i}`} position={fp(HF, h0, h1, 0.05)} r={0.07} color={view === 'probe plural' ? (tk.plural ? '#2563eb' : '#f59e0b') : flipped ? '#dc2626' : tk.pos ? '#16a34a' : '#64748b'} />;
      })}
      <group position={[2.6, 1.2, 0]}>
        {view === 'probe plural' ? (
          <>
            <Label position={[0, 0, 0]} size={0.15} color="#1e293b">{`linear probe accuracy: ${(p.acc * 100).toFixed(0)}%`}</Label>
            <Label position={[0, -0.4, 0]} size={0.13} color="#475569">blue plural, amber singular</Label>
            <Label position={[0, -0.8, 0]} size={0.13} color="#475569">the information is present...</Label>
          </>
        ) : (
          <>
            <Label position={[0, 0, 0]} size={0.15} color="#1e293b">{`zero the ${view}`}</Label>
            <Label position={[0, -0.4, 0]} size={0.15} color={ab.flips ? '#dc2626' : '#15803d'}>{`output flips: ${ab.flips} of ${TOKENS.length}`}</Label>
            <Label position={[0, -0.8, 0]} size={0.13} color="#475569">{ab.flips ? 'the output head depends on it' : '...but the output never uses it'}</Label>
          </>
        )}
      </group>
    </group>
  );
}
export function ProbeMovie() {
  const [v, setV] = useState<ProbeView>('probe plural');
  return (
    <Movie3D key={v} duration={1.8} camera={[0, 0, 10.4]} caption={() => 'The head reads only the sentiment direction'}
      controls={<Pills label="Experiment" options={['probe plural', 'plural direction', 'sentiment direction'] as ProbeView[]} value={v} onChange={setV} fmt={(o) => (o === 'probe plural' ? 'probe plural' : `ablate ${o.split(' ')[0]}`)} />}>
      <ProbeScene view={v} />
    </Movie3D>
  );
}

const SF: Frame = { ox: -4.4, oy: -2.4, sx: 1.4, sy: 1.4, xMin: -1.4, xMax: 1.4, yMin: -1.4, yMax: 1.4 };
const FC = ['#2563eb', '#16a34a', '#dc2626'];
function SaeScene({ trained }: { trained: boolean }) {
  const t = useSceneTime();
  const s = useMemo(() => trainSae(trained ? 600 : 0), [trained]);
  const o = fp(SF, 0, 0, 0.1);
  const g = seg(t, 0.2, 1.0);
  return (
    <group>
      <Rule a={[fp(SF, -1.4, 0)[0], o[1]]} b={[fp(SF, 1.4, 0)[0], o[1]]} color="#cbd5e1" />
      <Rule a={[o[0], fp(SF, 0, -1.4)[1]]} b={[o[0], fp(SF, 0, 1.4)[1]]} color="#cbd5e1" />
      <Label position={fp(SF, 1.4, -0.2)} size={0.12} color="#475569" anchorX="right">neuron 1</Label>
      <Label position={fp(SF, 0.08, 1.5)} size={0.12} color="#475569" anchorX="left">neuron 2</Label>
      {SAMPLES.map((sm, i) => <Ball key={`s${i}`} position={fp(SF, sm.h[0], sm.h[1], 0.05)} r={0.06} color={FC[sm.f]} />)}
      {s.E.map((e, k) => {
        const n = Math.hypot(e[0], e[1]) || 1;
        return <Arrow key={`e${k}`} from={o} to={[o[0] + (e[0] / n) * 1.6 * g, o[1] + (e[1] / n) * 1.6 * g, 0.15]} color="#0f172a" width={2.5} head={0.16} />;
      })}
      <group position={[1.4, 1.4, 0]}>
        <Label position={[0, 0, 0]} size={0.14} color="#1e293b" anchorX="left">3 features, 2 neurons: each neuron is</Label>
        <Label position={[0, -0.32, 0]} size={0.14} color="#1e293b" anchorX="left">active for 2-3 features (polysemantic)</Label>
        <Label position={[0, -0.85, 0]} size={0.14} color="#334155" anchorX="left">{trained ? 'SAE after 600 gradient steps:' : 'SAE before training:'}</Label>
        <Label position={[0, -1.2, 0]} size={0.14} color={s.recovered > 0.95 ? '#15803d' : '#dc2626'} anchorX="left">{`one-feature-per-unit match ${(s.recovered * 100).toFixed(0)}%`}</Label>
        <Label position={[0, -1.55, 0]} size={0.14} color="#334155" anchorX="left">{`reconstruction MSE ${s.mse.toFixed(3)}`}</Label>
        <Label position={[0, -2.1, 0]} size={0.12} color="#475569" anchorX="left">arrows = the SAE's 3 dictionary directions</Label>
      </group>
    </group>
  );
}
export function SaeMovie() {
  const [tr, setTr] = useState(false);
  return (
    <Movie3D key={String(tr)} duration={1.4} camera={[0, 0, 10.4]} caption={() => 'Three sparse features in two neurons'}
      controls={<Pills label="SAE" options={['before training', 'after training']} value={tr ? 'after training' : 'before training'} onChange={(v) => setTr(v === 'after training')} />}>
      <SaeScene trained={tr} />
    </Movie3D>
  );
}
