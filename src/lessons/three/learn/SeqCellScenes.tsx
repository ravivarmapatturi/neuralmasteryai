/**
 * Inside the cell: RNN, LSTM and GRU drawn in the standard cell-diagram layout (state line along the top,
 * σ / tanh gate blocks, pointwise × and + nodes). Signals flow through in phases and every value shown is
 * computed in seqCells.ts on three real months of listings.
 */
import { Line } from '@react-three/drei';
import { useState, type ReactNode } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { CELL_MONTHS, CELL_RAW, GRU_STEPS, LSTM_STEPS, RNN_STEPS } from './seqCells';

type P = [number, number];
const v3 = (p: P, z = 0): Vec3 => [p[0], p[1], z];
const SIG = '#d97706', TANH = '#2563eb', CST = '#7c3aed', HID = '#0f766e', OFF = '#cbd5e1', INK = '#0f172a';
const f2 = (v: number) => (v >= 0 ? ' ' : '') + v.toFixed(2);
const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function along(pts: P[], u: number): P {
  const segs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = Math.max(0, Math.min(1, u)) * segs.reduce((a, b) => a + b, 0);
  for (let i = 0; i < segs.length; i++) {
    if (d <= segs[i] || i === segs.length - 1) { const k = segs[i] ? d / segs[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; }
    d -= segs[i];
  }
  return pts[pts.length - 1];
}
/** a wire: grey until its phase starts, then coloured, with a dot travelling along it during the phase */
function Wire({ pts, u, color, w = 2.2 }: { pts: P[]; u: number; color: string; w?: number }) {
  const on = u > 0;
  return (
    <group>
      <Line points={pts.map((p) => v3(p))} color={on ? color : OFF} lineWidth={on ? w : 1.4} />
      {u > 0 && u < 1 && <mesh position={v3(along(pts, u), 0.05)}><sphereGeometry args={[0.07, 14, 14]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} /></mesh>}
    </group>
  );
}
function Gate({ p, sym, color, on, value, name, below }: { p: P; sym: string; color: string; on: boolean; value?: string; name?: string; below?: boolean }) {
  return (
    <group position={v3(p)}>
      <mesh><boxGeometry args={[0.56, 0.36, 0.14]} /><meshStandardMaterial color={on ? color : '#e2e8f0'} /></mesh>
      <Label position={[0, 0, 0.09]} size={0.17} color={on ? '#ffffff' : '#64748b'}>{sym}</Label>
      {name && <Label position={[0, below ? -0.34 : 0.32, 0]} size={0.12} color={color}>{name}</Label>}
      {on && value && <Label position={[0.36, below ? 0.28 : -0.3, 0]} size={0.13} color={INK} anchorX="left">{value}</Label>}
    </group>
  );
}
function Op({ p, sym, on, value, vPos = [0.22, 0.24] }: { p: P; sym: string; on: boolean; value?: string; vPos?: P }) {
  return (
    <group position={v3(p)}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.16, 0.16, 0.08, 28]} /><meshStandardMaterial color={on ? '#fef3c7' : '#f8fafc'} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.01]}><cylinderGeometry args={[0.185, 0.185, 0.06, 28]} /><meshStandardMaterial color={on ? INK : '#94a3b8'} /></mesh>
      <Label position={[0, 0, 0.06]} size={0.17} color={INK}>{sym}</Label>
      {on && value && <Label position={[vPos[0], vPos[1], 0]} size={0.13} color={INK} anchorX="left">{value}</Label>}
    </group>
  );
}
/** the cell body: a soft rounded panel behind the diagram */
const Body = ({ w, h, cx = 0, cy = 0 }: { w: number; h: number; cx?: number; cy?: number }) => (
  <mesh position={[cx, cy, -0.12]}><boxGeometry args={[w, h, 0.04]} /><meshStandardMaterial color="#f1f5f9" /></mesh>
);
function Months({ m, setM }: { m: number; setM: (v: number) => void }) {
  return (
    <div className="lsn-pills" role="group" aria-label="Month">
      {CELL_MONTHS.map((t, k) => <button key={t} type="button" aria-pressed={m === k} onClick={() => setM(k)}>{`${MN[t % 12]}: ${CELL_RAW[k]} listings`}</button>)}
    </div>
  );
}
function CellMovie({ scene, caption, dur }: { scene: (m: number) => ReactNode; caption: string; dur: number }) {
  const [m, setM] = useState(1);
  return (
    <Movie3D key={m} duration={dur} camera={[0, 0, 10.4]} caption={() => caption} controls={<Months m={m} setM={setM} />}>
      {scene(m)}
    </Movie3D>
  );
}

