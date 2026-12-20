/**
 * Linear regression as ONE continuous story (linregData.ts). Every lesson step plays one phase, and each phase
 * starts exactly where the previous one ended, so moving to the next step continues the motion:
 *  0 data  → 1 split → 2 houses fly onto the plot as (size, price) points → 3 gradient descent, epoch by epoch
 *  → 4 residual arrows and MSE → 5 predict a new house, check validation/test.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../kit/arch';
import { at, Frame, type Box } from './ml1Plot';
import { EPOCHS, LCHECK, LERR, LFIT2, LGD, LHOUSES, LNORMAL, LR, LRESID, LTRAIN, lpoly, lpredict, NEW_PRED, NEW_SIZE, type LHouse } from './linregData';

const TONE = { train: '#93c5fd', val: '#fcd34d', test: '#86efac' } as const;
const EDGE = { train: '#1d4ed8', val: '#b45309', test: '#15803d' } as const;
const INK = '#0f172a';
const B: Box = { x0: -1.0, y0: -1.9, w: 5.4, h: 3.7, xr: [40, 190], yr: [30, 120] };

/* where each house sits in each phase */
const gridP = (i: number): Vec3 => [-4.2 + (i % 8) * 1.2, 1.15 - Math.floor(i / 8) * 1.25, 0];
const partIdx = (h: LHouse) => LHOUSES.filter((x) => x.part === h.part).indexOf(h);
const splitP = (h: LHouse): Vec3 => {
  const k = partIdx(h);
  if (h.part === 'train') return [-4.5 + (k % 4) * 1.0, 1.25 - Math.floor(k / 4) * 1.0, 0];
  return [h.part === 'val' ? 0.6 : 2.6, 1.25 - k * 1.0, 0];
};
const asideP = (h: LHouse): Vec3 => [h.part === 'val' ? -4.6 : -3.6, 1.55 - partIdx(h) * 0.5, 0];
const plotP = (h: LHouse): Vec3 => at(B, h.size, h.price, 0.05) as Vec3;
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

function House({ p, h, scale = 1, dot = 0, label = true, dim = false }: { p: Vec3; h: LHouse; scale?: number; dot?: number; label?: boolean; dim?: boolean }) {
  const s = (0.32 + (h.size / 176) * 0.28) * scale * (1 - dot);
  return (
    <group position={p}>
      {s > 0.01 && (
        <group scale={s}>
          <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.9, 0.6, 0.5]} /><meshStandardMaterial color={TONE[h.part]} transparent opacity={dim ? 0.35 : 1} /><Edges color={EDGE[h.part]} /></mesh>
          <mesh position={[0, 0.82, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.7, 0.45, 4]} /><meshStandardMaterial color="#e2e8f0" transparent opacity={dim ? 0.35 : 1} /></mesh>
        </group>
      )}
      {dot > 0 && <mesh position={[0, 0, 0.02]} scale={dot}><sphereGeometry args={[0.075, 16, 16]} /><meshStandardMaterial color={EDGE[h.part]} /></mesh>}
      {label && dot < 0.5 && <Label position={[0, -0.22, 0.05]} size={0.095} color={INK}>{`${h.size} m² · ₹${h.price}L`}</Label>}
    </group>
  );
}

