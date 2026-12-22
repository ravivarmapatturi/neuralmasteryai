/**
 * Support vector machines as ONE continuous story (svmStoryData.ts), like LinRegStory: each lesson step plays one
 * phase that starts where the previous ended.
 *  0 listings → 1 split → 2 listings fly onto the plot (size, price gap) → 3 many lines separate: which one?
 *  → 4 the widest street → 5 support vectors → 6 training on the hinge loss, epoch by epoch → 7 predict and check.
 * Plus stand-alone movies: soft margin (C), the kernel trick lifted into 3-D, kernels side by side, and SVR.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { Arrow } from '../kit/arch';
import { at, Frame, Heat, type Box } from './ml1Plot';
import { LTRAIN } from './linregData';
import {
  CANDIDATES, DROP_NON_SV, EPS, fLin, gapOn, GD_EPOCHS, HARD, HARD_ACC, LIFT, NEW_L, NEW_SCORE, RING, RING_C, RING_MODELS,
  SGD, SLIST, SODD, SOFT, SOFT_CS, STEST, STRAIN, SVAL, SVR, type Lin, type Listing,
} from './svmStoryData';

const INK = '#0f172a', POS = '#16a34a', NEG = '#dc2626', LINE = '#7c3aed';
const FILL = { 1: '#bbf7d0', [-1]: '#fecaca' } as Record<number, string>;
const COL = (y: number) => (y > 0 ? POS : NEG);
const B: Box = { x0: -1.0, y0: -1.9, w: 5.4, h: 3.7, xr: [40, 190], yr: [-10, 24] };
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

/* where each listing sits in each phase */
const gridP = (i: number): Vec3 => [-4.2 + (i % 8) * 1.2, 1.15 - Math.floor(i / 8) * 1.25, 0];
const partIdx = (l: Listing) => SLIST.filter((x) => x.part === l.part).indexOf(l);
const splitP = (l: Listing): Vec3 => {
  const k = partIdx(l);
  if (l.part === 'train') return [-4.5 + (k % 4) * 1.0, 1.25 - Math.floor(k / 4) * 1.0, 0];
  return [l.part === 'val' ? 0.6 : 2.6, 1.25 - k * 1.0, 0];
};
const asideP = (l: Listing): Vec3 => [l.part === 'val' ? -4.6 : -3.6, 1.55 - partIdx(l) * 0.5, 0];
const plotP = (l: { size: number; gap: number }): Vec3 => at(B, l.size, l.gap, 0.05) as Vec3;

function Card({ p, l, dot = 0, label = true, dim = false, scale = 1 }: { p: Vec3; l: Listing; dot?: number; label?: boolean; dim?: boolean; scale?: number }) {
  const s = (0.32 + (l.size / 190) * 0.26) * scale * (1 - dot);
  return (
    <group position={p}>
      {s > 0.01 && (
        <group scale={s}>
          <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.9, 0.6, 0.5]} /><meshStandardMaterial color={FILL[l.y]} transparent opacity={dim ? 0.35 : 1} /><Edges color={COL(l.y)} /></mesh>
          <mesh position={[0, 0.82, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.7, 0.45, 4]} /><meshStandardMaterial color="#e2e8f0" transparent opacity={dim ? 0.35 : 1} /></mesh>
        </group>
      )}
      {dot > 0 && <mesh position={[0, 0, 0.02]} scale={dot}><sphereGeometry args={[0.075, 16, 16]} /><meshStandardMaterial color={COL(l.y)} /></mesh>}
      {label && dot < 0.5 && <Label position={[0, -0.22, 0.05]} size={0.09} color={INK}>{`${l.size} m² · ${l.gap > 0 ? '+' : ''}${l.gap}%`}</Label>}
    </group>
  );
}

