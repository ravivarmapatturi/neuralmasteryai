/**
 * PCA as ONE continuous story (pcaStoryData.ts). The 3-D house cloud is the thread:
 *  0 raw cloud → 1 centre (subtract the mean) → 2 standardise (divide by spread) → 3 covariance matrix
 *  → 4 a direction turns until the projected variance peaks (PC1) → 5 PC2 and PC3 appear at right angles
 *  → 6 points fly onto the PC1–PC2 plane, then flatten into a 2-D chart.
 * Extra movies: eigen-decomposition, scree, reconstruction, loadings, SVD / whitening, limits.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../kit/arch';
import { at, Frame, type Box } from './ml1Plot';
import {
  CORR_FC, COV, CUM, EIG_CHECK, FEATS, HOUSES, K90, KAISER, LABELS, LAM, MEAN, N, PCV, PLANE_STATS, POWER,
  RATIO, RECON, SCALE, SCORES, SD, SIGMA, SPIRAL, SVD_ROWS, SVD_U, SVD_VT, SWEEP, SWEEP_N, WHITE, X, Z,
} from './pcaStoryData';

const INK = '#0f172a';
const BLUE = '#1d4ed8', PURPLE = '#7c3aed', RED = '#dc2626', GREEN = '#16a34a', ORANGE = '#ea580c';
const PCC = [PURPLE, ORANGE, GREEN];
const f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3);
const sg3 = (v: number) => (v >= 0 ? ' ' : '−') + Math.abs(v).toFixed(3);

/* ---------- geometry: one rotated 3-D cloud, everything goes through W() ---------- */
const CLOUD: Vec3 = [-1.7, 0.1, 0];
const RY = -0.55, RX = 0.14;
const cY = Math.cos(RY), sY = Math.sin(RY), cX = Math.cos(RX), sX = Math.sin(RX);
const W = (p: Vec3, o: Vec3 = CLOUD): Vec3 => {
  const x = p[0] * cY + p[2] * sY, z0 = -p[0] * sY + p[2] * cY;
  return [x + o[0], p[1] * cX - z0 * sX + o[1], p[1] * sX + z0 * cX + o[2]];
};
/** feature vector [size, rooms, price] → local axes x = size, y = price (up), z = rooms (depth) */
const loc = (v: number[], k: number[]): Vec3 => [v[0] * k[0], v[2] * k[2], v[1] * k[1]];
const S = 0.7;
const KR = [0.0225, 0.34, 0.036], LO = [40, 0, 20];
const ORAW: Vec3 = [-1.7, -1.4, -0.9];
const rawL = (x: number[]): Vec3 => { const p = loc(x.map((v, j) => v - LO[j]), KR); return [ORAW[0] + p[0], ORAW[1] + p[1], ORAW[2] + p[2]]; };
const cenL = (x: number[]): Vec3 => loc(x.map((v, j) => v - MEAN[j]), KR);
const stdL = (z: number[]): Vec3 => loc(z, [S, S, S]);
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const scaleV = (v: Vec3, k: number): Vec3 => [v[0] * k, v[1] * k, v[2] * k];

function Pt({ p, c = BLUE, r = 0.075, s = 1 }: { p: Vec3; c?: string; r?: number; s?: number }) {
  if (s <= 0.01) return null;
  return <mesh position={p} scale={s}><sphereGeometry args={[r, 14, 12]} /><meshStandardMaterial color={c} /></mesh>;
}

function Panel({ p, title, rows, color = '#eef2ff', w = 2.6, show = 1, size = 0.125 }: { p: Vec3; title: string; rows: string[]; color?: string; w?: number; show?: number; size?: number }) {
  if (show <= 0) return null;
  const h = 0.36 + rows.length * 0.27;
  return (
    <group position={p} scale={0.6 + 0.4 * Math.min(1, show)}>
      <mesh><boxGeometry args={[w, h, 0.08]} /><meshStandardMaterial color={color} /><Edges color="#475569" /></mesh>
      <Label position={[0, h / 2 + 0.18, 0.06]} size={0.13} color={INK}>{title}</Label>
      {rows.map((r, i) => <Label key={i} position={[0, h / 2 - 0.3 - i * 0.27, 0.06]} size={size} color={INK}>{r}</Label>)}
    </group>
  );
}

function AxesZ({ len = 2.5, labels = true, suffix = '' }: { len?: number; labels?: boolean; suffix?: string }) {
  const ax: [Vec3, string][] = [[[1, 0, 0], `size${suffix}`], [[0, 1, 0], `price${suffix}`], [[0, 0, 1], `rooms${suffix}`]];
  return (
    <group>
      {ax.map(([d, n]) => (
        <group key={n}>
          <Line points={[W(scaleV(d, -len)), W(scaleV(d, len))]} color="#94a3b8" lineWidth={1.2} />
          {labels && <Label position={W(scaleV(d, len + 0.25))} size={0.12} color="#475569">{n}</Label>}
        </group>
      ))}
    </group>
  );
}

const B2: Box = { x0: 1.4, y0: -0.8, w: 3.2, h: 1.6, xr: [-3.6, 3.6], yr: [-1.8, 1.8] };

