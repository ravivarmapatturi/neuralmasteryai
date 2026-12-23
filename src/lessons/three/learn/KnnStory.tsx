/**
 * k-nearest neighbours as ONE continuous story (knnStoryData.ts), like SvmStory / LinRegStory: each lesson step plays
 * one phase that starts where the previous ended.
 *  0 flats → 1 split → 2 flats fly onto the plot (size, km to metro) → 3 a new flat: distance to every training flat
 *  → 4 sort, ring the k nearest, count the vote → 5 predict held-out flats and check.
 * Plus stand-alone movies: the k knob (decision regions), Euclidean vs Manhattan, raw vs standardised features,
 * weighted votes, k-NN regression, and the curse of dimensionality.
 */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { nextOnEnd, startFirst } from './HandKit';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, Frame, Heat, Pills, type Box } from './ml1Plot';
import { LTRAIN } from './linregData';
import {
  BY_K, CURSE, fracSold, K_BEST, K_VOTE, K_W, KDTREE, KS, KTRAIN, KVAL, KTEST, METRIC, FLATS, QNB, QUERY, QVOTE,
  RK, REG_BY_K, regNeighbours, regPredict, RQ, SCALING, SC, WEIGHTED, WORK, classify, zs, type Flat, type Metric, type Space,
} from './knnStoryData';

const INK = '#0f172a', POS = '#16a34a', NEG = '#dc2626', AMB = '#f59e0b', GREY = '#94a3b8', VIO = '#7c3aed';
const FILL = { 1: '#bbf7d0', [-1]: '#fecaca' } as Record<number, string>;
const COL = (y: number) => (y > 0 ? POS : NEG);
const B: Box = { x0: 0.2, y0: -1.9, w: 5.4, h: 3.7, xr: [40, 190], yr: [0, 4.5] };
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

/* where each flat sits in each phase */
const gridP = (i: number): Vec3 => [-4.2 + (i % 8) * 1.2, 1.15 - Math.floor(i / 8) * 1.25, 0];
const partIdx = (l: Flat) => FLATS.filter((x) => x.part === l.part).indexOf(l);
const splitP = (l: Flat): Vec3 => {
  const k = partIdx(l);
  if (l.part === 'train') return [-4.5 + (k % 4) * 1.0, 1.25 - Math.floor(k / 4) * 1.0, 0];
  return [l.part === 'val' ? 0.6 : 2.6, 1.25 - k * 1.0, 0];
};
const asideP = (l: Flat): Vec3 => [l.part === 'val' ? -4.6 : -3.6, 1.55 - partIdx(l) * 0.5, 0];
const plotP = (l: { size: number; km: number }, z = 0.05): Vec3 => at(B, l.size, l.km, z) as Vec3;

function Card({ p, l, dot = 0, label = true, dim = false, scale = 1 }: { p: Vec3; l: Flat; dot?: number; label?: boolean; dim?: boolean; scale?: number }) {
  const s = (0.32 + (l.size / 190) * 0.26) * scale * (1 - dot);
  return (
    <group position={p}>
      {s > 0.01 && (
        <group scale={s}>
          <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.9, 0.6, 0.5]} /><meshStandardMaterial color={FILL[l.y]} transparent opacity={dim ? 0.35 : 1} /></mesh>
          <mesh position={[0, 0.82, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.7, 0.45, 4]} /><meshStandardMaterial color="#e2e8f0" transparent opacity={dim ? 0.35 : 1} /></mesh>
        </group>
      )}
      {dot > 0 && <mesh position={[0, 0, 0.02]} scale={dot}><sphereGeometry args={[0.075, 16, 16]} /><meshStandardMaterial color={COL(l.y)} /></mesh>}
      {label && dot < 0.5 && <><Label position={[0, -0.14, 0.05]} size={0.085} color={INK}>{`${l.size} m²`}</Label><Label position={[0, -0.32, 0.05]} size={0.085} color={INK}>{`${l.km} km`}</Label></>}
    </group>
  );
}
const Ring = ({ p, color = INK, r = 0.14 }: { p: Vec3; color?: string; r?: number }) => (
  <mesh position={[p[0], p[1], 0.06]}><torusGeometry args={[r, 0.018, 8, 32]} /><meshBasicMaterial color={color} /></mesh>
);
const Query = ({ p, s = 1 }: { p: Vec3; s?: number }) => <mesh position={p} scale={s}><octahedronGeometry args={[0.15]} /><meshStandardMaterial color={AMB} /></mesh>;
const Readout = ({ lines, p = [-4.7, -0.3, 0] }: { lines: [string, string][]; p?: Vec3 }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.3, 0]} size={0.125} color={c} anchorX="left">{txt}</Label>)}</group>
);
function PlotFrame({ title = 'green: sold within 30 days · red: did not' }: { title?: string }) {
  return (
    <Frame b={B} title={title} yl="km to metro">
      <Label position={[B.x0 + B.w / 2, B.y0 - 0.68, 0]} size={0.12} color="#475569">size (m²)</Label>
      {[50, 100, 150].map((v) => <Label key={`x${v}`} position={[at(B, v, 0)[0], B.y0 - 0.42, 0]} size={0.1} color="#64748b">{String(v)}</Label>)}
      {[1, 2, 3, 4].map((v) => <Label key={`y${v}`} position={[B.x0 - 0.1, at(B, 40, v)[1], 0]} size={0.1} color="#64748b" anchorX="right">{String(v)}</Label>)}
    </Frame>
  );
}

