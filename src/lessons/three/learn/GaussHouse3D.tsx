/** Naive Bayes / LDA / QDA on the 200 listings (gaussHouses.ts): class ellipses and the P(sold fast) map with its 0.5 boundary. */
import { Line } from '@react-three/drei';
import { useMemo, useState } from 'react';
import { Color } from 'three';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';
import { DataCard, ISO } from '../iso';
import { Frame, Pills, type Box } from './ml1Plot';
import { COVS, GTRAIN, KIND_NAME, KINDS, MEAN, pFast, RESULTS, type Kind } from './gaussHouses';

const pct = (v: number) => `${Math.round(v * 100)}%`;
const B: Box = { x0: -4.4, y0: -1.8, w: 5.4, h: 3.8, xr: [-11, 11], yr: [45, 205] };
const X = (g: number) => B.x0 + ((g - B.xr[0]) / (B.xr[1] - B.xr[0])) * B.w, Y = (s: number) => B.y0 + ((s - B.yr[0]) / (B.yr[1] - B.yr[0])) * B.h;

function ellipse(m: [number, number], S: [[number, number], [number, number]], k: number): Vec3[] {
  const a = S[0][0], b = S[0][1], c = S[1][1], tr = a + c, dt = a * c - b * b, l1 = tr / 2 + Math.sqrt(tr * tr / 4 - dt), l2 = tr / 2 - Math.sqrt(tr * tr / 4 - dt);
  const ang = Math.abs(b) < 1e-9 ? (a >= c ? 0 : Math.PI / 2) : Math.atan2(l1 - a, b);
  return Array.from({ length: 65 }, (_, i) => { const t = (i / 64) * Math.PI * 2, u = k * Math.sqrt(l1) * Math.cos(t), v = k * Math.sqrt(l2) * Math.sin(t); return [X(m[0] + u * Math.cos(ang) - v * Math.sin(ang)), Y(m[1] + u * Math.sin(ang) + v * Math.cos(ang)), 0.04] as Vec3; });
}
function GaussScene({ k }: { k: Kind }) {
  const t = useSceneTime();
  const a = ease(seg(t, 0.2, 1.4));
  const cells = useMemo(() => {
    const out: { x: number; y: number; c: Color }[] = [], NX = 44, NY = 30, cf = new Color(ISO.green.fill), cs = new Color(ISO.rose.fill);
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const g = -11 + (i + 0.5) * (22 / NX), s = 45 + (j + 0.5) * (160 / NY); out.push({ x: B.x0 + ((i + 0.5) / NX) * B.w, y: B.y0 + ((j + 0.5) / NY) * B.h, c: cs.clone().lerp(cf, pFast(k, [g, s])) }); }
    return { out, w: B.w / NX, h: B.h / NY };
  }, [k]);
  const R = RESULTS.find((r) => r.k === k)!;
  return (
    <group>
      <Frame b={B} title={`${KIND_NAME[k]}: colour = P(sold fast)`} />
      {cells.out.map((c, i) => <mesh key={i} position={[c.x, c.y, -0.02]}><planeGeometry args={[cells.w, cells.h]} /><meshBasicMaterial color={c.c} transparent opacity={0.55 * a} /></mesh>)}
      {GTRAIN.map((l, i) => <mesh key={i} position={[X(l.gap), Y(l.size), 0.05]}><circleGeometry args={[0.04, 8]} /><meshBasicMaterial color={l.fast ? ISO.green.edge : ISO.rose.edge} /></mesh>)}
      {(['fast', 'slow'] as const).map((c) => [1].map((kk) => <Line key={c + kk} points={ellipse(MEAN[c], COVS[k][c], kk)} color={c === 'fast' ? ISO.green.edge : ISO.rose.edge} lineWidth={2.6} />))}
      <Label position={[B.x0 + B.w / 2, B.y0 - 0.25, 0]} size={0.12} color="#475569">price gap (₹ lakh) →</Label>
      <Label position={[B.x0 - 0.15, B.y0 + B.h / 2, 0]} size={0.12} color="#475569" anchorX="right">size m²</Label>
      <DataCard position={[3.6, 0.7, 0]} title={KIND_NAME[k]} tone="violet"
        rows={[k === 'nb' ? 'ellipses stay upright:' : k === 'lda' ? 'both classes share one shape:' : 'each class has its own shape:', k === 'nb' ? 'features independent per class' : k === 'lda' ? 'boundary is a straight line' : 'boundary can curve', `validation ${pct(R.val)}, test ${pct(R.test)}`]} />
    </group>
  );
}
export function GaussMovie({ start = 'nb' as Kind }) {
  const [k, setK] = useState<Kind>(start);
  return (
    <Movie3D key={k} duration={1.8} camera={[0, 0, 9.6]} fit={5.8} caption={() => 'Each ellipse = where one class\'s listings usually are'}
      controls={<Pills label="Model" opts={KINDS} value={k} set={setK} name={(v) => KIND_NAME[v]} />}>
      <GaussScene k={k} />
    </Movie3D>
  );
}
