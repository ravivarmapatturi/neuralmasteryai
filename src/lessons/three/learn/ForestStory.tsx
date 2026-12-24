/**
 * Random forest as ONE continuous story (forestStoryData.ts), same pattern as LogRegStory/SvmStory:
 *  0 listings → 1 split → 2 listings drop onto a gap-by-size plot → 3 one deep tree carves jagged regions and overfits.
 * Then: bootstrap draws, random feature per split, five trees voting, the number-of-trees knob, out-of-bag check,
 * feature importance, a regression forest and bagging vs boosting.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, TCOL, type Vec3 } from '../parts';
import { at, Bar3, Curve, Frame, Heat, type Box } from './ml1Plot';
import {
  BOOT0, FEATS, FOREST, HELD, IMPURITY, K5, KNOB, LIST, MEAN_UNIQUE, MTRY, NEW_REG, NEW_REG_PRED, OOB_ROWS, PERMUTATION, PERM_REPEATS, REG, ROOT_USE, SIZES, SINGLE, SPLITS, T0_FORCED,
  TEST, TRAIN, TREE0_NODES, VAL, VOTE_ROW, VOTE_ROW_VOTES, oobScore, treePred, type Row,
} from './forestStoryData';

const INK = '#0f172a', POS = '#16a34a', NEG = '#dc2626', AMB = '#f59e0b';
const COL = (y: number) => (y ? POS : NEG), FILL = (y: number) => (y ? '#bbf7d0' : '#fecaca');
const FCOL = ['#2563eb', '#ea580c']; // price gap, size
const PB: Box = { x0: 0.0, y0: -1.9, w: 5.0, h: 3.7, xr: [-10, 22], yr: [40, 190] };
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const gridP = (i: number): Vec3 => [-4.2 + (i % 8) * 1.2, 1.15 - Math.floor(i / 8) * 1.25, 0];
const partIdx = (l: Row) => LIST.filter((x) => x.part === l.part).indexOf(l);
const splitP = (l: Row): Vec3 => { const k = partIdx(l); return l.part === 'train' ? [-4.5 + (k % 4) * 1.0, 1.25 - Math.floor(k / 4) * 1.0, 0] : [l.part === 'val' ? 0.6 : 2.6, 1.25 - k * 1.0, 0]; };
const asideP = (l: Row): Vec3 => [l.part === 'val' ? -4.6 : -3.6, 1.55 - partIdx(l) * 0.5, 0];
const plotP = (l: Row): Vec3 => at(PB, l.gap, l.size, 0.05) as Vec3;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const sgn = (v: number) => `${v > 0 ? '+' : ''}${v}%`;

function CardX({ p, l, dot = 0, label = true, dim = false, scale = 1 }: { p: Vec3; l: Row; dot?: number; label?: boolean; dim?: boolean; scale?: number }) {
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
      {label && dot < 0.5 && <><Label position={[0, -0.14, 0.05]} size={0.085} color={INK}>{sgn(l.gap)}</Label><Label position={[0, -0.32, 0.05]} size={0.085} color={INK}>{l.y ? 'sold' : 'not'}</Label></>}
    </group>
  );
}
const Readout = ({ lines, p = [-4.8, -0.75, 0], size = 0.125 }: { lines: [string, string][]; p?: Vec3; size?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * 0.3, 0]} size={size} color={c} anchorX="left">{txt}</Label>)}</group>
);
const Axes = ({ b, title }: { b: Box; title: string }) => (
  <Frame b={b} title={title} yl="size (m²)">
    <Label position={[b.x0 + b.w / 2, b.y0 - 0.55, 0]} size={0.12} color="#475569">asking price over estimate (%)</Label>
    {[-5, 5, 15].map((v) => <Label key={v} position={[at(b, v, 40)[0], b.y0 - 0.2, 0]} size={0.09} color="#64748b">{`${v}%`}</Label>)}
  </Frame>
);
const Dots = ({ b, rows, held = false, wrong }: { b: Box; rows: Row[]; held?: boolean; wrong?: (l: Row) => boolean }) => (
  <>
    {rows.map((l) => (
      <group key={l.id}>
        <mesh position={at(b, l.gap, l.size, 0.06)}>{held ? <octahedronGeometry args={[0.11]} /> : <sphereGeometry args={[0.075, 14, 14]} />}<meshStandardMaterial color={COL(l.y)} /></mesh>
        {wrong?.(l) && <mesh position={at(b, l.gap, l.size, 0.07)}><torusGeometry args={[0.16, 0.018, 8, 24]} /><meshStandardMaterial color={AMB} /></mesh>}
      </group>
    ))}
  </>
);
const LEGEND: [string, string][] = [['blue region = predicts sold', '#2563eb'], ['orange region = predicts not sold', '#ea580c']];

/* ---------- the continuous story: phases 0..3 ---------- */
const CAPS = ['24 listings: did each sell within 30 days?', 'Split before training', 'Each listing becomes a point: price gap by size', 'One fully grown tree: jagged regions, perfect on training'];
const DUR = [2.4, 2.8, 2.8, 7.0];
const SINGLE_F = SINGLE.byDepth.map((f) => (g: number, s: number) => 1 - f(g, s));

