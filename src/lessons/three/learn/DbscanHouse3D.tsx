/** DBSCAN on the neighbourhood houses + 6 odd properties (dbscanHouses.ts): core/border/noise for each ε, and the k-distance curve. */
import { Line } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard } from '../iso';
import { Frame, Pills, type Box } from './ml1Plot';
import { CCOL } from './ClusterHouse3D';
import { DPTS, EPSS, KDIST, MINPTS, RUNS } from './dbscanHouses';
import { toRaw, toZ } from './clusterHouses';

const B: Box = { x0: -4.4, y0: -1.8, w: 5.4, h: 3.8, xr: [20, 235], yr: [30, 125] };
const X = (s: number) => B.x0 + ((s - 20) / 215) * B.w, Y = (p: number) => B.y0 + ((p - 30) / 95) * B.h;

function DbScene({ eps }: { eps: number }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.2));
  const R = RUNS.find((r) => r.eps === eps)!;
  const demo = R.kind.findIndex((k, i) => k === 'core' && DPTS[i].area === 1);
  const dz = toZ(DPTS[Math.max(0, demo)].size, DPTS[Math.max(0, demo)].ppm);
  const ring = Array.from({ length: 49 }, (_, i) => { const q = (i / 48) * Math.PI * 2, r = toRaw([dz[0] + eps * Math.cos(q), dz[1] + eps * Math.sin(q)]); return [X(r.size), Y(r.ppm), 0.08] as Vec3; });
  return (
    <group>
      <Frame b={B} title={`DBSCAN, ε = ${eps}, at least ${MINPTS} houses within ε`} />
      <Label position={[B.x0 + B.w / 2, B.y0 - 0.25, 0]} size={0.12} color="#475569">size (m²)</Label>
      <Label position={[B.x0 - 0.15, B.y0 + B.h / 2, 0]} size={0.12} color="#475569" anchorX="right">₹k per m²</Label>
      {DPTS.map((p, i) => {
        const k = R.kind[i], col = k === 'noise' ? '#64748b' : CCOL[R.label[i] % CCOL.length];
        return (
          <group key={i} position={[X(p.size), Y(p.ppm), 0.05]} scale={a}>
            {k === 'noise' ? <><Line points={[[-0.06, -0.06, 0], [0.06, 0.06, 0]]} color={col} lineWidth={2} /><Line points={[[-0.06, 0.06, 0], [0.06, -0.06, 0]]} color={col} lineWidth={2} /></>
              : k === 'core' ? <mesh><circleGeometry args={[0.055, 10]} /><meshBasicMaterial color={col} /></mesh>
                : <mesh><ringGeometry args={[0.035, 0.06, 12]} /><meshBasicMaterial color={col} /></mesh>}
          </group>
        );
      })}
      {demo >= 0 && <Line points={ring} color="#0f172a" lineWidth={1.4} dashed dashSize={0.06} gapSize={0.04} />}
      <DataCard position={[3.6, 0.7, 0]} title={`ε = ${eps}`} tone="violet"
        rows={[`clusters found: ${R.clusters}`, `core ${R.core} · border ${R.border} · noise ${R.noise}`, `odd properties flagged: ${R.oddCaught} of 6`, `ordinary houses called noise: ${R.realNoise}`]} />
    </group>
  );
}

function KScene() {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 2.0));
  const K: Box = { x0: -4.2, y0: -1.7, w: 5.2, h: 3.6, xr: [0, KDIST.length], yr: [0, 1.2] };
  const kx = (i: number) => K.x0 + (i / KDIST.length) * K.w, ky = (v: number) => K.y0 + (Math.min(1.2, v) / 1.2) * K.h;
  const n = Math.max(2, Math.floor(KDIST.length * a));
  return (
    <group>
      <Frame b={K} title={`distance to each house's ${MINPTS}th nearest neighbour, sorted`} />
      {[0, 0.3, 0.6, 0.9, 1.2].map((v) => <Label key={v} position={[K.x0 - 0.12, ky(v), 0]} size={0.11} color="#64748b" anchorX="right">{v.toFixed(1)}</Label>)}
      <Label position={[K.x0 + K.w / 2, K.y0 - 0.25, 0]} size={0.12} color="#475569">houses, from densest to loneliest →</Label>
      <Line points={KDIST.slice(0, n).map((v, i) => [kx(i), ky(v), 0.04] as Vec3)} color="#7c3aed" lineWidth={2.6} />
      <Line points={[[K.x0, ky(0.33), 0.03], [K.x0 + K.w, ky(0.33), 0.03]]} color="#16a34a" lineWidth={1.4} dashed dashSize={0.08} gapSize={0.06} />
      <Label position={[K.x0 + 0.1, ky(0.33) + 0.18, 0.04]} size={0.12} color="#16a34a" anchorX="left">ε = 0.33, just before the knee</Label>
      <DataCard position={[3.4, 0.6, 0]} title="choosing ε" tone="slate" rows={['flat part: houses in crowds', 'the knee: where it shoots up', 'right of the knee: outliers', 'set ε near the knee']} />
    </group>
  );
}

export function DbMovie({ start = 0.33 }: { start?: number }) {
  const [e, setE] = useState<number>(start);
  return (
    <Movie3D key={e} duration={1.6} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Filled: core · ring: border · ×: noise · dashed circle: radius ε'}
      controls={<Pills label="ε" opts={EPSS} value={e as (typeof EPSS)[number]} set={setE} name={(v) => `${v}`} />}>
      <DbScene eps={e} />
    </Movie3D>
  );
}
export const KDistMovie = () => <Movie3D duration={2.4} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'The k-distance plot: a way to pick ε'}><KScene /></Movie3D>;
