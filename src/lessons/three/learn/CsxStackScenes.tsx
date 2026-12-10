/** Technology ecosystem map: a request descending the layer stack, availability of a serial path, sync vs queued backend. */
import { useState } from 'react';
import Movie3D, { useSceneTime } from '../Movie3D';
import { Ball } from '../mech';
import { Label } from '../parts';
import { Pills, Tile } from './CsxKit';
import { LAYERS, availability, burst, trace, type Mode, type Path } from './CsxStackSim';

const LCOL = ['#f472b6', '#60a5fa', '#a78bfa', '#34d399', '#fbbf24', '#fb923c', '#ef4444', '#94a3b8'];
const ly = (i: number) => 1.75 - i * 0.5;
function StackScene({ path }: { path: Path }) {
  const t = useSceneTime();
  const tr = trace(path);
  const k = Math.min(tr.hops.length, t * 2.2);
  const at = Math.floor(k);
  let cum = 0;
  return (
    <group rotation={[-0.18, 0.28, 0]} position={[-0.9, 0, 0]}>
      {tr.hops.map((h, i) => {
        const before = cum; cum += h.ms;
        const reached = i < k;
        return (
          <group key={h.name}>
            <mesh position={[0, ly(i), 0]}>
              <boxGeometry args={[4.2, 0.36, 1.4]} />
              <meshPhysicalMaterial color={LCOL[i]} transparent opacity={h.skipped ? 0.2 : reached ? 0.95 : 0.45} clearcoat={0.6} roughness={0.4} />
            </mesh>
            <Label position={[0, ly(i), 0.75]} size={0.14} color="#0f172a">{h.name}</Label>
            {reached && <Label position={[2.4, ly(i), 0.75]} size={0.13} color={h.skipped ? '#94a3b8' : '#334155'} anchorX="left">{h.skipped ? 'skipped' : `+${h.ms} ms → ${before + h.ms}`}</Label>}
          </group>
        );
      })}
      {at < tr.hops.length && <Ball position={[-1.6, ly(Math.min(tr.hops.length - 1, k)), 0.85]} r={0.16} color="#1e293b" glow={1} />}
      {k >= tr.hops.length && <Label position={[0.6, -2.35, 0.8]} size={0.16} color="#1e293b">{`${path}: ${tr.total} ms end to end`}</Label>}
    </group>
  );
}
export function StackMovie() {
  const [p, setP] = useState<Path>('full RAG answer');
  return (
    <Movie3D key={p} duration={4.2} camera={[0, 0.2, 9.6]} caption={() => 'One chat request descends the stack; each layer adds its time'}
      controls={<Pills label="Request" options={['full RAG answer', 'cache hit'] as Path[]} value={p} onChange={setP} />}>
      <StackScene path={p} />
    </Movie3D>
  );
}

function AvailScene({ red }: { red: boolean }) {
  const t = useSceneTime();
  const a = availability(red);
  const k = Math.min(LAYERS.length, Math.floor(t * 3) + 1);
  const running = a.per.slice(0, k).reduce((p, v) => p * v, 1);
  return (
    <group>
      {LAYERS.map((l, i) => {
        const x = -3.9 + i * 1.11, on = i < k;
        return (
          <group key={l.name}>
            {red && <Ball position={[x, 0.95, 0]} r={0.2} color={on ? LCOL[i] : '#e2e8f0'} />}
            <Ball position={[x, 0.45, 0]} r={0.2} color={on ? LCOL[i] : '#e2e8f0'} />
            <Label position={[x, -0.05, 0]} size={0.11} color="#334155">{l.name.split(' ')[0]}</Label>
            <Label position={[x, -0.35, 0]} size={0.11} color="#475569">{`${(a.per[i] * 100).toFixed(red ? 4 : 2)}%`}</Label>
          </group>
        );
      })}
      <Label position={[0, 1.6, 0]} size={0.14} color="#475569">{red ? 'two independent replicas per layer: a layer fails only if both do' : 'one instance per layer, all in the request path'}</Label>
      <Label position={[0, -1.1, 0]} size={0.18} color="#1e293b">{`product of first ${k} layers: ${(running * 100).toFixed(red ? 4 : 2)}%`}</Label>
      {k === LAYERS.length && <Label position={[0, -1.6, 0]} size={0.15} color={red ? '#15803d' : '#dc2626'}>{`≈ ${a.downtimeHoursPerYear.toFixed(red ? 2 : 0)} hours of failed requests per year`}</Label>}
    </group>
  );
}
export function AvailMovie() {
  const [red, setRed] = useState(false);
  return (
    <Movie3D key={String(red)} duration={3} camera={[0, 0.2, 9.6]} caption={() => 'A request succeeds only if every layer on its path is up'}
      controls={<Pills label="Replicas" options={['1 per layer', '2 per layer']} value={red ? '2 per layer' : '1 per layer'} onChange={(v) => setRed(v === '2 per layer')} />}>
      <AvailScene red={red} />
    </Movie3D>
  );
}

function QueueScene({ mode }: { mode: Mode }) {
  const t = useSceneTime();
  const b = burst(mode);
  const n = Math.min(b.timeline.length, Math.floor(t * 2) + 1);
  const u = 0.045;
  return (
    <group>
      {b.timeline.slice(0, n).map((s, i) => {
        const x = -3.5 + i * 0.95;
        const hD = s.done * u, hB = s.backlog * u, hF = s.failed * u;
        return (
          <group key={`s${i}`}>
            <Tile x={x} y={-1.4 + hD / 2} w={0.6} h={Math.max(0.01, hD)} color="#22c55e" />
            {hB > 0 && <Tile x={x} y={-1.4 + hD + hB / 2} w={0.6} h={hB} color="#f59e0b" />}
            {hF > 0 && <Tile x={x} y={-1.4 + hD + hB + hF / 2} w={0.6} h={hF} color="#ef4444" />}
            <Label position={[x, -1.65, 0]} size={0.12} color="#64748b">{`${s.s} s`}</Label>
          </group>
        );
      })}
      <Label position={[3.0, 1.6, 0]} size={0.13} color="#15803d" anchorX="left">done</Label>
      <Label position={[3.0, 1.3, 0]} size={0.13} color="#b45309" anchorX="left">waiting</Label>
      <Label position={[3.0, 1.0, 0]} size={0.13} color="#dc2626" anchorX="left">timed out</Label>
      <Label position={[0, -2.05, 0]} size={0.15} color="#1e293b">{n === b.timeline.length ? `${mode}: ${b.done} of 60 done, ${b.failed} timed out` : '60 jobs arrive in 3 s; the worker finishes 10 per second'}</Label>
      <Label position={[0, -2.4, 0]} size={0.13} color="#475569">{mode === 'synchronous' ? 'callers hold the connection and give up after 2 s' : 'the queue acknowledges at once; workers drain it at their own pace'}</Label>
    </group>
  );
}
export function QueueMovie() {
  const [m, setM] = useState<Mode>('synchronous');
  return (
    <Movie3D key={m} duration={4.2} camera={[0, 0.2, 9.6]} caption={() => 'A burst hits the backend: wait in line on the call, or in a message queue'}
      controls={<Pills label="Backend" options={['synchronous', 'queue'] as Mode[]} value={m} onChange={setM} />}>
      <QueueScene mode={m} />
    </Movie3D>
  );
}

