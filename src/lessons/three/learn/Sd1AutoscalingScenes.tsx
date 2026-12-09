/** Autoscaling: an HPA-style proportional controller run every 15 s against a demand step, with pod startup delay. */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Ball, Curve, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills } from './Sd1Kit';
import { hpaRun } from './Sd1Sim';

const F: Frame = { ox: -3.6, oy: -1.8, sx: 7 / 240, sy: 3.2 / 12, xMax: 240, yMax: 12 };
export const timeToReady = (startup: number) => hpaRun(startup).find((p) => p.ready >= 9)?.t ?? -1;
function HpaScene({ startup }: { startup: number }) {
  const t = useSceneTime();
  const run = hpaRun(startup, 240);
  const at = (x: number) => run[Math.min(run.length - 1, Math.max(0, Math.floor(x / 5)))];
  const now = Math.min(240, t * 50);
  const p = at(now);
  return (
    <group>
      <Plot2D f={F} xTicks={[60, 120, 180, 240]} yTicks={[3, 6, 9, 12]} xLabel="seconds after demand jumps to 9 replicas' worth" yLabel="replicas" />
      <Curve f={F} fn={(x) => at(x).desired} to={now} color="#f97316" samples={240} />
      <Curve f={F} fn={(x) => at(x).ready} to={now} color="#2563eb" samples={240} />
      <Ball position={fp(F, now, p.ready, 0.1)} r={0.1} color="#2563eb" />
      <Label position={[1.4, 2.0, 0]} size={0.15} color="#334155">{`t=${Math.round(now)} s: desired ${p.desired}, ready ${p.ready}, CPU per ready pod ${Math.round(p.cpu)}%`}</Label>
      <Label position={[1.4, 1.68, 0]} size={0.13} color="#475569">{`orange = desired, blue = ready; startup ${startup} s; 9 ready at t=${timeToReady(startup)} s`}</Label>
    </group>
  );
}
export function HpaMovie() {
  const [s, setS] = useState(60);
  return (
    <Movie3D key={s} duration={5} camera={[0, 0.2, 9.6]} caption={() => 'desired = ceil(ready × CPU / 60%), evaluated every 15 s, clamped to 3–12'}
      controls={<Pills label="Pod startup" options={[60, 10]} value={s} onChange={setS} fmt={(v) => `${v} s startup`} />}>
      <HpaScene startup={s} />
    </Movie3D>
  );
}
