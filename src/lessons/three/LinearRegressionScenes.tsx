/**
 * Linear regression from first principles, every number on screen is computed from the same tiny dataset:
 * 7 houses, x = area (1000 sqft), y = price ($100k).
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo, useState } from 'react';
import { BufferAttribute, Color, PlaneGeometry } from 'three';
import Movie3D, { ease, lerp, seg, useSceneTime } from './Movie3D';
import { Label, type Vec3 } from './parts';
import { FlowArrow, Halo, PulseRing } from './fx';

/* ---------- data + real math ---------- */
export const XS = [0.8, 1.2, 1.5, 1.9, 2.2, 2.6, 3.0];
export const YS = [1.55, 1.82, 2.38, 2.55, 3.12, 3.35, 3.92];
const N = XS.length;
export const mse = (w: number, b: number) => XS.reduce((s, x, i) => s + (w * x + b - YS[i]) ** 2, 0) / N;
export const mae = (w: number, b: number) => XS.reduce((s, x, i) => s + Math.abs(w * x + b - YS[i]), 0) / N;
export const grad = (w: number, b: number): [number, number] => {
  let gw = 0, gb = 0;
  XS.forEach((x, i) => { const r = w * x + b - YS[i]; gw += (2 / N) * r * x; gb += (2 / N) * r; });
  return [gw, gb];
};
const mx = XS.reduce((a, b) => a + b, 0) / N, my = YS.reduce((a, b) => a + b, 0) / N;
export const W_STAR = XS.reduce((s, x, i) => s + (x - mx) * (YS[i] - my), 0) / XS.reduce((s, x) => s + (x - mx) ** 2, 0);
export const B_STAR = my - W_STAR * mx;
const W0 = 0.2, B0 = 0.3;

type Opt = 'gd' | 'momentum' | 'adam';
export function descend(lr: number, steps: number, opt: Opt = 'gd'): [number, number][] {
  let w = W0, b = B0, vw = 0, vb = 0, sw = 0, sb = 0;
  const out: [number, number][] = [[w, b]];
  for (let k = 1; k <= steps; k++) {
    const [gw, gb] = grad(w, b);
    if (opt === 'gd') { w -= lr * gw; b -= lr * gb; }
    else if (opt === 'momentum') { vw = 0.85 * vw + gw; vb = 0.85 * vb + gb; w -= lr * vw; b -= lr * vb; }
    else {
      vw = 0.9 * vw + 0.1 * gw; vb = 0.9 * vb + 0.1 * gb;
      sw = 0.999 * sw + 0.001 * gw * gw; sb = 0.999 * sb + 0.001 * gb * gb;
      const cw = vw / (1 - 0.9 ** k), cb = vb / (1 - 0.9 ** k);
      const qw = sw / (1 - 0.999 ** k), qb = sb / (1 - 0.999 ** k);
      w -= (lr * cw) / (Math.sqrt(qw) + 1e-8); b -= (lr * cb) / (Math.sqrt(qb) + 1e-8);
    }
    out.push([w, b]);
  }
  return out;
}
const f2 = (v: number) => v.toFixed(2);

/* ---------- a real coordinate system ---------- */
interface PlotFrame { ox: number; oy: number; sx: number; sy: number; xMax: number; yMax: number }
const P = (f: PlotFrame, x: number, y: number, z = 0): Vec3 => [f.ox + x * f.sx, f.oy + y * f.sy, z];

function Axes({ f, grow = 1, xLabel = 'area (1000 sqft)', yLabel = 'price ($100k)' }: { f: PlotFrame; grow?: number; xLabel?: string; yLabel?: string }) {
  const g = ease(grow);
  return (
    <group>
      <Line points={[P(f, 0, 0), P(f, f.xMax * g, 0)]} color="#334155" lineWidth={2.4} />
      <Line points={[P(f, 0, 0), P(f, 0, f.yMax * g)]} color="#334155" lineWidth={2.4} />
      {g > 0.95 && (
        <>
          {Array.from({ length: Math.floor(f.xMax) }, (_, k) => k + 1).map((v) => (
            <group key={`x${v}`}>
              <Line points={[P(f, v, 0), P(f, v, f.yMax)]} color="#e2e8f0" lineWidth={1} />
              <Label position={P(f, v, -0.28, 0.05)} size={0.16} color="#64748b">{String(v)}</Label>
            </group>
          ))}
          {Array.from({ length: Math.floor(f.yMax) }, (_, k) => k + 1).map((v) => (
            <group key={`y${v}`}>
              <Line points={[P(f, 0, v), P(f, f.xMax, v)]} color="#e2e8f0" lineWidth={1} />
              <Label position={P(f, -0.2, v, 0.05)} size={0.16} color="#64748b">{String(v)}</Label>
            </group>
          ))}
          <Label position={P(f, f.xMax / 2, -0.62, 0.05)} size={0.18} color="#334155">{xLabel}</Label>
          <Label position={P(f, 0.05, f.yMax + 0.3, 0.05)} size={0.18} color="#334155" anchorX="left">{yLabel}</Label>
        </>
      )}
    </group>
  );
}

