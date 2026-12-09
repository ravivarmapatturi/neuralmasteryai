/**
 * Probability, simulated: (1) the central limit theorem on 4000 sample means of Exponential(1) draws for n = 1, 4, 30,
 * against the predicted normal; (2) a percentile bootstrap: 2000 resamples of 20 skewed response times build up the CI.
 */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrBars } from './MsrDraw';
import { MSR_BOOT, MSR_CLT, MSR_CLT_NS, MSR_SAMPLE, msrNormal } from './MsrProbMath';
import { Curve, Dots, f2, Pills, Poly, type Box } from './ml1Plot';

const CB: Box = { x0: -4.4, y0: -1.9, w: 5.6, h: 3.8, xr: [0, 3], yr: [0, 2.4] };
function CltScene({ i }: { i: number }) {
  const t = useSceneTime();
  const C = MSR_CLT[i], g = seg(t, 0.3, 2.5);
  return (
    <group>
      <MsrBars b={CB} vals={C.dens.map((d) => d * g)} colors="#93c5fd" width={0.9} xl="sample mean of n draws" />
      {g > 0.95 && <Curve b={CB} f={(x) => msrNormal(x, 1, 1 / Math.sqrt(C.n))} color="#ea580c" n={160} width={2.4} z={0.1} />}
      <Label position={[3.0, 1.7, 0]} size={0.15} color="#0f172a">{`n = ${C.n}, 4000 repeats`}</Label>
      <Label position={[3.0, 1.25, 0]} size={0.13} color="#334155">{`mean of means ${f2(C.mean)}`}</Label>
      <Label position={[3.0, 0.9, 0]} size={0.13} color="#334155">{`spread ${C.sd.toFixed(3)} vs σ/√n = ${C.theorySd.toFixed(3)}`}</Label>
      <Label position={[3.0, 0.3, 0]} size={0.12} color="#475569">each draw ~ Exponential(1): skewed</Label>
      <Label position={[3.0, 0.0, 0]} size={0.12} color="#ea580c">orange = normal(1, 1/√n)</Label>
    </group>
  );
}
export function MsrCltMovie() {
  const [i, setI] = useState(2);
  return (
    <Movie3D key={i} duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'Average enough independent draws and the mean looks normal, whatever the source shape'}
      controls={<Pills label="Sample size" opts={[0, 1, 2] as number[]} value={i} set={setI} name={(v) => `n = ${MSR_CLT_NS[v]}`} />}>
      <CltScene i={i} />
    </Movie3D>
  );
}

const SB: Box = { x0: -4.4, y0: 1.0, w: 8.8, h: 0.6, xr: [60, 330], yr: [0, 1] };
const HB: Box = { x0: -4.4, y0: -2.0, w: 5.8, h: 2.3, xr: [90, 200], yr: [0, 1] };
function BootScene() {
  const t = useSceneTime();
  const n = Math.max(1, Math.round(seg(t, 0.4, 5.5) * MSR_BOOT.means.length));
  const counts = useMemo(() => {
    const c = new Array(22).fill(0);
    for (const m of MSR_BOOT.means.slice(0, n)) { const k = Math.floor((m - 90) / 5); if (k >= 0 && k < 22) c[k]++; }
    const mx = Math.max(...c, 1);
    return c.map((v) => v / mx);
  }, [n]);
  const B = MSR_BOOT;
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.13} color="#334155">the one real sample: 20 response times (ms)</Label>
      <Dots b={SB} pts={MSR_SAMPLE.map((x, i) => ({ x, y: 0.2 + (i % 3) * 0.3 }))} r={0.06} colorOf={() => '#2563eb'} />
      <Poly b={SB} xy={[[60, 0], [330, 0]]} color="#94a3b8" width={1} />
      <MsrBars b={HB} vals={counts} colors="#a5b4fc" width={0.9} xl="mean of a resample (ms)" />
      {n > 1900 && <Poly b={HB} xy={[[B.lo, 0], [B.lo, 1]]} color="#ea580c" width={2} z={0.12} />}
      {n > 1900 && <Poly b={HB} xy={[[B.hi, 0], [B.hi, 1]]} color="#ea580c" width={2} z={0.12} />}
      <Label position={[3.0, 0.1, 0]} size={0.14} color="#0f172a">{`${n} resamples`}</Label>
      <Label position={[3.0, -0.3, 0]} size={0.13} color="#334155">{`sample mean ${B.mean.toFixed(1)} ms`}</Label>
      <Label position={[3.0, -0.7, 0]} size={0.13} color="#ea580c">{`95% CI ${B.lo.toFixed(1)} to ${B.hi.toFixed(1)}`}</Label>
      <Label position={[3.0, -1.1, 0]} size={0.12} color="#475569">{`normal formula: ${B.normLo.toFixed(1)} to ${B.normHi.toFixed(1)}`}</Label>
      <Label position={[3.0, -1.5, 0]} size={0.12} color="#475569">resample with replacement, recompute</Label>
    </group>
  );
}
export function MsrBootMovie() {
  return (
    <Movie3D duration={6} camera={[0, 0.2, 9.6]} caption={() => 'Bootstrap: treat the sample as the population, resample it, read the CI off the spread'}>
      <BootScene />
    </Movie3D>
  );
}
