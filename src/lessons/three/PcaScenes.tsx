/**
 * PCA from first principles. One deterministic 3-feature dataset (students: hours studied, practice tests, sleep),
 * centred, covariance computed, principal axes found by power iteration, points projected for real.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import { Quaternion, Vector3 } from 'three';
import Movie3D, { ease, lerp, seg, useSceneTime } from './Movie3D';
import { Label, type Vec3 } from './parts';
import { Halo, PulseRing } from './fx';

/* ---------- data ---------- */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const R = rng(7);
const gauss = () => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(2 * Math.PI * R());
const M = 36;
/** raw features, in scene units: one strong hidden factor, a weaker second one, a little noise */
const RAW: Vec3[] = Array.from({ length: M }, () => {
  const a = gauss() * 1.0, b = gauss() * 0.75, n = () => gauss() * 0.12;
  return [1.2 + 0.9 * a + 0.25 * b + n(), 0.9 + 0.7 * a - 0.45 * b + n(), 0.6 + 0.35 * a + 0.3 * b + n()];
});
const MEAN: Vec3 = [0, 1, 2].map((k) => RAW.reduce((s, p) => s + p[k], 0) / M) as Vec3;
const CEN: Vec3[] = RAW.map((p) => [p[0] - MEAN[0], p[1] - MEAN[1], p[2] - MEAN[2]]);
export const COV: number[][] = [0, 1, 2].map((i) => [0, 1, 2].map((j) => CEN.reduce((s, p) => s + p[i] * p[j], 0) / (M - 1)));

const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mul = (A: number[][], v: number[]) => A.map((r) => dot(r, v));
function eig3(A: number[][]) {
  let B = A.map((r) => [...r]);
  const vecs: Vec3[] = [], vals: number[] = [];
  for (let k = 0; k < 3; k++) {
    let v = [1, 0.5 + k, 0.3 - k];
    for (let it = 0; it < 200; it++) {
      // remove components along earlier vectors so we stay orthogonal
      vecs.forEach((u) => { const d = dot(v, u); v = v.map((x, i) => x - d * u[i]); });
      const w = mul(B, v); const n = Math.hypot(...w) || 1; v = w.map((x) => x / n);
    }
    const lam = dot(v, mul(B, v));
    if (v[0] < 0) v = v.map((x) => -x);
    vecs.push(v as Vec3); vals.push(lam);
    B = B.map((r, i) => r.map((x, j) => x - lam * v[i] * v[j]));
  }
  return { vecs, vals };
}
export const EIG = eig3(COV);
const TOTAL = EIG.vals.reduce((a, b) => a + b, 0);
const pct = (k: number) => Math.round((EIG.vals[k] / TOTAL) * 100);
const proj = (p: Vec3, k: number) => dot(p, EIG.vecs[k]);
const scale = (v: Vec3, s: number): Vec3 => [v[0] * s, v[1] * s, v[2] * s];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const f2 = (v: number) => v.toFixed(2);
const FEAT = ['hours studied', 'practice tests', 'hours slept'];
const AX_COL = ['#2563eb', '#16a34a', '#9333ea'];
const PC_COL = ['#dc2626', '#f59e0b', '#64748b'];

/* ---------- shared pieces ---------- */
const OFF: Vec3 = [-2.0, -0.6, 0];
const S = 1.0;
const at = (p: Vec3): Vec3 => [OFF[0] + p[0] * S, OFF[1] + p[1] * S, OFF[2] + p[2] * S];

function FeatureAxes({ len = 2.6, labels = true, origin = [0, 0, 0] as Vec3, grow = 1 }: { len?: number; labels?: boolean; origin?: Vec3; grow?: number }) {
  const dirs: Vec3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const g = ease(grow);
  return (
    <group>
      {dirs.map((d, k) => (
        <group key={k}>
          <Line points={[at(add(origin, scale(d, -0.4 * g))), at(add(origin, scale(d, len * g)))]} color={AX_COL[k]} lineWidth={2.2} />
          {labels && g > 0.95 && <Label position={at(add(origin, scale(d, len + 0.35)))} size={0.17} color={AX_COL[k]}>{FEAT[k]}</Label>}
        </group>
      ))}
    </group>
  );
}
function Cloud({ pts, show = 1, color = '#1e293b', size = 0.075 }: { pts: Vec3[]; show?: number; color?: string; size?: number }) {
  return (
    <group>
      {pts.map((p, i) => {
        const s = ease(seg(show * M, i * 0.6, i * 0.6 + 4));
        if (s <= 0.01) return null;
        return (
          <mesh key={i} position={at(p)} scale={s}>
            <sphereGeometry args={[size, 14, 14]} />
            <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={1} />
          </mesh>
        );
      })}
    </group>
  );
}
function Axis({ dir, len, color, label, width = 3 }: { dir: Vec3; len: number; color: string; label?: string; width?: number }) {
  const q = useMemo(() => new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...dir)), [dir]);
  const tip = at(scale(dir, len));
  return (
    <group>
      <Line points={[at(scale(dir, -len)), tip]} color={color} lineWidth={width} />
      <mesh position={tip} quaternion={q}>
        <coneGeometry args={[0.09, 0.24, 18]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} />
      </mesh>
      {label && <Label position={at(scale(dir, len + 0.35))} size={0.2} color={color}>{label}</Label>}
    </group>
  );
}
const CAM: [number, number, number] = [4.2, 2.6, 8.6];