/* ---------- the continuous story ---------- */
function Story({ phase }: { phase: number }) {
  const t = useSceneTime();
  const u = ease(seg(t, 0.3, 2.5));
  const s = (a: number) => seg(t, a, a + 0.6);
  const sweepIdx = phase === 4 ? Math.min(SWEEP_N, Math.floor(seg(t, 0.5, 6.0) * (SWEEP_N + 0.99))) : SWEEP_N;
  const sw = SWEEP[sweepIdx];
  const a1 = phase === 6 ? ease(seg(t, 0.9, 2.4)) : 0, a2 = phase === 6 ? ease(seg(t, 3.0, 4.8)) : 0;
  const planeIn = phase === 6 ? ease(seg(t, 0.2, 0.9)) : 0;
  const chartIn = phase === 6 ? ease(seg(t, 2.8, 3.4)) : 0;

  const posOf = (i: number): Vec3 => {
    const x = X[i], z = Z[i];
    if (phase === 0) return W(rawL(x));
    if (phase === 1) return W(mix(rawL(x), cenL(x), u));
    if (phase === 2) return W(mix(cenL(x), stdL(z), u));
    if (phase < 6) return W(stdL(z));
    const pl = stdL([0, 1, 2].map((j) => SCORES[i][0] * PCV[0][j] + SCORES[i][1] * PCV[1][j]));
    const w3 = W(mix(stdL(z), pl, a1));
    return mix(w3, at(B2, SCORES[i][0], SCORES[i][1], 0.06) as Vec3, a2);
  };

  const mean0 = W(phase === 0 ? rawL(MEAN) : phase === 1 ? mix(rawL(MEAN), [0, 0, 0], u) : [0, 0, 0]);
  const planeCorners: Vec3[] = ([[3.4, 1.5], [-3.4, 1.5], [-3.4, -1.5], [3.4, -1.5]] as [number, number][]).map(([a, b]) => W(stdL([0, 1, 2].map((j) => a * PCV[0][j] + b * PCV[1][j]))));
  const fadeAxes = phase === 6 ? 1 - a2 : 1;

  return (
    <group>
      {/* axes */}
      {phase === 0 && (
        <group>
          <Line points={[W(ORAW), W([ORAW[0] + 3.6, ORAW[1], ORAW[2]])]} color="#64748b" lineWidth={1.6} />
          <Line points={[W(ORAW), W([ORAW[0], ORAW[1] + 3.0, ORAW[2]])]} color="#64748b" lineWidth={1.6} />
          <Line points={[W(ORAW), W([ORAW[0], ORAW[1], ORAW[2] + 2.2])]} color="#64748b" lineWidth={1.6} />
          <Label position={W([ORAW[0] + 3.9, ORAW[1], ORAW[2]])} size={0.13} color={INK}>size (m²)</Label>
          <Label position={W([ORAW[0], ORAW[1] + 3.3, ORAW[2]])} size={0.13} color={INK}>price (₹ lakh)</Label>
          <Label position={W([ORAW[0], ORAW[1] - 0.15, ORAW[2] + 2.5])} size={0.13} color={INK}>rooms</Label>
        </group>
      )}
      {phase === 1 && <group>{u > 0.15 && <AxesZ len={2.0} suffix="" />}</group>}
      {phase >= 2 && fadeAxes > 0.02 && <AxesZ len={2.0} suffix={phase >= 2 ? ' (÷ spread)' : ''} labels={phase < 6 || a2 < 0.5} />}

      {/* the houses */}
      {HOUSES.map((h, i) => {
        const appear = phase === 0 ? ease(seg(t, 0.2 + i * 0.04, 0.7 + i * 0.04)) : 1;
        return <Pt key={h.id} p={posOf(i)} s={appear} c={phase === 6 && a2 > 0.5 ? PURPLE : BLUE} />;
      })}
      {phase >= 1 && (phase < 6 || a2 < 0.5) && <Pt p={mean0} c={RED} r={0.11} />}
      {phase >= 1 && (phase < 6 || a2 < 0.5) && <Label position={[mean0[0] + 0.15, mean0[1] + 0.25, mean0[2]]} size={0.11} color={RED} anchorX="left">mean</Label>}

      {/* phase 0: the table */}
      {phase === 0 && <Panel p={[4.0, 0.9, 0]} title="24 houses, 3 numbers each" rows={[...HOUSES.slice(0, 4).map((h) => `#${h.id}  ${h.size} m² · ${h.rooms} rooms · ₹${h.price}L`), '… 20 more']} show={s(1.2)} w={3.1} size={0.115} />}
      {phase === 0 && s(1.8) > 0 && <Label position={[4.0, -0.55, 0]} size={0.12} color={INK}>each house is one point in 3-D</Label>}
      {/* phase 1: centring */}
      {phase === 1 && <Panel p={[4.0, 0.9, 0]} title="subtract each column's mean" rows={[`size   ${MEAN[0].toFixed(1)} m²`, `rooms  ${MEAN[1].toFixed(2)}`, `price  ₹${MEAN[2].toFixed(1)} lakh`]} show={s(0.4)} />}
      {phase === 1 && u > 0.95 && <Label position={[4.0, -0.15, 0]} size={0.12} color={INK}>the cloud is now centred on the origin</Label>}
      {/* phase 2: standardising */}
      {phase === 2 && <Panel p={[4.0, 0.9, 0]} title="divide by each spread (sd)" rows={[`size   ${SD[0].toFixed(1)} m²`, `rooms  ${SD[1].toFixed(2)}`, `price  ₹${SD[2].toFixed(1)} lakh`]} show={s(0.4)} />}
      {phase === 2 && u > 0.95 && <Label position={[4.0, -0.15, 0]} size={0.12} color={INK}>every axis now has spread 1: a fair start</Label>}
      {/* phase 3: covariance */}
      {phase === 3 && (
        <Panel p={[4.0, 0.6, 0]} title="covariance Σ = ZᵀZ / (n−1)"
          rows={[`        size   rooms  price`, ...COV.map((row, i) => `${FEATS[i].padEnd(5, ' ')}  ${row.map(f3).join('  ')}`)]} show={s(0.4)} w={3.2} size={0.115} />
      )}
      {phase === 3 && s(1.6) > 0 && <Label position={[4.0, -0.75, 0]} size={0.115} color={INK}>{`diagonal = 1 (each variance); off-diagonal ${f3(Math.min(COV[0][1], COV[0][2], COV[1][2]))} to ${f3(Math.max(COV[0][1], COV[0][2], COV[1][2]))}`}</Label>}
      {phase === 3 && s(2.2) > 0 && <Label position={[4.0, -1.05, 0]} size={0.115} color={PURPLE}>features move together: the cloud is a long cigar</Label>}

      {/* phase 4: the turning direction */}
      {phase === 4 && (() => {
        const ul = stdL(sw.u);
        const line: Vec3[] = [W(scaleV(ul, -4.6)), W(scaleV(ul, 4.6))];
        return (
          <group>
            <Line points={line} color={PURPLE} lineWidth={3} />
            {Z.map((z, i) => {
              const sc = z[0] * sw.u[0] + z[1] * sw.u[1] + z[2] * sw.u[2];
              const pp = W(scaleV(stdL(sw.u), sc));
              return (
                <group key={i}>
                  <Line points={[W(stdL(z)), pp]} color="#cbd5e1" lineWidth={1} />
                  <Pt p={pp} c={PURPLE} r={0.05} />
                </group>
              );
            })}
            <Panel p={[4.0, 1.2, 0]} title="candidate direction" rows={[`angle from PC1: ${sw.deg.toFixed(1)}°`, `variance of purple dots: ${f3(sw.variance)}`, `best possible: ${f3(LAM[0])}`]} w={3.1} size={0.115} />
            <Frame b={{ x0: 1.7, y0: -1.7, w: 2.9, h: 1.3, xr: [0, SWEEP_N], yr: [0, 3] }} title="variance as the line turns" xl="turning →">
              {sweepIdx > 0 && <Line points={SWEEP.slice(0, sweepIdx + 1).map((p, k) => at({ x0: 1.7, y0: -1.7, w: 2.9, h: 1.3, xr: [0, SWEEP_N], yr: [0, 3] }, k, p.variance, 0.04))} color={RED} lineWidth={2.4} />}
            </Frame>
            {sweepIdx >= SWEEP_N && <Label position={[4.0, -2.3, 0]} size={0.12} color={RED}>maximum reached: this direction is PC1</Label>}
          </group>
        );
      })()}

      {/* phase 5 + 6: the three principal directions */}
      {phase >= 5 && fadeAxes > 0.02 && (
        <group>
          {[0, 1, 2].map((k) => {
            const grow = phase === 5 ? (k === 0 ? 1 : ease(seg(t, k === 1 ? 0.4 : 1.8, k === 1 ? 1.6 : 3.0))) : 1;
            const len = 2.2 * Math.sqrt(LAM[k]) * S * 1.45;
            const d = loc(PCV[k], [1, 1, 1]);
            return grow > 0.02 ? (
              <group key={k}>
                <Arrow from={W(scaleV(d, -len * grow))} to={W(scaleV(d, len * grow))} color={PCC[k]} width={3} head={0.1} />
                {grow > 0.9 && <Label position={W(scaleV(d, len + 0.3))} size={0.14} color={PCC[k]}>{`PC${k + 1}`}</Label>}
              </group>
            ) : null;
          })}
        </group>
      )}
      {phase === 5 && (
        <Panel p={[4.0, 0.9, 0]} title="variance along each axis" rows={LAM.map((l, k) => `PC${k + 1}  ${f3(l)}  (${(RATIO[k] * 100).toFixed(1)}%)`)} show={s(0.2)} size={0.12} />
      )}
      {phase === 5 && s(2.0) > 0 && <Label position={[4.0, -0.2, 0]} size={0.115} color={INK}>{`right angles: PC1·PC2 = ${f3(EIG_CHECK.dot12)}, PC1·PC3 = ${f3(EIG_CHECK.dot13)}`}</Label>}
      {phase === 5 && s(3.0) > 0 && <Label position={[4.0, -0.5, 0]} size={0.115} color={INK}>{`total variance ${f3(LAM[0] + LAM[1] + LAM[2])} is only re-shared`}</Label>}

      {/* phase 6: plane, drop, flatten */}
      {phase === 6 && planeIn > 0 && a2 < 0.95 && (
        <group>
          <mesh>
            <bufferGeometry onUpdate={(g) => g.computeVertexNormals()}>
              <bufferAttribute attach="attributes-position" args={[new Float32Array([...planeCorners[0], ...planeCorners[1], ...planeCorners[2], ...planeCorners[0], ...planeCorners[2], ...planeCorners[3]]), 3]} />
            </bufferGeometry>
            <meshBasicMaterial color="#c4b5fd" transparent opacity={0.4 * planeIn * (1 - a2)} side={2} />
          </mesh>
          <Line points={[...planeCorners, planeCorners[0]]} color={PURPLE} lineWidth={2} />
          <Label position={[planeCorners[0][0] + 0.1, planeCorners[0][1] + 0.3, planeCorners[0][2]]} size={0.12} color={PURPLE} anchorX="left">PC1–PC2 plane</Label>
        </group>
      )}
      {phase === 6 && a1 > 0 && a2 < 0.3 && Z.map((z, i) => (
        <Line key={i} points={[W(stdL(z)), posOf(i)]} color="#cbd5e1" lineWidth={1} />
      ))}
      {phase === 6 && chartIn > 0 && (
        <group scale={[1, chartIn, 1]} position={[0, B2.y0 * (1 - chartIn) * 0, 0]}>
          <Frame b={B2} title="the same 24 houses, 2 numbers each" xl="PC1 score" yl="PC2" />
        </group>
      )}
      {phase === 6 && a1 > 0.95 && a2 < 0.1 && <Label position={[3.0, 1.6, 0]} size={0.115} color={INK}>{`distance to the plane: mean ${f2(PLANE_STATS.meanOff)}, largest ${f2(PLANE_STATS.maxOff)}`}</Label>}
      {phase === 6 && a2 > 0.95 && <Label position={[3.0, 1.6, 0]} size={0.115} color={INK}>3 numbers per house became 2: PC3 dropped</Label>}
    </group>
  );
}

