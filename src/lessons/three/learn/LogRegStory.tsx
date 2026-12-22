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
import { ACC1, BINS, CONF, EPOCHS1, FIN1, FIT2, GAP50, GD1, GLIST, GS, GTEST, GTRAIN, GVAL, KCLS, LAMS, LOSSES, LR1, NEW_G, NEW_P, ODDS_PER_PCT, OLS, p1, PENFITS, pSep, SEP, SOFT, SOFT_GAPS, SOFTL, THRESH, type GL } from './logregStoryData';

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
const Readout = ({ lines, p = [-4.7, -0.75, 0], gap = 0.3 }: { lines: [string, string][]; p?: Vec3; gap?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * gap, 0]} size={0.125} color={c} anchorX="left">{txt}</Label>)}</group>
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


/* ---------- regularisation: separable data, the penalty knob ---------- */
const KCOL = ['#16a34a', '#2563eb', '#dc2626'];
function PenaltyScene({ k }: { k: number }) {
  const t = useSceneTime(), f = PENFITS[k], grow = ease(seg(t, 0.2, 1.4));
  const maxW = Math.max(...PENFITS[0].hist.map((h) => Math.abs(h.w)));
  return (
    <group>
      <Frame b={B} title="only separable listings: a perfect split exists">
        <Label position={[B.x0 + B.w / 2, B.y0 - 0.45, 0]} size={0.12} color="#475569">asking price over estimate (%)</Label>
      </Frame>
      {SEP.map((l) => <mesh key={l.id} position={at(B, l.gap, l.y + jit(l), 0.05)}><sphereGeometry args={[0.075, 14, 14]} /><meshStandardMaterial color={COL(l.y)} /></mesh>)}
      <Line points={Array.from({ length: 121 }, (_, i) => { const g = -10 + (i / 120) * 32; return at(B, g, 0.5 + (pSep(g, f) - 0.5) * grow, 0.04); })} color={CURVE} lineWidth={3} />
      <Readout gap={0.38} p={[-4.7, 1.6, 0]} lines={[[f.lam === 0 ? 'no penalty (λ = 0)' : `penalty λ = ${f.lam}  (C = ${(1 / f.lam).toFixed(f.lam < 0.1 ? 0 : 1)})`, INK], [`weight w = ${f.w.toFixed(2)}`, CURVE], [`log loss = ${f.loss.toFixed(3)}`, INK]]} />
      <Label position={[-4.7, 0.25, 0]} size={0.1} color="#475569" anchorX="left">|w| at epoch 10, 50, 200,</Label><Label position={[-4.7, -0.02, 0]} size={0.1} color="#475569" anchorX="left">1000 and 3000</Label>
      {f.hist.map((h, i) => { const hh = Math.max(0.02, (Math.abs(h.w) / maxW) * 1.4 * grow); return <mesh key={i} position={[-4.55 + i * 0.5, -1.85 + hh / 2, 0.02]}><boxGeometry args={[0.34, hh, 0.06]} /><meshStandardMaterial color={f.lam === 0 ? NEG : CURVE} /></mesh>; })}
      <Label position={[-4.7, -2.1, 0]} size={0.1} color={f.lam === 0 ? NEG : '#475569'} anchorX="left">{f.lam === 0 ? 'never stops growing' : 'settles on a finite weight'}</Label>
    </group>
  );
}
export function LogPenaltyMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={1.6} once camera={[0, 0, 10.6]} caption={() => (k === 0 ? 'No penalty: the step gets steeper forever' : 'The penalty caps the weight; the curve stays soft')}
      controls={<div className="lsn-pills" role="group" aria-label="Penalty strength">{LAMS.map((x, i) => <button key={x} type="button" aria-pressed={k === i} onClick={() => setK(i)}>{x === 0 ? 'no penalty' : `λ = ${x}`}</button>)}</div>}>
      <PenaltyScene k={k} />
    </Movie3D>
  );
}

