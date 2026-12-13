/**
 * Linear regression on one running example (housePrices.ts): 15 houses → split → guess lines → errors →
 * gradient descent → evaluation on new houses. Isometric houses for the data steps, a clean plot for the maths.
 * Every number on screen is computed from the example.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard, IsoFloor, ISO, ISO_CAMERA } from '../iso';
import { Frame, Dots, Curve, Pills, type Box } from './ml1Plot';
import { ERR, FIT, GD_RUNS, GUESSES, HOUSES, LRS, partOf, SPLIT, TEST, TRAIN, VAL, type Part } from './housePrices';

const TONE: Record<Part, keyof typeof ISO> = { train: 'blue', val: 'amber', test: 'green' };
const PART_NAME: Record<Part, string> = { train: 'Training set', val: 'Validation set', test: 'Test set' };
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);

/** a little house whose footprint grows with its size in m² */
function House({ position, size, tone, label }: { position: Vec3; size: number; tone: keyof typeof ISO; label?: string }) {
  const { fill, edge } = ISO[tone];
  const s = 0.45 + (size / 190) * 0.55;
  return (
    <group position={position} scale={s}>
      <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.8, 0.6, 0.8]} /><meshStandardMaterial color={fill} roughness={0.75} /><Edges color={edge} /></mesh>
      <mesh position={[0, 0.82, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.66, 0.45, 4]} /><meshStandardMaterial color="#e2e8f0" /><Edges color={edge} /></mesh>
      <mesh position={[0, 0.2, 0.405]}><planeGeometry args={[0.18, 0.4]} /><meshStandardMaterial color={edge} /></mesh>
      {label && <Label position={[0, -0.32 / s, 0.6]} size={0.11 / s} color="#0f172a">{label}</Label>}
    </group>
  );
}

const gridPos = (i: number): Vec3 => [-4 + (i % 5) * 2, 0, -1.6 + Math.floor(i / 5) * 1.9];
const ZONE: Record<Part, number> = { train: -2.6, val: 1.6, test: 4.2 };
const zonePos = (i: number): Vec3 => {
  const p = partOf(i), k = (SPLIT[p] as readonly number[]).indexOf(i), cols = p === 'train' ? 3 : 1;
  return [ZONE[p] + ((k % cols) - (cols - 1) / 2) * 1.35, 0, -1.6 + Math.floor(k / cols) * 1.5];
};
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

function HousesScene({ split }: { split: boolean }) {
  const t = useSceneTime();
  const move = ease(seg(t, 0.6, 2.6));
  return (
    <group position={[0, 0.2, 0]}>
      <IsoFloor w={13} d={6.5} />
      {split && (['train', 'val', 'test'] as Part[]).map((p) => (
        <group key={p}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ZONE[p], 0.004, 0]}><planeGeometry args={[p === 'train' ? 4.2 : 1.6, 5.4]} /><meshBasicMaterial color={ISO[TONE[p]].fill} transparent opacity={0.35 * move} /></mesh>
          <Label position={[ZONE[p], 0.1, 3.0]} size={0.2} color={ISO[TONE[p]].edge}>{`${PART_NAME[p]} · ${SPLIT[p].length}`}</Label>
        </group>
      ))}
      {HOUSES.map((h, i) => {
        const appear = split ? 1 : ease(seg(t, i * 0.12, i * 0.12 + 0.5));
        const pos = split ? mix(gridPos(i), zonePos(i), move) : gridPos(i);
        return appear > 0 && (
          <group key={h.id} scale={appear}>
            <House position={pos} size={h.size} tone={split && move > 0.5 ? TONE[partOf(i)] : 'sand'} label={split ? undefined : `${h.size} m² · ₹${h.price} L`} />
          </group>
        );
      })}
    </group>
  );
}

const PLOT: Box = { x0: -4.6, y0: -2.2, w: 5.6, h: 4.0, xr: [40, 200], yr: [20, 110] };
const pts = (hs: typeof TRAIN) => hs.map((h) => ({ x: h.size, y: h.price }));

function GuessScene() {
  const t = useSceneTime();
  const k = Math.min(GUESSES.length - 1, Math.floor(t / 1.6));
  const g = GUESSES[k];
  return (
    <group>
      <Frame b={PLOT} title="Training houses: size vs price" xl="size (m²)" yl="price (₹ lakh)" />
      <Dots b={PLOT} pts={pts(TRAIN)} r={0.08} colorOf={() => ISO.blue.edge} />
      <Curve b={PLOT} f={(x) => g.w * x + g.b} color={k === 2 ? '#0f766e' : '#ea580c'} />
      <DataCard position={[3.3, 0.6, 0]} title={`guess ${k + 1}: ${g.name}`} tone={k === 2 ? 'teal' : 'amber'}
        rows={[`price = ${f2(g.w)} × size + ${f1(g.b)}`, `MSE on train = ${f1(g.mse)}`]} />
    </group>
  );
}

function ErrorScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.3, 2.2));
  return (
    <group>
      <Frame b={PLOT} title="Errors: actual price minus predicted price" xl="size (m²)" yl="price (₹ lakh)" />
      <Curve b={PLOT} f={(x) => FIT.w * x + FIT.b} color="#0f766e" />
      {TRAIN.map((h) => {
        const yp = FIT.w * h.size + FIT.b, ye = lerp(yp, h.price, a);
        const X = PLOT.x0 + ((h.size - 40) / 160) * PLOT.w, Y = (v: number) => PLOT.y0 + ((v - 20) / 90) * PLOT.h;
        return <Line key={h.id} points={[[X, Y(yp), 0.05], [X, Y(ye), 0.05]]} color="#dc2626" lineWidth={2.4} />;
      })}
      <Dots b={PLOT} pts={pts(TRAIN)} r={0.08} colorOf={() => ISO.blue.edge} />
      <DataCard position={[3.3, 0.6, 0]} title="mean squared error" tone="rose"
        rows={['MSE = average of (error)²', `= ${f2(GUESSES[2].mse)} (₹ lakh)²`, `RMSE = √MSE = ₹${f2(ERR.train)} L`]} />
    </group>
  );
}

