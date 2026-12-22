/**
 * Decision trees as ONE continuous story (treeStoryData.ts), like SvmStory: each lesson step plays one phase that
 * starts where the previous one ended.
 *  0 customers → 1 split → 2 customers fly onto the plot (logins, tickets) → 3 impurity (Gini, entropy)
 *  → 4 scan every threshold on both features → 5 recursive splitting: the plot is cut into boxes while the tree grows
 *  → 6 predict a new customer by walking the tree, then check validation and test.
 * Plus stand-alone movies: the depth knob, pruning (alpha), regression trees, feature importance, instability.
 */
import { Edges, Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { at, Bar3, Frame, type Box } from './ml1Plot';
import { LTRAIN, LVAL, LTEST } from './linregData';
import {
  allNodes, BEST, BEST_FEAT, BEST_SCAN, CHOSEN, CUST, DEPTH_TREES, entropy, FSHORT, gini, IMPORTANCE, leavesOf, NEW_C, NEW_PATH,
  nodeDecrease, predict, PRUNE_PICK, REG_BEST, REG_DEPTHS, REG_ROOT, ROOT, rule2, SCAN, STAB, STORY, STORY_NODES, TEST, TRAIN, VAL,
  XR, YR, type Cust, type Node, type RNode,
} from './treeStoryData';

const INK = '#0f172a', POS = '#16a34a', NEG = '#dc2626', AMBER = '#f59e0b', GREY = '#64748b';
const FILL = { 1: '#bbf7d0', 0: '#fecaca' } as Record<number, string>;
const COL = (y: number) => (y > 0 ? POS : NEG);
const WORD = (y: number) => (y > 0 ? 'renew' : 'leave');
const B_FULL: Box = { x0: -1.0, y0: -1.9, w: 5.4, h: 3.7, xr: XR, yr: YR };
const B_LEFT: Box = { x0: -4.9, y0: -1.9, w: 4.2, h: 3.7, xr: XR, yr: YR };
const boxAt = (k: number): Box => ({ ...B_FULL, x0: lerp(B_FULL.x0, B_LEFT.x0, k), w: lerp(B_FULL.w, B_LEFT.w, k) });
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const plotP = (b: Box, c: { logins: number; tickets: number }, z = 0.05): Vec3 => at(b, c.logins, c.tickets, z) as Vec3;
const f3 = (v: number) => v.toFixed(3);

/* ---------- customer cards ---------- */
const gridP = (i: number): Vec3 => [-4.2 + (i % 8) * 1.2, 1.15 - Math.floor(i / 8) * 1.25, 0];
const partIdx = (c: Cust) => CUST.filter((x) => x.part === c.part).indexOf(c);
const splitP = (c: Cust): Vec3 => {
  const k = partIdx(c);
  if (c.part === 'train') return [-4.5 + (k % 4) * 1.0, 1.25 - Math.floor(k / 4) * 1.0, 0];
  return [c.part === 'val' ? 0.6 : 2.6, 1.25 - k * 1.0, 0];
};
const asideP = (c: Cust): Vec3 => [c.part === 'val' ? -4.6 : -3.6, 1.55 - partIdx(c) * 0.5, 0];
/** held-out customers wait in two rows under the tree during the final phase */
const restP = (c: Cust): Vec3 => [1.5 + partIdx(c) * 1.0, c.part === 'val' ? -1.45 : -2.25, 0];

function Card({ p, c, dot = 0, label = true, dim = false, scale = 1 }: { p: Vec3; c: Cust; dot?: number; label?: boolean; dim?: boolean; scale?: number }) {
  const s = 0.5 * scale * (1 - dot);
  return (
    <group position={p}>
      {s > 0.01 && (
        <group scale={s}>
          <mesh position={[0, 0.25, 0]}><boxGeometry args={[0.95, 0.5, 0.4]} /><meshStandardMaterial color={FILL[c.y]} transparent opacity={dim ? 0.4 : 1} /><Edges color={COL(c.y)} /></mesh>
          <mesh position={[0, 0.72, 0]}><sphereGeometry args={[0.24, 16, 12]} /><meshStandardMaterial color="#e2e8f0" transparent opacity={dim ? 0.4 : 1} /></mesh>
        </group>
      )}
      {dot > 0 && <mesh position={[0, 0, 0.02]} scale={dot}><sphereGeometry args={[0.085, 16, 16]} /><meshStandardMaterial color={COL(c.y)} /></mesh>}
      {label && dot < 0.5 && s > 0.01 && <Label position={[0, -0.2, 0.05]} size={0.085} color={INK}>{`${c.logins} lg · ${c.tickets} tk`}</Label>}
    </group>
  );
}
const Ring = ({ p, color = INK, r = 0.15 }: { p: Vec3; color?: string; r?: number }) => (
  <mesh position={[p[0], p[1], 0.07]}><torusGeometry args={[r, 0.02, 8, 32]} /><meshBasicMaterial color={color} /></mesh>
);
const Readout = ({ lines, p = [-4.7, 1.7, 0], gap = 0.3 }: { lines: [string, string][]; p?: Vec3; gap?: number }) => (
  <group position={p}>{lines.map(([txt, c], i) => <Label key={i} position={[0, -i * gap, 0]} size={0.12} color={c} anchorX="left">{txt}</Label>)}</group>
);

/* ---------- the plot: axes, dots ---------- */
function PlotAxes({ b, note = true }: { b: Box; note?: boolean }) {
  return (
    <Frame b={b}>
      <Label position={[b.x0 + 0.05, b.y0 + b.h + 0.2, 0]} size={0.12} color="#475569" anchorX="left">tickets ↑</Label>
      {note && <Label position={[b.x0 + b.w, b.y0 + b.h + 0.2, 0]} size={0.11} color={GREY} anchorX="right">green renewed · red left</Label>}
      <Label position={[b.x0 + b.w / 2, b.y0 - 0.62, 0]} size={0.12} color="#475569">logins per week →</Label>
      {[0, 5, 10].map((v) => <Label key={`x${v}`} position={[at(b, v, 0)[0], b.y0 - 0.34, 0]} size={0.1} color={GREY}>{String(v)}</Label>)}
      {[0, 4, 8].map((v) => <Label key={`y${v}`} position={[b.x0 - 0.1, at(b, 0, v)[1], 0]} size={0.1} color={GREY} anchorX="right">{String(v)}</Label>)}
    </Frame>
  );
}
function Pts({ b, ls, held = false, wrong }: { b: Box; ls: Cust[]; held?: boolean; wrong?: (c: Cust) => boolean }) {
  return (
    <>
      {ls.map((c) => (
        <group key={c.id}>
          <mesh position={plotP(b, c)}>{held ? <octahedronGeometry args={[0.11]} /> : <sphereGeometry args={[0.085, 14, 14]} />}<meshStandardMaterial color={COL(c.y)} /></mesh>
          {wrong && wrong(c) && <Ring p={plotP(b, c)} color={NEG} r={0.2} />}
        </group>
      ))}
    </>
  );
}

/* ---------- the tree cuts the plot into boxes ---------- */
function Regions({ b, tree, stop, shown, op = 0.55, hi }: { b: Box; tree: Node; stop?: Set<number>; shown?: Set<number>; op?: number; hi?: Node }) {
  const nodes = allNodes(tree, stop).filter((n) => !shown || shown.has(n.id));
  const expanded = (n: Node) => !!(n.left && n.right && !(stop && stop.has(n.id)) && (!shown || shown.has(n.left.id)));
  return (
    <group>
      {nodes.filter((n) => !expanded(n)).map((n) => {
        const a = at(b, n.box.x0, n.box.y0, -0.005), c = at(b, n.box.x1, n.box.y1, -0.005);
        return (
          <group key={`r${n.id}`}>
            <mesh position={[(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, -0.005]}><planeGeometry args={[c[0] - a[0], c[1] - a[1]]} /><meshBasicMaterial color={FILL[n.pred]} transparent opacity={op} /></mesh>
            {hi && hi.id === n.id && <Line points={[[a[0], a[1], 0.03], [c[0], a[1], 0.03], [c[0], c[1], 0.03], [a[0], c[1], 0.03], [a[0], a[1], 0.03]]} color={AMBER} lineWidth={3.5} />}
          </group>
        );
      })}
      {nodes.filter(expanded).map((n) => {
        const pts: [Vec3, Vec3] = n.feat === 0
          ? [at(b, n.th!, n.box.y0, 0.03) as Vec3, at(b, n.th!, n.box.y1, 0.03) as Vec3]
          : [at(b, n.box.x0, n.th!, 0.03) as Vec3, at(b, n.box.x1, n.th!, 0.03) as Vec3];
        return <Line key={`l${n.id}`} points={pts} color={INK} lineWidth={2.2} />;
      })}
    </group>
  );
}

/* ---------- the tree diagram ---------- */
type Area = { x0: number; w: number; top: number; dy: number };
function layoutOf(tree: Node, stop?: Set<number>) {
  const pos = new Map<number, { u: number; d: number }>();
  const total = leavesOf(tree, stop).length;
  let k = 0;
  const rec = (n: Node): number => {
    if (n.left && n.right && !(stop && stop.has(n.id))) { const u = (rec(n.left) + rec(n.right)) / 2; pos.set(n.id, { u, d: n.depth }); return u; }
    const u = total > 1 ? k++ / (total - 1) : 0.5;
    pos.set(n.id, { u, d: n.depth });
    return u;
  };
  rec(tree);
  return pos;
}
function TreeDiagram({ tree, stop, a, shown, hi, textOf, fillOf }: { tree: Node; stop?: Set<number>; a: Area; shown?: Set<number>; hi?: Set<number>; textOf?: (n: Node) => string; fillOf?: (n: Node) => string }) {
  const pos = layoutOf(tree, stop), nodes = allNodes(tree, stop).filter((n) => !shown || shown.has(n.id));
  const xy = (n: Node): [number, number] => { const p = pos.get(n.id)!; return [a.x0 + a.w * (0.07 + 0.86 * p.u), a.top - p.d * a.dy]; };
  const isInner = (n: Node) => !!(n.left && n.right && !(stop && stop.has(n.id)) && (!shown || shown.has(n.left.id)));
  return (
    <group>
      {nodes.filter((n) => n.id !== tree.id).map((n) => {
        const par = nodes.find((m) => m.left === n || m.right === n)!, [px, py] = xy(par), [cx, cy] = xy(n), on = hi && hi.has(n.id) && hi.has(par.id);
        return <Line key={`e${n.id}`} points={[[px, py - 0.14, -0.01], [cx, cy + 0.17, -0.01]]} color={on ? AMBER : '#94a3b8'} lineWidth={on ? 3 : 1.4} />;
      })}
      {nodes.map((n) => {
        const [x, y] = xy(n), inner = isInner(n) || (!!n.left && !(stop && stop.has(n.id)) && !shown), on = !!(hi && hi.has(n.id));
        const edge = on ? AMBER : '#334155';
        if (inner || (n.left && n.right && !(stop && stop.has(n.id)) && isInner(n))) {
          return (
            <group key={n.id} position={[x, y, 0]}>
              <mesh><boxGeometry args={[0.8, 0.28, 0.05]} /><meshStandardMaterial color={fillOf ? fillOf(n) : '#f8fafc'} /><Edges color={edge} lineWidth={on ? 2 : 1} /></mesh>
              <Label position={[0, 0, 0.05]} size={0.085} color={INK}>{textOf ? textOf(n) : rule2(n)}</Label>
            </group>
          );
        }
        return (
          <group key={n.id} position={[x, y, 0]}>
            <mesh><boxGeometry args={[0.56, 0.4, 0.05]} /><meshStandardMaterial color={FILL[n.pred]} /><Edges color={on ? AMBER : COL(n.pred)} /></mesh>
            <Label position={[0, 0.07, 0.05]} size={0.085} color={INK}>{WORD(n.pred)}</Label>
            <Label position={[0, -0.09, 0.05]} size={0.075} color="#334155">{`${n.c[0]}|${n.c[1]}`}</Label>
          </group>
        );
      })}
    </group>
  );
}
const AREA_R: Area = { x0: 0.4, w: 4.5, top: 1.7, dy: 0.78 };

/* ---------- the story ---------- */
const CAPS = ['24 customers: did each renew?', 'Split before training', 'Customers become points', 'How mixed is a group?', 'Try every threshold on both features', 'Split again and again: boxes and a tree', 'Predict a new customer, then check'];
const DUR = [2.4, 2.8, 2.8, 4.6, 10.8, 9.0, 8.0];
const FEATN = ['logins', 'tickets'] as const;

function ImpurityBars({ t }: { t: number }) {
  const rows: { c: [number, number]; name: string; hot?: boolean }[] = [
    { c: [16, 0], name: 'a pure group' },
    { c: ROOT.c, name: 'our root: all 16 training customers', hot: true },
    { c: [8, 8], name: 'a 50 / 50 group' },
  ];
  return (
    <group>
      {rows.map((r, i) => {
        const u = ease(seg(t, 0.8 + i * 0.7, 1.6 + i * 0.7)), n = r.c[0] + r.c[1], y = 1.5 - i * 1.0, W = 3.2;
        return (
          <group key={i} position={[-4.7, y, 0]} scale={[1, u, 1]}>
            <Label position={[0, 0.34, 0]} size={0.115} color={r.hot ? INK : GREY} anchorX="left">{r.name}</Label>
            <mesh position={[(W * (r.c[0] / n)) / 2, 0, 0]}><boxGeometry args={[Math.max(0.001, W * (r.c[0] / n)), 0.2, 0.1]} /><meshStandardMaterial color={NEG} /></mesh>
            <mesh position={[W * (r.c[0] / n) + (W * (r.c[1] / n)) / 2, 0, 0]}><boxGeometry args={[Math.max(0.001, W * (r.c[1] / n)), 0.2, 0.1]} /><meshStandardMaterial color={POS} /></mesh>
            <Label position={[0, -0.28, 0]} size={0.105} color={r.hot ? INK : GREY} anchorX="left">{`${r.c[0]} leave · ${r.c[1]} renew  →  Gini ${f3(gini(r.c))} · entropy ${f3(entropy(r.c))}`}</Label>
          </group>
        );
      })}
      {t > 3.0 && <Label position={[-4.7, -1.75, 0]} size={0.115} color={INK} anchorX="left">Gini = 1 − p² − (1 − p)²,  p = share who renew</Label>}
      {t > 3.4 && <Label position={[-4.7, -2.05, 0]} size={0.115} color={INK} anchorX="left">entropy = −p·log₂p − (1 − p)·log₂(1 − p)</Label>}
    </group>
  );
}

function Scan({ t, b }: { t: number; b: Box }) {
  /* feature 0 sweep, then feature 1 sweep, then the winner */
  const n0 = SCAN[0].length, n1 = SCAN[1].length;
  const s0 = seg(t, 0.6, 0.6 + n0 * 0.36), s1 = seg(t, 5.9, 5.9 + n1 * 0.42), fin = ease(seg(t, 9.0, 9.8));
  const f: 0 | 1 = t < 5.7 ? 0 : 1;
  const k = f === 0 ? Math.min(n0 - 1, Math.floor(s0 * n0)) : Math.min(n1 - 1, Math.floor(s1 * n1));
  const cand = SCAN[f][k], started = t > 0.6, done = t >= 9.0;
  const chartBox: Box = { x0: -4.6, y0: -2.2, w: 3.2, h: 1.25, xr: f === 0 ? XR : YR, yr: [0.3, 0.5] };
  const upto = f === 0 ? k : k, curve = SCAN[f].slice(0, upto + 1);
  const line = (feat: 0 | 1, th: number): [Vec3, Vec3] => feat === 0 ? [at(b, th, YR[0], 0.04) as Vec3, at(b, th, YR[1], 0.04) as Vec3] : [at(b, XR[0], th, 0.04) as Vec3, at(b, XR[1], th, 0.04) as Vec3];
  return (
    <group>
      {started && !done && <Line points={line(f, cand.th)} color="#7c3aed" lineWidth={3} />}
      {done && <Line points={line(BEST_FEAT, BEST.th)} color={POS} lineWidth={4.5} />}
      {started && !done && <Readout lines={[
        [`feature: ${FEATN[f]}   threshold ≤ ${cand.th}`, '#7c3aed'],
        [`left: ${cand.nl} customers (${cand.cl[0]} leave | ${cand.cl[1]} renew)`, INK],
        [`right: ${cand.nr} customers (${cand.cr[0]} leave | ${cand.cr[1]} renew)`, INK],
        [`weighted Gini = ${f3(cand.wGini)}   (root ${f3(ROOT.gini)})`, '#7c3aed'],
        [`information gain = ${f3(cand.gainGini)}`, INK],
      ]} />}
      {done && <Readout lines={[
        [`best on logins:  ≤ ${BEST_SCAN[0].th}  → ${f3(BEST_SCAN[0].wGini)}`, INK],
        [`best on tickets: ≤ ${BEST_SCAN[1].th}  → ${f3(BEST_SCAN[1].wGini)}`, INK],
        [`winner: ${FEATN[BEST_FEAT]} ≤ ${BEST.th}`, POS],
        [`Gini ${f3(ROOT.gini)} → ${f3(BEST.wGini)},  gain ${f3(BEST.gainGini)}`, POS],
        [`left ${BEST.nl}: ${BEST.cl[0]}|${BEST.cl[1]}    right ${BEST.nr}: ${BEST.cr[0]}|${BEST.cr[1]}`, INK],
      ]} />}
      {started && (
        <group>
          <Frame b={chartBox}>
            <Label position={[chartBox.x0 + chartBox.w / 2, chartBox.y0 + chartBox.h + 0.18, 0]} size={0.105} color="#334155">{`weighted Gini per ${FEATN[f]} threshold (lower is better)`}</Label>
          </Frame>
          {curve.map((c, i) => (
            <mesh key={i} position={at(chartBox, c.th, c.wGini, 0.05)}><sphereGeometry args={[0.055, 10, 10]} /><meshStandardMaterial color={i === upto && !done ? '#7c3aed' : GREY} /></mesh>
          ))}
          {done && <mesh position={at(boxAtChart(chartBox, BEST_FEAT), BEST.th, BEST.wGini, 0.06)} scale={fin}><sphereGeometry args={[0.1, 12, 12]} /><meshStandardMaterial color={POS} /></mesh>}
        </group>
      )}
    </group>
  );
}
const boxAtChart = (cb: Box, f: 0 | 1): Box => ({ ...cb, xr: f === 0 ? XR : YR });

function Story({ phase }: { phase: number }) {
  const t = useSceneTime(), u = ease(seg(t, 0.3, 2.3));
  const plotIn = phase === 2 ? ease(seg(t, 0.2, 1.0)) : phase > 2 ? 1 : 0;
  const k5 = phase === 5 ? ease(seg(t, 0, 1.0)) : phase >= 6 ? 1 : 0;
  const b = boxAt(k5);
  const asideScale = phase === 2 ? 0.8 : phase === 3 ? 0.8 * (1 - ease(seg(t, 0.1, 0.9))) : 0;

  /* phase 5: reveal splits one by one (nodes come in sibling pairs, breadth first) */
  const nSplit = STORY_NODES.filter((n) => n.left).length;
  const j = phase === 5 ? Math.min(nSplit, 1 + Math.floor(seg(t, 1.3, 8.4) * (nSplit - 1 + 0.99))) : nSplit;
  const shown = new Set(STORY_NODES.slice(0, 2 * j + 1).map((n) => n.id));
  const cur = STORY_NODES[j - 1];

  /* phase 6 */
  const swap = phase === 6 ? seg(t, 0.2, 0.7) : 1;
  const useFull = phase === 5 || (phase === 6 && swap < 1);
  const tree = useFull ? STORY : CHOSEN.tree;
  const pathN = phase === 6 ? Math.min(NEW_PATH.length, Math.floor(seg(t, 2.1, 4.0) * (NEW_PATH.length + 0.99))) : 0;
  const hiIds = new Set(NEW_PATH.slice(0, pathN).map((n) => n.id));
  const newIn = phase === 6 ? ease(seg(t, 1.0, 1.8)) : 0;
  const held = phase === 6 ? ease(seg(t, 4.6, 6.0)) : 0, marks = phase === 6 ? seg(t, 6.0, 6.8) : 0;
  const leaf = NEW_PATH[NEW_PATH.length - 1];

  return (
    <group>
      {phase >= 2 && (
        <group scale={[1, plotIn, 1]} position={[0, (1 - plotIn) * -1.9, 0]}><PlotAxes b={b} /></group>
      )}
      {CUST.map((c, i) => {
        const isTrain = c.part === 'train';
        let p: Vec3 = gridP(i), dot = 0, dim = false, label = true, sc = 1;
        if (phase === 1) p = mix(gridP(i), splitP(c), u);
        if (phase >= 2) {
          if (isTrain) { const v = phase === 2 ? u : 1; p = mix(splitP(c), plotP(b, c), v); dot = v; label = v < 0.5; }
          else if (phase <= 3) { p = phase === 2 ? mix(splitP(c), asideP(c), u) : asideP(c); dim = true; label = false; sc = asideScale; }
          else if (phase <= 5) { sc = 0; p = asideP(c); }
          else {
            p = mix(restP(c), plotP(b, c), ease(held)); dot = ease(held); sc = 0.7; label = held < 0.1;
            if (newIn > 0 && held === 0) dim = false;
          }
        }
        if (phase >= 3 && isTrain) { p = plotP(b, c); dot = 1; }
        if (sc <= 0 && dot <= 0) return null;
        return <Card key={c.id} p={p} c={c} dot={dot} dim={dim} label={label} scale={sc} />;
      })}
      {phase === 1 && u > 0.6 && <>
        <Label position={[-3.0, 1.95, 0]} size={0.14} color={INK}>{`training: ${TRAIN.length} customers`}</Label>
        <Label position={[0.6, 1.95, 0]} size={0.14} color="#b45309">{`validation: ${VAL.length}`}</Label>
        <Label position={[2.6, 1.95, 0]} size={0.14} color="#15803d">{`test: ${TEST.length}`}</Label>
      </>}
      {phase >= 2 && phase <= 3 && asideScale > 0.05 && <Label position={[-4.1, 1.95, 0]} size={0.12} color={GREY}>held out (not trained on)</Label>}
      {phase === 2 && u > 0.5 && <Label position={[-2.3, -2.62, 0]} size={0.12} color={INK}>each customer becomes a point: x = logins per week, y = open tickets</Label>}

      {phase === 3 && <ImpurityBars t={t} />}
      {phase === 4 && <Scan t={t} b={b} />}
      {phase >= 4 && phase !== 4 && <Regions b={b} tree={tree} shown={phase === 5 ? shown : undefined} hi={phase === 5 ? cur : undefined} />}
      {phase === 4 && t >= 9.0 && <Regions b={b} tree={STORY} shown={new Set([0, 1, 2])} op={0.4 * ease(seg(t, 9.0, 9.8))} />}

      {phase === 5 && (
        <>
          <TreeDiagram tree={STORY} a={AREA_R} shown={shown} hi={new Set(cur ? [cur.id] : [])} />
          <Label position={[AREA_R.x0 + AREA_R.w / 2, 2.15, 0]} size={0.12} color={INK}>{`tree: ${2 * j + 1} nodes   (left branch = yes)`}</Label>
          {cur && <Readout p={[0.3, -1.75, 0]} gap={0.26} lines={[
            [`splitting the ${cur.n} customers (${cur.c[0]}|${cur.c[1]}): ${rule2(cur)}`, INK],
            [`Gini ${f3(cur.gini)} → ${f3((cur.left!.n * cur.left!.gini + cur.right!.n * cur.right!.gini) / cur.n)}`, '#7c3aed'],
            [`children: ${cur.left!.n} + ${cur.right!.n} customers`, GREY],
          ]} />}
        </>
      )}
      {phase === 6 && (
        <>
          <TreeDiagram tree={tree} stop={undefined} a={useFull ? AREA_R : { ...AREA_R, dy: 0.78 }} hi={hiIds} />
          {!useFull && <Label position={[AREA_R.x0 + AREA_R.w / 2, 2.15, 0]} size={0.12} color={INK}>{`kept: depth ${CHOSEN.depth} (best on validation)`}</Label>}
          {newIn > 0 && (
            <mesh position={plotP(b, NEW_C, 0.08)} scale={newIn}><octahedronGeometry args={[0.16]} /><meshStandardMaterial color={AMBER} /></mesh>
          )}
          {pathN >= NEW_PATH.length && <Regions b={b} tree={CHOSEN.tree} op={0} hi={leaf} />}
          {newIn > 0.5 && <Readout p={[0.3, -0.2, 0]} gap={0.27} lines={[
            [`new customer: ${NEW_C.logins} logins, ${NEW_C.tickets} tickets`, INK],
            ...(pathN > 0 ? [[NEW_PATH.slice(0, pathN).map((n) => (n.left ? `${rule2(n)}?` : '')).filter(Boolean).join('  →  ') + (pathN >= NEW_PATH.length ? `  →  ${WORD(leaf.pred)}` : ''), AMBER]] as [string, string][] : []),
            ...(pathN >= NEW_PATH.length ? [[`leaf holds ${leaf.c[0]} leave | ${leaf.c[1]} renew → predict ${WORD(leaf.pred)}`, leaf.pred ? POS : NEG]] as [string, string][] : []),
          ]} />}
          {held > 0 && <Label position={[1.2, -1.05, 0]} size={0.1} color="#b45309" anchorX="right">validation</Label>}
          {held > 0 && <Label position={[1.2, -1.85, 0]} size={0.1} color="#15803d" anchorX="right">test</Label>}
          {marks > 0 && <>
            {[...VAL, ...TEST].map((c) => { const ok = predict(CHOSEN.tree, c) === c.y; return <Ring key={c.id} p={plotP(b, c)} color={ok ? POS : NEG} r={0.2 * marks} />; })}
            <Label position={[0.3, -0.95, 0]} size={0.12} color={INK} anchorX="left">{`validation ${Math.round(CHOSEN.val * VAL.length)}/${VAL.length} · test ${Math.round(CHOSEN.test * TEST.length)}/${TEST.length} correct`}</Label>
          </>}
        </>
      )}
    </group>
  );
}

export function TreeStoryMovie({ phase }: { phase: number }) {
  return <Movie3D key={phase} duration={DUR[phase]} once camera={[0, 0, 10.6]} caption={() => CAPS[phase]}><Story phase={phase} /></Movie3D>;
}

/* ---------- the depth knob ---------- */
function DepthScene({ i }: { i: number }) {
  const t = useSceneTime(), d = DEPTH_TREES[i], show = ease(seg(t, 0.2, 1.0));
  const b = B_LEFT, wrong = (c: Cust) => predict(d.tree, c) !== c.y;
  return (
    <group>
      <PlotAxes b={b} note={false} />
      <Regions b={b} tree={d.tree} op={0.5 * show} />
      <Pts b={b} ls={TRAIN} />
      <Pts b={b} ls={[...VAL, ...TEST]} held wrong={wrong} />
      <Label position={[b.x0 + b.w, b.y0 + b.h + 0.2, 0]} size={0.1} color={GREY} anchorX="right">dots = training · diamonds = held out · red ring = wrong</Label>
      <Label position={[2.5, 1.7, 0]} size={0.14} color={INK}>{`depth ${d.label}: ${d.leaves} leaves (boxes)`}</Label>
      <Bar3 x={1.0} y0={-1.6} h={d.train * 2.6 * show} color="#3b82f6" top={`${Math.round(d.train * 100)}%`} bottom="train" />
      <Bar3 x={2.5} y0={-1.6} h={d.val * 2.6 * show} color={AMBER} top={`${Math.round(d.val * 100)}%`} bottom="validation" />
      <Bar3 x={4.0} y0={-1.6} h={d.test * 2.6 * show} color="#22c55e" top={`${Math.round(d.test * 100)}%`} bottom="test" />
    </group>
  );
}
export function DepthMovie() {
  const [i, setI] = useState(1);
  return (
    <Movie3D key={i} duration={1.6} once camera={[0, 0, 10.6]} caption={() => `max depth ${DEPTH_TREES[i].label}`}
      controls={<div className="lsn-pills" role="group" aria-label="Maximum depth">{DEPTH_TREES.map((d, k) => <button key={d.label} type="button" aria-pressed={i === k} onClick={() => setI(k)}>{`depth ${d.label}`}</button>)}</div>}>
      <DepthScene i={i} />
    </Movie3D>
  );
}

/* ---------- pruning ---------- */
function PruneScene({ i }: { i: number }) {
  const t = useSceneTime(), p = PRUNE_PICK[i], show = ease(seg(t, 0.2, 1.0));
  const b = B_LEFT, tr = DEPTH_TREES[3].tree;
  const wrong = (c: Cust) => predict(tr, c, p.stop) !== c.y;
  const stopTop = new Set([...p.stop]);
  return (
    <group>
      <PlotAxes b={b} note={false} />
      <Regions b={b} tree={tr} stop={p.stop} op={0.5 * show} />
      <Pts b={b} ls={TRAIN} />
      <Pts b={b} ls={[...VAL, ...TEST]} held wrong={wrong} />
      <TreeDiagram tree={tr} stop={stopTop} a={{ x0: 0.4, w: 4.5, top: 1.55, dy: 0.7 }} />
      <Label position={[2.65, 2.05, 0]} size={0.12} color={INK}>{`α = ${p.alpha.toFixed(4)}: ${p.leaves} leaves`}</Label>
      <Readout p={[0.4, -1.65, 0]} gap={0.27} lines={[
        [`training accuracy ${Math.round(p.train * 100)}%`, '#1d4ed8'],
        [`validation ${Math.round(p.val * 100)}%  ·  test ${Math.round(p.test * 100)}%`, '#b45309'],
      ]} />
    </group>
  );
}
export function PruneMovie() {
  const [i, setI] = useState(PRUNE_PICK.length - 2);
  return (
    <Movie3D key={i} duration={1.6} once camera={[0, 0, 10.6]} caption={() => 'Cost-complexity pruning: larger α cuts more branches'}
      controls={<div className="lsn-pills" role="group" aria-label="Pruning strength">{PRUNE_PICK.map((p, k) => <button key={k} type="button" aria-pressed={i === k} onClick={() => setI(k)}>{`α = ${p.alpha.toFixed(3)}`}</button>)}</div>}>
      <PruneScene i={i} />
    </Movie3D>
  );
}

/* ---------- regression trees ---------- */
const RB: Box = { x0: -1.0, y0: -1.9, w: 5.4, h: 3.7, xr: [40, 190], yr: [30, 120] };
const regStep = (t: RNode) => {
  const ls: RNode[] = [], rec = (n: RNode) => { if (n.l && n.r) { rec(n.l); rec(n.r); } else ls.push(n); };
  rec(t); return ls;
};
function RegScene({ i }: { i: number }) {
  const t = useSceneTime(), d = REG_DEPTHS[i], show = ease(seg(t, 0.3, 1.5));
  const ls = regStep(d.tree);
  const pts: Vec3[] = [];
  ls.forEach((l, k) => { pts.push(at(RB, l.lo, l.mean, 0.04) as Vec3, at(RB, l.hi, l.mean, 0.04) as Vec3); if (k + 1 < ls.length) pts.push(at(RB, l.hi, ls[k + 1].mean, 0.04) as Vec3); });
  return (
    <group>
      <Frame b={RB}>
        <Label position={[RB.x0 + RB.w / 2, RB.y0 - 0.38, 0]} size={0.12} color="#475569">size (m²)</Label>
        <Label position={[RB.x0 + 0.05, RB.y0 + RB.h + 0.2, 0]} size={0.12} color="#475569" anchorX="left">price (₹ lakh) ↑</Label>
      </Frame>
      {ls.slice(1).map((l) => <Line key={l.lo} points={[at(RB, l.lo, RB.yr[0], 0.02) as Vec3, at(RB, l.lo, RB.yr[1], 0.02) as Vec3]} color="#cbd5e1" lineWidth={1.2} dashed dashSize={0.1} gapSize={0.07} />)}
      {show > 0 && <Line points={pts} color="#7c3aed" lineWidth={3.2} />}
      {LTRAIN.map((h) => <mesh key={h.id} position={at(RB, h.size, h.price, 0.05)}><sphereGeometry args={[0.075, 12, 12]} /><meshStandardMaterial color="#1d4ed8" /></mesh>)}
      {[...LVAL, ...LTEST].map((h) => <mesh key={h.id} position={at(RB, h.size, h.price, 0.05)}><octahedronGeometry args={[0.1]} /><meshStandardMaterial color={AMBER} /></mesh>)}
      {ls.map((l) => <Label key={`m${l.lo}`} position={[at(RB, (l.lo + l.hi) / 2, l.mean)[0], at(RB, 0, l.mean)[1] + 0.2, 0.06]} size={0.09} color="#6d28d9">{l.mean.toFixed(0)}</Label>)}
      <Readout p={[-4.7, 1.75, 0]} gap={0.29} lines={[
        [`root: ${REG_ROOT.n} houses, mean ${REG_ROOT.mean.toFixed(1)}, variance ${REG_ROOT.mse.toFixed(1)}`, INK],
        [`best split: size ≤ ${REG_BEST.th}`, '#7c3aed'],
        [`weighted variance ${REG_BEST.w.toFixed(1)}  (drop ${(REG_ROOT.mse - REG_BEST.w).toFixed(1)})`, '#7c3aed'],
        [`depth ${d.label}: ${d.leaves.length} leaves = ${d.leaves.length} averages`, INK],
        [`MSE  train ${d.train.toFixed(1)}`, '#1d4ed8'],
        [`MSE  validation ${d.val.toFixed(1)}`, '#b45309'],
        [`MSE  test ${d.test.toFixed(1)}`, '#15803d'],
      ]} />
      <Label position={[1.7, -2.62, 0]} size={0.1} color={GREY}>blue = training houses · amber = held-out · purple = leaf means</Label>
    </group>
  );
}
export function RegressionMovie() {
  const [i, setI] = useState(1);
  return (
    <Movie3D key={i} duration={2.0} once camera={[0, 0, 10.6]} caption={() => 'A regression tree is a staircase of averages'}
      controls={<div className="lsn-pills" role="group" aria-label="Regression tree depth">{REG_DEPTHS.map((d, k) => <button key={d.label} type="button" aria-pressed={i === k} onClick={() => setI(k)}>{`depth ${d.label}`}</button>)}</div>}>
      <RegScene i={i} />
    </Movie3D>
  );
}

/* ---------- feature importance ---------- */
const FEAT_COL = ['#bfdbfe', '#fed7aa'], FEAT_BAR = ['#3b82f6', '#f97316'];
function ImportanceScene() {
  const t = useSceneTime(), tree = DEPTH_TREES[3].tree, nodes = allNodes(tree), inner = nodes.filter((n) => n.left);
  const total = IMPORTANCE.raw[0] + IMPORTANCE.raw[1];
  const m = Math.min(inner.length, Math.floor(seg(t, 0.5, 0.5 + inner.length * 0.7) * (inner.length + 0.99)));
  const done = inner.slice(0, m), acc = [0, 1].map((f) => done.filter((n) => n.feat === f).reduce((s, n) => s + nodeDecrease(n), 0) / total);
  const shown = new Set(nodes.filter((n) => !n.left || done.some((d) => d.id === n.id) || done.some((d) => d.left === n || d.right === n)).map((n) => n.id));
  const innerShown = new Set<number>();
  inner.forEach((n) => { if (done.includes(n)) innerShown.add(n.id); });
  return (
    <group>
      <TreeDiagram tree={tree} a={{ x0: 0.0, w: 4.9, top: 1.7, dy: 0.76 }} fillOf={(n) => FEAT_COL[n.feat!]} textOf={(n) => `${FSHORT[n.feat!]} ${nodeDecrease(n).toFixed(3)}`} hi={innerShown} />
      <Label position={[2.45, 2.15, 0]} size={0.115} color={INK}>each split: size-weighted impurity drop</Label>
      {[0, 1].map((f) => <Bar3 key={f} x={-3.4 + f * 1.7} y0={-1.5} h={acc[f] * 3.0} color={FEAT_BAR[f]} top={`${Math.round(acc[f] * 100)}%`} bottom={FSHORT[f]} />)}
      <Label position={[-2.55, 2.05, 0]} size={0.125} color={INK}>{`share of total impurity decrease`}</Label>
      <Label position={[-2.55, 1.75, 0]} size={0.1} color={GREY}>{`${shown.size} nodes shown`}</Label>
    </group>
  );
}
export const ImportanceMovie = () => <Movie3D duration={8.4} once camera={[0, 0, 10.6]} caption={() => 'Feature importance: add up each feature’s impurity drops'}><ImportanceScene /></Movie3D>;

/* ---------- instability: remove one customer ---------- */
const BL: Box = { x0: -4.9, y0: -1.7, w: 4.1, h: 3.4, xr: XR, yr: YR }, BR: Box = { x0: 0.8, y0: -1.7, w: 4.1, h: 3.4, xr: XR, yr: YR };
function StabScene() {
  const t = useSceneTime(), show = ease(seg(t, 0.4, 1.4)), gone = ease(seg(t, 2.0, 3.0));
  const rest = TRAIN.filter((c) => c.id !== STAB.removed.id);
  const r1 = STAB.base, r2 = STAB.other;
  return (
    <group>
      <Frame b={BL} />
      <Frame b={BR} />
      <Regions b={BL} tree={r1} op={0.5 * show} />
      <Regions b={BR} tree={r2} op={0.5 * show * gone} />
      <Pts b={BL} ls={TRAIN} />
      <Pts b={BR} ls={rest} />
      <mesh position={plotP(BR, STAB.removed)} scale={1 - gone}><sphereGeometry args={[0.085, 14, 14]} /><meshStandardMaterial color={COL(STAB.removed.y)} /></mesh>
      <Ring p={plotP(BL, STAB.removed)} color={AMBER} r={0.22} />
      <Label position={[BL.x0 + BL.w / 2, 2.1, 0]} size={0.125} color={INK}>{`all ${TRAIN.length} customers`}</Label>
      <Label position={[BR.x0 + BR.w / 2, 2.1, 0]} size={0.125} color={INK}>{`without one customer (${STAB.removed.logins} lg, ${STAB.removed.tickets} tk)`}</Label>
      <Label position={[BL.x0 + BL.w / 2, -2.25, 0]} size={0.12} color={INK}>{`first question: ${rule2(r1)}`}</Label>
      {gone > 0.8 && <Label position={[BR.x0 + BR.w / 2, -2.25, 0]} size={0.12} color={NEG}>{`first question: ${rule2(r2)}`}</Label>}
    </group>
  );
}
export const StabilityMovie = () => <Movie3D duration={4.2} once camera={[0, 0, 10.6]} caption={() => 'Remove one customer and the tree can change completely'}><StabScene /></Movie3D>;