/* ---------- softmax: three classes, scores to probabilities ---------- */
const SB: Box = { x0: -4.7, y0: -1.7, w: 4.3, h: 3.2, xr: [-10, 22], yr: [0, 1] };
function SoftScene({ k }: { k: number }) {
  const t = useSceneTime(), g = SOFT_GAPS[k], z = SOFT.scores(g), e = z.map(Math.exp), pr = SOFT.probs(g), u = ease(seg(t, 0.2, 1.6));
  return (
    <group>
      <Frame b={SB} title="probability of each selling speed">
        <Label position={[SB.x0 + SB.w / 2, SB.y0 - 0.45, 0]} size={0.12} color="#475569">asking price over estimate (%)</Label>
      </Frame>
      {KCOL.map((c, kk) => <Line key={kk} points={Array.from({ length: 81 }, (_, i) => { const gg = -10 + (i / 80) * 32; return at(SB, gg, SOFT.probs(gg)[kk], 0.04); })} color={c} lineWidth={2.6} />)}
      {SOFTL.filter((l) => l.part === 'train').map((l) => <mesh key={l.id} position={at(SB, l.gap, -0.06, 0.05)}><sphereGeometry args={[0.06, 12, 12]} /><meshStandardMaterial color={KCOL[l.k]} /></mesh>)}
      <Line points={[at(SB, g, 0, 0.05), at(SB, g, 1, 0.05)]} color={INK} lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
      <Label position={[0.6, 1.85, 0]} size={0.12} color={INK} anchorX="left">{`a flat at +${g}%: score, exponentiate, normalise`}</Label>
      {KCLS.map((name, kk) => (
        <group key={name} position={[0.6, 1.2 - kk * 1.0, 0]}>
          <Label position={[0, 0.3, 0]} size={0.11} color={KCOL[kk]} anchorX="left">{`${name}:  z = ${z[kk].toFixed(2)}  →  e^z = ${e[kk].toFixed(2)}`}</Label>
          <mesh position={[0.02 + (pr[kk] * 2.8 * u) / 2, -0.15, 0]}><boxGeometry args={[Math.max(0.02, pr[kk] * 2.8 * u), 0.2, 0.06]} /><meshStandardMaterial color={KCOL[kk]} /></mesh>
          <Label position={[3.0, -0.15, 0]} size={0.12} color={INK} anchorX="left">{`p = ${pr[kk].toFixed(2)}`}</Label>
        </group>
      ))}
      <Label position={[0.6, -1.85, 0]} size={0.11} color="#475569" anchorX="left">{`p = e^z / ${e.reduce((a, b) => a + b, 0).toFixed(2)} (sum of e^z): the three add up to 1`}</Label>
    </group>
  );
}
export function LogSoftmaxMovie() {
  const [k, setK] = useState(1);
  return (
    <Movie3D key={k} duration={2.2} once camera={[0, 0, 10.6]} caption={() => 'Softmax: one score per class, turned into probabilities that sum to 1'}
      controls={<div className="lsn-pills" role="group" aria-label="Asking price">{SOFT_GAPS.map((x, i) => <button key={x} type="button" aria-pressed={k === i} onClick={() => setK(i)}>{`priced ${x > 0 ? '+' : ''}${x}%`}</button>)}</div>}>
      <SoftScene k={k} />
    </Movie3D>
  );
}