const CAPS = [
  '24 houses, three numbers each, shown as a 3-D point cloud',
  'Step 1: subtract the mean so the cloud sits on the origin',
  'Step 2: divide each axis by its spread so all axes count equally',
  'Step 3: the covariance matrix: how every pair of features moves together',
  'Step 4: turn a line until the spread of the projected points peaks',
  'PC2 and PC3: the next-best directions, each at right angles to the ones before',
  'Project onto the PC1–PC2 plane, then lay the plane flat',
];
const DUR = [4.0, 3.2, 3.2, 3.6, 7.0, 4.4, 5.6];
export function PcaStoryMovie({ phase }: { phase: number }) {
  return (
    <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0.6, 10.4]} caption={() => CAPS[phase]}>
      <Story phase={phase} />
    </Movie3D>
  );
}

/* ---------- eigen-decomposition: power iteration, then the full table ---------- */
function EigenScene() {
  const t = useSceneTime(), s = (a: number) => seg(t, a, a + 0.6);
  const it = Math.min(6, Math.floor(seg(t, 0.8, 4.4) * 6.99));
  const st = POWER.steps[it];
  return (
    <group>
      <Panel p={[-3.1, 0.9, 0]} title="Σ (covariance)" rows={COV.map((row) => row.map(f3).join('  '))} show={s(0.2)} w={2.5} />
      {s(0.6) > 0 && <Arrow from={[-1.7, 0.9, 0]} to={[-1.0, 0.9, 0]} color={INK} width={1.6} head={0.08} />}
      <Panel p={[0.7, 0.9, 0]} title={`power iteration, step ${it}`} rows={[`v = (${sg3(st.v[0])}, ${sg3(st.v[1])}, ${sg3(st.v[2])})`, `λ estimate  ${f3(st.lam)}`, `angle from PC1  ${st.angle < 0.001 ? '< 0.001' : st.angle.toFixed(3)}°`]} show={s(0.8)} w={3.3} size={0.115} />
      {s(0.8) > 0 && <Label position={[0.7, -0.05, 0]} size={0.1} color="#475569">v ← Σv / |Σv|, repeated: it swings onto the top direction</Label>}
      <Panel p={[-2.4, -1.35, 0]} title="eigenvalues λ" rows={LAM.map((l, k) => `λ${k + 1} = ${f3(l)}`)} show={s(4.8)} w={2.0} color="#ede9fe" />
      <Panel p={[0.8, -1.35, 0]} title="eigenvectors (size, rooms, price)" rows={PCV.map((v, k) => `PC${k + 1}  ${v.map(sg3).join(' ')}`)} show={s(5.0)} w={3.4} size={0.11} color="#ede9fe" />
      {s(5.8) > 0 && <Label position={[0, -2.6, 0]} size={0.115} color={GREEN}>{`check: largest gap in Σv = λv is ${EIG_CHECK.resid.toExponential(1)}`}</Label>}
    </group>
  );
}
export const EigenMovie = () => (
  <Movie3D duration={7.0} once camera={[0, 0, 10.4]} caption={() => 'Eigenvectors of Σ are the principal directions; eigenvalues are their variances'}><EigenScene /></Movie3D>
);