/* ---------- 1. many correlated features ---------- */
function FeaturesScene() {
  const t = useSceneTime();
  return (
    <group>
      <FeatureAxes grow={seg(t, 0, 1.2)} />
      <Cloud pts={RAW} show={seg(t, 1.2, 4.5)} />
      <group position={[2.9, 1.6, 0]}>
        <Label position={[0, 0.4, 0]} size={0.2} color="#334155">{`${M} students × 3 features`}</Label>
        <Label position={[0, 0, 0]} size={0.16} color="#475569">each dot = one student's row</Label>
        <Label position={[0, -0.35, 0]} size={0.16} color="#475569">the dots form a thin tilted sheet, not a ball:</Label>
        <Label position={[0, -0.65, 0]} size={0.16} color="#b91c1c">the features move together (correlated)</Label>
      </group>
    </group>
  );
}
export function FeaturesMovie() {
  return (
    <Movie3D duration={5} camera={CAM} caption={(t) => (t < 1.2 ? 'One axis per feature: 3 features = 3D space' : 'Plot every student: correlated features make an elongated cloud. Drag to look around')}>
      <FeaturesScene />
    </Movie3D>
  );
}

/* ---------- 2. centre the data ---------- */
function CentreScene() {
  const t = useSceneTime();
  const m = ease(seg(t, 1, 3));
  const pts = RAW.map((p, i) => [lerp(p[0], CEN[i][0], m), lerp(p[1], CEN[i][1], m), lerp(p[2], CEN[i][2], m)] as Vec3);
  const meanNow = scale(MEAN, 1 - m);
  return (
    <group>
      <FeatureAxes origin={[0, 0, 0]} labels={false} len={3.4} />
      <Cloud pts={pts} />
      <mesh position={at(meanNow)}>
        <sphereGeometry args={[0.15, 24, 24]} />
        <meshPhysicalMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.6} clearcoat={1} />
      </mesh>
      <Halo position={at(meanNow)} size={1.2} color="#f59e0b" />
      {m > 0.95 && <PulseRing position={at([0, 0, 0])} color="#f59e0b" radius={0.25} />}
      <group position={[2.9, 1.6, 0]}>
        <Label position={[0, 0.4, 0]} size={0.2} color="#b45309">{`mean = (${MEAN.map(f2).join(', ')})`}</Label>
        <Label position={[0, 0, 0]} size={0.16} color="#475569">subtract the mean from every row</Label>
        <Label position={[0, -0.35, 0]} size={0.16} color="#475569">so the cloud's centre sits at the origin</Label>
      </group>
    </group>
  );
}
export function CentreMovie() {
  return (
    <Movie3D duration={4} camera={CAM} caption={(t) => (t < 1 ? 'The orange dot is the average student' : 'Shift every point by the mean: x − μ. Now directions are measured from the centre')}>
      <CentreScene />
    </Movie3D>
  );
}