function Dots({ f, show = 1, color = '#2563eb', highlight = -1 }: { f: PlotFrame; show?: number; color?: string; highlight?: number }) {
  return (
    <group>
      {XS.map((x, i) => {
        const s = ease(seg(show * N, i, i + 1));
        if (s <= 0.01) return null;
        return (
          <mesh key={i} position={P(f, x, YS[i], 0.05)} scale={s * (i === highlight ? 1.5 : 1)}>
            <sphereGeometry args={[0.09, 20, 20]} />
            <meshPhysicalMaterial color={i === highlight ? '#f59e0b' : color} roughness={0.25} clearcoat={1} emissive={i === highlight ? '#f59e0b' : '#000'} emissiveIntensity={0.3} />
          </mesh>
        );
      })}
    </group>
  );
}

function FitLine({ f, w, b, color = '#dc2626', draw = 1 }: { f: PlotFrame; w: number; b: number; color?: string; draw?: number }) {
  const x1 = f.xMax * ease(draw);
  const clampY = (x: number) => Math.max(-0.5, Math.min(f.yMax + 0.5, w * x + b));
  if (draw <= 0.01) return null;
  return <Line points={[P(f, 0, clampY(0), 0.03), P(f, x1, clampY(x1), 0.03)]} color={color} lineWidth={3.4} />;
}

/* ---------- 1. one house becomes a feature vector ---------- */
function House({ position, glow }: { position: Vec3; glow: number }) {
  return (
    <group position={position}>
      <Halo position={[0, 0.3, -0.6]} size={3.2} color="#60a5fa" strength={glow} />
      <RoundedBox args={[1.6, 1.1, 1.2]} radius={0.05}>
        <meshPhysicalMaterial color="#fde68a" roughness={0.5} clearcoat={0.4} />
      </RoundedBox>
      <mesh position={[0, 0.95, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.25, 0.8, 4]} />
        <meshPhysicalMaterial color="#b91c1c" roughness={0.4} clearcoat={0.6} />
      </mesh>
      <mesh position={[0, -0.22, 0.61]}>
        <boxGeometry args={[0.32, 0.62, 0.02]} />
        <meshStandardMaterial color="#7c2d12" />
      </mesh>
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} position={[x, 0.12, 0.61]}>
          <boxGeometry args={[0.3, 0.28, 0.02]} />
          <meshStandardMaterial color="#93c5fd" emissive="#93c5fd" emissiveIntensity={0.3} />
        </mesh>
      ))}
    </group>
  );
}

function Tag({ position, color, text }: { position: Vec3; color: string; text: string }) {
  return (
    <group position={position}>
      <RoundedBox args={[2.4, 0.46, 0.12]} radius={0.08}>
        <meshPhysicalMaterial color={color} clearcoat={1} roughness={0.25} />
      </RoundedBox>
      <Label position={[0, 0, 0.12]} size={0.2} color="#ffffff">{text}</Label>
    </group>
  );
}
function FeatureScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.8, 2.2)), c = ease(seg(t, 2.6, 4)), d = ease(seg(t, 4.4, 5.6));
  const vec: Vec3 = [2.6, 0.4, 0];
  return (
    <group>
      <House position={[-2.6, -0.4, 0]} glow={1 - a * 0.5} />
      <Label position={[-2.6, -1.55, 0]} size={0.2} color="#334155">one house = one training example</Label>
      {/* feature tags fly from the house into the column vector */}
      <Tag position={[lerp(-1.4, vec[0], a), lerp(0.4, 1.0, a), 0.3]} color="#2563eb" text="x₁ area = 1.5" />
      <Tag position={[lerp(-1.4, vec[0], c), lerp(-0.2, 0.25, c), 0.3]} color="#7c3aed" text="x₂ bedrooms = 3" />
      {a > 0.2 && (
        <group>
          <Line points={[[1.0, 1.4, 0], [0.9, 1.4, 0], [0.9, -0.1, 0], [1.0, -0.1, 0]]} color="#334155" lineWidth={2.4} />
          <Line points={[[4.2, 1.4, 0], [4.3, 1.4, 0], [4.3, -0.1, 0], [4.2, -0.1, 0]]} color="#334155" lineWidth={2.4} />
          <Label position={[0.55, 0.65, 0]} size={0.3} color="#1e293b">x =</Label>
        </group>
      )}
      {d > 0.01 && (
        <group>
          <Label position={[2.6, -0.9, 0]} size={0.22} color="#15803d">{`true price  y = 2.38  ($238k)`}</Label>
          <Label position={[2.6, -1.35, 0]} size={0.18} color="#475569">the label the model must learn to predict</Label>
          <PulseRing position={[2.6, -0.9, -0.05]} color="#16a34a" radius={0.5} active={d > 0.9} />
        </group>
      )}
    </group>
  );
}
export function FeatureVectorMovie() {
  return (
    <Movie3D duration={6.5} camera={[0, 0.6, 9.4]} caption={(t) => (t < 2.4 ? 'Measure the house: its area becomes feature x₁' : t < 4.3 ? 'Bedrooms become feature x₂; together they form the vector x' : 'Every example also carries the answer y we want to predict')}>
      <FeatureScene />
    </Movie3D>
  );
}