/* sorted-bar chart on the left: one bar per training flat, height = distance to the new flat */
const BAR_BASE = -2.1, BAR_MAX = 1.0, DMAX = QNB[QNB.length - 1].d;
const barX = (rank: number) => -4.65 + rank * 0.21;

const CAPS = ['24 flats: did each sell within 30 days?', 'Split before anything else', 'Flats become points', 'A new flat: how far is it from each one?', 'Sort by distance, ring the k nearest, vote', 'Predict held-out flats, then check'];
const DUR = [2.4, 2.8, 2.8, 5.0, 5.0, 4.4];

function Story({ phase }: { phase: number }) {
  const t = useSceneTime(), u = ease(seg(t, 0.3, 2.3));
  const plotIn = phase === 2 ? ease(seg(t, 0.2, 1.0)) : phase > 2 ? 1 : 0;
  const q = phase === 3 ? ease(seg(t, 0.2, 0.9)) : phase > 3 ? 1 : 0;
  const nLines = phase === 3 ? Math.floor(seg(t, 0.9, 4.2) * (KTRAIN.length + 0.99)) : KTRAIN.length;
  const sortU = phase === 4 ? ease(seg(t, 0.4, 2.0)) : phase > 4 ? 1 : 0;
  const ringU = phase === 4 ? seg(t, 2.2, 3.0) : phase > 4 ? 1 : 0;
  const voteU = phase === 4 ? seg(t, 3.2, 4.2) : phase > 4 ? 1 : 0;
  const held = phase === 5 ? seg(t, 1.4, 2.8) : 0;
  const nbIds = QNB.slice(0, K_VOTE).map((n) => n.f.id);
  const rankOf = (id: number) => QNB.findIndex((n) => n.f.id === id);

  return (
    <group>
      {phase >= 2 && (
        <group scale={[1, plotIn, 1]} position={[0, (1 - plotIn) * -1.9, 0]}><PlotFrame /></group>
      )}
      {FLATS.map((l, i) => {
        let p: Vec3 = gridP(i), dot = 0, dim = false, label = true;
        if (phase === 1) p = mix(gridP(i), splitP(l), u);
        if (phase >= 2) {
          if (l.part === 'train') { const v = phase === 2 ? u : 1; p = mix(splitP(l), plotP(l), v); dot = v; label = v < 0.5; }
          else {
            p = phase === 2 ? mix(splitP(l), asideP(l), u) : asideP(l); dim = !(phase === 5 && held > 0); label = false;
            if (phase === 5 && held > 0) { p = mix(asideP(l), plotP(l), ease(held)); dot = ease(held); }
          }
        }
        return <Card key={l.id} p={p} l={l} dot={dot} dim={dim} label={label} scale={phase >= 2 && l.part !== 'train' ? 0.8 : 1} />;
      })}
      {phase === 1 && u > 0.6 && <>
        <Label position={[-3.0, 1.95, 0]} size={0.14} color={INK}>{`training: ${KTRAIN.length} flats`}</Label>
        <Label position={[0.6, 1.95, 0]} size={0.14} color="#b45309">{`validation: ${KVAL.length}`}</Label>
        <Label position={[2.6, 1.95, 0]} size={0.14} color="#15803d">{`test: ${KTEST.length}`}</Label>
      </>}
      {phase >= 2 && <Label position={[-4.1, 1.95, 0]} size={0.12} color="#64748b">held out (not stored)</Label>}
      {phase === 2 && u > 0.5 && <Label position={[2.9, -3.0, 0]} size={0.13} color={INK}>each flat becomes a point: x = size, y = distance to the metro</Label>}

      {/* phase 3 and 4: the new flat, its distances, the vote */}
      {phase >= 3 && phase <= 4 && q > 0 && <Query p={plotP(QUERY, 0.08)} s={q} />}
      {phase >= 3 && phase <= 4 && KTRAIN.map((l, i) => {
        const r = rankOf(l.id), isNb = nbIds.includes(l.id), shown = phase === 3 ? i < nLines : true;
        const fade = phase === 4 && !isNb ? 1 - ringU : 1;
        return (
          <group key={l.id}>
            {shown && fade > 0.02 && <Line points={[plotP(QUERY, 0.03), plotP(l, 0.03)]} color={isNb && phase === 4 ? VIO : GREY} lineWidth={isNb && phase === 4 ? 2.6 : 1.2} transparent opacity={0.8 * fade} />}
            {shown && (() => {
              const x = lerp(barX(i), barX(r), sortU), h = Math.max(0.03, (QNB[r].d / DMAX) * BAR_MAX * (phase === 3 ? ease(seg(t, 0.9 + i * 0.2, 1.4 + i * 0.2)) : 1));
              const dim = phase === 4 && !isNb ? 1 - ringU * 0.6 : 1;
              return <mesh position={[x, BAR_BASE + h / 2, 0]}><boxGeometry args={[0.15, h, 0.1]} /><meshStandardMaterial color={COL(l.y)} transparent opacity={dim} /></mesh>;
            })()}
            {phase === 4 && isNb && ringU > 0 && <Ring p={plotP(l)} color={VIO} r={0.14 + (1 - ringU) * 0.25} />}
          </group>
        );
      })}
      {phase >= 3 && phase <= 4 && <Label position={[-3.55, BAR_BASE - 0.28, 0]} size={0.1} color="#64748b">{sortU > 0.5 ? 'sorted: shortest distance first' : 'distance to each training flat'}</Label>}
      {phase === 4 && ringU > 0.5 && (
        <Line points={[[barX(0) - 0.1, BAR_BASE - 0.08, 0], [barX(K_VOTE - 1) + 0.1, BAR_BASE - 0.08, 0]]} color={VIO} lineWidth={3} />
      )}
      {phase === 3 && nLines >= 1 && <Readout lines={[[`new flat: ${QUERY.size} m², ${QUERY.km} km → ?`, INK], [`${Math.min(nLines, KTRAIN.length)} of ${KTRAIN.length} distances measured`, '#64748b']]} />}
      {phase === 4 && voteU > 0 && <Readout lines={[[`k = ${K_VOTE} nearest are ringed`, VIO], [`votes: ${QVOTE.pos} sold fast · ${QVOTE.neg} not`, INK], [QVOTE.y > 0 ? '→ predict: sells within 30 days' : '→ predict: does not sell', COL(QVOTE.y)]]} />}

      {/* phase 5: held-out flats arrive, scored with the chosen k */}
      {phase === 5 && <Query p={plotP(QUERY, 0.08)} />}
      {phase === 5 && held > 0.6 && FLATS.filter((l) => l.part !== 'train').map((l) => <Ring key={l.id} p={plotP(l)} color={classify(l, K_BEST) === l.y ? POS : NEG} r={0.17} />)}
      {phase === 5 && <Readout lines={[[`k = ${K_BEST} (best on validation)`, INK], ...(held > 0.6 ? [[`validation ${KVAL.filter((l) => classify(l, K_BEST) === l.y).length}/${KVAL.length} · test ${KTEST.filter((l) => classify(l, K_BEST) === l.y).length}/${KTEST.length} correct`, INK], ['green ring = predicted right', POS]] as [string, string][] : [])]} p={[-4.7, -0.5, 0]} />}
    </group>
  );
}

