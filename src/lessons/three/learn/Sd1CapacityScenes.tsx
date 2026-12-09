/** Capacity estimation: Little's law in-flight requests, and storage vs bandwidth budgets. */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Ball, Bars } from '../mech';
import { Label } from '../parts';
import { Pills } from './Sd1Kit';
import { littleInFlight } from './Sd1Sim';

const PER_BALL = 40;
function LittleScene({ ms }: { ms: number }) {
  const t = useSceneTime();
  const L = littleInFlight(6000, ms / 1000);
  const balls = Math.round(L / PER_BALL);
  const show = Math.min(balls, Math.floor(t * 60));
  return (
    <group>
      {Array.from({ length: show }, (_, i) => (
        <Ball key={`f${i}`} position={[-4.1 + (i % 20) * 0.43, 1.5 - Math.floor(i / 20) * 0.43, 0]} r={0.15} color={ms > 100 ? '#ef4444' : '#3b82f6'} />
      ))}
      <Label position={[0, -1.4, 0]} size={0.18} color="#334155">{`in flight = 6,000 req/s × ${ms / 1000} s = ${L.toLocaleString('en-US')} requests`}</Label>
      <Label position={[0, -1.85, 0]} size={0.14} color="#475569">{`each ball = ${PER_BALL} open requests holding a socket, memory and maybe a DB pool slot`}</Label>
    </group>
  );
}
export function LittleMovie() {
  const [ms, setMs] = useState(80);
  return (
    <Movie3D key={ms} duration={2.4} camera={[0, 0.2, 9.6]} caption={() => "Little's law: average in-flight work = arrival rate × average time in system"}
      controls={<Pills label="Average latency" options={[80, 800]} value={ms} onChange={setMs} fmt={(v) => `${v} ms`} />}>
      <LittleScene ms={ms} />
    </Movie3D>
  );
}

/* ---------- storage vs network: they scale with different inputs ---------- */
export function budgets(responseBytes: number, retentionDays: number) {
  const logicalGB = (1e6 * retentionDays * 500) / 1e9;
  return { logicalGB, threeCopyGB: logicalGB * 3, peakMBps: (6000 * responseBytes) / 1e6, peakMbps: (6000 * responseBytes * 8) / 1e6 };
}
function BudgetScene({ resp, days }: { resp: number; days: number }) {
  const t = useSceneTime();
  const b = budgets(resp, days);
  return (
    <group>
      <Bars values={[b.logicalGB, b.threeCopyGB]} labels={['logical GB', '3 copies GB']} x={-2.3} y={-1.4} width={0.8} gap={0.6} maxH={2.6} scaleMax={600} colors={['#60a5fa', '#2563eb']} grow={Math.min(1, t)} fmt={(v) => v.toFixed(1)} />
      <Bars values={[b.peakMBps, b.peakMbps]} labels={['MB/s', 'Mbit/s']} x={2.3} y={-1.4} width={0.8} gap={0.6} maxH={2.6} scaleMax={80} colors={['#fbbf24', '#f97316']} grow={Math.min(1, t)} fmt={(v) => v.toFixed(1)} />
      <Label position={[-2.3, -2.1, 0]} size={0.13} color="#475569">{`1 M links/day × 500 B × ${days} days`}</Label>
      <Label position={[2.3, -2.1, 0]} size={0.13} color="#475569">{`6,000 redirects/s × ${resp} B`}</Label>
    </group>
  );
}
export function StorageMovie() {
  const [k, setK] = useState('365 d, 800 B');
  const [days, resp] = k === '365 d, 800 B' ? [365, 800] : k === '365 d, 1600 B' ? [365, 1600] : [30, 800];
  return (
    <Movie3D key={k} duration={1.5} camera={[0, 0.2, 9.6]} caption={() => 'Storage follows retention; bandwidth follows response size and rate'}
      controls={<Pills label="Assumptions" options={['365 d, 800 B', '365 d, 1600 B', '30 d, 800 B']} value={k} onChange={setK} />}>
      <BudgetScene resp={resp} days={days} />
    </Movie3D>
  );
}
