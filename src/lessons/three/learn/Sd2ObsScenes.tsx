/** Observability companion: the denominator, latency distributions and sampled traces, all computed from one population. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Sd2Bar, Sd2Dot, Sd2Pills } from './Sd2Kit';
import { BAD, fleetP99, GOOD, LATENCIES, latencyStats, missAll, sampleTrials, successRatio } from './Sd2ObsModel';
import { sd2Pct } from './Sd2Util';

/* ---------- 1. population ---------- */
function PopulationScene({ filtered }: { filtered: boolean }) {
  const t = useSceneTime();
  const fade = filtered ? 1 - seg(t, 0.8, 1.8) : 1;
  const COLS = 50;
  return (
    <group>
      {Array.from({ length: GOOD + BAD }, (_, i) => {
        const bad = i >= GOOD;
        if (bad && fade < 0.05) return null;
        const x = -4.0 + (i % COLS) * 0.163, y = 1.7 - Math.floor(i / COLS) * 0.15;
        return <mesh key={`p${i}`} position={[x, y, 0]} scale={bad ? fade : 1}><boxGeometry args={[0.12, 0.11, 0.05]} /><meshStandardMaterial color={bad ? '#ef4444' : '#86efac'} /></mesh>;
      })}
      <Label position={[0, -1.55, 0]} size={0.15} color="#334155">{filtered ? `dashboard counts only successful requests: ${GOOD} of ${GOOD}` : `${GOOD + BAD} eligible attempts: ${GOOD} good, ${BAD} failed`}</Label>
      <Label position={[0, -2.0, 0]} size={0.18} color={filtered ? '#b91c1c' : '#15803d'}>{`success rate shown: ${sd2Pct(successRatio(!filtered))}`}</Label>
    </group>
  );
}
export function Sd2PopulationMovie() {
  const [f, setF] = useState(false);
  return (
    <Movie3D key={String(f)} duration={2.2} camera={[0, 0.2, 9.6]} caption={() => 'Every square is one user attempt; the denominator decides what the dashboard can see'}
      controls={<Sd2Pills label="Denominator" options={['all', 'ok']} value={f ? 'ok' : 'all'} onChange={(o) => setF(o === 'ok')} names={(o) => (o === 'all' ? 'all eligible attempts' : 'successes only')} />}>
      <PopulationScene filtered={f} />
    </Movie3D>
  );
}

/* ---------- 2. latency distribution ---------- */
const BUCKETS = [10, 200, 1000];
function LatencyScene({ all }: { all: boolean }) {
  const t = useSceneTime();
  const g = seg(t, 0.2, 1.4);
  const s = latencyStats(all);
  const xs = all ? LATENCIES : LATENCIES.slice(0, GOOD);
  const F = fleetP99();
  return (
    <group>
      {BUCKETS.map((b, i) => {
        const n = xs.filter((v) => v === b).length;
        return <Sd2Bar key={`b${b}`} x={-3.4 + i * 1.5} base={-1.3} h={Math.sqrt(n / 900) * 2.6 * g} w={1.0} color={b === 1000 ? '#f87171' : '#60a5fa'} top={`${n}`} bottom={`${b} ms`} sub={b === 1000 ? 'timeouts' : undefined} />;
      })}
      <group position={[2.6, 1.3, 0]}>
        <Label position={[0, 0.4, 0]} size={0.15} color="#0f172a">{`n = ${s.n}`}</Label>
        <Label position={[0, 0, 0]} size={0.15} color="#334155">{`mean ${s.mean.toFixed(1)} ms`}</Label>
        <Label position={[0, -0.4, 0]} size={0.15} color="#334155">{`p50 ${s.p50} ms`}</Label>
        <Label position={[0, -0.8, 0]} size={0.15} color={all ? '#b91c1c' : '#334155'}>{`p99 ${s.p99} ms`}</Label>
      </group>
      <Label position={[2.6, -0.5, 0]} size={0.12} color="#475569">{`fleet p99: avg of instance p99s = ${F.averaged} ms`}</Label>
      <Label position={[2.6, -0.8, 0]} size={0.12} color="#475569">{`merged histogram = ${F.merged} ms`}</Label>
      <Label position={[-1.9, 2.0, 0]} size={0.12} color="#475569">bar height ∝ √count so the tail stays visible</Label>
    </group>
  );
}
export function Sd2LatencyHistMovie() {
  const [all, setAll] = useState(true);
  return (
    <Movie3D key={String(all)} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => 'A histogram keeps the slow tail a mean hides; dropping timeouts makes everything look fast'}
      controls={<Sd2Pills label="Population" options={['all', 'ok']} value={all ? 'all' : 'ok'} onChange={(o) => setAll(o === 'all')} names={(o) => (o === 'all' ? 'all attempts' : 'drop failed attempts')} />}>
      <LatencyScene all={all} />
    </Movie3D>
  );
}

/* ---------- 3. trace sampling ---------- */
function SampleScene({ p }: { p: number }) {
  const t = useSceneTime();
  const res = useMemo(() => sampleTrials(p), [p]);
  const show = Math.floor(seg(t, 0.2, 3.5) * res.rows.length);
  return (
    <group>
      <Label position={[-4.3, 1.95, 0]} size={0.13} color="#475569" anchorX="left">each row = one incident with 20 failed requests; filled = trace kept</Label>
      {res.rows.slice(0, show).map((row, i) => {
        const any = row.some(Boolean);
        return (
          <group key={`r${i}`}>
            {row.map((kept, j) => <Sd2Dot key={`d${j}`} p={[-3.9 + j * 0.3, 1.5 - i * 0.3, 0]} r={kept ? 0.1 : 0.06} color={kept ? '#2563eb' : '#fca5a5'} />)}
            <Label position={[2.4, 1.5 - i * 0.3, 0]} size={0.12} color={any ? '#1d4ed8' : '#b91c1c'} anchorX="left">{any ? 'an error trace exists' : 'no error trace at all'}</Label>
          </group>
        );
      })}
      <Label position={[0, -1.75, 0]} size={0.15} color="#0f172a">{`chance no failure is traced: (1 − ${p})^${BAD} = ${sd2Pct(missAll(p))}; simulated over 2,000 incidents: ${sd2Pct(res.empiricalNone)}`}</Label>
    </group>
  );
}
export function Sd2SamplingMovie() {
  const [p, setP] = useState(0.01);
  return (
    <Movie3D key={p} duration={3.8} camera={[0, 0.2, 9.6]} caption={() => 'Head sampling: “no error trace” is weak evidence of “no errors”'}
      controls={<Sd2Pills label="Sampling probability" options={[0.01, 0.1]} value={p} onChange={setP} names={(v) => `sample ${v * 100}%`} />}>
      <SampleScene p={p} />
    </Movie3D>
  );
}
