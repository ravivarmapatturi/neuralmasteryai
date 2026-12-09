/** Shared scenes for the sd1 system-design companions (zone loss, backlog, token bucket). */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Curve, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { BOUNDARY_TIMES, backlogAt, backlogPeak, drainSeconds, fixedWindow, tokenBucket, zoneLoss } from './Sd1Sim';

export function Pills<T>({ label, options, value, onChange, fmt }: { label: string; options: readonly T[]; value: NoInfer<T>; onChange: (v: NoInfer<T>) => void; fmt?: (v: NoInfer<T>) => string }) {
  return (
    <div className="lsn-pills" role="group" aria-label={label}>
      {options.map((o) => <button key={String(o)} type="button" aria-pressed={o === value} onClick={() => onChange(o)}>{fmt ? fmt(o) : String(o)}</button>)}
    </div>
  );
}

/* ---------- zone loss: instances per zone, then the largest zone disappears ---------- */
function ZoneScene({ n }: { n: number }) {
  const t = useSceneTime();
  const z = zoneLoss(n);
  const lostIdx = z.zones.indexOf(Math.max(...z.zones));
  const gone = seg(t, 2, 3);
  const util = gone < 1 ? z.healthy : z.afterLoss;
  const zx = [-3, 0, 3];
  return (
    <group>
      {z.zones.map((c, zi) => (
        <group key={`z${zi}`} position={[zx[zi], 0, 0]}>
          <Label position={[0, 1.75, 0]} size={0.16} color="#334155">{`zone ${zi + 1}: ${c} instances`}</Label>
          {Array.from({ length: c }, (_, k) => (
            <Ball key={`b${zi}-${k}`} position={[((k % 3) - 1) * 0.55, 1.1 - Math.floor(k / 3) * 0.55, 0]} r={0.2}
              color={zi === lostIdx && gone > 0 ? '#ef4444' : '#22c55e'} scale={zi === lostIdx ? 1 - 0.7 * gone : 1} />
          ))}
          {zi === lostIdx && gone >= 1 && <Label position={[0, -0.75, 0]} size={0.15} color="#dc2626">zone lost</Label>}
        </group>
      ))}
      <Label position={[0, -1.4, 0]} size={0.18} color={util > 0.7 ? '#dc2626' : '#15803d'}>
        {`${gone < 1 ? 'healthy' : 'after zone loss'}: 6,000 req/s on ${gone < 1 ? n : z.survivors} × 1,000 req/s = ${(util * 100).toFixed(1)}% busy`}
      </Label>
      <Label position={[0, -1.85, 0]} size={0.14} color="#475569">{`target after failure: at most 70%  →  ${z.afterLoss <= 0.7 ? 'met' : 'missed'}`}</Label>
    </group>
  );
}
export function ZoneMovie() {
  const [n, setN] = useState(10);
  return (
    <Movie3D key={n} duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'Spread instances over three zones, then lose the largest zone'}
      controls={<Pills label="Instances" options={[10, 13, 14]} value={n} onChange={setN} fmt={(v) => `${v} instances`} />}>
      <ZoneScene n={n} />
    </Movie3D>
  );
}