/* ---------- scree plot and choosing k ---------- */
const SB: Box = { x0: -4.3, y0: -1.6, w: 4.6, h: 3.2, xr: [0.4, 3.6], yr: [0, 1] };
function ScreeScene() {
  const t = useSceneTime(), grow = ease(seg(t, 0.3, 1.6)), cum = seg(t, 1.8, 3.0), rules = seg(t, 3.2, 3.8);
  return (
    <group>
      <Frame b={SB} title="explained variance per component" xl="component" yl="share">
        {[0, 0.25, 0.5, 0.75, 1].map((v) => <Label key={v} position={[SB.x0 - 0.1, at(SB, 0.4, v)[1], 0]} size={0.1} color="#64748b" anchorX="right">{`${v * 100}%`}</Label>)}
        {[0, 1, 2].map((k) => {
          const h = RATIO[k] * SB.h * grow, x = at(SB, k + 1, 0)[0];
          return (
            <group key={k}>
              <mesh position={[x, SB.y0 + h / 2, 0.02]}><boxGeometry args={[0.8, Math.max(0.01, h), 0.2]} /><meshStandardMaterial color={PCC[k]} /></mesh>
              <Label position={[x, SB.y0 + h + 0.2, 0.15]} size={0.14} color={PCC[k]}>{`${(RATIO[k] * 100).toFixed(1)}%`}</Label>
              <Label position={[x, SB.y0 - 0.45, 0]} size={0.13} color={INK}>{`PC${k + 1}`}</Label>
            </group>
          );
        })}
        <Line points={[at(SB, 0.4, 0.9, 0.05), at(SB, 3.6, 0.9, 0.05)]} color="#64748b" lineWidth={1.2} dashed dashSize={0.1} gapSize={0.08} />
        <Label position={[at(SB, 3.6, 0.9)[0] + 0.1, at(SB, 3.6, 0.9)[1], 0]} size={0.1} color="#64748b" anchorX="left">90%</Label>
        {cum > 0 && <Line points={[0, 1, 2].filter((k) => k / 2 <= cum).map((k) => at(SB, k + 1, CUM[k], 0.12))} color={RED} lineWidth={2.6} />}
        {cum > 0 && [0, 1, 2].filter((k) => k / 2 <= cum).map((k) => <Pt key={k} p={at(SB, k + 1, CUM[k], 0.14)} c={RED} r={0.07} />)}
      </Frame>
      {cum > 0.5 && <Label position={[-1.6, 2.15, 0]} size={0.11} color={RED}>red: cumulative share kept</Label>}
      <Panel p={[3.1, 0.7, 0]} title="how many to keep?" rows={[`cumulative ${CUM.map((c) => `${(c * 100).toFixed(1)}%`).join(' → ')}`, `90% rule: k = ${K90}`, `Kaiser (λ > 1): k = ${KAISER}`, 'elbow: after PC1']} show={rules} w={3.3} size={0.108} />
    </group>
  );
}
export const ScreeMovie = () => (
  <Movie3D duration={4.2} once camera={[0, 0, 10.4]} caption={() => 'Scree plot: bars per component, red line the running total'}><ScreeScene /></Movie3D>
);