function Story({ phase }: { phase: number }) {
  const t = useSceneTime();
  const u = ease(seg(t, 0.3, 2.3)); // main motion of this phase
  const showPlot = phase >= 2;
  const plotIn = phase === 2 ? ease(seg(t, 0.2, 1.0)) : phase > 2 ? 1 : 0;
  // gradient descent progress
  const ep = phase === 3 ? Math.min(EPOCHS, Math.floor(seg(t, 0.4, 5.4) * (EPOCHS + 0.99))) : phase > 3 ? EPOCHS : 0;
  const g = LGD[ep];
  const lineOn = phase >= 3;
  const resid = phase === 4 ? seg(t, 0.4, 2.4) : phase > 4 ? 1 : 0;
  const pred = phase === 5 ? seg(t, 0.4, 2.0) : 0, held = phase === 5 ? seg(t, 2.4, 3.6) : 0;

  return (
    <group>
      {showPlot && (
        <group scale={[1, plotIn, 1]} position={[0, (1 - plotIn) * -1.9, 0]}>
          <Frame b={B} title="training houses: size → price" xl="size (m²)" yl="price (₹ lakh)">
            {[50, 100, 150].map((v) => <Label key={`x${v}`} position={[at(B, v, 30)[0], B.y0 - 0.42, 0]} size={0.1} color="#64748b">{String(v)}</Label>)}
            {[40, 80, 120].map((v) => <Label key={`y${v}`} position={[B.x0 - 0.1, at(B, 40, v)[1], 0]} size={0.1} color="#64748b" anchorX="right">{String(v)}</Label>)}
          </Frame>
        </group>
      )}
      {LHOUSES.map((h, i) => {
        let p: Vec3 = gridP(i), dot = 0, dim = false, label = true;
        if (phase === 1) p = mix(gridP(i), splitP(h), u);
        if (phase >= 2) {
          if (h.part === 'train') {
            const v = phase === 2 ? u : 1;
            p = mix(splitP(h), plotP(h), v); dot = v; label = v < 0.5;
          } else {
            p = phase === 2 ? mix(splitP(h), asideP(h), u) : asideP(h); dim = !(phase === 5 && held > 0); label = false;
            if (phase === 5 && held > 0) { p = mix(asideP(h), plotP(h), ease(held)); dot = ease(held); }
          }
        }
        return <House key={h.id} p={p} h={h} dot={dot} dim={dim} label={label} scale={phase >= 2 && h.part !== 'train' ? 0.8 : 1} />;
      })}
      {phase === 1 && u > 0.6 && <>
        <Label position={[-3.0, 1.95, 0]} size={0.14} color={EDGE.train}>training: 16 houses (learn from these)</Label>
        <Label position={[0.6, 1.95, 0]} size={0.14} color={EDGE.val}>validation: 4</Label>
        <Label position={[2.6, 1.95, 0]} size={0.14} color={EDGE.test}>test: 4</Label>
      </>}
      {phase >= 2 && <Label position={[-4.1, 1.95, 0]} size={0.12} color="#64748b">held out (not trained on)</Label>}
      {phase === 2 && u > 0.5 && <Label position={[1.7, -2.55, 0]} size={0.13} color={INK}>each house becomes one point: x = its size, y = its price</Label>}

      {/* the model line: price = w·size + b */}
      {lineOn && (() => {
        const a = at(B, 40, lpredict(40, g.w, g.b), 0.04), c = at(B, 190, lpredict(190, g.w, g.b), 0.04);
        return <Line points={[a, c]} color="#dc2626" lineWidth={3} />;
      })()}
      {lineOn && (
        <group position={[-4.7, -0.6, 0]}>
          <Label position={[0, 0.3, 0]} size={0.13} color={INK} anchorX="left">{`epoch ${ep} / ${EPOCHS}   (learning rate ${LR})`}</Label>
          <Label position={[0, 0.0, 0]} size={0.13} color="#dc2626" anchorX="left">{`price = ${g.w.toFixed(3)} · size + ${g.b.toFixed(2)}`}</Label>
          <Label position={[0, -0.3, 0]} size={0.13} color={INK} anchorX="left">{`training MSE = ${g.mse.toFixed(1)}`}</Label>
        </group>
      )}
      {/* loss curve during training */}
      {phase === 3 && (
        <group>
          <Line points={LGD.slice(0, ep + 1).map((s, k) => [-4.7 + (k / EPOCHS) * 2.6, -1.9 + Math.min(1, Math.log10(s.mse) / Math.log10(LGD[0].mse)) * 0.8, 0] as Vec3)} color="#7c3aed" lineWidth={2} />
          <Label position={[-4.7, -2.15, 0]} size={0.1} color="#7c3aed" anchorX="left">MSE per epoch (log scale)</Label>
        </group>
      )}
      {/* residuals: arrows from each training point to the line */}
      {resid > 0 && LHOUSES.filter((h) => h.part === 'train').map((h, k) => {
        if (k / 16 > resid) return null;
        const yhat = lpredict(h.size, g.w, g.b), e = h.price - yhat;
        const p0 = at(B, h.size, yhat, 0.06), p1 = at(B, h.size, h.price, 0.06);
        return <Arrow key={h.id} from={p0 as Vec3} to={[p1[0], p1[1] - Math.sign(e) * 0.08, 0.06]} color={e >= 0 ? '#16a34a' : '#ea580c'} width={1.6} head={0.06} />;
      })}
      {phase === 4 && resid >= 1 && <>
        <Label position={[1.7, -2.55, 0]} size={0.13} color={INK}>{`MSE = average of the 16 squared arrow lengths = ${LERR.trainMse.toFixed(1)}  (RMSE ${Math.sqrt(LERR.trainMse).toFixed(1)} lakh)`}</Label>
        <Label position={[1.7, 2.25, 0]} size={0.11} color="#475569">green: real price above the line · orange: below</Label>
      </>}
      {/* prediction for a new house, then validation / test points */}
      {pred > 0 && (() => {
        const base = at(B, NEW_SIZE, 30, 0.07), hit = at(B, NEW_SIZE, NEW_PRED, 0.07), axis = at(B, 40, NEW_PRED, 0.07);
        return (
          <group>
            <Arrow from={base as Vec3} to={mix(base as Vec3, hit as Vec3, Math.min(1, pred * 1.6))} color="#7c3aed" width={2} head={0.08} />
            {pred > 0.65 && <Arrow from={hit as Vec3} to={axis as Vec3} color="#7c3aed" width={2} head={0.08} />}
            {pred > 0.65 && <Label position={[hit[0] + 0.15, hit[1] + 0.3, 0]} size={0.13} color="#7c3aed" anchorX="left">{`new ${NEW_SIZE} m² house → ₹${NEW_PRED.toFixed(1)} lakh`}</Label>}
          </group>
        );
      })()}
      {phase === 5 && held >= 1 && <Label position={[1.7, -2.55, 0]} size={0.13} color={INK}>{`unseen houses: validation RMSE ${LERR.valRmse.toFixed(1)}, test RMSE ${LERR.testRmse.toFixed(1)} lakh (training ${Math.sqrt(LERR.trainMse).toFixed(1)})`}</Label>}
    </group>
  );
}