function Story({ phase }: { phase: number }) {
  const t = useSceneTime(), u = ease(seg(t, 0.3, 2.3));
  const plotIn = phase === 2 ? ease(seg(t, 0.2, 1.0)) : phase > 2 ? 1 : 0;
  const d = phase === 3 ? Math.min(SINGLE.depth, Math.floor(seg(t, 0.3, 4.3) * (SINGLE.depth + 0.99))) : SINGLE.depth;
  const held = phase === 3 ? seg(t, 4.8, 6.0) : 0;
  return (
    <group>
      {phase >= 2 && (
        <group scale={[1, plotIn, 1]} position={[0, (1 - plotIn) * -1.7, 0]}>
          <Axes b={PB} title={phase === 3 ? 'regions carved by one deep tree' : 'sold within 30 days? (green) or not (red)'} />
        </group>
      )}
      {phase === 3 && <Heat b={PB} f={SINGLE_F[d]} res={56} />}
      {LIST.map((l, i) => {
        let p: Vec3 = gridP(i), dot = 0, dim = false, label = true;
        if (phase === 1) p = mix(gridP(i), splitP(l), u);
        if (phase >= 2) {
          if (l.part === 'train') { const v = phase === 2 ? u : 1; p = mix(splitP(l), plotP(l), v); dot = v; label = v < 0.5; }
          else {
            p = phase === 2 ? mix(splitP(l), asideP(l), u) : asideP(l); dim = !(phase === 3 && held > 0); label = false;
            if (phase === 3 && held > 0) { p = mix(asideP(l), plotP(l), ease(held)); dot = ease(held); }
          }
        }
        return <CardX key={l.id} p={p} l={l} dot={dot} dim={dim} label={label} scale={phase >= 2 && l.part !== 'train' ? 0.8 : 1} />;
      })}
      {phase === 1 && u > 0.6 && <>
        <Label position={[-3.0, 1.95, 0]} size={0.14} color={INK}>{`training: ${TRAIN.length} listings`}</Label>
        <Label position={[0.6, 1.95, 0]} size={0.14} color="#b45309">{`validation: ${VAL.length}`}</Label>
        <Label position={[2.6, 1.95, 0]} size={0.14} color="#15803d">{`test: ${TEST.length}`}</Label>
      </>}
      {phase >= 2 && <Label position={[-4.1, 1.95, 0]} size={0.12} color="#64748b">held out (not trained on)</Label>}
      {phase === 3 && <>
        <Readout lines={[...LEGEND, [`splits so far: ${d} of ${SINGLE.depth} levels`, INK]]} p={[-4.8, -0.2, 0]} size={0.11} />
        {held > 0.9 && <>
          <Dots b={PB} rows={HELD.filter((l) => l.part === 'val' || l.part === 'test')} held wrong={(l) => SINGLE.pred(l) !== l.y} />
          <Readout p={[-4.8, -1.45, 0]} lines={[[`${SINGLE.leaves} leaves, depth ${SINGLE.depth}`, INK], [`train ${pct(SINGLE.train)}  (${TRAIN.length}/${TRAIN.length})`, POS], [`validation ${SINGLE.valOk}/${VAL.length} · test ${SINGLE.testOk}/${TEST.length}`, NEG], ['amber rings = wrong on held-out', '#b45309']]} />
        </>}
      </>}
    </group>
  );
}
export function ForestStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- bootstrap sampling: draw with replacement ---------- */
const origP = (i: number): Vec3 => [-4.7 + (i % 4) * 0.85, 1.55 - Math.floor(i / 4) * 0.85, 0];
const slotP = (i: number): Vec3 => [1.2 + (i % 4) * 0.85, 1.55 - Math.floor(i / 4) * 0.85, 0];
const Chip = ({ p, y, text, dim = false, ring }: { p: Vec3; y: number; text: string; dim?: boolean; ring?: string }) => (
  <group position={p}>
    <mesh><boxGeometry args={[0.66, 0.66, 0.12]} /><meshStandardMaterial color={dim ? '#e2e8f0' : FILL(y)} /><Edges color={ring ?? (dim ? '#94a3b8' : COL(y))} /></mesh>
    <Label position={[0, 0, 0.09]} size={0.14} color={dim ? '#64748b' : INK}>{text}</Label>
  </group>
);
function BootScene() {
  const t = useSceneTime(), n = Math.min(TRAIN.length, Math.floor(seg(t, 0.5, 6.0) * (TRAIN.length + 0.99))), done = n >= TRAIN.length && t > 6.3;
  const seen = BOOT0.draws.slice(0, n), cnt = TRAIN.map((_, i) => seen.filter((x) => x === i).length);
  const distinct = cnt.filter((c) => c > 0).length;
  const last = n > 0 ? BOOT0.draws[n - 1] : -1;
  return (
    <group>
      <Label position={[-3.3, 2.25, 0]} size={0.13} color={INK}>{`training rows (${TRAIN.length})`}</Label>
      <Label position={[2.4, 2.25, 0]} size={0.13} color={INK}>{`bootstrap sample for tree 1 (${TRAIN.length} draws)`}</Label>
      {TRAIN.map((l, i) => (
        <group key={l.id}>
          <Chip p={origP(i)} y={l.y} text={`#${l.id}`} dim={done && cnt[i] === 0} ring={cnt[i] > 1 ? AMB : undefined} />
          {cnt[i] > 0 && <Label position={[origP(i)[0] + 0.3, origP(i)[1] + 0.3, 0.1]} size={0.13} color={cnt[i] > 1 ? '#b45309' : '#475569'}>{`×${cnt[i]}`}</Label>}
          {done && cnt[i] === 0 && <Label position={[origP(i)[0], origP(i)[1] - 0.43, 0.1]} size={0.09} color="#64748b">oob</Label>}
        </group>
      ))}
      {BOOT0.draws.slice(0, n).map((r, i) => <Chip key={i} p={slotP(i)} y={TRAIN[r].y} text={`#${TRAIN[r].id}`} ring={cnt[r] > 1 ? AMB : undefined} />)}
      {Array.from({ length: TRAIN.length - n }, (_, k) => <mesh key={k} position={slotP(n + k)}><boxGeometry args={[0.66, 0.66, 0.04]} /><meshStandardMaterial color="#f1f5f9" /></mesh>)}
      {last >= 0 && !done && <Line points={[[origP(last)[0] + 0.35, origP(last)[1], 0.05], [slotP(n - 1)[0] - 0.35, slotP(n - 1)[1], 0.05]]} color="#7c3aed" lineWidth={2} />}
      <Readout p={[-4.7, -1.75, 0]} lines={[
        [`draws so far: ${n} of ${TRAIN.length} · distinct rows: ${distinct}`, INK],
        done ? [`${BOOT0.distinct} distinct (${pct(BOOT0.distinct / TRAIN.length)}) · ${BOOT0.oob.length} never drawn (oob) · most repeated row ×${BOOT0.maxDup}`, '#b45309'] : ['each draw picks any row at random, even one already drawn', '#475569'],
        ...(done ? [[`over all ${FOREST.length} trees the average sample holds ${pct(MEAN_UNIQUE)} distinct rows`, '#475569']] as [string, string][] : []),
      ]} size={0.12} />
    </group>
  );
}
export const BootMovie = () => <Movie3D duration={8} once camera={[0, 0, 10.6]} caption={() => 'Draw with replacement: some rows twice, some never'}><BootScene /></Movie3D>;