/* ---------- 3. spin a candidate direction, measure projected variance ---------- */
function dirFromAngles(theta: number, phi: number): Vec3 {
  return [Math.cos(phi) * Math.cos(theta), Math.sin(phi), Math.cos(phi) * Math.sin(theta)];
}
const variance = (d: Vec3) => CEN.reduce((s, p) => s + dot(p, d) ** 2, 0) / (M - 1);
function SpinScene({ theta, phi, auto }: { theta: number; phi: number; auto: boolean }) {
  const t = useSceneTime();
  const th = auto ? lerp(-1.4, 1.8, (Math.sin(t * 0.7) + 1) / 2) : theta;
  const ph = auto ? 0.35 : phi;
  const d = dirFromAngles(th, ph);
  const v = variance(d), vmax = EIG.vals[0];
  return (
    <group>
      <FeatureAxes origin={[0, 0, 0]} labels={false} len={2.2} />
      <Cloud pts={CEN} size={0.06} />
      <Axis dir={d} len={2.6} color="#dc2626" label="candidate direction" />
      {CEN.map((p, i) => {
        const foot = scale(d, dot(p, d));
        return (
          <group key={i}>
            <Line points={[at(p), at(foot)]} color="#94a3b8" lineWidth={1} transparent opacity={0.6} />
            <mesh position={at(foot)}>
              <sphereGeometry args={[0.05, 10, 10]} />
              <meshBasicMaterial color="#dc2626" />
            </mesh>
          </group>
        );
      })}
      <group position={[3.6, 0.6, 0]}>
        <Label position={[0, 1.4, 0]} size={0.18} color="#334155">spread of the red shadows</Label>
        <mesh position={[0, -0.6 + (v / vmax) * 1.6 / 2, 0]}>
          <boxGeometry args={[0.6, Math.max(0.02, (v / vmax) * 1.6), 0.3]} />
          <meshPhysicalMaterial color={v / vmax > 0.97 ? '#16a34a' : '#dc2626'} clearcoat={1} roughness={0.3} />
        </mesh>
        <Line points={[[-0.5, 1.0, 0], [0.5, 1.0, 0]]} color="#16a34a" lineWidth={2} dashed dashSize={0.08} gapSize={0.05} />
        <Label position={[0.9, 1.0, 0]} size={0.14} color="#15803d" anchorX="left">max</Label>
        <Label position={[0, -0.95, 0]} size={0.2} color="#b91c1c">{`variance = ${f2(v)}`}</Label>
      </group>
    </group>
  );
}
export function SpinMovie() {
  const [auto, setAuto] = useState(true);
  const [theta, setTheta] = useState(0);
  const [phi, setPhi] = useState(0.2);
  return (
    <Movie3D
      duration={9}
      loop
      camera={CAM}
      caption={() => 'Drop every point onto the red line. Turn the line until the shadows are as spread out as possible'}
      controls={
        <div className="lsn-calc">
          <div className="lsn-pills" role="group" aria-label="Direction control">
            <button type="button" aria-pressed={auto} onClick={() => setAuto(true)}>Auto sweep</button>
            <button type="button" aria-pressed={!auto} onClick={() => setAuto(false)}>Turn it yourself</button>
          </div>
          {!auto && (
            <>
              <label className="m3d-range">turn around <b>{f2(theta)}</b>
                <input type="range" min={-3.1} max={3.1} step={0.02} value={theta} onChange={(e) => setTheta(Number(e.target.value))} />
              </label>
              <label className="m3d-range">tilt up <b>{f2(phi)}</b>
                <input type="range" min={-1.5} max={1.5} step={0.02} value={phi} onChange={(e) => setPhi(Number(e.target.value))} />
              </label>
              <p className="m3d-controls__note">{`Best possible variance: ${f2(EIG.vals[0])}. Yours: ${f2(variance(dirFromAngles(theta, phi)))}.`}</p>
            </>
          )}
        </div>
      }
    >
      <SpinScene theta={theta} phi={phi} auto={auto} />
    </Movie3D>
  );
}

/* ---------- 4. the covariance matrix and its eigenvectors ---------- */
function EigenScene() {
  const t = useSceneTime();
  const a = [seg(t, 0.8, 1.8), seg(t, 2.2, 3.2), seg(t, 3.6, 4.6)];
  return (
    <group>
      <Cloud pts={CEN} size={0.06} />
      {EIG.vecs.map((v, k) => a[k] > 0.01 && (
        <Axis key={k} dir={v} len={(0.6 + Math.sqrt(EIG.vals[k]) * 1.6) * ease(a[k])} color={PC_COL[k]} label={a[k] > 0.95 ? `PC${k + 1}` : undefined} width={4 - k} />
      ))}
      <group position={[3.4, 1.9, 0]}>
        <Label position={[0, 0.3, 0]} size={0.18} color="#334155">covariance matrix Σ</Label>
        {COV.map((r, i) => (
          <Label key={i} position={[0, -0.05 - i * 0.3, 0]} size={0.17} color="#1e293b">{r.map((x) => f2(x).padStart(5)).join('   ')}</Label>
        ))}
        <Label position={[0, -1.05, 0]} size={0.16} color="#475569">eigenvector = axis direction</Label>
        <Label position={[0, -1.35, 0]} size={0.16} color="#475569">eigenvalue = spread along it</Label>
        {EIG.vals.map((l, k) => a[k] > 0.9 && (
          <Label key={k} position={[0, -1.75 - k * 0.3, 0]} size={0.17} color={PC_COL[k]}>{`PC${k + 1}: λ = ${f2(l)}  (${pct(k)}% of variance)`}</Label>
        ))}
      </group>
    </group>
  );
}
export function EigenMovie() {
  return (
    <Movie3D duration={5.2} camera={CAM} caption={(t) => (t < 2.2 ? 'PC1 is the direction you just found: the longest axis of the cloud' : t < 3.6 ? 'PC2: the widest direction left, at 90° to PC1' : 'PC3 takes what remains: here very little')}>
      <EigenScene />
    </Movie3D>
  );
}