/* ---------- 2. weights times features plus bias ---------- */
const W1 = 0.4, W2 = 0.1, BIAS = 0.2, X1 = 1.5, X2 = 3, YTRUE = 2.38;
const YHAT = W1 * X1 + W2 * X2 + BIAS;
function WeightedSumScene() {
  const t = useSceneTime();
  const p1 = seg(t, 0.6, 2.2), p2 = seg(t, 1.2, 2.8), pb = seg(t, 2.8, 3.8), po = seg(t, 4.0, 5.0), pe = ease(seg(t, 5.2, 6.4));
  const sum: Vec3 = [1.0, 0.2, 0];
  const in1: Vec3 = [-3.8, 1.3, 0], in2: Vec3 = [-3.8, -0.9, 0], bias: Vec3 = [1.0, 2.1, 0], out: Vec3 = [3.6, 0.2, 0];
  const node = (pos: Vec3, color: string, label: string, sub: string) => (
    <group position={pos}>
      <mesh>
        <sphereGeometry args={[0.42, 32, 32]} />
        <meshPhysicalMaterial color={color} roughness={0.2} clearcoat={1} transmission={0.1} />
      </mesh>
      <Label position={[0, 0, 0.5]} size={0.24} color="#ffffff">{label}</Label>
      <Label position={[0, -0.68, 0]} size={0.17} color="#334155">{sub}</Label>
    </group>
  );
  return (
    <group>
      {node(in1, '#2563eb', 'x₁', 'area 1.5')}
      {node(in2, '#7c3aed', 'x₂', 'bedrooms 3')}
      {node(sum, '#0f766e', 'Σ', 'add everything')}
      {node(bias, '#d97706', 'b', `bias ${BIAS}`)}
      <FlowArrow start={in1} end={sum} inset={0.5} bend={0} active={p1 > 0 && p1 < 1} progress={1} particles={2} glow="#2563eb" />
      <FlowArrow start={in2} end={sum} inset={0.5} bend={0} active={p2 > 0 && p2 < 1} progress={1} particles={2} glow="#7c3aed" />
      <FlowArrow start={bias} end={sum} inset={0.5} bend={0} active={pb > 0 && pb < 1} progress={1} particles={2} glow="#d97706" />
      <FlowArrow start={sum} end={out} inset={0.5} bend={0} active={po > 0 && po < 1} progress={1} particles={2} glow="#dc2626" />
      <Label position={[-1.5, 1.22, 0]} size={0.2} color="#1d4ed8">{`× w₁ = ${W1}`}</Label>
      <Label position={[-1.5, -0.75, 0]} size={0.2} color="#6d28d9">{`× w₂ = ${W2}`}</Label>
      {p1 > 0.98 && <Label position={[-1.5, 1.58, 0]} size={0.17} color="#1d4ed8">{`${X1} × ${W1} = ${f2(W1 * X1)}`}</Label>}
      {p2 > 0.98 && <Label position={[-1.5, -1.1, 0]} size={0.17} color="#6d28d9">{`${X2} × ${W2} = ${f2(W2 * X2)}`}</Label>}
      {po > 0.02 && (
        <group position={out}>
          <Halo size={2} color="#dc2626" strength={po} />
          <Label position={[0, 0.25, 0]} size={0.26} color="#b91c1c">{`ŷ = ${f2(YHAT)}`}</Label>
          <Label position={[0, -0.15, 0]} size={0.16} color="#475569">{`${f2(W1 * X1)} + ${f2(W2 * X2)} + ${BIAS}`}</Label>
        </group>
      )}
      {pe > 0.01 && (
        <group>
          {/* predicted vs true bars */}
          <mesh position={[3.0, -2.0 + (YHAT * 0.5 * pe) / 2, 0]}>
            <boxGeometry args={[0.45, Math.max(0.01, YHAT * 0.5 * pe), 0.3]} />
            <meshPhysicalMaterial color="#ef4444" clearcoat={1} roughness={0.3} />
          </mesh>
          <mesh position={[3.8, -2.0 + (YTRUE * 0.5 * pe) / 2, 0]}>
            <boxGeometry args={[0.45, Math.max(0.01, YTRUE * 0.5 * pe), 0.3]} />
            <meshPhysicalMaterial color="#22c55e" clearcoat={1} roughness={0.3} />
          </mesh>
          <Label position={[3.0, -2.25, 0]} size={0.15} color="#b91c1c">ŷ</Label>
          <Label position={[3.8, -2.25, 0]} size={0.15} color="#15803d">y</Label>
          <Label position={[0.2, -1.6, 0]} size={0.2} color="#b91c1c">{`error ŷ − y = ${f2(YHAT - YTRUE)}: random weights are wrong`}</Label>
        </group>
      )}
    </group>
  );
}
export function WeightedSumMovie() {
  return (
    <Movie3D duration={7} camera={[0, 0.2, 9.6]} caption={(t) => (t < 3 ? 'Each feature is multiplied by its own weight' : t < 4 ? 'The bias is added: a starting offset that does not depend on x' : t < 5.2 ? `Sum = prediction ŷ = ${f2(YHAT)}` : `The true price is ${YTRUE}: a ${f2(YTRUE - YHAT)} gap the model must close`)}>
      <WeightedSumScene />
    </Movie3D>
  );
}