export function KnnStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- the k knob: decision regions ---------- */
function KScene({ k }: { k: number }) {
  const t = useSceneTime(), show = seg(t, 0.2, 1.0), r = BY_K.find((b) => b.k === k)!;
  const f = useMemo(() => (x: number, y: number) => 1 - fracSold(x, y, k), [k]);
  return (
    <group>
      <PlotFrame title="coloured regions: what a new flat there would be predicted" />
      {show > 0 && <Heat b={B} f={f} res={56} />}
      {KTRAIN.map((l) => <mesh key={l.id} position={plotP(l)}><sphereGeometry args={[0.08, 14, 14]} /><meshStandardMaterial color={COL(l.y)} /></mesh>)}
      {KVAL.map((l) => <group key={l.id}><mesh position={plotP(l)}><octahedronGeometry args={[0.13]} /><meshStandardMaterial color={COL(l.y)} /></mesh>{classify(l, k) !== l.y && <Ring p={plotP(l)} color={INK} r={0.2} />}</group>)}
      <Query p={plotP(QUERY, 0.08)} />
      <Readout lines={[[`k = ${k}`, INK], [`training accuracy ${Math.round(r.train * 16)}/16`, INK], [`validation accuracy ${Math.round(r.val * 4)}/4`, '#b45309'], [`leave-one-out ${Math.round(r.loo * 16)}/16`, VIO], [`new flat: ${r.query.pos} sold · ${r.query.neg} not`, AMB]]} p={[-4.7, 1.2, 0]} />
      <Label position={[-4.7, -0.55, 0]} size={0.1} color="#2563eb" anchorX="left">blue region: predicted sells fast</Label>
      <Label position={[-4.7, -0.8, 0]} size={0.1} color="#ea580c" anchorX="left">orange region: predicted not</Label>
      <Label position={[-4.7, -1.05, 0]} size={0.1} color="#64748b" anchorX="left">dots: training · diamonds: validation</Label>
    </group>
  );
}
export function KnobMovie() {
  const [k, setK] = useState<(typeof KS)[number]>(3);
  return (
    <Movie3D key={k} duration={1.4} once onEnd={nextOnEnd(k, startFirst<typeof k>(KS, 3), setK)} camera={[0, 0, 10.6]} caption={() => (k === 1 ? 'k = 1: every point owns its patch (high variance)' : k === 15 ? 'k = 15: nearly one big vote (high bias)' : `k = ${k}`)}
      controls={<Pills label="k" opts={KS} value={k} set={setK} name={(v) => `k = ${v}`} />}>
      <KScene k={k} />
    </Movie3D>
  );
}

