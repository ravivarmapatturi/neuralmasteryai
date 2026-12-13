/**
 * Decision tree on the house listings (treeHouses.ts): the tree growing node by node, the Gini sweep that picks a split,
 * the axis-aligned regions it carves, and train/validation/test accuracy by depth. Numbers come from code.
 */
import { Edges, Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, lerp, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard, ISO } from '../iso';
import { Dots, Frame, Pills, type Box } from './ml1Plot';
import { TRAIN, VAL, TEST } from './logisticHouses';
import { BEST_ROOT, DEPTHS, FEAT_NAME, nodes, ROOT_CANDS, TREES, unit, type Node } from './treeHouses';

const FAST = ISO.green, SLOW = ISO.rose;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const fmt = (f: 'gap' | 'size', v: number) => `${f === 'gap' ? v.toFixed(2) : Math.round(v)}${unit(f)}`;

/* ---------- the tree itself ---------- */
function layout(n: Node, x0: number, x1: number, out: Map<string, Vec3>) {
  out.set(n.id, [(x0 + x1) / 2, 1.7 - n.depth * 1.4, 0]);
  if (n.left) { const m = (x0 + x1) / 2; layout(n.left, x0, m, out); layout(n.right!, m, x1, out); }
  return out;
}
function NodeBox({ n, pos, a }: { n: Node; pos: Vec3; a: number }) {
  const leaf = !n.split;
  const tone = leaf ? (n.pred ? FAST : SLOW) : ISO.slate;
  return (
    <group position={pos} scale={a}>
      <RoundedBox args={[leaf ? 2.0 : 2.4, 0.7, 0.3]} radius={0.08}><meshStandardMaterial color={tone.fill} roughness={0.7} /><Edges color={tone.edge} /></RoundedBox>
      <Label position={[0, 0.1, 0.2]} size={0.13} color="#0f172a">{leaf ? (n.pred ? 'sold fast' : 'slow') : `${FEAT_NAME[n.split!.f]} ≤ ${fmt(n.split!.f, n.split!.th)}?`}</Label>
      <Label position={[0, -0.14, 0.2]} size={0.105} color="#475569">{`${n.fast} fast · ${n.slow} slow · Gini ${n.gini.toFixed(2)}`}</Label>
    </group>
  );
}
function TreeScene({ depth }: { depth: number }) {
  const t = useSceneTime();
  const tree = TREES.find((x) => x.d === depth)!.tree;
  const pos = layout(tree, -5, 5, new Map());
  const ns = nodes(tree);
  const appear = (n: Node) => ease(seg(t, n.depth * 0.8, n.depth * 0.8 + 0.6));
  return (
    <group>
      {ns.filter((n) => n.split).map((n) => ([['L', n.left!, 'yes'], ['R', n.right!, 'no']] as const).map(([k, c, word]) => {
        const a = appear(c), p = pos.get(n.id)!, q = pos.get(c.id)!;
        return a > 0 && (
          <group key={n.id + k}>
            <Line points={[[p[0], p[1] - 0.35, 0], [lerp(p[0], q[0], a), lerp(p[1] - 0.35, q[1] + 0.35, a), 0]]} color="#94a3b8" lineWidth={1.6} />
            <Label position={[(p[0] + q[0]) / 2 + (k === 'L' ? -0.2 : 0.2), (p[1] + q[1]) / 2, 0.1]} size={0.11} color={k === 'L' ? FAST.edge : SLOW.edge}>{word}</Label>
          </group>
        );
      }))}
      {ns.map((n) => appear(n) > 0 && <NodeBox key={n.id} n={n} pos={pos.get(n.id)!} a={appear(n)} />)}
    </group>
  );
}