/* ---------- random feature at each split (tree 1) ---------- */
function FeatScene() {
  const t = useSceneTime(), pos = (x: number, y: number): Vec3 => [x * 5.6 + 3.6, 1.65 - y * 1.45, 0];
  return (
    <group>
      {TREE0_NODES.map((q, i) => {
        if (q.y === 0) return null;
        const parent = TREE0_NODES.find((o) => !o.node.leaf && (o.node.l === q.node || o.node.r === q.node))!;
        const a = pos(parent.x, parent.y), b = pos(q.x, q.y);
        return seg(t, 0.4 + i * 0.7, 0.9 + i * 0.7) > 0 ? <Line key={`e${i}`} points={[[a[0], a[1] - 0.5, 0], [b[0], b[1] + 0.5, 0]]} color="#94a3b8" lineWidth={1.4} /> : null;
      })}
      {TREE0_NODES.map((q, i) => {
        const nd = q.node, show = seg(t, 0.4 + i * 0.7, 0.9 + i * 0.7);
        if (show <= 0) return null;
        const forced = !nd.leaf && nd.feat !== nd.bestAll, p = pos(q.x, q.y), c = nd.leaf ? '#94a3b8' : FCOL[nd.feat!];
        return (
          <group key={i} position={p} scale={ease(show)}>
            <mesh><boxGeometry args={[2.0, 1.0, 0.1]} /><meshStandardMaterial color={nd.leaf ? FILL(nd.counts[1] > nd.counts[0] ? 1 : 0) : '#f8fafc'} /><Edges color={forced ? AMB : c} /></mesh>
            <Label position={[0, 0.33, 0.08]} size={0.1} color="#475569">{`${nd.counts[1]} sold · ${nd.counts[0]} not`}</Label>
            {nd.leaf
              ? <Label position={[0, -0.05, 0.08]} size={0.13} color={INK}>{`leaf: ${nd.counts[1] > nd.counts[0] ? 'sold' : 'not sold'}`}</Label>
              : <>
                <Label position={[0, 0.07, 0.08]} size={0.095} color={c}>{`sees: ${FEATS[nd.allowed[0]]}`}</Label>
                <Label position={[0, -0.14, 0.08]} size={0.105} color={INK}>{`${FEATS[nd.feat!]} ≤ ${nd.thr!.toFixed(1)}${nd.feat === 0 ? '%' : ' m²'}?`}</Label>
                {forced && <Label position={[0, -0.35, 0.08]} size={0.085} color="#b45309">{`better: ${FEATS[nd.bestAll!]}`}</Label>}
              </>}
          </group>
        );
      })}
      <Readout p={[-4.8, 0.2, 0]} size={0.115} lines={[
        [`max_features = ${MTRY} of ${FEATS.length}`, INK], [`each node sees ${MTRY === 1 ? 'one random feature' : `${MTRY} random features`}`, INK],
        [`this tree: ${T0_FORCED} of ${TREE0_NODES.filter((q) => !q.node.leaf).length} splits`, '#b45309'], ['were pushed off the best feature', '#b45309'],
        [`all ${FOREST.length} trees, top split:`, '#475569'], [`price gap ${ROOT_USE[0]}× · size ${ROOT_USE[1]}×`, '#475569'],
        [`${SPLITS.total} splits in total,`, '#475569'], [`${SPLITS.forced} (${pct(SPLITS.forced / SPLITS.total)}) off the best feature`, '#475569'],
      ]} />
    </group>
  );
}
export const FeatMovie = () => <Movie3D duration={7} once camera={[0, 0, 10.6]} fit={8.4} caption={() => 'Each node sees one random feature, so trees differ'}><FeatScene /></Movie3D>;