/* ---------- 5. project 3D -> 2D ---------- */
function ProjectScene() {
  const t = useSceneTime();
  const drop = ease(seg(t, 0.8, 2.8)), flat = ease(seg(t, 3.4, 5.4));
  const [u, v, n] = EIG.vecs;
  // rotate the PC1-PC2 plane so it faces the camera: the projected point is (p·u) u + (p·v) v; flatten it to screen x/y
  const planeQ = useMemo(() => new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(...n)), [n]);
  const flatPos = (p: Vec3): Vec3 => [proj(p, 0) * 0.95 + 1.0, proj(p, 1) * 0.95 - 0.1, 0];
  return (
    <group>
      {flat < 0.99 && (
        <mesh position={at([0, 0, 0])} quaternion={planeQ}>
          <planeGeometry args={[5.2, 2.6]} />
          <meshPhysicalMaterial color="#fde68a" transparent opacity={0.35 * (1 - flat)} side={2} depthWrite={false} />
        </mesh>
      )}
      {CEN.map((p, i) => {
        const onPlane = add(scale(u, proj(p, 0)), scale(v, proj(p, 1)));
        const p3 = add(p, scale(add(onPlane, scale(p, -1)), drop));
        const a3 = at(p3), f = flatPos(p);
        const pos: Vec3 = [lerp(a3[0], f[0], flat), lerp(a3[1], f[1], flat), lerp(a3[2], f[2], flat)];
        return (
          <group key={i}>
            {drop > 0.05 && flat < 0.05 && <Line points={[at(p), a3]} color="#94a3b8" lineWidth={1} />}
            <mesh position={pos}>
              <sphereGeometry args={[0.065, 12, 12]} />
              <meshPhysicalMaterial color={drop > 0.95 ? '#2563eb' : '#1e293b'} clearcoat={1} />
            </mesh>
          </group>
        );
      })}
      {flat > 0.95 && (
        <group>
          <Line points={[[-2.4, -0.1, 0], [4.3, -0.1, 0]]} color={PC_COL[0]} lineWidth={2.4} />
          <Line points={[[1.0, -1.7, 0], [1.0, 1.5, 0]]} color={PC_COL[1]} lineWidth={2.4} />
          <Label position={[4.3, -0.4, 0]} size={0.18} color={PC_COL[0]}>PC1</Label>
          <Label position={[1.35, 1.5, 0]} size={0.18} color={PC_COL[1]}>PC2</Label>
          <Label position={[1.0, 2.0, 0]} size={0.2} color="#334155">{`3 features → 2 numbers per student, keeping ${pct(0) + pct(1)}% of the variance`}</Label>
        </group>
      )}
    </group>
  );
}
export function ProjectMovie() {
  return (
    <Movie3D duration={6} camera={CAM} caption={(t) => (t < 3 ? 'Drop every point straight onto the PC1–PC2 plane (the yellow sheet)' : 'Lay the sheet flat: each student is now 2 coordinates instead of 3')}>
      <ProjectScene />
    </Movie3D>
  );
}