/** the street: boundary f = 0 plus the two margin lines f = ±1 and the shaded band between them */
function Street({ m, show = 1, color = LINE, band = true }: { m: Lin; show?: number; color?: string; band?: boolean }) {
  if (show <= 0) return null;
  const s0 = 40, s1 = 190, mid = (c: number) => [at(B, s0, gapOn(m, s0, c), 0.03), at(B, s1, gapOn(m, s1, c), 0.03)] as [Vec3, Vec3];
  const e = (c: number) => c * show; // the street opens from the centre line
  const lo = mid(e(-1)), hi = mid(e(1)), c0 = mid(0);
  return (
    <group>
      {band && (
        <mesh>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[new Float32Array([...lo[0], ...lo[1], ...hi[1], ...lo[0], ...hi[1], ...hi[0]].map((v, i) => (i % 3 === 2 ? 0.0 : v))), 3]} />
          </bufferGeometry>
          <meshBasicMaterial color="#ddd6fe" transparent opacity={0.55} side={2} />
        </mesh>
      )}
      <Line points={c0} color={color} lineWidth={3} />
      {band && <Line points={lo} color={color} lineWidth={1.4} dashed dashSize={0.1} gapSize={0.07} />}
      {band && <Line points={hi} color={color} lineWidth={1.4} dashed dashSize={0.1} gapSize={0.07} />}
    </group>
  );
}
const Ring = ({ p, color = INK }: { p: Vec3; color?: string }) => (
  <mesh position={[p[0], p[1], 0.06]}><torusGeometry args={[0.14, 0.018, 8, 32]} /><meshBasicMaterial color={color} /></mesh>
);
const Readout = ({ lines, p = [-4.7, -0.75, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.3, 0]} size={0.125} color={c} anchorX="left">{txt}</Label>)}</group>
);

const CAPS = ['24 listings: did each sell within 30 days?', 'Split before training', 'Listings become points', 'Many lines separate them: which one?', 'The widest street', 'Support vectors hold the street', 'Training: hinge loss, epoch by epoch', 'Predict a new listing, then check'];
const DUR = [2.4, 2.8, 2.8, 5.2, 3.6, 4.2, 6.0, 4.2];