/* ---------- the Gini sweep at the root ---------- */
const A: Box = { x0: -4.6, y0: 0.2, w: 6.2, h: 1.6, xr: [-10, 10], yr: [-0.3, 1.3] };
const GB: Box = { x0: -4.6, y0: -2.1, w: 6.2, h: 1.6, xr: [-10, 10], yr: [0.2, 0.5] };
function SweepScene() {
  const t = useSceneTime();
  const k = Math.min(ROOT_CANDS.length - 1, Math.floor(seg(t, 0.3, 4.5) * ROOT_CANDS.length));
  const c = ROOT_CANDS[k];
  const X = (v: number) => A.x0 + ((v + 10) / 20) * A.w;
  const gY = (g: number) => GB.y0 + ((g - 0.2) / 0.3) * GB.h;
  const best = ROOT_CANDS.reduce((b, x) => (x.g < b.g ? x : b));
  return (
    <group>
      <Frame b={A} title="Training houses on the price-gap axis" />
      <Dots b={A} pts={TRAIN.map((l) => ({ x: l.gap, y: l.fast }))} r={0.09} colorOf={(i) => (TRAIN[i].fast ? FAST.edge : SLOW.edge)} />
      <Line points={[[X(c.th), A.y0 - 0.05, 0.05], [X(c.th), A.y0 + A.h, 0.05]]} color="#0f172a" lineWidth={2} />
      <Frame b={GB} title="weighted Gini after the split (lower = purer)" xl="threshold on price gap (₹ lakh)" />
      <Line points={ROOT_CANDS.slice(0, k + 1).map((x) => [X(x.th), gY(x.g), 0.04] as Vec3)} color="#7c3aed" lineWidth={2.4} />
      {k === ROOT_CANDS.length - 1 && <mesh position={[X(best.th), gY(best.g), 0.06]}><sphereGeometry args={[0.1, 14, 12]} /><meshStandardMaterial color="#7c3aed" /></mesh>}
      <DataCard position={[3.6, 0.2, 0]} title={`gap ≤ ${c.th.toFixed(2)} L?`} tone="violet"
        rows={[`yes: ${c.left.filter((l) => l.fast).length} fast · ${c.left.filter((l) => !l.fast).length} slow`, `no: ${c.right.filter((l) => l.fast).length} fast · ${c.right.filter((l) => !l.fast).length} slow`, `weighted Gini ${c.g.toFixed(3)}`]} />
    </group>
  );
}

/* ---------- regions in the (gap, size) plane ---------- */
const R: Box = { x0: -4.6, y0: -2.0, w: 6.0, h: 3.8, xr: [-10, 11], yr: [50, 200] };
function rects(n: Node, x0: number, x1: number, y0: number, y1: number, out: { x0: number; x1: number; y0: number; y1: number; pred: number }[]) {
  if (!n.split) { out.push({ x0, x1, y0, y1, pred: n.pred }); return out; }
  const { f, th } = n.split;
  if (f === 'gap') { rects(n.left!, x0, th, y0, y1, out); rects(n.right!, th, x1, y0, y1, out); }
  else { rects(n.left!, x0, x1, y0, th, out); rects(n.right!, x0, x1, th, y1, out); }
  return out;
}
function RegionScene({ depth }: { depth: number }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.2));
  const T = TREES.find((x) => x.d === depth)!;
  const mx = (v: number) => R.x0 + ((v - R.xr[0]) / (R.xr[1] - R.xr[0])) * R.w, my = (v: number) => R.y0 + ((v - R.yr[0]) / (R.yr[1] - R.yr[0])) * R.h;
  const rs = rects(T.tree, R.xr[0], R.xr[1], R.yr[0], R.yr[1], []);
  const all = [...TRAIN, ...VAL, ...TEST];
  return (
    <group>
      <Frame b={R} title={`depth ${depth}: ${T.leaves} leaves, every border is "feature ≤ threshold"`} xl="price gap (₹ lakh)" yl="size m²" />
      {rs.map((r, i) => (
        <mesh key={i} position={[(mx(r.x0) + mx(r.x1)) / 2, (my(r.y0) + my(r.y1)) / 2, -0.01]}>
          <planeGeometry args={[mx(r.x1) - mx(r.x0), my(r.y1) - my(r.y0)]} /><meshBasicMaterial color={r.pred ? FAST.fill : SLOW.fill} transparent opacity={0.6 * a} />
          <Edges color="#64748b" />
        </mesh>
      ))}
      <Dots b={R} pts={all.map((l) => ({ x: l.gap, y: l.size }))} r={0.09} colorOf={(i) => (all[i].fast ? FAST.edge : SLOW.edge)}
        scaleOf={(i) => (i < TRAIN.length ? 1 : 1.35)} />
      <DataCard position={[3.6, 0.3, 0]} title="accuracy" tone={T.val >= 0.75 ? 'teal' : 'amber'}
        rows={[`train ${pct(T.train)}`, `validation ${pct(T.val)}`, `test ${pct(T.test)}`]} />
    </group>
  );
}

