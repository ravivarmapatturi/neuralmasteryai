/** DBSCAN / HDBSCAN companion: real DBSCAN runs (core, border, noise), the k-distance plot, and one radius vs two densities. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { fitBox } from './ml2Common';
import { colOf, Dots, Frame, Pills, Poly, Seg, Title } from './ml2Plot';
import { DX, EPS, KDIST, MIN_PTS, RUNS, SWEEP, V_EPS, V_RUNS, VX } from './dbscanMath';

const map = fitBox(DX, 0, -0.25, 7.4, 3.7);
const scale = map([1, 0])[0] - map([0, 0])[0];

function DbScene({ k }: { k: number }) {
  const t = useSceneTime();
  const run = RUNS[k];
  const a = seg(t, 0.3, 2.0);
  const P = DX.map(map);
  const probe = 60;
  return (
    <group>
      {P.map((p, i) => {
        const isCore = run.core[i], lab = run.lab[i];
        const col = a < 0.3 ? '#94a3b8' : colOf(lab);
        return (
          <mesh key={`p${i}`} position={p}>
            {isCore ? <sphereGeometry args={[0.07, 12, 10]} /> : <boxGeometry args={[0.09, 0.09, 0.09]} />}
            <meshStandardMaterial color={col} />
          </mesh>
        );
      })}
      <mesh position={[P[probe][0], P[probe][1], -0.05]}><ringGeometry args={[run.eps * scale - 0.015, run.eps * scale, 48]} /><meshBasicMaterial color="#0f172a" /></mesh>
      <Title y={2.15}>{`ε = ${run.eps}, min_samples = ${MIN_PTS}: ${run.nC} cluster${run.nC === 1 ? '' : 's'}, ${run.noiseN} noise points (grey)`}</Title>
      <Label position={[0, -2.45, 0]} size={0.13} color="#475569">{`spheres = core points (≥ ${MIN_PTS} neighbours within ε), cubes = border or noise; ring = one ε-ball; ARI ${run.ari.toFixed(2)}`}</Label>
    </group>
  );
}
export function DbscanMovie() {
  const [k, setK] = useState(1);
  return (
    <Movie3D key={k} duration={2.4} camera={[0, 0.2, 9.6]} caption={() => 'DBSCAN grows clusters from core points through overlapping ε-balls; what is left is noise'}
      controls={<Pills value={k} options={[0, 1, 2]} set={setK} label="Radius" fmt={(v) => `ε = ${EPS[v]}`} />}>
      <DbScene k={k} />
    </Movie3D>
  );
}

function KdistScene() {
  const t = useSceneTime();
  const n = KDIST.length, mx = KDIST[n - 1];
  const W = 7, H = 3.6, x0 = -3.6, y0 = -1.8;
  const shown = Math.max(2, Math.floor(seg(t, 0.2, 2.5) * n));
  const pts = KDIST.slice(0, shown).map((d, i): [number, number, number] => [x0 + (i / (n - 1)) * W, y0 + (d / mx) * H, 0]);
  const elbow = EPS[1];
  return (
    <group>
      <Frame x0={x0} y0={y0} w={W} h={H} xl="points, sorted by distance" yl={`distance to ${MIN_PTS - 1}th neighbour`} />
      <Poly pts={pts} color="#2563eb" w={2.5} />
      <Seg a={[x0, y0 + (elbow / mx) * H, 0]} b={[x0 + W, y0 + (elbow / mx) * H, 0]} color="#ea580c" dashed />
      <Label position={[x0 + 0.1, y0 + (elbow / mx) * H + 0.2, 0]} size={0.13} color="#c2410c" anchorX="left">{`ε ≈ ${elbow}: just above the bend`}</Label>
      <Label position={[x0 + W - 0.1, y0 + H - 0.3, 0]} size={0.13} color="#475569" anchorX="right">{`the tail = ${RUNS[1].noiseN} isolated points`}</Label>
    </group>
  );
}
export function KdistMovie() {
  return (
    <Movie3D duration={3} camera={[0, 0.2, 9.6]} caption={() => 'k-distance plot: pick ε at the knee, where distances start shooting up'}>
      <KdistScene />
    </Movie3D>
  );
}

const vmap = fitBox(VX, 0, 0.05, 7.4, 2.6);
function DensityScene({ k }: { k: number }) {
  const run = V_RUNS[k];
  const verdict = run.nC === 2 ? 'both clusters found' : run.noiseN > 20 ? 'sparse cluster dissolves into noise' : 'the two clusters merge';
  return (
    <group>
      <Dots pts={VX.map(vmap)} colors={run.lab.map(colOf)} />
      <Title y={2.15}>{`ε = ${run.eps}: ${verdict} (${run.nC} cluster${run.nC === 1 ? '' : 's'}, ${run.noiseN} noise)`}</Title>
      <group position={[0, -2.05, 0]}>
        {SWEEP.map((s, i) => (
          <group key={`sw${i}`} position={[-3.6 + i * 0.9, 0, 0]}>
            <Label position={[0, 0.2, 0]} size={0.12} color={s.nC === 2 && s.noiseN < 10 ? '#16a34a' : '#64748b'}>{`${s.nC}c/${s.noiseN}n`}</Label>
            <Label position={[0, -0.12, 0]} size={0.12} color="#475569">{`ε ${s.eps}`}</Label>
          </group>
        ))}
      </group>
      <Label position={[0, -2.55, 0]} size={0.12} color="#475569">sweep of ε (clusters / noise): only a narrow band works; HDBSCAN keeps every ε and picks the most stable clusters</Label>
    </group>
  );
}
export function DensityMovie() {
  const [k, setK] = useState(0);
  return (
    <Movie3D key={k} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'One radius is one density: a tight cluster next to a diffuse one'}
      controls={<Pills value={k} options={[0, 1, 2]} set={setK} label="Radius" fmt={(v) => `ε = ${V_EPS[v]}`} />}>
      <DensityScene k={k} />
    </Movie3D>
  );
}