/* ---------- distance metrics ---------- */
const ZB: Box = { x0: -1.2, y0: -1.9, w: 3.8, h: 3.8, xr: [-2.4, 2.4], yr: [-2.4, 2.4] };
const zat = (z: [number, number], zz = 0.05) => at(ZB, z[0], z[1], zz) as Vec3;
function MetricScene({ m }: { m: Metric }) {
  const t = useSceneTime(), show = ease(seg(t, 0.3, 1.5)), info = METRIC.find((x) => x.m === m)!;
  const qz = zs(QUERY), r = info.kth * show;
  const ball: [number, number][] = m === 'euclid'
    ? Array.from({ length: 65 }, (_, i) => [qz[0] + r * Math.cos((i / 64) * 2 * Math.PI), qz[1] + r * Math.sin((i / 64) * 2 * Math.PI)])
    : [[qz[0] + r, qz[1]], [qz[0], qz[1] + r], [qz[0] - r, qz[1]], [qz[0], qz[1] - r], [qz[0] + r, qz[1]]];
  const nz = zs(WORK.n);
  const path: Vec3[] = m === 'euclid' ? [zat(qz, 0.04), zat(nz, 0.04)] : [zat(qz, 0.04), zat([nz[0], qz[1]], 0.04), zat(nz, 0.04)];
  return (
    <group>
      <Frame b={ZB} title="standardised flats (size across, km up)" />
      {FLATS.filter((l) => l.part === 'train').map((l) => <mesh key={l.id} position={zat(zs(l))}><sphereGeometry args={[0.08, 14, 14]} /><meshStandardMaterial color={COL(l.y)} /></mesh>)}
      <Line points={ball.map((p) => zat(p, 0.03))} color={VIO} lineWidth={2.4} />
      {info.nbs.slice(0, K_VOTE).map((n) => <Ring key={n.f.id} p={zat(zs(n.f))} color={VIO} />)}
      <Query p={zat(qz, 0.08)} />
      <Line points={path} color={INK} lineWidth={2} />
      <Readout lines={[
        [m === 'euclid' ? 'Euclidean: the straight line' : 'Manhattan: walk along the grid', INK],
        [m === 'euclid' ? `√(${Math.abs(WORK.d0).toFixed(3)}² + ${Math.abs(WORK.d1).toFixed(3)}²) = ${WORK.euclid.toFixed(3)}` : `|${Math.abs(WORK.d0).toFixed(3)}| + |${Math.abs(WORK.d1).toFixed(3)}| = ${WORK.manhattan.toFixed(3)}`, VIO],
        [`${K_VOTE} nearest: ${info.vote.pos} sold · ${info.vote.neg} not`, INK],
        [info.vote.y > 0 ? '→ predict: sells fast' : '→ predict: does not sell', COL(info.vote.y)],
        [`leave-one-out ${Math.round(info.loo * 16)}/16`, '#64748b'],
      ]} p={[-4.9, 1.2, 0]} />
      <Label position={[-4.9, -0.5, 0]} size={0.1} color="#64748b" anchorX="left">{m === 'euclid' ? 'same-distance shape: a circle' : 'same-distance shape: a diamond'}</Label>
    </group>
  );
}
export function MetricMovie() {
  const [m, setM] = useState<Metric>('euclid');
  return (
    <Movie3D key={m} duration={1.8} once onEnd={nextOnEnd(m, startFirst<typeof m>(['euclid', 'manhattan'], 'euclid'), setM)} camera={[0, 0, 10.4]} caption={() => (m === 'euclid' ? 'Euclidean distance: as the crow flies' : 'Manhattan distance: add the two gaps')}
      controls={<Pills label="Metric" opts={['euclid', 'manhattan'] as Metric[]} value={m} set={setM} name={(v) => (v === 'euclid' ? 'Euclidean' : 'Manhattan')} />}>
      <MetricScene m={m} />
    </Movie3D>
  );
}