/* ---------- 3. one feature: y = w x + b on a coordinate system ---------- */
const PLOT: PlotFrame = { ox: -3.2, oy: -2.0, sx: 1.75, sy: 0.92, xMax: 3.4, yMax: 4.4 };
function LineScene({ w, b }: { w: number; b: number }) {
  const t = useSceneTime();
  const ax = seg(t, 0, 1.2), dots = seg(t, 1.2, 2.6), ln = seg(t, 2.8, 3.8), tri = ease(seg(t, 4.0, 5.0));
  return (
    <group>
      <Axes f={PLOT} grow={ax} />
      <Dots f={PLOT} show={dots} />
      <FitLine f={PLOT} w={w} b={b} draw={ln} />
      {tri > 0.01 && (
        <group>
          {/* intercept: where the line crosses x = 0 */}
          <mesh position={P(PLOT, 0, b, 0.08)}>
            <sphereGeometry args={[0.1, 20, 20]} />
            <meshStandardMaterial color="#d97706" emissive="#d97706" emissiveIntensity={0.5} />
          </mesh>
          <Label position={P(PLOT, 0.45, b - 0.3, 0.1)} size={0.17} color="#b45309">{`b = ${f2(b)}`}</Label>
          {/* slope triangle: run 1, rise w */}
          <Line points={[P(PLOT, 1, w + b, 0.06), P(PLOT, 2, w + b, 0.06), P(PLOT, 2, 2 * w + b, 0.06)]} color="#7c3aed" lineWidth={2.4} dashed dashSize={0.1} gapSize={0.06} />
          <Label position={P(PLOT, 1.5, w + b - 0.3, 0.1)} size={0.15} color="#6d28d9">run 1</Label>
          <Label position={P(PLOT, 2.35, 1.5 * w + b, 0.1)} size={0.15} color="#6d28d9" anchorX="left">{`rise w = ${f2(w)}`}</Label>
        </group>
      )}
      <Label position={[3.7, 1.9, 0]} size={0.3} color="#b91c1c">{`ŷ = ${f2(w)}·x + ${f2(b)}`}</Label>
      <Label position={[3.7, 1.4, 0]} size={0.17} color="#475569">w tilts the line, b lifts it</Label>
    </group>
  );
}
export function LineMovie() {
  const [w, setW] = useState(0.6);
  const [b, setB] = useState(0.8);
  return (
    <Movie3D
      duration={5.4}
      camera={[0, 0.3, 9.6]}
      caption={(t) => (t < 1.2 ? 'Open the coordinate system: area on x, price on y' : t < 2.8 ? 'Each dot is one house we already know the price of' : 'A line ŷ = w·x + b is the model; change w and b to move it')}
      controls={
        <div className="lsn-calc">
          <label className="m3d-range">slope w <b>{f2(w)}</b>
            <input type="range" min={-0.5} max={2} step={0.05} value={w} onChange={(e) => setW(Number(e.target.value))} />
          </label>
          <label className="m3d-range">bias b <b>{f2(b)}</b>
            <input type="range" min={-1} max={3} step={0.05} value={b} onChange={(e) => setB(Number(e.target.value))} />
          </label>
          <p className="m3d-controls__note">Mean squared error for this line: <b>{mse(w, b).toFixed(3)}</b>. Best possible: {mse(W_STAR, B_STAR).toFixed(3)} at w = {f2(W_STAR)}, b = {f2(B_STAR)}.</p>
        </div>
      }
    >
      <LineScene w={w} b={b} />
    </Movie3D>
  );
}