/* ---------- five trees, then the vote ---------- */
const PANEL_N = 5;
const PANELS = Array.from({ length: PANEL_N }, (_, i) => ({ b: { x0: -4.9 + i * 2.0, y0: 0.95, w: 1.7, h: 1.3, xr: [-10, 22], yr: [40, 190] } as Box, f: (g: number, s: number) => 1 - treePred(i)(g, s) }));
const CB: Box = { x0: 0.5, y0: -2.1, w: 4.2, h: 2.3, xr: [-10, 22], yr: [40, 190] };
const NV = VOTE_ROW_VOTES.filter((v) => v === 1).length;
function TreesScene() {
  const t = useSceneTime(), comb = ease(seg(t, 3.8, 4.8)), mark = seg(t, 5.0, 5.6);
  return (
    <group>
      {PANELS.map((pn, i) => {
        const s = ease(seg(t, 0.3 + i * 0.6, 0.9 + i * 0.6));
        if (s <= 0) return null;
        return (
          <group key={i} scale={s} position={[(pn.b.x0 + pn.b.w / 2) * (1 - s), 0, 0]}>
            <Frame b={pn.b} title={`tree ${i + 1}`} />
            <Heat b={pn.b} f={pn.f} res={30} />
            {TRAIN.map((l) => <mesh key={l.id} position={at(pn.b, l.gap, l.size, 0.05)}><sphereGeometry args={[0.04, 8, 8]} /><meshStandardMaterial color={COL(l.y)} /></mesh>)}
            {mark > 0 && <mesh position={at(pn.b, VOTE_ROW.gap, VOTE_ROW.size, 0.09)}><octahedronGeometry args={[0.09]} /><meshStandardMaterial color={VOTE_ROW_VOTES[i] ? POS : NEG} /><Edges color={INK} /></mesh>}
          </group>
        );
      })}
      {comb > 0 && <>
        {PANELS.map((pn, i) => <Line key={i} points={[[pn.b.x0 + pn.b.w / 2, pn.b.y0 - 0.05, 0], [CB.x0 + CB.w / 2, CB.y0 + CB.h + 0.35, 0]]} color="#cbd5e1" lineWidth={1} />)}
        <group scale={[1, comb, 1]} position={[0, (1 - comb) * 0.8, 0]}>
          <Frame b={CB} title={`majority vote of ${PANEL_N} trees`} />
          <Heat b={CB} f={K5.vote} res={50} />
          {TRAIN.map((l) => <mesh key={l.id} position={at(CB, l.gap, l.size, 0.05)}><sphereGeometry args={[0.06, 10, 10]} /><meshStandardMaterial color={COL(l.y)} /></mesh>)}
          {mark > 0 && <mesh position={at(CB, VOTE_ROW.gap, VOTE_ROW.size, 0.09)} scale={mark}><octahedronGeometry args={[0.13]} /><meshStandardMaterial color={AMB} /><Edges color={INK} /></mesh>}
        </group>
      </>}
      {mark > 0 && <Readout p={[-4.9, -0.4, 0]} size={0.115} lines={[
        [`a held-out listing (${sgn(VOTE_ROW.gap)}, ${VOTE_ROW.size} m²) goes to every tree:`, INK],
        [VOTE_ROW_VOTES.map((v) => (v ? 'sold' : 'not')).join(', '), '#475569'],
        [`${NV} of ${PANEL_N} say sold → forest says ${NV > PANEL_N / 2 ? 'sold' : 'not sold'} (truth: ${VOTE_ROW.y ? 'sold' : 'not sold'})`, NV > PANEL_N / 2 === !!VOTE_ROW.y ? POS : NEG],
        ['blue/orange = share of votes; the edges get softer', '#475569'],
      ]} />}
    </group>
  );
}
export const TreesMovie = () => <Movie3D duration={7} once camera={[0, 0, 10.6]} caption={() => 'Five different trees, one majority vote'}><TreesScene /></Movie3D>;