/* ---------- feature scaling: raw units vs standardised ---------- */
function ScaleScene({ sp }: { sp: Space }) {
  const t = useSceneTime(), show = ease(seg(t, 0.3, 1.5)), info = SCALING.find((x) => x.sp === sp)!;
  const hw = sp === 'raw' ? info.kth : info.kth * SC.SS, hh = sp === 'raw' ? info.kth : info.kth * SC.SK;
  const ell = Array.from({ length: 73 }, (_, i) => { const a = (i / 72) * 2 * Math.PI; return at(B, QUERY.size + hw * show * Math.cos(a), QUERY.km + hh * show * Math.sin(a), 0.03) as Vec3; });
  return (
    <group>
      <PlotFrame title={sp === 'raw' ? 'raw units: 1 m² counts as much as 1 km' : 'standardised: both features count equally'} />
      {KTRAIN.map((l) => <mesh key={l.id} position={plotP(l)}><sphereGeometry args={[0.08, 14, 14]} /><meshStandardMaterial color={COL(l.y)} /></mesh>)}
      <Line points={ell} color={VIO} lineWidth={2.4} />
      {info.nbs.slice(0, K_VOTE).map((n) => <Ring key={n.f.id} p={plotP(n.f)} color={VIO} />)}
      <Query p={plotP(QUERY, 0.08)} />
      <Readout lines={[
        [sp === 'raw' ? 'raw units' : 'standardised units', INK],
        [`size share of distance²: ${(info.sizeShare * 100).toFixed(1)}%`, VIO],
        [`${K_VOTE} nearest: ${info.vote.pos} sold · ${info.vote.neg} not`, INK],
        [info.vote.y > 0 ? '→ predict: sells fast' : '→ predict: does not sell', COL(info.vote.y)],
        [`validation ${Math.round(info.val * 4)}/4 · test ${Math.round(info.test * 4)}/4`, '#b45309'],
        [`leave-one-out ${Math.round(info.loo * 16)}/16`, '#64748b'],
      ]} p={[-4.7, 1.3, 0]} />
    </group>
  );
}
export function ScalingMovie() {
  const [sp, setSp] = useState<Space>('raw');
  return (
    <Movie3D key={sp} duration={1.8} once onEnd={nextOnEnd(sp, startFirst<typeof sp>(['raw', 'scaled'], 'raw'), setSp)} camera={[0, 0, 10.6]} caption={() => (sp === 'raw' ? 'Raw: the neighbourhood is a tall strip decided by size alone' : 'Standardised: the neighbourhood is a fair oval')}
      controls={<Pills label="Scaling" opts={['raw', 'scaled'] as Space[]} value={sp} set={setSp} name={(v) => (v === 'raw' ? 'raw units' : 'standardised')} />}>
      <ScaleScene sp={sp} />
    </Movie3D>
  );
}