/* ---------- train vs validation by depth ---------- */
function DepthScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.6));
  return (
    <group>
      {TREES.map((T, i) => (
        <group key={T.d} position={[-3.6 + i * 2.6, -1.4, 0]}>
          {([['train', T.train, ISO.blue], ['val', T.val, ISO.amber], ['test', T.test, ISO.green]] as const).map(([k, v, tone], j) => {
            const h = v * 2.6 * a;
            return (
              <group key={k} position={[j * 0.68 - 0.68, 0, 0]}>
                <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.55, Math.max(0.01, h), 0.4]} /><meshStandardMaterial color={tone.fill} /><Edges color={tone.edge} /></mesh>
                <Label position={[0, h + 0.2, 0]} size={0.13} color={tone.edge}>{pct(v)}</Label>
              </group>
            );
          })}
          <Label position={[0, -0.28, 0]} size={0.14} color="#0f172a">{`depth ${T.d}`}</Label>
        </group>
      ))}
      <Label position={[-3.6, 2.0, 0]} size={0.14} color={ISO.blue.edge} anchorX="left">■ training accuracy</Label>
      <Label position={[-0.6, 2.0, 0]} size={0.14} color={ISO.amber.edge} anchorX="left">■ validation accuracy</Label>
      <Label position={[2.4, 2.0, 0]} size={0.14} color={ISO.green.edge} anchorX="left">■ test accuracy</Label>
    </group>
  );
}

const DEPTH_OPTS = DEPTHS;
export function TreeMovie({ depth: d0 = 2, pick = false }: { depth?: number; pick?: boolean }) {
  const [d, setD] = useState<number>(d0);
  return (
    <Movie3D key={d} duration={d * 0.8 + 1} camera={[0, 0, 9.6]} fit={5.6} caption={() => 'Each node asks one yes/no question about one feature; leaves give the answer'}
      controls={pick ? <Pills label="Max depth" opts={DEPTH_OPTS} value={d as (typeof DEPTH_OPTS)[number]} set={setD} name={(v) => `${v}`} /> : undefined}>
      <TreeScene depth={d} />
    </Movie3D>
  );
}
export function SweepMovie() {
  return <Movie3D duration={5} camera={[0, 0, 9.6]} fit={5.8} caption={() => `Try every threshold; keep the one with the lowest weighted Gini (gap ≤ ${BEST_ROOT.th.toFixed(2)} L)`}><SweepScene /></Movie3D>;
}
export function RegionMovie() {
  const [d, setD] = useState<number>(1);
  return (
    <Movie3D key={d} duration={1.4} camera={[0, 0, 9.6]} fit={6.2} caption={() => 'Small dots: training houses. Big dots: validation and test houses.'}
      controls={<Pills label="Max depth" opts={DEPTH_OPTS} value={d as (typeof DEPTH_OPTS)[number]} set={setD} name={(v) => `${v}`} />}>
      <RegionScene depth={d} />
    </Movie3D>
  );
}
export function DepthMovie() {
  return <Movie3D duration={2} camera={[0, 0, 9.6]} fit={5.6} caption={() => 'Deeper trees memorise the training houses and do worse on new ones'}><DepthScene /></Movie3D>;
}
