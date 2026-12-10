/**
 * Healthcare AI, computed: (1) expected cost vs decision threshold on 5,000 simulated screening scans (2% positive) for
 * three miss-to-false-alarm cost ratios; (2) positive predictive value vs prevalence for a 90%/95% test.
 */
import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { at, Curve, Frame, Pills, Poly, type Box } from './ml1Plot';
import { miscPpv, miscSweep } from './MiscHealthMath';

const COSTS = [1, 20, 100];
const CB: Box = { x0: -4.2, y0: -1.8, w: 4.6, h: 3.6, xr: [0, 1], yr: [0, 1] };
function CostScene({ c }: { c: number }) {
  const t = useSceneTime();
  const s = miscSweep(c), mx = Math.max(...s.pts.map((p) => p.cost), s.allNeg.cost);
  const k = Math.floor(seg(t, 0.2, 2.8) * s.pts.length);
  return (
    <group>
      <Frame b={CB} title={`expected cost, a miss costs ${c}× a false alarm`} xl="decision threshold on the score" />
      <Poly b={CB} xy={s.pts.slice(0, k).map((p) => [p.th, p.cost / mx] as [number, number])} color="#2563eb" width={2.6} />
      {k >= s.pts.length && <>
        <mesh position={at(CB, s.best.th, s.best.cost / mx, 0.08)}><sphereGeometry args={[0.1, 16, 12]} /><meshStandardMaterial color="#16a34a" /></mesh>
        <Line points={[at(CB, 0.5, 0), at(CB, 0.5, 1)]} color="#94a3b8" lineWidth={1.2} dashed dashSize={0.1} gapSize={0.08} />
      </>}
      <Label position={[2.7, 1.6, 0]} size={0.13} color="#0f172a">5,000 scans, 102 with disease</Label>
      <Label position={[2.7, 1.1, 0]} size={0.13} color="#16a34a">{`best threshold ${s.best.th.toFixed(2)}: cost ${s.best.cost}`}</Label>
      <Label position={[2.7, 0.75, 0]} size={0.12} color="#334155">{`catches ${s.best.tp} of 102, ${s.best.fp} false alarms`}</Label>
      <Label position={[2.7, 0.2, 0]} size={0.13} color="#475569">{`default 0.5: cost ${s.at05.cost}`}</Label>
      <Label position={[2.7, -0.35, 0]} size={0.13} color="#dc2626">{`"always normal": ${(s.allNeg.acc * 100).toFixed(1)}% accurate`}</Label>
      <Label position={[2.7, -0.7, 0]} size={0.12} color="#dc2626">{`misses all 102, cost ${s.allNeg.cost}`}</Label>
    </group>
  );
}
export function MiscCostMovie() {
  const [c, setC] = useState<number>(20);
  return (
    <Movie3D key={c} duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'Pick the threshold from the cost of each error, not from 0.5 or accuracy'}
      controls={<Pills label="Miss cost" opts={COSTS} value={c} set={setC} name={(v) => `${v}×`} />}>
      <CostScene c={c} />
    </Movie3D>
  );
}

const PB: Box = { x0: -4.2, y0: -1.8, w: 4.6, h: 3.6, xr: [-3, 0], yr: [0, 1] };
const PREVS = [0.001, 0.02, 0.3];
function PpvScene({ p }: { p: number }) {
  const t = useSceneTime();
  const g = seg(t, 0.2, 2.4), v = miscPpv(p);
  const N = 1000, sick = Math.round(N * p), tp = Math.round(sick * 0.9), fp = Math.round((N - sick) * 0.05);
  return (
    <group>
      <Frame b={PB} title="P(disease | positive test)" xl="prevalence (log₁₀)" />
      <Curve b={PB} f={(x) => miscPpv(10 ** x)} to={-3 + 3 * g} color="#a855f7" width={2.6} />
      <mesh position={at(PB, Math.log10(p), v, 0.08)}><sphereGeometry args={[0.1, 16, 12]} /><meshStandardMaterial color="#dc2626" /></mesh>
      <Label position={[2.7, 1.5, 0]} size={0.13} color="#0f172a">sensitivity 90%, specificity 95%</Label>
      <Label position={[2.7, 1.0, 0]} size={0.14} color="#dc2626">{`prevalence ${p * 100}%: PPV ${(v * 100).toFixed(1)}%`}</Label>
      <Label position={[2.7, 0.4, 0]} size={0.12} color="#334155">{`per 1,000 people: ${sick} sick`}</Label>
      <Label position={[2.7, 0.1, 0]} size={0.12} color="#334155">{`${tp} true positives, ${fp} false positives`}</Label>
    </group>
  );
}
export function MiscPpvMovie() {
  const [p, setP] = useState<number>(0.02);
  return (
    <Movie3D key={p} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'The same test means very different things in different populations'}
      controls={<Pills label="Prevalence" opts={PREVS} value={p} set={setP} name={(v) => `${v * 100}%`} />}>
      <PpvScene p={p} />
    </Movie3D>
  );
}