/* ---------- vanilla RNN ---------- */
function RnnCell({ m }: { m: number }) {
  const t = useSceneTime(), s = RNN_STEPS[m];
  const a = seg(t, 0.2, 1.4), b = seg(t, 1.6, 2.6), c = seg(t, 2.8, 4.2);
  return (
    <group scale={1.2}>
      <Body w={3.0} h={1.6} cx={0.1} cy={0} />
      <Wire pts={[[-3.6, 0], [-0.82, 0]]} u={a} color={HID} w={2.8} />
      <Wire pts={[[-0.65, -1.9], [-0.65, -0.18]]} u={a} color={TANH} w={2.8} />
      <Op p={[-0.65, 0]} sym="+" on={b > 0} value={`= ${s.pre.toFixed(2)}`} vPos={[0.15, -0.4]} />
      <Wire pts={[[-0.47, 0], [0.32, 0]]} u={b} color={INK} w={2.8} />
      <Gate p={[0.62, 0]} sym="tanh" color={TANH} on={c > 0} />
      <Wire pts={[[0.9, 0], [3.6, 0]]} u={c} color={HID} w={2.8} />
      <Wire pts={[[2.2, 0], [2.2, 1.5]]} u={c} color={HID} w={2.8} />
      <Label position={[-3.6, 0.3, 0]} size={0.14} color={HID} anchorX="left">{`h_(t−1) = ${s.hPrev.toFixed(2)}`}</Label>
      <Label position={[-0.65, -2.15, 0]} size={0.14} color={TANH}>{`x_t = ${s.x.toFixed(2)}  (${CELL_RAW[m]} listings, scaled)`}</Label>
      {c > 0.95 && <Label position={[2.35, 1.5, 0]} size={0.14} color={HID} anchorX="left">{`h_t = ${s.h.toFixed(2)} → output`}</Label>}
      <Label position={[3.6, -0.3, 0]} size={0.13} color={HID} anchorX="right">h_t → next month</Label>
      <Label position={[-1.0, 1.25, 0]} size={0.13} color="#334155">{'+ adds 0.8·h_(t−1) + 1.0·x_t, then tanh'}</Label>
    </group>
  );
}