const CAPS = ['24 houses: size and price', 'Split before training', 'Houses become points', 'Training: adjust w and b each epoch', 'Error: how far points are from the line', 'Predict new houses, check unseen ones'];
const DUR = [2.6, 2.8, 2.8, 6.0, 3.0, 4.0];
export function LinRegStoryMovie({ phase }: { phase: number }) {
  return (
    <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}>
      <Story phase={phase} />
    </Movie3D>
  );
}

/* ---------- step 7: two features → a plane in 3D ---------- */
const PX = (s: number) => -3 + ((s - 40) / 150) * 6, PZ = (b: number) => -1.5 + ((b - 1) / 4) * 3, PY = (p: number) => -1.6 + ((p - 30) / 90) * 3.4;
function PlaneScene() {
  const t = useSceneTime();
  const pts = seg(t, 0.2, 1.4), rise = ease(seg(t, 1.6, 3.0)), sticks = seg(t, 3.2, 4.2);
  const f = (s: number, b: number) => LFIT2.b + LFIT2.wSize * s + LFIT2.wBeds * b;
  const mean = LTRAIN.reduce((a, h) => a + h.price, 0) / LTRAIN.length;
  const yAt = (s: number, b: number) => PY(lerp(mean, f(s, b), rise));
  const corners: Vec3[] = [[40, 1], [190, 1], [190, 5], [40, 5]].map(([s, b]) => [PX(s), yAt(s, b), PZ(b)]);
  return (
    <group rotation={[0.05, -0.55, 0]}>
      <Line points={[[-3, -1.6, -1.5], [3.2, -1.6, -1.5]]} color="#64748b" lineWidth={1.5} />
      <Line points={[[-3, -1.6, -1.5], [-3, 2.0, -1.5]]} color="#64748b" lineWidth={1.5} />
      <Line points={[[-3, -1.6, -1.5], [-3, -1.6, 1.7]]} color="#64748b" lineWidth={1.5} />
      <Label position={[3.4, -1.6, -1.5]} size={0.13} color={INK} anchorX="left">size (m²)</Label>
      <Label position={[-3, 2.2, -1.5]} size={0.13} color={INK}>price (₹ lakh)</Label>
      <Label position={[-3, -1.6, 2.0]} size={0.13} color={INK}>bedrooms</Label>
      {pts > 0 && LTRAIN.map((h, k) => k / LTRAIN.length <= pts && (
        <mesh key={h.id} position={[PX(h.size), PY(h.price), PZ(h.beds)]}><sphereGeometry args={[0.09, 16, 16]} /><meshStandardMaterial color={EDGE.train} /></mesh>
      ))}
      {rise > 0 && (
        <mesh>
          <bufferGeometry onUpdate={(g) => g.computeVertexNormals()}>
            <bufferAttribute attach="attributes-position" args={[new Float32Array([...corners[0], ...corners[1], ...corners[2], ...corners[0], ...corners[2], ...corners[3]]), 3]} />
          </bufferGeometry>
          <meshStandardMaterial color="#fca5a5" transparent opacity={0.45} side={2} />
        </mesh>
      )}
      {rise > 0 && <Line points={[...corners, corners[0]]} color="#dc2626" lineWidth={2} />}
      {sticks > 0 && LTRAIN.map((h) => <Line key={`s${h.id}`} points={[[PX(h.size), PY(h.price), PZ(h.beds)], [PX(h.size), yAt(h.size, h.beds), PZ(h.beds)]]} color={h.price >= f(h.size, h.beds) ? '#16a34a' : '#ea580c'} lineWidth={1.6} />)}
      <Label position={[0, -2.5, 0]} size={0.14} color={INK}>{`plane: price = ${LFIT2.wSize.toFixed(3)}·size + ${LFIT2.wBeds.toFixed(2)}·bedrooms + ${LFIT2.b.toFixed(2)}`}</Label>
    </group>
  );
}
export const PlaneMovie = () => (
  <Movie3D duration={4.6} once camera={[0, 1.2, 10.4]} caption={() => 'Two features: the line becomes a plane'}><PlaneScene /></Movie3D>
);