/* ---------- reconstruction from k components ---------- */
function ReconScene({ k }: { k: 1 | 2 | 3 }) {
  const t = useSceneTime(), u = ease(seg(t, 0.4, 2.2));
  const R = RECON[k - 1];
  return (
    <group>
      <AxesZ len={2.4} labels={false} />
      {k === 1 && <Line points={[W(scaleV(loc(PCV[0], [1, 1, 1]), -2.6 * 0.7 * 1.9)), W(scaleV(loc(PCV[0], [1, 1, 1]), 2.6 * 0.7 * 1.9))]} color={PURPLE} lineWidth={2} />}
      {Z.map((z, i) => {
        const p = W(mix(stdL(z), stdL(R.zhat[i]), u));
        return (
          <group key={i}>
            <Pt p={W(stdL(z))} c="#cbd5e1" r={0.06} />
            {u > 0.02 && k < 3 && <Line points={[W(stdL(z)), p]} color="#fca5a5" lineWidth={1} />}
            <Pt p={p} c={k === 3 ? BLUE : PURPLE} r={0.07} />
          </group>
        );
      })}
      <Panel p={[4.0, 1.0, 0]} title={`rebuilt from ${k} component${k > 1 ? 's' : ''}`} rows={[`variance kept ${(CUM[k - 1] * 100).toFixed(1)}%`, `mean squared error ${R.mse < 1e-9 ? '0' : f3(R.mse)}`, `typical miss: ${R.rmseOrig[0] < 1e-6 ? '0' : R.rmseOrig[0].toFixed(1)} m²`, `${R.rmseOrig[1] < 1e-6 ? '0' : R.rmseOrig[1].toFixed(2)} rooms, ₹${R.rmseOrig[2] < 1e-6 ? '0' : R.rmseOrig[2].toFixed(1)} lakh`]} w={3.1} size={0.115} />
      <Label position={[4.0, -0.3, 0]} size={0.108} color="#475569">{`grey: real houses · ${k === 3 ? 'blue' : 'purple'}: rebuilt`}</Label>
      {k < 3 && <Label position={[4.0, -0.6, 0]} size={0.108} color={RED}>red sticks = what was thrown away</Label>}
    </group>
  );
}
export function ReconMovie() {
  const [k, setK] = useState<1 | 2 | 3>(1);
  return (
    <Movie3D key={k} duration={2.8} once camera={[0, 0.6, 10.4]} caption={() => `Reconstruction from ${k} of 3 components`}
      controls={<div className="lsn-pills" role="group" aria-label="Components kept">{([1, 2, 3] as const).map((q) => <button key={q} type="button" aria-pressed={k === q} onClick={() => setK(q)}>{`k = ${q}`}</button>)}</div>}>
      <ReconScene k={k} />
    </Movie3D>
  );
}