/* ---------- weighted votes ---------- */
function WeightScene({ weighted }: { weighted: boolean }) {
  const t = useSceneTime(), grow = ease(seg(t, 0.3, 1.5)), W = WEIGHTED, wmax = Math.max(...W.w);
  const tot = weighted ? W.weighted : W.uniform;
  return (
    <group>
      <PlotFrame title={`the ${K_W} nearest flats to the new one`} />
      {KTRAIN.map((l) => <mesh key={l.id} position={plotP(l)}><sphereGeometry args={[0.08, 14, 14]} /><meshStandardMaterial color={COL(l.y)} /></mesh>)}
      <Query p={plotP(QUERY, 0.08)} />
      {W.nbs.map((n, i) => (
        <group key={n.f.id}>
          <Line points={[plotP(QUERY, 0.03), plotP(n.f, 0.03)]} color={VIO} lineWidth={weighted ? 1 + 4 * (W.w[i] / wmax) : 2.4} />
          <Ring p={plotP(n.f)} color={VIO} />
          <mesh position={[-4.5 + i * 0.5, -1.6 + (grow * (weighted ? 1.7 * (W.w[i] / wmax) : 0.5)) / 2, 0]}>
            <boxGeometry args={[0.32, Math.max(0.02, grow * (weighted ? 1.7 * (W.w[i] / wmax) : 0.5)), 0.1]} /><meshStandardMaterial color={COL(n.f.y)} />
          </mesh>
          <Label position={[-4.5 + i * 0.5, -1.82 - (i % 2) * 0.2, 0]} size={0.09} color="#475569">{n.d.toFixed(2)}</Label>
        </group>
      ))}
      <Label position={[-3.0, -2.4, 0]} size={0.1} color="#64748b">distance under each bar</Label>
      <Readout lines={[
        [weighted ? 'weight = 1 / distance' : 'every neighbour: one vote', INK],
        [weighted ? `sold ${tot.pos.toFixed(2)} · not ${tot.neg.toFixed(2)}` : `sold ${tot.pos} · not ${tot.neg}`, VIO],
        [tot.y > 0 ? '→ predict: sells fast' : '→ predict: does not sell', COL(tot.y)],
        [`share for the winner: ${((Math.max(tot.pos, tot.neg) / (tot.pos + tot.neg)) * 100).toFixed(0)}%`, '#b45309'],
      ]} p={[-4.7, 1.4, 0]} />
    </group>
  );
}
export function WeightedMovie() {
  const [w, setW] = useState(false);
  return (
    <Movie3D key={String(w)} duration={1.8} once onEnd={nextOnEnd(w, [false, true], setW)} camera={[0, 0, 10.6]} caption={() => (w ? 'Weighted: close flats count much more' : 'Uniform: every neighbour counts the same')}
      controls={<Pills label="Votes" opts={['uniform', 'weighted']} value={w ? 'weighted' : 'uniform'} set={(v) => setW(v === 'weighted')} name={(v) => (v === 'weighted' ? 'weighted by 1/distance' : 'uniform votes')} />}>
      <WeightScene weighted={w} />
    </Movie3D>
  );
}