/* ---------- 6. SVD gives the same answer ---------- */
function SvdScene() {
  const t = useSceneTime();
  const a = seg(t, 0.4, 1.4), b = seg(t, 1.6, 2.6), c = seg(t, 2.8, 3.8);
  const sig = EIG.vals.map((l) => Math.sqrt(l * (M - 1)));
  const block = (x: number, w: number, h: number, color: string, label: string, sub: string, on: number) => on > 0.01 && (
    <group position={[x, 0.3, 0]} scale={ease(on)}>
      <mesh>
        <boxGeometry args={[w, h, 0.25]} />
        <meshPhysicalMaterial color={color} clearcoat={1} roughness={0.3} transparent opacity={0.9} />
      </mesh>
      <Label position={[0, 0, 0.2]} size={0.3} color="#ffffff">{label}</Label>
      <Label position={[0, -h / 2 - 0.3, 0]} size={0.15} color="#334155">{sub}</Label>
    </group>
  );
  return (
    <group>
      {block(-3.9, 0.9, 2.6, '#1e293b', 'X', `${M} × 3 centred data`, 1)}
      <Label position={[-3.0, 0.3, 0]} size={0.36} color="#334155">=</Label>
      {block(-1.9, 0.9, 2.6, '#2563eb', 'U', 'each student\'s position', a)}
      {block(-0.4, 1.2, 1.2, '#dc2626', 'Σ', 'stretch per axis', b)}
      {block(1.2, 1.2, 1.2, '#f59e0b', 'Vt', 'the PC directions', c)}
      {c > 0.9 && (
        <group position={[3.6, 0.4, 0]}>
          <Label position={[0, 1.2, 0]} size={0.17} color="#334155">singular values σ</Label>
          {sig.map((s, k) => (
            <Label key={k} position={[0, 0.8 - k * 0.32, 0]} size={0.16} color={PC_COL[k]}>{`σ${k + 1} = ${f2(s)} → λ = σ²/(n−1) = ${f2(EIG.vals[k])}`}</Label>
          ))}
          <Label position={[0, -0.4, 0]} size={0.15} color="#475569">rows of Vt (V transposed) = the eigenvectors</Label>
          <Label position={[0, -0.7, 0]} size={0.15} color="#475569">X·V = the projected coordinates</Label>
        </group>
      )}
    </group>
  );
}
export function SvdMovie() {
  return (
    <Movie3D duration={4.4} camera={[0, 0.4, 9.4]} caption={(t) => (t < 1.6 ? 'SVD splits the centred data X into three matrices' : t < 2.8 ? 'Σ holds how much the data stretches along each direction' : 'Vt holds the same directions as the covariance eigenvectors, without building the covariance')}>
      <SvdScene />
    </Movie3D>
  );
}

/* ---------- 7. reconstruction and choosing k ---------- */
function ReconScene({ k }: { k: number }) {
  const err = CEN.reduce((s, p) => {
    let r: Vec3 = [0, 0, 0];
    for (let j = 0; j < k; j++) r = add(r, scale(EIG.vecs[j], proj(p, j)));
    return s + (p[0] - r[0]) ** 2 + (p[1] - r[1]) ** 2 + (p[2] - r[2]) ** 2;
  }, 0) / M;
  let cum = 0;
  return (
    <group>
      <group position={[-0.6, 0.2, 0]} scale={1.3}>
        {CEN.map((p, i) => {
          let r: Vec3 = [0, 0, 0];
          for (let j = 0; j < k; j++) r = add(r, scale(EIG.vecs[j], proj(p, j)));
          return (
            <group key={i}>
              <Line points={[at(p), at(r)]} color="#ef4444" lineWidth={1.4} />
              <mesh position={at(p)}><sphereGeometry args={[0.05, 10, 10]} /><meshStandardMaterial color="#1e293b" /></mesh>
              <mesh position={at(r)}><sphereGeometry args={[0.06, 10, 10]} /><meshStandardMaterial color="#2563eb" /></mesh>
            </group>
          );
        })}
      </group>
      <group position={[2.6, -1.4, 0]}>
        <Label position={[1.0, 3.4, 0]} size={0.17} color="#334155">variance kept</Label>
        {EIG.vals.map((l, j) => {
          const h = (l / TOTAL) * 2.8; cum += l;
          return (
            <group key={j} position={[j * 0.8, 0, 0]}>
              <mesh position={[0, h / 2, 0]}>
                <boxGeometry args={[0.5, Math.max(0.02, h), 0.3]} />
                <meshPhysicalMaterial color={j < k ? PC_COL[j] : '#cbd5e1'} clearcoat={1} />
              </mesh>
              <Label position={[0, -0.25, 0]} size={0.15} color="#334155">{`PC${j + 1}`}</Label>
              <Label position={[0, h + 0.22, 0]} size={0.14} color="#334155">{`${Math.round((cum / TOTAL) * 100)}%`}</Label>
            </group>
          );
        })}
        <Label position={[1.0, -0.7, 0]} size={0.18} color="#b91c1c">{`reconstruction error ${err.toFixed(3)}`}</Label>
      </group>
    </group>
  );
}
export function ReconMovie() {
  const [k, setK] = useState(2);
  return (
    <Movie3D
      duration={2}
      camera={CAM}
      caption={() => `Keep ${k} component${k > 1 ? 's' : ''}: blue = rebuilt point, red stick = information lost`}
      controls={
        <div className="lsn-pills" role="group" aria-label="Components kept">
          {[1, 2, 3].map((n) => <button key={n} type="button" aria-pressed={k === n} onClick={() => setK(n)}>{`keep ${n}`}</button>)}
        </div>
      }
    >
      <ReconScene k={k} />
    </Movie3D>
  );
}
