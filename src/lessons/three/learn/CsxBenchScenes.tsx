/** Model benchmarking: unequal records vs a frozen matrix, percentiles with warm-up, and a gated decision record. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Bars, Matrix } from '../mech';
import { Label } from '../parts';
import { Pills, Rule, Tile } from './CsxKit';
import { CONCS, LIMITS, decide, latencies, matrix, unequal } from './CsxBenchSim';

type View = 'as reported' | 'same matrix';
function MatrixScene({ view }: { view: View }) {
  const t = useSceneTime();
  if (view === 'as reported') {
    const u = unequal();
    return (
      <group>
        <Bars values={[u.a.perUserTokS, u.b.perUserTokS]} labels={['small-int8', 'large-fp16']} x={-1.6} y={-1.3} width={0.9} gap={0.8} maxH={2.6} scaleMax={120} colors={['#3b82f6', '#a855f7']} grow={Math.min(1, t * 1.5)} fmt={(v) => `${v.toFixed(0)} tok/s`} />
        <Label position={[2.4, 1.0, 0]} size={0.14} color="#2563eb">small: 128-token prompts, concurrency 1</Label>
        <Label position={[2.4, 0.6, 0]} size={0.14} color="#7c3aed">large: 2,048-token prompts, concurrency 32</Label>
        <Label position={[2.4, -0.1, 0]} size={0.15} color="#dc2626">different jobs: the gap is the workload,</Label>
        <Label position={[2.4, -0.45, 0]} size={0.15} color="#dc2626">not the model</Label>
        <Label position={[-1.6, -1.95, 0]} size={0.13} color="#475569">per-user output speed, toy serving model</Label>
      </group>
    );
  }
  const m = matrix();
  return (
    <group>
      <group scale={seg(t, 0, 0.8)}>
        <Matrix data={m.map((r) => r.map((c) => c.ratio))} x={0.4} y={0.1} cell={0.85} heat colLabels={CONCS.map((c) => `conc ${c}`)} rowLabels={m.map((r) => `in/out ${r[0].label}`)} fmt={(v) => `${v.toFixed(2)}x`} />
      </group>
      <Label position={[0.4, -2.05, 0]} size={0.14} color="#1e293b">large-fp16 end-to-end latency ÷ small-int8, same 12 cells for both</Label>
      <Label position={[0.4, -2.4, 0]} size={0.13} color="#475569">small wins every cell, but by 1.63x alone and only 1.06x at concurrency 64</Label>
    </group>
  );
}
export function MatrixMovie() {
  const [v, setV] = useState<View>('as reported');
  return (
    <Movie3D key={v} duration={1.6} camera={[0, 0, 10.4]} caption={() => 'Two candidates on one frozen workload'}
      controls={<Pills label="Comparison" options={['as reported', 'same matrix'] as View[]} value={v} onChange={setV} />}>
      <MatrixScene view={v} />
    </Movie3D>
  );
}

function PctScene({ discard }: { discard: boolean }) {
  const t = useSceneTime();
  const l = latencies(discard);
  const bins = Array(14).fill(0) as number[];
  l.xs.forEach((v) => { bins[Math.min(13, Math.floor(v / 200))]++; });
  const sx = 8.0 / 2800, x0 = -4.0;
  const marks = [
    { name: 'mean', v: l.mean, c: '#64748b', y: 1.85 },
    { name: 'p50', v: l.p50, c: '#16a34a', y: 1.55 },
    { name: 'p95', v: l.p95, c: '#f59e0b', y: 1.25 },
    { name: 'p99', v: l.p99, c: '#dc2626', y: 1.25 },
  ];
  const g = seg(t, 0, 1);
  return (
    <group>
      {bins.map((b, k) => (
        <Tile key={`b${k}`} x={x0 + (k + 0.5) * 200 * sx} y={-1.3 + (b / 100) * 2.6 * g / 2} w={200 * sx - 0.04} h={Math.max(0.02, (b / 100) * 2.6 * g)} color="#93c5fd" />
      ))}
      {[0, 700, 1400, 2100, 2800].map((v) => <Label key={`x${v}`} position={[x0 + v * sx, -1.55, 0]} size={0.12} color="#64748b">{`${v}`}</Label>)}
      <Label position={[0, -1.9, 0]} size={0.13} color="#475569">{`latency (ms) of ${l.n} requests`}</Label>
      {g >= 1 && marks.map((m) => (
        <group key={m.name}>
          <Rule a={[x0 + m.v * sx, 1.1]} b={[x0 + m.v * sx, -1.3]} color={m.c} width={2.5} />
          <Label position={[x0 + m.v * sx, m.y, 0]} size={0.12} color={m.c}>{`${m.name} ${Math.round(m.v)}`}</Label>
        </group>
      ))}
      <Label position={[0, -2.35, 0]} size={0.14} color="#1e293b">{discard ? 'first 20 warm-up requests discarded' : 'warm-up requests (compilation, cold caches) included'}</Label>
    </group>
  );
}
export function PctMovie() {
  const [d, setD] = useState(false);
  return (
    <Movie3D key={String(d)} duration={1.6} camera={[0, 0, 10.4]} caption={() => '200 requests: mean vs percentiles'}
      controls={<Pills label="Warm-up" options={['keep warm-up', 'discard 20']} value={d ? 'discard 20' : 'keep warm-up'} onChange={(v) => setD(v === 'discard 20')} />}>
      <PctScene discard={d} />
    </Movie3D>
  );
}

const GATES = [
  { k: 'quality', title: 'quality', lim: LIMITS.quality, max: 1, better: 'high', fmt: (v: number) => v.toFixed(2) },
  { k: 'p95_ttft_ms', title: 'p95 TTFT', lim: LIMITS.p95_ttft_ms, max: 1000, better: 'low', fmt: (v: number) => `${v} ms` },
  { k: 'p95_tpot_ms', title: 'p95 TPOT', lim: LIMITS.p95_tpot_ms, max: 50, better: 'low', fmt: (v: number) => `${v} ms` },
  { k: 'cost', title: 'cost', lim: LIMITS.cost, max: 0.6, better: 'low', fmt: (v: number) => `$${v.toFixed(2)}` },
] as const;
function GateScene({ q }: { q: number }) {
  const t = useSceneTime();
  const d = decide(q);
  const names = ['small-int8', 'large-fp16'] as const;
  return (
    <group>
      {GATES.map((g, gi) => {
        const gx = -3.3 + gi * 2.2;
        return (
          <group key={g.k}>
            <Label position={[gx, 2.05, 0]} size={0.13} color="#334155">{g.title}</Label>
            <Label position={[gx, 1.8, 0]} size={0.12} color="#dc2626">{`limit ${g.better === 'high' ? '≥' : '≤'} ${g.fmt(g.lim)}`}</Label>
            {names.map((n, ni) => {
              const v = d.results[n][g.k], ok = g.better === 'high' ? v >= g.lim : v <= g.lim;
              const h = (v / g.max) * 2.4 * Math.min(1, t * 1.4);
              return (
                <group key={`${g.k}${n}`}>
                  <Tile x={gx - 0.4 + ni * 0.8} y={-1.2 + h / 2} w={0.6} h={Math.max(0.02, h)} color={ok ? (ni ? '#a855f7' : '#3b82f6') : '#ef4444'} />
                  <Label position={[gx - 0.4 + ni * 0.8, -1.2 + Math.max(h, (g.lim / g.max) * 2.4) + 0.17 + ni * 0.24, 0]} size={0.12} color="#334155">{g.fmt(v)}</Label>
                </group>
              );
            })}
            <Rule a={[gx - 0.8, -1.2 + (g.lim / g.max) * 2.4]} b={[gx + 0.8, -1.2 + (g.lim / g.max) * 2.4]} color="#dc2626" width={2} dashed />
          </group>
        );
      })}
      <Label position={[-3.9, -1.5, 0]} size={0.13} color="#2563eb" anchorX="left">blue = small-int8</Label>
      <Label position={[-1.9, -1.5, 0]} size={0.13} color="#7c3aed" anchorX="left">purple = large-fp16, red bar = fails its gate (dashed limit)</Label>
      <Label position={[0, -2.05, 0]} size={0.17} color="#1e293b">{`passes every gate: ${d.eligible.join(', ')} → decision ${d.decision} (cheapest eligible)`}</Label>
    </group>
  );
}
export function GateMovie() {
  const [q, setQ] = useState(0.87);
  return (
    <Movie3D key={q} duration={1.4} camera={[0, 0, 10.4]} caption={() => 'Gates first, then the cheapest that passes'}
      controls={<Pills label="small-int8 quality" options={[0.87, 0.89]} value={q} onChange={setQ} fmt={(v) => `small quality ${v}`} />}>
      <GateScene q={q} />
    </Movie3D>
  );
}