/* ---------- k-NN regression on the house prices ---------- */
const HB: Box = { x0: -1.0, y0: -1.9, w: 5.4, h: 3.7, xr: [40, 190], yr: [30, 120] };
function RegScene({ k }: { k: number }) {
  const t = useSceneTime(), show = ease(seg(t, 0.3, 1.6)), mark = seg(t, 1.8, 2.6);
  const curve = useMemo(() => Array.from({ length: 151 }, (_, i) => at(HB, 40 + i, regPredict(40 + i, k), 0.03) as Vec3), [k]);
  const nbs = regNeighbours(RQ.size, k), pred = regPredict(RQ.size, k), r = REG_BY_K.find((x) => x.k === k)!;
  return (
    <group>
      <Frame b={HB} title="training houses: size → price" xl="size (m²)" yl="price (₹ lakh)" />
      <Line points={curve.map((p) => [p[0], HB.y0 + (p[1] - HB.y0) * show, p[2]] as Vec3)} color={VIO} lineWidth={2.4} />
      {LTRAIN.map((h) => <mesh key={h.id} position={at(HB, h.size, h.price, 0.05)}><sphereGeometry args={[0.075, 14, 14]} /><meshStandardMaterial color="#1d4ed8" /></mesh>)}
      {mark > 0 && <>
        {nbs.map((h) => <Ring key={h.id} p={at(HB, h.size, h.price, 0.05) as Vec3} color={AMB} />)}
        <Line points={[at(HB, RQ.size, 30, 0.03), at(HB, RQ.size, pred, 0.03)]} color={AMB} lineWidth={1.6} dashed dashSize={0.1} gapSize={0.07} />
        <mesh position={at(HB, RQ.size, pred, 0.08)}><octahedronGeometry args={[0.14]} /><meshStandardMaterial color={AMB} /></mesh>
        <mesh position={at(HB, RQ.size, RQ.price, 0.08)}><sphereGeometry args={[0.09, 14, 14]} /><meshStandardMaterial color="#0f172a" /></mesh>
      </>}
      <Readout lines={[
        [`k = ${k}: predict the average of ${k === 16 ? 'all 16' : `${k}`} nearest`, INK],
        [`new ${RQ.size} m² house → ₹${pred.toFixed(1)} L (true ₹${RQ.price} L)`, '#b45309'],
        [`training error (RMSE) ₹${r.train.toFixed(1)} L`, '#1d4ed8'],
        [`validation error ₹${r.val.toFixed(1)} L`, '#b45309'],
      ]} p={[-4.7, 1.4, 0]} />
    </group>
  );
}
export function RegressionMovie() {
  const [k, setK] = useState<(typeof RK)[number]>(3);
  return (
    <Movie3D key={k} duration={3.0} once onEnd={nextOnEnd(k, startFirst<typeof k>(RK, 3), setK)} camera={[0, 0, 10.6]} caption={() => (k === 1 ? 'k = 1: a staircase through every point' : k === 16 ? 'k = 16: one flat line, the overall average' : `k = ${k}: average of the nearest prices`)}
      controls={<Pills label="k" opts={RK} value={k} set={setK} name={(v) => `k = ${v}`} />}>
      <RegScene k={k} />
    </Movie3D>
  );
}

/* ---------- curse of dimensionality ---------- */
function CurseScene() {
  const t = useSceneTime();
  return (
    <group>
      <Label position={[0, 2.25, 0]} size={0.14} color={INK}>nearest ÷ farthest distance among 300 random points</Label>
      <Line points={[[-4.1, -1.8, 0], [4.1, -1.8, 0]]} color="#64748b" lineWidth={1.4} />
      {CURSE.map((c, i) => {
        const v = c.near / c.far, g = ease(seg(t, 0.3 + i * 0.35, 1.2 + i * 0.35));
        return <Bar3 key={c.d} x={-3.4 + i * 1.36} y0={-1.8} h={Math.max(0.02, v * 3.4 * g)} w={0.75} color={v > 0.5 ? '#dc2626' : '#2563eb'} top={g > 0.5 ? `${(v * 100).toFixed(0)}%` : undefined} bottom={`${c.d} feature${c.d > 1 ? 's' : ''}`} />;
      })}
      <Label position={[0, -2.75, 0]} size={0.115} color="#475569">{`KD-tree on ${KDTREE.n} points in 2-D: a search looks at about ${KDTREE.avgVisited.toFixed(0)} of them`}</Label>
    </group>
  );
}
export const CurseMovie = () => <Movie3D duration={3.6} once camera={[0, 0, 10.6]} caption={() => 'Many features: the nearest point is almost as far as the farthest'}><CurseScene /></Movie3D>;
