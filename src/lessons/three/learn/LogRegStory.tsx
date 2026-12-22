/**
 * Logistic regression as ONE continuous story (logregStoryData.ts), same pattern as LinRegStory/SvmStory:
 *  0 listings → 1 split → 2 listings drop onto a 0/1 plot by price gap → 3 a straight line fails
 *  → 4 the sigmoid squashes the score → 5 gradient descent on log loss, epoch by epoch → 6 per-listing loss bars
 *  → 7 predict a new listing, then check validation/test.
 * Plus: the threshold knob with a live confusion matrix, and the two-feature probability map.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { at, Frame, Heat, type Box } from './ml1Plot';
import { ACC1, CONF, EPOCHS1, FIN1, FIT2, GAP50, GD1, GLIST, GS, GTEST, GTRAIN, GVAL, LOSSES, LR1, NEW_G, NEW_P, OLS, p1, THRESH, type GL } from './logregStoryData';

const INK = '#0f172a', POS = '#16a34a', NEG = '#dc2626', CURVE = '#7c3aed';
const COL = (y: number) => (y ? POS : NEG), FILL = (y: number) => (y ? '#bbf7d0' : '#fecaca');
const B: Box = { x0: -1.0, y0: -1.7, w: 5.4, h: 3.3, xr: [-10, 22], yr: [-0.45, 1.45] };
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const gridP = (i: number): Vec3 => [-4.2 + (i % 8) * 1.2, 1.15 - Math.floor(i / 8) * 1.25, 0];
const partIdx = (l: GL) => GLIST.filter((x) => x.part === l.part).indexOf(l);
const splitP = (l: GL): Vec3 => { const k = partIdx(l); return l.part === 'train' ? [-4.5 + (k % 4) * 1.0, 1.25 - Math.floor(k / 4) * 1.0, 0] : [l.part === 'val' ? 0.6 : 2.6, 1.25 - k * 1.0, 0]; };
const asideP = (l: GL): Vec3 => [l.part === 'val' ? -4.6 : -3.6, 1.55 - partIdx(l) * 0.5, 0];
const jit = (l: GL) => ((l.id * 37) % 7 - 3) * 0.018; // tiny vertical spread so overlapping dots stay visible
const plotP = (l: GL): Vec3 => at(B, l.gap, l.y + jit(l), 0.05) as Vec3;

function Card({ p, l, dot = 0, label = true, dim = false, scale = 1 }: { p: Vec3; l: GL; dot?: number; label?: boolean; dim?: boolean; scale?: number }) {
  const s = (0.32 + (l.size / 190) * 0.26) * scale * (1 - dot);
  return (
    <group position={p}>
      {s > 0.01 && (
        <group scale={s}>
          <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.9, 0.6, 0.5]} /><meshStandardMaterial color={FILL(l.y)} transparent opacity={dim ? 0.35 : 1} /><Edges color={COL(l.y)} /></mesh>
          <mesh position={[0, 0.82, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.7, 0.45, 4]} /><meshStandardMaterial color="#e2e8f0" transparent opacity={dim ? 0.35 : 1} /></mesh>
        </group>
      )}
      {dot > 0 && <mesh position={[0, 0, 0.02]} scale={dot}><sphereGeometry args={[0.075, 16, 16]} /><meshStandardMaterial color={COL(l.y)} /></mesh>}
      {label && dot < 0.5 && <Label position={[0, -0.22, 0.05]} size={0.09} color={INK}>{`${l.gap > 0 ? '+' : ''}${l.gap}% · ${l.y ? 'sold' : 'not'}`}</Label>}
    </group>
  );
}
const Readout = ({ lines, p = [-4.7, -0.75, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.3, 0]} size={0.125} color={c} anchorX="left">{txt}</Label>)}</group>
);
function Sigmoid({ w, b, grow = 1, color = CURVE }: { w: number; b: number; grow?: number; color?: string }) {
  const pts = Array.from({ length: 121 }, (_, k) => -10 + (k / 120) * 32).filter((_, k) => k / 120 <= grow).map((g) => at(B, g, p1(g, { epoch: 0, w, b, loss: 0 }), 0.04));
  return pts.length > 1 ? <Line points={pts} color={color} lineWidth={3} /> : null;
}

const CAPS = ['24 listings: did each sell within 30 days?', 'Split before training', 'Each listing becomes a point at 0 or 1', 'A straight line gives impossible answers', 'The sigmoid turns a score into a probability', 'Training: gradient descent on log loss', 'Log loss: confident mistakes cost the most', 'Predict a new listing, then check'];
const DUR = [2.4, 2.8, 2.8, 2.6, 3.4, 6.0, 3.4, 4.0];

function Story({ phase }: { phase: number }) {
  const t = useSceneTime(), u = ease(seg(t, 0.3, 2.3));
  const plotIn = phase === 2 ? ease(seg(t, 0.2, 1.0)) : phase > 2 ? 1 : 0;
  const ep = phase === 5 ? Math.min(EPOCHS1, Math.floor(seg(t, 0.4, 5.4) * (EPOCHS1 + 0.99))) : EPOCHS1;
  const g = GD1[ep];
  const bars = phase === 6 ? seg(t, 0.4, 2.4) : 0;
  const pred = phase === 7 ? seg(t, 0.3, 1.6) : 0, held = phase === 7 ? seg(t, 2.0, 3.4) : 0;
  return (
    <group>
      {phase >= 2 && (
        <group scale={[1, plotIn, 1]} position={[0, (1 - plotIn) * -1.7, 0]}>
          <Frame b={B} title={phase >= 4 ? 'probability of selling fast' : 'label: 1 = sold within 30 days, 0 = not'}>
            <Label position={[B.x0 + B.w / 2, B.y0 - 0.6, 0]} size={0.12} color="#475569">asking price over estimate (%)</Label>
            {[-5, 5, 15].map((v) => <Label key={v} position={[at(B, v, 0)[0], B.y0 - 0.3, 0]} size={0.1} color="#64748b">{`${v}%`}</Label>)}
            {[0, 0.5, 1].map((v) => <Label key={v} position={[B.x0 - 0.1, at(B, 0, v)[1], 0]} size={0.1} color="#64748b" anchorX="right">{String(v)}</Label>)}
            {[0, 1].map((v) => <Line key={v} points={[at(B, -10, v, -0.01), at(B, 22, v, -0.01)]} color="#cbd5e1" lineWidth={1} dashed dashSize={0.08} gapSize={0.06} />)}
          </Frame>
        </group>
      )}
      {GLIST.map((l, i) => {
        let p: Vec3 = gridP(i), dot = 0, dim = false, label = true;
        if (phase === 1) p = mix(gridP(i), splitP(l), u);
        if (phase >= 2) {
          if (l.part === 'train') { const v = phase === 2 ? u : 1; p = mix(splitP(l), plotP(l), v); dot = v; label = v < 0.5; }
          else {
            p = phase === 2 ? mix(splitP(l), asideP(l), u) : asideP(l); dim = !(phase === 7 && held > 0); label = false;
            if (phase === 7 && held > 0) { p = mix(asideP(l), plotP(l), ease(held)); dot = ease(held); }
          }
        }
        return <Card key={l.id} p={p} l={l} dot={dot} dim={dim} label={label} scale={phase >= 2 && l.part !== 'train' ? 0.8 : 1} />;
      })}
      {phase === 1 && u > 0.6 && <>
        <Label position={[-3.0, 1.95, 0]} size={0.14} color={INK}>{`training: ${GTRAIN.length} listings`}</Label>
        <Label position={[0.6, 1.95, 0]} size={0.14} color="#b45309">{`validation: ${GVAL.length}`}</Label>
        <Label position={[2.6, 1.95, 0]} size={0.14} color="#15803d">{`test: ${GTEST.length}`}</Label>
      </>}
      {phase >= 2 && <Label position={[-4.1, 1.95, 0]} size={0.12} color="#64748b">held out (not trained on)</Label>}

      {phase === 3 && (() => {
        const grow = ease(seg(t, 0.3, 1.6));
        return <>
          <Line points={[at(B, -10, OLS.atMinus10, 0.04), at(B, lerp(-10, 22, grow), OLS.f(lerp(-10, 22, grow)), 0.04)]} color="#64748b" lineWidth={3} />
          {grow > 0.9 && <Readout lines={[['least-squares line through 0/1', '#64748b'], [`at −10%: ${OLS.atMinus10.toFixed(2)} (above 1!)`, NEG], [`at +22%: ${OLS.f(22).toFixed(2)} (below 0!)`, NEG], ['not a probability', INK]]} />}
        </>;
      })()}
      {phase === 4 && <>
        <Sigmoid w={FIN1.w} b={FIN1.b} grow={ease(seg(t, 0.4, 2.2))} />
        <Readout lines={[['score z = w·x + b  (any number)', INK], ['p = σ(z) = 1 / (1 + e^−z)', CURVE], ['always between 0 and 1', CURVE], [`p = 0.5 at a gap of ${GAP50.toFixed(1)}%`, INK]]} />
        {seg(t, 2.2, 2.8) > 0 && <Line points={[at(B, GAP50, -0.45, 0.03), at(B, GAP50, 1.45, 0.03)]} color={INK} lineWidth={1.2} dashed dashSize={0.08} gapSize={0.06} />}
      </>}
      {phase === 5 && <>
        {ep > 0 && <Sigmoid w={g.w} b={g.b} />}
        <Readout p={[-4.7, -0.3, 0]} lines={[[`epoch ${ep} / ${EPOCHS1}  (learning rate ${LR1})`, INK], [`w = ${g.w.toFixed(2)}   b = ${g.b.toFixed(2)}`, CURVE], [`mean log loss = ${g.loss.toFixed(3)}`, INK]]} />
        <Line points={GD1.slice(0, ep + 1).map((s, k) => [-4.7 + (k / EPOCHS1) * 2.6, -1.75 + (s.loss / 0.7) * 0.7, 0] as Vec3)} color={CURVE} lineWidth={2} />
        <Label position={[-4.7, -2.0, 0]} size={0.1} color={CURVE} anchorX="left">log loss per epoch</Label>
      </>}
      {phase >= 6 && <Sigmoid w={FIN1.w} b={FIN1.b} />}
      {phase === 6 && LOSSES.map((x) => {
        const l = GTRAIN.find((q) => q.id === x.id)!, a = plotP(l), top = at(B, x.gap, x.p, 0.03);
        return (
          <group key={x.id}>
            <Line points={[a, top]} color="#f59e0b" lineWidth={1.4} />
            <mesh position={[a[0], a[1] + (x.y ? 1 : -1) * (0.1 + (x.loss * 0.4 * bars) / 2), 0.06]}><boxGeometry args={[0.1, Math.max(0.01, x.loss * 0.4 * bars), 0.06]} /><meshStandardMaterial color="#f59e0b" /></mesh>
          </group>
        );
      })}
      {phase === 6 && <Readout lines={[['bar = −log(p of the true label)', '#b45309'], [`worst: ${Math.max(...LOSSES.map((x) => x.loss)).toFixed(2)} (a confident mistake)`, NEG], [`mean = ${FIN1.loss.toFixed(3)}`, INK]]} />}
      {phase === 7 && pred > 0 && <>
        <mesh position={at(B, NEW_G.gap, NEW_P, 0.07)} scale={ease(pred)}><octahedronGeometry args={[0.13]} /><meshStandardMaterial color="#f59e0b" /></mesh>
        <Readout lines={[[`new listing priced +${NEW_G.gap}%`, INK], [`p(sells fast) = ${NEW_P.toFixed(2)}`, CURVE], [NEW_P >= 0.5 ? '≥ 0.5 → predict: sells fast' : '< 0.5 → predict: will not', NEW_P >= 0.5 ? POS : NEG], ...(held > 0.5 ? [[`validation ${Math.round(ACC1.val * GVAL.length)}/${GVAL.length} · test ${Math.round(ACC1.test * GTEST.length)}/${GTEST.length} correct`, INK]] as [string, string][] : [])]} />
      </>}
    </group>
  );
}
export function LogRegStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- threshold knob with a live confusion matrix ---------- */
function ThresholdScene({ k }: { k: number }) {
  const t = useSceneTime(), c = CONF[k], show = seg(t, 0.2, 1.0);
  const th = c.t;
  const gapAt = GS.mg + ((Math.log(th / (1 - th)) - FIN1.b) / FIN1.w) * GS.sg; // gap where p = threshold
  const cells: [string, number, string][] = [['true pos.', c.tp, POS], ['missed', c.fn, '#f59e0b'], ['false alarm', c.fp, '#f59e0b'], ['true neg.', c.tn, NEG]];
  const B2: Box = { ...B, x0: -4.6 };
  return (
    <group>
      <Frame b={B2} title={`threshold = ${th}`}>
        <Label position={[B2.x0 + B2.w / 2, B2.y0 - 0.32, 0]} size={0.12} color="#475569">asking price over estimate (%)</Label>
      </Frame>
      <Line points={Array.from({ length: 121 }, (_, i) => { const gp = -10 + (i / 120) * 32; return at(B2, gp, p1(gp), 0.04); })} color={CURVE} lineWidth={3} />
      <Line points={[at(B2, -10, th, 0.04), at(B2, 22, th, 0.04)]} color={INK} lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
      {GTRAIN.map((l) => { const pr = p1(l.gap) >= th; return <mesh key={l.id} position={at(B2, l.gap, l.y + jit(l), 0.05)}><sphereGeometry args={[0.075, 14, 14]} /><meshStandardMaterial color={COL(l.y)} />{show > 0 && pr !== !!l.y && <Edges color="#f59e0b" />}</mesh>; })}
      <group position={[2.6, 0.6, 0]}>
        <Label position={[0, 0.65, 0]} size={0.1} color={INK}>says sold</Label>
        <Label position={[1.5, 0.65, 0]} size={0.1} color={INK}>says not</Label>
        <Label position={[-0.85, 0, 0]} size={0.11} color={INK} anchorX="right">sold</Label>
        <Label position={[-0.85, -1.0, 0]} size={0.11} color={INK} anchorX="right">not sold</Label>
        {cells.map(([name, n, col], i) => (
          <group key={name} position={[(i % 2) * 1.5, -Math.floor(i / 2) * 1.0, 0]}>
            <mesh><boxGeometry args={[1.4, 0.9, 0.08]} /><meshStandardMaterial color="#f8fafc" /><Edges color={col} /></mesh>
            <Label position={[0, 0.1, 0.06]} size={0.24} color={col}>{String(n)}</Label>
            <Label position={[0, -0.28, 0.06]} size={0.085} color="#475569">{name}</Label>
          </group>
        ))}
        <Label position={[0.75, -1.75, 0]} size={0.12} color={INK}>{`precision ${(c.precision * 100).toFixed(0)}% · recall ${(c.recall * 100).toFixed(0)}% · accuracy ${(c.acc * 100).toFixed(0)}%`}</Label>
      </group>
      <Label position={[0, 2.25, 0]} size={0.11} color="#64748b">{`listings priced below ${gapAt.toFixed(1)}% are predicted to sell (orange rings = wrong)`}</Label>
    </group>
  );
}
export function LogThresholdMovie() {
  const [k, setK] = useState(1);
  return (
    <Movie3D key={k} duration={1.4} once camera={[0, 0, 10.6]} caption={() => (k === 0 ? 'Low threshold: catch more sales, more false alarms' : k === 2 ? 'High threshold: fewer false alarms, more misses' : 'The default 0.5')}
      controls={<div className="lsn-pills" role="group" aria-label="Threshold">{THRESH.map((x, i) => <button key={x} type="button" aria-pressed={k === i} onClick={() => setK(i)}>{`threshold ${x}`}</button>)}</div>}>
      <ThresholdScene k={k} />
    </Movie3D>
  );
}