function Story({ phase }: { phase: number }) {
  const t = useSceneTime(), u = ease(seg(t, 0.3, 2.3));
  const plotIn = phase === 2 ? ease(seg(t, 0.2, 1.0)) : phase > 2 ? 1 : 0;
  const cand = phase === 3 ? Math.min(3, Math.floor(seg(t, 0.3, 4.9) * 4)) : -1; // 0..2 candidates, 3 = best
  const street = phase === 4 ? ease(seg(t, 0.4, 2.2)) : phase > 4 ? 1 : 0;
  const drop = phase === 5 ? seg(t, 2.0, 3.2) : 0;
  const ep = phase === 6 ? Math.min(GD_EPOCHS, Math.floor(seg(t, 0.4, 5.4) * (GD_EPOCHS + 0.99))) : GD_EPOCHS;
  const pred = phase === 7 ? seg(t, 0.3, 1.6) : 0, held = phase === 7 ? seg(t, 2.0, 3.4) : 0;
  const g = SGD[ep];
  const model: Lin = phase === 6 ? { w: g.w, b: g.b } : HARD;
  const width = phase === 6 ? (ep ? 2 / Math.hypot(g.w[0], g.w[1]) : Infinity) : HARD.width;

  return (
    <group>
      {phase >= 2 && (
        <group scale={[1, plotIn, 1]} position={[0, (1 - plotIn) * -1.9, 0]}>
          <Frame b={B} title="green: sold within 30 days · red: did not" yl="price gap">
            <Label position={[B.x0 + B.w / 2, B.y0 - 0.68, 0]} size={0.12} color="#475569">size (m²)</Label>
            {[50, 100, 150].map((v) => <Label key={`x${v}`} position={[at(B, v, -10)[0], B.y0 - 0.42, 0]} size={0.1} color="#64748b">{String(v)}</Label>)}
            {[-5, 0, 15].map((v) => <Label key={`y${v}`} position={[B.x0 - 0.1, at(B, 40, v)[1], 0]} size={0.1} color="#64748b" anchorX="right">{`${v}%`}</Label>)}
          </Frame>
        </group>
      )}
      {SLIST.map((l, i) => {
        let p: Vec3 = gridP(i), dot = 0, dim = false, label = true;
        if (phase === 1) p = mix(gridP(i), splitP(l), u);
        if (phase >= 2) {
          if (l.part === 'train') { const v = phase === 2 ? u : 1; p = mix(splitP(l), plotP(l), v); dot = v; label = v < 0.5; }
          else {
            p = phase === 2 ? mix(splitP(l), asideP(l), u) : asideP(l); dim = !(phase === 7 && held > 0); label = false;
            if (phase === 7 && held > 0) { p = mix(asideP(l), plotP(l), ease(held)); dot = ease(held); }
          }
        }
        if (phase === 5 && l.id === DROP_NON_SV.id) dot *= 1 - drop;
        return <Card key={l.id} p={p} l={l} dot={dot} dim={dim} label={label} scale={phase >= 2 && l.part !== 'train' ? 0.8 : 1} />;
      })}
      {phase === 1 && u > 0.6 && <>
        <Label position={[-3.0, 1.95, 0]} size={0.14} color={INK}>{`training: ${STRAIN.length} listings`}</Label>
        <Label position={[0.6, 1.95, 0]} size={0.14} color="#b45309">{`validation: ${SVAL.length}`}</Label>
        <Label position={[2.6, 1.95, 0]} size={0.14} color="#15803d">{`test: ${STEST.length}`}</Label>
      </>}
      {phase >= 2 && <Label position={[-4.1, 1.95, 0]} size={0.12} color="#64748b">held out (not trained on)</Label>}
      {phase === 2 && u > 0.5 && <Label position={[1.7, -2.55, 0]} size={0.13} color={INK}>each listing becomes a point: x = size, y = how far above the estimate it was priced</Label>}

      {/* phase 3: candidate separating lines, then the best */}
      {phase === 3 && cand >= 0 && cand < 3 && CANDIDATES[cand] && <>
        <Street m={CANDIDATES[cand]} color="#64748b" />
        <Readout lines={[[`line ${cand + 1}: separates all 16 ✓`, INK], [`street width ${CANDIDATES[cand].width.toFixed(2)}`, '#64748b']]} />
      </>}
      {phase === 3 && cand === 3 && <>
        <Street m={HARD} />
        <Readout lines={[['the widest street', LINE], [`width ${HARD.width.toFixed(2)} (standardised units)`, LINE], ['the SVM picks this one', INK]]} />
      </>}

      {/* phase 4+: the max-margin street */}
      {phase >= 4 && phase !== 6 && <Street m={HARD} show={phase === 4 ? street : 1} />}
      {phase === 6 && ep > 0 && <Street m={model} />}
      {phase === 4 && street > 0.6 && (() => {
        const s = 175, a = at(B, s, gapOn(HARD, s, 0), 0.06), c = at(B, s, gapOn(HARD, s, 1), 0.06);
        return <>
          <Arrow from={a as Vec3} to={c as Vec3} color={INK} width={1.8} head={0.08} />
          <Label position={[a[0] + 0.15, (a[1] + c[1]) / 2, 0]} size={0.11} color={INK} anchorX="left">1/‖w‖</Label>
          <Readout lines={[['w·x + b = 0  (boundary)', LINE], ['w·x + b = ±1  (street edges)', LINE], [`width = 2/‖w‖ = ${HARD.width.toFixed(2)}`, INK], ['maximise width ⇔ minimise ½‖w‖²', NEG]]} />
        </>;
      })()}
      {phase >= 5 && phase !== 6 && HARD.sv.map((id) => { const l = STRAIN.find((x) => x.id === id)!; return <Ring key={id} p={plotP(l)} />; })}
      {phase === 5 && <Readout lines={[[`${HARD.sv.length} support vectors (ringed)`, INK], ['they sit exactly on the street edges', INK], ...(drop > 0.5 ? [[`removed a non-support listing (${DROP_NON_SV.size} m², ${DROP_NON_SV.gap}%):`, '#64748b'], ['the street does not move', LINE]] as [string, string][] : [])]} />}

      {/* phase 6: training */}
      {phase === 6 && <>
        <Readout lines={[[`epoch ${ep} / ${GD_EPOCHS}`, INK], [`listings inside or on the wrong side: ${g.viol}`, NEG], [`loss = ${g.loss.toFixed(3)}`, INK], [`street width ${Number.isFinite(width) ? width.toFixed(2) : '—'} (best ${HARD.width.toFixed(2)})`, LINE]]} p={[-4.7, -0.2, 0]} />
        <Line points={SGD.slice(0, ep + 1).map((s, k) => [-4.7 + (k / GD_EPOCHS) * 2.6, -1.9 + Math.min(1, s.loss) * 0.7, 0] as Vec3)} color={LINE} lineWidth={2} />
        <Label position={[-4.7, -2.15, 0]} size={0.1} color={LINE} anchorX="left">loss per epoch</Label>
      </>}

      {/* phase 7: predict */}
      {phase === 7 && pred > 0 && <>
        <mesh position={plotP(NEW_L)} scale={ease(pred)}><octahedronGeometry args={[0.13]} /><meshStandardMaterial color="#f59e0b" /></mesh>
        <Readout lines={[[`new listing: ${NEW_L.size} m², +${NEW_L.gap}%`, INK], [`score w·x + b = ${NEW_SCORE.toFixed(2)}`, NEW_SCORE >= 0 ? POS : NEG], [NEW_SCORE >= 0 ? 'positive side → will sell fast' : 'negative side → will not', NEW_SCORE >= 0 ? POS : NEG], ...(held > 0.5 ? [[`validation ${Math.round(HARD_ACC.val * SVAL.length)}/${SVAL.length} · test ${Math.round(HARD_ACC.test * STEST.length)}/${STEST.length} correct`, INK]] as [string, string][] : [])]} />
      </>}
    </group>
  );
}

