/**
 * Random forest on the 200-listing record (forestHouses.ts): bootstrap sampling, many trees voting on one house,
 * the smoother regions a vote draws, and accuracy of one tree vs a forest. Numbers come from code.
 */
import { Edges, Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import { Color } from 'three';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard, ISO, IsoFloor, ISO_CAMERA } from '../iso';
import { Dots, Frame, Pills, type Box } from './ml1Plot';
import { predictTree } from './treeHouses';
import { BTRAIN, BVAL, BY_SIZE, FOREST, N_TREES, SINGLE, SIZES, SOLO, votes } from './forestHouses';

const FAST = ISO.green, SLOW = ISO.rose;
const pct = (v: number) => `${Math.round(v * 100)}%`;

/* ---------- bootstrap: 140 training houses as tiles; stacks = times drawn ---------- */
function BagScene() {
  const t = useSceneTime();
  const k = Math.min(2, Math.floor(t / 2.2));
  const m = FOREST[k];
  const a = ease(seg(t - k * 2.2, 0.1, 1.2));
  const count = useMemo(() => { const c = new Array(BTRAIN.length).fill(0); m.idx.forEach((i) => c[i]++); return c; }, [m]);
  return (
    <group position={[0, 0.6, 0]}>
      <IsoFloor w={11.5} d={6.6} />
      {BTRAIN.map((l, i) => {
        const x = -5 + (i % 14) * 0.77, z = -2.8 + Math.floor(i / 14) * 0.6, n = count[i];
        const tone = l.fast ? FAST : SLOW;
        return (
          <group key={l.id} position={[x, 0, z]}>
            {n === 0 && <mesh position={[0, 0.04, 0]}><boxGeometry args={[0.42, 0.08, 0.36]} /><meshStandardMaterial color="#e2e8f0" /><Edges color="#94a3b8" /></mesh>}
            {Array.from({ length: n }, (_, j) => (
              <mesh key={j} position={[0, 0.1 + j * 0.2 * a, 0]}><boxGeometry args={[0.42, 0.18, 0.36]} /><meshStandardMaterial color={tone.fill} /><Edges color={tone.edge} /></mesh>
            ))}
          </group>
        );
      })}
      <DataCard position={[4.4, 2.4, -1.2]} title={`bootstrap sample for tree ${k + 1}`} tone="violet"
        rows={[`140 draws with replacement`, `${m.unique} different houses (${pct(m.unique / 140)})`, `${m.oob.length} never drawn: out-of-bag`]} />
    </group>
  );
}

/* ---------- one validation house, 50 trees voting ---------- */
const HOUSE = BVAL.reduce((best, l) => (Math.abs(votes(l) - N_TREES / 2) < Math.abs(votes(best) - N_TREES / 2) && votes(l) !== N_TREES / 2 ? l : best), BVAL[0]);
function VoteScene() {
  const t = useSceneTime();
  const shown = Math.min(N_TREES, Math.floor(seg(t, 0.3, 4.2) * N_TREES));
  const ballots = FOREST.slice(0, shown).map((m) => predictTree(m.tree, HOUSE));
  const yes = ballots.reduce((s: number, v) => s + v, 0);
  return (
    <group>
      {FOREST.map((m, i) => {
        const on = i < shown, v = predictTree(m.tree, HOUSE), tone = !on ? ISO.slate : v ? FAST : SLOW;
        const p: Vec3 = [-4.6 + (i % 10) * 0.72, 1.6 - Math.floor(i / 10) * 0.8, 0];
        return (
          <group key={m.k} position={p}>
            <mesh position={[0, 0.12, 0]}><coneGeometry args={[0.24, 0.5, 6]} /><meshStandardMaterial color={tone.fill} /><Edges color={tone.edge} /></mesh>
            <mesh position={[0, -0.22, 0]}><cylinderGeometry args={[0.05, 0.05, 0.2, 8]} /><meshStandardMaterial color="#92400e" /></mesh>
          </group>
        );
      })}
      <Label position={[-1.35, -2.35, 0]} size={0.14} color="#334155">{`each cone = one tree's vote (green: sells fast, red: slow)`}</Label>
      <DataCard position={[3.6, 0.6, 0]} title={`house #${HOUSE.id}: gap ${HOUSE.gap > 0 ? '+' : ''}${HOUSE.gap} L, ${HOUSE.size} m²`} tone="slate"
        rows={[`votes so far: ${yes} fast · ${shown - yes} slow`, shown === N_TREES ? `forest says: ${yes * 2 > N_TREES ? 'sells fast' : 'slow'}` : '…', `actually: ${HOUSE.fast ? 'sold fast' : 'slow'}`]} />
    </group>
  );
}