/* ---------- log loss versus squared error, on the probability axis ---------- */
const LB: Box = { x0: -3.4, y0: -1.7, w: 5.0, h: 3.3, xr: [0, 1], yr: [0, 3.2] };
function LossCurveScene({ y }: { y: 0 | 1 }) {
  const t = useSceneTime(), grow = ease(seg(t, 0.2, 1.6)), pt = (p: number) => (y ? p : 1 - p);
  const pts = LOSSES.filter((x) => x.y === y);
  return (
    <group>
      <Frame b={LB} title={`loss when the listing really ${y ? 'sold' : 'did not sell'}`}>
        <Label position={[LB.x0 + LB.w / 2, LB.y0 - 0.65, 0]} size={0.12} color="#475569">probability the model gave to "sold"</Label>
        {[0, 0.5, 1].map((v) => <Label key={v} position={[at(LB, v, 0)[0], LB.y0 - 0.22, 0]} size={0.1} color="#64748b">{String(v)}</Label>)}
      </Frame>
      <Line points={Array.from({ length: 100 }, (_, i) => { const p = 0.043 + (i / 99) * 0.95; return at(LB, y ? p : 1 - p, Math.min(3.2, -Math.log(pt(p)) * grow), 0.04); })} color="#f59e0b" lineWidth={3} />
      <Line points={Array.from({ length: 41 }, (_, i) => { const p = i / 40; return at(LB, p, (1 - pt(p)) ** 2 * grow, 0.04); })} color="#64748b" lineWidth={2} dashed dashSize={0.08} gapSize={0.06} />
      {pts.map((x) => <mesh key={x.id} position={at(LB, x.p, Math.min(3.2, x.loss), 0.06)}><sphereGeometry args={[0.08, 14, 14]} /><meshStandardMaterial color={COL(y)} /></mesh>)}
      <Readout gap={0.36} p={[2.2, 1.3, 0]} lines={[['orange: log loss −log(p of truth)', '#b45309'], ['grey dashes: squared error', '#64748b'], ['dots: our training listings', INK], [y ? 'p → 0 means loss → ∞' : 'p → 1 means loss → ∞', NEG], ['squared error never passes 1,', '#64748b'], ['so it barely punishes a', '#64748b'], ['confident mistake', '#64748b']]} />
    </group>
  );
}
export function LogLossCurveMovie() {
  const [y, setY] = useState<0 | 1>(1);
  return (
    <Movie3D key={y} duration={1.8} once camera={[0, 0, 10.6]} caption={() => 'Log loss grows without limit as the model becomes confidently wrong'}
      controls={<div className="lsn-pills" role="group" aria-label="True label">{([1, 0] as const).map((v) => <button key={v} type="button" aria-pressed={y === v} onClick={() => setY(v)}>{v ? 'really sold' : 'really not sold'}</button>)}</div>}>
      <LossCurveScene y={y} />
    </Movie3D>
  );
}

/* ---------- log-odds are a straight line in the features (and how to read a weight) ---------- */
const OB: Box = { x0: -1.2, y0: -1.7, w: 5.2, h: 3.3, xr: [-8, 24], yr: [-3.6, 3.6] };
function LogOddsScene() {
  const t = useSceneTime(), grow = ease(seg(t, 0.2, 1.4)), dots = seg(t, 1.4, 2.6);
  const f = (g: number) => FIN1.w * ((g - GS.mg) / GS.sg) + FIN1.b;
  return (
    <group>
      <Frame b={OB} title="log-odds of a fast sale against asking price">
        <Label position={[OB.x0 + OB.w / 2, OB.y0 - 0.45, 0]} size={0.12} color="#475569">asking price over estimate (%)</Label>
        {[-2, 0, 2].map((v) => <Label key={v} position={[OB.x0 - 0.1, at(OB, 0, v)[1], 0]} size={0.1} color="#64748b" anchorX="right">{String(v)}</Label>)}
        <Line points={[at(OB, -8, 0, -0.01), at(OB, 24, 0, -0.01)]} color="#cbd5e1" lineWidth={1} dashed dashSize={0.08} gapSize={0.06} />
      </Frame>
      <Line points={[at(OB, -8, f(-8), 0.04), at(OB, -8 + 32 * grow, f(-8 + 32 * grow), 0.04)]} color={CURVE} lineWidth={3} />
      {BINS.map((b, i) => (
        <group key={i} scale={dots}>
          <Line points={[at(OB, b.gap, b.logodds, 0.05), at(OB, b.gap, b.fitted, 0.05)]} color="#f59e0b" lineWidth={1.4} />
          <mesh position={at(OB, b.gap, b.logodds, 0.07)}><sphereGeometry args={[0.1, 14, 14]} /><meshStandardMaterial color="#0f172a" /></mesh>
        </group>
      ))}
      {dots > 0.5 && BINS.map((b, i) => <Label key={i} position={[at(OB, b.gap, 0)[0] + 0.62, at(OB, 0, b.logodds)[1] + 0.1, 0.08]} size={0.1} color={INK}>{`${b.sold}/${b.n} sold`}</Label>)}
      <Readout gap={0.36} p={[-4.9, 1.3, 0]} lines={[['purple line: fitted log-odds', CURVE], ['dots: observed in 4 groups', INK], ['orange: gap between them', '#b45309'], [`slope: ×${ODDS_PER_PCT.toFixed(2)}`, CURVE], ['on the odds per +1%', CURVE], ['(log-odds +0.5 correction)', '#64748b']]} />
    </group>
  );
}
export const LogOddsMovie = () => <Movie3D duration={3} once camera={[0, 0, 10.6]} caption={() => 'Check: do the observed log-odds follow a straight line?'}><LogOddsScene /></Movie3D>;
