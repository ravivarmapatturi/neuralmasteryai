/**
 * Two-tower retrieval, trained for real with in-batch softmax: (1) the shared 3-D embedding space per epoch, users as spheres and
 * items as cubes sized by popularity; (2) recall@5 and popular-item coverage, plain in-batch vs logQ-corrected.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { msrItemGenre, msrUserGenre, MSR_ORACLE, MSR_TT, type MsrDr } from './MsrDeepRecMath';
import { Frame, Pills, Poly, type Box } from './ml1Plot';

const GCOL = ['#2563eb', '#ea580c', '#16a34a'];
const NAME: Record<MsrDr, string> = { plain: 'plain in-batch softmax', logq: 'with logQ correction' };
function SpaceScene({ k }: { k: MsrDr }) {
  const t = useSceneTime();
  const e = Math.min(30, Math.floor(seg(t, 0.3, 6) * 31));
  const H = MSR_TT[k][e];
  const mx = Math.max(...[...H.U, ...H.V].flat().map(Math.abs), 1e-6);
  const P = (v: number[]): [number, number, number] => [(v[0] / mx) * 2.0, (v[1] / mx) * 2.0, (v[2] / mx) * 2.0];
  return (
    <group>
      <group position={[-2.0, -0.1, 0]} rotation={[0.3, t * 0.25, 0]}>
        {H.U.map((u, i) => <mesh key={`u${i}`} position={P(u)}><sphereGeometry args={[0.06, 10, 8]} /><meshStandardMaterial color={GCOL[msrUserGenre(i)]} /></mesh>)}
        {H.V.map((v, i) => <mesh key={`v${i}`} position={P(v)}><boxGeometry args={Array(3).fill(0.08 + 0.18 / ((i % 10) + 1)) as [number, number, number]} /><meshStandardMaterial color={GCOL[msrItemGenre(i)]} transparent opacity={0.75} /></mesh>)}
      </group>
      <Label position={[2.7, 1.7, 0]} size={0.15} color="#0f172a">{`${NAME[k]}, epoch ${e}`}</Label>
      <Label position={[2.7, 1.25, 0]} size={0.13} color="#334155">{`recall@5 ${H.recall.toFixed(3)} (best possible ${MSR_ORACLE.toFixed(3)})`}</Label>
      <Label position={[2.7, 0.85, 0]} size={0.13} color="#334155">{`users shown their genre's #1 item: ${(H.popShare * 100).toFixed(0)}%`}</Label>
      <Label position={[2.7, 0.3, 0]} size={0.12} color="#475569">spheres = 60 users, cubes = 30 items</Label>
      <Label position={[2.7, 0.0, 0]} size={0.12} color="#475569">colour = taste group / genre</Label>
      <Label position={[2.7, -0.3, 0]} size={0.12} color="#475569">bigger cube = more popular</Label>
    </group>
  );
}
export function MsrTowerMovie({ start = 'plain' as MsrDr }) {
  const [k, setK] = useState<MsrDr>(start);
  return (
    <Movie3D key={k} duration={6.5} camera={[0, 0, 10.4]} caption={() => 'Users and items in one space; nearest wins'}
      controls={<Pills label="Loss" opts={['plain', 'logq'] as MsrDr[]} value={k} set={setK} name={(v) => NAME[v]} />}>
      <SpaceScene k={k} />
    </Movie3D>
  );
}

const RB: Box = { x0: -4.4, y0: -1.7, w: 3.9, h: 3.2, xr: [0, 30], yr: [0, 0.8] };
const PB: Box = { x0: 0.6, y0: -1.7, w: 3.8, h: 3.2, xr: [0, 30], yr: [0, 1.05] };
function CurveScene() {
  const t = useSceneTime();
  const e = Math.max(1, Math.round(seg(t, 0.3, 5) * 30));
  return (
    <group>
      <Frame b={RB} title="test recall@5" xl="epoch" />
      {[0, 0.4, 0.8].map((v) => <Label key={`ry${v}`} position={[RB.x0 - 0.08, RB.y0 + (RB.h * v) / 0.8, 0]} size={0.11} color="#64748b" anchorX="right">{v.toFixed(1)}</Label>)}
      <Poly b={RB} xy={[[0, MSR_ORACLE], [30, MSR_ORACLE]]} color="#cbd5e1" width={1} />
      <Poly b={RB} xy={MSR_TT.plain.slice(0, e + 1).map((h, i) => [i, h.recall])} color="#ea580c" />
      <Poly b={RB} xy={MSR_TT.logq.slice(0, e + 1).map((h, i) => [i, h.recall])} color="#2563eb" />
      <Frame b={PB} title="users shown their genre's #1 item" xl="epoch" />
      {[0, 0.5, 1].map((v) => <Label key={`py${v}`} position={[PB.x0 - 0.08, PB.y0 + (PB.h * v) / 1.05, 0]} size={0.11} color="#64748b" anchorX="right">{`${v * 100}%`}</Label>)}
      <Poly b={PB} xy={MSR_TT.plain.slice(0, e + 1).map((h, i) => [i, h.popShare])} color="#ea580c" />
      <Poly b={PB} xy={MSR_TT.logq.slice(0, e + 1).map((h, i) => [i, h.popShare])} color="#2563eb" />
      <Label position={[-2.4, -2.4, 0]} size={0.12} color="#ea580c">orange: plain in-batch</Label>
      <Label position={[2.5, -2.4, 0]} size={0.12} color="#2563eb">blue: logQ-corrected</Label>
    </group>
  );
}
export function MsrTowerCurveMovie() {
  return (
    <Movie3D duration={5.5} camera={[0, 0, 10.4]} caption={() => 'In-batch negatives bury popular items'}>
      <CurveScene />
    </Movie3D>
  );
}