/* ---------- 4 + 5. residuals and the loss ---------- */
function ResidualScene({ w, b, mode, squares }: { w: number; b: number; mode: 'mse' | 'mae'; squares: boolean }) {
  const t = useSceneTime();
  const r = seg(t, 0.6, 3.2), sq = ease(seg(t, 3.4, 5));
  const loss = mode === 'mse' ? mse(w, b) : mae(w, b);
  return (
    <group>
      <Axes f={PLOT} />
      <Dots f={PLOT} />
      <FitLine f={PLOT} w={w} b={b} />
      {XS.map((x, i) => {
        const yh = w * x + b, res = yh - YS[i];
        const g = ease(seg(r * N, i, i + 1));
        if (g <= 0.01) return null;
        const yEnd = lerp(YS[i], yh, g);
        const col = res > 0 ? '#ef4444' : '#2563eb';
        const side = Math.abs(res) * PLOT.sy; // square side in scene units, along y
        return (
          <group key={i}>
            <Line points={[P(PLOT, x, YS[i], 0.06), P(PLOT, x, yEnd, 0.06)]} color={col} lineWidth={3} />
            {squares && mode === 'mse' && sq > 0.01 && (
              <mesh position={[P(PLOT, x, 0)[0] + (side * sq) / 2, P(PLOT, 0, (YS[i] + yh) / 2)[1], -0.02]}>
                <planeGeometry args={[Math.max(0.001, side * sq), side]} />
                <meshBasicMaterial color={col} transparent opacity={0.22} depthWrite={false} />
              </mesh>
            )}
            {g > 0.95 && <Label position={P(PLOT, x - 0.12, (YS[i] + yh) / 2, 0.1)} size={0.13} color={col} anchorX="right">{f2(res)}</Label>}
          </group>
        );
      })}
      <group position={[3.75, 1.6, 0]}>
        <Label position={[0, 0.35, 0]} size={0.22} color="#334155">{mode === 'mse' ? 'MSE = mean of (ŷ − y)²' : 'MAE = mean of |ŷ − y|'}</Label>
        <Label position={[0, -0.1, 0]} size={0.34} color="#b91c1c">{`loss = ${loss.toFixed(3)}`}</Label>
        <Label position={[0, -0.55, 0]} size={0.15} color="#475569">{mode === 'mse' ? 'squares punish big misses more' : 'every unit of error counts the same'}</Label>
      </group>
    </group>
  );
}
export function ResidualMovie() {
  const [w, setW] = useState(0.6);
  const [b, setB] = useState(0.8);
  return (
    <Movie3D
      duration={3.8}
      camera={[0, 0.3, 9.6]}
      caption={() => 'Residual = prediction minus truth: red means the line is too high, blue too low'}
      controls={
        <div className="lsn-calc">
          <label className="m3d-range">slope w <b>{f2(w)}</b>
            <input type="range" min={-0.5} max={2} step={0.05} value={w} onChange={(e) => setW(Number(e.target.value))} />
          </label>
          <label className="m3d-range">bias b <b>{f2(b)}</b>
            <input type="range" min={-1} max={3} step={0.05} value={b} onChange={(e) => setB(Number(e.target.value))} />
          </label>
          <p className="m3d-controls__note">Drag the line and watch every residual stretch or shrink.</p>
        </div>
      }
    >
      <ResidualScene w={w} b={b} mode="mse" squares={false} />
    </Movie3D>
  );
}
export function LossMovie() {
  const [mode, setMode] = useState<'mse' | 'mae'>('mse');
  return (
    <Movie3D
      duration={5.4}
      camera={[0, 0.3, 9.6]}
      caption={(t) => (t < 3.4 ? 'Measure every residual' : mode === 'mse' ? 'Square each residual: the shaded square has area (ŷ − y)²; the loss is their average' : 'MAE averages the absolute gaps instead of squares')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Loss function">
          <button type="button" aria-pressed={mode === 'mse'} onClick={() => setMode('mse')}>Mean squared error</button>
          <button type="button" aria-pressed={mode === 'mae'} onClick={() => setMode('mae')}>Mean absolute error</button>
        </div>
      }
    >
      <ResidualScene w={0.6} b={0.8} mode={mode} squares />
    </Movie3D>
  );
}

