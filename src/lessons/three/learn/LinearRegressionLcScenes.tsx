/**
 * Linear regression on 20 points of y = 1 + 0.8x + noise: real batch gradient descent on the MSE cost,
 * drawn both as the fitted line and as a path on the 3-D cost surface J(b, w); plus the closed-form fit and its residuals.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import { BufferAttribute, BufferGeometry, Color, DoubleSide } from 'three';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { LR, LR_CLOSED, lrCost, lrGD } from './ml1Math';
import { Curve, Dots, f3, Frame, Pills, type Box } from './ml1Plot';

export const LR_LRS = [0.02, 0.1, 0.25] as const;
export const LR_RUNS = LR_LRS.map((lr) => ({ lr, hist: lrGD(lr, 300) }));
export const J_MIN = lrCost(LR_CLOSED[0], LR_CLOSED[1]);
const B = [-1, 3] as const, W = [-0.4, 2] as const;
const H = (J: number) => Math.log10(1 + J) * 1.1;
const SX = (b: number) => ((b - B[0]) / (B[1] - B[0]) - 0.5) * 3.6, SZ = (w: number) => ((w - W[0]) / (W[1] - W[0]) - 0.5) * 3.6;

function Surface() {
  const geo = useMemo(() => {
    const n = 36, pos: number[] = [], col: number[] = [], idx: number[] = [];
    const c = new Color();
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const b = B[0] + ((B[1] - B[0]) * i) / n, w = W[0] + ((W[1] - W[0]) * j) / n, h = H(lrCost(b, w));
      pos.push(SX(b), h, SZ(w));
      c.setHSL(0.6 - Math.min(1, h / 1.6) * 0.55, 0.75, 0.6);
      col.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }, []);
  return <mesh geometry={geo}><meshStandardMaterial vertexColors side={DoubleSide} transparent opacity={0.85} /></mesh>;
}

function GDScene({ lr }: { lr: number }) {
  const t = useSceneTime();
  const hist = LR_RUNS.find((r) => r.lr === lr)!.hist;
  const k = Math.min(hist.length - 1, Math.floor(seg(t, 0.3, 5.5) ** 2 * hist.length));
  const h = hist[k];
  const b: Box = { x0: -4.4, y0: -2.1, w: 3.9, h: 3.6, xr: [0, 4], yr: [0, 5] };
  const path = hist.slice(0, k + 1).filter((_, i) => i < 30 || i % 5 === 0).map((p) => [SX(p.b), H(p.J) + 0.04, SZ(p.w)] as [number, number, number]);
  return (
    <group>
      <Frame b={b} title={`ŷ = ${f3(h.b)} + ${f3(h.w)}·x`} xl="x" yl="y" />
      <Dots b={b} pts={LR} colorOf={() => '#2563eb'} />
      <Curve b={b} f={(x) => h.b + h.w * x} color="#ea580c" />
      <group position={[2.2, -1.2, 0]} rotation={[0.55, -0.6, 0]}>
        <Surface />
        {path.length > 1 && <Line points={path} color="#111827" lineWidth={2.6} />}
        <mesh position={[SX(h.b), H(h.J) + 0.06, SZ(h.w)]}><sphereGeometry args={[0.09, 14, 12]} /><meshStandardMaterial color="#111827" /></mesh>
      </group>
      <Label position={[2.2, 2.2, 0]} size={0.14} color="#334155">{`cost surface J(b, w): step ${k}, J = ${f3(h.J)}`}</Label>
      <Label position={[2.2, 1.85, 0]} size={0.12} color="#475569">{`minimum J = ${f3(J_MIN)} (height drawn on a log scale)`}</Label>
    </group>
  );
}
export function GDMovie() {
  const [lr, setLr] = useState<number>(0.1);
  return (
    <Movie3D key={lr} duration={6} camera={[0, 0.2, 9.6]} caption={() => 'Batch gradient descent: each step moves (b, w) downhill on the MSE bowl'}
      controls={<Pills label="Learning rate" opts={LR_LRS} value={lr as (typeof LR_LRS)[number]} set={setLr} name={(v) => `α = ${v}`} />}>
      <GDScene lr={lr} />
    </Movie3D>
  );
}

/* ---------- closed form + residuals ---------- */
function ClosedScene() {
  const t = useSceneTime();
  const a = seg(t, 0.4, 2.6);
  // the closed form gives the exact solution at once: draw the final line; only the residuals animate in
  const bb = LR_CLOSED[0], ww = LR_CLOSED[1];
  const b: Box = { x0: -4.4, y0: -2.1, w: 5.4, h: 3.8, xr: [0, 4], yr: [0, 5] };
  const sq = LR.map((p) => (bb + ww * p.x - p.y) ** 2);
  const J = sq.reduce((s, v) => s + v, 0) / (2 * LR.length);
  return (
    <group>
      <Frame b={b} xl="x" yl="y" />
      <Dots b={b} pts={LR} colorOf={() => '#2563eb'} />
      <Curve b={b} f={(x) => bb + ww * x} color="#ea580c" />
      {LR.map((p, i) => { const yf = Math.max(0, Math.min(5, bb + ww * p.x)); const ye = yf + (p.y - yf) * Math.min(1, a * 1.2); return <Line key={`r${i}`} points={[[b.x0 + (p.x / 4) * b.w, b.y0 + (yf / 5) * b.h, 0.03], [b.x0 + (p.x / 4) * b.w, b.y0 + (ye / 5) * b.h, 0.03]]} color="#dc2626" lineWidth={1.3} />; })}
      <Label position={[2.9, 1.6, 0]} size={0.15} color="#334155">θ = (XᵀX)⁻¹ Xᵀy</Label>
      <Label position={[2.9, 1.15, 0]} size={0.13} color="#c2410c">{`b = ${f3(LR_CLOSED[0])}, w = ${f3(LR_CLOSED[1])}`}</Label>
      <Label position={[2.9, 0.7, 0]} size={0.13} color="#475569">{`red = residuals, J = ${f3(J)}`}</Label>
      <Label position={[2.9, 0.25, 0]} size={0.12} color="#475569">one linear solve, no learning rate</Label>
    </group>
  );
}
export function ClosedFormMovie() {
  return (
    <Movie3D duration={3} camera={[0, 0.2, 9.6]} caption={() => 'The normal equation lands on the minimum in one solve; the residuals are what MSE squares'}>
      <ClosedScene />
    </Movie3D>
  );
}
