/** Token accounting: a cached vs uncached cost ledger, a burn-velocity breaker, and TTFT prefill vs decode. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Curve, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills, Rule, Tile } from './CsxKit';
import { CEILING, TURNS, burn, latency, ledger, turnCost, type CacheMode } from './CsxLedgerSim';

const BUCKET = [
  { k: 'raw', c: '#3b82f6', name: 'uncached input' },
  { k: 'read', c: '#16a34a', name: 'cache read' },
  { k: 'write', c: '#f59e0b', name: 'cache write' },
  { k: 'out', c: '#dc2626', name: 'output' },
] as const;
function LedgerScene({ mode }: { mode: CacheMode }) {
  const t = useSceneTime();
  const l = ledger(mode);
  const n = Math.min(TURNS, Math.floor(t * 4) + 1);
  const sy = 2.8 / 0.07, y0 = -1.4;
  let run = 0;
  return (
    <group>
      {l.rows.slice(0, n).map((r) => {
        const x = -3.6 + (r.turn - 1) * 0.62;
        let y = y0;
        run += r.cost;
        return (
          <group key={`t${r.turn}`}>
            {BUCKET.map((b) => {
              const c = turnCost(b.k === 'raw' ? r.raw : 0, b.k === 'read' ? r.read : 0, b.k === 'write' ? r.write : 0, b.k === 'out' ? r.out : 0);
              const h = c * sy, cy = y + h / 2; y += h;
              return h > 0.005 ? <Tile key={b.k} x={x} y={cy} w={0.48} h={h} color={b.c} /> : null;
            })}
            <Label position={[x, -1.65, 0]} size={0.12} color="#64748b">{String(r.turn)}</Label>
          </group>
        );
      })}
      <Label position={[-0.8, -1.95, 0]} size={0.12} color="#475569">turn (each bar = that turn's cost; height scale $0.07)</Label>
      {BUCKET.map((b, i) => (
        <group key={`lg${b.k}`}>
          <Ball position={[2.9, 1.6 - i * 0.35, 0]} r={0.08} color={b.c} />
          <Label position={[3.05, 1.6 - i * 0.35, 0]} size={0.12} color="#334155" anchorX="left">{b.name}</Label>
        </group>
      ))}
      <Label position={[3.4, 0.0, 0]} size={0.15} color="#1e293b">{`running total $${run.toFixed(4)}`}</Label>
      {n === TURNS && <Label position={[3.4, -0.4, 0]} size={0.14} color="#475569">{`cache hit ratio ${(l.hitRatio * 100).toFixed(1)}%`}</Label>}
    </group>
  );
}
export function LedgerMovie() {
  const [m, setM] = useState<CacheMode>('incremental caching');
  return (
    <Movie3D key={m} duration={2.8} camera={[0, 0.2, 9.6]} caption={() => 'A 10-turn agent session priced bucket by bucket at $3 / $0.30 / $3.75 / $15 per million'}
      controls={<Pills label="Caching" options={['no caching', 'incremental caching', 'timestamp in prompt'] as CacheMode[]} value={m} onChange={setM} />}>
      <LedgerScene mode={m} />
    </Movie3D>
  );
}

const BF: Frame = { ox: -3.6, oy: -1.4, sx: 6.6 / 12, sy: 3.0 / 3.5, xMin: 0, xMax: 12, yMin: 0, yMax: 3.5 };
function BurnScene({ breaker }: { breaker: boolean }) {
  const t = useSceneTime();
  const b = burn(breaker);
  const n = Math.min(12, Math.floor(t * 4) + 1);
  return (
    <group>
      <Plot2D f={BF} xTicks={[3, 6, 9, 12]} yTicks={[1, 2, 3]} xLabel="turn" yLabel="$ per minute" />
      <Rule a={[fp(BF, 0, CEILING)[0], fp(BF, 0, CEILING)[1]]} b={[fp(BF, 12, CEILING)[0], fp(BF, 12, CEILING)[1]]} color="#dc2626" width={2} dashed />
      <Label position={fp(BF, 12.2, CEILING)} size={0.12} color="#dc2626" anchorX="left">ceiling $2/min</Label>
      {b.out.slice(0, n).map((o) => (
        <Ball key={`o${o.turn}`} position={fp(BF, o.turn, o.f, 0.05)} r={0.09} color={o.halted ? '#cbd5e1' : o.f > CEILING ? '#dc2626' : '#2563eb'} />
      ))}
      <Label position={[0.0, 1.85, 0]} size={0.14} color="#1e293b">{`spend so far $${b.out[n - 1].cum.toFixed(3)}${b.out[n - 1].halted ? ' (agent halted)' : ''}`}</Label>
      {n === 12 && <Label position={[0, -2.35, 0]} size={0.14} color="#475569">{breaker ? `breaker tripped after turn ${b.trippedAt}: BURN_VELOCITY_EXCEEDED` : 'no breaker: the runaway loop keeps billing every turn'}</Label>}
    </group>
  );
}
export function BurnMovie() {
  const [br, setBr] = useState(false);
  return (
    <Movie3D key={String(br)} duration={3.2} camera={[0, 0.2, 9.6]} caption={() => 'From turn 6 the agent loops: 60,000 tokens every 8 seconds'}
      controls={<Pills label="Breaker" options={['breaker off', 'breaker on']} value={br ? 'breaker on' : 'breaker off'} onChange={(v) => setBr(v === 'breaker on')} />}>
      <BurnScene breaker={br} />
    </Movie3D>
  );
}

const LF: Frame = { ox: -3.6, oy: -1.4, sx: 6.6 / 10, sy: 3.0 / 2.4, xMin: 0, xMax: 10, yMin: 0, yMax: 2.4 };
function TtftScene() {
  const t = useSceneTime();
  const d = seg(t, 0, 1.6);
  return (
    <group>
      <Plot2D f={LF} xTicks={[2, 4, 6, 8, 10]} yTicks={[1, 2]} xLabel="turn" yLabel="time to first token (s)" />
      <Curve f={LF} fn={(x) => latency(false, Math.max(1, Math.round(x))).ttft} from={1} to={10} draw={d} color="#dc2626" samples={90} />
      <Curve f={LF} fn={(x) => latency(true, Math.max(1, Math.round(x))).ttft} from={1} to={10} draw={d} color="#16a34a" samples={90} />
      <Label position={fp(LF, 10.2, latency(false, 10).ttft)} size={0.12} color="#dc2626" anchorX="left">{`no cache ${latency(false, 10).ttft.toFixed(2)} s`}</Label>
      <Label position={fp(LF, 10.2, latency(true, 10).ttft + 0.15)} size={0.12} color="#16a34a" anchorX="left">{`cached ${latency(true, 10).ttft.toFixed(2)} s`}</Label>
      <Label position={[0, -2.3, 0]} size={0.13} color="#475569">{`prefill 8,000 tok/s on uncached tokens + 0.05 s queue; decode of 250 tokens adds ${latency(true, 1).decode.toFixed(1)} s either way`}</Label>
    </group>
  );
}
export function TtftMovie() {
  return (
    <Movie3D duration={2} camera={[0, 0.2, 9.6]} caption={() => 'TTFT grows with uncached context; cached prefixes skip prefill'}>
      <TtftScene />
    </Movie3D>
  );
}