/* ---------- loadings ---------- */
const LB: Box = { x0: -4.3, y0: -1.2, w: 4.4, h: 2.8, xr: [0, 3], yr: [-1, 1] };
function LoadScene({ pc }: { pc: 0 | 1 | 2 }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.5));
  const v = PCV[pc];
  return (
    <group>
      <Frame b={LB} title={`PC${pc + 1}: how much of each feature it is made of`} yl="weight">
        <Line points={[at(LB, 0, 0, 0.03), at(LB, 3, 0, 0.03)]} color="#64748b" lineWidth={1.2} />
        {[-1, -0.5, 0.5, 1].map((q) => <Label key={q} position={[LB.x0 - 0.1, at(LB, 0, q)[1], 0]} size={0.1} color="#64748b" anchorX="right">{String(q)}</Label>)}
        {v.map((w, j) => {
          const x = at(LB, j + 0.5, 0)[0], h = (w * LB.h) / 2 * g;
          return (
            <group key={j}>
              <mesh position={[x, at(LB, 0, 0)[1] + h / 2, 0.03]}><boxGeometry args={[0.9, Math.max(0.01, Math.abs(h)), 0.2]} /><meshStandardMaterial color={w >= 0 ? PCC[pc] : '#64748b'} /></mesh>
              <Label position={[x, at(LB, 0, 0)[1] + h + (w >= 0 ? 0.22 : -0.22), 0.15]} size={0.14} color={INK}>{sg3(w * g)}</Label>
              <Label position={[x, LB.y0 - 0.3, 0]} size={0.13} color={INK}>{FEATS[j]}</Label>
            </group>
          );
        })}
      </Frame>
      <Panel p={[3.3, 0.9, 0]} title={`PC${pc + 1} correlates with`} rows={FEATS.map((f, j) => `${f.padEnd(5, ' ')}  ${sg3(CORR_FC[j][pc])}`)} w={2.8} size={0.12} />
      <Label position={[3.3, -0.1, 0]} size={0.108} color="#475569">{`variance ${f3(LAM[pc])}  (${(RATIO[pc] * 100).toFixed(1)}%)`}</Label>
    </group>
  );
}
export function LoadMovie() {
  const [pc, setPc] = useState<0 | 1 | 2>(0);
  return (
    <Movie3D key={pc} duration={2.0} once camera={[0, 0, 10.2]} caption={() => `Loadings of PC${pc + 1}`}
      controls={<div className="lsn-pills" role="group" aria-label="Component">{([0, 1, 2] as const).map((q) => <button key={q} type="button" aria-pressed={pc === q} onClick={() => setPc(q)}>{`PC${q + 1}`}</button>)}</div>}>
      <LoadScene pc={pc} />
    </Movie3D>
  );
}

