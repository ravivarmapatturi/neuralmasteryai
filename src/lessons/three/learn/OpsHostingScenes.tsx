/** Scenes for lc-llm-hosting-and-serving-patterns: memory sizing, cost vs utilization, prefix-aware routing. */
import { useMemo, useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Curve, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills } from './OpsKit';
import { costPerM, maxSeqs, memGiB, route } from './OpsHostingSim';

/* ---------- 1. memory vs concurrency ---------- */
const MF: Frame = { ox: -3.8, oy: -1.7, sx: 7.2 / 64, sy: 3.3 / 100, xMax: 64, yMax: 100 };
function MemScene({ ctx }: { ctx: number }) {
  const t = useSceneTime();
  const draw = seg(t, 0.2, 2.5);
  return (
    <group>
      <Plot2D f={MF} xTicks={[16, 32, 48, 64]} yTicks={[24, 40, 80]} xLabel="concurrent sequences at full context" yLabel="GiB needed" />
      <Curve f={MF} fn={(x) => memGiB(x, ctx)} draw={draw} color="#2563eb" />
      {[24, 40, 80].map((g) => (
        <group key={`g${g}`}>
          <Curve f={MF} fn={() => g} color="#94a3b8" dashed />
          {draw > 0.95 && <Ball position={fp(MF, maxSeqs(g, ctx), memGiB(maxSeqs(g, ctx), ctx))} r={0.09} color="#f59e0b" />}
          {draw > 0.95 && <Label position={fp(MF, 64, g + 4)} size={0.12} color="#475569" anchorX="right">{`${g} GB GPU: ${maxSeqs(g, ctx)} sequences`}</Label>}
        </group>
      ))}
      <Label position={[-1.2, 1.95, 0]} size={0.14} color="#334155">{`15 GiB of weights + ${((ctx * 131072) / 2 ** 30).toFixed(2)} GiB KV per sequence`}</Label>
    </group>
  );
}
export function HostMemMovie() {
  const [c, setC] = useState(8192);
  return (
    <Movie3D key={c} duration={3} camera={[0, 0.2, 9.6]} caption={() => '8B model in BF16 with GQA: concurrency, not weights, decides the GPU'}
      controls={<Pills label="Context" options={[2048, 8192, 32768]} value={c} onChange={setC} fmt={(v) => `${v / 1024}K tokens`} />}>
      <MemScene ctx={c} />
    </Movie3D>
  );
}

/* ---------- 2. cost vs utilization ---------- */
const CF: Frame = { ox: -3.6, oy: -1.7, sx: 7 / 100, sy: 3.3 / 3, xMin: 0, xMax: 100, yMax: 3 };
function CostScene() {
  const t = useSceneTime();
  const u = Math.max(10, seg(t, 0.2, 4) * 100);
  return (
    <group>
      <Plot2D f={CF} xTicks={[10, 25, 50, 75, 100]} yTicks={[1, 2, 3]} xLabel="utilization (%)" yLabel="$ per million output tokens" />
      <Curve f={CF} fn={(x) => costPerM(Math.max(0.09, x / 100))} from={9} to={u} color="#dc2626" />
      <Ball position={fp(CF, u, costPerM(u / 100))} r={0.1} color="#dc2626" />
      <Label position={[1.4, 1.9, 0]} size={0.16} color="#334155">{`${u.toFixed(0)}% busy → $${costPerM(u / 100).toFixed(2)} per M tokens`}</Label>
      <Label position={[1.4, 1.5, 0]} size={0.13} color="#475569">$2.50 per GPU-hour ÷ (2,500 tok/s × 3,600 × utilization)</Label>
    </group>
  );
}
export function HostCostMovie() {
  return (
    <Movie3D duration={4.5} camera={[0, 0.2, 9.6]} caption={() => 'A GPU bills every hour; only busy hours produce tokens'}>
      <CostScene />
    </Movie3D>
  );
}

/* ---------- 3. prefix-aware routing ---------- */
const TCOLS = ['#2563eb', '#16a34a', '#d97706', '#db2777', '#7c3aed', '#0891b2', '#65a30d', '#dc2626'];
function RouteScene({ policy }: { policy: 'round robin' | 'prefix-aware' }) {
  const t = useSceneTime();
  const res = useMemo(() => route(policy), [policy]);
  const k = Math.floor(seg(t, 0.2, 4.5) * res.trace.length + 0.001);
  return (
    <group>
      {[0, 1, 2, 3].map((rp) => <Label key={`r${rp}`} position={[-4.4, 1.2 - rp * 0.75, 0]} size={0.13} color="#334155" anchorX="left">{`replica ${rp}`}</Label>)}
      {res.trace.slice(0, k).map((q, i) => (
        <Ball key={`q${i}`} position={[-3.1 + i * 0.16, 1.2 - q.replica * 0.75, 0]} r={q.hit ? 0.075 : 0.06} color={q.hit ? TCOLS[q.tenant] : '#cbd5e1'} />
      ))}
      <Label position={[0, -1.75, 0]} size={0.16} color={res.hitRate > 0.5 ? '#15803d' : '#dc2626'}>{`4,000 requests: prefix cache hit ${(res.hitRate * 100).toFixed(1)}%, prefill ${(res.prefillPerReq * 1000).toFixed(0)} ms per request`}</Label>
      <Label position={[0, -2.15, 0]} size={0.13} color="#475569">coloured = cache hit (colour is the tenant), grey = 2,000-token prefix recomputed</Label>
    </group>
  );
}
export function RouteMovie() {
  const [p, setP] = useState<'round robin' | 'prefix-aware'>('round robin');
  return (
    <Movie3D key={p} duration={5} camera={[0, 0.2, 9.6]} caption={() => '8 tenants, 4 replicas, each replica can keep 2 tenants’ system prompts cached'}
      controls={<Pills label="Routing" options={['round robin', 'prefix-aware'] as const} value={p} onChange={setP} />}>
      <RouteScene policy={p} />
    </Movie3D>
  );
}