/* ---------- backlog while new capacity starts ---------- */
const BF: Frame = { ox: -3.6, oy: -1.8, sx: 7 / 240, sy: 3.4 / 200000, xMax: 240, yMax: 200000 };
function BacklogScene({ delay }: { delay: number }) {
  const t = useSceneTime();
  const now = Math.min(240, t * 48);
  const q = backlogAt(now, delay);
  return (
    <group>
      <Plot2D f={BF} xTicks={[60, 120, 180, 240]} yTicks={[50000, 100000, 150000, 200000]} xLabel="seconds" yLabel="queued jobs" />
      <Curve f={BF} fn={(x) => backlogAt(x, delay)} to={now} color="#dc2626" />
      <Ball position={fp(BF, now, q, 0.1)} r={0.1} color="#dc2626" />
      <Label position={[1.6, 1.75, 0]} size={0.15} color="#334155">{`t = ${Math.round(now)} s, queue = ${Math.round(q).toLocaleString('en-US')}`}</Label>
      <Label position={[1.6, 1.4, 0]} size={0.13} color="#475569">{`arrivals 6,000/s; capacity 4,000/s for ${delay} s, then 8,000/s`}</Label>
      <Label position={[1.6, 1.08, 0]} size={0.13} color="#475569">{`peak ${backlogPeak(delay).toLocaleString('en-US')} jobs, drained ${drainSeconds(delay)} s later`}</Label>
    </group>
  );
}
export function BacklogMovie() {
  const [d, setD] = useState(90);
  return (
    <Movie3D key={d} duration={5.2} camera={[0, 0.2, 9.6]} caption={() => 'Backlog integrates arrivals minus completions while new capacity is still starting'}
      controls={<Pills label="Startup delay" options={[90, 30]} value={d} onChange={setD} fmt={(v) => `${v} s startup`} />}>
      <BacklogScene delay={d} />
    </Movie3D>
  );
}

/* ---------- token bucket vs fixed window at a window boundary ---------- */
type Algo = 'token bucket' | 'fixed window';
function BucketScene({ algo }: { algo: Algo }) {
  const t = useSceneTime();
  const dec = algo === 'token bucket' ? tokenBucket(BOUNDARY_TIMES) : fixedWindow(BOUNDARY_TIMES);
  const shown = Math.min(dec.length, Math.floor(t * 2.2));
  const ok = dec.slice(0, shown).filter((d) => d.ok).length;
  const x = (tt: number) => -3.6 + (tt - 0.85) * 28;
  return (
    <group>
      <mesh position={[0, -0.2, -0.05]}><boxGeometry args={[7.6, 0.04, 0.02]} /><meshStandardMaterial color="#94a3b8" /></mesh>
      <mesh position={[x(1.0) - 0.28, 0.4, -0.05]}><boxGeometry args={[0.03, 2.2, 0.02]} /><meshStandardMaterial color="#64748b" /></mesh>
      <Label position={[x(1.0) - 0.28, 1.7, 0]} size={0.13} color="#475569">window boundary t = 1.0 s</Label>
      {dec.slice(0, shown).map((d, i) => (
        <group key={`r${i}`}>
          <Ball position={[x(d.t), d.ok ? 0.45 : -0.85, 0]} r={0.17} color={d.ok ? '#22c55e' : '#ef4444'} />
          <Label position={[x(d.t), -1.35, 0]} size={0.12} color="#475569">{d.t.toFixed(2)}</Label>
        </group>
      ))}
      <Label position={[-4.4, 0.45, 0]} size={0.14} color="#15803d" anchorX="left">admitted</Label>
      <Label position={[-4.4, -0.85, 0]} size={0.14} color="#dc2626" anchorX="left">rejected 429</Label>
      <Label position={[0, -1.9, 0]} size={0.16} color="#334155">{`${algo}: ${ok} of ${shown} admitted in 0.18 s`}</Label>
      <Label position={[0, -2.3, 0]} size={0.13} color="#475569">{algo === 'token bucket' ? 'capacity 5, refill 2/s: the burst is capped at 5' : 'limit 5 per 1 s window: 5 + 5 straddle the boundary'}</Label>
    </group>
  );
}
export function BucketMovie() {
  const [a, setA] = useState<Algo>('fixed window');
  return (
    <Movie3D key={a} duration={5} camera={[0, 0.2, 9.6]} caption={() => 'Ten requests in 0.18 s around a window boundary, run through each algorithm'}
      controls={<Pills label="Algorithm" options={['fixed window', 'token bucket'] as Algo[]} value={a} onChange={setA} />}>
      <BucketScene algo={a} />
    </Movie3D>
  );
}