/* ---------- 6. the loss surface and its gradient ---------- */
const WR: [number, number] = [-0.4, 2.4], BR: [number, number] = [-1.6, 2.6];
const SURF = { w: 4.6, d: 4.6, h: 2.6, cx: -1.9, cy: -2.0 };
const LMAX = mse(WR[0], BR[0]);
function surfPos(w: number, b: number, lift = 0): Vec3 {
  const u = (w - WR[0]) / (WR[1] - WR[0]), v = (b - BR[0]) / (BR[1] - BR[0]);
  const h = Math.min(1, Math.sqrt(mse(w, b) / LMAX));
  return [SURF.cx + (u - 0.5) * SURF.w, SURF.cy + h * SURF.h + lift, (0.5 - v) * SURF.d];
}
function LossBowl() {
  const geo = useMemo(() => {
    const g = new PlaneGeometry(1, 1, 48, 48);
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const lo = new Color('#1e3a8a'), mid = new Color('#14b8a6'), hi = new Color('#fde047');
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) + 0.5, v = pos.getY(i) + 0.5;
      const w = lerp(WR[0], WR[1], u), b = lerp(BR[0], BR[1], v);
      const p = surfPos(w, b);
      pos.setXYZ(i, p[0], p[1], p[2]);
      const h = (p[1] - SURF.cy) / SURF.h;
      const c = h < 0.5 ? lo.clone().lerp(mid, h * 2) : mid.clone().lerp(hi, (h - 0.5) * 2);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo}>
      <meshPhysicalMaterial vertexColors side={2} roughness={0.35} clearcoat={0.6} transparent opacity={0.92} />
    </mesh>
  );
}
function Ball({ w, b, color = '#ef4444' }: { w: number; b: number; color?: string }) {
  return (
    <group position={surfPos(w, b, 0.14)}>
      <mesh>
        <sphereGeometry args={[0.14, 24, 24]} />
        <meshPhysicalMaterial color={color} clearcoat={1} roughness={0.15} emissive={color} emissiveIntensity={0.35} />
      </mesh>
    </group>
  );
}
function GradientScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 1.4, 2.8)), c = seg(t, 3, 4);
  const [gw, gb] = grad(W0, B0);
  const step = 0.35;
  const end = surfPos(W0 - step * gw * 0.4, B0 - step * gb * 0.4, 0.14);
  return (
    <group>
      <group rotation={[0.25, -0.35, 0]}>
        <LossBowl />
        <Ball w={W0} b={B0} />
        <Ball w={W_STAR} b={B_STAR} color="#16a34a" />
        {a > 0.01 && <FlowArrow start={surfPos(W0, B0, 0.14)} end={end} bend={0.1} progress={a} active glow="#f97316" particles={3} />}
        {c > 0.9 && <PulseRing position={surfPos(W_STAR, B_STAR, 0.18)} color="#16a34a" radius={0.25} />}
      </group>
      <Label position={[-1.9, 1.25, 0]} size={0.2} color="#334155">loss for every (w, b): a bowl</Label>
      <group position={[2.9, 0.9, 0]}>
        <Label position={[0, 0.9, 0]} size={0.2} color="#334155">chain rule through ŷ = w·x + b:</Label>
        <Label position={[0, 0.45, 0]} size={0.2} color="#c2410c">∂L/∂w = (2/n) Σ (ŷ − y)·x</Label>
        <Label position={[0, 0.05, 0]} size={0.2} color="#c2410c">∂L/∂b = (2/n) Σ (ŷ − y)</Label>
        <Label position={[0, -0.45, 0]} size={0.18} color="#b91c1c">{`at w=${W0}, b=${B0}:  ∂w=${f2(gw)}  ∂b=${f2(gb)}`}</Label>
        <Label position={[0, -0.9, 0]} size={0.17} color="#475569">negative gradient = steepest way down</Label>
        <Label position={[0, -1.35, 0]} size={0.16} color="#15803d">{`green ball = minimum (w=${f2(W_STAR)}, b=${f2(B_STAR)})`}</Label>
      </group>
    </group>
  );
}
export function GradientMovie() {
  return (
    <Movie3D duration={4.5} camera={[0, 1.2, 9.6]} caption={(t) => (t < 1.4 ? 'Height = loss. The red ball is our current wrong (w, b)' : 'Backpropagation applies the chain rule to get the slope of the bowl under the ball')}>
      <GradientScene />
    </Movie3D>
  );
}