/* ---------- the number-of-trees knob ---------- */
const KB: Box = { x0: -4.7, y0: -1.8, w: 4.6, h: 3.4, xr: [-10, 22], yr: [40, 190] };
function KnobScene({ k }: { k: number }) {
  const t = useSceneTime(), g = ease(seg(t, 0.2, 1.0)), c = KNOB[k];
  const rows: [string, number, string, string][] = [
    ['training', c.train, `${Math.round(c.train * TRAIN.length)}/${TRAIN.length}`, '#475569'],
    ['validation', c.val, `${c.valOk}/${VAL.length}`, '#2563eb'],
    ['test', c.test, `${c.testOk}/${TEST.length}`, '#7c3aed'],
    ['out-of-bag', c.oob, `${c.oobOk}/${c.oobUsed} rows`, POS],
  ];
  return (
    <group>
      <Frame b={KB} title={`${c.n} tree${c.n > 1 ? 's' : ''}`} yl="size (m²)">
        <Label position={[KB.x0 + KB.w / 2, KB.y0 - 0.3, 0]} size={0.12} color="#475569">asking price over estimate (%)</Label>
      </Frame>
      <Heat b={KB} f={c.vote} res={56} />
      <Dots b={KB} rows={TRAIN} />
      <Dots b={KB} rows={HELD} held wrong={(l) => (1 - c.vote(l.gap, l.size) > 0.5 ? 1 : 0) !== l.y} />
      <Label position={[1.4, 1.95, 0]} size={0.12} color={INK} anchorX="left">accuracy with this many trees</Label>
      {rows.map(([name, a, txt, col], i) => (
        <group key={name} position={[1.4, 1.35 - i * 0.78, 0]}>
          <Label position={[0, 0.2, 0]} size={0.115} color={INK} anchorX="left">{`${name}: ${pct(a)}  (${txt})`}</Label>
          <mesh position={[0.02, -0.05, 0]}><boxGeometry args={[3.0, 0.14, 0.05]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
          <mesh position={[0.02 - 1.5 + (3.0 * a * g) / 2, -0.05, 0.04]}><boxGeometry args={[Math.max(0.01, 3.0 * a * g), 0.14, 0.06]} /><meshStandardMaterial color={col} /></mesh>
        </group>
      ))}
      <Label position={[1.4, -1.85, 0]} size={0.095} color="#64748b" anchorX="left">diamonds = held-out; amber rings = wrong</Label>
    </group>
  );
}
export function KnobMovie() {
  const [k, setK] = useState(1);
  return (
    <Movie3D key={k} duration={1.4} once camera={[0, 0, 10.6]} caption={() => `${SIZES[k]} tree${SIZES[k] > 1 ? 's' : ''}: more trees smooth the border and stop changing`}
      controls={<div className="lsn-pills" role="group" aria-label="Number of trees">{SIZES.map((n, i) => <button key={n} type="button" aria-pressed={k === i} onClick={() => setK(i)}>{`${n} tree${n > 1 ? 's' : ''}`}</button>)}</div>}>
      <KnobScene k={k} />
    </Movie3D>
  );
}

/* ---------- out-of-bag check ---------- */
const OOBN = oobScore(FOREST.length);
function OobScene() {
  const t = useSceneTime();
  return (
    <group>
      <Label position={[0, 2.35, 0]} size={0.14} color={INK}>each training listing is judged only by the trees that never saw it</Label>
      {OOB_ROWS.map((r, i) => {
        const s = ease(seg(t, 0.3 + i * 0.28, 0.8 + i * 0.28)), x = -4.9 + (i % 8) * 1.4, y = 1.2 - Math.floor(i / 8) * 1.85, vote = r.trees ? r.sold / r.trees : 0;
        return (
          <group key={r.id} position={[x, y, 0]} scale={s}>
            <mesh><boxGeometry args={[1.25, 1.5, 0.1]} /><meshStandardMaterial color={FILL(r.y)} /><Edges color={r.trees === 0 ? '#94a3b8' : r.ok ? POS : NEG} /></mesh>
            <Label position={[0, 0.55, 0.08]} size={0.12} color={INK}>{`#${r.id} · ${r.y ? 'sold' : 'not'}`}</Label>
            <Label position={[0, 0.25, 0.08]} size={0.09} color="#475569">{`${r.trees} skipped`}</Label>
            <Label position={[0, 0.03, 0.08]} size={0.09} color="#475569">{r.trees ? `${r.sold} said yes` : 'no vote'}</Label>
            <Label position={[0, -0.3, 0.08]} size={0.13} color={r.ok ? POS : NEG}>{r.trees === 0 ? '–' : r.ok ? 'right' : 'wrong'}</Label>
            {r.trees > 0 && <mesh position={[-0.4 + (0.8 * vote) / 2, -0.58, 0.08]}><boxGeometry args={[Math.max(0.01, 0.8 * vote), 0.07, 0.04]} /><meshStandardMaterial color={POS} /></mesh>}
          </group>
        );
      })}
      {seg(t, 4.2, 5.0) > 0 && <Readout p={[-4.7, -1.85, 0]} size={0.13} lines={[[`out-of-bag accuracy: ${OOBN.ok} of ${OOBN.used} = ${pct(OOBN.acc)}  (error ${pct(1 - OOBN.acc)})`, INK], [`validation accuracy of the same forest: ${pct(KNOB[3].val)}, test ${pct(KNOB[3].test)}: no data held back for the OOB score`, '#475569']]} />}
    </group>
  );
}
export const OobMovie = () => <Movie3D duration={6} once camera={[0, 0, 10.6]} caption={() => 'Out-of-bag: a validation score for free'}><OobScene /></Movie3D>;

/* ---------- feature importance ---------- */
function ImpScene() {
  const t = useSceneTime(), g = ease(seg(t, 0.3, 1.8)), show = g > 0.95;
  const maxPerm = Math.max(...PERMUTATION.drop, 0.01);
  return (
    <group>
      <Label position={[-2.6, 2.25, 0]} size={0.13} color={INK}>impurity decrease (share of all splits)</Label>
      <Label position={[2.7, 2.25, 0]} size={0.13} color={INK}>permutation (accuracy lost if shuffled)</Label>
      {FEATS.map((f, i) => (
        <group key={f}>
          <Bar3 x={-3.4 + i * 1.6} y0={-1.5} w={0.9} h={IMPURITY[i] * 3.4 * g} color={FCOL[i]} top={show ? pct(IMPURITY[i]) : undefined} bottom={f} />
          <Bar3 x={2.0 + i * 1.6} y0={-1.5} w={0.9} h={(Math.max(0, PERMUTATION.drop[i]) / maxPerm) * 3.0 * g} color={FCOL[i]} top={show ? `−${(PERMUTATION.drop[i] * 100).toFixed(0)} points` : undefined} bottom={f} />
        </group>
      ))}
      <Label position={[-2.6, -2.35, 0]} size={0.095} color="#475569">how much each feature lowered gini impurity, summed over the 100 trees</Label>
      <Label position={[2.7, -2.75, 0]} size={0.095} color="#475569">{`mean over ${PERM_REPEATS} shuffles on the ${HELD.length} held-out listings (accuracy ${pct(PERMUTATION.base)})`}</Label>
    </group>
  );
}
export const ImpMovie = () => <Movie3D duration={3} once camera={[0, 0, 10.6]} caption={() => 'Two ways to ask which feature matters'}><ImpScene /></Movie3D>;

/* ---------- regression forest ---------- */
const RB: Box = { x0: 0.2, y0: -1.7, w: 5.2, h: 3.5, xr: [-10, 22], yr: [0, 70] };
function RegScene() {
  const t = useSceneTime(), one = seg(t, 0.3, 1.5), nt = Math.floor(seg(t, 1.8, 3.8) * 5.99), fo = seg(t, 4.0, 5.0), nw = seg(t, 5.2, 5.8);
  const grid = Array.from({ length: 161 }, (_, i) => -10 + (i / 160) * 32);
  const line = (f: (g: number) => number, upto: number): Vec3[] => grid.filter((g) => (g + 10) / 32 <= upto).map((g) => at(RB, g, f(g), 0.04) as Vec3);
  const ptsOne = line(REG.one, one), ptsF = line(REG.mean, fo);
  return (
    <group>
      <Frame b={RB} title="days until sold" yl="days">
        <Label position={[RB.x0 + RB.w / 2, RB.y0 - 0.3, 0]} size={0.12} color="#475569">asking price over estimate (%)</Label>
      </Frame>
      {[...TRAIN].map((l) => <mesh key={l.id} position={at(RB, l.gap, l.days, 0.06)}><sphereGeometry args={[0.07, 12, 12]} /><meshStandardMaterial color="#334155" /></mesh>)}
      {HELD.map((l) => <mesh key={l.id} position={at(RB, l.gap, l.days, 0.06)}><octahedronGeometry args={[0.1]} /><meshStandardMaterial color="#94a3b8" /></mesh>)}
      {ptsOne.length > 1 && <Line points={ptsOne} color={NEG} lineWidth={2} dashed={nt > 0} dashSize={0.08} gapSize={0.05} />}
      {Array.from({ length: nt }, (_, k) => <Curve key={k} b={RB} f={(g) => REG.tree(k, g)} color={TCOL[k % TCOL.length]} width={1.2} n={160} />)}
      {ptsF.length > 1 && <Line points={ptsF} color="#0f766e" lineWidth={4} />}
      {nw > 0 && <mesh position={at(RB, NEW_REG.gap, NEW_REG_PRED.forest, 0.09)} scale={nw}><octahedronGeometry args={[0.14]} /><meshStandardMaterial color={AMB} /><Edges color={INK} /></mesh>}
      <Readout p={[-4.8, 1.2, 0]} size={0.115} lines={[
        ['grey dots = training', '#475569'], ['diamonds = held-out', '#475569'],
        ['red = one deep tree: staircase', NEG],
        ['thin = 5 of the 25 bootstrap trees', '#2563eb'],
        ['teal = their average: a smoother curve', '#0f766e'],
        ...(fo > 0.9 ? [[`held-out error (days²):`, INK], [`one tree ${REG.heldOne.toFixed(0)}, forest ${REG.heldForest.toFixed(0)}`, INK], [`new listing at ${sgn(NEW_REG.gap)}: ${NEW_REG_PRED.forest.toFixed(1)} days`, '#b45309']] as [string, string][] : []),
      ]} />
    </group>
  );
}
export const RegMovie = () => <Movie3D duration={7} once camera={[0, 0, 10.6]} caption={() => 'Regression: the forest averages the trees'}><RegScene /></Movie3D>;

/* ---------- bagging vs boosting ---------- */
const Tr = ({ p, c = '#16a34a', s = 1 }: { p: Vec3; c?: string; s?: number }) => (
  <group position={p} scale={s}>
    <mesh position={[0, -0.25, 0]}><cylinderGeometry args={[0.07, 0.07, 0.3, 8]} /><meshStandardMaterial color="#92400e" /></mesh>
    <mesh position={[0, 0.1, 0]}><coneGeometry args={[0.3, 0.7, 8]} /><meshStandardMaterial color={c} /></mesh>
  </group>
);
function CompareScene() {
  const t = useSceneTime();
  return (
    <group>
      <Label position={[-4.9, 2.2, 0]} size={0.15} color={INK} anchorX="left">Bagging (random forest): grow deep trees side by side</Label>
      {[0, 1, 2, 3].map((i) => {
        const s = ease(seg(t, 0.3 + i * 0.3, 0.8 + i * 0.3));
        return <group key={i}><Tr p={[-3.6 + i * 1.3, 1.2, 0]} s={s * 1.3} />{s > 0.9 && <Line points={[[-3.6 + i * 1.3, 0.75, 0], [0.9, 0.5, 0]]} color="#cbd5e1" lineWidth={1} />}</group>;
      })}
      {seg(t, 1.8, 2.4) > 0 && <><mesh position={[1.4, 0.5, 0]}><boxGeometry args={[1.0, 0.6, 0.1]} /><meshStandardMaterial color="#f8fafc" /><Edges color="#0f766e" /></mesh><Label position={[1.4, 0.5, 0.08]} size={0.12} color="#0f766e">vote</Label></>}
      <Label position={[2.2, 1.2, 0]} size={0.1} color="#475569" anchorX="left">independent · parallel · cuts variance</Label>
      <Label position={[-4.9, -0.6, 0]} size={0.15} color={INK} anchorX="left">Boosting: grow small trees one after another</Label>
      {[0, 1, 2, 3].map((i) => {
        const s = ease(seg(t, 2.8 + i * 0.5, 3.3 + i * 0.5));
        return (
          <group key={i}>
            <Tr p={[-3.6 + i * 1.3, -1.6, 0]} c="#7c3aed" s={s * 0.8} />
            {i > 0 && s > 0.9 && <Line points={[[-3.6 + (i - 1) * 1.3 + 0.35, -1.5, 0], [-3.6 + i * 1.3 - 0.35, -1.5, 0]]} color="#7c3aed" lineWidth={2} />}
            {s > 0.9 && <Label position={[-3.6 + i * 1.3, -2.2, 0]} size={0.085} color="#475569">{i === 0 ? 'guess' : `fixes #${i}`}</Label>}
          </group>
        );
      })}
      <Label position={[2.2, -1.6, 0]} size={0.1} color="#475569" anchorX="left">sequential · each corrects the last · cuts bias</Label>
    </group>
  );
}
export const CompareMovie = () => <Movie3D duration={6} once camera={[0, 0, 10.6]} caption={() => 'Bagging averages independent trees; boosting chains them'}><CompareScene /></Movie3D>;