/* ---------- LSTM ---------- */
function LstmCell({ m }: { m: number }) {
  const t = useSceneTime(), s = LSTM_STEPS[m];
  const p1 = seg(t, 0.2, 1.3), p2 = seg(t, 1.4, 2.6), p3 = seg(t, 2.7, 3.9), p4 = seg(t, 4.0, 5.2), p5 = seg(t, 5.3, 6.4);
  const CY = 1.35, BUS = -1.4, GY = -0.4;
  const F: P = [-2.6, GY], I: P = [-1.3, GY], G: P = [-0.1, GY], O: P = [1.1, GY];
  const MF: P = [-2.6, CY], ADD: P = [-0.7, CY], MIG: P = [-0.7, 0.5], TC: P = [2.3, 0.5], MO: P = [2.3, GY];
  return (
    <group scale={1.12}>
      <Body w={6.6} h={3.4} cx={0} cy={0} />
      <Wire pts={[[-4.0, BUS], [O[0], BUS]]} u={p1} color={HID} />
      <Wire pts={[[-3.4, -2.2], [-3.4, BUS]]} u={p1} color={TANH} />
      {[F, I, G, O].map((q, k) => <Wire key={k} pts={[[q[0], BUS], [q[0], GY - 0.18]]} u={p1} color={INK} />)}
      <Gate p={F} sym="σ" color={SIG} on={p2 > 0} name="forget f" below value={f2(s.f)} />
      <Gate p={I} sym="σ" color={SIG} on={p2 > 0} name="input i" below value={f2(s.i)} />
      <Gate p={G} sym="tanh" color={TANH} on={p2 > 0} name="candidate g" below value={f2(s.g)} />
      <Gate p={O} sym="σ" color={SIG} on={p2 > 0} name="output o" below value={f2(s.o)} />
      <Wire pts={[[-4.0, CY], [MF[0] - 0.19, CY]]} u={p3} color={CST} w={3.2} />
      <Wire pts={[[F[0], GY + 0.18], [MF[0], CY - 0.19]]} u={p3} color={SIG} />
      <Op p={MF} sym="×" on={p3 > 0} value={`keep ${(s.f * s.cPrev).toFixed(2)}`} vPos={[0.22, 0.27]} />
      <Wire pts={[[I[0], GY + 0.18], [I[0], MIG[1]], [MIG[0] - 0.19, MIG[1]]]} u={p3} color={SIG} />
      <Wire pts={[[G[0], GY + 0.18], [G[0], MIG[1]], [MIG[0] + 0.19, MIG[1]]]} u={p3} color={TANH} />
      <Op p={MIG} sym="×" on={p3 > 0} value={`write ${(s.i * s.g).toFixed(2)}`} vPos={[0.22, 0.24]} />
      <Wire pts={[[MF[0] + 0.19, CY], [ADD[0] - 0.19, CY]]} u={p4} color={CST} w={3.2} />
      <Wire pts={[[MIG[0], MIG[1] + 0.19], [ADD[0], CY - 0.19]]} u={p4} color={CST} />
      <Op p={ADD} sym="+" on={p4 > 0} value={`c_t = ${s.c.toFixed(2)}`} vPos={[0.22, 0.27]} />
      <Wire pts={[[ADD[0] + 0.19, CY], [4.0, CY]]} u={p4} color={CST} w={3.2} />
      <Wire pts={[[TC[0], CY], [TC[0], TC[1] + 0.18]]} u={p5} color={CST} />
      <Gate p={TC} sym="tanh" color={TANH} on={p5 > 0} value={f2(s.tc)} />
      <Wire pts={[[TC[0], TC[1] - 0.18], [MO[0], MO[1] + 0.19]]} u={p5} color={TANH} />
      <Wire pts={[[O[0] + 0.28, GY], [MO[0] - 0.19, GY]]} u={p5} color={SIG} />
      <Op p={MO} sym="×" on={p5 > 0} />
      <Wire pts={[[MO[0] + 0.19, GY], [3.2, GY], [3.2, BUS], [4.0, BUS]]} u={p5} color={HID} />
      <Wire pts={[[3.2, GY], [3.2, 2.2]]} u={p5} color={HID} />
      <Label position={[-4.0, CY + 0.28, 0]} size={0.14} color={CST} anchorX="left">{`c_(t−1) = ${s.cPrev.toFixed(2)}`}</Label>
      <Label position={[-4.0, BUS + 0.26, 0]} size={0.14} color={HID} anchorX="left">{`h_(t−1) = ${s.hPrev.toFixed(2)}`}</Label>
      <Label position={[-3.4, -2.45, 0]} size={0.14} color={TANH}>{`x_t = ${s.x.toFixed(2)}`}</Label>
      <Label position={[4.0, CY + 0.28, 0]} size={0.13} color={CST} anchorX="right">cell state → next month</Label>
      {p5 > 0.95 && <Label position={[3.35, 2.2, 0]} size={0.14} color={HID} anchorX="left">{`h_t = ${s.h.toFixed(2)}`}</Label>}
      <Label position={[4.0, BUS - 0.28, 0]} size={0.13} color={HID} anchorX="right">h_t → next month</Label>
    </group>
  );
}