export function SvmStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- soft margin: two odd listings and the C knob ---------- */
function SoftScene({ ci }: { ci: number }) {
  const t = useSceneTime(), s = SOFT[ci], show = ease(seg(t, 0.3, 1.4));
  const m: Lin = { w: s.w, b: s.b };
  return (
    <group>
      <Frame b={B} title="training listings + two odd ones (diamonds)" yl="price gap" />
      <Label position={[B.x0 + B.w / 2, B.y0 - 0.3, 0]} size={0.12} color="#475569">size (m²) →</Label>
      <Street m={m} show={show} />
      {[...STRAIN, ...SODD].map((l) => {
        const marg = l.y * fLin(m, l.size, l.gap), odd = l.part === 'odd';
        return (
          <group key={l.id}>
            <mesh position={plotP(l)}>{odd ? <octahedronGeometry args={[0.12]} /> : <sphereGeometry args={[0.075, 14, 14]} />}<meshStandardMaterial color={COL(l.y)} /></mesh>
            {s.sv.includes(l.id) && <Ring p={plotP(l)} color={marg < 1 - 1e-3 ? '#f59e0b' : INK} />}
          </group>
        );
      })}
      <Readout lines={[[`C = ${s.C}`, INK], [`street width ${s.width.toFixed(2)}`, LINE], [`support vectors ${s.sv.length}`, INK], [`inside the street ${s.inside} · wrong side ${s.wrong}`, '#b45309'], [`validation ${s.val * 100}% · test ${s.test * 100}%`, INK]]} />
    </group>
  );
}
export function SoftMarginMovie() {
  const [ci, setCi] = useState(1);
  return (
    <Movie3D key={ci} duration={1.8} once camera={[0, 0, 10.6]} caption={() => (ci === 0 ? 'Small C: wide street, many violations allowed' : ci === 2 ? 'Large C: narrow street, violations punished hard' : 'Medium C')}
      controls={<div className="lsn-pills" role="group" aria-label="C">{SOFT_CS.map((c, i) => <button key={c} type="button" aria-pressed={ci === i} onClick={() => setCi(i)}>{`C = ${c}`}</button>)}</div>}>
      <SoftScene ci={ci} />
    </Movie3D>
  );
}

