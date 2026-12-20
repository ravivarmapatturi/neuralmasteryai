/** Neural network fundamentals on the neighbourhood houses (nnHouses.ts): one neuron fails on a middle group, a small network succeeds. */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import { Color } from 'three';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard } from '../iso';
import { Arrow, FlowDots } from '../kit/arch';
import { Frame, Pills, type Box } from './ml1Plot';
import { PTS, toZ } from './clusterHouses';
import { BASELINE, FINAL, forward, HIDDEN, NEURON, SNAPS, Y } from './nnHouses';

const B: Box = { x0: -4.4, y0: -1.8, w: 5.2, h: 3.8, xr: [30, 230], yr: [30, 120] };
const X = (s: number) => B.x0 + ((s - 30) / 200) * B.w, Yp = (p: number) => B.y0 + ((p - 30) / 90) * B.h;
const yes = new Color('#bbf7d0'), no = new Color('#f1f5f9');
function ProbMap({ p }: { p: (z: number[]) => number }) {
  const cells = useMemo(() => { const out: { x: number; y: number; c: Color }[] = []; const NX = 40, NY = 30; for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const s = 30 + (i + 0.5) * 5, q = 30 + (j + 0.5) * 3; out.push({ x: B.x0 + ((i + 0.5) / NX) * B.w, y: B.y0 + ((j + 0.5) / NY) * B.h, c: no.clone().lerp(yes, p(toZ(s, q))) }); } return out; }, [p]);
  return <group>{cells.map((c, i) => <mesh key={i} position={[c.x, c.y, -0.02]}><planeGeometry args={[B.w / 40, B.h / 30]} /><meshBasicMaterial color={c.c} /></mesh>)}</group>;
}
function Points() {
  return <group>{PTS.map((p, i) => <mesh key={i} position={[X(p.size), Yp(p.ppm), 0.05]}><circleGeometry args={[0.05, 10]} /><meshBasicMaterial color={Y[i] ? '#16a34a' : '#94a3b8'} /></mesh>)}</group>;
}
function Axes({ title }: { title: string }) {
  return (<group><Frame b={B} title={title} /><Label position={[B.x0 + B.w / 2, B.y0 - 0.25, 0]} size={0.12} color="#475569">size (m²)</Label><Label position={[B.x0 - 0.15, B.y0 + B.h / 2, 0]} size={0.12} color="#475569" anchorX="right">₹k per m²</Label></group>);
}
/** the line where w·z + b = 0, clipped to the plot: z is linear in the raw units, so the line is straight there too */
function ZLine({ w, b, color }: { w: number[]; b: number; color: string }) {
  const f = (sz: number, pp: number) => { const z = toZ(sz, pp); return w[0] * z[0] + w[1] * z[1] + b; };
  const corners: [number, number][] = [[30, 30], [230, 30], [230, 120], [30, 120]];
  const pts: Vec3[] = [];
  for (let k = 0; k < 4; k++) {
    const [s1, p1] = corners[k], [s2, p2] = corners[(k + 1) % 4], f1 = f(s1, p1), f2 = f(s2, p2);
    if (f1 === f2 || (f1 > 0) === (f2 > 0)) continue;
    const u = f1 / (f1 - f2); pts.push([X(s1 + u * (s2 - s1)), Yp(p1 + u * (p2 - p1)), 0.04]);
  }
  return pts.length >= 2 ? <Line points={pts.slice(0, 2)} color={color} lineWidth={2.4} /> : null;
}

function NeuronScene() {
  return (
    <group>
      <Axes title="one neuron: p = σ(w₁·size + w₂·price + b)" />
      <ProbMap p={NEURON.p} />
      <Points />
      <ZLine w={NEURON.w} b={NEURON.b} color="#dc2626" />
      <DataCard position={[3.6, 0.7, 0]} title="one straight line" tone="rose" rows={['green: new towers (the middle)', 'one neuron = one straight cut', `accuracy ${Math.round(NEURON.acc * 100)}%`, `always saying "no": ${Math.round(BASELINE * 100)}%`]} />
    </group>
  );
}

function NetScene({ snap }: { snap: number }) {
  const S = SNAPS[snap];
  const p = useMemo(() => (z: number[]) => forward(S.net, z).p, [S]);
  return (
    <group>
      <Axes title={`a 2-${HIDDEN}-1 network after ${S.epoch} epochs`} />
      <ProbMap p={p} />
      <Points />
      <DataCard position={[3.6, 0.7, 0]} title={`epoch ${S.epoch}`} tone="green" rows={['green area: P(new towers) > 0.5', `loss ${S.loss.toFixed(3)}`, `accuracy ${Math.round(S.acc * 100)}%`, 'gradient descent + backprop']} />
    </group>
  );
}

function HiddenScene() {
  const t = useSceneTime();
  const k = Math.min(HIDDEN, Math.floor(seg(t, 0.3, 3.0) * (HIDDEN + 1)));
  const cols = ['#2563eb', '#ea580c', '#7c3aed'];
  const p = useMemo(() => (z: number[]) => forward(FINAL.net, z).p, []);
  return (
    <group>
      <Axes title="each hidden neuron draws one line" />
      {k >= HIDDEN && <ProbMap p={p} />}
      <Points />
      {FINAL.net.W1.slice(0, k).map((w, j) => <ZLine key={j} w={w} b={FINAL.net.b1[j]} color={cols[j]} />)}
      <DataCard position={[3.6, 0.7, 0]} title={`${k} of ${HIDDEN} hidden neurons`} tone="violet" rows={['hidden neuron = one cut', 'two cuts fence in the middle;', 'neuron 1\'s line lies off the', 'plot: it is always "off"']} />
    </group>
  );
}