/* ---------- GRU ---------- */
function GruCell({ m }: { m: number }) {
  const t = useSceneTime(), s = GRU_STEPS[m];
  const p1 = seg(t, 0.2, 1.3), p2 = seg(t, 1.4, 2.5), p3 = seg(t, 2.6, 3.7), p4 = seg(t, 3.8, 4.9), p5 = seg(t, 5.0, 6.2);
  const HY = 1.35, BUS = -1.4, GY = -0.4;
  const R: P = [-2.6, GY], Z: P = [-0.6, GY], N: P = [0.9, GY];
  const MR: P = [-2.0, 0.45], ONE: P = [-0.6, 0.85], MK: P = [-0.6, HY], MZ: P = [2.2, 0.1], ADD: P = [2.2, HY];
  return (
    <group scale={1.12}>
      <Body w={6.6} h={3.4} cx={0} cy={0} />
      <Wire pts={[[-4.0, HY], [MK[0] - 0.19, HY]]} u={p1} color={HID} w={3.2} />
      <Wire pts={[[-3.4, HY], [-3.4, BUS], [N[0], BUS]]} u={p1} color={HID} />
      <Wire pts={[[-2.95, -2.2], [-2.95, BUS]]} u={p1} color={TANH} />
      {[R, Z, N].map((q, k) => <Wire key={k} pts={[[q[0], BUS], [q[0], GY - 0.18]]} u={p1} color={INK} />)}
      <Gate p={R} sym="σ" color={SIG} on={p2 > 0} name="reset r" below value={f2(s.r)} />
      <Gate p={Z} sym="σ" color={SIG} on={p2 > 0} name="update z" below value={f2(s.z)} />
      <Wire pts={[[R[0], GY + 0.18], [R[0], MR[1]], [MR[0] - 0.19, MR[1]]]} u={p3} color={SIG} />
      <Wire pts={[[MR[0], HY], [MR[0], MR[1] + 0.19]]} u={p3} color={HID} />
      <Op p={MR} sym="×" on={p3 > 0} value={`r·h = ${s.rh.toFixed(2)}`} vPos={[0.3, 0.2]} />
      <Wire pts={[[MR[0] + 0.19, MR[1]], [N[0], MR[1]], [N[0], GY + 0.18]]} u={p3} color={HID} />
      <Gate p={N} sym="tanh" color={TANH} on={p3 > 0.9} name="candidate n" below value={f2(s.n)} />
      <Wire pts={[[Z[0], GY + 0.18], [ONE[0], ONE[1] - 0.19]]} u={p4} color={SIG} />
      <Op p={ONE} sym="1−" on={p4 > 0} />
      <Wire pts={[[ONE[0], ONE[1] + 0.19], [MK[0], HY - 0.19]]} u={p4} color={SIG} />
      <Op p={MK} sym="×" on={p4 > 0} value={`keep ${s.keep.toFixed(2)}`} vPos={[0.22, 0.27]} />
      <Wire pts={[[Z[0], 0.1], [MZ[0] - 0.19, MZ[1]]]} u={p4} color={SIG} />
      <Wire pts={[[N[0] + 0.28, GY], [MZ[0], GY], [MZ[0], MZ[1] - 0.19]]} u={p4} color={TANH} />
      <Op p={MZ} sym="×" on={p4 > 0} value={`add ${s.add.toFixed(2)}`} vPos={[0.24, -0.02]} />
      <Wire pts={[[MK[0] + 0.19, HY], [ADD[0] - 0.19, HY]]} u={p5} color={HID} w={3.2} />
      <Wire pts={[[MZ[0], MZ[1] + 0.19], [ADD[0], HY - 0.19]]} u={p5} color={HID} />
      <Op p={ADD} sym="+" on={p5 > 0} value={`h_t = ${s.h.toFixed(2)}`} vPos={[0.22, 0.27]} />
      <Wire pts={[[ADD[0] + 0.19, HY], [4.0, HY]]} u={p5} color={HID} w={3.2} />
      <Label position={[-4.0, HY + 0.28, 0]} size={0.14} color={HID} anchorX="left">{`h_(t−1) = ${s.hPrev.toFixed(2)}`}</Label>
      <Label position={[-2.95, -2.45, 0]} size={0.14} color={TANH}>{`x_t = ${s.x.toFixed(2)}`}</Label>
      <Label position={[4.0, HY - 0.3, 0]} size={0.13} color={HID} anchorX="right">h_t → next month</Label>
    </group>
  );
}

export const RnnCellMovie = () => <CellMovie dur={5} caption="Inside an RNN cell: add, then squash" scene={(m) => <RnnCell m={m} />} />;
export const LstmCellMovie = () => <CellMovie dur={7} caption="LSTM: gates decide keep, write, show" scene={(m) => <LstmCell m={m} />} />;
export const GruCellMovie = () => <CellMovie dur={7} caption="GRU: reset and update gates, one state" scene={(m) => <GruCell m={m} />} />;
