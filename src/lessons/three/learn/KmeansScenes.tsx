/** k-means and hierarchical clustering companion: real Lloyd iterations, an elbow sweep and real dendrograms. */
import { useState, type ReactElement } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { fitBox } from './ml2Common';
import { Bar, colOf, Dots, Pills, Poly, Seg, Title } from './ml2Plot';
import { ELBOW, HP, KD, RUN_BAD, RUN_PP, TREES } from './kmeansMath';

const map = fitBox(KD.X, 0, -0.3, 7.0, 3.6);
type Init = 'bad start' | 'k-means++';
function LloydScene({ init }: { init: Init }) {
  const t = useSceneTime();
  const run = init === 'bad start' ? RUN_BAD : RUN_PP;
  const k = Math.min(run.length - 1, Math.floor(t / 1.2));
  const it = run[k];
  return (
    <group>
      <Dots pts={KD.X.map(map)} colors={it.lab.map(colOf)} />
      {it.C.map((c, j) => {
        const p = map(c);
        return (
          <group key={`cen${j}`}>
            {KD.X.map((x, i) => (it.lab[i] === j ? <Seg key={`l${j}-${i}`} a={map(x)} b={p} color={colOf(j)} w={0.6} /> : null))}
            <mesh position={[p[0], p[1], 0.1]}><octahedronGeometry args={[0.17]} /><meshStandardMaterial color="#0f172a" /></mesh>
          </group>
        );
      })}
      <Title y={2.15}>{`iteration ${k + 1} of ${run.length}: assign each point to its nearest centre, then move centres to the means`}</Title>
      <Label position={[0, -2.45, 0]} size={0.15} color={it.inertia > 50 ? '#dc2626' : '#16a34a'}>{`inertia (within-cluster sum of squares) = ${it.inertia.toFixed(1)}`}</Label>
    </group>
  );
}
export function LloydMovie() {
  const [init, setInit] = useState<Init>('bad start');
  return (
    <Movie3D key={init} duration={Math.max(RUN_BAD.length, RUN_PP.length) * 1.2 + 0.8} camera={[0, 0.2, 9.6]}
      caption={() => (init === 'bad start' ? 'Lloyd from a poor start: converges, but to a local optimum' : 'k-means++ seeding: spread-out starts reach the good optimum')}
      controls={<Pills value={init} options={['bad start', 'k-means++'] as Init[]} set={setInit} label="Initialisation" />}>
      <LloydScene init={init} />
    </Movie3D>
  );
}

function ElbowScene() {
  const mx = ELBOW[0].inertia;
  return (
    <group>
      {ELBOW.map((e, i) => (
        <group key={`e${e.k}`}>
          <Bar x={-3.6 + i * 0.85} y0={-1.6} h={(e.inertia / mx) * 3.0} w={0.5} color={e.k === 3 ? '#2563eb' : '#93c5fd'} top={e.inertia.toFixed(0)} label={`k=${e.k}`} />
          {e.k > 1 && <Bar x={1.2 + (i - 1) * 0.72} y0={-1.6} h={e.sil * 3.0} w={0.42} color={e.k === 3 ? '#16a34a' : '#86efac'} top={e.sil.toFixed(2)} label={`k=${e.k}`} />}
        </group>
      ))}
      <Label position={[-1.5, 2.0, 0]} size={0.14} color="#1d4ed8">inertia always falls with k: look for the elbow</Label>
      <Label position={[2.6, 1.65, 0]} size={0.14} color="#15803d">silhouette peaks at the best k</Label>
    </group>
  );
}
export function ElbowMovie() {
  return (
    <Movie3D duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Choosing k on three blobs: real k-means fits for k = 1 … 6 (10 restarts each)'}>
      <ElbowScene />
    </Movie3D>
  );
}

type Link = 'single' | 'complete' | 'ward';
function DendroScene({ link }: { link: Link }) {
  const t = useSceneTime();
  const tree = TREES[link];
  const shown = Math.min(tree.length, Math.floor(t / 0.5));
  const hMax = tree.at(-1)!.h;
  const xs = HP.map((p) => p[0]);
  const leafX = (i: number) => -4 + ((xs[i] - Math.min(...xs)) / (Math.max(...xs) - Math.min(...xs))) * 8;
  const pos = new Map<number, [number, number]>();
  HP.forEach((_, i) => pos.set(i, [leafX(i), -1.9]));
  const lines: ReactElement[] = [];
  tree.slice(0, shown).forEach((m) => {
    const A = pos.get(m.a)!, B = pos.get(m.b)!; const y = -1.9 + (m.h / hMax) * 3.6;
    lines.push(<Poly key={`m${m.id}`} pts={[[A[0], A[1], 0], [A[0], y, 0], [B[0], y, 0], [B[0], B[1], 0]]} color="#334155" w={2} />);
    pos.set(m.id, [(A[0] + B[0]) / 2, y]);
  });
  const last = tree[Math.max(0, shown - 1)];
  return (
    <group>
      {HP.map((_, i) => <mesh key={`leaf${i}`} position={[leafX(i), -1.9, 0]}><sphereGeometry args={[0.08, 12, 10]} /><meshStandardMaterial color="#2563eb" /></mesh>)}
      {lines}
      <Label position={[0, -2.3, 0]} size={0.13} color="#475569">10 points on a line-like layout (leaves ordered by x)</Label>
      <Title y={2.15}>{shown ? `merge ${shown} of 9 at height ${last.h.toFixed(2)} (${link} linkage)` : 'start: every point is its own cluster'}</Title>
    </group>
  );
}
export function DendroMovie() {
  const [link, setLink] = useState<Link>('single');
  return (
    <Movie3D key={link} duration={5.5} camera={[0, 0.2, 9.6]} caption={() => 'Agglomerative clustering: repeatedly merge the two closest clusters; cut the tree to choose k'}
      controls={<Pills value={link} options={['single', 'complete', 'ward'] as Link[]} set={setLink} label="Linkage" />}>
      <DendroScene link={link} />
    </Movie3D>
  );
}