/* ---------- the kernel trick: lift the ring into 3-D ---------- */
const KX = (e: number) => e * 0.55, KZ = (n: number) => n * 0.55, KY = (h: number) => -1.6 + h * 0.11;
function LiftScene() {
  const t = useSceneTime(), lift = ease(seg(t, 1.2, 3.0)), plane = seg(t, 3.3, 4.2);
  return (
    <group rotation={[0.35 - lift * 0.15, -0.5 * lift, 0]}>
      <mesh position={[0, -1.62, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[5.8, 5.8]} /><meshStandardMaterial color="#f8fafc" /></mesh>
      <mesh position={[0, -1.6, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[3 * 0.55 - 0.01, 3 * 0.55 + 0.01, 64]} /><meshBasicMaterial color="#64748b" /></mesh>
      <mesh position={[0, -1.55, 0]}><cylinderGeometry args={[0.12, 0.12, 0.1, 16]} /><meshStandardMaterial color="#1d4ed8" /></mesh>
      <Label position={[0, -1.2, 0]} size={0.12} color="#1d4ed8">metro</Label>
      {RING.map((f, i) => {
        const h = f.e ** 2 + f.n ** 2;
        return <mesh key={i} position={[KX(f.e), lerp(-1.5, KY(h), lift), KZ(f.n)]}><sphereGeometry args={[0.09, 12, 12]} /><meshStandardMaterial color={COL(f.y)} /></mesh>;
      })}
      {plane > 0 && <mesh position={[0, KY(LIFT.plane), 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[5.8, 5.8]} /><meshStandardMaterial color="#c4b5fd" transparent opacity={0.45 * plane} side={2} /></mesh>}
      {plane > 0 && <Label position={[3.3, KY(LIFT.plane), 0]} size={0.13} color={LINE} anchorX="left">{`flat plane z = ${LIFT.plane.toFixed(1)}`}</Label>}
      <Label position={[0, 2.3, 0]} size={0.13} color={INK}>{lift < 0.5 ? 'on the map (east, north): no straight line separates them' : 'add a third feature z = east² + north²'}</Label>
    </group>
  );
}
export const KernelLiftMovie = () => <Movie3D duration={5.0} once camera={[0, 1.4, 10.4]} caption={() => 'The kernel trick: lift, then separate with a plane'}><LiftScene /></Movie3D>;

/* ---------- kernels side by side on the ring ---------- */
const RB: Box = { x0: -1.2, y0: -1.9, w: 3.8, h: 3.8, xr: [-5, 5], yr: [-5, 5] };
type KK = 'linear' | 'poly' | 'rbf0' | 'rbf1' | 'rbf2';
const KLAB: Record<KK, string> = { linear: 'linear', poly: 'polynomial (deg 2)', rbf0: 'RBF γ = 0.1', rbf1: 'RBF γ = 1', rbf2: 'RBF γ = 10' };
function KernelScene({ k }: { k: KK }) {
  const t = useSceneTime(), m = RING_MODELS[k], show = seg(t, 0.2, 1.0);
  const prob = (e: number, n: number) => 1 / (1 + Math.exp(-3 * m.f(e, n)));
  return (
    <group>
      <Frame b={RB} title="flats by distance from the metro" xl="east (km)" yl="north (km)" />
      {show > 0 && <Heat b={RB} f={(e, n) => 1 - prob(e, n)} res={70} />}
      {RING.map((f, i) => <mesh key={i} position={at(RB, f.e, f.n, 0.05)}><sphereGeometry args={[0.07, 12, 12]} /><meshStandardMaterial color={COL(f.y)} /></mesh>)}
      <Readout p={[-4.9, 0.6, 0]} lines={[[KLAB[k], INK], [`training accuracy ${(m.acc * 100).toFixed(0)}%`, INK], [`support vectors ${m.sv} of ${RING.length}`, LINE], [`C = ${RING_C}`, '#64748b']]} />
      <Label position={[3.0, 1.6, 0]} size={0.11} color="#2563eb" anchorX="left">blue: predicted sells fast</Label>
      <Label position={[3.0, 1.3, 0]} size={0.11} color="#ea580c" anchorX="left">orange: predicted not</Label>
    </group>
  );
}
export function KernelsMovie() {
  const [k, setK] = useState<KK>('rbf1');
  return (
    <Movie3D key={k} duration={1.4} once camera={[0, 0, 10.4]} caption={() => KLAB[k]}
      controls={<div className="lsn-pills" role="group" aria-label="Kernel">{(Object.keys(KLAB) as KK[]).map((x) => <button key={x} type="button" aria-pressed={k === x} onClick={() => setK(x)}>{KLAB[x]}</button>)}</div>}>
      <KernelScene k={k} />
    </Movie3D>
  );
}

/* ---------- SVR: the ε-tube on the house prices ---------- */
const HB: Box = { x0: -1.0, y0: -1.9, w: 5.4, h: 3.7, xr: [40, 190], yr: [30, 120] };
function SvrScene() {
  const t = useSceneTime(), tube = ease(seg(t, 0.4, 1.8)), mark = seg(t, 2.0, 2.8);
  const line = (d: number) => [at(HB, 40, SVR.pred(40) + d, 0.03), at(HB, 190, SVR.pred(190) + d, 0.03)] as [Vec3, Vec3];
  return (
    <group>
      <Frame b={HB} title="training houses: size → price" xl="size (m²)" yl="price (₹ lakh)" />
      <Line points={line(0)} color={LINE} lineWidth={3} />
      {tube > 0 && <><Line points={line(EPS * tube)} color={LINE} lineWidth={1.4} dashed dashSize={0.1} gapSize={0.07} /><Line points={line(-EPS * tube)} color={LINE} lineWidth={1.4} dashed dashSize={0.1} gapSize={0.07} /></>}
      {LTRAIN.map((h) => {
        const out = Math.abs(h.price - SVR.pred(h.size)) > EPS;
        return (
          <group key={h.id}>
            <mesh position={at(HB, h.size, h.price, 0.05)}><sphereGeometry args={[0.075, 14, 14]} /><meshStandardMaterial color={mark > 0 && out ? '#f59e0b' : '#1d4ed8'} /></mesh>
            {mark > 0 && out && <Line points={[at(HB, h.size, h.price, 0.04), at(HB, h.size, SVR.pred(h.size) + Math.sign(h.price - SVR.pred(h.size)) * EPS, 0.04)]} color="#f59e0b" lineWidth={2} />}
          </group>
        );
      })}
      <Readout lines={[[`tube ±${EPS} lakh: errors inside cost nothing`, LINE], [`${SVR.inside} houses inside the tube`, '#1d4ed8'], [`${SVR.outside} outside: they are the support vectors`, '#b45309'], [`slope ${SVR.slope.toFixed(3)} lakh per m²`, INK]]} />
    </group>
  );
}
export const SvrMovie = () => <Movie3D duration={3.2} once camera={[0, 0, 10.6]} caption={() => 'SVR: fit a tube, not a line'}><SvrScene /></Movie3D>;