/* ---------- 7. gradient descent: the ball rolls, the line turns ---------- */
const MINI: PlotFrame = { ox: 0.9, oy: -1.9, sx: 1.05, sy: 0.6, xMax: 3.4, yMax: 4.4 };
const LRS = { slow: 0.02, good: 0.12, big: 0.23 } as const;
type LrKey = keyof typeof LRS;
function DescentScene({ lr }: { lr: LrKey }) {
  const t = useSceneTime();
  const STEPS = 40;
  const path = useMemo(() => descend(LRS[lr], STEPS), [lr]);
  const k = Math.min(STEPS, Math.floor(seg(t, 0.4, 8.4) * STEPS));
  const [w, b] = path[k];
  const trail = path.slice(0, k + 1).filter(([pw, pb]) => pw > WR[0] && pw < WR[1] && pb > BR[0] && pb < BR[1]).map(([pw, pb]) => surfPos(pw, pb, 0.1));
  const losses = path.slice(0, k + 1).map(([pw, pb]) => mse(pw, pb));
  const L0 = mse(W0, B0), LMIN = mse(W_STAR, B_STAR) * 0.9;
  const inBowl = w > WR[0] && w < WR[1] && b > BR[0] && b < BR[1];
  return (
    <group>
      <group position={[-0.6, 0.3, 0]} scale={0.8} rotation={[0.25, -0.35, 0]}>
        <LossBowl />
        {trail.length > 1 && <Line points={trail} color="#f97316" lineWidth={2.6} />}
        {inBowl && <Ball w={w} b={b} />}
      </group>
      <Axes f={MINI} xLabel="area" yLabel="price" />
      <Dots f={MINI} />
      <FitLine f={MINI} w={w} b={b} />
      {/* loss curve over steps */}
      <group position={[1.0, 1.3, 0]}>
        <Line points={[[0, 0, 0], [3.6, 0, 0]]} color="#94a3b8" lineWidth={1.4} />
        <Line points={[[0, 0, 0], [0, 0.8, 0]]} color="#94a3b8" lineWidth={1.4} />
        {losses.length > 1 && <Line points={losses.map((L, i) => [(i / STEPS) * 3.6, Math.max(0, Math.min(0.8, (Math.log(L / LMIN) / Math.log(L0 / LMIN)) * 0.8)), 0] as Vec3)} color="#dc2626" lineWidth={2.4} />}
        <Label position={[3.75, 0.4, 0]} size={0.15} color="#334155" anchorX="left">{`loss (log scale)\nstep ${k}  loss ${mse(w, b) > 99 ? '∞' : mse(w, b).toFixed(3)}`}</Label>
      </group>
      <Label position={[-2.9, -2.35, 0]} size={0.17} color="#334155">{`w ← w − η·∂L/∂w,  b ← b − η·∂L/∂b   (η = ${LRS[lr]})`}</Label>
    </group>
  );
}
export function DescentMovie() {
  const [lr, setLr] = useState<LrKey>('good');
  return (
    <Movie3D
      key={lr}
      duration={8.8}
      camera={[0, 0.5, 9.8]}
      caption={() => (lr === 'slow' ? 'Tiny learning rate: every step is safe but the ball crawls' : lr === 'good' ? 'Good learning rate: the ball reaches the bottom and the line fits the houses' : 'Too large: each step overshoots the valley and the loss explodes')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Learning rate">
          <button type="button" aria-pressed={lr === 'slow'} onClick={() => setLr('slow')}>η = 0.02 (too small)</button>
          <button type="button" aria-pressed={lr === 'good'} onClick={() => setLr('good')}>η = 0.12 (good)</button>
          <button type="button" aria-pressed={lr === 'big'} onClick={() => setLr('big')}>η = 0.23 (too big)</button>
        </div>
      }
    >
      <DescentScene lr={lr} />
    </Movie3D>
  );
}

