/** LLM capacity estimation: GPU memory split into weights and KV slots, decode speed vs batch, and one request's timeline. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Curve, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills, Rule, Tile } from './CsxKit';
import { CASES, QWEN_72B, TRAFFIC, caseReport, peakOutTokS, prefillSeconds, servingPlan, type CaseName } from './CsxCapacitySim';

const CASE_NAMES = Object.keys(CASES) as CaseName[];
function MemoryScene({ c }: { c: CaseName }) {
  const t = useSceneTime();
  const r = caseReport(c), p = r.p;
  const sx = 8.0 / 300, x0 = -4.0, y = 0.6;
  const wW = p.weightsGb * sx * seg(t, 0, 0.8);
  const kvGb = p.fits ? p.batch * p.kvPerSeqGb : 0;
  const kW = kvGb * sx * seg(t, 0.8, 1.8);
  const slots = p.fits ? Math.min(p.batch, Math.floor(p.batch * seg(t, 0.8, 1.8))) : 0;
  return (
    <group>
      {Array.from({ length: r.n }, (_, g) => (
        <group key={`g${g}`}>
          <Tile x={x0 + (g + 0.5) * 72 * sx} y={y} w={72 * sx - 0.04} h={0.9} color="#f1f5f9" z={-0.06} />
          <Label position={[x0 + (g + 0.5) * 72 * sx, y + 0.72, 0]} size={0.12} color="#64748b">{`GPU ${g + 1} (72 GB)`}</Label>
        </group>
      ))}
      {wW > 0.01 && <Tile x={x0 + wW / 2} y={y} w={wW} h={0.6} color={p.fits ? '#3b82f6' : '#dc2626'} text={wW > 1 ? `${p.weightsGb.toFixed(1)} GB` : undefined} textColor="#ffffff" size={0.12} />}
      {kW > 0.01 && <Tile x={x0 + p.weightsGb * sx + kW / 2} y={y} w={kW} h={0.6} color="#f59e0b" text={kW > 1.0 ? `${slots} slots` : undefined} size={0.12} />}
      {p.fits && Array.from({ length: Math.floor(slots / 10) }, (_, k) => (
        <Rule key={`s${k}`} a={[x0 + (p.weightsGb + (k + 1) * 10 * p.kvPerSeqGb) * sx, y - 0.3]} b={[x0 + (p.weightsGb + (k + 1) * 10 * p.kvPerSeqGb) * sx, y - 0.42]} color="#92400e" />
      ))}
      <Rule a={[x0 + p.memoryGb * sx, y + 0.6]} b={[x0 + p.memoryGb * sx, y - 0.6]} color="#1e293b" width={3} />
      <Label position={[x0, -0.28, 0]} size={0.12} color="#475569" anchorX="left">blue = weights, amber = KV cache slots, black bar = usable memory</Label>
      <Label position={[0, -0.72, 0]} size={0.15} color="#1e293b">{`one 2,300-token conversation holds ${p.kvPerSeqGb.toFixed(2)} GB of KV cache (ticks every 10)`}</Label>
      <Label position={[0, -1.2, 0]} size={0.17} color={p.fits ? '#15803d' : '#dc2626'}>
        {p.fits ? `${c}: batch ${p.batch}, ${p.perUser.toFixed(0)} tok/s per user, ${Math.round(p.total).toLocaleString('en-US')} tok/s total` : `${c}: weights ${p.weightsGb.toFixed(1)} GB > ${p.memoryGb} GB usable — does not fit`}
      </Label>
      {p.fits && <Label position={[0, -1.65, 0]} size={0.14} color="#475569">{`peak demand ${Math.round(peakOutTokS).toLocaleString('en-US')} output tok/s → ${r.replicas} replica, $${r.dollarsPerM.toFixed(2)} per M output tokens at $2.50/GPU-h`}</Label>}
    </group>
  );
}
export function MemoryMovie() {
  const [c, setC] = useState<CaseName>('72B FP8 ×2');
  return (
    <Movie3D key={c} duration={2.2} camera={[0, 0, 10.4]} caption={() => 'GPU memory: weights, then KV cache slots'}
      controls={<Pills label="Deployment" options={CASE_NAMES} value={c} onChange={setC} />}>
      <MemoryScene c={c} />
    </Movie3D>
  );
}

const P72 = servingPlan(QWEN_72B, 2, 2300, 1);
const UF: Frame = { ox: -4.0, oy: -1.2, sx: 3.2 / 100, sy: 2.6 / 100, xMin: 0, xMax: 100, yMin: 0, yMax: 100 };
const TF: Frame = { ox: 0.8, oy: -1.2, sx: 3.2 / 100, sy: 2.6 / 5000, xMin: 0, xMax: 100, yMin: 0, yMax: 5000 };
function BatchScene() {
  const t = useSceneTime();
  if (!P72.fits) return null;
  const b = Math.max(1, Math.min(P72.batch, Math.round(t * 30)));
  const per = 1 / P72.stepAt(b), tot = b / P72.stepAt(b);
  return (
    <group>
      <Plot2D f={UF} xTicks={[50, 100]} yTicks={[50, 100]} xLabel="batch" yLabel="tok/s per user" />
      <Curve f={UF} fn={(x) => 1 / P72.stepAt(x)} from={1} to={b} color="#2563eb" />
      <Ball position={fp(UF, b, per, 0.05)} r={0.1} color="#2563eb" />
      <Plot2D f={TF} xTicks={[50, 100]} yTicks={[2500, 5000]} xLabel="batch" yLabel="tok/s total" />
      <Curve f={TF} fn={(x) => x / P72.stepAt(x)} from={1} to={b} color="#16a34a" />
      <Ball position={fp(TF, b, tot, 0.05)} r={0.1} color="#16a34a" />
      <Label position={[0, -2.35, 0]} size={0.15} color="#1e293b">{`72B FP8 on 2 GPUs, batch ${b}: step ${(P72.stepAt(b) * 1000).toFixed(1)} ms, ${per.toFixed(0)} tok/s each, ${Math.round(tot).toLocaleString('en-US')} total`}</Label>
    </group>
  );
}
export function BatchMovie() {
  return (
    <Movie3D duration={3.4} camera={[0, 0, 10.4]} caption={() => 'Each decode step reads weights + KV caches'}>
      <BatchScene />
    </Movie3D>
  );
}

function TimelineScene({ load }: { load: 'alone' | 'full load' }) {
  const t = useSceneTime();
  if (!P72.fits) return null;
  const pre = prefillSeconds(QWEN_72B, 2, TRAFFIC.prompt), rate = load === 'alone' ? P72.alone : P72.perUser;
  const dec = TRAFFIC.output / rate, sx = 8 / 7.5, x0 = -4.0;
  const now = t * 2.2;
  const pw = Math.min(pre, now) * sx, dw = Math.max(0, Math.min(dec, now - pre)) * sx;
  const toks = Math.floor(Math.max(0, Math.min(dec, now - pre)) * rate);
  return (
    <group>
      {pw > 0.01 && <Tile x={x0 + pw / 2} y={0.6} w={pw} h={0.6} color="#dc2626" />}
      {dw > 0.01 && <Tile x={x0 + pre * sx + dw / 2} y={0.6} w={dw} h={0.6} color="#3b82f6" text={dw > 1.2 ? `decode: ${toks} / 300 tokens` : undefined} textColor="#ffffff" size={0.13} />}
      <Label position={[x0, 1.2, 0]} size={0.13} color="#dc2626" anchorX="left">{`prefill ${pre.toFixed(2)} s (compute-bound) = time to first token`}</Label>
      {[0, 2, 4, 6].map((s) => <Label key={`t${s}`} position={[x0 + s * sx, -0.0, 0]} size={0.12} color="#64748b">{`${s} s`}</Label>)}
      <Label position={[0, -0.9, 0]} size={0.17} color="#1e293b">{`${load}: ${rate.toFixed(0)} tok/s → answer done at ${(pre + dec).toFixed(1)} s`}</Label>
      <Label position={[0, -1.4, 0]} size={0.13} color="#475569">2,000-token prompt in one pass; 300 output tokens one step at a time (memory-bound)</Label>
    </group>
  );
}
export function TimelineMovie() {
  const [load, setLoad] = useState<'alone' | 'full load'>('alone');
  return (
    <Movie3D key={load} duration={3.6} camera={[0, 0, 10.4]} caption={() => 'One request: prefill, then decode'}
      controls={<Pills label="Server" options={['alone', 'full load'] as const} value={load} onChange={setLoad} fmt={(v) => (v === 'alone' ? 'only user' : 'batch of 94')} />}>
      <TimelineScene load={load} />
    </Movie3D>
  );
}