/* ---------- step 8: assumptions, checked on our residuals ---------- */
type Check = 'linear' | 'spread' | 'normal' | 'independent' | 'collinear';
const RB: Box = { x0: -3.4, y0: -1.7, w: 6.8, h: 3.3, xr: [40, 190], yr: [-16, 16] };
function AssumptionScene({ c }: { c: Check }) {
  const t = useSceneTime(), show = seg(t, 0.2, 1.6);
  const sdAll = Math.sqrt(LRESID.reduce((s, x) => s + x.r ** 2, 0) / LRESID.length);
  if (c === 'normal') {
    const bins = [-15, -10, -5, 0, 5, 10, 15], counts = bins.slice(0, -1).map((lo, i) => LRESID.filter((x) => x.r >= lo && x.r < bins[i + 1]).length);
    const HB: Box = { x0: -3.0, y0: -1.7, w: 6.0, h: 3.2, xr: [-15, 15], yr: [0, 7] };
    const pdf = (x: number) => (LRESID.length * 5) / (sdAll * Math.sqrt(2 * Math.PI)) * Math.exp(-(x * x) / (2 * sdAll * sdAll));
    return (
      <group>
        <Frame b={HB} title="histogram of the 16 residuals (₹ lakh)" xl="residual = real − predicted" />
        {counts.map((n, i) => { const x0 = at(HB, bins[i] + 0.3, 0), x1 = at(HB, bins[i + 1] - 0.3, 0), h = (n / 7) * HB.h * show; return <mesh key={i} position={[(x0[0] + x1[0]) / 2, HB.y0 + h / 2, 0]}><boxGeometry args={[x1[0] - x0[0], Math.max(0.01, h), 0.1]} /><meshStandardMaterial color="#93c5fd" /></mesh>; })}
        {bins.map((b) => <Label key={b} position={[at(HB, b, 0)[0], HB.y0 - 0.42, 0]} size={0.1} color="#64748b">{String(b)}</Label>)}
        <Line points={Array.from({ length: 61 }, (_, k) => { const x = -15 + k * 0.5; return at(HB, x, pdf(x)); })} color="#dc2626" lineWidth={2} />
        <Label position={[0, 2.15, 0]} size={0.12} color="#dc2626">{`red: normal curve with the same spread (σ = ${sdAll.toFixed(1)})`}</Label>
      </group>
    );
  }
  if (c === 'collinear') {
    const CB: Box = { x0: -3.0, y0: -1.7, w: 6.0, h: 3.2, xr: [40, 190], yr: [0.5, 5.5] };
    return (
      <group>
        <Frame b={CB} title="the two features against each other" xl="size (m²)" yl="bedrooms" />
        {LTRAIN.map((h, k) => k / LTRAIN.length <= show && <mesh key={h.id} position={at(CB, h.size, h.beds, 0.04)}><sphereGeometry args={[0.08, 14, 14]} /><meshStandardMaterial color={EDGE.train} /></mesh>)}
        <Label position={[0, 2.15, 0]} size={0.13} color={INK}>{`correlation(size, bedrooms) = ${LCHECK.corrSizeBeds.toFixed(2)}: they carry almost the same information`}</Label>
      </group>
    );
  }
  const xOf = (x: (typeof LRESID)[number], k: number) => (c === 'independent' ? 40 + (k / (LRESID.length - 1)) * 150 : x.size);
  return (
    <group>
      <Frame b={RB} title={c === 'independent' ? 'residuals in the order the houses were recorded' : 'residual (real − predicted) against size'} xl={c === 'independent' ? 'record order →' : 'size (m²)'} yl="residual" />
      <Line points={[at(RB, 40, 0), at(RB, 190, 0)]} color="#64748b" lineWidth={1.4} dashed dashSize={0.1} gapSize={0.08} />
      {c === 'spread' && [[40, 115, LCHECK.sdSmall], [115, 190, LCHECK.sdLarge]].map(([a, b, sd], i) => {
        const p0 = at(RB, a, -sd, -0.01), p1 = at(RB, b, sd, -0.01);
        return <mesh key={i} position={[(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, -0.01]}><planeGeometry args={[p1[0] - p0[0], p1[1] - p0[1]]} /><meshBasicMaterial color={i ? '#fde68a' : '#bbf7d0'} transparent opacity={0.6} /></mesh>;
      })}
      {LRESID.map((x, k) => k / LRESID.length <= show && <mesh key={k} position={at(RB, xOf(x, k), x.r, 0.05)}><sphereGeometry args={[0.08, 14, 14]} /><meshStandardMaterial color={x.r >= 0 ? '#16a34a' : '#ea580c'} /></mesh>)}
      {c === 'spread' && <Label position={[0, 2.15, 0]} size={0.12} color={INK}>{`spread (±1 sd): ${LCHECK.sdSmall.toFixed(1)} for smaller houses, ${LCHECK.sdLarge.toFixed(1)} for larger ones`}</Label>}
      {c === 'linear' && <Label position={[0, 2.15, 0]} size={0.12} color={INK}>{`no curve or trend left in the residuals; their average is ${LCHECK.meanResid.toFixed(2)}`}</Label>}
      {c === 'independent' && <Label position={[0, 2.15, 0]} size={0.12} color={INK}>no runs of same-sign residuals: one sale does not predict the next</Label>}
    </group>
  );
}
const CHECKS: [Check, string][] = [['linear', 'linearity'], ['spread', 'constant spread'], ['independent', 'independence'], ['normal', 'normal errors'], ['collinear', 'multicollinearity']];
export function AssumptionsMovie() {
  const [c, setC] = useState<Check>('linear');
  return (
    <Movie3D key={c} duration={2.2} once camera={[0, 0, 10.2]} caption={() => CHECKS.find(([k]) => k === c)![1]}
      controls={<div className="lsn-pills" role="group" aria-label="Assumption">{CHECKS.map(([k, l]) => <button key={k} type="button" aria-pressed={c === k} onClick={() => setC(k)}>{l}</button>)}</div>}>
      <AssumptionScene c={c} />
    </Movie3D>
  );
}

/* ---------- normal equation: the matrices with the real numbers ---------- */
function Panel({ p, title, rows, color = '#eef2ff', w = 2.2, show = 1 }: { p: Vec3; title: string; rows: string[]; color?: string; w?: number; show?: number }) {
  if (show <= 0) return null;
  const h = 0.36 + rows.length * 0.27;
  return (
    <group position={p} scale={0.6 + 0.4 * Math.min(1, show)}>
      <mesh><boxGeometry args={[w, h, 0.08]} /><meshStandardMaterial color={color} /><Edges color="#475569" /></mesh>
      <Label position={[0, h / 2 + 0.18, 0.06]} size={0.13} color={INK}>{title}</Label>
      {rows.map((r, i) => <Label key={i} position={[0, h / 2 - 0.3 - i * 0.27, 0.06]} size={0.13} color={INK}>{r}</Label>)}
    </group>
  );
}
function NormalEqScene() {
  const t = useSceneTime(), s = (a: number) => seg(t, a, a + 0.6);
  const N = LNORMAL, fx = (v: number) => (Math.abs(v) < 0.01 ? v.toExponential(2) : v.toFixed(Math.abs(v) < 1 ? 4 : 0));
  const tr = LTRAIN.slice(0, 3);
  return (
    <group>
      <Panel p={[-3.7, 0.9, 0]} title="X (16 × 2)" rows={[...tr.map((h) => `[ 1   ${h.size} ]`), '…  16 rows']} show={s(0.2)} />
      <Panel p={[-3.7, -1.15, 0]} title="y (16)" rows={[...tr.map((h) => `${h.price}`), '…']} w={1.2} show={s(0.6)} />
      {s(1.2) > 0 && <Arrow from={[-2.5, 0.9, 0]} to={[-1.75, 0.9, 0]} color={INK} width={1.6} head={0.08} label="XᵀX" />}
      <Panel p={[-0.5, 0.9, 0]} title="XᵀX" rows={[`[ ${N.XtX[0][0]}   ${N.XtX[0][1]} ]`, `[ ${N.XtX[1][0]}   ${N.XtX[1][1]} ]`]} show={s(1.4)} w={2.3} />
      {s(2.0) > 0 && <Label position={[-0.5, 0.0, 0]} size={0.12} color="#15803d">{`det = ${N.det.toLocaleString('en-US')} ≠ 0 → inverse exists`}</Label>}
      {s(2.4) > 0 && <Arrow from={[0.7, 0.9, 0]} to={[1.45, 0.9, 0]} color={INK} width={1.6} head={0.08} label="invert" />}
      <Panel p={[2.85, 0.9, 0]} title="(XᵀX)⁻¹" rows={[`[ ${fx(N.inv[0][0])}   ${fx(N.inv[0][1])} ]`, `[ ${fx(N.inv[1][0])}   ${fx(N.inv[1][1])} ]`]} show={s(2.6)} w={2.6} />
      <Panel p={[-0.5, -1.15, 0]} title="Xᵀy" rows={[`${N.Xty[0]}`, `${N.Xty[1].toLocaleString('en-US')}`]} w={1.6} show={s(3.2)} />
      {s(3.8) > 0 && <Arrow from={[0.4, -1.15, 0]} to={[1.75, -1.15, 0]} color="#dc2626" width={1.8} head={0.09} label="(XᵀX)⁻¹ · Xᵀy" />}
      <Panel p={[2.85, -1.15, 0]} title="θ = [b, w]" rows={[`b = ${N.theta[0].toFixed(2)}`, `w = ${N.theta[1].toFixed(4)}`]} color="#fee2e2" w={2.0} show={s(4.0)} />
      {s(4.6) > 0 && <Label position={[0, -2.45, 0]} size={0.13} color="#dc2626">{`price = ${N.theta[1].toFixed(3)} · size + ${N.theta[0].toFixed(2)}: the same line gradient descent reaches, in one step`}</Label>}
    </group>
  );
}
export const NormalEqMovie = () => <Movie3D duration={5.4} once camera={[0, 0, 10.4]} caption={() => 'Normal equation: θ = (XᵀX)⁻¹ Xᵀ y'}><NormalEqScene /></Movie3D>;

/* ---------- types: the same data, different model shapes ---------- */
type Kind = 1 | 3 | 8;
function TypesScene({ d }: { d: Kind }) {
  const t = useSceneTime(), grow = seg(t, 0.3, 1.8);
  const P = lpoly(d);
  const xs = Array.from({ length: 80 }, (_, k) => 45 + (k / 79) * 140).filter((_, k) => k / 79 <= grow);
  return (
    <group>
      <Frame b={B} title="training houses (blue), validation (amber)" xl="size (m²)" yl="price (₹ lakh)" />
      {LHOUSES.filter((h) => h.part !== 'test').map((h) => <mesh key={h.id} position={at(B, h.size, h.price, 0.05)}><sphereGeometry args={[0.075, 14, 14]} /><meshStandardMaterial color={EDGE[h.part]} /></mesh>)}
      {xs.length > 1 && <Line points={xs.map((x) => at(B, x, P.f(x), 0.04))} color="#dc2626" lineWidth={3} />}
      <group position={[-4.7, 0.6, 0]}>
        <Label position={[0, 0.3, 0]} size={0.14} color={INK} anchorX="left">{d === 1 ? 'simple: a straight line' : `polynomial, degree ${d}`}</Label>
        <Label position={[0, 0, 0]} size={0.13} color="#1d4ed8" anchorX="left">{`training RMSE ${P.trainRmse.toFixed(2)}`}</Label>
        <Label position={[0, -0.3, 0]} size={0.13} color="#b45309" anchorX="left">{`validation RMSE ${P.valRmse.toFixed(2)}`}</Label>
      </group>
    </group>
  );
}
export function TypesMovie() {
  const [d, setD] = useState<Kind>(1);
  return (
    <Movie3D key={d} duration={2.4} once camera={[0, 0, 10.6]} caption={() => (d === 1 ? 'Simple linear regression' : d === 3 ? 'Polynomial regression: still linear in the weights' : 'Degree 8: wiggles through training points')}
      controls={<div className="lsn-pills" role="group" aria-label="Model">{([1, 3, 8] as Kind[]).map((k) => <button key={k} type="button" aria-pressed={d === k} onClick={() => setD(k)}>{k === 1 ? 'simple' : `polynomial deg ${k}`}</button>)}</div>}>
      <TypesScene d={d} />
    </Movie3D>
  );
}
