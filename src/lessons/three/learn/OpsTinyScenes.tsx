/** Scenes for lc-edge-and-tinyml-architecture: arena planning, depthwise-separable MACs, INT8 quantization. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Bars, Plot2D, Stick, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { LAYERS, TENSORS, convMacs, naiveKB, planArena, quantize } from './OpsTinySim';

const TC = ['#64748b', '#2563eb', '#16a34a', '#d97706', '#db2777', '#7c3aed'];

/* ---------- 1. arena ---------- */
function ArenaScene({ planned }: { planned: boolean }) {
  const t = useSceneTime();
  const plan = planArena();
  let acc = 0;
  const naive = TENSORS.map((x) => { const o = acc; acc += x.kb; return { ...x, offset: o }; });
  const rows = planned ? plan.placed : naive;
  const k = Math.floor(seg(t, 0.3, 3.5) * rows.length + 0.001);
  const sx = 1.5, sy = 3.6 / 90, x0 = -3.6, y0 = -1.8;
  const peak = planned ? plan.peak : naiveKB();
  return (
    <group>
      {LAYERS.map((l, i) => <Label key={`L${i}`} position={[x0 + (i + 0.5) * sx, y0 - 0.25, 0]} size={0.12} color="#475569">{l.name}</Label>)}
      {[0, 24, 48, 72].map((v) => <Label key={`y${v}`} position={[x0 - 0.3, y0 + v * sy, 0]} size={0.12} color="#64748b">{`${v} KB`}</Label>)}
      {rows.slice(0, k).map((r) => {
        const ci = TENSORS.findIndex((x) => x.name === r.name);
        const w = (r.last - r.first + 1) * sx;
        return (
          <group key={r.name}>
            <mesh position={[x0 + (r.first - 1) * sx + w / 2, y0 + (r.offset + r.kb / 2) * sy, 0]}>
              <boxGeometry args={[w - 0.06, r.kb * sy - 0.04, 0.1]} /><meshStandardMaterial color={TC[ci]} transparent opacity={0.85} />
            </mesh>
            {r.kb >= 8 && <Label position={[x0 + (r.first - 1) * sx + w / 2, y0 + (r.offset + r.kb / 2) * sy, 0.1]} size={0.12} color="#ffffff">{`${r.name} ${r.kb} KB`}</Label>}
          </group>
        );
      })}
      <Label position={[0, 2.0, 0]} size={0.16} color={planned ? '#15803d' : '#dc2626'}>{`peak arena: ${peak} KB of a 128 KB MCU`}</Label>
      <Label position={[3.6, 1.0, 0]} size={0.12} color="#475569">{planned ? 'tensors that are never alive together share offsets' : 'every tensor gets its own space'}</Label>
    </group>
  );
}
export function ArenaMovie() {
  const [p, setP] = useState(true);
  return (
    <Movie3D key={String(p)} duration={4} camera={[0, 0.2, 9.6]} caption={() => 'Activation memory: x = layer step when a tensor is alive, y = its offset in the static arena'}
      controls={<Pills label="Layout" options={[false, true]} value={p} onChange={setP} fmt={(v) => (v ? 'lifetime-planned' : 'one buffer per tensor')} />}>
      <ArenaScene planned={p} />
    </Movie3D>
  );
}

/* ---------- 2. MACs ---------- */
function MacScene({ c }: { c: number }) {
  const t = useSceneTime();
  const m = convMacs(32, 32, c, c);
  return (
    <group>
      <Bars values={[m.standard / 1e6, m.separable / 1e6]} labels={['standard 3×3 conv', 'depthwise 3×3 + pointwise 1×1']} x={0} y={-1.8} width={1.4} gap={2.2} maxH={3.2}
        colors={['#dc2626', '#16a34a']} grow={seg(t, 0.2, 1.5)} fmt={(v) => `${v.toFixed(2)} M MACs`} />
      <Label position={[0, 2.0, 0]} size={0.16} color="#334155">{`${c} → ${c} channels on a 32×32 map: ${m.ratio.toFixed(2)}× fewer multiply-accumulates`}</Label>
    </group>
  );
}
export function MacMovie() {
  const [c, setC] = useState(32);
  return (
    <Movie3D key={c} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Ratio = 1 / (1/C_out + 1/K²): approaches 9× for 3×3 kernels as channels grow'}
      controls={<Pills label="Channels" options={[8, 32, 128, 512]} value={c} onChange={setC} fmt={(v) => `${v} channels`} />}>
      <MacScene c={c} />
    </Movie3D>
  );
}

/* ---------- 3. INT8 ---------- */
const QF: Frame = { ox: -3.8, oy: 0.2, sx: 7.4 / 30, sy: 1.6 / 0.12, xMax: 30, yMin: -0.12, yMax: 0.12 };
function QuantScene() {
  const t = useSceneTime();
  const q = useMemo(() => quantize(), []);
  const k = Math.floor(seg(t, 0.2, 3.5) * 30);
  return (
    <group>
      <Plot2D f={QF} xTicks={[10, 20, 30]} yTicks={[-0.1, 0, 0.1]} xLabel="first 30 weights" grid={false} />
      {q.w.slice(0, k).map((v, i) => (
        <group key={`w${i}`}>
          <Ball position={fp(QF, i + 1, v)} r={0.05} color="#2563eb" />
          <Stick f={QF} x={i + 1} y1={v} y2={q.deq[i]} color="#dc2626" />
          <Label position={fp(QF, i + 1, -0.135)} size={0.11} color="#7c3aed">{String(q.q[i])}</Label>
        </group>
      ))}
      <Label position={[0, 2.25, 0]} size={0.14} color="#334155">{`scale = max|w| / 127 = ${q.scale.toExponential(3)}; int8 value shown under each weight`}</Label>
      <Label position={[0, -2.2, 0]} size={0.14} color="#475569">{`1,000 weights: max error ${q.maxErr.toExponential(2)} (= scale/2), RMS error ${((q.rmsErr / q.rms) * 100).toFixed(2)}% of RMS weight, 4× less Flash`}</Label>
    </group>
  );
}
export function QuantMovie() {
  return (
    <Movie3D duration={4} camera={[0, 0.2, 9.6]} caption={() => 'INT8: w ≈ scale × q with q an integer in [−127, 127]'}>
      <QuantScene />
    </Movie3D>
  );
}