/** the network diagram with one house flowing through it */
function DiagramScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.3, 1.0)), f1 = seg(t, 1.0, 2.0), b = ease(seg(t, 2.0, 2.5)), f2 = seg(t, 2.5, 3.4), c = ease(seg(t, 3.4, 3.9));
  const i = Y.findIndex((v) => v === 1);
  const z = toZ(PTS[i].size, PTS[i].ppm), { h, p } = forward(FINAL.net, z);
  const inP: Vec3[] = [[-4.1, 0.8, 0], [-4.1, -0.8, 0]], hP: Vec3[] = [[-1.4, 1.4, 0], [-1.4, 0, 0], [-1.4, -1.4, 0]], oP: Vec3 = [1.3, 0, 0];
  const node = (pos: Vec3, label: string, val: string, on: number, col: string, key: string) => (
    <group key={key} position={pos}>
      <mesh><circleGeometry args={[0.42, 32]} /><meshBasicMaterial color={on > 0.5 ? col : '#f1f5f9'} /></mesh>
      <mesh position={[0, 0, -0.01]}><circleGeometry args={[0.46, 32]} /><meshBasicMaterial color="#334155" /></mesh>
      <Label position={[0, 0.08, 0.05]} size={0.12} color="#0f172a">{label}</Label>
      {on > 0.5 && <Label position={[0, -0.16, 0.05]} size={0.13} color="#0f172a">{val}</Label>}
    </group>
  );
  return (
    <group>
      {inP.map((ip, a2) => hP.map((hp, j) => {
        const w = FINAL.net.W1[j][a2], col = w >= 0 ? '#2563eb' : '#dc2626';
        const d = [hp[0] - ip[0], hp[1] - ip[1]], L2 = Math.hypot(d[0], d[1]), u = [d[0] / L2, d[1] / L2];
        const from: Vec3 = [ip[0] + u[0] * 0.48, ip[1] + u[1] * 0.48, 0], to: Vec3 = [hp[0] - u[0] * 0.48, hp[1] - u[1] * 0.48, 0];
        return (
          <group key={`${a2}${j}`}>
            <Arrow from={from} to={to} color={col} width={1 + Math.abs(w) * 0.9} head={0.09} />
            <Label position={[from[0] + (to[0] - from[0]) * (a2 === 0 ? 0.22 : 0.4), from[1] + (to[1] - from[1]) * (a2 === 0 ? 0.22 : 0.4) + 0.12, 0.02]} size={0.09} color={col}>{w.toFixed(1)}</Label>
            <FlowDots from={from} to={to} u={f1} n={1} color={col} />
          </group>
        );
      }))}
      {hP.map((hp, j) => {
        const w = FINAL.net.W2[j], col = w >= 0 ? '#2563eb' : '#dc2626';
        const d = [oP[0] - hp[0], oP[1] - hp[1]], L2 = Math.hypot(d[0], d[1]), u = [d[0] / L2, d[1] / L2];
        const from: Vec3 = [hp[0] + u[0] * 0.48, hp[1] + u[1] * 0.48, 0], to: Vec3 = [oP[0] - u[0] * 0.48, oP[1] - u[1] * 0.48, 0];
        return (
          <group key={`o${j}`}>
            <Arrow from={from} to={to} color={col} width={1 + Math.abs(w) * 0.5} head={0.09} />
            <Label position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 0.16, 0.02]} size={0.1} color={col}>{w.toFixed(1)}</Label>
            <FlowDots from={from} to={to} u={f2} n={1} color={col} />
          </group>
        );
      })}
      {node(inP[0], 'size', `${Math.round(PTS[i].size)} m²`, a, '#dbeafe', 'i0')}
      {node(inP[1], 'price/m²', `${Math.round(PTS[i].ppm)}k`, a, '#dbeafe', 'i1')}
      {hP.map((hp, j) => node(hp, `h${j + 1}`, h[j].toFixed(2), b, '#ede9fe', `h${j}`))}
      {node(oP, 'output', `p = ${p.toFixed(2)}`, c, '#bbf7d0', 'o')}
      <Label position={[-2.7, 2.3, 0]} size={0.12} color="#475569">{'each hidden neuron: tanh(w₁·x₁ + w₂·x₂ + b)'}</Label>
      <Label position={[0.0, -2.1, 0]} size={0.12} color="#475569">{'output: σ(sum of weighted hidden values + b)'}</Label>
      <DataCard position={[4.0, 1.5, 0]} title="forward pass, one house" tone="green" rows={['inputs (standardized)', '→ 3 hidden values', `→ P(new towers) = ${p.toFixed(2)}`, 'blue = positive weight, red = negative', 'thicker = larger weight']} />
    </group>
  );
}

const mv = (node: React.ReactNode, dur: number, cap: string, controls?: React.ReactNode, key?: string | number) => (
  <Movie3D key={key} duration={dur} camera={[0, 0, 9.6]} fit={5.8} caption={() => cap} controls={controls}>{node}</Movie3D>
);
export const NeuronMovie = () => mv(<NeuronScene />, 1.2, 'A single neuron can only draw one straight boundary');
export const DiagramMovie = () => mv(<DiagramScene />, 4.2, 'Values flow left to right: inputs → hidden layer → output');
const EP = [0, 1, 2, 3, 5] as const;
export function TrainMovie({ start = 0 }: { start?: number }) {
  const [s, setS] = useState<number>(start);
  return mv(<NetScene snap={s} />, 1, 'Training reshapes the green region', <Pills label="Epoch" opts={EP} value={s as (typeof EP)[number]} set={setS} name={(v) => String(SNAPS[v].epoch)} />, s);
}
export const HiddenMovie = () => mv(<HiddenScene />, 3.4, 'Each hidden neuron is one straight cut');
