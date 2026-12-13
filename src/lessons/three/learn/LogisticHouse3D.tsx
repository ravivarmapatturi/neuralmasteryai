/**
 * Logistic regression on the listings of logisticHouses.ts: did a house sell within 30 days, given how far its asking
 * price is above or below the fair price? Isometric houses for the data, plots for the mechanism. Numbers come from code.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard, IsoFloor, ISO, ISO_CAMERA } from '../iso';
import { Curve, Dots, Frame, Pills, type Box } from './ml1Plot';
import { ALL, boundaryAsk, confusion, FIT_L, GD_RUNS, LINE, LISTINGS, LRS, sigmoid, THRESHOLDS, TRAIN } from './logisticHouses';

const FAST = ISO.green, SLOW = ISO.rose;
const toneOf = (fast: number) => (fast ? FAST : SLOW);
const f2 = (v: number) => v.toFixed(2), pct = (v: number) => `${Math.round(v * 100)}%`;

function House({ position, fast, label, s = 0.7 }: { position: Vec3; fast: number; label?: string; s?: number }) {
  const { fill, edge } = toneOf(fast);
  return (
    <group position={position} scale={s}>
      <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.8, 0.6, 0.8]} /><meshStandardMaterial color={fill} roughness={0.75} /><Edges color={edge} /></mesh>
      <mesh position={[0, 0.82, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.66, 0.45, 4]} /><meshStandardMaterial color="#e2e8f0" /><Edges color={edge} /></mesh>
      <mesh position={[0.62, 0.55, 0]}><boxGeometry args={[0.04, 1.1, 0.04]} /><meshStandardMaterial color="#475569" /></mesh>
      <mesh position={[0.62, 1.0, 0.2]}><boxGeometry args={[0.02, 0.3, 0.4]} /><meshStandardMaterial color={fast ? '#16a34a' : '#e11d48'} /></mesh>
      {label && <Label position={[0, -0.38 / s, 0.6]} size={0.11 / s} color="#0f172a">{label}</Label>}
    </group>
  );
}

function DataScene() {
  const t = useSceneTime();
  return (
    <group position={[0, 0.9, -0.5]}>
      <IsoFloor w={13} d={6.5} />
      {LISTINGS.map((l, i) => {
        const a = ease(seg(t, i * 0.08, i * 0.08 + 0.5));
        const pos: Vec3 = [-4.4 + (i % 5) * 2.2, 0, -2.4 + Math.floor(i / 5) * 1.6];
        return a > 0 && <group key={l.id} scale={a}><House position={pos} fast={l.fast} label={`${l.gap > 0 ? '+' : ''}${l.gap} L`} /></group>;
      })}
    </group>
  );
}

const G: Box = { x0: -4.6, y0: -2.0, w: 6.0, h: 3.6, xr: [-11, 11], yr: [-0.35, 1.35] };
const gy = (v: number) => G.y0 + ((v - G.yr[0]) / (G.yr[1] - G.yr[0])) * G.h;
const gx = (v: number) => G.x0 + ((v - G.xr[0]) / (G.xr[1] - G.xr[0])) * G.w;
const pts = TRAIN.map((l) => ({ x: l.gap, y: l.fast }));
const ptColor = (i: number) => toneOf(TRAIN[i].fast).edge;
function Guides() {
  return (
    <group>
      {[0, 1].map((v) => <Line key={v} points={[[G.x0, gy(v), 0.01], [G.x0 + G.w, gy(v), 0.01]]} color="#cbd5e1" lineWidth={1} dashed dashSize={0.1} gapSize={0.07} />)}
      <Label position={[G.x0 - 0.15, gy(1), 0]} size={0.12} color={FAST.edge} anchorX="right">1 = sold fast</Label>
      <Label position={[G.x0 - 0.15, gy(0), 0]} size={0.12} color={SLOW.edge} anchorX="right">0 = slow</Label>
    </group>
  );
}

function LineFailScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.3, 1.8));
  const lo = LINE.w * 11 + LINE.b, hi = LINE.w * -11 + LINE.b;
  return (
    <group>
      <Frame b={G} title="A straight line on yes/no labels" xl="price gap (₹ lakh): asking − fair price" />
      <Guides />
      <Dots b={G} pts={pts} r={0.09} colorOf={ptColor} />
      <Curve b={G} f={(x) => LINE.w * x + LINE.b} color="#ea580c" to={lerp(-11, 11, a)} />
      <DataCard position={[3.5, 0.5, 0]} title="what goes wrong" tone="amber"
        rows={[`at gap −11: ŷ = ${f2(hi)}`, `at gap +11: ŷ = ${f2(lo)}`, 'not a probability', 'outliers tilt the line']} />
    </group>
  );
}

function SigmoidScene() {
  const t = useSceneTime();
  const g = lerp(-8, 8, ease(seg(t, 0.4, 4)));
  const p = sigmoid(FIT_L.w * g + FIT_L.b);
  return (
    <group>
      <Frame b={G} title={`p(sold fast) = σ(${f2(FIT_L.w)} × gap + ${f2(FIT_L.b)})`} xl="price gap (₹ lakh)" />
      <Guides />
      <Dots b={G} pts={pts} r={0.09} colorOf={ptColor} />
      <Curve b={G} f={(x) => sigmoid(FIT_L.w * x + FIT_L.b)} color="#7c3aed" />
      <Line points={[[gx(g), gy(0), 0.05], [gx(g), gy(p), 0.05], [G.x0, gy(p), 0.05]]} color="#7c3aed" lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
      <mesh position={[gx(g), gy(p), 0.08]}><sphereGeometry args={[0.1, 14, 12]} /><meshStandardMaterial color="#7c3aed" /></mesh>
      <DataCard position={[3.6, 0.5, 0]} title="score → probability" tone="violet"
        rows={[`gap = ${g.toFixed(1)} L`, `score z = ${f2(FIT_L.w * g + FIT_L.b)}`, `p = σ(z) = ${pct(p)}`]} />
    </group>
  );
}

function GDScene({ lr }: { lr: number }) {
  const t = useSceneTime();
  const hist = GD_RUNS.find((r) => r.lr === lr)!.hist;
  const k = Math.min(hist.length - 1, Math.floor(seg(t, 0.2, 5.6) * hist.length));
  const h = hist[k];
  const L: Box = { x0: 2.4, y0: -2.0, w: 2.4, h: 2.0, xr: [0, hist.length - 1], yr: [0.4, 0.75] };
  return (
    <group>
      <Frame b={{ ...G, w: 5.6 }} title={`step ${k}: p = σ(${f2(h.w)} × gap + ${f2(h.b)})`} xl="price gap (₹ lakh)" />
      <Guides />
      <Dots b={{ ...G, w: 5.6 }} pts={pts} r={0.09} colorOf={ptColor} />
      <Curve b={{ ...G, w: 5.6 }} f={(x) => sigmoid(h.w * x + h.b)} color="#7c3aed" />
      <Frame b={L} title={`log loss ${h.loss.toFixed(3)}`} xl="step" />
      <Line points={hist.slice(0, k + 1).map((p, i) => [L.x0 + (i / (hist.length - 1)) * L.w, L.y0 + ((Math.min(0.75, p.loss) - 0.4) / 0.35) * L.h, 0.04] as Vec3)} color="#7c3aed" lineWidth={2.4} />
    </group>
  );
}

function ThresholdScene({ th }: { th: number }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.2));
  const c = confusion(ALL, th);
  const thGap = (Math.log(th / (1 - th)) - FIT_L.b) / FIT_L.w;
  const all = ALL.map((l) => ({ x: l.gap, y: l.fast }));
  return (
    <group>
      <Frame b={{ ...G, w: 5.6 }} title={`threshold ${th}: say "fast" when p ≥ ${th}`} xl="price gap (₹ lakh)" />
      <Guides />
      <Curve b={{ ...G, w: 5.6 }} f={(x) => sigmoid(FIT_L.w * x + FIT_L.b)} color="#7c3aed" />
      <Line points={[[G.x0, gy(th), 0.04], [G.x0 + 5.6, gy(th), 0.04]]} color="#0f172a" lineWidth={1.6} />
      <Line points={[[G.x0 + ((thGap + 11) / 22) * 5.6, gy(-0.35), 0.04], [G.x0 + ((thGap + 11) / 22) * 5.6, gy(1.35), 0.04]]} color="#0f172a" lineWidth={1} dashed dashSize={0.08} gapSize={0.06} />
      <Dots b={{ ...G, w: 5.6 }} pts={all} r={0.09} colorOf={(i) => toneOf(ALL[i].fast).edge} scaleOf={(i) => ((ALL[i].gap <= thGap ? 1 : 0) === ALL[i].fast ? 1 : 1.5) * a} />
      <DataCard position={[3.6, 0.4, 0]} title="all 20 listings" tone="slate"
        rows={[`TP ${c.tp} · FP ${c.fp}`, `FN ${c.fn} · TN ${c.tn}`, `precision ${pct(c.precision)}`, `recall ${pct(c.recall)}`, `accuracy ${pct(c.acc)}`]} />
    </group>
  );
}

const S: Box = { x0: -4.6, y0: -1.7, w: 6.0, h: 3.4, xr: [50, 200], yr: [20, 110] };
function BoundaryScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.4, 2));
  return (
    <group>
      <Frame b={S} title="Two raw features: size and asking price" xl="size (m²)" yl="asking ₹ L" />
      <Curve b={S} f={(x) => boundaryAsk(x)} color="#7c3aed" to={lerp(50, 200, a)} />
      <Dots b={S} pts={LISTINGS.map((l) => ({ x: l.size, y: l.ask }))} r={0.09} colorOf={(i) => toneOf(LISTINGS[i].fast).edge} />
      <Label position={[S.x0 + 1.0, S.y0 + S.h - 0.35, 0.05]} size={0.13} color={SLOW.edge}>overpriced → slow</Label>
      <Label position={[S.x0 + S.w - 1.3, S.y0 + 0.45, 0.05]} size={0.13} color={FAST.edge}>underpriced → fast</Label>
      <DataCard position={[3.7, 0.5, 0]} title="decision boundary" tone="violet" rows={['p = 0.5 where', 'w₁·size + w₂·ask + b = 0', 'a straight line']} />
    </group>
  );
}

export function ListingsMovie() {
  return <Movie3D duration={2.4} camera={ISO_CAMERA} fit={8} caption={() => 'Green flag: sold within 30 days. Red flag: did not. Label under each house: its price gap.'}><DataScene /></Movie3D>;
}
export function LineFailMovie() {
  return <Movie3D duration={2.2} camera={[0, 0, 9.6]} fit={5.6} caption={() => 'Linear regression predicts numbers below 0 and above 1'}><LineFailScene /></Movie3D>;
}
export function SigmoidMovie() {
  return <Movie3D duration={4.4} camera={[0, 0, 9.6]} fit={5.6} caption={() => 'The sigmoid squashes any score into a probability between 0 and 1'}><SigmoidScene /></Movie3D>;
}
export function LogGDMovie() {
  const [lr, setLr] = useState<number>(LRS[1]);
  return (
    <Movie3D key={lr} duration={6} camera={[0, 0, 9.6]} fit={6.2} caption={() => 'Gradient descent on log loss: the S-curve tilts to fit the labels'}
      controls={<Pills label="Learning rate" opts={LRS} value={lr as (typeof LRS)[number]} set={setLr} name={(v) => `α = ${v}`} />}>
      <GDScene lr={lr} />
    </Movie3D>
  );
}
export function ThresholdMovie() {
  const [th, setTh] = useState<number>(0.5);
  return (
    <Movie3D key={th} duration={1.6} camera={[0, 0, 9.6]} fit={6.2} caption={() => 'Big dots are mistakes at this threshold'}
      controls={<Pills label="Threshold" opts={THRESHOLDS} value={th as (typeof THRESHOLDS)[number]} set={setTh} name={(v) => `${v}`} />}>
      <ThresholdScene th={th} />
    </Movie3D>
  );
}
export function BoundaryMovie2() {
  return <Movie3D duration={2.4} camera={[0, -0.3, 9.6]} fit={5.8} caption={() => 'With two features the p = 0.5 line splits the plane'}><BoundaryScene /></Movie3D>;
}