/* ---------- 8. optimizers on the loss contour map ---------- */
const CON: PlotFrame = { ox: -4.2, oy: -2.1, sx: 2.2, sy: 0.98, xMax: 2.4, yMax: 4.2 };
const cw = (w: number) => w - WR[0], cb = (b: number) => b - BR[0];
function contour(level: number): Vec3[] {
  // walk around the minimum: for each angle find the radius where mse == level (mse is quadratic so solve exactly)
  const pts: Vec3[] = [];
  for (let a = 0; a <= 64; a++) {
    const th = (a / 64) * Math.PI * 2, dw = Math.cos(th), db = Math.sin(th);
    let q = 0;
    XS.forEach((x) => { q += (dw * x + db) ** 2; });
    q /= N;
    const r = Math.sqrt((level - mse(W_STAR, B_STAR)) / q);
    pts.push(P(CON, cw(W_STAR + r * dw), cb(B_STAR + r * db), -0.02));
  }
  return pts;
}
const OPTS: { id: Opt; lr: number; color: string; name: string }[] = [
  { id: 'gd', lr: 0.12, color: '#ef4444', name: 'gradient descent' },
  { id: 'momentum', lr: 0.03, color: '#2563eb', name: 'momentum' },
  { id: 'adam', lr: 0.08, color: '#16a34a', name: 'Adam' },
];
function OptimizerScene() {
  const t = useSceneTime();
  const STEPS = 60;
  const paths = useMemo(() => OPTS.map((o) => descend(o.lr, STEPS, o.id)), []);
  const k = Math.min(STEPS, Math.floor(seg(t, 0.5, 8) * STEPS));
  const levels = [0.02, 0.1, 0.3, 0.7, 1.4, 2.4];
  return (
    <group>
      {levels.map((L, i) => <Line key={L} points={contour(L)} color={['#1e3a8a', '#1d4ed8', '#0d9488', '#65a30d', '#ca8a04', '#ea580c'][i]} lineWidth={1.6} transparent opacity={0.7} />)}
      <Label position={P(CON, cw(W_STAR), cb(BR[0]) - 0.4)} size={0.16} color="#334155">loss contours over (w, b): each ring = equal loss</Label>
      {OPTS.map((o, j) => {
        const pts = paths[j].slice(0, k + 1).map(([w, b]) => P(CON, cw(Math.max(WR[0], Math.min(WR[1], w))), cb(Math.max(BR[0], Math.min(BR[1], b))), 0.04));
        const [w, b] = paths[j][k];
        return (
          <group key={o.id}>
            {pts.length > 1 && <Line points={pts} color={o.color} lineWidth={2.6} />}
            <mesh position={pts[pts.length - 1]}>
              <sphereGeometry args={[0.09, 20, 20]} />
              <meshPhysicalMaterial color={o.color} emissive={o.color} emissiveIntensity={0.4} clearcoat={1} />
            </mesh>
            <Label position={[3.2, 1.2 - j * 0.6, 0]} size={0.2} color={o.color} anchorX="left">{`${o.name}: loss ${mse(w, b).toFixed(3)}`}</Label>
          </group>
        );
      })}
      <mesh position={P(CON, cw(W_STAR), cb(B_STAR), 0.03)}>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshStandardMaterial color="#111827" />
      </mesh>
      <Label position={[3.2, -0.8, 0]} size={0.16} color="#475569" anchorX="left">{`step ${k} of ${STEPS}`}</Label>
    </group>
  );
}
export function OptimizerMovie() {
  return (
    <Movie3D duration={8.5} camera={[0, 0.2, 9.8]} caption={(t) => (t < 3 ? 'All three start at the same wrong (w, b)' : 'Plain descent zig-zags across the narrow valley; momentum builds speed; Adam rescales each direction')}>
      <OptimizerScene />
    </Movie3D>
  );
}

/* ---------- 9. predict a new house ---------- */
function PredictScene({ x }: { x: number }) {
  const t = useSceneTime();
  const up = ease(seg(t, 0.6, 1.8)), across = ease(seg(t, 1.9, 3));
  const y = W_STAR * x + B_STAR;
  return (
    <group>
      <Axes f={PLOT} />
      <Dots f={PLOT} />
      <FitLine f={PLOT} w={W_STAR} b={B_STAR} color="#16a34a" />
      <Line points={[P(PLOT, x, 0, 0.06), P(PLOT, x, y * up, 0.06)]} color="#f59e0b" lineWidth={2.6} dashed dashSize={0.1} gapSize={0.06} />
      {across > 0.01 && <Line points={[P(PLOT, x, y, 0.06), P(PLOT, lerp(x, 0, across), y, 0.06)]} color="#f59e0b" lineWidth={2.6} dashed dashSize={0.1} gapSize={0.06} />}
      <mesh position={P(PLOT, x, y * up, 0.1)}>
        <sphereGeometry args={[0.12, 24, 24]} />
        <meshPhysicalMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.5} clearcoat={1} />
      </mesh>
      {across > 0.9 && <PulseRing position={P(PLOT, 0, y, 0.1)} color="#f59e0b" radius={0.18} />}
      <Label position={[3.7, 1.9, 0]} size={0.24} color="#15803d">{`learned: ŷ = ${f2(W_STAR)}·x + ${f2(B_STAR)}`}</Label>
      <Label position={[3.7, 1.3, 0]} size={0.22} color="#b45309">{`new house: ${x.toFixed(1)}k sqft`}</Label>
      <Label position={[3.7, 0.8, 0]} size={0.3} color="#b45309">{`→ $${Math.round(y * 100)}k`}</Label>
    </group>
  );
}
export function PredictMovie() {
  const [x, setX] = useState(2.4);
  return (
    <Movie3D
      duration={3.4}
      camera={[0, 0.3, 9.6]}
      caption={() => 'Go up from the new area to the line, then across to read the predicted price'}
      controls={
        <label className="m3d-range">new house area <b>{(x * 1000).toFixed(0)} sqft</b>
          <input type="range" min={0.5} max={3.3} step={0.1} value={x} onChange={(e) => setX(Number(e.target.value))} />
        </label>
      }
    >
      <PredictScene x={x} />
    </Movie3D>
  );
}