/* ---------- SVD and whitening ---------- */
const row3 = (r: number[]) => r.map(sg3).join(' ');
function SvdScene() {
  const t = useSceneTime(), s = (a: number) => seg(t, a, a + 0.5);
  return (
    <group>
      <Panel p={[-6.1, 0.9, 0]} title="Z (24 × 3)" rows={[...Z.slice(0, 3).map(row3), '… 21 more rows']} w={2.6} size={0.095} show={s(0.2)} />
      <Label position={[-4.55, 0.85, 0]} size={0.3} color={INK}>=</Label>
      <Panel p={[-3.0, 0.9, 0]} title="U (24 × 3)" rows={[...SVD_U.slice(0, 3).map(row3), '… 21 more rows']} w={2.6} size={0.095} show={s(0.8)} color="#dbeafe" />
      <Label position={[-1.35, 0.85, 0]} size={0.25} color={INK}>×</Label>
      <Panel p={[-0.1, 0.9, 0]} title="Σ (singular values)" rows={SIGMA.map((v, k) => `${k === 0 ? '' : '0   '.repeat(k)}${v.toFixed(3)}`)} w={1.6} size={0.11} show={s(1.4)} color="#fef3c7" />
      <Label position={[1.25, 0.85, 0]} size={0.25} color={INK}>×</Label>
      <Panel p={[3.0, 0.9, 0]} title="Vᵀ (3 × 3)" rows={SVD_VT.map(row3)} w={2.6} size={0.1} show={s(2.0)} color="#ede9fe" />
      <Panel p={[0, -1.4, 0]} title="singular values relate to eigenvalues: σ² / (n−1) = λ" rows={SIGMA.map((sg, k) => `σ${k + 1} = ${sg.toFixed(3)}   σ²/${N - 1} = ${f3(SVD_ROWS.lamFromSigma[k])}   λ${k + 1} = ${f3(LAM[k])}`)} w={5.6} size={0.12} show={s(2.8)} color="#dcfce7" />
      {s(3.6) > 0 && <Label position={[0, -2.6, 0]} size={0.11} color={GREEN}>{`checked: U Σ Vᵀ rebuilds Z to ${SVD_ROWS.maxRebuild.toExponential(0)}; λ gap ${SVD_ROWS.maxLamDiff.toExponential(0)}`}</Label>}
    </group>
  );
}
const WB: Box = { x0: -4.7, y0: -1.3, w: 3.6, h: 1.8, xr: [-3.6, 3.6], yr: [-1.8, 1.8] };
const WB2: Box = { ...WB, x0: 1.1 };
function WhitenScene() {
  const t = useSceneTime(), u = ease(seg(t, 0.8, 2.6));
  return (
    <group>
      <Frame b={WB} title="PC scores: unequal spread" xl="PC1" yl="PC2">
        {SCORES.map((sc, i) => <Pt key={i} p={at(WB, sc[0], sc[1], 0.06) as Vec3} c={PURPLE} r={0.06} />)}
      </Frame>
      <Frame b={WB2} title="whitened: spread 1 on every axis" xl="PC1 ÷ σ" yl="PC2 ÷ σ">
        {SCORES.map((sc, i) => <Pt key={i} p={at(WB2, lerp(sc[0], WHITE[i][0], u), lerp(sc[1], WHITE[i][1], u), 0.06) as Vec3} c={ORANGE} r={0.06} />)}
      </Frame>
      <Arrow from={[-1.0, -0.4, 0]} to={[0.9, -0.4, 0]} color={INK} width={1.6} head={0.08} label="÷ √λ" />
      <Label position={[-2.9, -1.95, 0]} size={0.115} color={PURPLE}>{`variances ${f3(LAM[0])} and ${f3(LAM[1])}`}</Label>
      {u > 0.9 && <Label position={[2.9, -1.95, 0]} size={0.115} color={ORANGE}>{`variances ${f3(1)} and ${f3(1)} (all three)`}</Label>}
      <Label position={[0, 2.25, 0]} size={0.11} color="#475569">after whitening, features are uncorrelated and equally spread</Label>
    </group>
  );
}
export function SvdMovie() {
  const [m, setM] = useState<'svd' | 'white'>('svd');
  return (
    <Movie3D key={m} duration={m === 'svd' ? 4.4 : 3.2} once camera={[0, 0, 10.4]} fit={8.4} caption={() => (m === 'svd' ? 'X = U Σ Vᵀ: turn, stretch, turn' : 'Whitening: divide each score by its spread')}
      controls={<div className="lsn-pills" role="group" aria-label="View">{([['svd', 'SVD'], ['white', 'whitening']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={m === k} onClick={() => setM(k)}>{l}</button>)}</div>}>
      {m === 'svd' ? <SvdScene /> : <WhitenScene />}
    </Movie3D>
  );
}

/* ---------- limits ---------- */
type Lim = 'scale' | 'curve' | 'labels';
const LIB: Box = { x0: -4.5, y0: -1.4, w: 5.4, h: 2.8, xr: [-8, 8], yr: [-4.15, 4.15] };
const SPB: Box = { x0: -3.6, y0: -1.6, w: 3.6, h: 3.6, xr: [-1.3, 1.3], yr: [-1.3, 1.3] };
function LimitScene({ c }: { c: Lim }) {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.6)), pr = ease(seg(t, 1.8, 3.2));
  if (c === 'scale') {
    const sets: [string, number[], number][] = [['standardised', SCALE.std.pc1, SCALE.std.share], ['raw units', SCALE.raw.pc1, SCALE.raw.share], ['price in rupees', SCALE.rupees.pc1, SCALE.rupees.share]];
    const bb: Box = { x0: -4.5, y0: -1.3, w: 5.4, h: 2.6, xr: [0, 9], yr: [0, 1] };
    return (
      <group>
        <Frame b={bb} yl="weight">
          <Label position={[bb.x0 + bb.w / 2, bb.y0 + bb.h + 0.7, 0]} size={0.12} color="#334155">how much each feature leads PC1 (absolute weight)</Label>
          {sets.map(([name, v, share], si) => (
            <group key={name}>
              {v.map((w, j) => {
                const x = at(bb, si * 3 + j + 0.5, 0)[0], h = Math.abs(w) * bb.h * g;
                return (
                  <group key={j}>
                    <mesh position={[x, bb.y0 + h / 2, 0.03]}><boxGeometry args={[0.4, Math.max(0.01, h), 0.2]} /><meshStandardMaterial color={['#2563eb', '#f59e0b', '#16a34a'][j]} /></mesh>
                    <Label position={[x, bb.y0 - 0.2 - (j === 1 ? 0.22 : 0), 0]} size={0.085} color="#475569">{['size', 'rooms', 'price'][j]}</Label>
                  </group>
                );
              })}
              <Label position={[at(bb, si * 3 + 1.5, 0)[0], bb.y0 - 0.85, 0]} size={0.115} color={INK}>{`${name}`}</Label>
              <Label position={[at(bb, si * 3 + 1.5, 0)[0], bb.y0 + bb.h + 0.25, 0.1]} size={0.1} color={PURPLE}>{`PC1 = ${(share * 100).toFixed(1)}%`}</Label>
            </group>
          ))}
        </Frame>
        <Panel p={[3.5, 0.5, 0]} title="scale decides the answer" rows={[`raw: size variance ${SCALE.raw.var[0].toFixed(0)}`, `price ${SCALE.raw.var[2].toFixed(0)}, rooms ${SCALE.raw.var[1].toFixed(2)}`, 'the biggest numbers lead PC1', 'standardise first']} w={3.0} size={0.108} show={pr} />
      </group>
    );
  }
  if (c === 'curve') {
    const u = SPIRAL.u;
    return (
      <group>
        <Frame b={SPB} title="a curved cloud (a spiral)" xl="x" yl="y">
          <Line points={[at(SPB, -u[0] * 1.25, -u[1] * 1.25, 0.04), at(SPB, u[0] * 1.25, u[1] * 1.25, 0.04)]} color={PURPLE} lineWidth={2.4} />
          {SPIRAL.pts.map((p, i) => {
            const col = `hsl(${200 - (i / SPIRAL.n) * 170}, 70%, 45%)`;
            const q = at(SPB, lerp(p.cx, p.proj * u[0], pr), lerp(p.cy, p.proj * u[1], pr), 0.07) as Vec3;
            return <Pt key={i} p={q} c={col} r={0.06} s={i / SPIRAL.n <= g ? 1 : 0} />;
          })}
        </Frame>
        <Panel p={[2.8, 0.9, 0]} title="a straight line cannot unroll it" rows={[`PC1 keeps ${(SPIRAL.share * 100).toFixed(1)}% of the spread`, `but only ${SPIRAL.keptPct.toFixed(0)}% of points keep`, 'their true neighbour', 'turns of the spiral overlap']} w={3.5} size={0.108} show={pr} />
        <Label position={[2.8, -0.35, 0]} size={0.105} color="#475569">kernel PCA, t-SNE or UMAP can follow curves</Label>
      </group>
    );
  }
  const u1 = LABELS.u1;
  const strip = (k: 'p1' | 'p2', y: number, lab: string) => (
    <group>
      <Line points={[[-4.5, y, 0], [0.9, y, 0]]} color="#64748b" lineWidth={1.2} />
      {LABELS.pts.map((p, i) => <Pt key={i} p={[-1.8 + p[k] * 0.32, y + 0.05, 0.05]} c={p.cls ? ORANGE : BLUE} r={0.055} s={pr} />)}
      <Label position={[-4.5, y + 0.3, 0]} size={0.1} color="#475569" anchorX="left">{lab}</Label>
    </group>
  );
  return (
    <group>
      <Frame b={LIB} title="two groups, told apart only by the small axis" xl="large-spread axis" yl="small">
        <Line points={[at(LIB, -u1[0] * 8, -u1[1] * 8, 0.04), at(LIB, u1[0] * 8, u1[1] * 8, 0.04)]} color={PURPLE} lineWidth={2} />
        {LABELS.pts.map((p, i) => <Pt key={i} p={at(LIB, p.cx, p.cy, 0.06) as Vec3} c={p.cls ? ORANGE : BLUE} r={0.07} s={i / LABELS.n <= g ? 1 : 0} />)}
      </Frame>
      {strip('p1', -2.0, `PC1 (${(LABELS.share * 100).toFixed(1)}% of variance): groups mixed`)}
      {strip('p2', -2.55, 'PC2 (the rest): groups apart')}
      <Panel p={[3.5, 0.6, 0]} title="best single cut" rows={[`on PC1: ${(LABELS.acc1 * 100).toFixed(0)}% correct`, `on PC2: ${(LABELS.acc2 * 100).toFixed(0)}% correct`, 'big variance is not', 'the same as useful']} w={2.8} size={0.115} show={pr} />
    </group>
  );
}
const LIMS: [Lim, string][] = [['scale', 'scale-sensitive'], ['curve', 'linear only'], ['labels', 'variance ≠ importance']];
export function LimitsMovie() {
  const [c, setC] = useState<Lim>('scale');
  return (
    <Movie3D key={c} duration={3.6} once camera={[0, 0, 10.4]} caption={() => LIMS.find(([k]) => k === c)![1]}
      controls={<div className="lsn-pills" role="group" aria-label="Limit">{LIMS.map(([k, l]) => <button key={k} type="button" aria-pressed={c === k} onClick={() => setC(k)}>{l}</button>)}</div>}>
      <LimitScene c={c} />
    </Movie3D>
  );
}