/* ---------- regions: vote share over the (gap, size) plane ---------- */
const R: Box = { x0: -4.6, y0: -1.9, w: 6.0, h: 3.7, xr: [-10, 10], yr: [50, 200] };
function RegionScene({ n }: { n: number }) {
  const cells = useMemo(() => {
    const out: { x: number; y: number; c: Color }[] = [], NX = 40, NY = 24, cf = new Color(FAST.fill), cs = new Color(SLOW.fill);
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
      const gap = -10 + (i + 0.5) * (20 / NX), size = 50 + (j + 0.5) * (150 / NY);
      const share = (n === 1 ? predictTree(FOREST[0].tree, { id: 0, gap, size, ask: 0, fast: 0 }) : votes({ id: 0, gap, size, ask: 0, fast: 0 }, n) / n);
      out.push({ x: R.x0 + ((i + 0.5) / NX) * R.w, y: R.y0 + ((j + 0.5) / NY) * R.h, c: cs.clone().lerp(cf, share) });
    }
    return { out, cw: R.w / NX, ch: R.h / NY };
  }, [n]);
  const row = BY_SIZE.find((b) => b.n === n)!;
  return (
    <group>
      <Frame b={R} title={n === 1 ? 'one tree from the forest: hard, blocky borders' : `${n} trees voting: colour = share of "fast" votes`} xl="price gap (₹ lakh)" yl="size m²" />
      {cells.out.map((c, i) => <mesh key={i} position={[c.x, c.y, -0.02]}><planeGeometry args={[cells.cw, cells.ch]} /><meshBasicMaterial color={c.c} /></mesh>)}
      <Dots b={R} pts={BVAL.map((l) => ({ x: l.gap, y: l.size }))} r={0.08} colorOf={(i) => (BVAL[i].fast ? FAST.edge : SLOW.edge)} />
      <DataCard position={[3.6, 0.4, 0]} title={`${n} tree${n > 1 ? 's' : ''}`} tone="teal" rows={[`train ${pct(row.train)}`, `validation ${pct(row.val)}`, `test ${pct(row.test)}`]} />
    </group>
  );
}

/* ---------- one tree vs a forest ---------- */
function CompareScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.4));
  const cols = [{ name: 'one deep tree', ...SINGLE }, ...BY_SIZE.filter((b) => b.n > 1).map((b) => ({ name: `forest of ${b.n}`, ...b }))];
  const S: Box = { x0: -4.4, y0: 1.75, w: 5.2, h: 0.5, xr: [0.5, 1], yr: [0, 1] };
  return (
    <group>
      {cols.map((c, i) => (
        <group key={c.name} position={[-3.8 + i * 2.2, -0.95, 0]}>
          {([['val', c.val, ISO.amber], ['test', c.test, ISO.green]] as const).map(([k, v, tone], j) => {
            const h = (v - 0.5) * 3.6 * a;
            return (
              <group key={k} position={[j * 0.7 - 0.35, 0, 0]}>
                <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.56, Math.max(0.01, h), 0.4]} /><meshStandardMaterial color={tone.fill} /><Edges color={tone.edge} /></mesh>
                <Label position={[0, h + 0.18, 0]} size={0.13} color={tone.edge}>{pct(v)}</Label>
              </group>
            );
          })}
          <Label position={[0, -0.26, 0]} size={0.13} color="#0f172a">{c.name}</Label>
        </group>
      ))}
      <Label position={[-4.4, 2.5, 0]} size={0.13} color="#334155" anchorX="left">{`each of the ${N_TREES} trees alone, on validation:`}</Label>
      <Line points={[[S.x0, S.y0, 0], [S.x0 + S.w, S.y0, 0]]} color="#94a3b8" lineWidth={1.2} />
      {SOLO.map((v, i) => <mesh key={i} position={[S.x0 + ((v - 0.5) / 0.5) * S.w, S.y0 + 0.12 + (i % 4) * 0.12, 0]}><sphereGeometry args={[0.05, 8, 8]} /><meshStandardMaterial color={ISO.violet.edge} /></mesh>)}
      {[0.5, 0.75, 1].map((v) => <Label key={v} position={[S.x0 + ((v - 0.5) / 0.5) * S.w, S.y0 - 0.2, 0]} size={0.11} color="#475569">{pct(v)}</Label>)}
      <Label position={[1.6, 2.1, 0]} size={0.14} color={ISO.amber.edge} anchorX="left">■ validation</Label>
      <Label position={[3.3, 2.1, 0]} size={0.14} color={ISO.green.edge} anchorX="left">■ test</Label>
    </group>
  );
}

export function BagMovie() {
  return <Movie3D duration={6.6} camera={ISO_CAMERA} fit={6.6} caption={() => 'Each tree trains on its own bootstrap sample: stacks = drawn more than once, grey = left out'}><BagScene /></Movie3D>;
}
export function VoteMovie() {
  return <Movie3D duration={4.8} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Every tree votes; the majority is the prediction'}><VoteScene /></Movie3D>;
}
export function ForestRegionMovie() {
  const [n, setN] = useState<number>(1);
  return (
    <Movie3D key={n} duration={1} camera={[0, 0, 9.6]} fit={6.2} caption={() => 'Dots: validation houses'}
      controls={<Pills label="Trees" opts={SIZES} value={n as (typeof SIZES)[number]} set={setN} name={(v) => `${v}`} />}>
      <RegionScene n={n} />
    </Movie3D>
  );
}
export function CompareMovie() {
  return <Movie3D duration={2} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Single trees vary a lot; their vote is steadier and better'}><CompareScene /></Movie3D>;
}