function GDScene({ lr }: { lr: number }) {
  const t = useSceneTime();
  const hist = GD_RUNS.find((r) => r.lr === lr)!.hist;
  const k = Math.min(hist.length - 1, Math.floor(seg(t, 0.2, 5.6) * hist.length));
  const h = hist[k];
  const loss: Box = { x0: 2.0, y0: -2.2, w: 2.6, h: 2.2, xr: [0, hist.length - 1], yr: [0, 4] };
  const lg = (v: number) => Math.min(4, Math.log10(1 + v));
  const ok = Number.isFinite(h.mse) && h.mse < 1e6;
  return (
    <group>
      <Frame b={{ ...PLOT, w: 5.4 }} title={ok ? `price = ${f2(h.w)} × size + ${f1(h.b)}` : 'diverged: the line flew off'} xl="size (m²)" yl="price (₹ lakh)" />
      <Dots b={{ ...PLOT, w: 5.4 }} pts={pts(TRAIN)} r={0.08} colorOf={() => ISO.blue.edge} />
      {ok && <Curve b={{ ...PLOT, w: 5.4 }} f={(x) => h.w * x + h.b} color="#7c3aed" />}
      <Frame b={loss} title={`step ${k}: MSE ${ok ? f1(h.mse) : '∞'}`} xl="step" yl="log MSE" />
      <Line points={hist.slice(0, k + 1).map((p, i) => [loss.x0 + (i / (hist.length - 1)) * loss.w, loss.y0 + (lg(p.mse) / 4) * loss.h, 0.04] as Vec3)} color="#7c3aed" lineWidth={2.4} />
    </group>
  );
}

function EvalScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.3, 1.6));
  const bars: [Part, number][] = [['train', ERR.train], ['val', ERR.val], ['test', ERR.test]];
  return (
    <group>
      <Frame b={PLOT} title="New houses the model never trained on" xl="size (m²)" yl="price (₹ lakh)" />
      <Curve b={PLOT} f={(x) => FIT.w * x + FIT.b} color="#0f766e" />
      <Dots b={PLOT} pts={pts(TRAIN)} r={0.06} colorOf={() => '#cbd5e1'} />
      <Dots b={PLOT} pts={pts(VAL)} r={0.1} colorOf={() => ISO.amber.edge} scaleOf={() => a} />
      <Dots b={PLOT} pts={pts(TEST)} r={0.1} colorOf={() => ISO.green.edge} scaleOf={() => seg(t, 1.6, 2.6)} />
      {bars.map(([p, v], i) => (
        <group key={p} position={[2.2 + i * 0.95, -2.2, 0]}>
          <mesh position={[0, (v / 3) * 1.6 * a / 2, 0]}><boxGeometry args={[0.55, Math.max(0.01, (v / 3) * 1.6 * a), 0.4]} /><meshStandardMaterial color={ISO[TONE[p]].fill} /><Edges color={ISO[TONE[p]].edge} /></mesh>
          <Label position={[0, (v / 3) * 1.6 * a + 0.2, 0]} size={0.13} color={ISO[TONE[p]].edge}>{`₹${f2(v)} L`}</Label>
          <Label position={[0, -0.22, 0]} size={0.11} color="#334155">{p === 'val' ? 'validation' : p}</Label>
        </group>
      ))}
      <Label position={[3.15, 0.9, 0]} size={0.13} color="#334155">RMSE: typical error per house</Label>
    </group>
  );
}

export function HouseDataMovie({ split = false }: { split?: boolean }) {
  return (
    <Movie3D duration={split ? 3.2 : 2.6} camera={ISO_CAMERA} fit={6.6}
      caption={() => (split ? '9 houses to learn from, 3 to tune on, 3 locked away for the final check' : '15 houses: size, bedrooms and the price each sold for')}>
      <HousesScene split={split} />
    </Movie3D>
  );
}
export function GuessMovie() {
  return <Movie3D duration={4.8} camera={[0, 0, 9.6]} caption={() => 'Each line is one guess for w and b; the error tells us which guess is best'}><GuessScene /></Movie3D>;
}
export function ErrorMovie() {
  return <Movie3D duration={2.6} camera={[0, 0, 9.6]} caption={() => 'Red = how far each prediction is from the real price'}><ErrorScene /></Movie3D>;
}
export function HouseGDMovie() {
  const [lr, setLr] = useState<number>(LRS[1]);
  return (
    <Movie3D key={lr} duration={6} camera={[0, 0, 9.6]} fit={6.2} caption={() => 'Gradient descent: start from a flat line, step downhill on the error'}
      controls={<Pills label="Learning rate" opts={LRS} value={lr as (typeof LRS)[number]} set={setLr} name={(v) => `α = ${v}`} />}>
      <GDScene lr={lr} />
    </Movie3D>
  );
}
export function EvalMovie() {
  return <Movie3D duration={3} camera={[0, 0, 9.6]} caption={() => 'Validation and test houses check the line on data it never saw'}><EvalScene /></Movie3D>;
}