/* ---------- two features: the probability map ---------- */
const MB: Box = { x0: -1.4, y0: -1.9, w: 5.0, h: 3.7, xr: [-10, 22], yr: [40, 190] };
function MapScene() {
  const t = useSceneTime(), show = seg(t, 0.2, 1.2);
  return (
    <group>
      <Frame b={MB} title="p(sells fast) from price gap and size" yl="size (m²)">
        <Label position={[MB.x0 + MB.w / 2, MB.y0 - 0.3, 0]} size={0.12} color="#475569">asking price over estimate (%) →</Label>
      </Frame>
      {show > 0 && <Heat b={MB} f={(g, s) => 1 - FIT2.p(g, s)} res={64} />}
      {[...GTRAIN, ...GVAL, ...GTEST].map((l) => <mesh key={l.id} position={at(MB, l.gap, l.size, 0.05)}>{l.part === 'train' ? <sphereGeometry args={[0.075, 14, 14]} /> : <octahedronGeometry args={[0.11]} />}<meshStandardMaterial color={COL(l.y)} /></mesh>)}
      <Readout p={[-4.9, 0.9, 0]} lines={[['blue = likely sells fast', '#2563eb'], ['orange = likely not', '#ea580c'], ['white band = the p = 0.5 boundary', INK], [`weights (standardised): gap ${FIT2.w[0].toFixed(2)}, size ${FIT2.w[1].toFixed(2)}`, CURVE], [`train ${(FIT2.train * 100).toFixed(0)}% · val ${(FIT2.val * 100).toFixed(0)}% · test ${(FIT2.test * 100).toFixed(0)}%`, INK], ['diamonds = validation/test', '#64748b']]} />
    </group>
  );
}
export const LogMapMovie = () => <Movie3D duration={1.6} once camera={[0, 0, 10.6]} caption={() => 'Two features: a straight boundary, soft probabilities'}><MapScene /></Movie3D>;
